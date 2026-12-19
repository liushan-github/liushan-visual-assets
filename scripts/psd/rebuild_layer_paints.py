"""Recover continuous SVG paint and fades from the channel cache of PSD layers."""
from copy import deepcopy
import math
import struct

import cv2
import numpy as np

from calibrate_native_paints import unpack_channel
from split_native_group import uint


def channel_slice(stream, row, requested):
    """Read a channel without decoding any of the other channels."""
    at = row['pixels'][0]
    for channel, size in row['channels']:
        if channel == requested and size > 2:
            stream.seek(at)
            return stream.read(size)
        at += size
    return None


def layer_mask(stream, row, bounds):
    """Read the user mask over the geometric layer rect, in document coordinates."""
    stream.seek(row['record'][0] + 34 + 6 * len(row['channels']))
    size = uint(stream, 4)
    if size < 18:
        return None
    raw = stream.read(size)
    top, left, bottom, right, default, flags = struct.unpack_from('>4i2B', raw)
    if flags & 2:
        return None
    density, feather = 255, 0
    if flags & 16 and len(raw) > 18:
        parameters = raw[18]
        index = 19
        if parameters & 1:
            density = raw[index]
            index += 1
        if parameters & 2:
            feather = struct.unpack_from('>d', raw, index)[0]
    if flags & 1:
        layer_top, layer_left = row['box'][:2]
        top, left, bottom, right = top + layer_top, left + layer_left, bottom + layer_top, right + layer_left
    a, b, c, d = bounds
    source = channel_slice(stream, row, -2)
    if source is None:
        raise ValueError('PSD mask has no supported user channel')
    destination = np.full((d - b, c - a), default, dtype=np.uint8)
    x0, y0, x1, y1 = max(a, left), max(b, top), min(c, right), min(d, bottom)
    if x0 < x1 and y0 < y1:
        pixels = unpack_channel(source, bottom - top, right - left)
        destination[y0-b:y1-b, x0-a:x1-a] = pixels[y0-top:y1-top, x0-left:x1-left]
    if flags & 4:
        destination = 255 - destination
    if feather:
        destination = cv2.GaussianBlur(destination, (0, 0), feather / 2.25)
    if density < 255:
        destination = np.rint(255 - (255 - destination.astype(float)) * density / 255).astype(np.uint8)
    return destination


def hex_rgb(rgb):
    return '#' + bytes(np.rint(np.clip(rgb, 0, 255)).astype(np.uint8)).hex()


def trim_keys(offsets, values, tolerance=1.5, limit=30):
    """Keep significant stops of a piecewise linear function."""
    selected = {0, len(offsets) - 1}
    pending = [(0, len(offsets) - 1)]
    while pending and len(selected) < limit:
        worst_error, worst_at, interval = 0, None, None
        for left, right in pending:
            if right <= left + 1:
                continue
            weight = (offsets[left+1:right] - offsets[left]) / (offsets[right] - offsets[left])
            expected = values[left] + weight[:, None] * (values[right] - values[left])
            error_at = np.max(np.abs(values[left+1:right] - expected), axis=1)
            offset = int(error_at.argmax())
            if error_at[offset] > worst_error:
                worst_error, worst_at, interval = error_at[offset], left + 1 + offset, (left, right)
        if worst_error <= tolerance:
            break
        pending.remove(interval)
        selected.add(worst_at)
        pending.extend(((interval[0], worst_at), (worst_at, interval[1])))
    return sorted(selected)


def profile_1d(projected, values, weights, buckets):
    left, right = projected.min(), projected.max()
    if right <= left:
        return None
    idx = np.minimum(((projected - left) * buckets / (right - left)).astype(int), buckets - 1)
    counts = np.bincount(idx, weights=weights, minlength=buckets)
    populated = counts > .05
    if populated.sum() < 2:
        return None
    total_x = np.bincount(idx, weights=projected * weights, minlength=buckets)
    offsets = total_x[populated] / counts[populated]
    measures = []
    for values1 in values.T:
        total = np.bincount(idx, weights=values1 * weights, minlength=buckets)
        measures.append(total[populated] / counts[populated])
    return offsets, np.array(measures).T


def fit_alpha_gradient(mask, bounds, weight=None):
    """Fit a transparent mask to a continuous linear SVG ramp."""
    height, width = mask.shape
    if weight is None:
        weight = np.ones((height, width))
    visible = weight > .02
    if not visible.any():
        return 0, None, 0
    values = mask[visible].astype(float)
    if np.ptp(values) <= 3:
        return float(np.average(values, weights=weight[visible]) / 255), None, float(np.ptp(values))
    dy, dx = np.gradient(mask.astype(float), axis=(0, 1)) if min(width, height) > 1 else (np.zeros_like(mask), np.zeros_like(mask))
    nature = np.array([dx[visible], dy[visible]])
    sample_weight = weight[visible].astype(float)
    norm = nature * sample_weight
    _, basis = np.linalg.eigh(norm @ nature.T)
    candidates = [basis[:, 1], (1, 0), (0, 1), (2**-.5, 2**-.5), (2**-.5, -2**-.5)]
    iy, ix = np.nonzero(visible)
    sx = ix + .5
    sy = iy + .5
    best = None
    for gx, gy in candidates:
        projected = sx * gx + sy * gy
        steps = min(252, max(4, round(np.ptp(projected) / 1.6)))
        data = profile_1d(projected, values[:, None], sample_weight, steps)
        if data is None:
            continue
        offsets, profile = data
        keep = trim_keys(offsets, profile, tolerance=1.8, limit=24)
        stops = offsets[keep]
        profile = profile[keep, 0]
        estimate = np.interp(projected, stops, profile)
        error = np.average(np.abs(estimate - values), weights=sample_weight)
        high_error = np.percentile(np.abs(estimate - values), 95)
        score = error + .06 * high_error
        if best is None or score < best[0]:
            stop_range = stops[-1] - stops[0]
            line = [bounds[0] + gx * stops[0], bounds[1] + gy * stops[0],
                    bounds[0] + gx * stops[-1], bounds[1] + gy * stops[-1]]
            paint = [round(v, 4) for v in line] + [
                [[round((at - stops[0]) / stop_range, 5), '#ffffff', round(float(alpha / 255), 5)]
                 for at, alpha in zip(stops, profile)]
            ]
            best = score, paint, high_error
    return (1, best[1], best[0]) if best else (1, None, 255)


def add_alpha_mask(paths, mask, bounds, weight):
    factor, gradient, error = fit_alpha_gradient(mask, bounds, weight)
    if error > 8:
        gradient, error = fit_alpha_surface(mask, bounds, weight)
    if error > 8:
        raise ValueError(f'mask is not a continuous opacity field ({error:.2f}/255)')
    output = []
    if factor > 0:
        for path in paths:
            element = deepcopy(path)
            element[2] *= factor
            if gradient:
                element[4]['paintMask'] = gradient
            output.append(element)
    return output


def fit_alpha_surface(mask, bounds, weight):
    """Approximate a multiaxis fade with a sparse continuous grayscale mesh."""
    height, width = mask.shape
    if min(height, width) < 2:
        return None, 255
    field = cv2.GaussianBlur(mask.astype(float), (5, 5), .85)
    positions = np.arange(width, dtype=float) + .5
    totals = weight.sum(axis=1)
    anchor_rows = {0, height - 1}
    while len(anchor_rows) < min(16, height):
        best = (0, None)
        ordered = sorted(anchor_rows)
        for a, b in zip(ordered, ordered[1:]):
            if b - a < 2:
                continue
            ratio = (np.arange(a + 1, b) - a)[:, None] / (b - a)
            estimated = field[a] + ratio * (field[b] - field[a])
            errors = (np.abs(estimated - field[a+1:b]) * weight[a+1:b]).sum(axis=1) / np.maximum(2, totals[a+1:b])
            winner = int(errors.argmax())
            if errors[winner] > best[0]:
                best = errors[winner], a + 1 + winner
        if best[0] < 2.7:
            break
        anchor_rows.add(best[1])
    sampled = {}
    rows = []
    for row in sorted(anchor_rows):
        line = field[row]
        keep = trim_keys(positions, line[:, None], tolerance=2.6, limit=24)
        values = line[keep]
        sampled[row] = np.interp(positions, positions[keep], values)
        rows.append({
            'y': bounds[1] + (0 if row == 0 else height if row == height - 1 else row + .5),
            'stops': [[round((0 if pos == 0 else width if pos == width - 1 else pos + .5) / width, 5),
                       '#ffffff', round(float(value / 255), 5)] for pos, value in zip(keep, values)],
        })
    estimate = np.empty_like(field)
    for a, b in zip(sorted(sampled), sorted(sampled)[1:]):
        ratio = (np.arange(a, b + 1) - a)[:, None] / (b - a)
        estimate[a:b+1] = sampled[a] + ratio * (sampled[b] - sampled[a])
    score = np.average(np.abs(estimate - mask), weights=np.maximum(weight, 1e-7))
    return {'type': 'surface', 'x': bounds[0], 'width': width, 'rows': rows}, score
