"""Reconstruct the native dial and one-sided strokes of main-scene-004."""
import argparse
import json
import math
from pathlib import Path

import cv2
import numpy as np

from author_title_layers import from_document, flatten_leaves, ROOT, source_plan
from calibrate_native_paints import cached_layer_pixels
from rebuild_layer_paints import trim_keys, hex_rgb
from split_native_group import catalog


def arc_path(start, end, cx=62, cy=118, radius=60):
    def point(angle):
        angle = math.radians(angle)
        return f'{cx + radius * math.cos(angle):.4f} {cy + radius * math.sin(angle):.4f}'
    return f'M{point(start)}A{radius} {radius} 0 0 1 {point(end)}'


def dash_intervals(cache, box, source_bounds):
    top, left = box[:2]
    ts = np.arange(2880) * np.pi / 1440
    sx = source_bounds[0] + 62 - left - .5
    sy = source_bounds[1] + 118 - top - .5
    x = (sx + 60 * np.cos(ts)).astype('float32')[None, :]
    y = (sy + 60 * np.sin(ts)).astype('float32')[None, :]
    coverage = cv2.remap(cache[:, :, 3], x, y, cv2.INTER_LINEAR)[0].astype(float)
    solid = coverage > 127.5
    transitions = np.flatnonzero(solid != np.roll(solid, 1))
    markers = []
    for index in transitions:
        previous, current = coverage[index - 1], coverage[index]
        markers.append(((index - 1 + (127.5 - previous) / (current - previous)) / 8, solid[index]))
    starts = [at for at, state in markers if state]
    ends = [at for at, state in markers if not state]
    return [(start, min(end if end > start else end + 360 for end in ends)) for start in starts]


def paint_open_path(path, layer_pixels, local_bounds, end):
    w = layer_pixels.shape[1]
    column = np.arange(w)
    pixels = layer_pixels[layer_pixels[:, :, 3].argmax(axis=0), column]
    active = pixels[:, 3] > 1
    positions = np.arange(w)[active] + local_bounds[0] + .5
    sample = pixels[active].astype(float)
    indices = trim_keys(positions, sample, tolerance=2, limit=16)
    begin_x = positions[0]
    end_x = local_bounds[0] + w
    stops = [[round((positions[i] - begin_x) / (end_x - begin_x), 5),
              hex_rgb(sample[i, :3]), round(sample[i, 3] / 255, 5)] for i in indices]
    stops.append([1, stops[-1][1], 0])
    path[3] = [begin_x, 0, end_x, 0, stops]
    path[4]['stroke']['width'] *= 2
    path[4]['paintClip'] = {'d': path[0] + f'L{end} 200H0V0L{begin_x-14:g} 0Z'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    key = 'main-scene-004'
    source, bounds = source_plan()[key]
    hierarchy = json.loads((ROOT / 'src/assets/psd-title-hierarchy.json').read_text())
    palette = json.loads((ROOT / 'src/assets/psd-vectors' / (key + '.json')).read_text())['palette']
    vector, _ = from_document(source, bounds, flatten_leaves(hierarchy[key]), palette)
    with source.open('rb') as stream:
        ids = {1274, 1278, 1279}
        rows = {r['id']: r for r in catalog(stream)[5] if r['id'] in ids}
        def cache(layer):
            return cached_layer_pixels(stream, rows[layer])
        arcs = dash_intervals(cache(1274), rows[1274]['box'], bounds)
        vector['paths'][0] = [''.join(arc_path(start, end) for start, end in arcs),
                              '#0096ff', 1, None, {'stroke': {'width': 10, 'align': 'center', 'cap': 'butt'}}]
        for path_idx, layer, end in [(3, 1278, 658), (4, 1279, 862)]:
            y, x, b, r = rows[layer]['box']
            paint_open_path(vector['paths'][path_idx], cache(layer), (x - bounds[0], y - bounds[1]), end)
    args.output.write_text(json.dumps(vector, separators=(',', ':')) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
