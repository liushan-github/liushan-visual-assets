#!/usr/bin/env python3
"""Repaint both TOP25 variants from the material PSD vector extraction.

The two Photoshop exports have identical geometry. Preserve the angled spine,
underlines and wing tips, and sample each text-free export for its own paints.
Run with --out src/assets/psd-authored to regenerate both JSON files.
"""
import argparse
from copy import deepcopy
import json
from pathlib import Path
import re

import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parents[2]
TITLES = ('main-material-025', 'main-set64-025')


def point_list(d):
    return np.array(re.findall(r'-?\d+(?:\.\d+)?', d), dtype=float).reshape(-1, 2)


def rgb(color):
    return '#' + bytes(np.clip(color, 0, 255).round().astype(np.uint8)).hex()


def rounded(value):
    return round(float(value), 5)


def field_gradient(pixels):
    # A vertical strip between the wing tip and the central bloom exposes the
    # whole header gradient. Weight RGB by alpha so dark stops retain their hue.
    stops = []
    for y in (0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 118, 124):
        strip = pixels[y, 815:860]
        alpha = strip[:, 3]
        color = rgb(alpha @ strip[:, :3] / alpha.sum())
        stops.append([rounded(y / 124), color, rounded(alpha.mean() / 255)])
    return [0, .5, 0, 124.5, stops]


def edge_mask(line):
    # Project the stroke's PSD mask onto its centerline. Applying the entire
    # bounded mask to the outer glow would chop off the light below the knees.
    mask = line[4]['paintMask']
    xy = point_list(line[0])
    xs = np.unique(np.r_[np.linspace(xy[0, 0], xy[-1, 0], 70), xy[:, 0]])
    positions = (xs - mask['x']) / mask['width']
    profile = []
    for row in mask['rows']:
        stops = np.array([(offset, alpha) for offset, _, alpha in row['stops']])
        profile.append(np.interp(positions, *stops.T))
    ys = [row['y'] for row in mask['rows']]
    result = []
    for x, y, col in zip(xs, np.interp(xs, *xy.T), np.array(profile).T):
        opacity = np.interp(y, ys, col)
        result.append([rounded((x - xs[0]) / np.ptp(xs)), '#ffffff', rounded(opacity)])
    return [xs[0], 0, xs[-1], 0, result]


def repaint_underline(path, pixels):
    coords = point_list(path[0])
    coords = coords[coords[:, 0].argsort()]
    x0, _, x1, _, original = path[3]
    stops = [original[0]]
    for x in np.linspace(x0, x1, 36).astype(int):
        y = int(np.interp(x, *coords.T))
        red, _, _, alpha = pixels[y, x]
        # Leave the yellow insert and the translucent end fades on their native layers.
        if red <= 185 and alpha >= 245 and x0 < x + .5 < x1:
            stops.append([rounded((x + .5 - x0) / (x1 - x0)), rgb(pixels[y, x, :3]), 1])
    path[3][-1] = [*stops, original[-1]]


def light_mask(glow, pixels):
    """Estimate the asymmetric envelope independently of the sharp white line."""
    x0, width = 870, 205
    xs = np.arange(x0, x0 + width + 1)
    ys = np.arange(82, 150)
    distance = ys[:, None] + .5 - np.interp(xs, *point_list(glow[0]).T)
    left, _, right, _, stops = glow[4]['paintMask']
    opacity = np.interp(xs, *np.array([(left + (right - left) * t, a) for t, _, a in stops]).T)
    # The blue border halo peaks at about 18.5% coverage with sigma near 9 px.
    halo = .185 * opacity * np.exp(-.5 * (distance / 9) ** 2)
    fill = pixels[ys, 815:855, 3].mean(axis=1)[:, None] / 255
    background = np.where(distance < 0, fill, 0)
    background += (1 - background) * halo
    alpha = pixels[ys[:, None], xs, 3] / 255
    coverage = np.clip((alpha - background) / (1 - background), 0, 1)
    for j in range(len(xs)):
        visible = abs(distance[:, j]) > 3.2
        coverage[:, j] = np.interp(ys, ys[visible], coverage[visible, j])

    # Sparse control points cover the falloff above and below the highlight.
    rows = []
    for y in (82, 85, 89, 92, 97, 101, 105, 110, 114, 117, 120, 124, 128, 132, 136, 142, 149):
        controls = []
        for x in (870, 878, 886, 894, 902, 910, 922, 935, 950, 965, 980, 995, 1010,
                  1024, 1035, 1045, 1052, 1061, 1075):
            j = x - x0
            patch = coverage[max(0, y-83):y-80, max(0, j-2):j+3]
            level = rounded(np.median(patch)) if 0 < j < width else 0
            controls.append([rounded(j / width), '#ffffff', level])
        rows.append({'y': y + .5, 'stops': controls})
    return {'type': 'surface', 'x': x0, 'width': width, 'rows': rows}


def flare(cy, rx, ry, stops):
    radial = {'type': 'radial', 'cx': 965.5, 'cy': cy, 'rx': rx, 'ry': ry, 'stops': stops}
    return ['M870 82H1075V150H870Z', stops[0][1], 1, radial, {'blendMode': 'screen'}]


def calibrate(asset, pixels):
    paths = asset['paths']
    if len(paths) == 13:
        # Native extraction includes solid backup paints under the corresponding
        # gradient strokes. Compositing both doubles coverage on their edges.
        for index in (8, 3, 0):
            del paths[index]
    elif len(paths) == 12:
        del paths[10:]  # Refit an already calibrated asset without stacking highlights.
    else:
        raise ValueError('Unexpected TOP25 layer order')
    body, glow, line, _, bloom = paths[4:9]
    if glow[0] != line[0] or bloom[3]['type'] != 'radial':
        raise ValueError('Missing TOP25 spine or bloom')
    for index in (0, 2):
        repaint_underline(paths[index], pixels)
    body[3] = field_gradient(pixels)
    body[4].pop('paintMask', None)
    glow[4]['stroke']['width'] = 2 * line[4]['stroke']['width']
    glow[4]['paintMask'] = edge_mask(line)
    glow[4]['blendMode'] = 'screen'
    line[3] = [0, 54, 0, 132, [[0, '#4a51c4', 1], [.37, '#8388d7', 1],
                              [.81, '#e2e5f9', 1], [1, '#ffffff', 1]]]

    # Keep the ambient pool, cyan streak and smaller white focal spot separate.
    bloom[4]['paintMask'] = light_mask(glow, pixels)
    bloom[3].update(cx=965.6, ry=54, stops=[
        [0, '#66e5ff', 1], [.016, '#5fe2fe', 1], [.036, '#4bc1eb', 1],
        [.056, '#309bd4', 1], [.076, '#1b78b6', 1], [.096, '#105591', 1],
        [.116, '#10447f', 1], [.14, '#0e376b', 1], [.178, '#0a2956', 1],
        [.22, '#0a1c42', 1], [.28, '#091531', 1], [.36, '#101124', 1],
        [.6, '#0d1420', 1], [1, '#0b111e', 1],
    ])
    paths.append(flare(116.7, 70, 3.8, [
        [0, '#7dffff', .75], [.16, '#1cefff', .65], [.45, '#07bcff', .42],
        [.68, '#00aaff', .23], [1, '#0099ff', 0],
    ]))
    paths.append(flare(116.4, 8, 2.1, [
        [0, '#ffffff', 1], [.23, '#f1ffff', .77], [.69, '#a0faff', .2], [1, '#8aefff', 0],
    ]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--source', type=Path, default=ROOT / 'src/assets/psd-authored/main-material-025.json')
    args = parser.parse_args()
    source = json.loads(args.source.read_text())
    args.out.mkdir(parents=True, exist_ok=True)
    for key in TITLES:
        reference, = (ROOT / 'Photoshop无字切图').rglob(f'*__{key}.png')
        with Image.open(reference) as image:
            if image.size != (1920, 150):
                raise ValueError(f'{key}: unexpected dimensions')
            pixels = np.asarray(image.convert('RGBA'), dtype=float)
        asset = deepcopy(source)
        calibrate(asset, pixels)
        output = args.out / f'{key}.json'
        output.write_text(json.dumps(asset, separators=(',', ':'), allow_nan=False) + '\n')
        print(f'{key}: {len(asset["paths"])} vector paths')


if __name__ == '__main__':
    main()
