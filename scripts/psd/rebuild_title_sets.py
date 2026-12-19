#!/usr/bin/env python3
"""Rebuild selected title styles from the two Photoshop title collections.

Original paths are color-calibrated using the source PSD layer cache. The
mirrored accents in 62-039 and the sampled inner shadow in 64-020 also use
vector paths. No cached bitmap is included in the generated JSON.
"""

import argparse
from copy import deepcopy
import json
from pathlib import Path
import re

from calibrate_native_paints import cached_layer_pixels, calibrate_assets
from native_vector_shapes import catalog, extract_psd, number

PROJECT = Path(__file__).resolve().parents[2]
PLAN = Path(__file__).with_name('photoshop-title-plan.jsxinc')
DESTINATION = PROJECT / 'src/assets/psd-authored'
SUPPORTED = ('main-set62-039', 'main-set62-056', 'main-set64-014', 'main-set64-020')

POINT = re.compile(r'(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)')


def documents():
    plan = PLAN.read_text(encoding='utf-8').split('=', 1)[1].strip().removesuffix(';')
    return {item['id']: (book['source'], item) for book in json.loads(plan) for item in book['items']}


def mirrored_paint(paths, transform, source_crop):
    """Transform the two duplicated source layers using their alpha registration."""
    scale_x, scale_y, dx, dy = transform
    left, top = source_crop[:2]
    # The registration was fitted against the source pixel centers.
    offset_x = dx + (scale_x - 1) * (left - .5)
    offset_y = dy + (scale_y - 1) * (top - .5)

    def position(x, y):
        return x * scale_x + offset_x, y * scale_y + offset_y

    def anchor(match):
        x, y = position(float(match[1]), float(match[2]))
        return f'{number(x)} {number(y)}'

    output = deepcopy(paths)
    for paint in output:
        paint[0] = POINT.sub(anchor, paint[0])
        gradient = paint[3]
        if gradient:
            if not isinstance(gradient, list):
                raise ValueError('Expected the linear gradient in the original left accent')
            ends = (*position(*gradient[:2]), *position(*gradient[2:4]))
            gradient[:4] = [round(value, 5) for value in ends]
    return output


def align_blue_rails(paths):
    """Recover the panel masks and stroke alignment from the textless PS crop."""
    if len(paths) != 32 or not paths[14][0].startswith('M784.68 '):
        raise ValueError('Unexpected 62-056 layer order')

    def ramp(index, start, end, stops):
        path = paths[index]
        path[3] = [start, 0, end, 0, [
            [round((x - start) / (end - start), 6), path[1], round(alpha / 255, 5)]
            for x, alpha in stops
        ]]

    # The mask cuts the bars horizontally while preserving their two PSD slopes.
    # Sampling masked alpha across the entire bounding box also attenuates their
    # tips. Use samples on the solid centre lines of each of the seven bars.
    for start, bottom, stops in (
        (3, 17, [(1437, 255), (1442, 246), (1459, 216), (1478, 172),
                 (1494, 132), (1512, 83), (1529, 39), (1547, 8), (1554, 0)]),
        (14, 16, [(671, 0), (676, 6), (693, 35), (711, 77), (728, 122),
                  (744, 165), (763, 211), (780, 243), (788, 253)]),
    ):
        for index in range(start, start + 7):
            p = [tuple(map(float, xy)) for xy in POINT.findall(paths[index][0])]
            for a, b in [(0, 1), (3, 2)]:
                x, y = p[a]
                x2, y2 = p[b]
                p[b] = (x + (x2 - x) * (bottom - y) / (y2 - y), bottom)
            paths[index][0] = 'M' + 'L'.join(f'{number(x)} {number(y)}' for x, y in p) + 'Z'
            ramp(index, stops[0][0], stops[-1][0], stops)

    # Photoshop strokes are inset on the left wing, outset on the right.
    # The two-pixel cyan stroke occupies rows 2 and 3, so its centre
    # lies at y=3. Continue along the same diagonal at the two elbows.
    paths[1][0]='M1369.2502 3H1397.617L1367.8797 93.1915'
    paths[2][0]='M851.3119 93.1915L821.638 3H848.654'
    paths[23][0] = 'M176.2358 3.5308H800.836L822.858 65.9385H173.7501'
    paths[12][0] = 'M2107.3909 2.6385H1422.009L1399.301 67.3596H2109.8748'
    paths[22][0] = 'M169.986 68.4259L802.8 64.6954L786.83 16.2075H169.986'
    paths[11][0] = 'M2114.6475 68.8586L1421.42 65.1101L1437.384 17.3827H2114.6475'
    paths[13][0] = 'M824.689 6.7313H1382.897M1356.5776 85.9451H852.261'
    ramp(23, 176, 824, [(176, 0), (300, 37), (460, 109), (610, 181),
                        (711, 223), (780, 245), (824, 255)])
    ramp(12, 1399, 2107, [(1399, 255), (1442, 246), (1547, 214), (1610, 190),
                          (1700, 151), (1800, 107), (2050, 13), (2107, 0)])
    ramp(2, 821, 852, [(821, 255), (825, 233), (833, 169), (836, 141),
                       (841, 90), (845, 62), (850, 9), (852, 0)])
    ramp(1, 1367, 1398, [(1367, 0), (1370, 29), (1377, 88), (1382, 137),
                         (1385, 167), (1390, 212), (1398, 255)])
    ramp(13, 824, 1383, [(824, 0), (848, 10), (890, 47), (1000, 179),
                          (1100, 255), (1200, 188), (1300, 63), (1383, 0)])
    for index in (11, 22):
        for stop in paths[index][3][4]:
            stop[2] = min(1, round(stop[2] * 1.7, 5))


def build_style(source, entry, palette):
    key = entry['id']
    data = extract_psd(source, entry['rect'], entry['show'])
    hidden = set(entry['hide'])
    data['layers'] = [layer for layer in data['layers'] if layer['id'] not in hidden]
    unsupported = {layer['id'] for layer in data['unsupported']} - hidden

    if key == 'main-set62-056':
        with source.open('rb') as stream:
            blank = next(row for row in catalog(stream)[5] if row['id'] == 3055)
            pixels = cached_layer_pixels(stream, blank)
        if pixels is None or pixels[:, :, 3].any():
            raise ValueError('Expected a transparent cached shape for PSD layer 3055')
        unsupported -= {3055}

    if key == 'main-set62-039':
        unsupported -= {2075, 2078}

    if unsupported:
        raise ValueError(f'{key} contains unsupported source layers: {sorted(unsupported)}')

    data['unsupported'] = []
    for layer in data['layers']:
        if key == 'main-set62-056':
            layer['warnings'] = [warning for warning in layer['warnings'] if not warning.startswith('pixelMask on ')]
        elif key == 'main-set64-020' and layer['id'] in (9618, 9619):
            layer['warnings'] = [warning for warning in layer['warnings'] if warning != f'effects on {layer["id"]}']

    if key == 'main-set64-014':
        _, asset = next(calibrate_assets(source, [(key, data, palette)]))
        return asset

    jobs = [(str(layer['id']), dict(data, layers=[layer]), palette) for layer in data['layers']]
    prepared = calibrate_assets(source, jobs, include_pixel_masks=key == 'main-set62-056')
    paints = {int(index): asset['paths'] for index, asset in prepared}

    if key == 'main-set62-039':
        guides = {
            2075: ((2072, 2073), (-.999425, .989075, 2286.384625, 127.713975)),
            2078: ((2077,), (-1.01955, .9956, 2283.23675, 47.0072)),
        }
        for destination, (layers, transform) in guides.items():
            paths = [path for ident in layers for path in paints[ident]]
            paints[destination] = mirrored_paint(paths, transform, data['sourceBounds'])
        paints = dict(sorted(paints.items()))

    if key == 'main-set64-020':
        for ident in (9618, 9619):
            paths = paints[ident]
            geometry, _, _, _, style = next(path for path in paths if 'stroke' not in path[4])
            paths.insert(1, [
                geometry, '#288fdc', 1, None, {
                    'fillRule': style['fillRule'],
                    # The filter's alpha curve is calibrated to the Photoshop
                    # preview. Its 20 px size and 2 px offset come from the PSD.
                    'innerGlow': {'color': '#288fdc', 'opacity': .58, 'radius': 20, 'dy': 2, 'effectOnly': True},
                },
            ])

    paths = [path for layer in paints.values() for path in layer if path[2] > 0]
    if key == 'main-set62-039':
        from restore_set62_reflections import apply_reflections
        apply_reflections(key, paths)
    if key == 'main-set62-056':
        align_blue_rails(paths)
    return {'authoredGeometry': True, 'palette': palette, 'paths': paths}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('styles', nargs='*', metavar='STYLE', help='omit to rebuild all supported styles')
    parser.add_argument('--source-dir', type=Path, default=Path.home() / 'Downloads')
    parser.add_argument('--output', type=Path, default=DESTINATION)
    options = parser.parse_args()
    for style in options.styles:
        if style not in SUPPORTED:
            parser.error(f'unsupported style {style!r}. Choose from {", ".join(SUPPORTED)}.')
    options.output.mkdir(parents=True, exist_ok=True)
    mapped = documents()
    for style in options.styles or SUPPORTED:
        filename, entry = mapped[style]
        base = PROJECT / 'src/assets/psd-vectors' / f'{style}.json'
        palette = json.loads(base.read_text())['palette']
        asset = build_style(options.source_dir / filename, entry, palette)
        (options.output / base.name).write_text(json.dumps(asset, separators=(',', ':')))


if __name__ == '__main__':
    main()
