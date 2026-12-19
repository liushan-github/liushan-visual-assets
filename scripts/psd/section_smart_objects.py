"""Vector sources nested in 小标题合集-55个.psd.

Read the embedded data directly. File names in the PSD are never resolved.
The objects in this particular collection have axis-aligned placements. Keep
negative scale, which is essential for the paired left/right decorations.
"""
from io import BytesIO
from pathlib import Path
import re
import struct
from tempfile import TemporaryDirectory
import xml.etree.ElementTree as ET
import zlib

from embedded_eps_shapes import parse_placement
from native_layer_effects import vector_effects
from native_vector_shapes import extract_psd, authored_asset, number
from rebuild_subtitle_vectors import add_effects
from split_native_group import catalog, uint


def embedded_files(stream, begin, end):
    stream.seek(begin)
    stream.seek(uint(stream, 4), 1)
    objects = {}
    while stream.tell() + 12 <= end:
        signature, tag, length = struct.unpack('>4s4sI', stream.read(12))
        if signature not in (b'8BIM', b'8B64'):
            raise ValueError('Bad document block')
        offset = stream.tell()
        if tag in (b'lnkD', b'lnk2', b'lnk3'):
            while stream.tell() + 8 <= offset + length:
                size = uint(stream, 8)
                start = stream.tell()
                if not size or start + size > offset + length:
                    break
                kind = stream.read(4)
                stream.seek(4, 1)
                uid = stream.read(uint(stream, 1)).lower()
                if kind == b'liFD':
                    stream.seek(uint(stream, 4) * 2, 1)
                    typ, _, _, _ = struct.unpack('>4s4sQB', stream.read(17))
                    raw = stream.read(start + size - stream.tell())
                    if typ == b'8BPB':
                        raw = raw[raw.index(b'8BPS\x00\x02'):]
                    objects[uid] = raw
                stream.seek(start + size + (-size % 4))
        stream.seek(offset + length + (-length % 4))
    return objects


def shape_records(data):
    """Adapt PSB length fields to the existing PSD reader.

    Only metadata and shape records are needed here. Channel sizes are set
    to zero because this temporary document intentionally has no pixel cache.
    """
    stream = BytesIO(data)
    header = stream.read(26)
    if header[:6] != b'8BPS\0\2':
        raise ValueError('Not a PSB object')

    def block():
        length = stream.read(4)
        return length + stream.read(int.from_bytes(length, 'big'))

    def packed(value):
        return struct.pack('>I', value)

    out = header[:4] + b'\0\1' + header[6:] + block() + block()
    stream.seek(16, 1)
    records = bytearray(stream.read(2))
    count = abs(struct.unpack('>h', records)[0])
    for _ in range(count):
        records.extend(stream.read(18))
        for _ in range(int.from_bytes(records[-2:], 'big')):
            records.extend(stream.read(2) + packed(0))
            stream.seek(8, 1)
        records.extend(stream.read(12) + block())
    return out + packed(len(records) + 8) + packed(len(records)) + records + packed(0)


def transform_d(d, sx, sy, tx, ty):
    if re.search('[A-BD-KN-Ya-z]', d):
        raise ValueError('Expected only absolute M, L, C, Z path commands')
    return re.sub(r'(-?[\d.]+) (-?[\d.]+)',
                  lambda m: number(float(m[1]) * sx + tx) + ' ' + number(float(m[2]) * sy + ty), d)


def psb_art(raw):
    records = shape_records(raw)
    stream = BytesIO(records)
    _, h, w, _, _, rows, *_ = catalog(stream)
    by_id = {r['id']: r for r in rows if not r['section']}
    with TemporaryDirectory(prefix='psd-inner-') as tmp:
        path = Path(tmp) / 'geometry.psd'
        path.write_bytes(records)
        # Some smart objects have 0x0 channel bounds despite intact curves.
        doc = extract_psd(path, (-1, -1, w + 1, h + 1))
    paths = []
    for layer in doc['layers']:
        layer['warnings'] = []
        # Remove the 1px margin used above and use the real shape extent for
        # gradients, even in objects without any cached channel dimensions.
        coords = []
        for item in layer['subpaths']:
            item['d'] = transform_d(item['d'], 1, 1, -1, -1)
            coords.extend(map(float, re.findall(r'-?[\d.]+', item['d'])))
        xx, yy = coords[::2], coords[1::2]
        layer['bounds'] = min(xx), min(yy), max(xx), max(yy)
        artwork = authored_asset(dict(doc, layers=[layer]), [])['paths']
        for shape in artwork:
            if (stroke := shape[4].get('stroke')) and 'Z' not in shape[0] and layer['stroke']['align'] == 'inner':
                if layer['id'] == 397:
                    shape[0] = transform_d(shape[0], 1, 1, 0, -.5)
                else:
                    # Close outside the endpoints to keep the original
                    # butt caps intact, especially on both copper corners.
                    tail = {162: 'L172 30L31 30Z', 163: 'L20 22L20 35Z', 164: 'L34 11Z'}[layer['id']]
                    shape[4]['paintClip'] = {'d': shape[0] + tail}
                    stroke['width'] *= 2
        effects = list(vector_effects(stream, by_id[layer['id']]))
        paths.extend(add_effects(artwork, layer, effects))
    return paths, w, h


def illustrator_lines(raw):
    """The two Illustrator marks contain only translated straight strokes."""
    width, height = map(float, re.search(rb'/ArtBox\[0.0 0.0 ([\d.]+) ([\d.]+)\]', raw).groups())
    for match in re.finditer(rb'\bstream\r?\n?', raw):
        try:
            commands = zlib.decompress(raw[match.end():])
        except zlib.error:
            continue
        if commands.startswith(b'/OC ') and b' cm\n' in commands:
            break
    else:
        raise ValueError('Missing mark geometry')
    size = re.search(rb'([\d.]+) w ', commands)
    weight = float(size[1]) if size else 1
    d = ''
    for a, b, body in re.findall(rb'q 1 0 0 1 ([\d.]+) ([\d.]+) cm\n(.*?)\nS\n', commands, re.S):
        for line in body.splitlines():
            x, y, op = line.decode('ascii').split()
            if op not in ('m', 'l'):
                raise ValueError('Unexpected Illustrator opcode')
            d += op.upper() + number(float(a) + float(x)) + ' ' + number(height - float(b) - float(y))
    stroke = {'width': weight, 'cap': 'butt', 'align': 'center', 'join': 'miter'}
    if not d:
        raise ValueError('Empty Illustrator mark')
    return [[d, '#000000', 1, None, {'stroke': stroke}]], width, height


def placed_art(stream, row, objects, crop):
    uid, matrix = parse_placement(stream, row)
    raw = objects[uid]
    if raw.startswith(b'8BPS'):
        paths, w, h = psb_art(raw)
    elif raw.startswith(b'%PDF'):
        paths, w, h = illustrator_lines(raw)
    elif raw.startswith(b'<?xml'):
        svg = ET.fromstring(raw[:raw.index(b'</svg>') + 6])
        _, _, w, h = map(float, svg.get('viewBox').split())
        paths = [[e.get('d'), e.get('fill'), 1, None, {}] for e in svg.findall('.//{*}path')]
    else:
        raise ValueError('Not a vector smart object')
    x0, y0, x1, y1, x2, y2, x3, y3 = matrix
    if max(abs(x3-x0), abs(y1-y0), abs(x2-x1), abs(y3-y2)) > .001:
        raise ValueError('Unexpected smart object rotation or perspective')
    sx, sy = (x1 - x0) / w, (y3 - y0) / h
    tx, ty = x0 - crop[0], y0 - crop[1]
    scale = (abs(sx) + abs(sy)) / 2
    for shape in paths:
        shape[0] = transform_d(shape[0], sx, sy, tx, ty)
        if gradient := shape[3]:
            gradient[:4] = [round(v * s + t, 4) for v, s, t in zip(gradient, [sx, sy]*2, [tx, ty]*2)]
        style = shape[4]
        if clip := style.get('paintClip'):
            clip['d'] = transform_d(clip['d'], sx, sy, tx, ty)
        if stroke := style.get('stroke'):
            stroke['width'] = round(stroke['width'] * scale, 5)
        if glow := style.get('outerGlow'):
            glow['radius'] = round(glow['radius'] * scale, 4)
        if row['id'] in (940, 1065, 1988):
            shape[1] = next(value['color'] for kind, value in vector_effects(stream, row) if kind == 'colorOverlay')
    return paths
