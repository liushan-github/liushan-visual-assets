#!/usr/bin/env python3
"""Extract editable curves and paint from native vector layers in a Photoshop PSD.

The JSON output retains Photoshop layer IDs, stacking and the original Bézier
control points. PNGs, previews, type layers and Smart Object imagery never enter
the output. The optional SVG assembles the supported layers and reports omitted
layers on stderr.
"""

import argparse
from dataclasses import dataclass
from io import BytesIO
import json
import math
from pathlib import Path
import re
import struct
import sys
from xml.etree import ElementTree as ET

from split_native_group import catalog, uint


class UnsupportedShape(ValueError):
    """A native PSD feature whose appearance cannot be read accurately here."""


PAINT_TAGS = (b"vscg", b"SoCo", b"GdFl", b"PtFl")
EFFECT_TAGS = {b"lrFX", b"lfx2", b"lmfx", b"lfxs"}
RGB_COMPONENTS = (b"Rd  doub", b"Grn doub", b"Bl  doub")
SVG = "http://www.w3.org/2000/svg"


def number(value):
    return str(round(value, 4)).rstrip("0").rstrip(".") if not float(value).is_integer() else str(int(value))


def tag_data(stream, row, tag):
    offset, size = row["tags"][tag]
    stream.seek(offset)
    return stream.read(size)


def descriptor_field(data, key):
    for marker in (b"\0\0\0\0" + key, struct.pack(">I", len(key)) + key):
        index = data.find(marker)
        if index >= 0:
            return data[index + len(marker):]
    return b""


def sized_id(data, start=0):
    size = struct.unpack_from(">I", data, start)[0] or 4
    start += 4
    return data[start:start + size], start + size


def descriptor_enum(data, key):
    value = descriptor_field(data, key)
    if value.startswith(b"enum"):
        _, after_type = sized_id(value, 4)
        return sized_id(value, after_type)[0]


def descriptor_bool(data, key, default):
    value = descriptor_field(data, key)
    return bool(value[4]) if value.startswith(b"bool") else default


def descriptor_number(data, key, default, ppi=72):
    value = descriptor_field(data, key)
    if value.startswith(b"UntF"):
        unit, number = struct.unpack_from(">4sd", value, 4)
        return number * ppi / 72 if unit == b"#Pnt" else number
    if value.startswith(b"doub"):
        return struct.unpack_from(">d", value, 4)[0]
    if value.startswith(b"long"):
        return struct.unpack_from(">i", value, 4)[0]
    return default


def document_resources(stream, position):
    stream.seek(position)
    size = uint(stream, 4)
    stop = stream.tell() + size
    while stream.tell() < stop:
        signature, resource_id = struct.unpack(">4sH", stream.read(6))
        if signature not in (b"8BIM", b"MeSa"):
            raise ValueError("invalid PSD image resource")
        name = uint(stream, 1)
        stream.seek(name + (name + 1) % 2, 1)
        size = uint(stream, 4)
        if resource_id in (1005, 1039):
            value = stream.read(size)
            yield resource_id, value
        else:
            stream.seek(size, 1)
        stream.seek(size % 2, 1)


def rgb_transform(profile):
    if not profile:
        return None
    from PIL import ImageCms
    source = ImageCms.ImageCmsProfile(BytesIO(profile))
    if "srgb" in ImageCms.getProfileName(source).lower():
        return None
    return ImageCms.buildTransform(source, ImageCms.createProfile("sRGB"), "RGB", "RGB")


def hex_color(data, transform=None):
    values = []
    for component in RGB_COMPONENTS:
        index = data.find(component)
        if index < 0:
            raise UnsupportedShape("paint is not an RGB color")
        channel = struct.unpack_from(">d", data, index + len(component))[0]
        values.append(round(max(0, min(255, channel))))
    if transform:
        from PIL import Image, ImageCms
        swatch = Image.new("RGB", (1, 1), tuple(values))
        values = ImageCms.applyTransform(swatch, transform).getpixel((0, 0))
    return "#" + bytes(values).hex()


def dash_values(data, width, ppi):
    value = descriptor_field(data, b"strokeStyleLineDashSet")
    if not value or not value.startswith(b"VlLs"):
        return []
    count = struct.unpack_from(">I", value, 4)[0]
    values = []
    for index in range(count):
        position = 8 + index * 16
        kind, unit, length = struct.unpack_from(">4s4sd", value, position)
        if kind != b"UntF" or unit not in (b"#Nne", b"#Pxl", b"#Pnt"):
            raise UnsupportedShape("line dash uses an unknown unit")
        if unit == b"#Nne":
            length *= width
        elif unit == b"#Pnt":
            length *= ppi / 72
        values.append(length)
    return values


def extract_stroke(data, transform, ppi):
    if not data or not descriptor_bool(data, b"strokeEnabled", False):
        return None
    stroke = descriptor_field(data, b"strokeStyleContent")
    resolution = descriptor_number(data, b"strokeStyleResolution", ppi)
    width = descriptor_number(data, b"strokeStyleLineWidth", 1, resolution)
    opacity = descriptor_number(data, b"strokeStyleOpacity", 100) / 100
    if not width or not opacity:
        return None
    gradient = None
    if b"gradientLayer" in stroke[:38]:
        gradient = read_gradient(stroke, transform)
        color = gradient["colorStops"][0]["value"]
    elif b"solidColorLayer" in stroke[:38]:
        color = hex_color(stroke, transform)
    else:
        raise UnsupportedShape("stroke is not an RGB solid or gradient paint")
    return {
        "color": color,
        **({"gradient": gradient} if gradient else {}),
        "width": width,
        "opacity": opacity,
        "align": {b"strokeStyleAlignInside": "inner", b"strokeStyleAlignOutside": "outer"}.get(
            descriptor_enum(data, b"strokeStyleLineAlignment"), "center"
        ),
        "cap": {b"strokeStyleRoundCap": "round", b"strokeStyleSquareCap": "square"}.get(
            descriptor_enum(data, b"strokeStyleLineCapType"), "butt"
        ),
        "join": {b"strokeStyleRoundJoin": "round", b"strokeStyleBevelJoin": "bevel"}.get(
            descriptor_enum(data, b"strokeStyleLineJoinType"), "miter"
        ),
        "miterLimit": descriptor_number(data, b"strokeStyleMiterLimit", 4),
        "dash": dash_values(data, width, ppi),
        "dashOffset": descriptor_number(data, b"strokeStyleLineDashOffset", 0, ppi),
    }


def gradient_records(data, key, class_id):
    array = descriptor_field(data, key)
    if not array.startswith(b"VlLs"):
        return []
    count = struct.unpack_from(">I", array, 4)[0]
    marker = b"\0\0\0\0" + class_id
    offsets = list(match.end() for match in re.finditer(re.escape(marker), array))
    if len(offsets) < count:
        raise UnsupportedShape("gradient record list is incomplete")
    return [array[start:end] for start, end in zip(offsets[:count], offsets[1:count] + [len(array)])]


def read_gradient(data, transform):
    kind = {b"Lnr ": "linear", b"Rdl ": "radial", b"Rflc": "reflected"}.get(
        descriptor_enum(data, b"Type")
    )
    if not kind or descriptor_enum(data, b"GrdF") != b"CstS":
        raise UnsupportedShape("gradient is not a linear, radial or reflected solid gradient")
    color_stops = [
        {
            "at": descriptor_number(record, b"Lctn", 0) / 4096,
            "midpoint": descriptor_number(record, b"Mdpn", 50) / 100,
            "value": hex_color(record, transform),
        }
        for record in gradient_records(data, b"Clrs", b"Clrt")
    ]
    alpha_stops = [
        {
            "at": descriptor_number(record, b"Lctn", 0) / 4096,
            "midpoint": descriptor_number(record, b"Mdpn", 50) / 100,
            "value": descriptor_number(record, b"Opct", 100) / 100,
        }
        for record in gradient_records(data, b"Trns", b"TrnS")
    ]
    if not color_stops:
        raise UnsupportedShape("gradient has no readable color stops")
    offset = descriptor_field(data, b"Ofst")
    return {
        "kind": kind,
        "angle": descriptor_number(data, b"Angl", 0),
        "scale": descriptor_number(data, b"Scl ", 100) / 100,
        "offsetX": descriptor_number(offset, b"Hrzn", 0) / 100,
        "offsetY": descriptor_number(offset, b"Vrtc", 0) / 100,
        "reverse": descriptor_bool(data, b"Rvrs", False),
        "align": descriptor_bool(data, b"Algn", True),
        "colorStops": color_stops,
        "alphaStops": alpha_stops,
    }


@dataclass
class Canvas:
    source_width: int
    source_height: int
    crop: tuple

    def points(self, data):
        coordinates = struct.unpack_from(">6i", data, 2)
        return [
            (coordinates[i + 1] * self.source_width / (1 << 24) - self.crop[0],
             coordinates[i] * self.source_height / (1 << 24) - self.crop[1])
            for i in range(0, 6, 2)
        ]


def path_string(knots, closed):
    def pos(point):
        return " ".join(number(x) for x in point)

    start = knots[0][1]
    path = ["M" + pos(start)]
    pairs = zip(knots, knots[1:] + knots[:1]) if closed else zip(knots, knots[1:])
    for (incoming, current, outgoing), (next_incoming, next_point, next_outgoing) in pairs:
        if current == outgoing and next_incoming == next_point:
            if closed and next_point == start:
                continue
            path.append("L" + pos(next_point))
        else:
            path.append("C" + " ".join(map(pos, (outgoing, next_incoming, next_point))))
    if closed:
        path.append("Z")
    return "".join(path)


def extract_subpaths(data, canvas):
    version, flags = struct.unpack_from(">II", data)
    if version != 3 or flags & 4:
        raise UnsupportedShape("unsupported or disabled vector mask")
    records = [data[offset:offset + 26] for offset in range(8, len(data) - 25, 26)]
    initial = False
    subpaths = []
    index = 0
    while index < len(records):
        record = records[index]
        kind = struct.unpack_from(">H", record)[0]
        index += 1
        if kind == 8:
            initial = struct.unpack_from(">H", record, 2)[0] == 1
        if kind not in (0, 3):
            continue
        count, operation = struct.unpack_from(">Hh", record, 2)
        if operation not in (-1, 0, 1, 2, 3):
            raise UnsupportedShape(f"unknown vector boolean operation {operation}")
        knots = records[index:index + count]
        index += count
        if count != len(knots) or any(struct.unpack_from(">H", knot)[0] not in (1, 2, 4, 5) for knot in knots):
            raise UnsupportedShape("invalid or truncated vector subpath")
        if knots:
            closed = kind == 0
            subpaths.append({
                "d": path_string([canvas.points(knot) for knot in knots], closed),
                "closed": closed,
                "operation": operation,
            })
    if not subpaths:
        raise UnsupportedShape("no native shape paths")
    return initial, bool(flags & 1), subpaths


def layer_metadata(stream, row):
    offset = row["record"][0] + 18 + 6 * len(row["channels"])
    stream.seek(offset)
    _, blend, alpha, clipped, flags, _ = struct.unpack(">4s4s4B", stream.read(12))
    tags = row["tags"]
    fill = tag_data(stream, row, b"iOpa")[0] / 255 if b"iOpa" in tags else 1
    return {
        "id": row["id"],
        "name": row["name"],
        "opacity": alpha / 255,
        "fillOpacity": fill,
        "blend": blend.decode("ascii"),
        "visible": not flags & 2,
        "clipped": bool(clipped),
        "pixelMask": any(channel in (-2, -3) for channel, _ in row["channels"]),
        "effects": bool(EFFECT_TAGS & tags.keys()),
    }


def extract_psd(path, crop=None, layer_ids=None, include_hidden=False):
    """Return native shape data and unsupported records for a PSD or layer selection."""
    with open(path, "rb") as stream:
        _, height, width, resources_at, _, rows, _, _ = catalog(stream)
        crop = tuple(crop) if crop is not None else (0, 0, width, height)
        if crop[2] <= crop[0] or crop[3] <= crop[1]:
            raise ValueError("empty source crop")
        canvas = Canvas(width, height, crop)
        resources = dict(document_resources(stream, resources_at))
        transform = rgb_transform(resources.get(1039))
        resolution = resources.get(1005)
        ppi = struct.unpack_from(">I", resolution)[0] / 65536 if resolution else 72
        states = {row["i"]: layer_metadata(stream, row) for row in rows if row["section"] != 3}
        selected = set(layer_ids or ())
        missing_ids = selected - {row["id"] for row in rows if row["section"] != 3}
        for row in rows:
            if selected and row["id"] in selected and row["section"] in (1, 2):
                selected.update(child["id"] for child in rows[row["end"] + 1:row["i"]] if child["id"] is not None)
        layers = []
        unsupported = [
            {"id": missing, "name": "", "reason": "layer ID not present in this PSD"}
            for missing in sorted(missing_ids)
        ]
        for row in rows:
            if row["section"] or selected and row["id"] not in selected:
                continue
            metadata = states[row["i"]]
            parents = [states[index] for index in row["parents"]]
            if not include_hidden and not all(layer["visible"] for layer in [metadata, *parents]):
                continue
            top, left, bottom, right = row["box"]
            if crop[2] <= left or right <= crop[0] or crop[3] <= top or bottom <= crop[1]:
                continue
            tags = row["tags"]
            paint_tag = next((tag for tag in PAINT_TAGS if tag in tags), None)
            path_tag = next((tag for tag in (b"vmsk", b"vsms") if tag in tags), None)
            if not paint_tag or not path_tag:
                if selected:
                    unsupported.append({"id": row["id"], "name": row["name"], "reason": "not a native shape layer"})
                continue
            try:
                start_filled, inverted, subpaths = extract_subpaths(tag_data(stream, row, path_tag), canvas)
                stroke_data = tag_data(stream, row, b"vstk") if b"vstk" in tags else b""
                stroke = extract_stroke(stroke_data, transform, ppi)
                fill = None
                gradient = None
                if descriptor_bool(stroke_data, b"fillEnabled", True):
                    paint = tag_data(stream, row, paint_tag)
                    fill_kind = paint[:4] if paint_tag == b"vscg" else paint_tag
                    if fill_kind == b"SoCo":
                        fill = hex_color(paint, transform)
                    elif fill_kind == b"GdFl":
                        gradient = read_gradient(paint, transform)
                    else:
                        raise UnsupportedShape(f"unhandled native fill {fill_kind.decode('ascii', 'replace')}")
                if not fill and not gradient and not stroke:
                    raise UnsupportedShape("shape has no enabled fill or stroke")
            except (UnsupportedShape, struct.error) as error:
                unsupported.append({"id": row["id"], "name": row["name"], "reason": str(error)})
                continue
            warnings = []
            for layer in [metadata, *parents]:
                if layer["blend"] not in ("norm", "pass"):
                    warnings.append(f"blend mode {layer['blend']} on {layer['id']}")
                if layer["clipped"] or layer["pixelMask"] or layer["effects"]:
                    active = [name for name in ("clipped", "pixelMask", "effects") if layer[name]]
                    warnings.append(f"{', '.join(active)} on {layer['id']}")
            layers.append({
                **metadata,
                "bounds": [left - crop[0], top - crop[1], right - crop[0], bottom - crop[1]],
                "ancestors": parents,
                "fill": fill,
                "gradient": gradient,
                "stroke": stroke,
                "subpaths": subpaths,
                "initialFill": start_filled,
                "inverted": inverted,
                "warnings": warnings,
            })
        return {
            "width": crop[2] - crop[0],
            "height": crop[3] - crop[1],
            "sourceBounds": crop,
            "sourceSize": (width, height),
            "layers": layers,
            "unsupported": unsupported,
        }


def compound_parts(subpaths):
    """Photoshop continuation subpaths use even-odd with the preceding contour."""
    result = []
    for path in subpaths:
        operation = path["operation"]
        if operation == -1 and result:
            result[-1][1].append(path["d"])
        else:
            result.append([max(operation, 0), [path["d"]]])
    return [(operation, "".join(paths)) for operation, paths in result]


def gradient_stops(gradient):
    colors = [(stop["at"], stop["midpoint"], tuple(bytes.fromhex(stop["value"][1:])))
              for stop in gradient["colorStops"]]
    alpha = [(stop["at"], stop["midpoint"], (stop["value"],))
             for stop in gradient["alphaStops"]] or [(0, .5, (1,))]

    def keys(points):
        anchors = [a[0] for a in points]
        return anchors + [a[0] + (b[0] - a[0]) * a[1] for a, b in zip(points, points[1:])]

    def sample(points, at):
        if at <= points[0][0]:
            return points[0][2]
        for a, b in zip(points, points[1:]):
            if a[0] <= at < b[0]:
                ratio = (at - a[0]) / (b[0] - a[0])
                midpoint = max(0.000001, min(.999999, a[1]))
                ratio = .5 * ratio / midpoint if ratio <= midpoint else .5 + .5 * (ratio - midpoint) / (1 - midpoint)
                return tuple(u + ratio * (v - u) for u, v in zip(a[2], b[2]))
        return points[-1][2]

    stops = []
    for at in sorted(set([0, 1, *keys(colors), *keys(alpha)])):
        color = "#" + bytes(round(channel) for channel in sample(colors, at)).hex()
        opacity = sample(alpha, at)[0]
        stops.append((at, color, opacity))
    if gradient["reverse"]:
        stops = [(1 - at, color, opacity) for at, color, opacity in reversed(stops)]
    if gradient["kind"] == "reflected":
        return [(0.5 - at / 2, color, opacity) for at, color, opacity in reversed(stops[1:])] + [
            (0.5 + at / 2, color, opacity) for at, color, opacity in stops
        ]
    return stops


def gradient_geometry(gradient, bounds):
    left, top, right, bottom = bounds
    width, height = right - left, bottom - top
    center_x = (left + right) / 2 + width * gradient["offsetX"]
    center_y = (top + bottom) / 2 + height * gradient["offsetY"]
    if gradient["kind"] == "radial":
        radius = max(width, height) * gradient["scale"] / 2
        return {"cx": center_x, "cy": center_y, "r": radius}
    angle = math.radians(gradient["angle"])
    dx, dy = math.cos(angle), -math.sin(angle)
    reach = (abs(dx) * width + abs(dy) * height) * gradient["scale"] / 2
    return {"x1": center_x - dx * reach, "y1": center_y - dy * reach,
            "x2": center_x + dx * reach, "y2": center_y + dy * reach}


def svg_gradient(defs, identifier, gradient, bounds):
    attributes = {"id": identifier, "gradientUnits": "userSpaceOnUse"}
    attributes.update({key: number(value) for key, value in gradient_geometry(gradient, bounds).items()})
    kind = "radialGradient" if gradient["kind"] == "radial" else "linearGradient"
    element = ET.SubElement(defs, kind, attributes)
    for offset, color, alpha in gradient_stops(gradient):
        ET.SubElement(element, "stop", {"offset": number(offset), "stop-color": color, "stop-opacity": number(alpha)})
    return f"url(#{identifier})"


def svg_mask(defs, identifier, frame, source, invert=False):
    mask = ET.SubElement(defs, "mask", {
        "id": identifier, "maskUnits": "userSpaceOnUse", "mask-type": "luminance",
        "x": "0", "y": "0", **frame,
    })
    if invert:
        ET.SubElement(mask, "rect", {**frame, "fill": "white"})
    ET.SubElement(mask, "use", {"href": f"#{source}", "fill": "black" if invert else "white"})
    return f"url(#{identifier})"


def svg_path_state(defs, identifier, frame, layer):
    """Build Photoshop shape booleans from geometric SVG masks, with no image buffer."""
    previous = None
    if layer["initialFill"]:
        previous = identifier + "-initial"
        ET.SubElement(defs, "rect", {"id": previous, **frame})
    for index, (operation, geometry) in enumerate(compound_parts(layer["subpaths"])):
        current = f"{identifier}-part{index}"
        ET.SubElement(defs, "path", {"id": current, "d": geometry, "fill-rule": "evenodd"})
        if previous is None:
            if operation in (0, 1):
                previous = current
            continue
        result = current + "-merged"
        if operation == 1:
            node = ET.SubElement(defs, "g", {"id": result})
            for part in (previous, current):
                ET.SubElement(node, "use", {"href": "#" + part})
        elif operation in (2, 3):
            mask = svg_mask(defs, current + "-mask", frame, current, invert=operation == 2)
            ET.SubElement(defs, "use", {"id": result, "href": "#" + previous, "mask": mask})
        else:
            minus_current = svg_mask(defs, current + "-minus-current", frame, current, invert=True)
            minus_previous = svg_mask(defs, current + "-minus-previous", frame, previous, invert=True)
            node = ET.SubElement(defs, "g", {"id": result})
            ET.SubElement(node, "use", {"href": "#" + previous, "mask": minus_current})
            ET.SubElement(node, "use", {"href": "#" + current, "mask": minus_previous})
        previous = result
    return previous


def make_svg(asset, include_warned=False):
    frame = {"width": number(asset["width"]), "height": number(asset["height"])}
    root = ET.Element("svg", {"xmlns": SVG, **frame, "viewBox": f"0 0 {frame['width']} {frame['height']}"})
    defs = ET.SubElement(root, "defs")
    groups = {(): root}
    left, top, _, _ = asset["sourceBounds"]
    source_width, source_height = asset["sourceSize"]
    document_bounds = -left, -top, source_width - left, source_height - top
    for layer in asset["layers"]:
        if layer["warnings"] and not include_warned:
            continue
        ancestry = ()
        for group in layer["ancestors"]:
            outer, ancestry = ancestry, (*ancestry, group["id"])
            if ancestry not in groups:
                groups[ancestry] = ET.SubElement(groups[outer], "g", {
                    "data-psd-group": str(group["id"]),
                    "opacity": number(group["opacity"]),
                })
        identifier = f"layer-{layer['id']}"
        node = ET.SubElement(groups[ancestry], "g", {"data-psd-layer": str(layer["id"]), "opacity": number(layer["opacity"])})
        needs_mask = bool(layer["fill"] or layer["gradient"] or (
            layer["stroke"] and layer["stroke"]["align"] != "center" and any(p["closed"] for p in layer["subpaths"])
        ))
        positive = None
        shape = svg_path_state(defs, identifier, frame, layer) if needs_mask else None
        if shape:
            positive = svg_mask(defs, identifier + "-fill", frame, shape, invert=layer["inverted"])
        if layer["fill"] or layer["gradient"]:
            fill = layer["fill"]
            if layer["gradient"]:
                gradient = layer["gradient"]
                fill = svg_gradient(defs, identifier + "-gradient", gradient, layer["bounds"] if gradient["align"] else document_bounds)
            if positive:
                ET.SubElement(node, "rect", {**frame, "fill": fill, "fill-opacity": number(layer["fillOpacity"]), "mask": positive})
        if layer["stroke"]:
            stroke = layer["stroke"]
            paint = stroke["color"]
            if stroke.get("gradient"):
                gradient = stroke["gradient"]
                bounds = layer["bounds"] if gradient["align"] else document_bounds
                paint = svg_gradient(defs, identifier + "-stroke-gradient", gradient, bounds)
            properties = {
                "fill": "none", "stroke": paint,
                "stroke-opacity": number(stroke["opacity"]),
                "stroke-linecap": stroke["cap"], "stroke-linejoin": stroke["join"],
                "stroke-miterlimit": number(stroke["miterLimit"]),
            }
            if stroke["dash"]:
                properties["stroke-dasharray"] = " ".join(map(number, stroke["dash"]))
                properties["stroke-dashoffset"] = number(stroke["dashOffset"])
            open_paths = "".join(p["d"] for p in layer["subpaths"] if not p["closed"])
            closed_paths = "".join(p["d"] for p in layer["subpaths"] if p["closed"])
            if open_paths:
                ET.SubElement(node, "path", {"d": open_paths, "stroke-width": number(stroke["width"]), **properties})
            if closed_paths:
                apply = {}
                width = stroke["width"]
                if stroke["align"] == "inner" and positive:
                    apply = {"mask": positive}
                elif stroke["align"] == "outer" and shape:
                    apply = {"mask": svg_mask(defs, identifier + "-outer", frame, shape, invert=not layer["inverted"])}
                ET.SubElement(node, "path", {"d": closed_paths, "stroke-width": number(width * (2 if apply else 1)), **properties, **apply})
    return ET.tostring(root, encoding="unicode")


def authored_asset(asset, palette):
    """Return this project's native path format, only when the data is sufficient."""
    if asset["unsupported"]:
        raise UnsupportedShape("the complete selection contains unsupported layers")
    x, y, _, _ = asset["sourceBounds"]
    source_width, source_height = asset["sourceSize"]
    document_bounds = -x, -y, source_width - x, source_height - y
    paths = []

    def gradient_for(gradient, bounds):
        if not gradient:
            return None
        geometry = gradient_geometry(gradient, bounds if gradient["align"] else document_bounds)
        values = {key: round(value, 4) for key, value in geometry.items()}
        stops = [[round(at, 5), color, round(alpha, 4)] for at, color, alpha in gradient_stops(gradient)]
        if gradient["kind"] == "radial":
            return {"type": "radial", "cx": values["cx"], "cy": values["cy"],
                    "rx": values["r"], "ry": values["r"], "stops": stops}
        return [values[key] for key in ("x1", "y1", "x2", "y2")] + [stops]

    for layer in asset["layers"]:
        if layer["warnings"] or layer["initialFill"] or layer["inverted"]:
            raise UnsupportedShape(f"layer {layer['id']} needs its original masks or effects")
        if any(group["opacity"] != 1 for group in layer["ancestors"]):
            raise UnsupportedShape(f"layer {layer['id']} needs group opacity")
        parts = compound_parts(layer["subpaths"])
        operations = {operation for operation, _ in parts}
        if operations not in ({0}, {1}):
            raise UnsupportedShape(f"layer {layer['id']} needs mixed boolean operations")
        opacity = layer["opacity"]
        if opacity != 1 and layer["stroke"] and (layer["fill"] or layer["gradient"]):
            raise UnsupportedShape(f"layer {layer['id']} needs combined fill-and-stroke opacity")
        if layer["fill"] or layer["gradient"]:
            gradient = gradient_for(layer["gradient"], layer["bounds"])
            color = layer["fill"] or layer["gradient"]["colorStops"][0]["value"]
            contours = ["".join(path for _, path in parts)] if operations == {0} else [path for _, path in parts]
            for contour in contours:
                paths.append([contour, color, round(opacity * layer["fillOpacity"], 5), gradient, {"fillRule": "evenodd"}])
        stroke = layer["stroke"]
        if stroke:
            shape = {key: stroke[key] for key in ("width", "cap", "join", "miterLimit", "dash", "dashOffset")}
            gradient = gradient_for(stroke.get("gradient"), layer["bounds"])
            for closed in (False, True):
                outline = "".join(part["d"] for part in layer["subpaths"] if part["closed"] == closed)
                if not outline:
                    continue
                align = {"inner": "inside", "outer": "outside"}.get(stroke["align"], "center") if closed else "center"
                style = {"fillRule": "evenodd", "stroke": {**shape, "align": align}}
                paths.append([outline, stroke["color"], round(opacity * stroke["opacity"], 5), gradient, style])
    if not paths:
        raise UnsupportedShape("the selection contains no rendered vector geometry")
    return {"authoredGeometry": True, "palette": palette, "paths": paths}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--ids", nargs="+", help="Photoshop layer IDs, separated by spaces or commas")
    parser.add_argument("--bounds", type=int, nargs=4, metavar=("LEFT", "TOP", "RIGHT", "BOTTOM"))
    parser.add_argument("--include-hidden", action="store_true")
    parser.add_argument("--include-warned", action="store_true", help="render curves even when a Photoshop feature is reported")
    format_options = parser.add_mutually_exclusive_group()
    format_options.add_argument("--svg", action="store_true", help="serialize the supported shapes as an SVG")
    format_options.add_argument("--authored", action="store_true", help="serialize a complete selection as component paths")
    parser.add_argument("--palette", nargs=2, default=["#00f0ff", "#369fe4"], metavar=("PRIMARY", "SECONDARY"))
    parser.add_argument("--output", type=Path)
    args = parser.parse_args(argv)
    ids = [int(part) for word in args.ids for part in word.split(",")] if args.ids else None
    asset = extract_psd(args.source, args.bounds, ids, args.include_hidden)
    if args.svg:
        for row in asset["unsupported"]:
            print(f"{row['id']} {row['name']}: {row['reason']}", file=sys.stderr)
        for row in asset["layers"]:
            if row["warnings"]:
                print(f"{row['id']} {row['name']}: {', '.join(row['warnings'])}", file=sys.stderr)
        payload = make_svg(asset, args.include_warned)
    elif args.authored:
        payload = json.dumps(authored_asset(asset, args.palette), ensure_ascii=False, separators=(",", ":"))
    else:
        payload = json.dumps(asset, ensure_ascii=False, indent=2)
    if args.output:
        args.output.write_text(payload + "\n", encoding="utf-8")
    else:
        print(payload)


if __name__ == "__main__":
    main()
