#!/usr/bin/env python3
"""Calibrate SVG gradient stops with the colors cached for each PSD shape.

The cache supplies color and alpha samples along the gradient axis. Geometry
still comes from the editable shape records. Run native_vector_shapes.py first
to extract the document and layer IDs. Calibrate both fill and stroke together
by measuring their independent SVG coverage in Chrome.
"""

import argparse
from copy import deepcopy
import json
from pathlib import Path
import struct
import subprocess
import tempfile
from xml.etree import ElementTree as ET
import zlib

import numpy as np
from PIL import Image

from native_vector_shapes import (
    authored_asset,
    number,
    UnsupportedShape,
)
from split_native_group import catalog, uint


def unpack_rows(data, height, width):
    lengths = struct.unpack_from(f">{height}H", data)
    index = height * 2
    pixels = np.empty((height, width), dtype=np.uint8)
    for y, length in enumerate(lengths):
        end = index + length
        x = 0
        while index < end:
            opcode = data[index]
            index += 1
            if opcode < 128:
                count = opcode + 1
                pixels[y, x:x + count] = np.frombuffer(data, np.uint8, count=count, offset=index)
                index += count
                x += count
            elif opcode > 128:
                count = 257 - opcode
                pixels[y, x:x + count] = data[index]
                index += 1
                x += count
        if x != width:
            raise ValueError("PSD PackBits row does not match declared layer width")
    return pixels


def unpack_channel(data, height, width):
    mode = struct.unpack_from(">H", data)[0]
    if mode == 0:
        return np.frombuffer(data, np.uint8, offset=2).reshape(height, width)
    if mode == 1:
        return unpack_rows(data[2:], height, width)
    if mode in (2, 3):
        pixels = np.frombuffer(zlib.decompress(data[2:]), np.uint8).reshape(height, width)
        return np.cumsum(pixels, axis=1, dtype=np.uint8) if mode == 3 else pixels
    raise ValueError("unsupported PSD layer channel compression")


def cached_layer_pixels(stream, row):
    """Read the uncomposited RGBA cached by Photoshop for a selected layer."""
    top, left, bottom, right = row["box"]
    height, width = bottom - top, right - left
    if min(width, height) <= 0:
        return None
    stream.seek(row["pixels"][0])
    pixels = np.zeros((height, width, 4), dtype=np.uint8)
    pixels[:, :, 3] = 255
    for channel, length in row["channels"]:
        if channel not in (-1, 0, 1, 2) or length <= 2:
            stream.seek(length, 1)
            continue
        destination = 3 if channel == -1 else channel
        pixels[:, :, destination] = unpack_channel(stream.read(length), height, width)
    return pixels


def pixel_mask(stream, row, sample_bounds):
    """Read the mask stored separately from the cached alpha channel."""
    if not set(dict(row["channels"])) & {-2, -3}:
        return None
    stream.seek(row["record"][0] + 34 + 6 * len(row["channels"]))
    length = uint(stream, 4)
    if length < 18:
        return None
    data = stream.read(length)
    mask_bounds = struct.unpack_from(">4i", data)
    background, flags = struct.unpack_from(">2B", data, 16)
    channel = -2
    if -3 in dict(row["channels"]) and length >= 36:
        flags, background = struct.unpack_from(">2B", data, 18)
        mask_bounds = struct.unpack_from(">4i", data, 20)
        channel = -3
    if flags & 2 or (channel == -2 and flags & 8):
        return None
    top, left, bottom, right = mask_bounds
    if flags & 1:
        layer_top, layer_left = row["box"][:2]
        top, left, bottom, right = top + layer_top, left + layer_left, bottom + layer_top, right + layer_left
    height, width = bottom - top, right - left
    if min(width, height) < 1:
        return None
    sample_top, sample_left, sample_bottom, sample_right = sample_bounds
    mask = np.full((sample_bottom - sample_top, sample_right - sample_left), background, dtype=np.uint8)
    start, stop = max(top, sample_top), min(bottom, sample_bottom)
    begin, end = max(left, sample_left), min(right, sample_right)
    if start < stop and begin < end:
        stream.seek(row["pixels"][0])
        for number, length in row["channels"]:
            if number != channel:
                stream.seek(length, 1)
                continue
            pixels = unpack_channel(stream.read(length), height, width)
            mask[start - sample_top:stop - sample_top, begin - sample_left:end - sample_left] = pixels[
                start - top:stop - top, begin - left:end - left
            ]
            break
    return 255 - mask if flags & 4 else mask


def layer_paths(document, layer, palette):
    single = dict(document, layers=[layer], unsupported=[])
    return authored_asset(single, palette)["paths"]


def element_defs(root, index, path):
    geometry, _, _, _, style = path
    stroke = style.get("stroke")
    rule = style["fillRule"]
    if not stroke:
        return ET.SubElement(root, "path", {"d": geometry, "fill-rule": rule, "fill": "white"})
    clip = None
    mask = None
    width = stroke["width"]
    align = stroke["align"]
    if align in ("inside", "outside"):
        width *= 2
        resource_id = f"outline-{index}"
        if align == "inside":
            region = ET.SubElement(root, "clipPath", {"id": resource_id})
            ET.SubElement(region, "path", {"d": geometry, "clip-rule": rule})
            clip = f"url(#{resource_id})"
        else:
            region = ET.SubElement(root, "mask", {"id": resource_id, "maskUnits": "userSpaceOnUse"})
            ET.SubElement(region, "rect", {"x": "-100000", "y": "-100000", "width": "200000", "height": "200000", "fill": "white"})
            ET.SubElement(region, "path", {"d": geometry, "fill-rule": rule, "fill": "black"})
            mask = f"url(#{resource_id})"
    outline = ET.SubElement(root, "path", {
        "d": geometry, "fill": "none", "stroke": "white", "stroke-width": number(width),
        "stroke-linecap": stroke["cap"], "stroke-linejoin": stroke["join"],
        "stroke-miterlimit": number(stroke["miterLimit"]),
    })
    if stroke["dash"]:
        outline.set("stroke-dasharray", " ".join(map(number, stroke["dash"])))
        outline.set("stroke-dashoffset", number(stroke["dashOffset"]))
    if clip:
        outline.set("clip-path", clip)
    if mask:
        outline.set("mask", mask)
    return outline


def coverage_svg(paths, bounds):
    x, y, right, bottom = bounds
    w, h = right - x, bottom - y
    root = ET.Element("svg", {
        "xmlns": "http://www.w3.org/2000/svg", "width": str(w), "height": str(h * 2),
        "viewBox": f"{x} {y} {w} {h * 2}",
    })
    clip = ET.SubElement(root, "clipPath", {"id": "tile"})
    ET.SubElement(clip, "rect", {"x": str(x), "y": str(y), "width": str(w), "height": str(h)})
    for index, path in enumerate(paths):
        is_stroke = bool(path[4].get("stroke"))
        part = ET.SubElement(root, "g", {"transform": f"translate(0 {h if is_stroke else 0})", "clip-path": "url(#tile)"})
        element_defs(part, index, path)
    return ET.tostring(root, encoding="unicode"), w, h * 2


def axis_parameters(gradient, x, y):
    if isinstance(gradient, list):
        x1, y1, x2, y2, _ = gradient
        dx, dy = x2 - x1, y2 - y1
        return (dx * (x - x1) + dy * (y - y1)) / max(dx * dx + dy * dy, 1e-8)
    cx, cy = gradient["cx"], gradient["cy"]
    theta = np.radians(gradient.get("rotation", 0))
    dx, dy = x - cx, y - cy
    u = (dx * np.cos(theta) + dy * np.sin(theta)) / max(gradient["rx"], 1e-8)
    v = (-dx * np.sin(theta) + dy * np.cos(theta)) / max(gradient["ry"], 1e-8)
    return np.hypot(u, v)


def stop_array(gradient):
    return gradient[-1] if isinstance(gradient, list) else gradient["stops"]


def read_stops(gradient, color=None):
    result = np.array([
        [at, *bytes.fromhex(tint[1:]), opacity]
        for at, tint, opacity in stop_array(gradient)
    ]) if gradient else np.array([[0, *bytes.fromhex(color[1:]), 1.]])
    result[:, 1:4] /= 255
    return result


def predict(gradient, color, x, y):
    axis = axis_parameters(gradient, x, y) if gradient else np.zeros_like(np.broadcast_arrays(x, y)[0])
    stops = read_stops(gradient, color)
    return np.stack([np.interp(axis, stops[:, 0], stops[:, i]) for i in range(1, 5)], axis=-1)


def blend_stops(axis, rgba, weights, gradient):
    values = np.clip(axis, 0, 1)
    groups = np.minimum((32 * values).astype(int), 31)
    samples = []
    for index in range(32):
        cluster = groups == index
        if not np.any(cluster):
            continue
        reliable = cluster & (weights >= np.max(weights[cluster]) * .84)
        colors = rgba[reliable]
        if len(colors) == 0:
            continue
        key = float(np.median(values[reliable]))
        color = np.median(colors, axis=0)
        visible = colors[:, 3] > .02
        if visible.any():
            color[:3] = np.median(colors[visible, :3], axis=0)
        samples.append((key, color))
    if len(samples) < 4:
        return None
    result = deepcopy(gradient)
    stops = []
    for position, rgba in samples:
        swatch = "#" + bytes(np.round(np.clip(rgba[:3], 0, 1) * 255).astype(np.uint8)).hex()
        stops.append([round(position, 5), swatch, round(float(np.clip(rgba[3], 0, 1)), 4)])
    stop_array(result)[:] = stops
    return result


def adjusted_gradient(gradient, cache, coverage, x, y, exclude=None):
    if not gradient:
        return None
    selected = coverage > .19
    if exclude is not None:
        selected &= exclude < .07
    if selected.sum() < 18:
        return None
    alpha = np.minimum(np.divide(cache[:, :, 3], coverage, out=np.zeros_like(coverage), where=coverage > 0), 1)
    colors = np.dstack((cache[:, :, :3], alpha))
    axis = axis_parameters(gradient, x, y)
    return blend_stops(axis[selected], colors[selected], coverage[selected], gradient)


def mask_axis(mask, bounds, color):
    x1, y1, x2, y2 = bounds
    x_spread = np.var(np.mean(mask, axis=0))
    y_spread = np.var(np.mean(mask, axis=1))
    if x_spread >= y_spread:
        y2 = y1
    else:
        x2 = x1
    return [x1, y1, x2, y2, [[0, color, 1], [1, color, 1]]]


def calibrated_paths(paths, pixels, masks, bounds, source_mask=None):
    """Return native path tuples whose gradient paints match the source layer."""
    h = pixels.shape[0]
    fill_coverage, stroke_coverage = masks[:h], masks[h:]
    left, top = bounds[:2]
    x = np.arange(left + .5, left + .5 + pixels.shape[1])[None, :]
    y = np.arange(top + .5, top + .5 + h)[:, None]
    cache = pixels / 255.0
    if source_mask is not None:
        cache[:, :, 3] *= source_mask
    fill = next((p for p in paths if not p[4].get("stroke")), None)
    if fill:
        gradient = fill[3] or (mask_axis(source_mask, bounds, fill[1]) if source_mask is not None else None)
        fitted = adjusted_gradient(gradient, cache, fill_coverage, x, y, stroke_coverage)
        if fitted:
            for path in paths:
                if not path[4].get("stroke"):
                    path[3] = fitted
    stroke = next((p for p in paths if p[4].get("stroke")), None)
    if stroke and (stroke[3] or source_mask is not None):
        gradient = stroke[3] or mask_axis(source_mask, bounds, stroke[1])
        paint = cache if fill is None else uncomposite_fill(cache, fill, fill_coverage, x, y)
        fitted = adjusted_gradient(gradient, paint, stroke_coverage, x, y)
        if fitted:
            for path in paths:
                if path[4].get("stroke"):
                    path[3] = fitted
    return paths


def uncomposite_fill(cache, fill, coverage, x, y):
    bottom = predict(fill[3], fill[1], x, y)
    bottom_alpha = (coverage * bottom[:, :, 3])[:, :, None]
    combined_alpha = cache[:, :, 3:]
    top_alpha = np.clip((combined_alpha - bottom_alpha) / np.maximum(1 - bottom_alpha, 0.001), 0, 1)
    top_color = (cache[:, :, :3] * combined_alpha - bottom[:, :, :3] * bottom_alpha * (1 - top_alpha))
    return np.concatenate((np.clip(top_color / np.maximum(top_alpha, .001), 0, 1), top_alpha), axis=2)


def prepare_calibration(source, descriptions, include_pixel_masks):
    jobs, colors, ordered = [], {}, {}
    with source.open("rb") as stream:
        rows = {row["id"]: row for row in catalog(stream)[5] if row["section"] != 3}
        for name, doc, palette in descriptions:
            ordered[name] = []
            if doc["unsupported"]:
                continue
            for layer in doc["layers"]:
                paths = layer_paths(doc, layer, palette)
                ordered[name].append((layer, paths))
                row = rows[layer["id"]]
                combined_mask = None
                if include_pixel_masks:
                    for state in [layer, *layer["ancestors"]]:
                        if not state["pixelMask"]:
                            continue
                        mask = pixel_mask(stream, rows[state["id"]], row["box"])
                        if mask is not None and np.min(mask) < 255:
                            current = mask / 255.0
                            combined_mask = current if combined_mask is None else combined_mask * current
                if not any(path[3] for path in paths) and combined_mask is None:
                    continue
                cache = cached_layer_pixels(stream, row)
                if cache is None:
                    continue
                svg, width, height = coverage_svg(paths, layer["bounds"])
                filename = f"{name}-{layer['id']}.png"
                jobs.append(dict(svg=svg, width=width, height=height, filename=filename))
                colors[filename] = (cache, combined_mask)
    return jobs, colors, ordered


def calibrate_assets(source, descriptions, include_pixel_masks=False, transform_paths=None):
    """Yield (name, vector) for the supplied clean layer selections from one PSD."""
    descriptions = list(descriptions)
    with tempfile.TemporaryDirectory(prefix="psd-paints-") as directory:
        work = Path(directory)
        jobs, colors, ordered = prepare_calibration(source, descriptions, include_pixel_masks)
        if jobs:
            job_file = work / "jobs.json"
            job_file.write_text(json.dumps({"jobs": jobs, "output": str(work)}), encoding="utf-8")
            subprocess.run(["node", str(Path(__file__).with_name("render_path_masks.cjs")), str(job_file)], check=True)
        for name, document, palette in descriptions:
            if document["unsupported"]:
                raise UnsupportedShape(f"{name} contains unsupported source layers")
            out = []
            for layer, paths in ordered[name]:
                filename = f"{name}-{layer['id']}.png"
                if filename in colors:
                    with Image.open(work / filename) as file:
                        alpha = np.asarray(file.convert("RGBA"))[:, :, 3] / 255.0
                    pixels, source_mask = colors[filename]
                    paths = calibrated_paths(paths, pixels, alpha, layer["bounds"], source_mask)
                if transform_paths is not None:
                    paths = transform_paths(name, document, layer, paths)
                out.extend(path for path in paths if path[2] > 0)
            yield name, {"authoredGeometry": True, "palette": palette, "paths": out}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("layers", type=Path, help="native_vector_shapes.py JSON")
    parser.add_argument("--palette", nargs=2, required=True)
    args = parser.parse_args()
    document = json.loads(args.layers.read_text(encoding="utf-8"))
    for _, asset in calibrate_assets(args.source, [(args.layers.stem, document, args.palette)]):
        print(json.dumps(asset, separators=(",", ":")))


if __name__ == "__main__":
    main()
