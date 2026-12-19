"""Remove only Photoshop's XMP DocumentAncestors list from a PNG.

The XML outside the property and the complete original IDAT chunks stay intact.
Use --output to create a new file, or --in-place for a file or directory.
"""

import argparse
from contextlib import contextmanager
import fcntl
import os
from pathlib import Path
import shutil
import stat
import struct
import sys
from tempfile import NamedTemporaryFile
from xml.parsers import expat
import zlib

SIGNATURE = b"\x89PNG\r\n\x1a\n"
XMP_KEY = b"XML:com.adobe.xmp\0"
ANCESTORS = "http://ns.adobe.com/photoshop/1.0/ DocumentAncestors"
RDF = "http://www.w3.org/1999/02/22-rdf-syntax-ns# "
CHUNK = 1 << 16


def _ancestors_spans(xml):
    """Locate top-level RDF properties, retaining the original serialization."""
    parser = expat.ParserCreate(namespace_separator=" ")
    stack = []
    spans = []
    start = None
    property_depth = None
    simple_ids = False

    def open_tag(name, attributes):
        nonlocal start, property_depth, simple_ids
        if name == ANCESTORS and stack[-2:] == [RDF + "RDF", RDF + "Description"]:
            start = parser.CurrentByteIndex
            property_depth = len(stack) + 1
            simple_ids = not attributes
        elif start is not None:
            depth = len(stack) - property_depth
            plain_bag = depth == 0 and name == RDF + "Bag" and not attributes
            plain_id = (
                depth == 1
                and name == RDF + "li"
                and not (attributes.keys() - {RDF + "resource"})
            )
            # Nonstandard nested rights/attribution or qualified properties are
            # left alone. Photoshop writes a plain Bag of source document IDs.
            simple_ids = simple_ids and (plain_bag or plain_id)
        stack.append(name)

    def close_tag(name):
        nonlocal start
        if (
            start is not None
            and name == ANCESTORS
            and stack[-3:-1] == [RDF + "RDF", RDF + "Description"]
        ):
            end = parser.CurrentByteIndex
            # For an empty element Expat already points beyond its closing slash.
            if bytes(xml[end : end + 2]) == b"</":
                close = end + 2
                while close < len(xml) and xml[close] != ord(">"):
                    close += 1
                local_name = bytes(xml[end + 2 : close]).strip().rsplit(b":", 1)[-1]
                if local_name == b"DocumentAncestors":
                    end = close + 1
            if simple_ids:
                spans.append((start, end))
            start = None
        stack.pop()

    def reject_doctype(*args):
        raise ValueError("unexpected DTD in XMP")

    parser.StartElementHandler = open_tag
    parser.EndElementHandler = close_tag
    parser.StartDoctypeDeclHandler = reject_doctype
    for offset in range(0, len(xml), CHUNK):
        parser.Parse(xml[offset : offset + CHUNK], False)
    parser.Parse(b"", True)
    return spans


def _compact_itxt(data):
    if not data.startswith(XMP_KEY):
        return data
    offset = len(XMP_KEY)
    if data[offset : offset + 2] not in (b"\0\0", b"\1\0"):
        return data
    compressed = data[offset] == 1
    offset += 2
    # Skip the language and translated keyword, each a NUL-terminated string.
    for _ in range(2):
        end = data.find(b"\0", offset)
        if end < 0:
            return data
        offset = end + 1
    if not compressed and data.find(b"DocumentAncestors", offset) < 0:
        return data
    xml = (
        memoryview(zlib.decompress(data[offset:]))
        if compressed
        else memoryview(data)[offset:]
    )
    spans = _ancestors_spans(xml)
    if not spans:
        return data
    remaining = []
    last = 0
    for start, end in spans:
        remaining.append(xml[last:start])
        last = end
    remaining.append(xml[last:])
    packet = b"".join(remaining)
    return data[:offset] + (zlib.compress(packet) if compressed else packet)


def copy_compact_png(source, output):
    """Write a checked PNG stream, returning the number of bytes removed."""
    if source.read(8) != SIGNATURE:
        raise ValueError("invalid PNG signature")
    output.write(SIGNATURE)
    saved = 0
    while True:
        header = source.read(8)
        if len(header) != 8:
            raise ValueError("missing PNG chunk header or IEND")
        length, kind = struct.unpack(">I4s", header)
        checksum = zlib.crc32(kind)
        if kind == b"iTXt":
            data = source.read(length)
            if len(data) != length:
                raise ValueError("truncated PNG iTXt")
            checksum = zlib.crc32(data, checksum)
            compact = _compact_itxt(data)
            saved += length - len(compact)
            output.write(struct.pack(">I4s", len(compact), kind))
            output.write(compact)
            written_crc = zlib.crc32(compact, zlib.crc32(kind))
        else:
            output.write(header)
            remaining = length
            while remaining:
                block = source.read(min(CHUNK, remaining))
                if not block:
                    raise ValueError(f"truncated PNG chunk {kind!r}")
                checksum = zlib.crc32(block, checksum)
                output.write(block)
                remaining -= len(block)
            written_crc = checksum
        if source.read(4) != struct.pack(">I", checksum):
            raise ValueError(f"incorrect PNG CRC for {kind!r}")
        output.write(struct.pack(">I", written_crc))
        if kind == b"IEND":
            if length:
                raise ValueError("invalid PNG IEND")
            shutil.copyfileobj(source, output)
            return saved


@contextmanager
def publication_lock(directory):
    """Coordinate the PNG exporter's and compactor's final directory operations."""
    fd = os.open(directory, os.O_RDONLY)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX)
        yield
    finally:
        os.close(fd)


def _preserve_file_metadata(source, stage):
    if sys.platform == "darwin":
        import ctypes

        # Darwin fcopyfile(COPYFILE_METADATA), excluding data. This also copies
        # Finder attributes and ACLs that Python's macOS copystat does not transfer.
        libc = ctypes.CDLL(None, use_errno=True)
        if libc.fcopyfile(source.fileno(), stage.fileno(), None, 7) != 0:
            err = ctypes.get_errno()
            raise OSError(err, os.strerror(err))
    else:
        shutil.copystat(source.name, stage.name)


def _identity(st):
    return (st.st_dev, st.st_ino, st.st_size, st.st_mtime_ns, st.st_ctime_ns)


def compact_file(path, output=None):
    """Compact in place, or publish a new file with no-clobber semantics.

    An in-place operation skips a PNG that has been replaced during processing.
    The caller should retry that new version from its own bytes.
    """
    path = Path(path)
    dest = Path(output) if output is not None else path
    in_place = output is None
    if path.is_symlink():
        raise ValueError(f"source is a symlink: {path}")
    if not in_place and dest.exists():
        raise FileExistsError(dest)
    with path.open("rb") as source:
        before = os.fstat(source.fileno())
        if not stat.S_ISREG(before.st_mode):
            raise ValueError(f"source is not a regular file: {path}")
        with NamedTemporaryFile(dir=dest.parent, suffix=".part", delete=False) as stage:
            try:
                saved = copy_compact_png(source, stage)
                if in_place and not saved:
                    return 0
                stage.flush()
                _preserve_file_metadata(source, stage)
                os.fsync(stage.fileno())
                with publication_lock(dest.parent):
                    if _identity(os.stat(path, follow_symlinks=False)) != _identity(
                        before
                    ):
                        raise RuntimeError(f"source changed during compaction: {path}")
                    if in_place:
                        os.replace(stage.name, dest)
                    else:
                        os.link(stage.name, dest)
                return saved
            finally:
                if os.path.exists(stage.name):
                    os.unlink(stage.name)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--output", type=Path, help="create a new PNG")
    mode.add_argument(
        "--in-place",
        action="store_true",
        help="compact one PNG or all *.png in a directory",
    )
    args = parser.parse_args()
    if args.output:
        saved = compact_file(args.source, args.output)
        print(f"{args.output}: {saved:,} bytes removed")
        return
    paths = (
        sorted(args.source.rglob("*.png")) if args.source.is_dir() else [args.source]
    )
    changed = total = 0
    for path in paths:
        saved = compact_file(path)
        if saved:
            changed += 1
            total += saved
    print(f"{changed}/{len(paths)} PNGs compacted; {total:,} bytes removed")


if __name__ == "__main__":
    main()
