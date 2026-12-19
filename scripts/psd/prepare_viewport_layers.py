"""Prepare a small working PSD from native Photoshop layer pixel caches.

Use the full-size native splitter when editable text, nested smart objects or layer
comps are needed. This fallback preserves the layer IDs, hierarchy, visibility,
clipping, blend settings, cached RGBA pixels, and applicable live layer effects.
The input rectangle is (left, top, right, bottom) in original Photoshop pixels.
The output covers (0, 0, right-left, bottom-top) and can be rendered directly.
"""

import argparse
import os
from pathlib import Path
import struct
import tempfile

if __package__:
    from .split_native_group import (
        blank_preview,
        catalog,
        copy_slice,
        length_block,
        selection,
        uint,
    )
else:
    from split_native_group import (
        blank_preview,
        catalog,
        copy_slice,
        length_block,
        selection,
        uint,
    )


KEEP = set(
    b"luni lyid lspf lclr lsct lsdk clbl knko infx iOpa tsly lmgm vmgm sn2P lrFX lfx2 lmfx lfxs".split()
)
ADJUST = set(
    b"blnc hue2 brit brst levl curv expA vibA blwh phfl mixr clrL nvrt post thrs grdm selc".split()
)
SHAPE = set(b"vscg vogk SoCo GdFl PtFl vstk".split())
REGEN = set(b"TySh PlLd plLd SoLd SoLE".split())
OTHER = set(b"shmd fxrp lnsr lyvr artb artd vmsk vsms vowv".split())


def translate_rectangle(buf, ofs, dx, dy):
    t, l, b, r = struct.unpack_from(">4i", buf, ofs)
    if t != b or l != r:
        struct.pack_into(">4i", buf, ofs, t - dy, l - dx, b - dy, r - dx)


def rebase_vector_path(data, original_size, rect):
    """Photoshop path knots have signed 8.24 coordinates normalized to the canvas."""
    if len(data) < 8 or struct.unpack_from(">I", data)[0] != 3:
        raise ValueError("unsupported vector mask version")
    old_w, old_h = original_size
    left, top, right, bottom = rect
    axes = ((old_h, top, bottom - top), (old_w, left, right - left))
    end = 8 + (len(data) - 8) // 26 * 26
    if any(data[end:]):
        raise ValueError("unexpected data beyond vector path records")
    for pos in range(8, end, 26):
        selector = struct.unpack_from(">H", data, pos)[0]
        if selector in (1, 2, 4, 5):
            count = 6
        elif selector == 7:
            count = 4  # clipboard bounds; resolution is unchanged
        elif selector in (0, 3, 6, 8):
            continue
        else:
            raise ValueError(f"unsupported vector path record {selector}")
        for j in range(count):
            at = pos + 2 + j * 4
            value = struct.unpack_from(">i", data, at)[0]
            old_extent, origin, new_extent = axes[j % 2]
            result = round((value * old_extent - origin * (1 << 24)) / new_extent)
            if not -(1 << 31) <= result < (1 << 31):
                raise ValueError("rebased vector knot exceeds PSD fixed-point range")
            struct.pack_into(">i", data, at, result)


def write_layer_record(f, out, row, rect, original_size):
    dx, dy, _, _ = rect
    tags = set(row["tags"])
    if tuple(rect) == (0, 0, *original_size) and not tags & {
        b"PlLd",
        b"plLd",
        b"SoLd",
        b"SoLE",
    }:
        # No coordinates move. Leave artboards, native text, shapes, masks and
        # every other original non-placed layer wholly intact.
        copy_slice(f, out, *row["record"])
        return
    missing = tags - KEEP - ADJUST - SHAPE - REGEN - OTHER
    if missing:
        raise ValueError(f"unsupported layer metadata on {row['id']}: {missing}")
    chan = dict(row["channels"])
    # The -3 channel holds the real user bitmap in a layer with both a user
    # and a vector mask. Keep both masks and the native vector fill together.
    dual_mask = -3 in chan
    solid_shape = {b"SoCo", b"vmsk"} <= tags and not tags & {
        b"vstk",
        b"vscg",
        b"GdFl",
        b"PtFl",
    }
    # A stroke/shadow can trace the native path differently from the antialiased
    # raster alpha. Keep that path and fill together for styled solid shapes.
    keep_vector = solid_shape and (
        dual_mask or bool(tags & {b"lfx2", b"lrFX", b"lmfx", b"lfxs"})
    )
    if dual_mask and not solid_shape:
        raise ValueError(
            f"unsupported dual mask type on layer {row['id']}; use native export"
        )
    if (b"vmsk" in tags or b"vsms" in tags) and not tags & SHAPE:
        raise ValueError(f"standalone vector mask on {row['id']} needs native export")
    t, l, b, r = row["box"]
    if (
        tags & (REGEN | SHAPE)
        and b > t
        and r > l
        and not all(chan.get(ch, 0) > 2 for ch in (-1, 0, 1, 2))
    ):
        raise ValueError(f"missing color or coverage cache on {row['id']}")
    start, size = row["record"]
    f.seek(start)
    data = bytearray(f.read(size))
    translate_rectangle(data, 0, dx, dy)
    head = 18 + len(chan) * 6
    if not keep_vector:
        data[head + 10] &= ~0x10  # Pixel cache is now the layer's authoritative image.
    prefix = head + 12
    extra = prefix + 4
    mask_size = struct.unpack_from(">I", data, extra)[0]
    if mask_size:
        if mask_size < 18:
            raise ValueError(f"invalid bitmap mask header on layer {row['id']}")
        translate_rectangle(data, extra + 4, dx, dy)
        if dual_mask:
            if mask_size < 36:
                raise ValueError(f"missing real user mask bounds on layer {row['id']}")
            translate_rectangle(data, extra + 4 + 20, dx, dy)
    ranges = extra + 4 + mask_size
    pascal = ranges + 4 + struct.unpack_from(">I", data, ranges)[0]
    after_name = pascal + ((1 + data[pascal] + 3) // 4) * 4
    out.write(data[:prefix])
    with length_block(out):
        out.write(data[extra:after_name])
        pos = after_name
        while pos + 12 <= size:
            sig, key, ln = struct.unpack_from(">4s4sI", data, pos)
            end = pos + 12 + ln + ln % 2
            if end > size or sig != b"8BIM":
                raise ValueError("unsupported layer tag")
            if (
                key in (b"lfx2", b"lmfx", b"lfxs")
                and b"Algnbool\0" in data[pos + 12 : pos + 12 + ln]
            ):
                raise ValueError(
                    f"document-aligned effect on layer {row['id']}; use native export"
                )
            if keep_vector and key == b"vmsk":
                payload = data[pos + 12 : pos + 12 + ln]
                rebase_vector_path(payload, original_size, rect)
                data[pos + 12 : pos + 12 + ln] = payload
            if key in KEEP | ADJUST or keep_vector and key in (b"vmsk", b"SoCo"):
                out.write(data[pos:end])
            pos = end


def prepare_viewport_layers(source, output, ids, rect):
    """Write a new PSD from selected layer IDs inside a source-pixel viewport.

    A full-canvas rectangle keeps non-placed layers native, including artboard
    background settings. Placed layers still use their Photoshop raster caches.
    No merged source preview or flattened sheet is included. An existing output
    is never overwritten. Unsupported mask/effect combinations raise ValueError.
    """
    outfile = Path(output)
    if outfile.exists():
        raise FileExistsError(outfile)
    if len(rect) != 4 or not all(isinstance(value, int) for value in rect):
        raise ValueError(
            "the viewport requires four integer Photoshop pixel coordinates"
        )
    x0, y0, x1, y1 = rect
    with open(source, "rb") as f:
        c, h, w, resource_pos, count, layers, tail, end = catalog(f)
        if not (0 <= x0 < x1 <= w and 0 <= y0 < y1 <= h):
            raise ValueError("invalid source viewport")
        by = {}
        for row in layers:
            if row["section"] != 3:
                by.setdefault(row["id"], []).append(row["i"])
        indices = []
        for uid in ids:
            matched = by.get(uid, [])
            if len(matched) != 1:
                raise ValueError(f"layer ID {uid} did not resolve uniquely")
            indices.append(matched[0])
        if not indices:
            raise ValueError("select at least one layer ID")
        selected = selection(layers, indices)
        with tempfile.NamedTemporaryFile(dir=Path(outfile).parent, delete=False) as o:
            try:
                f.seek(0)
                header = bytearray(f.read(26))
                struct.pack_into(">II", header, 14, y1 - y0, x1 - x0)
                o.write(header)
                copy_slice(f, o, 26, resource_pos - 26)
                f.seek(resource_pos)
                source_end = uint(f, 4) + f.tell()
                with length_block(o):
                    while f.tell() < source_end:
                        start = f.tell()
                        sig, id = struct.unpack(">4sH", f.read(6))
                        n = uint(f, 1)
                        f.seek(n + (-(n + 1)) % 2, 1)
                        n = uint(f, 4)
                        pos = f.tell()
                        end_resource = pos + n + n % 2
                        if sig not in (b"8BIM", b"MeSa") or end_resource > source_end:
                            raise ValueError("invalid image resource")
                        if id in (1005, 1037, 1039, 1044, 1049, 1064):
                            copy_slice(f, o, start, end_resource - start)
                        elif id == 1057:
                            if n < 5:
                                raise ValueError("truncated document version info")
                            copy_slice(f, o, start, pos + 4 - start)
                            o.write(b"\0")
                            copy_slice(f, o, pos + 5, end_resource - pos - 5)
                        f.seek(end_resource)
                with length_block(o):
                    with length_block(o):
                        start = o.tell()
                        o.write(
                            struct.pack(">h", len(selected) * (-1 if count < 0 else 1))
                        )
                        for row in selected:
                            write_layer_record(f, o, row, rect, (w, h))
                        for row in selected:
                            copy_slice(f, o, *row["pixels"])
                        if (o.tell() - start) % 2:
                            o.write(b"\0")
                    f.seek(tail)
                    n = uint(f, 4)
                    copy_slice(f, o, tail, n + 4)
                    pos = f.tell()
                    while pos + 12 <= end:
                        f.seek(pos)
                        sig, key, size = struct.unpack(">4s4sI", f.read(12))
                        size = 12 + size + (-size) % 4
                        if sig not in (b"8BIM", b"8B64") or pos + size > end:
                            raise ValueError("invalid global layer block")
                        if key in (b"Layr", b"Lr16", b"Lr32"):
                            raise ValueError("unsupported alternate native layer table")
                        full_canvas_metadata = (x0, y0, x1, y1) == (
                            0,
                            0,
                            w,
                            h,
                        ) and key in (b"Txt2", b"artd")
                        if full_canvas_metadata or key in (
                            b"Patt",
                            b"Pat2",
                            b"Pat3",
                            b"FMsk",
                            b"cinf",
                        ):
                            copy_slice(f, o, pos, size)
                        elif key not in (
                            b"Txt2",
                            b"lnkD",
                            b"lnk2",
                            b"lnk3",
                            b"lnkE",
                            b"FEid",
                            b"FXid",
                            b"FELS",
                            b"artd",
                            b"extn",
                        ):
                            raise ValueError(f"unsupported document metadata {key!r}")
                        # The embedded assets and smart filters are already in their
                        # layers' Photoshop pixel caches. Smaller viewports also
                        # replace the source artboards and type with local pixels.
                        pos += size
                blank_preview(o, c, y1 - y0, x1 - x0, "rle")
                o.flush()
                os.link(o.name, outfile)
            finally:
                os.unlink(o.name)

    return outfile


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("-o", "--output", type=Path, required=True)
    parser.add_argument("--id", dest="ids", action="append", type=int, required=True)
    parser.add_argument(
        "--rect",
        nargs=4,
        type=int,
        metavar=("LEFT", "TOP", "RIGHT", "BOTTOM"),
        required=True,
    )
    args = parser.parse_args()
    print(prepare_viewport_layers(args.source, args.output, args.ids, args.rect))
