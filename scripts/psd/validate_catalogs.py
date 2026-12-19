"""Check that every registered PSD title can render at its declared size. Pillow is only needed for local bitmap checks."""
import json
import math
import re
from collections import Counter
from pathlib import Path


project = Path(__file__).resolve().parents[2]
assets = project / 'src' / 'assets' / 'psd-titles'
vectors = project / 'src' / 'assets' / 'psd-vectors'
category_names = {'main': '大标题', 'section': '小标题', 'framed': '小标题加框'}
COLOR = re.compile(r'^#[a-f\d]{6}$', re.IGNORECASE)
PATH = re.compile(r'^M[MLHVCSQTAZmlhvcsqtazEe0-9 .,+-]+$')


def valid_gradient(gradient):
    if isinstance(gradient, dict):
        stops = gradient['stops']
        geometry_valid = (
            gradient['type'] == 'radial'
            and all(math.isfinite(gradient[key]) for key in ('cx', 'cy', 'rx', 'ry'))
            and gradient['rx'] > 0 and gradient['ry'] > 0
            and math.isfinite(gradient.get('rotation', 0))
        )
    else:
        *coordinates, stops = gradient
        geometry_valid = len(coordinates) == 4 and all(math.isfinite(v) for v in coordinates)
    return geometry_valid and len(stops) >= 2 and all(
        0 <= offset <= 1 and 0 <= alpha <= 1 and COLOR.fullmatch(tint)
        for offset, tint, alpha in stops
    )

def valid_surface(surface, width):
    rows = surface['rows']
    ys = [row['y'] for row in rows]
    return (len(ys) >= 2 and all(math.isfinite(y) for y in ys)
            and ys == sorted(set(ys))
            and (not surface.get('clip') or PATH.fullmatch(surface['clip']))
            and all(valid_gradient([0, 0, width, 0, row['stops']]) for row in rows))


def validate_vector(key, path, size, authored=False):
    vector = json.loads(path.read_text(encoding='utf-8'))
    if authored and vector.get('authoredGeometry') is not True:
        raise ValueError(f'{key}: authored SVG needs its authored geometry marker')
    if len(vector['palette']) != 2 or not all(COLOR.fullmatch(color) for color in vector['palette']):
        raise ValueError(f'{key}: invalid vector palette')
    surfaces = vector.get('surfaces', [])
    finish = vector.get('edgeFinish')
    if finish:
        if not PATH.fullmatch(finish['clip']):
            raise ValueError(f'{key}: invalid edge extent')
        if 'surface' in finish:
            surfaces = surfaces + [finish['surface']]
        elif not surfaces or vector['paths'] or vector.get('edgeBands'):
            raise ValueError(f'{key}: missing glass or non-reusable paint')
    for band in vector.get('edgeBands', []):
        profiles = band['profiles']
        axis = band.get('tangent', [])
        if (not PATH.fullmatch(band['d']) or not profiles or not all(map(valid_gradient, profiles))
                or len(axis) != (4 if len(profiles) > 1 else 0) or not all(map(math.isfinite, axis))):
            raise ValueError(f'{key}: invalid diagonal trim')
    if 'contourClip' in vector and (not surfaces or not PATH.fullmatch(vector['contourClip'])):
        raise ValueError(f'{key}: invalid light field boundary')
    if not vector['paths'] and not surfaces:
        raise ValueError(f'{key}: no vector artwork')
    for surface in surfaces:
        if not valid_surface(surface, size[0]) or not 0 <= surface['rows'][0]['y'] < surface['rows'][-1]['y'] <= size[1]:
            raise ValueError(f'{key}: invalid continuous color surface')
    if 'mask' in vector and not valid_gradient(vector['mask']):
        raise ValueError(f'{key}: invalid vector alpha mask')
    last_path = 0
    for group in vector.get('pathGroups', []):
        start, end = group['from'], group['to']
        if not (isinstance(start, int) and isinstance(end, int)
                and last_path <= start < end <= len(vector['paths'])
                and 0 < group['opacity'] < 1):
            raise ValueError(f'{key}: invalid vector path group opacity')
        last_path = end
    for outline, color, opacity, *extra in vector['paths']:
        if not PATH.fullmatch(outline) or not COLOR.fullmatch(color) or not 0 < opacity <= 1:
            raise ValueError(f'{key}: invalid vector path')
        if len(extra) > 2 or extra and extra[0] is not None and not valid_gradient(extra[0]):
            raise ValueError(f'{key}: invalid vector gradient')
        if len(extra) == 2:
            style = extra[1]
            stroke = style.get('stroke')
            glow = style.get('innerGlow')
            outer = style.get('outerGlow')
            mask = style.get('paintMask')
            clip = style.get('paintClip')
            if style.get('fillRule', 'evenodd') not in ('nonzero', 'evenodd') or stroke and not (
                math.isfinite(stroke['width']) and stroke['width'] > 0
                and stroke.get('align', 'center') in ('inside', 'outside', 'center')
                and all(math.isfinite(v) and v >= 0 for v in stroke.get('dash', []))
            ):
                raise ValueError(f'{key}: invalid vector drawing style')
            if glow and (stroke or not (
                COLOR.fullmatch(glow['color']) and 0 < glow['opacity'] <= 1
                and math.isfinite(glow['radius']) and glow['radius'] > 0
                and math.isfinite(glow.get('spread', 0)) and glow.get('spread', 0) >= 0
                and all(math.isfinite(glow.get(axis, 0)) for axis in ('dx', 'dy'))
            )):
                raise ValueError(f'{key}: invalid vector inner glow')
            if outer and (glow or not (
                COLOR.fullmatch(outer['color']) and 0 < outer['opacity'] <= 1
                and math.isfinite(outer['radius']) and outer['radius'] > 0
                and math.isfinite(outer.get('spread', 0)) and outer.get('spread', 0) >= 0
                and all(math.isfinite(outer.get(axis, 0)) for axis in ('dx', 'dy'))
            )):
                raise ValueError(f'{key}: invalid vector outer glow')
            if mask:
                if isinstance(mask, dict) and mask.get('type') == 'surface':
                    if not (math.isfinite(mask['x']) and math.isfinite(mask['width']) and mask['width'] > 0
                            and valid_surface(mask, mask['width'])):
                        raise ValueError(f'{key}: invalid continuous paint opacity mask')
                elif not valid_gradient(mask):
                    raise ValueError(f'{key}: invalid vector paint opacity mask')
            if clip and (not PATH.fullmatch(clip['d']) or clip.get('fillRule', 'evenodd') not in ('evenodd', 'nonzero')):
                raise ValueError(f'{key}: invalid vector paint clip path')
            if style.get('blendMode') not in (None, 'screen', 'multiply', 'overlay', 'lighten', 'darken',
                    'soft-light', 'hard-light', 'color-dodge', 'color-burn', 'luminosity'):
                raise ValueError(f'{key}: invalid vector blend mode')


def validate_detail(key, size, precision_file, hairline_file):
    if precision_file:
        data = json.loads(precision_file.read_text(encoding='utf-8'))
        if not PATH.fullmatch(data['clipping']) or not data['paths']:
            raise ValueError(f'{key}: invalid precision clip')
        for outline, color, opacity in data['paths']:
            if not PATH.fullmatch(outline) or not COLOR.fullmatch(color) or not 0 < opacity <= 1:
                raise ValueError(f'{key}: invalid precision geometry')
    if hairline_file:
        lines = json.loads(hairline_file.read_text(encoding='utf-8'))
        if not lines:
            raise ValueError(f'{key}: empty hairline data')
        for x1, y1, x2, y2, color, width, opacity in lines:
            axis_aligned = (x1 == x2) != (y1 == y2)
            in_view = all(0 <= x <= size[0] for x in (x1, x2)) and all(0 <= y <= size[1] for y in (y1, y2))
            if not (axis_aligned and in_view and math.isfinite(width) and width > 0
                    and COLOR.fullmatch(color) and 0 < opacity <= 1):
                raise ValueError(f'{key}: invalid adaptive hairline')


def png_layers():
    by_id = {}
    source = 'Photoshop无字切图'
    for path in (project / source).glob('*/*/*__*.png'):
        key = path.stem.rsplit('__', 1)[-1]
        if key in by_id:
            raise ValueError(f'Duplicate PNG for {key} in {source}')
        by_id[key] = path
    return by_id


def validate():
    seen_ids = set()
    totals = Counter()
    editable = 0
    pngs = png_layers()
    check_png = (project / 'Photoshop无字切图').is_dir()
    check_webp = any(assets.glob('*/*.webp'))
    if check_png or check_webp:
        from PIL import Image
    pending_vectors = {path.stem: path for path in vectors.glob('*.json')}
    pending_authored = {path.stem: path for path in (assets.parent / 'psd-authored').glob('*.json')}
    pending_details = {path.stem: path for path in (assets.parent / 'psd-details').glob('*.json')}
    pending_precision = {path.stem: path for path in (assets.parent / 'psd-precision').glob('*.json')}
    pending_hairlines = {path.stem: path for path in (assets.parent / 'psd-hairlines').glob('*.json')}
    for category in ('main', 'section', 'framed'):
        folder = assets / category
        referenced = set()
        for catalog in sorted(folder.glob('*catalog.json')):
            for entry in json.loads(catalog.read_text(encoding='utf-8')):
                key = entry['id']
                if key in seen_ids or not key.startswith(category + '-'):
                    raise ValueError(f'Invalid or duplicate style ID: {key}')
                seen_ids.add(key)
                totals[category] += 1
                path = pending_vectors.pop(key, None)
                authored = pending_authored.pop(key, None)
                if path is None and authored is None:
                    raise ValueError(f'{key}: missing vector artwork')
                size = entry['width'], entry['height']
                if path:
                    validate_vector(key, path, size)
                if authored:
                    validate_vector(key, authored, size, authored=True)
                details = pending_details.pop(key, None)
                if details:
                    if authored or not PATH.fullmatch(json.loads(details.read_text())['retained']):
                        raise ValueError(f'{key}: invalid partial redraw or already fully authored')
                    validate_vector(key, details, size)
                validate_detail(key, size, pending_precision.pop(key, None), pending_hairlines.pop(key, None))
                if check_png:
                    if key not in pngs:
                        raise ValueError(f'{key}: missing PNG')
                    path = pngs.pop(key)
                    if path.parent.parent.name != category_names[category]:
                        raise ValueError(f'{key}: wrong category folder in {path}')
                    with Image.open(path) as png:
                        if png.format != 'PNG' or png.size != size:
                            raise ValueError(f'{key}: wrong PNG format or dimensions in {path}')
                        if 'A' not in png.getbands() and 'transparency' not in png.info:
                            raise ValueError(f'{key}: missing transparency channel in {path}')
                        low, high = png.convert('RGBA').getchannel('A').getextrema()
                        if high == 0 or low == 255:
                            raise ValueError(f'{key}: expected visible artwork on transparency in {path}')
                box = entry.get('textBox')
                if not box or (check_webp and not entry.get('artwork')):
                    raise ValueError(f'{key}: editable artwork and text box must be paired')
                if box:
                    editable += 1
                    x, y, w, h = (box[field] for field in ('x', 'y', 'width', 'height'))
                    if min(x, y) < 0 or min(w, h) <= 0 or x + w > size[0] or y + h > size[1]:
                        raise ValueError(f'{key}: title box is outside the image')
                for layer in ('image', 'artwork'):
                    filename = entry.get(layer)
                    if not check_webp or not filename:
                        continue
                    with Image.open(folder / filename) as image:
                        if image.format != 'WEBP' or image.size != size:
                            raise ValueError(f'{key}: image format or size mismatch in {filename}')
                        image.load()
                    referenced.add(filename)
        orphaned = {path.name for path in folder.glob('*.webp')} - referenced
        if orphaned or not totals[category]:
            raise ValueError(f'{category}: missing catalog entries ({sorted(orphaned)})')
    if pngs:
        raise ValueError(f'Unknown PNG style IDs: {sorted(pngs)}')
    if pending_vectors:
        raise ValueError(f'Unknown vector style IDs: {sorted(pending_vectors)}')
    if pending_authored:
        raise ValueError(f'Unknown authored vector style IDs: {sorted(pending_authored)}')
    if pending_details:
        raise ValueError(f'Unknown partial redraw IDs: {sorted(pending_details)}')
    if pending_precision or pending_hairlines:
        raise ValueError(f'Unknown vector detail style IDs: {sorted(pending_precision.keys() | pending_hairlines.keys())}')
    print(' | '.join(f'{name}: {count}' for name, count in totals.items()))
    print(f'{len(seen_ids)} registered styles; {editable} with replaceable titles')


if __name__ == '__main__':
    validate()
