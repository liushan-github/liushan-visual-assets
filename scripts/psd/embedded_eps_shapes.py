"""Read drawable paths from Photoshop's embedded Cairo EPS smart objects.

This limited parser reads the numeric drawing operators as data. It does not
execute PostScript or open linked files.
"""
import re
import struct

from native_vector_shapes import number, tag_data, UnsupportedShape
from split_native_group import uint


PLACED = (b'PlLd', b'plLd')
BOUNDS = re.compile(rb'^%%(?:HiRes)?BoundingBox: ([^\r\n]+)', re.M)


def linked_eps_records(stream, begin, end):
    stream.seek(begin)
    stream.seek(uint(stream, 4), 1)
    while stream.tell() + 12 <= end:
        signature, tag, length = struct.unpack('>4s4sI', stream.read(12))
        if signature not in (b'8BIM', b'8B64'):
            raise ValueError('invalid document image block')
        offset = stream.tell()
        if tag in (b'lnkD', b'lnk2', b'lnk3', b'lnkE'):
            while stream.tell() + 8 <= offset + length:
                block_length = uint(stream, 8)
                block = stream.tell()
                if not block_length or block + block_length > offset + length:
                    break
                kind, version = struct.unpack('>4sI', stream.read(8))
                uid = stream.read(uint(stream, 1)).lower()
                if kind == b'liFD':
                    stream.seek(uint(stream, 4) * 2, 1)
                    file_type, _, size, has_descriptor = struct.unpack('>4s4sQB', stream.read(17))
                    if file_type == b'EPSF' and not has_descriptor and 0 < size < 5_000_000:
                        yield uid, stream.tell(), size
                stream.seek(block + block_length + (-block_length % 4))
        stream.seek(offset + length + (-length % 4))


def parse_placement(stream, row):
    tag = next((key for key in PLACED if key in row['tags']), None)
    if not tag:
        return None
    raw = tag_data(stream, row, tag)
    if raw[:4] != b'plcL' or len(raw) < 89:
        return None
    length = raw[8]
    start = 9 + length
    return raw[9:start].lower(), struct.unpack_from('>8d', raw, start + 16)


def parse_embedded_eps(raw, transform, origin):
    if not raw.startswith(b'%!PS-Adobe') or b'%%Creator: cairo ' not in raw[:160] or b'%%EndPageSetup' not in raw:
        raise UnsupportedShape('embedded EPS needs its original generator')
    extents = BOUNDS.findall(raw)
    if not extents:
        raise UnsupportedShape('embedded EPS is missing its numeric bounds')
    l, b, r, t = map(float, extents[-1].split())
    x0, y0, x1, y1, x2, y2, x3, y3 = transform
    if max(abs(x0 + x2 - x1 - x3), abs(y0 + y2 - y1 - y3)) > .05:
        raise UnsupportedShape('embedded EPS has a perspective projection')
    sx = (x1 - x0) / (r - l)
    sy = (y1 - y0) / (r - l)
    tx = (x3 - x0) / (t - b)
    ty = (y3 - y0) / (t - b)
    page = raw.split(b'%%EndPageSetup', 1)[-1].split(b'%%Trailer', 1)[0]
    page = re.sub(rb'%[^\r\n]*', b'', page)
    operations = {
        b'm': (2, 'M'), b'l': (2, 'L'), b'c': (6, 'C'), b'h': (0, 'Z'),
        b'f': (0, ''), b'f*': (0, ''), b'n': (0, ''),
        b'q': (0, ''), b'Q': (0, ''), b'showpage': (0, ''),
        b'rectclip': (4, ''), b're': (4, ''), b'rg': (3, ''), b'g': (1, ''),
    }
    operands, outline, output, state = [], [], [], []
    paint = '#000000'

    def coordinate(x, y):
        return (number(x0 - origin[0] + sx * (x - l) + tx * (t - y)),
                number(y0 - origin[1] + sy * (x - l) + ty * (t - y)))

    for token in page.split():
        try:
            operands.append(float(token))
            continue
        except ValueError:
            pass
        if token not in operations or len(operands) != operations[token][0]:
            raise UnsupportedShape(f'embedded EPS uses a different drawing operator ({token!r})')
        count, operator = operations[token]
        if operator:
            coords = [coord for x, y in zip(operands[::2], operands[1::2]) for coord in coordinate(x, y)]
            outline.append(operator + ' '.join(coords))
        elif token == b're':
            x, y, w, h = operands
            outline.extend(p + ' '.join(coordinate(u, v)) for p, u, v in (
                ('M', x, y), ('L', x+w, y), ('L', x+w, y-h), ('L', x, y-h)))
            outline.append('Z')
        elif token in (b'f', b'f*'):
            if outline:
                output.append([''.join(outline), paint, 1, None, {'fillRule': 'evenodd' if token == b'f*' else 'nonzero'}])
            outline.clear()
        elif token in (b'rg', b'g'):
            rgb = operands if count == 3 else operands * 3
            paint = '#' + bytes(round(max(0, min(1, value)) * 255) for value in rgb).hex()
        elif token == b'q':
            state.append(paint)
        elif token == b'Q':
            paint = state.pop()
        elif token == b'n':
            outline.clear()
        elif token == b'rectclip' and operands != [l, b, r - l, t - b]:
            raise UnsupportedShape('embedded EPS contains a nontrivial clipping rectangle')
        operands.clear()
    if not output:
        raise UnsupportedShape('embedded EPS has no paintable paths')
    return output


def placed_paths(stream, row, records, origin):
    state = parse_placement(stream, row)
    if not state or state[0] not in records:
        return None
    asset, transform = state
    offset, length = records[asset]
    stream.seek(offset)
    return parse_embedded_eps(stream.read(length), transform, origin)
