"""Reconstruct PSD title groups from the selected editable shapes and layer effects.

Use --output to stage the SVG data for comparison before library integration.
The exporter rejects layers whose geometry or paint cannot be drawn reliably.
"""
import argparse
from copy import deepcopy
import json
import math
from pathlib import Path

import cv2
import numpy as np

from calibrate_native_paints import cached_layer_pixels
from embedded_eps_shapes import linked_eps_records, placed_paths
from native_layer_effects import enabled_effects, vector_effects
from native_vector_shapes import (
    authored_asset, document_resources, extract_psd, gradient_geometry,
    gradient_stops, hex_color, layer_metadata, rgb_transform, UnsupportedShape,
)
from rebuild_layer_paints import add_alpha_mask, layer_mask
from rebuild_pixel_shapes import draw_pixel_layer
from split_native_group import catalog


ROOT = Path(__file__).resolve().parents[2]
BLEND = {
    'norm': None, 'pass': None, 'scrn': 'screen', 'mul ': 'multiply',
    'over': 'overlay', 'lite': 'lighten', 'dark': 'darken',
    'sLit': 'soft-light', 'hLit': 'hard-light', 'div ': 'color-dodge',
    'idiv': 'color-burn', 'lum ': 'luminosity',
}


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def flatten_leaves(nodes):
    for node in nodes:
        if node['kind'] == 'artwork':
            if not node.get('note'):
                yield node['id']
        else:
            yield from flatten_leaves(node.get('children', []))


def source_plan():
    raw = (ROOT / 'scripts/psd/photoshop-title-plan.jsxinc').read_text(encoding='utf-8')
    batches = json.loads(raw[raw.index('['):raw.rindex(']') + 1])
    return {item['id']: (ROOT.parent / batch['source'], item['rect'])
            for batch in batches for item in batch['items']}


def gradient_paint(gradient, bounds):
    geometry = gradient_geometry(gradient, bounds)
    stops = [[round(at, 5), tint, round(alpha, 5)] for at, tint, alpha in gradient_stops(gradient)]
    if gradient['kind'] == 'radial':
        return {'type': 'radial', 'cx': geometry['cx'], 'cy': geometry['cy'],
                'rx': geometry['r'], 'ry': geometry['r'], 'stops': stops}
    return [geometry[axis] for axis in ('x1', 'y1', 'x2', 'y2')] + [stops]


def draw_effect(kind, data, source_paths, bounds):
    shapes = [path for path in source_paths if not path[4].get('stroke')]
    if not shapes:
        shapes = source_paths if kind != 'frame' else []
    color, opacity = data['color'], data['opacity']
    effects = []
    for shape in shapes:
        outline, _, _, _, style = shape
        rule = style.get('fillRule', 'evenodd')
        if kind in ('outerGlow', 'dropShadow', 'innerGlow', 'innerShadow'):
            field = 'outerGlow' if kind in ('outerGlow', 'dropShadow') else 'innerGlow'
            if style.get('stroke') and field == 'innerGlow':
                continue
            effects.append([outline, '#ffffff', 1, None, {
                **style, field: {key: value for key, value in data.items() if key != 'blend'} | {'effectOnly': True},
                **({'blendMode': data['blend']} if data.get('blend') else {}),
            }])
        elif kind == 'frame':
            gradient = gradient_paint(data['gradient'], bounds) if data['gradient'] else None
            effects.append([outline, color, opacity, gradient, {'fillRule': rule, 'stroke': {
                'width': data['width'], 'align': data['align'], 'cap': 'butt', 'join': 'round',
            }}])
        else:
            gradient = gradient_paint(data['gradient'], bounds) if data['gradient'] else None
            effects.append([outline, color, opacity, gradient, style])
    return effects


def effect_paints(stream, row, transform):
    enabled = list(enabled_effects(stream, row))
    supported = list(vector_effects(stream, row, transform))
    known = {kind for kind, _ in supported}
    for kind, effect in enabled:
        if kind in known:
            continue
        mode = {b'Nrml': None, b'Scrn': 'screen', b'Mltp': 'multiply',
                b'Drkn': 'darken', b'Over': 'overlay', b'linearDodge': 'screen'}.get(effect.get(b'Md  '), 'unsupported')
        opacity = effect.get(b'Opct', 100) / 100
        radius = effect.get(b'blur', 0)
        if not opacity:
            continue
        if kind not in ('innerShadow', 'dropShadow', 'innerGlow', 'outerGlow') or not radius or mode == 'unsupported':
            raise UnsupportedShape(f'{row["id"]} needs {kind} in its original blend mode')
        distance = effect.get(b'Dstn', 0)
        angle = math.radians(effect.get(b'lagl', 90))
        supported.append((kind, {
            'color': hex_color(effect.encoded, transform), 'opacity': opacity, 'radius': radius,
            'spread': effect.get(b'Ckmt', 0) * radius / 100,
            'dx': round(-distance * math.cos(angle), 4), 'dy': round(distance * math.sin(angle), 4),
            'blend': mode,
        }))
    return supported


def path_shapes(asset, layer, palette):
    geometry = deepcopy(layer)
    geometry['warnings'] = []
    geometry['opacity'] = 1
    for group in geometry['ancestors']:
        group['opacity'] = 1
    combined = {item['operation'] for item in geometry['subpaths']}
    if combined == {1, 2} and all(item['closed'] for item in geometry['subpaths']):
        # A PSD add/subtract shape is an exact SVG even-odd path when the
        # subtract contours are holes in the original outer outline.
        geometry['subpaths'] = [{**item, 'operation': 0} for item in geometry['subpaths']]
    paint = authored_asset(dict(asset, layers=[geometry], unsupported=[]), palette)
    return [path for path in paint['paths'] if path[2] > 0]


def from_document(source, bounds, selected, palette, allow_pixels=True):
    selected = set(selected)
    native = extract_psd(source, bounds, selected, True)
    by_id = {layer['id']: layer for layer in native['layers']}
    output, groups, kind_counts = [], [], {'native': 0, 'redrawn': 0}
    height, width = native['height'], native['width']
    left, top = bounds[:2]
    with source.open('rb') as stream:
        _, _, _, resource_at, _, rows, document_at, document_end = catalog(stream)
        transform = rgb_transform(dict(document_resources(stream, resource_at)).get(1039))
        embedded = {uid: (at, size) for uid, at, size in linked_eps_records(stream, document_at, document_end)}
        for row in rows:
            if row['section'] or row['id'] not in selected:
                continue
            i = row['id']
            layer = by_id.get(i)
            y1, x1, y2, x2 = row['box']
            position = x1 - left, y1 - top, x2 - left, y2 - top
            # Some alignment guides and smart-filter masks have no pixels
            # intersecting the style. The native crop excludes them too.
            if x2 <= x1 or y2 <= y1 or x2 <= left or y2 <= top or position[0] >= width or position[1] >= height:
                continue
            meta = layer if layer else layer_metadata(stream, row)
            if not meta['opacity']:
                continue
            cache = None
            parents = [layer_metadata(stream, rows[index]) for index in row['parents']]
            if meta['clipped'] or any(ancestor['clipped'] for ancestor in parents):
                raise UnsupportedShape(f'{i} needs its Photoshop clipping stack')
            if meta['blend'] not in BLEND or any(ancestor['blend'] not in ('norm', 'pass') for ancestor in parents):
                raise UnsupportedShape(f'{i} needs an unsupported composition mode')
            if any(ancestor['effects'] and list(enabled_effects(stream, rows[index]))
                   for ancestor, index in zip(parents, row['parents'])):
                raise UnsupportedShape(f'{i} depends on an effect applied to a complete group')
            if layer:
                artwork = path_shapes(native, layer, palette)
                kind_counts['native'] += 1
            elif embedded and (placed := placed_paths(stream, row, embedded, bounds)):
                artwork = placed
                for path in artwork:
                    path[2] *= meta['fillOpacity']
                kind_counts['native'] += 1
            else:
                if not allow_pixels:
                    raise UnsupportedShape(f'{i} is not an editable shape layer')
                if not {-1, 0, 1, 2}.issubset({channel for channel, _ in row['channels']}):
                    raise UnsupportedShape(f'{i} has no standard layer cache')
                cache = cached_layer_pixels(stream, row)
                if cache is None or not cache[:, :, 3].any():
                    continue
                artwork = draw_pixel_layer(cache, position[:2], meta['fillOpacity'])
                kind_counts['redrawn'] += 1
            if meta['effects']:
                supported = effect_paints(stream, row, transform)
                if not layer and supported:
                    raise UnsupportedShape(f'{i} has effects on a raster-only layer')
                if supported:
                    shapes = path_shapes(native, {**layer, 'fillOpacity': 1}, palette)
                    before, after = [], []
                    for kind, data in supported:
                        item = draw_effect(kind, data, shapes, position)
                        (before if kind in ('outerGlow', 'dropShadow') else after).extend(item)
                    artwork = before + artwork + after
            if meta['pixelMask'] or any(parent['pixelMask'] for parent in parents):
                cache = cache if cache is not None else cached_layer_pixels(stream, row)
                if cache is None:
                    raise UnsupportedShape(f'{i} needs a missing mask reference')
                for masked in [row, *(rows[index] for index in row['parents'])]:
                    if not any(channel in (-2, -3) for channel, _ in masked['channels']):
                        continue
                    alpha_mask = layer_mask(stream, masked, (x1, y1, x2, y2))
                    if alpha_mask is not None:
                        for path in artwork:
                            if len(path) < 5:
                                path.append({})
                        artwork = add_alpha_mask(artwork, alpha_mask, position, cache[:, :, 3] / 255)
            group_opacity = round(float(meta['opacity'] * np.prod([parent['opacity'] for parent in parents])), 5)
            for path in artwork:
                path[2] = round(float(path[2]), 5)
                if BLEND[meta['blend']]:
                    if len(path) < 5:
                        path.append({})
                    path[4]['blendMode'] = BLEND[meta['blend']]
            start = len(output)
            output.extend(path for path in artwork if path[2] > 0)
            if len(output) > start and 0 < group_opacity < 1:
                groups.append({'from': start, 'to': len(output), 'opacity': group_opacity})
    if not output:
        raise UnsupportedShape('empty SVG geometry')
    vector = {'authoredGeometry': True, 'palette': palette, 'paths': output}
    if groups:
        vector['pathGroups'] = groups
    return vector, kind_counts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('ids', nargs='+')
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--native-only', action='store_true')
    options = parser.parse_args()
    cv2.setNumThreads(1)
    all_layers = read_json(ROOT / 'src/assets/psd-title-hierarchy.json')
    all_sources = source_plan()
    options.output.mkdir(parents=True, exist_ok=True)
    for key in options.ids:
        source, bounds = all_sources[key]
        stock = read_json(ROOT / 'src/assets/psd-vectors' / (key + '.json'))
        try:
            asset, kinds = from_document(source, bounds, flatten_leaves(all_layers[key]), stock['palette'], not options.native_only)
        except (ValueError, KeyError, OSError, OverflowError) as error:
            print(f'{key}\tneeds review\t{error}', flush=True)
            continue
        (options.output / (key + '.json')).write_text(
            json.dumps(asset, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8',
        )
        print(f'{key}\tnative={kinds["native"]}\tredrawn={kinds["redrawn"]}', flush=True)


if __name__ == '__main__':
    main()
