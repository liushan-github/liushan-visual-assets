"""Turn isolated raster leaves into smooth SVG geometry or continuous paint."""
import math

import cv2
import numpy as np

from rebuild_layer_paints import hex_rgb, profile_1d, trim_keys


def _number(value):
    return f'{value:.3f}'.rstrip('0').rstrip('.')


def _point(point):
    return ' '.join(map(_number, point))


def _segments(points, guess, tangents):
    """Fit cubic Béziers to short smooth runs while keeping hard corners."""
    for i, start in enumerate(points):
        end = points[(i + 1) % len(points)]
        distance = np.linalg.norm(end - start)
        if distance < .03:
            continue
        t1, t2 = tangents[i], tangents[(i + 1) % len(points)]
        curved = (guess[i] or guess[(i + 1) % len(points)]) and distance < 11
        if curved:
            yield 'C' + ' '.join(map(_point, (start + t1 * distance / 3, end - t2 * distance / 3, end)))
        else:
            yield 'L' + _point(end)


def _outline(mask, x, y, peak):
    scale = 4
    # Interpolate coverage before locating the 50% contour to avoid anchoring
    # outlines to the centers of opaque source pixels.
    scaled = cv2.resize(np.pad(mask, 2), None, fx=scale, fy=scale, interpolation=cv2.INTER_LINEAR)
    threshold = np.rint(peak * .48)
    threshold = max(2, threshold)
    contours, _ = cv2.findContours((scaled >= threshold).astype(np.uint8), cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)
    artwork = []
    for contour in contours:
        if cv2.contourArea(contour) < 2:
            continue
        polygon = cv2.approxPolyDP(contour, max(.55, min(1.04, len(contour) / 35)), True)[:, 0].astype(float)
        if len(polygon) < 3:
            continue
        polygon = (polygon + .5) / scale + np.array([x - 2, y - 2])
        incoming = polygon - np.roll(polygon, 1, axis=0)
        outgoing = np.roll(polygon, -1, axis=0) - polygon
        incoming /= np.maximum(np.linalg.norm(incoming, axis=1, keepdims=True), 1e-6)
        outgoing /= np.maximum(np.linalg.norm(outgoing, axis=1, keepdims=True), 1e-6)
        tangents = incoming + outgoing
        tangents /= np.maximum(np.linalg.norm(tangents, axis=1, keepdims=True), 1e-6)
        curve = (np.sum(incoming * outgoing, axis=1) > .40) & (
            (np.linalg.norm(polygon - np.roll(polygon, 1, axis=0), axis=1) < 6) &
            (np.linalg.norm(np.roll(polygon, -1, axis=0) - polygon, axis=1) < 6)
        )
        artwork.append('M' + _point(polygon[0]) + ''.join(_segments(polygon, curve, tangents)) + 'Z')
    return ''.join(artwork)


def _linear_or_radial(pixels, origin, opacity):
    yy, xx = np.indices(pixels.shape[:2], dtype=float)
    xx += .5
    yy += .5
    center_weight = pixels[:, :, 3].astype(float) ** 2
    if not center_weight.any():
        return None
    x, y = np.average(xx, weights=center_weight), np.average(yy, weights=center_weight)
    dx, dy = xx - x, yy - y
    axes = np.stack([dx.ravel(), dy.ravel()])
    matrix = (axes * center_weight.ravel()) @ axes.T / center_weight.sum()
    spreads, basis = np.linalg.eigh(matrix)
    z = basis.T @ axes
    coordinate = np.hypot(z[1] / max(.5, spreads[1] ** .5), z[0] / max(.5, spreads[0] ** .5))
    rgb = pixels[:, :, :3].astype(float)
    alpha = pixels[:, :, 3].astype(float)
    premultiplied = np.dstack((rgb * alpha[:, :, None] / 255, alpha)).reshape(-1, 4)
    sample = np.full(coordinate.shape, 1.0)
    coordinate_max = np.percentile(coordinate, 99.9)
    coordinate = np.clip(coordinate, 0, coordinate_max)
    profile = profile_1d(coordinate, premultiplied, sample, 56)
    if profile is None:
        return None
    offsets, colors = profile
    last_visible = np.flatnonzero(colors[:, 3] >= .8)
    if not last_visible.size:
        return None
    last = min(last_visible[-1] + 2, len(offsets))
    offsets, colors = offsets[:last], colors[:last]
    if len(offsets) < 4:
        return None
    scale = offsets[-1]
    knots = trim_keys(offsets, colors, tolerance=1.2, limit=24)
    estimate = np.stack([np.interp(coordinate, offsets[knots], colors[knots, i]) for i in range(4)], axis=-1)
    differences = np.abs(estimate - premultiplied)
    normalized = differences.mean(axis=1).sum() / max(1, alpha.sum())
    if normalized > .12:
        return None
    angle = math.degrees(math.atan2(basis[1, 1], basis[0, 1]))
    tint = hex_rgb(colors[0, :3] * 255 / max(1, colors[0, 3]))
    stops = []
    for stop in knots:
        red, green, blue, coverage = colors[stop]
        if coverage >= 1:
            tint = hex_rgb(np.array([red, green, blue]) * 255 / coverage)
        stops.append([round(offsets[stop] / scale, 5), tint, round(coverage / 255, 5)])
    # Never extend a fitted reflection beyond its real footprint.
    stops[-1][2] = 0
    ox, oy = origin
    h, w = alpha.shape
    path = f'M{ox} {oy}h{w}v{h}H{ox}Z'
    return [path, stops[0][1], opacity, {
        'type': 'radial', 'cx': round(x + ox, 4), 'cy': round(y + oy, 4),
        'rx': round(max(.5, spreads[1] ** .5) * scale, 4),
        'ry': round(max(.5, spreads[0] ** .5) * scale, 4),
        'rotation': round(angle, 4), 'stops': stops,
    }]


def draw_pixel_layer(pixels, origin, opacity):
    if pixels is None or opacity == 0:
        return []
    alpha = pixels[:, :, 3]
    strong = alpha >= max(2, np.percentile(alpha[alpha > 0], 90)) if alpha.any() else alpha > 0
    if not strong.any():
        return []
    peaks = alpha[strong]
    peak = int(np.median(peaks))
    interior = pixels[strong, :3]
    color = np.median(interior, axis=0)
    coherent = np.quantile(np.linalg.norm(interior - color, axis=1), .9) < 16
    solid_ratio = float(alpha[alpha > 0][alpha[alpha > 0] >= max(2, peak * .85)].size / np.count_nonzero(alpha))
    if coherent and solid_ratio >= .18:
        path = _outline(alpha, *origin, peak)
        if path:
            return [[path, hex_rgb(color), opacity * peak / 255, None, {'fillRule': 'evenodd'}]]
    glow = _linear_or_radial(pixels, origin, opacity)
    if glow:
        return [glow]
    raise ValueError('raster-only layer needs individual reconstruction')
