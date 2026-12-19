"""Read active Photoshop shape effects from modern native layer descriptors."""

from dataclasses import dataclass
import math
import struct

from native_vector_shapes import UnsupportedShape, hex_color, tag_data


@dataclass
class DescriptorObject:
    fields: dict
    encoded: bytes

    def get(self, key, fallback=None):
        return self.fields.get(key, fallback)


class DescriptorReader:
    """Action Descriptor values used in Photoshop layer effects."""

    def __init__(self, encoded, offset=0):
        self.encoded = encoded
        self.offset = offset

    def next(self, count):
        result = self.encoded[self.offset:self.offset + count]
        if len(result) < count:
            raise ValueError("truncated layer effect descriptor")
        self.offset += count
        return result

    def number(self, format_code):
        return struct.unpack(">" + format_code, self.next(struct.calcsize(">" + format_code)))[0]

    def key(self):
        return self.next(self.number("I") or 4)

    def string(self):
        return self.next(2 * self.number("I")).decode("utf-16-be").strip("\x00")

    def object(self):
        begin = self.offset
        self.string()
        self.key()
        fields = {}
        for _ in range(self.number("I")):
            key = self.key()
            fields[key] = self.value()
        return DescriptorObject(fields, self.encoded[begin:self.offset])

    def value(self):
        kind = self.next(4)
        if kind in (b"Objc", b"GlbO"):
            return self.object()
        if kind == b"VlLs":
            return [self.value() for _ in range(self.number("I"))]
        if kind == b"enum":
            self.key()
            return self.key()
        if kind == b"UntF":
            self.next(4)
            return self.number("d")
        if kind == b"UnFl":
            self.next(4)
            return self.number("f")
        if kind in (b"long", b"comp", b"doub", b"bool"):
            return self.number({b"long": "i", b"comp": "q", b"doub": "d", b"bool": "?"}[kind])
        if kind == b"TEXT":
            return self.string()
        if kind in (b"tdta", b"alis", b"Pth "):
            return self.next(self.number("I"))
        raise ValueError(f"unknown layer effect descriptor field {kind!r}")


EFFECT_NAMES = {
    b"DrSh": "dropShadow", b"dropShadowMulti": "dropShadow",
    b"IrSh": "innerShadow", b"innerShadowMulti": "innerShadow",
    b"OrGl": "outerGlow", b"IrGl": "innerGlow",
    b"FrFX": "frame", b"frameFXMulti": "frame",
    b"SoFi": "colorOverlay", b"solidFillMulti": "colorOverlay",
    b"GrFl": "gradientOverlay", b"gradientFillMulti": "gradientOverlay",
}


def enabled_effects(stream, row):
    """Yield each active known style descriptor in the order Photoshop stores."""
    tag = next((key for key in (b"lfx2", b"lfxs", b"lmfx") if key in row["tags"]), None)
    if not tag:
        return
    payload = tag_data(stream, row, tag)
    try:
        effects = DescriptorReader(payload, 8).object()
    except (ValueError, struct.error):
        return
    if not effects.get(b"masterFXSwitch", True):
        return
    for key, item in effects.fields.items():
        if key not in EFFECT_NAMES:
            continue
        for effect in item if isinstance(item, list) else [item]:
            if isinstance(effect, DescriptorObject) and effect.get(b"enab", False) and effect.get(b"present", True):
                yield EFFECT_NAMES[key], effect


def effect_gradient(effect, transform):
    kind = {b"Lnr ": "linear", b"Rdl ": "radial", b"Rflc": "reflected"}.get(effect.get(b"Type"))
    paint = effect.get(b"Grad")
    if not kind or not isinstance(paint, DescriptorObject) or paint.get(b"GrdF") != b"CstS":
        raise UnsupportedShape("unsupported effect gradient type")

    def stops(keys, get_value):
        return [{"at": stop.get(b"Lctn", 0) / 4096,
                 "midpoint": stop.get(b"Mdpn", 50) / 100,
                 "value": get_value(stop)} for stop in paint.get(keys, [])]

    offset = effect.get(b"Ofst", DescriptorObject({}, b""))
    return {
        "kind": kind, "angle": effect.get(b"Angl", 0), "scale": effect.get(b"Scl ", 100) / 100,
        "offsetX": offset.get(b"Hrzn", 0) / 100, "offsetY": offset.get(b"Vrtc", 0) / 100,
        "reverse": effect.get(b"Rvrs", False), "align": effect.get(b"Algn", True),
        "colorStops": stops(b"Clrs", lambda item: hex_color(item.encoded, transform)),
        "alphaStops": stops(b"Trns", lambda item: item.get(b"Opct", 100) / 100),
    }


def vector_effects(stream, row, transform=None):
    """Convert active normal/screen glows, solid frames and paints to SVG data."""
    for kind, effect in enabled_effects(stream, row):
        mode = effect.get(b"Md  ", b"Nrml")
        opacity = effect.get(b"Opct", 100) / 100
        frame_gradient = kind == "frame" and effect.get(b"PntT") == b"GrFl"
        overlay_gradient = kind == "gradientOverlay"
        if not opacity or mode not in (b"Nrml", b"Scrn"):
            continue
        if frame_gradient or overlay_gradient:
            try:
                gradient = effect_gradient(effect, transform)
            except UnsupportedShape:
                continue
            if not gradient["colorStops"]:
                continue
            color = gradient["colorStops"][0]["value"]
        else:
            gradient = None
            try:
                color = hex_color(effect.encoded, transform)
            except UnsupportedShape:
                continue
        if kind in ("outerGlow", "innerGlow", "dropShadow"):
            radius = effect.get(b"blur", 0)
            if radius <= 0:
                continue
            data = {"color": color, "opacity": opacity, "radius": radius}
            if kind != "innerGlow":
                spread = effect.get(b"Ckmt", 0)
                if spread:
                    data["spread"] = spread
                if kind == "dropShadow" and effect.get(b"Dstn", 0):
                    distance = effect.get(b"Dstn", 0)
                    angle = math.radians(effect.get(b"lagl", 120))
                    data.update(dx=round(-distance * math.cos(angle), 4), dy=round(distance * math.sin(angle), 4))
            yield kind, data
        elif kind == "frame":
            width = effect.get(b"Sz  ", 0)
            if width <= 0:
                continue
            align = {b"InsF": "inside", b"OutF": "outside"}.get(effect.get(b"Styl"), "center")
            yield kind, {"color": color, "opacity": opacity, "width": width, "align": align, "gradient": gradient}
        elif kind in ("colorOverlay", "gradientOverlay"):
            yield kind, {"color": color, "opacity": opacity, "gradient": gradient}
