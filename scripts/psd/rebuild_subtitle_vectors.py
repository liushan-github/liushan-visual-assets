#!/usr/bin/env python3
"""Regenerate verified PSD small-title SVG data into a staging directory.

The saved recipes record which source styles needed calibrated paint, pixel
masks, layer effects, and the placement of an open aligned stroke. The browser
render can then be compared again against the corresponding Photoshop cutout.
"""

import argparse
from collections import defaultdict
from copy import deepcopy
import json
from pathlib import Path
import re

import numpy as np

from calibrate_native_paints import cached_layer_pixels, calibrate_assets, pixel_mask
from native_layer_effects import vector_effects
from native_vector_shapes import compound_parts, extract_psd, gradient_geometry, gradient_stops
from split_native_group import catalog


CLEAN = (
    "framed-009", "framed-018", "section-021", "section-023", "section-026", "section-031",
    "section-037", "section-039", "section-040", "section-041", "section-042", "section-043",
)
GEOMETRY = ("framed-022", "framed-033", "framed-035", "section-016", "section-022", "section-030")
MASK = ("section-010", "section-015", "section-017", "section-024", "section-055", "section-scene-006")
EFFECT = ("framed-024", "section-012", "section-027", "section-scene-005")
SURFACE = ("framed-032", "section-scene-002")
ALL = (*CLEAN, *GEOMETRY, *MASK, *EFFECT, *SURFACE)
REFERENCE_STROKES = {"framed-018": (4429, 4430), "section-031": (989,), "section-scene-005": (304,)}
BLENDS = {"over": "overlay", "sLit": "soft-light", "hLit": "hard-light", "scrn": "screen",
          "mul ": "multiply", "lite": "lighten", "dark": "darken", "div ": "color-dodge"}


def leaf_ids(nodes):
    for node in nodes:
        if node["kind"] == "artwork":
            yield node["id"]
        yield from leaf_ids(node.get("children", []))


def prepared_document(source, bounds, ids, style):
    artwork = extract_psd(source, bounds, ids, include_hidden=True)
    visible = {layer["id"] for layer in artwork["layers"]}
    if set(ids) != visible or artwork["unsupported"]:
        raise ValueError(f"{style} needs all of its Photoshop source layers")
    if style in CLEAN:
        return artwork
    for layer in artwork["layers"]:
        layer["warnings"] = []
        for group in layer["ancestors"]:
            layer["opacity"] *= group["opacity"]
            group["opacity"] = 1
        parts = compound_parts(layer["subpaths"])
        if len(parts) == 1 and parts[0][0] == 3 and not (layer["initialFill"] or layer["inverted"]):
            # With no preceding contour, Intersect establishes the first contour.
            layer["subpaths"][0]["operation"] = 0
    return artwork


def effect_paint(gradient, bounds):
    geometry = gradient_geometry(gradient, bounds)
    stops = [[round(offset, 6), color, round(alpha, 4)] for offset, color, alpha in gradient_stops(gradient)]
    if gradient["kind"] == "radial":
        return {"type": "radial", "cx": geometry["cx"], "cy": geometry["cy"],
                "rx": geometry["r"], "ry": geometry["r"], "stops": stops}
    return [round(geometry[key], 4) for key in ("x1", "y1", "x2", "y2")] + [stops]


def add_effects(paths, layer, effects):
    fills = [path for path in paths if not path[4].get("stroke")]
    shapes = fills or paths
    before, after = [], []
    for kind, value in effects:
        if kind in ("outerGlow", "dropShadow"):
            for shape in shapes:
                extra = deepcopy(shape)
                extra[2] = layer["opacity"]
                extra[3] = None
                extra[4]["outerGlow"] = dict(value, effectOnly=True)
                before.append(extra)
        elif kind == "innerGlow":
            for shape in fills:
                shape[4]["innerGlow"] = value
        elif kind == "frame":
            for d, _, _, _, style in shapes:
                if "Z" not in d and value["align"] != "center":
                    continue
                stroke = {"width": value["width"], "align": value["align"], "cap": "butt", "join": "miter",
                          "dash": [], "dashOffset": 0, "miterLimit": 100}
                applied = dict(style, stroke=stroke)
                applied.pop("innerGlow", None)
                paint = effect_paint(value["gradient"], layer["bounds"]) if value["gradient"] else None
                after.append([d, value["color"], value["opacity"] * layer["opacity"], paint, applied])
        elif kind == "colorOverlay" and value["opacity"] >= .99:
            for shape in fills:
                shape[1] = value["color"]
                if shape[3]:
                    stops = shape[3][4] if isinstance(shape[3], list) else shape[3]["stops"]
                    stops[:] = [[position, value["color"], alpha] for position, _, alpha in stops]
        elif kind == "gradientOverlay":
            for shape in fills:
                shape[3] = effect_paint(value["gradient"], layer["bounds"])
    return before + paths + after


def align_source_stroke(path, layer_id, shape_bounds, channel):
    geometry, _, _, _, style = path
    if layer_id == 989:
        style["paintClip"] = {"d": geometry + "Z", "fillRule": "evenodd"}
        style["stroke"]["width"] *= 2
    elif layer_id == 304:
        path[0] = "M98.0001 46.4H514.9999V48.4H98.0001Z"
        path[4] = {"fillRule": "evenodd"}
    else:
        x1, _, x2, _ = [float(coord) for coord in re.findall(r"-?\d+(?:\.\d+)?", geometry)]
        opacity = np.mean(channel[..., 3], axis=1)
        center = opacity @ (np.arange(len(opacity)) + .5 + shape_bounds[1]) / opacity.sum()
        line_y = round(float(center), 4)
        path[0] = f"M{x1} {line_y}L{x2} {line_y}"


def cached_alpha_mask(stream, rows, layer):
    row = rows[layer["id"]]
    masks = []
    for state in [layer, *layer["ancestors"]]:
        if state["pixelMask"]:
            mask = pixel_mask(stream, rows[state["id"]], row["box"])
            if mask is not None and np.min(mask) < 255:
                masks.append(mask / 255)
    if not masks:
        return None
    coverage = cached_layer_pixels(stream, row)
    if coverage is None:
        raise ValueError("no cached PSD shape coverage before applying user layer mask")
    alpha = np.uint8(np.rint(np.prod(np.stack(masks), axis=0) * 255))
    return alpha, coverage[..., 3] / 255


def source_transforms(source, descriptions):
    measured, effects, clips, surfaces = {}, {}, {}, {}
    with source.open("rb") as stream:
        rows = {row["id"]: row for row in catalog(stream)[5] if row["id"] is not None}
        for name, artwork, _ in descriptions:
            for layer in artwork["layers"]:
                layer_id = layer["id"]
                if layer_id in REFERENCE_STROKES.get(name, ()):
                    measured[layer_id] = cached_layer_pixels(stream, rows[layer_id])
                if name in EFFECT:
                    effects[layer_id] = list(vector_effects(stream, rows[layer_id]))
                if name in SURFACE:
                    mask = cached_alpha_mask(stream, rows, layer)
                    if mask is not None:
                        surfaces[layer_id] = mask
            if name not in EFFECT:
                continue
            bases = {}
            for layer in artwork["layers"]:
                group = tuple(ancestor["id"] for ancestor in layer["ancestors"])
                if not layer["clipped"]:
                    bases[group] = layer
                elif group in bases:
                    shape = "".join(path for _, path in compound_parts(bases[group]["subpaths"]))
                    clips[layer["id"]] = {"d": shape, "fillRule": "evenodd"}

    def apply(name, artwork, layer, paths):
        layer_id = layer["id"]
        for path in paths:
            if layer_id in measured and path[4].get("stroke"):
                align_source_stroke(path, layer_id, layer["bounds"], measured[layer_id])
            if layer_id in clips:
                path[4]["paintClip"] = clips[layer_id]
            if name in EFFECT and layer["blend"] in BLENDS:
                path[4]["blendMode"] = BLENDS[layer["blend"]]
        if layer_id in surfaces:
            from rebuild_layer_paints import add_alpha_mask
            alpha, coverage = surfaces[layer_id]
            paths = add_alpha_mask(paths, alpha, layer["bounds"], coverage)
        return add_effects(paths, layer, effects.get(layer_id, []))

    return apply


def calibrate_framed_018(asset):
    """Recover the two separate gold profiles from the text-free PS export."""
    from author_framed_panels import Panel
    panel = Panel("framed-018", asset["palette"])
    paths = asset["paths"]
    # The upper rule sits on tinted glass. Use its measured composite at the
    # sliver below the glass, clipping both its fill and the original stroke.
    for path in paths[2:4]:
        path[4]["paintClip"] = {"d": "M0 0H893V74H0Z"}
    panel.surface("M0 74H893V77.5H0Z", [1, *range(16, 890, 16), 891],
                  [74, 75, 76, 77], tolerance=1)
    panel.surfaces[0]["interpolation"] = "premultiplied"
    asset["surfaces"] = panel.surfaces

    # The original two-pixel stroke's first scanline is only 53% covered.
    # Sample its fully covered centre, then vary coverage across both rails.
    # This leaves the square between the two runs on its own PSD path.
    for i in (6, 7):
        path = paths[i]
        if i == 7:
            path[3] = panel.ramp(86, [144, *range(156, 888, 16), 889], tolerance=1)
        path[4]["stroke"]["width"] = 4.1
        path[4]["paintMask"] = [0, 84.5, 0, 88.5, [
            [index / 4, "#ffffff", round(float(panel.pixels[y, 48, 3]), 5)]
            for index, y in enumerate(range(84, 89))
        ]]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--inputs", type=Path, required=True, help="directory containing the source PSD files")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("styles", choices=ALL, nargs="*")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[2]
    plan = (root / "scripts/psd/photoshop-title-plan.jsxinc").read_text(encoding="utf-8")
    sources = json.loads(plan[plan.index("["):plan.rindex("]") + 1])
    hierarchy = json.loads((root / "src/assets/psd-title-hierarchy.json").read_text(encoding="utf-8"))
    selections = set(args.styles or ALL)
    batches = defaultdict(list)
    for source_plan in sources:
        source = args.inputs / source_plan["source"]
        for item in source_plan["items"]:
            name = item["id"]
            if name not in selections:
                continue
            palette_file = root / "src/assets/psd-vectors" / (name + ".json")
            palette = json.loads(palette_file.read_text(encoding="utf-8"))["palette"]
            selected_layers = tuple(leaf_ids(hierarchy[name]))
            artwork = prepared_document(source, item["rect"], selected_layers, name)
            batches[(source, name in MASK or name in EFFECT)].append((name, artwork, palette))
    args.output.mkdir(parents=True, exist_ok=True)
    for (source, apply_masks), descriptions in batches.items():
        patch = source_transforms(source, descriptions)
        for name, asset in calibrate_assets(source, descriptions, include_pixel_masks=apply_masks, transform_paths=patch):
            if name == "framed-018":
                calibrate_framed_018(asset)
            (args.output / (name + ".json")).write_text(json.dumps(asset, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
