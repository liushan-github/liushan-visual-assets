"""Recover local PSD details with vector paths, using a browser raster of each existing SVG.

Raster inputs must use original crop dimensions and alpha. They are analysis inputs.
Each output clips small high-error regions out of the base artwork and fills
them back with grouped vector paths derived from the PSD. Test a candidate at
preview and native sizes before copying it into src/assets/psd-precision.

Requires Pillow, NumPy and OpenCV.
"""

import argparse
from collections import defaultdict
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image


PROJECT = Path(__file__).resolve().parents[2]
CUTOUTS = PROJECT / 'Photoshop无字切图'
TILE = 8


def load_rgba(path):
    with Image.open(path) as image:
        return np.asarray(image.convert('RGBA'))


def premultiplied(rgba):
    raw = rgba.astype(np.float32)
    raw[:, :, :3] *= raw[:, :, 3:4] / 255
    return raw


def choose_tiles(source, rendered):
    source = premultiplied(source)
    rendered = premultiplied(rendered)
    alpha_difference = rendered[:, :, 3:4] - source[:, :, 3:4]
    color_difference = source[:, :, :3] - rendered[:, :, :3]
    # Check both dark and light backgrounds. Alpha differences can be visually
    # significant on a light screen even if the source color is very dark.
    dark_difference = np.abs(color_difference + alpha_difference * .06).max(axis=2)
    light_difference = np.abs(color_difference + alpha_difference * .93).max(axis=2)
    signal = dark_difference * .62 + light_difference * .38
    contrast = np.maximum(
        np.abs(source - cv2.GaussianBlur(source, (5, 5), 1)).max(axis=2),
        np.abs(rendered - cv2.GaussianBlur(rendered, (5, 5), 1)).max(axis=2),
    )
    priority = signal * np.minimum(contrast / 13, 1)
    height, width = priority.shape
    energy = np.maximum(priority - 4, 0) ** 1.28
    rows, columns = (height + TILE - 1) // TILE, (width + TILE - 1) // TILE
    padded = np.pad(energy, ((0, rows * TILE - height), (0, columns * TILE - width)))
    scores = padded.reshape(rows, TILE, columns, TILE).sum(axis=(1, 3))
    order = np.argsort(scores, axis=None)
    budget = min(28, max(6, round((height * width) ** .5 / 24)))
    selected = np.zeros((height, width), dtype=bool)
    for index in order[-budget:]:
        row, column = divmod(int(index), columns)
        if scores[row, column] >= 52:
            top, left = row * TILE, column * TILE
            selected[top:top + TILE, left:left + TILE] = True
    return selected


def merge_rows(codes):
    """Combine equal-color nonzero runs sharing a horizontal span across rows."""
    active = {}
    for y, row in enumerate(codes):
        start = np.append(0, np.flatnonzero(row[1:] != row[:-1]) + 1)
        end = np.append(start[1:], len(row))
        previous = active
        active = {}
        for l, r in zip(start, end):
            value = int(row[l])
            if value:
                key = (int(l), int(r), value)
                active[key] = previous.pop(key, y)
        for (l, r, value), top in previous.items():
            yield value, (l, top, r, y)
    for (l, r, value), top in active.items():
        yield value, (l, top, r, len(codes))


def rectangle(coords):
    x, y, right, bottom = coords
    return f'M{x} {y}h{right-x}v{bottom-y}h{-right+x}Z'


def build_patch(source, selected):
    height, width = source.shape[:2]
    holes = ''.join(rectangle(coords) for _, coords in merge_rows(selected))
    color = source.astype(np.uint32)
    # Keep fine luminance and coverage without carrying separate coordinates
    # for slight changes caused by native color management or PNG rounding.
    color[:, :, :3] = np.minimum(255, ((color[:, :, :3] + 6) // 12) * 12)
    color[:, :, 3] = np.minimum(255, ((color[:, :, 3] + 3) // 6) * 6)
    codes = (color[:, :, 0] << 24) | (color[:, :, 1] << 16) | (color[:, :, 2] << 8) | color[:, :, 3]
    codes[(color[:, :, 3] == 0) | ~selected] = 0
    by_color = defaultdict(list)
    for index, coords in merge_rows(codes):
        by_color[index].append(rectangle(coords))
    paths = []
    for index, subpaths in sorted(by_color.items()):
        paths.append([''.join(subpaths), f'#{(index >> 8):06x}', round((index & 255) / 255, 4)])
    clipping = rectangle((0, 0, width, height)) + holes
    return {'clipping': clipping, 'paths': paths}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('raster_dir', type=Path, help='Directory with ID-vector.png browser rasters')
    parser.add_argument('output_dir', type=Path)
    parser.add_argument('ids', nargs='*')
    options = parser.parse_args()
    files = {path.stem.rsplit('__', 1)[1]: path for path in CUTOUTS.glob('*/*/*__*.png')}
    requested = options.ids or sorted(files)
    options.output_dir.mkdir(exist_ok=True, parents=True)
    cv2.setNumThreads(1)
    for item in requested:
        with Image.open(files[item]) as original:
            source = np.asarray(original.convert('RGBA'))
        rendered = load_rgba(options.raster_dir / (item + '-vector.png'))
        if source.shape != rendered.shape:
            raise ValueError(f'Mismatched raster dimensions for {item}')
        selected = choose_tiles(source, rendered)
        if item == 'framed-scene-003':
            # This original battery icon and its ring are drawn from PSD paths.
            selected[:92, :90] = False
        if np.any(selected):
            patch = build_patch(source, selected)
            payload = json.dumps(patch, separators=(',', ':')) + '\n'
            (options.output_dir / (item + '.json')).write_text(payload, encoding='utf-8')
            print(item, int(selected.sum()), len(payload), flush=True)


if __name__ == '__main__':
    main()
