"""Rebuild inspected section ornaments from their PSD hierarchy.

Usage: python3 scripts/psd/rebuild_section_details.py --output /tmp/sections
Use audit_svg_zoom.cjs with the generated files staged in psd-authored.
"""
import argparse
import json
from pathlib import Path
import re

import numpy as np

from author_title_layers import ROOT, flatten_leaves, read_json, source_plan, draw_effect
from calibrate_native_paints import cached_layer_pixels, calibrate_assets
from native_layer_effects import enabled_effects, vector_effects
from native_vector_shapes import extract_psd, hex_color, layer_metadata, number
from rebuild_layer_paints import add_alpha_mask, hex_rgb
from rebuild_subtitle_vectors import BLENDS, cached_alpha_mask, effect_paint
from section_smart_objects import embedded_files, placed_art, transform_d
from split_native_group import catalog


SECTIONS = (1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13, 18, 19, 20, 25, 28, 29, 32,
            33, 34, 35, 36, 38, 44, 45, 46, 47, 48, 49, 50, 52, 53, 54)
STYLES = tuple(f'section-{n:03}' for n in SECTIONS)


def inside_stroke(shape, i):
    """Photoshop open inner strokes lie on the right in path direction.

    Parallel-offset the centreline with miters. For the original cubic arcs,
    clip a double stroke at the source curve to retain the tangent handles.
    """
    d, _, _, _, style = shape
    stroke = style['stroke']
    if 'C' in d:
        if i not in (1016, 1017, 1018, 1019, 2114):
            raise ValueError(f'Check open Bezier {i}')
        # End radii continue to the circle centre, not the chord of the arc.
        centre = '106 107' if i == 2114 else '28.9053 33.0787'
        style['paintClip'] = {'d': d + 'L' + centre + 'Z'}
        stroke['width'] *= 2
        return
    output = ''
    for contour in d.split('M')[1:]:
        xy = np.asarray(re.findall(r'-?[\d.]+', contour), float).reshape(-1, 2)
        dx = np.diff(xy, axis=0)
        normal = np.stack((-dx[:, 1], dx[:, 0]), axis=1)
        normal /= np.linalg.norm(normal, axis=1)[:, None]
        first, second = normal[:-1], normal[1:]
        miters = (first + second) / (1 + (first * second).sum(axis=1, keepdims=True))
        xy += np.vstack((normal[:1], miters, normal[-1:])) * stroke['width'] / 2
        output += 'M' + 'L'.join(number(x) + ' ' + number(y) for x, y in xy)
    shape[0] = output


def align_pixel_grid(paths, px, box):
    """Section 46 has Photoshop's align-to-pixel-grid enabled.

    Recover the placed extents from coverage, then apply the same transform
    to the native endpoints and all Bezier handles, keeping the original arcs.
    """
    y, x = np.where(px[:, :, 3] > 0)
    for path in paths:
        values = np.array(re.findall(r'-?[\d.]+', path[0]), float).reshape(-1, 2)
        sx, sy = (np.ptp(x)+1, np.ptp(y)+1) / np.ptp(values, axis=0)
        tx = box[0] + x.min() - values[:, 0].min()*sx
        ty = box[1] + y.min() - values[:, 1].min()*sy
        path[0] = transform_d(path[0], sx, sy, tx, ty)


def gradient_profile(px, left):
    # Centre colours and peak coverage are independent of the antialias
    # kernel of the two outside edges.
    alpha = px[..., 3]
    positions = np.linspace(1, px.shape[1]-2, 25).round().astype(int)
    stops = []
    for x in positions:
        r = px[alpha[:, x].argmax(), x]
        stops.append([round((x+.5)/px.shape[1], 5), hex_rgb(r[:3]), 1])
    return [left, 0, left + px.shape[1], 0, stops]


def shade(stream, row, paths, bounds):
    i = row['id']
    before, after = [], []
    for kind, fx in vector_effects(stream, row):
        if kind == 'gradientOverlay':
            for path in paths:
                path[3] = effect_paint(fx['gradient'], bounds)
        elif kind == 'colorOverlay':
            continue  # Applied while transforming the mark.
        else:
            # Photoshop specifies spread as a percentage of size.
            if kind == 'outerGlow' and (i in (1939, 1940, 1966, 1971, 1977, 2098, 2103, 2024, 2025, 2026) or
                                         1999 <= i <= 2007 or 2068 <= i <= 2077):
                # The PSD glow contour is steeper than a Gaussian falloff.
                fx['opacity'] = min(1, round(fx['opacity'] * 1.86, 5))
            if 'spread' in fx:
                fx['spread'] = fx['radius'] * fx['spread'] / 100
            out = draw_effect(kind, fx, paths, bounds)
            (before if kind == 'outerGlow' else after).extend(out)
    for kind, fx in enabled_effects(stream, row):
        if kind == 'innerShadow' and i in (967, 973):
            # Zero blur, 180 degrees and 3 px distance produce a sharp left edge.
            x = 3
            y, bottom = (10, 57) if i == 967 else (3, 63)
            after.append([f'M{x} {y}h3V{bottom}H{x}Z', hex_color(fx.encoded, None), 1, None, {}])
        if fx.get(b'Md  ') in (b'Ovrl', b'Lghn'):
            data = {'radius': fx.get(b'blur'), 'opacity': fx.get(b'Opct')/100,
                    'color': hex_color(fx.encoded, None),
                    'blend': 'overlay' if fx.get(b'Md  ') == b'Ovrl' else 'lighten'}
            (before if kind == 'outerGlow' else after).extend(draw_effect(kind, data, paths, bounds))
    return before + paths + after


def arrow(i):
    # Two raster-only folds. Keep the seam exactly horizontal, with a
    # separate blue and green ramp meeting at the point.
    if i == 969:
        d1 = 'M18 19L38 33H25Z'
        d2 = 'M18 47L38 33H25Z'
        extra = []
    else:
        d1 = 'M18 18L34 33H26L18 25Z'
        d2 = 'M18 48L34 33H26L18 41Z'
        extra = [['M18 30L23 33L18 36Z', '#00c3dc', 1, None, {}]]
    return [[d1, '#07d4cf', 1, [22, 28, 34, 22, [[0, '#00cbd6', 1], [.5, '#0fd9cc', 1], [1, '#39feaa', 1]]], {}],
            [d2, '#00a5eb', 1, [22, 35, 26, 29, [[0, '#00a7ea', 1], [.55, '#008ef5', 1], [1, '#1a70ff', 1]]], {}],
            *extra]



def round_rect(x, y, w, h, r):
    return (f'M{x+r} {y}h{w-2*r}a{r} {r} 0 0 1 {r} {r}v{h-2*r}a{r} {r} 0 0 1 {-r} {r}'
            f'h{2*r-w}a{r} {r} 0 0 1 {-r} {-r}v{2*r-h}a{r} {r} 0 0 1 {r} {-r}Z')


def stroke(d, color, width, alpha=1):
    return [d, color, alpha, None, {'stroke': {'width': width, 'cap': 'round', 'join': 'round', 'align': 'center'}}]


def raster_ribbon(x, y):
    # The only layer in 047 was already flattened in the source. Recover
    # the measured grid periods as nine dashed strokes, not traced pixels.
    def ramp(d, tint, length, alpha):
        return [d, tint, 1, [x, 0, x + length, 0, [[at, tint, a] for at, a in alpha]], {}]

    matrix = ''.join(f'M{x+46.3} {round(y+9.42+r*4.12254, 4)}H{x+755}' for r in range(9))
    grid = ramp(matrix, '#115fea', 755, [(0, 0), (.075, 0), (.175, .116), (.27, .302),
                    (.4, .298), (.55, .248), (.72, .152), (.86, .076), (1, 0)])
    grid[4] = {'stroke': {'align': 'center', 'width': 2.97, 'cap': 'butt', 'join': 'miter',
                          'dash': [2.28, .5684]}}
    # A lower-intensity base spans the fine horizontal gutters between
    # dashes. It reproduces their residual blue without blurring the grid.
    backing = [matrix, '#115fea', .34, grid[3],
               {'stroke': {'align': 'center', 'width': 3.43, 'cap': 'butt', 'join': 'miter'}}]
    grid[2] = .595
    return [
        ramp('M4 3H235V52.3H22Z', '#135ee2', 228, [(0, .409), (.33, .292), (.56, .179), (.79, .041), (1, 0)]),
        ramp('M11 3H697V10.8H104.1L102 7H12.5Z', '#25a0ff', 695,
             [(0, .38), (.13, .26), (.33, .17), (.58, .116), (.85, .037), (1, 0)]),
        ramp('M26 48.1H628V52.3H27.5Z', '#25a0ff', 625,
             [(0, .38), (.15, .235), (.33, .13), (.61, .05), (1, 0)]),
        backing, grid,
        ['M3 14.5L16.3 52.3H12L3 26.6Z', '#25a0ff', .55, None, {}],
        ['M3.25 3H7.15L24.8 52.3H20.8Z', '#25a0ff', 1, None, {}],
        ramp('M20.7 55.2H197V58H21.65Z', '#25a0ff', 194,
             [(0, 1), (.3, 1), (.52, .64), (.79, .21), (1, 0)]),
        ['M34.35 21.8L41.9 28.95L34.35 36.15Z', '#00fffa', 1, None, {}],
    ]


def reflection(i):
    if i == 2130:
        path = stroke('M19 11.1H78.2L120.5 53.3H878', '#418ce9', 2.03)
        path[3] = [19, 0, 878, 0, [[x, '#418ce9', a] for x, a in
            [(0, .01), (.067, .02), (.095, .36), (.12, .5), (.2, .39),
             (.4, .105), (.6, .009), (.9, .04), (1, .017)]]]
        return [path]
    return [['M94 12L124 42Q131 49 148 49H223L180 14Z', '#d4e9ff', 1,
             {'type': 'radial', 'cx': 136, 'cy': 49, 'rx': 69, 'ry': 11,
              'rotation': 10, 'stops': [[0, '#c0d7fc', .34], [.4, '#bed2f7', .23], [1, '#a8bbdd', 0]]}, {}]]


def document_mark():
    # Placed PNG "release-p": the glass face sits over the solid blue tab.
    face = round_rect(30.5, 32.5, 43, 36, 2.1)
    lines = 'M36.8 42.2H65M36.8 48.8H54.3M36.8 55.2H44.3'
    pointer = 'M59 52.1L68.2 57.6L64.3 59.5L67.2 63.9L64.4 65L61.8 60.7L59 63.1Z'
    tab = round_rect(22, 25, 36.7, 26, 1.8)
    # The blue tab is refracted at the seam under the glass.
    return [[tab, '#006eff', 1,
             [22, 25, 59, 25, [[0, '#006eff', 1], [1, '#0051db', 1]]], {}],
            [face, '#99c6ff', .4, None, {}],
            [face, '#426394', 1, [52, 0, 65, 0, [[0, '#426394', 0], [.51, '#426394', .42], [1, '#426394', 0]]], {}],
            [face, '#47669a', 1, [0, 46, 0, 56, [[0, '#47669a', 0], [.51, '#47669a', .39], [1, '#47669a', 0]]], {}],
            stroke(face, '#b2d3ff', 1.1, .38),
            stroke(lines, '#ffffff', 1.85), [pointer, '#ffffff', 1, None, {}]]


def cube_mark():
    # Placed PNG "数据治理": four detached arcs, drilled nodes, hollow
    # cube with a split top face and two inset status bars.
    arcs = ('M25 32.6A15.6 15.6 0 0 0 15.2 42.8M35 32.6A15.6 15.6 0 0 1 45.2 42.8'
            'M25 62.4A15.6 15.6 0 0 1 15.2 52.6M35 62.4A15.6 15.6 0 0 0 45.2 52.6')
    nodes = ''.join(f'M{x-2.4} {y}a2.4 2.4 0 1 1 4.8 0a2.4 2.4 0 1 1 -4.8 0Z'
                    for x, y in ((30.2, 32.4), (30.2, 62.6), (15.4, 47.7), (45.4, 47.7)))
    cube = 'M21.8 43.4L30.2 39.3L39 43.4V51.9L30.2 55.9L21.8 51.9ZM21.8 43.4L30.2 47.4L39 43.4M30.2 47.4V55.9'
    return [stroke(arcs, '#ffffff', 2.4), stroke(nodes, '#ffffff', 2.2), stroke(cube, '#ffffff', 2.35),
            stroke('M33.7 50.3V51.5M35.7 48.7V50.6', '#ffffff', 1.15)]


def blue_flare():
    out = []
    for rx, ry, stops in (
            (82, 46, [(0, '#0c72ff', .18), (.37, '#0864ff', .13), (.76, '#065dfe', .063), (1, '#055dfe', 0)]),
            (82, 14, [(0, '#169aff', .62), (.25, '#0c73ff', .24), (.6, '#095ffe', .075), (1, '#035dfe', 0)]),
            (82, 4.1, [(0, '#92f9ff', 1), (.12, '#169eff', .92), (.29, '#0784ff', .39), (.68, '#066aff', .135), (1, '#066aff', 0)]),
            (10, 3.6, [(0, '#ffffff', 1), (.27, '#afffff', .87), (.55, '#41ceff', .6), (1, '#169cff', 0)])):
        out.append(['M232 13H396V105H232Z', stops[0][1], 1,
                    {'type': 'radial', 'cx': 314.1, 'cy': 59.15, 'rx': rx, 'ry': ry, 'stops': stops}, {}])
    return out


def edge_paint(paths, px, box):
    # For open strokes at the top and bottom of the panel the centreline
    # would fall between two source rows. Sample the original interior row.
    for shape in paths:
        if not shape[4].get('stroke'):
            continue
        profile = gradient_profile(px, box[0])
        for stop in profile[4]:
            x = round(stop[0] * px.shape[1] - .5)
            x = max(3, min(x, px.shape[1]-4))
            stop[1] = hex_rgb(px[px[:, x, 3].argmax(), x, :3])
            stop[2] = round(float(px[:, x, 3].max()) / 255, 5)
        shape[3] = profile


def render(stream, rows, objects, doc, palette, selected):
    bounds = doc['sourceBounds']
    output, groups = [], []
    layers = {l['id']: l for l in doc['layers']}
    bases = {}
    for i, row in rows.items():
        if i not in selected or row['section']:
            continue
        y, x, bottom, right = row['box']
        box = x-bounds[0], y-bounds[1], right-bounds[0], bottom-bounds[1]
        meta = layer_metadata(stream, row)
        if i in layers:
            layer = layers[i]
            paths = layer['calibrated']
            if 2107 <= i <= 2116:
                align_pixel_grid(paths, cached_layer_pixels(stream, row), box)
                if i in (2115, 2116):
                    # The 16px inner stroke exceeds the 12.5px radius.
                    # A clipped SVG stroke self-intersects here. Photoshop
                    # fills the entire disk, including its centre.
                    paths[0][4].pop('stroke')
            for shape in paths:
                if shape[4].get('stroke') and layer['stroke']['align'] == 'inner' and 'Z' not in shape[0]:
                    inside_stroke(shape, i)
        elif i == 2119:
            paths = raster_ribbon(*box[:2])
        elif i in (2130, 2136):
            paths = reflection(i)
        elif i == 2167:
            paths = document_mark()
        elif i == 2192:
            paths = cube_mark()
        elif i == 2186:
            paths = blue_flare()
        elif i in (969, 976):
            paths = arrow(i)
        elif i in (1948, 2105):
            # The overlaid paint is integrated into its clipping base below.
            continue
        else:
            paths = placed_art(stream, row, objects, bounds)
            if i in (2011, 2067):
                px = cached_layer_pixels(stream, row)
                for shape in paths:
                    if not shape[4].get('outerGlow'):
                        shape[3] = gradient_profile(px, box[0])
        if not paths:
            raise ValueError(f'Empty source layer {i}')
        if i == 2067:
            for path in paths:
                if glow := path[4].get('outerGlow'):
                    glow['opacity'] = .77
        if i == 2123:
            # This downward open corner is on the *outside* of the upper
            # return. Keep the two warm accents tangent to the blue rails.
            paths[4] = stroke('M72.186 10.09H53.2L46.83 24.8', '#b37047', 2.03)
            paths[4][4]['stroke']['cap'] = 'butt'
            paths[3] = stroke('M43.7 71.9H12.5L24.6 47.7', '#de895f', 4.03)
            paths[3][4]['stroke']['cap'] = 'square'
            paths[2][2] = .86
            paths[2][0] = transform_d(paths[2][0], 1, 1, 0, .19)
            paths[2][4]['paintClip']['d'] = transform_d(paths[2][4]['paintClip']['d'], 1, 1, 0, .19)
            paths[2][4]['stroke']['width'] = 4.48
            # The PSB was scaled to 2.03x, leaving a narrow half-tone on
            # both sides of the outline. Separate it from the sharp core.
            contour = paths[1][0]
            paths[1][2] = .74
            paths.insert(1, stroke(contour, '#3481cf', 2.48, .28))
            # Diagonal fade measured along the face of the embedded PSB.
            for shape in paths:
                shape[4]['paintMask'] = [234, 0, 306.43, 27.52,
                    [[0, '#ffffff', 1], [.13, '#ffffff', .938], [.4, '#ffffff', .64],
                     [.69, '#ffffff', .29], [.91, '#ffffff', .055], [1, '#ffffff', 0]]]
        if i in (1006, 1062, 965):
            edge_paint(paths, cached_layer_pixels(stream, row), box)
        if i == 1947:
            paths[0][3] = [489, 95, 557, 54, [[0, '#34baff', 1], [1, '#195bff', 1]]]
        if i == 2021:
            paths[0][3] = gradient_profile(cached_layer_pixels(stream, rows[2105]), 939-bounds[0])
        if meta['effects']:
            paths = shade(stream, row, paths, box)
        if i in (2162, 2163):
            # Opaque panels hide the stroke alpha from inverse compositing.
            # Retain the PSD's diagonal gradient instead of fitting the seam.
            if i == 2162:
                paths[1][3] = effect_paint(layers[i]['stroke']['gradient'], box)
            else:
                # An angled gradient is clipped to the short side of the
                # panel. Recover its support from the two intact edge rows.
                paths[1][3] = [397, 3, 505, 111, [[a, '#152448', v] for a, v in
                    ((0, 1), (.12, .965), (.294, .81), (.5, .52), (.72, .23), (.88, .066), (1, 0))]]
            paths[1][4]['stroke']['width'] = 1.8
            # The translucent inside stroke replaces the outside 1px of
            # the underlying rectangle, exposing its transparent edges.
            left, right = (4.6562, 91.3471) if i == 2162 else (104.66, 822.6875)
            paths[0][0] = f'M{left} 4.2464H{right}V90.9373H{left}Z'
            paths.reverse()
        if i == 2165:
            paths[0][4]['outerGlow']['opacity'] = .5
            paths[0][4]['outerGlow']['radius'] = 8
            paths[1][2] = .35
        if i == 1991:
            # Mask the combined surface once, avoiding a second alpha
            # buildup across the long fading tail.
            paths[0][4]['innerGlow'] = paths.pop()[4]['innerGlow']
            paths[0][4]['innerGlow'].pop('effectOnly')
            paths[0][3] = [0, 0, 810, 0, [[0, '#05102e', 1], [.4, '#05102e', 1],
                              [.64, '#041238', 1], [.86, '#041751', 1], [1, '#03184d', 1]]]
        if i in (2144, 2145):
            # A hollow contour also emits a glow, but the enclosed area must
            # stay transparent. Drive the blur from the stroke, not the fill.
            paths[0][4]['stroke'] = paths[2][4]['stroke']
            paths[0][4]['outerGlow']['opacity'] = .8
            paths[-1][4]['innerGlow']['opacity'] = .17
        if meta['pixelMask']:
            mask = cached_alpha_mask(stream, rows, layers[i])
            if mask:
                paths = add_alpha_mask(paths, mask[0], box, mask[1])
        if meta['clipped']:
            base = bases[row['parents']]
            for shape in paths:
                shape[4]['paintClip'] = {'d': base[0]}
                shape[2] *= base[2]
                if 'paintMask' in base[4]:
                    shape[4]['paintMask'] = base[4]['paintMask']
        else:
            bases[row['parents']] = next((path for path in paths if not path[4].get('outerGlow')), paths[0])
        if meta['blend'] in BLENDS:
            for shape in paths:
                shape[4]['blendMode'] = BLENDS[meta['blend']]
        if i in (1992, 1923):
            # Photoshop blends these strokes inside their own masked panel.
            # Bake the overlay tint to avoid a white edge on transparent SVG.
            for shape in paths:
                shape[4].pop('blendMode', None)
                shape[1] = '#0837aa' if i == 1992 else '#1447d2'
                if i == 1992:
                    shape[2] *= .45
        if i == 1922:
            for shape in paths:
                shape[1] = '#184afb'
                shape[2] = .087
        if i == 1930:
            # The clipped bands and their fill share a single opacity.
            fill, outline, inner = output
            opacity = fill[2]
            fill[2] = 1
            for shape in paths:
                shape[2] = 1
            output[:] = [fill, *paths, inner, outline]
            groups.append({'from': 0, 'to': 1 + len(paths), 'opacity': opacity})
            continue
        first = len(output)
        output.extend(path for path in paths if path[2] > 0)
        opacity = meta['opacity']
        opacity *= layers.get(i, {}).get('originalOpacity', 1)
        if opacity != 1:
            groups.append({'from': first, 'to': len(output), 'opacity': round(opacity, 5)})
    result = {'authoredGeometry': True, 'palette': palette, 'paths': output}
    if groups:
        result['pathGroups'] = groups
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--inputs', type=Path, default=ROOT.parent)
    parser.add_argument('styles', nargs='*')
    options = parser.parse_args()
    hierarchy = read_json(ROOT / 'src/assets/psd-title-hierarchy.json')
    plan = source_plan()
    styles = options.styles or STYLES
    documents, selections = [], {}
    source = options.inputs / plan[STYLES[0]][0].name
    for key in styles:
        if key not in STYLES:
            raise ValueError(f'No recipe for {key}')
        palette = read_json(ROOT / 'src/assets/psd-vectors' / (key+'.json'))['palette']
        selected = set(flatten_leaves(hierarchy[key]))
        doc = extract_psd(source, plan[key][1], selected, True)
        selections[key] = selected
        doc['unsupported'] = []  # Placed artwork is decoded separately in render().
        for layer in doc['layers']:
            layer['warnings'] = []
            layer['opacity'] = 1
            layer['originalOpacity'] = float(np.prod([g['opacity'] for g in layer['ancestors']]))
            layer['ancestors'] = [dict(g, opacity=1) for g in layer['ancestors']]
            if layer['id'] in (1006, 934, 2244):
                layer['fill'] = layer['gradient'] = None  # Zero-area, open lines.
        documents.append((key, doc, palette))

    def calibrated(name, document, layer, paths):
        layer['calibrated'] = paths
        return paths

    list(calibrate_assets(source, documents, transform_paths=calibrated))
    options.output.mkdir(parents=True, exist_ok=True)
    with source.open('rb') as stream:
        *_, rows, begin, end = catalog(stream)
        objects = embedded_files(stream, begin, end)
        rows = {row['id']: row for row in rows if not row['section']}
        for name, doc, palette in documents:
            asset = render(stream, rows, objects, doc, palette, selections[name])
            (options.output / (name+'.json')).write_text(json.dumps(asset, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main()
