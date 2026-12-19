"""Rebuild the smart-park scene header with continuous SVG gradients.

The diagonal boundaries come from PSD vector masks 4757 and 64–67. The
lighting is sampled from the Photoshop composite inside and outside those
boundaries, then smoothed and interpolated as sparse color/opacity ramps.
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image


PROJECT = Path(__file__).resolve().parents[2]
STRIPES = [
    [(left, 9), (left + 60, 9), (left + 130.625, 80.25), (left + 70.625, 80.25)]
    for left in (-66.25, 27.5, 121.25, 215, 308.75)
]


def path_of(vertices):
    return 'M' + 'L'.join(f'{x:g} {y:g}' for x, y in vertices) + 'Z'


def stripe_membership(x, y, clearance=1.25):
    progress = (y - 9) / 71.25
    lefts = np.array([points[0][0] for points in STRIPES]) + 70.625 * progress
    deltas = x - lefts[:, None]
    inside = ((deltas > clearance) & (deltas < 60 - clearance)).any(axis=0)
    outside = ~((deltas > -clearance) & (deltas < 60 + clearance)).any(axis=0)
    return (inside, outside) if 0 <= progress <= 1 else (np.zeros_like(inside), np.ones_like(outside))


def diffuse_rows(pixels, stripes):
    height, width = pixels.shape[:2]
    xs = np.arange(width) + 0.5
    result = []
    for y, row in enumerate(pixels):
        inside, outside = stripe_membership(xs, y + .5)
        keep = inside if stripes else outside
        if not keep.any():
            result.append(None)
            continue
        # Fit across gaps in the same optical surface instead of averaging
        # pixels from different sides of a slanted glass boundary.
        field = np.column_stack([np.interp(xs, xs[keep], row[keep, c]) for c in range(4)])
        result.append(cv2.GaussianBlur(field[None], (15, 1), 2.1)[0])
    valid = [i for i, row in enumerate(result) if row is not None]
    return np.array([result[min(valid, key=lambda index: abs(index-i))] if row is None else row
                     for i, row in enumerate(result)])


def ramp_stops(row):
    last = len(row) - 1
    indices = {0, last}
    work = [(0, last)]
    while work:
        start, end = work.pop()
        if end <= start + 1:
            continue
        fraction = np.arange(1, end-start)[:, None] / (end-start)
        interpolated = row[start] + (row[end] - row[start]) * fraction
        difference = np.abs(interpolated - row[start+1:end])
        difference[:, :3] *= row[start+1:end, 3:4] / 255
        maximum = difference.max(axis=1)
        at = int(maximum.argmax())
        if maximum[at] > 2.1:
            split = start + at + 1
            indices.add(split)
            work.extend(((start, split), (split, end)))
    stops = []
    for i in sorted(indices):
        red, green, blue, alpha = np.clip(np.rint(row[i]), 0, 255).astype(int)
        offset = 0 if i == 0 else 1 if i == last else round((i + .5) / len(row), 5)
        stops.append([offset, f'#{red:02x}{green:02x}{blue:02x}', round(alpha / 255, 4)])
    return stops


def surface(field, clip):
    # Put additional sample rows through the thin horizontal reflection at y80.
    sample = (0, 9, 16, 23, 30, 36, 42, 47, 52, 58, 64, 69, 73, 76, 78, 79, 80, 82, 84, 87, 91)
    rows = [{'y': 0 if y == 0 else 92 if y == 91 else y + .5, 'stops': ramp_stops(field[y])} for y in sample]
    return {'clip': clip, 'rows': rows}


def main():
    source = next((PROJECT / 'Photoshop无字切图').glob('*/*/*__main-scene-002.png'))
    output = PROJECT / 'src/assets/psd-authored/main-scene-002.json'
    with Image.open(source) as image:
        pixels = np.array(image.convert('RGBA'), dtype=np.float64)
    if pixels.shape[:2] != (92, 515):
        raise ValueError('The source crop no longer matches the authored glass geometry')
    panes = ''.join(map(path_of, STRIPES))
    outside = path_of([(0, 0), (515, 0), (515, 92), (0, 92)]) + panes
    original = json.loads((PROJECT / 'src/assets/psd-vectors/main-scene-002.json').read_text())
    document = {'authoredGeometry': True, 'palette': original['palette'], 'paths': [],
                'surfaces': [surface(diffuse_rows(pixels, False), outside),
                             surface(diffuse_rows(pixels, True), panes)]}
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(document, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main()
