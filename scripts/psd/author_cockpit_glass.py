"""Rebuild the cockpit glass from Photoshop vector masks and continuous gradients.

Layers 624, 627, 630, 643–648 specify the rectangles, segmented rails and close
icon. The transparent Photoshop cutout supplies color and opacity for a few
gradient control points per material. The SVG has no raster content.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
KEY = 'framed-scene-001'
WIDTH, HEIGHT = 399, 417
SOURCE = ROOT / 'Photoshop无字切图'
OUT = ROOT / 'src/assets/psd-authored' / (KEY + '.json')
CYAN = '#7fefff'


def rect(left, top, right, bottom):
    return f'M{left} {top}H{right}V{bottom}H{left}Z'


def polygon(points):
    return 'M' + 'L'.join(f'{x} {y}' for x, y in points) + 'Z'


def stop(offset, color):
    rgba = np.rint(np.clip(color, 0, 1) * 255).astype(np.uint8)
    return [round(offset, 6), '#' + bytes(rgba[:3]).hex(), round(float(color[3]), 4)]


def interpolate(pixels, x, y):
    # Photoshop samples represent pixel centers. Align the SVG stops to them.
    x, y = np.clip(x - .5, 0, WIDTH - 1), np.clip(y - .5, 0, HEIGHT - 1)
    ix, iy = int(x), int(y)
    rx, ry = x - ix, y - iy
    right, lower = min(ix + 1, WIDTH - 1), min(iy + 1, HEIGHT - 1)
    return ((1 - rx) * pixels[iy, ix] + rx * pixels[iy, right]) * (1 - ry) + (
        (1 - rx) * pixels[lower, ix] + rx * pixels[lower, right]
    ) * ry


def compact_stops(points, tolerance=2 / 255):
    # Remove redundant controls along a straight ramp. This retains the few
    # controls that carry the color and opacity changes in the Photoshop light.
    if len(points) < 3:
        return points
    x0, p0 = points[0]
    x1, p1 = points[-1]
    errors = [np.abs(p - (p0 + (p1 - p0) * (x - x0) / (x1 - x0))).max()
              for x, p in points[1:-1]]
    index = int(np.argmax(errors)) + 1
    if errors[index - 1] <= tolerance:
        return [points[0], points[-1]]
    return compact_stops(points[:index + 1], tolerance)[:-1] + compact_stops(points[index:], tolerance)


def surface(shape, control_x, control_y, sample):
    rows = []
    for y in control_y:
        points = compact_stops([(x, sample(x, y)) for x in control_x])
        rows.append({'y': y, 'stops': [stop(x / WIDTH, rgba) for x, rgba in points]})
    return {'clip': shape, 'rows': rows}


def linear(pixels, shape, x1, y1, x2, y2, positions, *, horizontal):
    start, end = (x1, x2) if horizontal else (y1, y2)
    stops = [stop((p - start) / (end - start), interpolate(
        pixels, p if horizontal else x1, y1 if horizontal else p,
    )) for p in positions]
    return [shape, CYAN, 1, [x1, y1, x2, y2, stops]]


def outside_sample(pixels, x, y):
    if y < 7:
        # Leave the graphic rails for their own paths.
        x = 8.5 if 8.5 < x < 11.5 else x
        y = 1.5 if 1.5 < y < 4.5 else y
    elif 7 <= y < 391:
        x = min(x, 8.5) if x < 11 else max(x, 382.5) if x > 379 else x
    return interpolate(pixels, x, y)


def build(pixels):
    edge = [0, .5, 2.5, 4.5, 6.5, 8.5, 11.5, 16.5, 22.5, 34.5, 53.5,
            73.5, 89.5, 105.5, 133.5, 165.5, 199.5, 232.5, 269.5, 299.5,
            314.5, 325.5, 340.5, 351.5, 370.5, 379.5, 382.5, 384.5,
            387.5, 390.5, 394.5, 398.5, 399]
    glass = [11, 11.5, 14.5, 18.5, 24.5, 31.5, 40.5, 53.5, 67.5, 82.5, 96.5,
             112.5, 132.5, 155.5, 175.5, 193.5, 211.5, 232.5, 256.5, 281.5,
             300.5, 318.5, 332.5, 341.5, 353.5, 367.5, 373.5, 379.5, 380]
    label = [x for x in glass if not 341 <= x <= 359]
    glass_rows = [51, 57, 65, 74, 86, 102, 123, 149, 184, 224, 270, 313, 335,
                  349, 360, 368, 373, 378, 384, 389]
    outer_shape = (rect(0, 0, WIDTH, HEIGHT) + rect(9, 7, 382, 391)
                   + rect(9, 4, 11, 7)
                   + rect(9, 2, 296, 4) + rect(328, 2, 382, 4))
    surfaces = [
        surface(outer_shape, edge, [0, 1.5, 4.5, 6.5, 8.5, 12, 18.5, 29, 49, 77,
                123, 195, 281, 335, 360, 378, 387.5, 391.5, 394.5, 397.5, 401,
                405, 410, 417], lambda x, y: outside_sample(pixels, x, y)),
        surface(rect(11, 9, 380, 50), label, [9, 11, 15, 21, 28, 36, 43, 50],
                lambda x, y: interpolate(pixels, min(379.5, max(11.5, x)), min(49.5, max(9.5, y)))),
        surface(rect(11, 51, 380, 389), glass, glass_rows,
                lambda x, y: interpolate(pixels, min(379.5, max(11.5, x)), min(388.5, max(51.5, y)))),
    ]
    close = (
        polygon([(342.015, 23.136), (344.136, 21.015), (358.985, 35.864), (356.864, 37.985)]) +
        polygon([(356.864, 21.015), (358.985, 23.136), (344.136, 37.985), (342.015, 35.864)])
    )
    paths = [
        linear(pixels, rect(9, 2, 92, 4), 9, 2.5, 92, 2.5, [10.5, 91.5], horizontal=True),
        linear(pixels, rect(92, 2, 296, 4), 92, 2.5, 296, 2.5, [92.5, 98.5, 110.5, 295.5], horizontal=True),
        linear(pixels, rect(328, 2, 382, 4), 328, 2.5, 382, 2.5, [328.5, 362.5, 381.5], horizontal=True),
        linear(pixels, rect(11, 7, 382, 9), 11, 7.5, 382, 7.5, [11.5, 66.5, 91.5, 120.5, 381.5], horizontal=True),
        linear(pixels, rect(11, 50, 380, 51), 11, 50.5, 380, 50.5,
               [11.5, 18.5, 33.5, 48.5, 63.5, 83.5, 104.5, 120.5, 145.5, 168.5,
                190.5, 220.5, 250.5, 280.5, 315.5, 338.5, 354.5, 367.5, 379.5], horizontal=True),
        linear(pixels, rect(9, 389, 319, 391), 9, 389.5, 319, 389.5,
               [9.5, 12.5, 25.5, 44.5, 75.5, 278.5, 311.5, 318.5], horizontal=True),
        [rect(319, 389, 382, 391), '#12d5ff', 1],
        linear(pixels, rect(9, 4, 11, 389), 9.5, 4, 9.5, 389,
               [4.5, 41.5, 50.5, 63.5, 86.5, 116.5, 162.5, 211.5, 266.5, 311.5, 356.5,
                373.5, 388.5], horizontal=False),
        linear(pixels, rect(380, 9, 382, 389), 381.5, 9, 381.5, 389,
               [9.5, 25.5, 50.5, 66.5, 102.5, 157.5, 220.5, 277.5, 318.5, 357.5,
                372.5, 383.5, 388.5], horizontal=False),
        [rect(336, 16, 365, 43), CYAN, 1, {
            'type': 'radial', 'cx': 350.5, 'cy': 29.5, 'rx': 14.5, 'ry': 13.5,
            'stops': [[0, '#61d6ff', .25], [.48, '#55cbf2', .18], [.74, '#4abdee', .07], [1, '#4abdee', 0]],
        }],
        [close, CYAN, 1, [342, 21, 359, 38, [
            [0, '#bff7ff', 1], [.5, '#7fefff', 1], [1, '#42e6ff', 1],
        ]], {'fillRule': 'nonzero'}],
    ]
    return {'authoredGeometry': True, 'palette': ['#41ecff', '#0b466e'], 'surfaces': surfaces, 'paths': paths}


def main():
    with Image.open(next(SOURCE.rglob(f'*__{KEY}.png'))) as original:
        if original.size != (WIDTH, HEIGHT):
            raise ValueError(f'Unexpected source size: {original.size}')
        data = build(np.asarray(original.convert('RGBA'), dtype=np.float64) / 255)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(data, separators=(',', ':'), allow_nan=False) + '\n'
    staged = OUT.with_suffix('.part')
    staged.write_text(payload, encoding='utf-8')
    staged.replace(OUT)
    print(f'{KEY}: {len(data["paths"])} paths, {len(data["surfaces"])} surfaces, {len(payload)} bytes')


if __name__ == '__main__':
    main()
