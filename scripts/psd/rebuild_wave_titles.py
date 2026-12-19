#!/usr/bin/env python3
"""Reconstruct three cyan wave headers from their text-free Photoshop exports.

The artist's layers are approximated with smooth cubic centerlines. Colors are
sampled along the curves, and the diffuse fields are fit independently.
"""
import argparse
import json
from pathlib import Path
import re

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
TITLES = ('main-set62-005', 'main-material-047', 'main-set64-047')

# Rough guides in preview coordinates for the crown and the outer arcs.
ANCHORS = {
    0: [
        [
            (342, 34.5), (400, 50.5), (480, 71.5), (560, 89.5), (660, 109.5),
            (760, 125.5), (830, 134.5), (900, 141), (1140, 151), (1450, 134),
            (1590, 114), (1750, 82), (1840, 59), (1900, 42), (1931, 34.5),
        ],
        [
            (350, 89), (400, 102), (480, 123), (560, 141), (660, 160),
            (760, 175), (830, 184), (900, 192), (1060, 202), (1144, 204),
            (1280, 200), (1450, 185), (1590, 166), (1750, 133), (1840, 111),
            (1900, 94), (1928, 86),
        ],
    ],
    1: [
        [
            (139, 26.5), (205, 46), (260, 60), (350, 80), (460, 101),
            (565, 117), (660, 128), (740, 136), (930, 142), (1150, 133),
            (1300, 116), (1480, 85), (1600, 58), (1648, 46), (1712, 27.5),
        ],
        [
            (177, 88), (240, 105), (300, 120), (350, 131), (460, 151),
            (565, 168), (660, 180), (740, 187), (850, 194), (934, 196),
            (990, 194), (1150, 186), (1300, 167), (1480, 134), (1600, 107),
            (1698, 79),
        ],
    ],
}


def ridge_samples(pixels_rgba, wide):
    """Measure subpixel centerlines in narrow strips around the guide points."""
    out = {}
    for j in (0, 1, 3):
        xy = np.array(ANCHORS[wide][int(j > 1)])
        x = np.arange(xy[0, 0], xy[-1, 0] + 1, dtype=int)
        y = np.interp(x, *xy.T) + {0: 0, 1: 26, 3: [21, 19][wide]}[j]
        if j == 1 and wide:
            y += np.interp(x, [200, 400, 600, 900, 1250, 1480, 1650], [-5, 0, 0, -1, 0, -1, -5])
        ys = np.round(y)[:, None].astype(int) + np.arange(-7, 7)
        a = pixels_rgba[np.clip(ys, 0, len(pixels_rgba) - 1), x[:, None]]
        lum = a[:, :, :3].mean(axis=-1) * a[:, :, 3] / 255
        if j == 0:
            lum = a[:, :, 0] * a[:, :, 3] / 255
        bg = np.linspace(lum[:, :2].mean(axis=1), lum[:, -2:].mean(axis=1), 14).T
        g = np.maximum(lum - bg, 0)
        mass = g.sum(axis=1)
        actual = np.sum(g * (ys + 0.5), axis=1) / np.maximum(mass, 0.1)
        out[j] = (x, y, actual, mass)
    return out


def fit_ridge(sample, deg=6, valid=True):
    (x, y, a, m) = sample
    # Reject isolated peaks from adjacent reflections before the second fit.
    use = (m > 10) & (abs(y - a) < 4) & valid
    for _ in range(2):
        f = np.polynomial.Chebyshev.fit(x[use] + 0.5, a[use], deg)
        use &= abs(f(x + 0.5) - a) < 0.5
    return f


def rounded(z):
    return round(float(z), 5)


def color(c):
    return '#' + bytes(np.clip(c, 0, 255).round().astype(np.uint8)).hex()


def point(x, y):
    return f'{x:.3f} {y:.3f}'


def bezier(f, lo, hi, n=12):
    d = 'M' + point(lo, f(lo))
    # Hermite endpoint derivatives give matching tangents at all span joins.
    df = f.deriv()
    for (x, end) in zip(np.linspace(lo, hi, n + 1), np.linspace(lo, hi, n + 1)[1:]):
        h = (end - x) / 3
        d += 'C' + point(x + h, f(x) + h * df(x)) + ' ' + point(end - h, f(end) - h * df(end)) + ' ' + point(end, f(end))
    return d


def gradient_controls(points, values):
    # Simplify only the paint in premultiplied RGBA, never the curve itself.
    z = values.copy()
    z[:, :3] *= z[:, 3, None] / 255

    def split(start, end):
        if end <= start + 1:
            return []
        t = (points[start + 1:end] - points[start]) / (points[end] - points[start])
        error = np.abs(z[start + 1:end] - z[start] - t[:, None] * (z[end] - z[start])).max(axis=1)
        if error.max() <= 1.6:
            return []
        k = start + 1 + error.argmax()
        return [*split(start, k), k, *split(k, end)]
    return [0, *split(0, len(z) - 1), len(z) - 1]


def rebuild(pixels_rgba, wide):
    (H, W) = pixels_rgba.shape[:2]
    sample = ridge_samples(pixels_rgba, wide)
    top = fit_ridge(sample[0], 6)
    bottom = fit_ridge(sample[3], 10)
    # The thin outer arc stays visible below the central specular highlight.
    # Offset its fit by the measured spacing to reconstruct the covered arc.
    main = bottom - [21.5, 19.05][wide]
    (xl, xr) = (ANCHORS[wide][0][0][0], ANCHORS[wide][0][-1][0])
    edges = [(204, 2076), (26, 1861)][wide]
    (yl, yr) = [(34.5, 34.5), (26.5, 27.5)][wide]
    (X0, X1) = [(351, 1927), (177, 1697)][wide]
    cut = bezier(main, X0, X1)
    xs = np.arange(W)
    boundary = main(np.clip(xs + 0.5, X0, X1))
    paths = []
    exclude = np.zeros((H, W), bool)
    gy = np.arange(H)[:, None] + 0.5
    A = pixels_rgba[:, :, 3] / 255
    cx = [1120, 935][wide]

    def draw(d, x0, x1, func, w, step, layer, variable=None):
        x = np.arange(x0, x1)
        y = func(x + 0.5)
        distance = gy - y
        exclude[:, x] |= abs(distance) < (2.1 if layer == 2 else 2.95)
        low = np.clip((y - 4).astype(int), 0, H - 1)
        high = np.clip((y + 4).astype(int), 0, H - 1)
        base = (A[low, x] + A[high, x]) / 2
        if layer == 2:
            base = A[high, x]
        center = np.clip(y.astype(int), 0, H - 1)
        pixels = pixels_rgba[center, x]
        a = A[center, x]
        # A one-pixel line often straddles two rows. Integrate its coverage.
        if w == 1:
            win = np.abs(distance) < 1.5
            amp = np.maximum(A[:, x] - base, 0) * win
            obs = amp.sum(axis=0)
            a = np.clip(base + obs, 0, 1)
            pixels = (pixels_rgba[:, x] * amp[:, :, None]).sum(axis=0) / np.maximum(0.001, obs[:, None])
        opacity = np.where(base < 0.84, (a - base) / np.maximum(1 - base, 0.001), 1).clip(0, 1)
        if not wide and layer == 1:
            lum = pixels_rgba[:, x, :3].mean(axis=-1) * A[:, x]
            outside = np.where(gy < y, lum[low, x - x0], lum[high, x - x0])
            signal = np.maximum(lum - outside, 0) * (abs(distance) < 2.3)
            apparent = signal.sum(axis=0) / np.maximum(1, signal.max(axis=0))
            opacity *= np.clip(apparent / 3, 0.36, 1)
        if layer == 1:
            if wide:
                opacity = np.minimum(opacity, np.clip(np.maximum(646 - x, x - 1200) / 55, 0, 1))
            else:
                opacity = np.minimum(opacity, np.clip(np.maximum(860 - x, x - 1410) / 76, 0, 1))
        if layer == 0 and (not wide):
            opacity = np.minimum(opacity, np.clip(np.maximum(932 - x, x - 1340) / 100, 0, 1))
        if variable is not None:
            opacity *= variable(x)
        center_samples = np.arange(0, len(x), 4)
        center_samples = center_samples[abs(center_samples + x0 - cx) < 95]
        controls = np.unique(np.r_[np.arange(0, len(x), step), len(x) - 1, center_samples])
        stops = []
        for index in controls:
            reg = slice(max(0, index - 3), index + 4)
            rgb = np.median(pixels[reg, :3], axis=0)
            stops.append([rounded(index / (len(x) - 1)), color(rgb), rounded(np.median(opacity[reg]))])
        if not wide and layer == 2:
            for stop in stops:
                x_at = stop[0] * (x1 - x0) + x0
                stop[2] = rounded(stop[2] * np.interp(x_at, [351, 485, 650, 1640, 1810, 1927], [0.32, 0.55, 1, 1, 0.55, 0.32]))
        paths.append([d, stops[0][1], 1, [x0 + 0.5, 0, x1 - 0.5, 0, stops], {'stroke': {'width': w, 'cap': 'butt', 'join': 'round'}}])
    (left, right) = edges
    end_y = [34.5, 24.5][wide]

    def top_height(x):
        return np.where(x < xl, yl, np.where(x > xr, yr + (end_y - yr) * (x - xr) / (right - xr), top(x)))
    td = 'M' + point(left, yl) + 'L' + bezier(top, xl, xr)[1:] + 'L' + point(right, end_y)
    if wide:
        draw(td, left, right, top_height, 3, 14, 0)
    else:
        fade = lambda x: np.interp(x, [204, 300, 336, 385, 485, 1788, 1888, 1934, 1965, 2076], [0, 0.07, 1, 1, 0, 0, 1, 1, 0.07, 0])
        draw(td, left, right, top_height, 1, 16, 0, lambda x: 1 - fade(x))
        draw(td, left, right, top_height, 3, 8, 0, fade)
    for (a, b) in [[(394, 856), (1410, 1870)], [(206, 646), (1200, 1650)]][wide]:
        x = sample[1][0]
        f = fit_ridge(sample[1], 9 if wide else 4, (x >= a) & (x < b))
        draw(bezier(f, a, b, 10), a, b, f, 3, 10, 1)
    draw(cut, X0, X1, main, 3, 14, 2)
    draw(bezier(bottom, X0, X1), X0, X1, bottom, [1, 3][wide], 24, 3)
    # Fit the two diffuse light fields separately with the same Bezier clip.
    # Mask out the real lines so the fields cannot leave jagged ghost edges.
    surfaces = []
    for upper in [True, False]:
        points = np.unique(np.r_[
            np.arange(0, W, 54), W - 1, np.arange(cx - 160, cx + 161, 11),
            np.arange(cx - 36, cx + 40, 5), np.arange(X0 - 25, X0 + 188, 18),
            np.arange(X1 - 191, X1 + 40, 18),
        ]).astype(int)
        if upper:
            rows = np.unique(np.r_[np.arange(0, 171, 12), 174, 180, 185, 188, 190, 192, 194, 196, 198, 200, 202, 205])
        else:
            points = points[(points >= cx - 510) & (points <= cx + 510)]
            rows = np.unique(np.r_[145, 158, 168, 175, 180, 184, 188, 191, 193, 195, 197, 199, 201, 203, 205, 207, 210, 213, 217, 222, np.arange(226, H, 7), H - 1])
        samples = []
        for x in points:
            sub = np.arange(max(0, x - 3), min(W, x + 4))
            region = pixels_rgba[:, sub]
            good = ~exclude[:, sub]
            if upper:
                good &= gy < boundary[sub] - 2
            else:
                good &= gy > boundary[sub] + 2
            n = good.sum(axis=1)
            valid = n > 2
            if valid.sum() < 2:
                samples.append(np.zeros((len(rows), 4)))
                continue
            vals = (region * good[:, :, None]).sum(axis=1) / np.maximum(n[:, None], 1)
            samples.append(np.array([np.interp(rows, np.flatnonzero(valid), channel[valid]) for channel in vals.T]).T)
        fields = np.transpose(np.array(samples), (1, 0, 2))
        grid = []
        for (y, field) in zip(rows, fields):
            stops = []
            for i in gradient_controls(points, field):
                (x, s) = (points[i], field[i])
                if s[3] < 1.5:
                    s[3] = 0
                    s[:3] = [3, 15, 34] if upper else [18, 48, 190]
                stops.append([rounded((x + 0.5) / W), color(s[:3]), rounded(s[3] / 255)])
            grid.append({'y': float(y) + 0.5, 'stops': stops})
        lim = 0 if upper else H
        shape = cut + f'L{W} {boundary[X1]:.3f}V{lim}H0V{boundary[X0]:.3f}Z'
        surfaces.append({'clip': shape, 'rows': grid})
    if wide:
        # Narrow white focus riding on the broader cyan bloom.
        paths.append(['M870 180H1000V211H870Z', '#ffffff', 1, {
            'type': 'radial', 'cx': 936, 'cy': 195.7, 'rx': 49, 'ry': 7.5,
            'stops': [[0, '#fffefe', 0.88], [0.25, '#f6ffff', 0.67], [0.51, '#d6f9ff', 0.32],
                      [0.76, '#bcefff', 0.11], [1, '#a0eaff', 0]],
        }, {'blendMode': 'screen'}])
    return {'authoredGeometry': True, 'palette': ['#70dcef', '#ffffff'], 'paths': paths, 'surfaces': surfaces}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, required=True)
    options = parser.parse_args()
    options.out.mkdir(parents=True, exist_ok=True)
    for key in TITLES:
        reference, = (ROOT / 'Photoshop无字切图').rglob(f'*__{key}.png')
        variant = int(key.endswith('047'))
        with Image.open(reference) as image:
            if image.size != [(2307, 227), (1920, 256)][variant]:
                raise ValueError(f'{key}: unexpected cutout dimensions')
            vector = rebuild(np.asarray(image.convert('RGBA'), dtype=float), variant)
        target = options.out / f'{key}.json'
        target.write_text(json.dumps(vector, separators=(',', ':'), allow_nan=False) + '\n')
        print(f'{key}: {len(vector["paths"])} paths, {len(vector["surfaces"])} light fields')


if __name__ == '__main__':
    main()
