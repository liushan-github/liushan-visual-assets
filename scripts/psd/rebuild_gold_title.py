#!/usr/bin/env python3
"""Rebuild both TOP3 title variants from their PSD and embedded PSB geometry.

The 21 laid-out strokes are read directly from the linked PSB shape layers,
then transformed by each instance's native placement. Use --from-authored DIR
to register an existing native extraction without reopening the PSDs.
The matching Photoshop cutouts supply paint and registration measurements only.
"""
import argparse
from io import BytesIO
import json
from pathlib import Path
import re
import struct

import numpy as np
from PIL import Image

from calibrate_native_paints import cached_layer_pixels, pixel_mask
from native_vector_shapes import (
    Canvas, authored_asset, extract_psd, extract_stroke, extract_subpaths,
    hex_color, descriptor_field, tag_data,
)
from rebuild_pixel_shapes import _outline
from split_native_group import catalog, skip_block, uint

ROOT = Path(__file__).resolve().parents[2]
PALETTE = ['#fcc000', '#fff2c8']
RIBS = (8949, 8956)
ICONS = (8962, 8963, 8965, 8969, 8972)
STREAK = 8961
LAYOUTS = {
    'main-material-011': ('大标题PSD素材.psd', 1693),
    'main-set64-011': ('大标题合集-64个.psd', 1839),
}


def embedded_assets(stream, rows, tail, end):
    placements = {}
    selected = (*RIBS, *ICONS, STREAK)
    identifiers = set()
    for number in selected:
        placed = tag_data(stream, rows[number], b'PlLd')
        n = placed[8]
        uid = placed[9:9 + n].lower()
        geometry = struct.unpack_from('>8d', placed, 25 + n)
        placements[number] = (uid, np.array(geometry).reshape(4, 2))
        identifiers.add(uid)

    stream.seek(tail)
    skip_block(stream)
    block = stream.tell()
    payloads = {}
    while block + 12 <= end and len(payloads) < len(identifiers):
        stream.seek(block)
        _, tag, size = struct.unpack('>4s4sI', stream.read(12))
        stop = stream.tell() + size
        if tag in (b'lnkD', b'lnk2', b'lnk3', b'lnkE'):
            while stream.tell() + 8 <= stop:
                entry = stream.tell()
                length = uint(stream, 8)
                kind = stream.read(4)
                stream.seek(4, 1)
                uid = stream.read(uint(stream, 1)).lower()
                if uid in identifiers and kind == b'liFD':
                    name_length = uint(stream, 4)
                    stream.seek(name_length * 2, 1)
                    format_code, _, payload_size, options = struct.unpack('>4s4sQB', stream.read(17))
                    if options:
                        mark = b'8BPS' if format_code == b'8BPB' else b'\x89PNG\r\n\x1a\n'
                        header = stream.read(1024)
                        offset = header.find(mark)
                        if offset < 0:
                            raise ValueError(f'unknown embedded format: {format_code!r}')
                        stream.seek(offset - len(header), 1)
                    payloads[uid] = stream.read(payload_size)
                stream.seek(entry + 8 + length + (-length) % 4)
        block = stop + (-size) % 4
    if identifiers != payloads.keys():
        raise ValueError('A TOP3 smart object has no embedded asset')
    return {i: (payloads[uid], transform) for i, (uid, transform) in placements.items()}


def native_ribs(payload):
    """Read the shape descriptors in the 8-bit PSB that defines the two fans."""
    stream = BytesIO(payload)
    header = stream.read(26)
    if not header.startswith(b'8BPS\0\2'):
        raise ValueError('expected the original Photoshop Large Document')
    _, height, width, _, _ = struct.unpack('>HIIHH', header[12:])
    skip_block(stream)
    skip_block(stream)
    stream.seek(16, 1)
    count = abs(struct.unpack('>h', stream.read(2))[0])
    canvas = Canvas(width, height, (0, 0, width, height))
    strokes = []
    for _ in range(count):
        stream.seek(16, 1)
        channels = uint(stream, 2)
        stream.seek(10 * channels + 12, 1)
        length = uint(stream, 4)
        end = stream.tell() + length
        skip_block(stream)
        skip_block(stream)
        name_size = uint(stream, 1)
        stream.seek(name_size + (-(1 + name_size)) % 4, 1)
        tags = {}
        while stream.tell() + 12 <= end:
            signature, key = struct.unpack('>4s4s', stream.read(8))
            size = uint(stream, 8 if signature == b'8B64' else 4)
            start = stream.tell()
            if key in (b'vmsk', b'vstk'):
                tags[key] = stream.read(size)
            stream.seek(start + size + size % 2)
        stream.seek(end)
        if b'vmsk' not in tags:
            continue
        _, _, parts = extract_subpaths(tags[b'vmsk'], canvas)
        stroke = extract_stroke(tags.get(b'vstk'), None, 72)
        if len(parts) != 1 or parts[0]['closed'] or not stroke:
            raise ValueError('the linked PSB rib is no longer an open stroked shape')
        segments = np.array(re.findall(r'-?\d+(?:\.\d+)?', parts[0]['d']), dtype=float)
        if len(segments) != 4:
            raise ValueError('expected two endpoints in each native rib')
        strokes.append((segments.reshape(2, 2), stroke['width']))
    if len(strokes) != 21:
        raise ValueError(f'expected 21 PSD paths, found {len(strokes)}')
    return width, height, strokes


def point(value):
    return f'{value[0]:.4f} {value[1]:.4f}'


def placement(quad, width, height, top):
    q0, q1, q2, q3 = quad
    if not np.allclose(q1 + q3, q0 + q2):
        raise ValueError('TOP3 placements must be affine')
    axes = np.stack(((q1 - q0) / width, (q3 - q0) / height))
    origin = q0 - np.array([0, top])
    return lambda p: p @ axes + origin


def rgb_color(values):
    return '#' + bytes(np.rint(np.clip(values, 0, 255)).astype(np.uint8)).hex()


def draw_ribs(stream, row, smart, top):
    payload, quad = smart
    width, height, strokes = native_ribs(payload)
    transform = placement(quad, width, height, top)
    y0, x0, y1, x1 = row['box']
    mask = pixel_mask(stream, row, row['box'])
    alpha = np.median(mask, axis=0) / 255
    samples_x = np.arange(len(alpha)) + x0 + .5
    white = np.array([255, 253, 247])
    gold = np.array([252, 192, 0])
    output = []
    for (start, end), thickness in strokes:
        delta = end - start
        normal = np.array([-delta[1], delta[0]]) * thickness / (2 * np.linalg.norm(delta))
        corners = [transform(p) for p in (start + normal, end + normal, end - normal, start - normal)]
        outline = 'M' + 'L'.join(map(point, corners)) + 'Z'
        begin, finish = transform(start), transform(end)
        stops = []
        for offset in np.linspace(0, 1, 7):
            x, y = begin + offset * (finish - begin)
            mix = np.clip((y - (y0 - top)) / (y1 - y0), 0, 1)
            stops.append([round(float(offset), 4), rgb_color(white * (1 - mix) + gold * mix),
                          round(float(np.interp(x, samples_x, alpha)), 4)])
        output.append([outline, PALETTE[0], 1, [
            round(float(begin[0]), 4), round(float(begin[1]), 4),
            round(float(finish[0]), 4), round(float(finish[1]), 4), stops,
        ]])
    return output


def draw_icon(stream, row, smart, top):
    payload, quad = smart
    with Image.open(BytesIO(payload)) as image:
        alpha = np.asarray(image.convert('RGBA'))[:, :, 3]
    shape = _outline(alpha, 0, 0, 255)
    transform = placement(quad, alpha.shape[1], alpha.shape[0], top)

    def scale_path(match):
        coordinates = np.asarray(match[2].split(), dtype=float).reshape(-1, 2)
        return match[1] + ' '.join(point(transform(xy)) for xy in coordinates)

    path = re.sub(r'([MLC])([-. 0-9]+)', scale_path, shape)
    chroma = hex_color(descriptor_field(tag_data(stream, row, b'lfx2'), b'SoFi'))
    return [[path, chroma, 1, None, {'fillRule': 'evenodd'}]]


def draw_streak(stream, row, smart, top):
    # Two native three-pixel rectangles in the second PSB lie at y92 and y99.
    # Photoshop adds one broad blurred light field behind them.
    blend = hex_color(descriptor_field(tag_data(stream, row, b'lfx2'), b'SoFi'))
    alpha = cached_layer_pixels(stream, row)[:, :, 3].astype(float)
    y0, x0, y1, x1 = row['box']
    quad = smart[1]
    placement_y = quad[0, 1]
    center_y = placement_y + 97.5 - top
    wx = x1 - x0
    cx = x0 + .47 * wx
    paths = [[f'M{x0} {y0 - top}H{x1}V{y1 - top}H{x0}Z', blend, 1, {
        'type': 'radial', 'cx': round(cx, 4), 'cy': center_y, 'rx': .57 * wx, 'ry': 24.5,
        'stops': [[0, blend, .21], [.2, blend, .175], [.45, blend, .115],
                  [.71, blend, .046], [1, blend, 0]],
    }]]
    for y in [92, 99]:
        ys = int(placement_y + y)
        offset = ys - y0
        horizontal = alpha[offset + 1]
        ambient = .5 * (alpha[offset - 2] + alpha[offset + 4])
        coverage = np.maximum(horizontal - ambient, 0) / np.maximum(255 - ambient, 1)
        marks = np.linspace(0, wx - 1, 21).astype(int)
        y_start = ys - top
        stops = [[round(float(p / (wx - 1)), 5), blend, round(float(coverage[p]), 4)] for p in marks]
        stops[0][2] = stops[-1][2] = 0
        paths.append([f'M{x0} {y_start}H{x1}V{y_start + 3}H{x0}Z', blend, 1,
                      [x0 + .5, y_start, x1 - .5, y_start, stops]])
    return paths


def draw_native(native, layer):
    paths = authored_asset(dict(native, layers=[layer], unsupported=[]), PALETTE)['paths']
    if layer['id'] not in {8945, 8946, 8952, 8953}:
        return paths
    # Photoshop puts these open, inside-aligned strokes on the left side of
    # their direction. SVG treats an open stroke as centered, so clip the other side.
    path, _, _, _, style = paths[0]
    coordinates = list(map(float, re.findall(r'-?\d+(?:\.\d+)?', path)))
    start_x, end_x = coordinates[0], coordinates[-2]
    limit = 85 if end_x > start_x else 0
    style['paintClip'] = {'d': path + f'L{end_x} {limit}H{start_x}Z'}
    style['stroke']['width'] *= 2
    return paths


def rebuild(filename, top):
    source = ROOT.parent / filename
    native = extract_psd(source, (0, top, 1920, top + 85), range(8945, 8974), True)
    editable = {shape['id']: shape for shape in native['layers']}
    paths = []
    with source.open('rb') as stream:
        _, _, _, _, _, entries, tail, end = catalog(stream)
        rows = {row['id']: row for row in entries if row['id'] in editable or row['id'] in (*RIBS, *ICONS, STREAK)}
        smart = embedded_assets(stream, rows, tail, end)
        for uid in sorted(rows):
            if uid in editable:
                paths.extend(draw_native(native, editable[uid]))
            elif uid in RIBS:
                paths.extend(draw_ribs(stream, rows[uid], smart[uid], top))
            elif uid in ICONS:
                paths.extend(draw_icon(stream, rows[uid], smart[uid], top))
            else:
                paths.extend(draw_streak(stream, rows[uid], smart[uid], top))
    return {'authoredGeometry': True, 'palette': PALETTE, 'paths': paths}



def coordinates(d):
    return np.array(re.findall(r'-?\d+(?:\.\d+)?', d), dtype=float).reshape(-1, 2)


def register_ribs(paths, cut):
    """Fit one translation per placed fan. Never rotate or trace its 21 strokes."""
    endpoints = np.array([path[3][:4] for path in paths])
    x0, y0, x1, y1 = endpoints.T
    slopes = (x1 - x0) / (y1 - y0)
    shapes = np.array([coordinates(path[0]) for path in paths])
    span = shapes[:, 0] - shapes[:, 3]
    widths = abs(span[:, 0] - slopes * span[:, 1])
    masks = [np.array([(t, a) for t, _, a in p[3][-1]]) for p in paths]
    cols = np.arange(int(endpoints[:, ::2].min()) - 3, int(endpoints[:, ::2].max()) + 4)
    rows = range(int(y0.min()), int(y1.max()) + 1)
    shift = np.zeros_like(x0)
    # The apparent x displacement in a horizontal slice is dx - slope * dy.
    # Reassign coverage to the nearest rib after each fit. Ignore the end caps.
    for _ in range(4):
        samples = []
        for row in rows:
            t = (row + .5 - y0) / (y1 - y0)
            x = x0 + slopes * (row + .5 - y0)
            residual = cols + .5 - x[:, None]
            distance = abs(residual - shift[:, None])
            nearest = distance.argmin(axis=0) == np.arange(len(paths))[:, None]
            ink = nearest * (distance < 2.2) * cut[row, cols, 3] / 255
            for k in np.flatnonzero((t > .08) & (t < .92)):
                mass = ink[k].sum()
                if mass < .03:
                    continue
                alpha = np.interp(t[k], *masks[k].T)
                samples.append([slopes[k], ink[k] @ residual[k] / mass, mass / (alpha * widths[k])])
        slope, error, coverage = np.array(samples).T
        neg_dy, dx = np.polyfit(slope, error, 1)
        shift = dx + neg_dy * slopes
    offset = np.array([dx, -neg_dy])
    # A shared width correction by slope avoids fitting antialias noise to each edge.
    growth = np.polyval(np.polyfit(slope, coverage, 1), slopes)
    if np.max(abs(offset)) > 1 or np.max(abs(growth - 1)) > .2:
        raise ValueError('Unexpected TOP3 registration. Check the Photoshop layer group.')

    colors = []
    for row in rows:
        x = x0 + slopes * (row + .5 - y0) + shift
        in_band = (abs(x[:, None] - cols - .5) < 1.65) & (row + 1 > y0[:, None]) & (row < y1[:, None] + 1)
        ink = cut[row, cols, 3] * in_band.any(axis=0)
        if ink.sum() > 2:
            colors.append([row + .5, *(ink @ cut[row, cols, :3] / ink.sum())])
    samples = np.array(colors)
    for i, (path, shape) in enumerate(zip(paths, shapes)):
        center = endpoints[i].reshape(2, 2)
        spine = center[[0, 1, 1, 0]]
        shape = spine + (shape - spine) * growth[i] + offset
        path[0] = 'M' + 'L'.join(map(point, shape)) + 'Z'
        start, end = center + offset
        stops = []
        for t, _, alpha in path[3][4]:
            y = start[1] * (1 - t) + end[1] * t
            rgb = [np.interp(y, samples[:, 0], channel) for channel in samples[:, 1:].T]
            stops.append([t, rgb_color(rgb), alpha])
        path[3] = [*np.round(start, 5), *np.round(end, 5), stops]


def register_streak(paths, cut):
    """Separate the diffuse field, two narrow bars and the layer over the gold trim."""
    dim, glow, upper, lower = paths[51:55]
    tint = glow[1]
    x0, y0, _, y1 = map(int, re.findall(r'\d+', glow[0])[:4])
    # Limit estimation to the center trim. The native bounding box overlaps the right rail.
    x1 = int(coordinates(paths[50][0])[:, 0].max())
    cols = np.arange(x0, x1)
    ys = np.arange(y0, y1)
    alpha = cut[:, :, 3] / 255
    cx = int(glow[3]['cx'])
    profile = np.mean(alpha[y0:y1, cx-15:cx+15], axis=1)
    profile[(ys >= 58) & (ys < 68)] = profile[61 - y0]
    vertical = (profile + profile[::-1]) / 2
    # Only the bare halo appears on these rows.
    bare = np.array([55, 56, 57, 68, 69, 70])
    horizontal = np.mean(alpha[bare, x0:x1] / profile[bare - y0, None], axis=0)
    horizontal /= horizontal.max()

    def gradient(xs, values, y, color):
        indices = np.linspace(0, len(xs) - 1, 35).astype(int)
        stops = [[round(float(i / (len(xs) - 1)), 5), color, round(float(np.clip(values[i], 0, 1)), 5)]
                 for i in indices]
        stops[0][2] = stops[-1][2] = 0
        return [xs[0] + .5, y, xs[-1] + .5, y, stops]

    # Two orthogonal linear gradients reproduce the long, flat center of the light.
    stops = [[round(float((r - y0 + .5) / (y1 - y0)), 5), tint, round(float(q), 5)]
             for r, q in zip(ys, vertical)]
    glow[3] = [0, y0, 0, y1, [[0, tint, 0], *stops, [1, tint, 0]]]
    glow[4:] = [{'paintMask': gradient(cols, horizontal, (y0 + y1) / 2, '#ffffff')}]
    for bar, row in [(upper, 59), (lower, 66)]:
        ambient = horizontal * vertical[row - y0]
        coverage = (alpha[row, x0:x1] - ambient) / (1 - ambient)
        bar[3] = gradient(cols, coverage, row + .5, tint)
    left, right = int(dim[3][0]), int(dim[3][2])
    ambient = horizontal[left-x0:right-x0] * vertical[62 - y0]
    trim = np.median(alpha[62, x0:x0+15])
    coverage = 1 - (1 - alpha[62, left:right]) / (1 - ambient) / (1 - trim)
    dim[3] = gradient(np.arange(left, right), coverage, 63, dim[1])


def join_rails(paths):
    """Join both one-sided four-pixel strokes at their subpixel center seam."""
    rails = []
    for index in (1, 26):
        shape = coordinates(paths[index][0])
        delta = np.diff(shape, axis=0)
        normals = delta[:, ::-1] * [-1, 1] / np.linalg.norm(delta, axis=1)[:, None]
        offsets = normals[[0, 0, 1, 2]].copy()
        offsets[1:3] = ((normals[:-1] + normals[1:]) /
                        (1 + (normals[:-1] * normals[1:]).sum(axis=1)[:, None]))
        offsets[0, 0] = 0
        rails.append((shape, shape + paths[index][4]['stroke']['width'] / 2 * offsets))
    (rt, rb), (lb, lt) = rails
    corners = np.vstack((lt[:0:-1], rt, rb[::-1], lb[1:]))
    paths[1] = ['M' + 'L'.join(map(point, corners)) + 'Z', paths[1][1], 1, None, {'fillRule': 'nonzero'}]
    del paths[26]


def calibrate(asset, key):
    paths = asset['paths']
    if len(paths) == 62 and 'paintMask' in paths[51][-1]:
        return  # Already registered. Do not add a second displacement.
    if len(paths) != 63 or paths[52][3]['type'] != 'radial':
        raise ValueError('TOP3 native layer order changed')
    reference, = (ROOT / 'Photoshop无字切图').rglob(f'*__{key}.png')
    with Image.open(reference) as image:
        if image.size != (1920, 85):
            raise ValueError(f'{key}: unexpected cutout dimensions')
        cut = np.asarray(image.convert('RGBA'), dtype=float)
    register_ribs(paths[4:25], cut)
    register_ribs(paths[29:50], cut)
    register_streak(paths, cut)

    # Photoshop snaps the divider, dropdown indicator and unread badge to pixel bounds.
    paths[58][0] = re.sub(r'[\d.]+', lambda z: str(round(float(z[0]))), paths[58][0])
    x, y = coordinates(paths[60][0])[0].astype(int)
    rows, cols = np.where(cut[y-1:y+6, x-12:x+1, 3])
    left, right = x - 12 + cols.min(), x - 11 + cols.max()
    top, bottom = y - 1 + rows.min(), y + rows.max()
    paths[60][0] = f'M{right} {top}L{(left + right) / 2} {bottom}L{left} {top}Z'
    circle = coordinates(paths[62][0])
    rows, cols = np.where((cut[:, :, 3] > 0) & (cut[:, :, 1] < 80) & (cut[:, :, 0] > 225))
    normalized = (circle - circle.min(axis=0)) / np.ptp(circle, axis=0)
    points = normalized * [np.ptp(cols) + 1, np.ptp(rows) + 1] + [cols.min(), rows.min()]
    it = iter(points.flatten())
    paths[62][0] = re.sub(r'[\d.]+', lambda _: f'{next(it):.4f}', paths[62][0])
    join_rails(paths)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--from-authored', type=Path, help='directory of previously extracted TOP3 JSON files')
    options = parser.parse_args()
    options.out.mkdir(parents=True, exist_ok=True)
    for key, parameters in LAYOUTS.items():
        if options.from_authored:
            asset = json.loads((options.from_authored / (key + '.json')).read_text())
        else:
            asset = rebuild(*parameters)
        calibrate(asset, key)
        target = options.out / (key + '.json')
        target.write_text(json.dumps(asset, separators=(',', ':'), allow_nan=False) + '\n')
        print(f'{key}: {len(asset["paths"])} paths')


if __name__ == '__main__':
    main()
