"""Trace the Photoshop cutouts into SVG path data for the title catalog.

Requires Pillow, NumPy and opencv-python-headless. Run from any directory:
    python scripts/psd/vectorize_titles.py [title-id ...]

Artwork is clustered in premultiplied color with alpha as a fourth dimension.
Every visible region is traced into a simplified compound SVG path. The browser
draws the paths directly and can derive a different palette from the source colors.
"""

import argparse
from concurrent.futures import ProcessPoolExecutor
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image


PROJECT = Path(__file__).resolve().parents[2]
CUTOUTS = PROJECT / 'Photoshop无字切图'
DESTINATION = PROJECT / 'src/assets/psd-vectors'
AUTHORED = PROJECT / 'src/assets/psd-authored'

# The sharper tracing profile is used where it matches the cutout more closely
# at both native and preview sizes. Existing smooth/callout assets stay stable.
DETAIL_PRESETS = {
    'framed-013', 'framed-016', 'framed-030', 'framed-031', 'framed-scene-003', 'main-design-002',
    'main-design-004', 'main-design-006', 'main-design-009', 'main-design-010', 'main-material-001',
    'main-material-005', 'main-material-006', 'main-material-007', 'main-material-010',
    'main-material-017', 'main-material-018', 'main-material-019', 'main-material-020',
    'main-material-021', 'main-material-024', 'main-material-025', 'main-material-026',
    'main-material-027', 'main-material-028', 'main-material-031', 'main-material-035',
    'main-material-039', 'main-material-041', 'main-material-044', 'main-material-046',
    'main-material-048', 'main-material-049', 'main-material-052', 'main-scene-002', 'main-set62-007',
    'main-set62-010', 'main-set62-014', 'main-set62-016', 'main-set62-020', 'main-set62-027',
    'main-set62-029', 'main-set62-031', 'main-set62-032', 'main-set62-035', 'main-set62-036',
    'main-set62-041', 'main-set62-044', 'main-set62-046', 'main-set62-050', 'main-set62-053',
    'main-set62-056', 'main-set62-061', 'main-set64-002', 'main-set64-005', 'main-set64-012',
    'main-set64-013', 'main-set64-014', 'main-set64-020', 'main-set64-021', 'main-set64-023',
    'main-set64-027', 'main-set64-029', 'main-set64-035', 'main-set64-037', 'main-set64-039',
    'main-set64-040', 'main-set64-041', 'main-set64-044', 'main-set64-046', 'main-set64-049',
    'main-set64-055', 'main-set64-056', 'main-set64-058', 'main-set64-062', 'section-002',
    'section-003', 'section-004', 'section-006', 'section-009', 'section-010', 'section-019',
    'section-021', 'section-024', 'section-026', 'section-027', 'section-028', 'section-030',
    'section-032', 'section-036', 'section-038', 'section-042', 'section-044', 'section-047',
    'section-048', 'section-049', 'section-scene-001', 'section-scene-002',
}


def hex_color(color):
    return '#' + bytes(np.clip(np.rint(color), 0, 255).astype(np.uint8)).hex()


def choose_palette(colors, alphas, areas):
    """Find saturated, visible colors rather than black fills or white highlights."""
    intensity = colors.max(axis=1)
    color_range = intensity - colors.min(axis=1)
    weight = (areas ** .45) * (alphas ** .8) * (color_range ** 1.4)
    weight *= np.minimum(intensity / 150, 1)
    main = colors[int(np.argmax(weight))]
    if not np.any(weight):
        brightest = colors[np.argmax(intensity * alphas)]
        return [hex_color(brightest), hex_color(brightest * .62)]
    main_dir = main / max(np.max(main), 1)
    color_directions = colors / np.maximum(intensity[:, None], 1)
    distance = np.linalg.norm(color_directions - main_dir, axis=1)
    alternate = colors[np.argmax(weight * distance)]
    if np.max(distance * (weight > weight.max() * .1)) < .23:
        alternate = main * .67
    return [hex_color(main), hex_color(alternate)]


def nearest_color(pixels, centers):
    nearest = np.empty(len(pixels), dtype=np.int16)
    offsets = np.einsum('ij,ij->i', centers, centers)
    projector = (-2 * centers).T.copy(order='C')
    for offset in range(0, len(pixels), 16384):
        batch = pixels[offset:offset + 16384]
        nearest[offset:offset + len(batch)] = (batch @ projector + offsets).argmin(axis=1)
    return nearest


def quantize(rgba, detail=False):
    mask = rgba[:, :, 3] >= 3
    raw = rgba[mask].astype(np.float32)
    if not len(raw):
        raise ValueError('Cutout has no traceable pixels')
    alpha = raw[:, 3] / 255
    pixels = raw * np.column_stack((alpha, alpha, alpha, np.full_like(alpha, 1.15)))
    rng = np.random.default_rng(33)
    sample = rng.choice(len(pixels), min(22000, len(pixels)), replace=False)
    if detail:
        # The ordinary sample mostly sees broad fills. Reserve space for high
        # local contrast so thin outlines and tiny accents get their own colors.
        signal = premultiplied(rgba)
        surrounding = cv2.GaussianBlur(signal, (3, 3), 0)
        contrast = np.max(np.abs(signal - surrounding), axis=2)[mask]
        fine = np.flatnonzero((contrast > 12) & (pixels[:, :3].max(axis=1) + raw[:, 3] * .4 > 14))
        if len(fine):
            sample = np.concatenate((sample, rng.choice(fine, min(len(fine), 7500), replace=False)))
        colors = int(np.clip(14 + np.sqrt(len(pixels) / 470), 19, 39))
        if len(fine) / len(pixels) >= .025:
            colors += 5
    elif len(pixels) > 22000:
        # Sparse bright glints and high-alpha fine trim need enough representation
        # to retain their hue instead of collapsing into the tail of a glow.
        bright = np.flatnonzero((pixels[:, :3].max(axis=1) > 155) | (alpha > .91))
        if len(bright):
            sample = np.concatenate((sample, rng.choice(bright, min(3000, len(bright)), replace=False)))
    if not detail:
        colors = int(np.clip(12 + np.sqrt(len(pixels) / 510), 15, 34))
    if len(sample) < colors:
        colors = len(sample)
    cv2.setRNGSeed(4927)
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 23, .18)
    _, _, centers = cv2.kmeans(pixels[sample], colors, None, criteria, 1, cv2.KMEANS_PP_CENTERS)
    indices = nearest_color(pixels, centers)
    labels = np.full(mask.shape, -1, np.int16)
    labels[mask] = indices
    areas = np.bincount(indices, minlength=len(centers))
    alphas = centers[:, 3] / (255 * 1.15)
    rgb = centers[:, :3] / np.maximum(alphas[:, None], 1e-6)
    return labels, rgb, alphas, areas


def gradient_color(sample):
    opacity = float(np.clip(sample[3] / 255, 0, 1))
    straight = sample[:3] / opacity if opacity > 0 else sample[:3]
    return hex_color(straight), round(opacity, 3)


def premultiplied(rgba):
    pixels = rgba.astype(np.float32)
    pixels[:, :, :3] *= pixels[:, :, 3:4] / 255
    return pixels


def gradient_stops(profile, tolerance=1.75):
    # Keep actual highlight edges and smooth changes with a small set of stops.
    # The error threshold is measured in visible, premultiplied bytes.
    last = len(profile) - 1
    work = [(0, last)]
    stops = {0, last}
    while work:
        left, right = work.pop()
        if right <= left + 1:
            continue
        ratios = np.arange(1, right - left, dtype=np.float32)[:, None] / (right - left)
        line = profile[left] + (profile[right] - profile[left]) * ratios
        error = np.max(np.abs(profile[left + 1:right] - line), axis=1)
        split = int(error.argmax())
        if error[split] > tolerance:
            middle = left + 1 + split
            stops.add(middle)
            work.extend(((left, middle), (middle, right)))
    if len(stops) > 70:
        return None
    stops = sorted(stops)
    return [[round(x / max(last, 1), 5), *gradient_color(profile[x])] for x in stops]


def trace_gradient_bands(rgba, origin_x=0):
    """Recognize clean linear lighting across wide plates and title stripes."""
    height, width = rgba.shape[:2]
    if width < 3 * height or height > 280 or width < 64:
        return None
    pixels = premultiplied(rgba)
    # Bands are shared by adjacent rows only when their visible profile is the
    # same. Reject decorations with local details this model cannot preserve.
    col = np.arange(0, width, max(1, width // 113))
    signatures = pixels[:, col]
    paths = []
    start = 0
    while start < height:
        end = start + 1
        while end < height:
            gap = np.max(np.abs(signatures[end] - signatures[start]), axis=1)
            if gap.mean() > (3.4 if origin_x else 1.55) or gap.max() > (13 if origin_x else 7):
                break
            end += 1
        profile = np.median(pixels[start:end], axis=0)
        error = np.max(np.abs(pixels[start:end] - profile), axis=2)
        if error.max() > 30 or np.count_nonzero(error > 10) > len(error.ravel()) * .009:
            return None
        if origin_x:
            profile = cv2.GaussianBlur(profile[None], (15, 1), 2.7)[0]
        stops = gradient_stops(profile, 2.35 if origin_x else 1.75)
        if not stops:
            return None
        if profile[:, 3].max() >= 3:
            center_color, _ = gradient_color(profile[np.argmax(profile[:, 3])])
            paths.append([
                f'M{origin_x} {start}H{origin_x + width}V{end}H{origin_x}Z',
                center_color,
                1,
                [origin_x + .5, 0, origin_x + width - .5, 0, stops],
            ])
        if len(paths) > (19 if origin_x else 14):
            return None
        start = end
    return paths or None


def extract_smooth_gradient(rgba):
    """Trace the broad horizontal fade or the uninterrupted interior of a frame."""
    height, width = rgba.shape[:2]
    if height <= 128 and width >= 6 * height:
        opacity = np.median(rgba[height // 5:height * 4 // 5, :, 3], axis=0)
        if opacity[width // 5] >= 230 and opacity[-max(3, width // 20)] <= 41:
            for left in (round(width * .25), round(width * .40)):
                paths = trace_gradient_bands(rgba[:, left:], left)
                if paths:
                    return paths, (left, 0, width, height)
    if height < 180 or width < 160:
        return [], None
    pixels = premultiplied(rgba)
    left, right = 4, width - 4
    area = pixels[:, left:right]
    profile = np.median(area, axis=1)
    error = np.max(np.abs(area - profile[:, None]), axis=2)
    smooth = (error.max(axis=1) <= 5) & (profile[:, 3] >= 14)
    edges = np.flatnonzero(np.diff(np.pad(smooth, (1, 1))))
    if not len(edges):
        return [], None
    top, bottom = max(edges.reshape(-1, 2), key=lambda pair: pair[1] - pair[0])
    if bottom - top < height * .44:
        return [], None
    region = profile[top:bottom]
    stops = gradient_stops(region)
    if not stops:
        return [], None
    ink, _ = gradient_color(region[len(region) // 2])
    geom = f'M{left} {top}H{right}V{bottom}H{left}Z'
    return [[geom, ink, 1, [left, top + .5, left, bottom - .5, stops]]], (left, top, right, bottom)


def fit_path_gradient(points, samples):
    # Quantization gives each vector region a small color range. If that range
    # follows a spatial trend, interpolate it continuously inside the shape.
    if len(points) < 100 or np.max(np.ptp(points, axis=0)) < 14:
        return None
    if len(points) > 8000:
        stride = max(len(points) // 5000, 2)
        points, samples = points[::stride], samples[::stride]
    axis = points.mean(axis=0)
    offset = points - axis
    center = samples.mean(axis=0)
    signal = samples - center
    slopes = np.linalg.lstsq(offset, signal, rcond=None)[0]
    direction, _singular, _basis = np.linalg.svd(slopes)
    direction = direction[:, 0]
    projected = offset @ direction
    spread = projected @ projected
    if spread < 1:
        return None
    gradient = (projected @ signal) / spread
    predicted = projected[:, None] * gradient
    if (predicted ** 2).sum() < .3 * (signal ** 2).sum():
        return None
    low, high = np.percentile(projected, [0.5, 99.5])
    if np.max(np.abs((high - low) * gradient)) < 3:
        return None
    ends = np.concatenate((axis + direction * low, axis + direction * high))
    stops = [[offset, *gradient_color(center + t * gradient)] for offset, t in [(0, low), (1, high)]]
    return [*(round(float(value), 2) for value in ends), stops]


def coordinate(value):
    integer, half = divmod(int(value), 2)
    return f'{integer}.5' if half else str(integer)


def path_for_mask(mask, opacity, detail=False):
    x, y, width, height = cv2.boundingRect(mask)
    if not width or not height:
        return ''
    core = mask[y:y + height, x:x + width]
    double = cv2.resize(core, (width * 2, height * 2), interpolation=cv2.INTER_NEAREST)
    double = cv2.copyMakeBorder(double, 0, 1, 0, 1, cv2.BORDER_CONSTANT)
    # The extra sample closes each shape at the outer edge of the original
    # pixel cell. Otherwise hairline contours would lie inside their geometry.
    double = cv2.dilate(double, np.ones((2, 2), np.uint8), anchor=(1, 1))
    contours, _ = cv2.findContours(double, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    shapes = []
    minimum_area = 3 if opacity >= (.045 if detail else .055) else 7
    for contour in contours:
        area = cv2.contourArea(contour)
        if area < minimum_area:
            continue
        tolerance = .74 if opacity > .13 else 1.16
        if detail:
            narrow = 2 * area < 2.5 * cv2.arcLength(contour, True)
            if opacity > .12 and narrow or area <= 36:
                tolerance = .46
        points = cv2.approxPolyDP(contour, tolerance, True).reshape(-1, 2)
        if len(points) < 3:
            continue
        points += (x * 2, y * 2)
        previous = points[0]
        pieces = ['M', coordinate(previous[0]), ' ', coordinate(previous[1])]
        linear = False
        for point in points[1:]:
            if point[1] == previous[1]:
                pieces.extend(('H', coordinate(point[0])))
                linear = False
            elif point[0] == previous[0]:
                pieces.extend(('V', coordinate(point[1])))
                linear = False
            else:
                pieces.extend((' ' if linear else 'L', coordinate(point[0]), ' ', coordinate(point[1])))
                linear = True
            previous = point
        pieces.append('Z')
        shapes.append(''.join(pieces))
    return ''.join(shapes)


def vectorize_regions(rgba, labels, rgb, alpha, areas, detail=False):
    pixels = premultiplied(rgba)
    paths, smooth_section = extract_smooth_gradient(rgba)
    if smooth_section:
        left, top, right, bottom = smooth_section
        labels[top:bottom, left:right] = -1
    for index in np.argsort(alpha):
        opacity = float(round(alpha[index], 3))
        if not areas[index] or opacity < .012:
            continue
        occupied = labels == index
        vector = path_for_mask(occupied.astype(np.uint8), opacity, detail)
        if vector:
            yp, xp = np.nonzero(occupied)
            gradient = fit_path_gradient(np.column_stack((xp, yp)), pixels[occupied])
            item = [vector, hex_color(rgb[index]), 1 if gradient else opacity]
            if gradient:
                item.append(gradient)
            paths.append(item)
    return paths


def trace_section_glass(rgba):
    """Rebuild this sloped glass plate with a shared, continuous opacity fade."""
    shape = 'M3 3H831V78H40Z'
    pixels = premultiplied(rgba)
    body_profile = np.median(pixels[:, 92:145], axis=1)
    body = [shape, '#06112f', 1, [4, .5, 4, 80.5, gradient_stops(body_profile)]]
    atmosphere = [shape, '#0b248a', 1, [0, 0, 832, 0, [
        [0, '#032050', 0], [.29, '#032050', 0], [.67, '#08258c', .22], [1, '#031e75', .36],
    ]]]
    edge = ['M3 3L7 3L44 77L40 78Z', '#147eb9', 1, [3, 3, 40, 78, [
        [0, '#138cca', 1], [.48, '#0e67b1', 1], [1, '#0a4599', 1],
    ]]]
    edge_glow = ['M7 6L31 6L58 77L44 77Z', '#0042c2', 1, [4, 16, 31, 3, [
        [0, '#063bbe', .36], [.8, '#0435a1', .02], [1, '#0435a1', 0],
    ]]]
    # Recover the small triangle and its bloom from the source against the
    # center fill. Keeping it separate leaves its vector edges configurable.
    bounds = (slice(22, 60), slice(44, 76))
    observed = rgba[bounds][:, :, :3].astype(np.float32)
    base = body_profile[22:60, None, :3]
    delta = np.maximum(observed - base, 0)
    alpha = np.max(delta / (255 - base), axis=2, keepdims=True)
    foreground = np.minimum(base + delta / np.maximum(alpha, .001), 255)
    decal = np.zeros_like(rgba)
    decal[bounds] = np.rint(np.concatenate((foreground, alpha * 255), axis=2)).astype(np.uint8)
    arrow = vectorize_regions(decal, *quantize(decal))

    alpha_profile = np.median(rgba[15:68, :, 3], axis=0).astype(np.float32)
    alpha_profile[:78] = 255
    alpha_profile = cv2.GaussianBlur(alpha_profile[None], (15, 1), 2.5)[0]
    transparent = np.repeat(alpha_profile[:, None], 4, axis=1)
    return [body, atmosphere, edge_glow, edge, *arrow], [.5, 0, 833.5, 0, gradient_stops(transparent)]


def frame_dot_paths(boundary):
    """Vectorise the native pattern as a ten-pixel lattice of subtle discs."""
    bounds = np.asarray(boundary, dtype=np.float32)
    centers = [
        (x, y + .35)
        for y in range(76, 295, 10)
        for x in range(97, 544, 10)
        if cv2.pointPolygonTest(bounds, (float(x), y + .35), True) >= 2.5
    ]
    paths = []
    for radius, opacity in ((2.35, .022), (1.45, .031)):
        dot = f'a{radius:g} {radius:g} 0 1 0 '
        diameter = radius * 2
        path = ''.join(f'M{x - radius:.2f} {y:.2f}{dot}{diameter:g} 0{dot}{-diameter:g} 0Z' for x, y in centers)
        paths.append([path, '#535864', opacity])
    return paths


def draw_native_layer(layer):
    subpaths = layer['subpaths']
    outline = ''.join(path['d'] for path in subpaths)
    if layer['fill']:
        yield [outline, layer['fill'], layer['opacity']]
    if stroke := layer['stroke']:
        alignment = {'inner': 'inside', 'outer': 'outside'}.get(stroke['align'], 'center')
        if not all(path['closed'] for path in subpaths):
            alignment = 'center'
        yield [outline, stroke['color'], layer['opacity'] * stroke['opacity'], None, {
            'stroke': {
                'width': stroke['width'], 'align': alignment,
                'cap': stroke['cap'], 'join': stroke['join'],
                'miterLimit': stroke['miterLimit'],
            },
        }]


def trace_scene_panel():
    # The patterned and gradient fills are rebuilt alongside the original
    # PSD contour, stroke and symbol paths, in layer order.
    geometry = Path(__file__).with_name('geometry')
    native = json.loads((geometry / 'framed-scene-003-layers.json').read_text(encoding='utf-8'))['layers']
    battery = json.loads((geometry / 'framed-scene-003-battery.json').read_text(encoding='utf-8'))
    frame = [(533.074, 294.116), (543, 284.213), (543, 91.439), (518.847, 67.672),
             (217.438, 67.672), (206.52, 78.565), (110.903, 78.565), (98, 91.439),
             (98, 268.699), (121.16, 291.475)]
    pattern = [(121.16, 291.475), (287.58, 291.475), (306.438, 272.33),
               (420.583, 272.33), (442.42, 294.116), *frame[:-1]]
    body = native[0]['subpaths'][0]['d']
    return [
        [body, '#0b1625', 1, [98, 0, 543, 0, [
            [0, '#0c1727', .8], [.5, '#0b1624', .8], [1, '#0c1727', .8],
        ]]],
        *frame_dot_paths(pattern),
        *(path for layer in native for path in draw_native_layer(layer)),
        [battery['path'], battery['fill'], 1],
    ]


def trace(path):
    cv2.setNumThreads(1)
    key = path.stem.rsplit('__', 1)[1]
    with Image.open(path) as image:
        rgba = np.asarray(image.convert('RGBA'))
    detail = key in DETAIL_PRESETS
    labels, rgb, alpha, areas = quantize(rgba, detail)
    palette = choose_palette(rgb, alpha, areas)
    fade = None
    authored_scene = key == 'framed-scene-003' and rgba.shape[:2] == (377, 543)
    if key == 'section-001' and rgba.shape[:2] == (81, 834):
        paths, fade = trace_section_glass(rgba)
    elif authored_scene:
        paths = trace_scene_panel()
    else:
        paths = trace_gradient_bands(rgba) or vectorize_regions(rgba, labels, rgb, alpha, areas, detail)
    if not paths:
        raise ValueError(f'No vector geometry for {key}')
    data = {'paths': paths, 'palette': palette}
    if authored_scene:
        data['authoredGeometry'] = True
    if fade:
        data['mask'] = fade
    payload = json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n'
    destination = AUTHORED if authored_scene else DESTINATION
    staged = destination / f'.{key}.part'
    staged.write_text(payload)
    staged.replace(destination / f'{key}.json')
    return key, len(paths), len(payload)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('ids', nargs='*', help='Component IDs. Omit for all titles.')
    parser.add_argument('--jobs', type=int, default=3)
    args = parser.parse_args()
    by_id = {path.stem.rsplit('__', 1)[1]: path for path in CUTOUTS.glob('*/*/*__*.png')}
    unknown = set(args.ids) - by_id.keys()
    if unknown:
        parser.error('Unknown IDs: ' + ', '.join(sorted(unknown)))
    selected = args.ids or sorted(by_id)
    DESTINATION.mkdir(exist_ok=True)
    AUTHORED.mkdir(exist_ok=True)
    with ProcessPoolExecutor(max_workers=args.jobs) as pool:
        for key, paths, bytes_written in pool.map(trace, (by_id[key] for key in selected)):
            print(f'{key}\t{paths}\t{bytes_written}', flush=True)


if __name__ == '__main__':
    main()
