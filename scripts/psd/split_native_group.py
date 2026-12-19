#!/usr/bin/env python3
"""Prepare a native working PSD from selected layers of an 8-bit RGB Photoshop PSD.

Layer records, channel data, global rendering metadata and referenced linked-object
payloads come from the original file. The blank composite is for compatibility;
render the retained layers in Photoshop. No third-party modules are required.
"""
import argparse
import contextlib
import os
from pathlib import Path
import re
import struct
import tempfile


def uint(f, size):
    raw = f.read(size)
    if len(raw) != size:
        raise EOFError("truncated PSD")
    return int.from_bytes(raw, "big")


def skip_block(f):
    size = uint(f, 4)
    f.seek(size, 1)


def copy_slice(source, destination, offset, length):
    source.seek(offset)
    while length:
        data = source.read(min(length, 1 << 20))
        if not data:
            raise EOFError("truncated data at %d" % source.tell())
        destination.write(data)
        length -= len(data)


@contextlib.contextmanager
def length_block(out, alignment=1):
    at = out.tell()
    out.write(b"\x00" * 4)
    yield
    size = out.tell() - at - 4
    out.seek(at)
    out.write(struct.pack(">I", size))
    out.seek(at + 4 + size)
    out.write(b"\x00" * (-size % alignment))


def catalog(f):
    header = f.read(26)
    channels, height, width, depth, mode = struct.unpack(">HIIHH", header[12:])
    if header[:6] != b"8BPS\0\1" or (depth, mode) != (8, 3):
        raise ValueError("requires an 8-bit standard RGB PSD")
    skip_block(f)
    resources = f.tell()
    skip_block(f)
    outer = uint(f, 4)
    end = f.tell() + outer
    size = uint(f, 4)
    layers_end = f.tell() + size
    count = struct.unpack(">h", f.read(2))[0]
    layers = []
    for i in range(abs(count)):
        start = f.tell()
        box = struct.unpack(">4i", f.read(16))
        channel_sizes = []
        for _ in range(uint(f, 2)):
            channel_sizes.append(struct.unpack(">hI", f.read(6)))
        sig, blend, opacity, clip, flags, filler = struct.unpack(">4s4s4B", f.read(12))
        if sig != b"8BIM":
            raise ValueError("invalid layer signature")
        extra_size = uint(f, 4)
        stop = f.tell() + extra_size
        skip_block(f)
        skip_block(f)
        n = uint(f, 1)
        name = f.read(n).decode("macroman")
        f.seek((-(n + 1)) % 4, 1)
        tags = {}
        section = 0
        layer_id = None
        while f.tell() + 12 <= stop:
            sig, key, size = struct.unpack(">4s4sI", f.read(12))
            pos = f.tell()
            if sig not in (b"8BIM", b"8B64") or pos + size > stop:
                raise ValueError("invalid layer tag at %d" % (pos - 12))
            tags[key] = (pos, size)
            if key == b"luni":
                name = f.read(uint(f, 4) * 2).decode("utf-16-be").strip("\x00")
            if key == b"lyid":
                layer_id = uint(f, 4)
            if key in (b"lsct", b"lsdk"):
                section = uint(f, 4)
            f.seek(pos + size + (size % 2))
        f.seek(stop)
        layers.append(
            dict(
                i=i,
                id=layer_id,
                name=name,
                box=box,
                section=section,
                clip=clip,
                tags=tags,
                record=(start, stop - start),
                channels=channel_sizes,
            )
        )
    for row in layers:
        n = sum(length for _, length in row["channels"])
        row["pixels"] = (f.tell(), n)
        f.seek(n, 1)
    if layers_end - f.tell() not in (0, 1, 2, 3):
        raise ValueError("invalid layer channel area")
    stack = []
    for row in reversed(layers):
        row["parents"] = tuple(stack)
        if row["section"] in (1, 2):
            stack.append(row["i"])
        if row["section"] == 3:
            i = stack.pop()
            layers[i]["end"] = row["i"]
    if stack:
        raise ValueError("unbalanced layer groups")
    return channels, height, width, resources, count, layers, layers_end, end


def selection(layers, indices):
    # Keep sibling clipping stacks intact (both base and overlays), and both
    # structural records for every retained ancestor, without its other siblings.
    siblings = {}
    for row in layers:
        if row["section"] != 3:
            siblings.setdefault(row["parents"], []).append(row["i"])
    keep = set()
    examined = set()
    expanded = set()
    positions = {i: p for group in siblings.values() for p, i in enumerate(group)}
    pending = [(i, True) for i in indices]
    while pending:
        i, subtree = pending.pop()
        if not 0 <= i < len(layers) or layers[i]["section"] == 3:
            raise ValueError("invalid selected layer index: %d" % i)
        row = layers[i]
        is_group = row["section"] in (1, 2)
        if subtree and i not in expanded:
            expanded.add(i)
            if is_group:
                keep.update(range(row["end"], i + 1))
        if i in examined:
            continue
        examined.add(i)
        keep.add(i)
        if is_group:
            keep.add(row["end"])
        if row["parents"]:
            pending.append((row["parents"][-1], False))
        peers = siblings[row["parents"]]
        lo = hi = positions[i]
        while lo > 0 and layers[peers[lo]]["clip"]:
            lo -= 1
        while hi + 1 < len(peers) and layers[peers[hi + 1]]["clip"]:
            hi += 1
        pending.extend((j, True) for j in peers[lo : hi + 1] if j != i)
    return [layers[i] for i in sorted(keep)]


def write_resources(f, out, position, selected, layer_count):
    copy_slice(f, out, 0, position)
    f.seek(position)
    total = uint(f, 4)
    end = f.tell() + total
    with length_block(out):
        while f.tell() < end:
            start = f.tell()
            sig, ident = struct.unpack(">4sH", f.read(6))
            n = uint(f, 1)
            f.seek(n + (-(n + 1)) % 2, 1)
            size = uint(f, 4)
            pos = f.tell()
            stop = pos + size + size % 2
            if stop > end or sig not in (b"8BIM", b"MeSa"):
                raise ValueError("invalid image resource")
            if ident == 1057 and size >= 5:
                # Document Version Info declares that this working file has no rendered preview.
                copy_slice(f, out, start, pos + 4 - start)
                out.write(b"\x00")
                copy_slice(f, out, pos + 5, stop - pos - 5)
            elif ident in (1026, 1072):
                # These resource arrays are indexed in native layer-record order.
                step = 2 if ident == 1026 else 1
                if size != layer_count * step:
                    raise ValueError("unexpected layer group resource size")
                copy_slice(f, out, start, pos - 4 - start)
                with length_block(out, 2):
                    for row in selected:
                        copy_slice(f, out, pos + row["i"] * step, step)
            elif ident not in (1033, 1036, 1069, 1024):
                # Drop stale thumbnail, selected layer IDs and active layer index.
                # Layer comp resource 1065 and layer-level shmd remain verbatim.
                copy_slice(f, out, start, stop - start)
            f.seek(stop)


UUID = re.compile(rb"[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}")


def object_ids(f, selected):
    refs = set()
    expected = set()
    for row in selected:
        for key in (b"SoLd", b"SoLE", b"PlLd", b"plLd"):
            if key not in row["tags"]:
                continue
            start, size = row["tags"][key]
            if size > 16 << 20:
                raise ValueError(
                    "unexpectedly large smart object descriptor; use --all-links"
                )
            f.seek(start)
            raw = f.read(size)
            refs.update(x.lower() for x in UUID.findall(raw))
            refs.update(x.lower() for x in UUID.findall(raw.replace(b"\0", b"")))
            if key in (b"SoLd", b"SoLE"):
                marker = raw.find(b"IdntTEXT")
                if marker < 0:
                    raise ValueError("unknown smart object identifier; use --all-links")
                n = int.from_bytes(raw[marker + 8 : marker + 12], "big")
                uid = (
                    raw[marker + 12 : marker + 12 + n * 2]
                    .decode("utf-16-be")
                    .rstrip("\0")
                    .encode("ascii")
                    .lower()
                )
            else:
                if raw[:4] != b"plcL":
                    raise ValueError("unsupported placed layer; use --all-links")
                n = raw[8]
                uid = raw[9 : 9 + n].lower()
            expected.add(uid)
            refs.add(uid)
    return refs, expected


def placement_references(source, selected):
    """Return UUIDs in retained smart object descriptors without decoding their assets."""
    result = set()
    for layer in selected:
        for tag in (b"SoLd", b"SoLE", b"PlLd", b"plLd"):
            if tag not in layer["tags"]:
                continue
            offset, remaining = layer["tags"][tag]
            source.seek(offset)
            overlap = b""
            while remaining:
                chunk = source.read(min(remaining, 1 << 16))
                if not chunk:
                    raise EOFError("truncated smart object descriptor")
                data = overlap + chunk
                result.update(uid.lower() for uid in UUID.findall(data))
                result.update(
                    uid.lower() for uid in UUID.findall(data.replace(b"\0", b""))
                )
                overlap = data[-80:]  # 36 UTF-16 code units can cross a chunk boundary.
                remaining -= len(chunk)
    return result


def write_filter_cache(source, output, signature, key, stop, keep):
    """Retain only filter-mask entries owned by a retained placed-layer instance.

    A FEid entry's Pascal UUID matches the Photoshop placement's 'placed' UUID,
    which is distinct from Idnt, the ID of the embedded source asset.
    """
    version = uint(source, 4)
    if version not in (1, 2, 3):
        raise ValueError(f"invalid filter mask table version {version}")
    entries = []
    while source.tell() + 8 <= stop:
        entry = source.tell()
        size = uint(source, 8)
        end = entry + 8 + size + (-size) % 4
        if size < 1 or end > stop:
            raise ValueError("invalid filter mask entry length")
        length = uint(source, 1)
        if length > size - 1:
            raise ValueError("invalid filter mask entry identifier")
        owner = source.read(length).lower()
        if owner in keep:
            entries.append((entry, end - entry))
        source.seek(end)
    if source.tell() != stop:
        raise ValueError("unexpected padding in filter mask table")
    if entries:
        output.write(signature + key)
        with length_block(output, 4):
            output.write(struct.pack(">I", version))
            for offset, length in entries:
                copy_slice(source, output, offset, length)


def write_globals(f, out, start, end, selected, all_links):
    refs, expected = (
        (placement_references(f, selected), set())
        if all_links
        else object_ids(f, selected)
    )
    found = set()
    f.seek(start)
    skip_block(f)
    current = f.tell()
    copy_slice(f, out, start, current - start)
    while current + 12 <= end:
        f.seek(current)
        sig, key, size = struct.unpack(">4s4sI", f.read(12))
        pos = f.tell()
        stop = pos + size
        next_pos = stop + (-size) % 4
        if sig not in (b"8BIM", b"8B64") or next_pos > end:
            raise ValueError("invalid document tag at %d" % current)
        if key in (b"Lr16", b"Lr32", b"Layr"):
            raise ValueError("alternative layer table present")
        if key in (b"FXid", b"FEid", b"FELS"):
            write_filter_cache(f, out, sig, key, stop, refs)
        elif all_links or key not in (b"lnkD", b"lnk2", b"lnk3", b"lnkE"):
            copy_slice(f, out, current, next_pos - current)
        else:
            entries = []
            while f.tell() + 8 <= stop:
                entry = f.tell()
                n = uint(f, 8)
                if n < 9 or f.tell() + n > stop:
                    raise ValueError("bad smart object entry")
                tag = f.read(4)
                if tag not in (b"liFD", b"liFE", b"liFA"):
                    raise ValueError("unrecognized linked object type")
                f.read(4)
                uid = f.read(uint(f, 1)).lower()
                length = 8 + n + (-n) % 4
                if uid in refs:
                    entries.append((entry, length))
                    found.add(uid)
                f.seek(entry + length)
            if entries:
                out.write(sig + key)
                with length_block(out, 4):
                    for entry, length in entries:
                        copy_slice(f, out, entry, length)
        current = next_pos
    if end > current:
        copy_slice(f, out, current, end - current)
    if expected - found:
        raise ValueError(
            "smart object source missing: %s; inspect original or use --all-links"
            % (expected - found)
        )


def blank_preview(out, c, h, w, preview):
    # A raw zero-filled extent reads as a complete image without allocating canvas
    # blocks on APFS (or another sparse filesystem). Keep RLE for ordinary copies.
    raw_size = c * h * w
    psd_limit = (1 << 31) - 1
    if preview == "sparse" and out.tell() + 2 + raw_size <= psd_limit:
        out.write(b"\0\0")
        out.seek(raw_size, os.SEEK_CUR)
        out.truncate()
        return

    # PackBits a zero-filled row. Blank canvas is deliberately not a pre-render of any group.
    runs = [min(128, w - i) for i in range(0, w, 128)]
    row = b"".join(bytes(((1 - n) % 256, 0)) for n in runs)
    if out.tell() + 2 + (len(row) + 2) * c * h > psd_limit:
        raise ValueError("selected data exceeds Photoshop's standard PSD file limit")
    out.write(b"\0\1")
    out.write(struct.pack(">H", len(row)) * (c * h))
    for i in range(0, c * h, 64):
        out.write(row * min(64, c * h - i))


def prepare_native_group(
    source, output, layer_ids, *, layer_indices=(), all_links=False, preview="sparse"
):
    """Write a new native PSD and return its Path; never overwrite an existing output.

    Pass original Photoshop layer IDs (the title plan's groups). Multiple IDs, repeated
    IDs and overlapping subtrees are supported. layer_indices is for the physical
    bottom-up record indices printed by --list. A sparse RAW preview is small on APFS;
    choose 'rle' for a portable compact file. The source canvas and coordinates remain
    intact. Files exceeding the standard PSD limit with a RAW preview use RLE.
    """
    if preview not in ("sparse", "rle"):
        raise ValueError("preview must be 'sparse' or 'rle'")
    dst = Path(output)
    if dst.exists():
        raise FileExistsError(dst)
    with Path(source).open("rb") as f:
        c, h, w, resource_pos, count, layers, tail, end = catalog(f)
        indices = set(layer_indices)
        by_id = {}
        for r in layers:
            if r["section"] != 3:
                by_id.setdefault(r["id"], []).append(r["i"])
        for uid in layer_ids:
            matched = by_id.get(uid, [])
            if len(matched) != 1:
                raise ValueError("layer ID %s did not resolve uniquely" % uid)
            indices.add(matched[0])
        if not indices:
            raise ValueError("provide at least one layer ID or native index")
        selected = selection(layers, indices)
        with tempfile.NamedTemporaryFile(
            dir=dst.parent, suffix=".part", delete=False
        ) as out:
            try:
                write_resources(f, out, resource_pos, selected, abs(count))
                with length_block(out):
                    with length_block(out):
                        out.write(
                            struct.pack(">h", len(selected) * (-1 if count < 0 else 1))
                        )
                        layer_data_start = out.tell()
                        for attr in ("record", "pixels"):
                            for r in selected:
                                copy_slice(f, out, *r[attr])
                        if (out.tell() - layer_data_start) % 2:
                            out.write(b"\0")
                    write_globals(f, out, tail, end, selected, all_links)
                blank_preview(out, c, h, w, preview)
                out.flush()
                # Publish only complete files. A second writer cannot overwrite the winner.
                os.link(out.name, dst)
            finally:
                os.unlink(out.name)
        return dst


def list_layers(source, all_layers):
    with Path(source).open("rb") as f:
        rows = catalog(f)[5]
        for row in reversed(rows):
            if row["section"] in (1, 2) or all_layers and row["section"] != 3:
                path = [rows[i]["name"] for i in row["parents"]] + [row["name"]]
                print(row["i"], row["id"], "/".join(path), sep="\t")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("source", type=Path)
    p.add_argument("-o", "--output")
    p.add_argument("--list", action="store_true")
    p.add_argument("--all-layers", action="store_true")
    p.add_argument(
        "--all-links",
        action="store_true",
        help="copy every complete original linked-object block",
    )
    p.add_argument(
        "--index",
        type=int,
        default=[],
        action="append",
        help="bottom-up native layer index",
    )
    p.add_argument(
        "--id",
        dest="layer_id",
        type=int,
        default=[],
        action="append",
        help="original Photoshop lyid",
    )
    p.add_argument(
        "--preview",
        choices=("sparse", "rle"),
        default="sparse",
        help="sparse RAW extent for local work, or compact portable RLE",
    )
    args = p.parse_args()
    if args.list:
        list_layers(args.source, args.all_layers)
    else:
        if not args.output:
            p.error("supply an output file with -o")
        result = prepare_native_group(
            args.source,
            args.output,
            args.layer_id,
            layer_indices=args.index,
            all_links=args.all_links,
            preview=args.preview,
        )
        print(result)
