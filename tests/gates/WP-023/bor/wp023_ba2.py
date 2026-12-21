"""wp023_ba2.py: read Bethesda BA2 (BTDX) General archives without unpacking them whole (WP-023, text only).

Only what WP-023 needs: list the name table, find entries by path, and extract single files from the vanilla voice
archives (read-only; nothing is ever written next to the archive). Format (READ: the public BA2 layout that
BSArch, Archive2 and bethesda-structs implement; [Unverified on Starfield voice archives until the first bor run]):

  header   'BTDX', u32 version (1 FO4, 2 and 3 Starfield, 7 and 8 FO4 next-gen), 4-char type 'GNRL' or 'DX10',
           u32 file count, u64 name-table offset; version 2 and 3 add u32, u32; version 3 adds u32 compression
           method (0 zlib, 3 LZ4 block)
  GNRL     per file, 36 bytes: u32 name hash, 4-char extension, u32 directory hash, u32 flags, u64 data offset,
           u32 packed size (0 = stored), u32 unpacked size, u32 0xBAADF00D
  names    at the name-table offset, per file: u16 length + that many bytes (cp1252), in entry order

Packed data is zlib (version 1, 2, 7, 8 and version 3 with method 0) or an LZ4 block (version 3 with method 3).
Fallback when a real archive does not read: unpack the whole archive with Archive2 or BSArch into a scratch folder
(docs/parts/WP-023/bor-run.md, step A2 note) and point --loose at it.
"""

from __future__ import annotations

import struct
import zlib
from dataclasses import dataclass
from pathlib import Path

MAGIC = b"BTDX"
ALIGN = 0xBAADF00D


class Ba2Error(Exception):
    pass


@dataclass
class Entry:
    name: str
    offset: int
    packed: int
    size: int
    flags: int


@dataclass
class Archive:
    path: Path
    version: int
    kind: str
    method: int
    entries: list

    def find(self, name: str):
        want = norm(name)
        for e in self.entries:
            if norm(e.name) == want:
                return e
        return None


def norm(name: str) -> str:
    return name.replace("/", "\\").lower().lstrip("\\")


def lz4_block(src: bytes, size: int) -> bytes:
    """Decode one LZ4 block (no frame header) to exactly size bytes."""
    dst = bytearray()
    i, n = 0, len(src)
    while i < n:
        token = src[i]
        i += 1
        lit = token >> 4
        if lit == 15:
            while True:
                b = src[i]
                i += 1
                lit += b
                if b != 255:
                    break
        dst += src[i:i + lit]
        i += lit
        if i >= n:
            break
        off = src[i] | (src[i + 1] << 8)
        i += 2
        if off == 0 or off > len(dst):
            raise Ba2Error("bad LZ4 offset %d at %d" % (off, i))
        ml = token & 15
        if ml == 15:
            while True:
                b = src[i]
                i += 1
                ml += b
                if b != 255:
                    break
        ml += 4
        start = len(dst) - off
        for k in range(ml):
            dst.append(dst[start + k])
    if len(dst) != size:
        raise Ba2Error("LZ4 block gave %d bytes, want %d" % (len(dst), size))
    return bytes(dst)


def open_archive(path) -> Archive:
    path = Path(path)
    with open(path, "rb") as fh:
        head = fh.read(36)
        if head[:4] != MAGIC:
            raise Ba2Error("%s: not a BA2 (magic %r)" % (path.name, head[:4]))
        version, = struct.unpack_from("<I", head, 4)
        kind = head[8:12].decode("latin1")
        count, names_at = struct.unpack_from("<IQ", head, 12)
        if kind != "GNRL":
            raise Ba2Error("%s: type %s (only GNRL holds voice files)" % (path.name, kind))
        hsize, method = 24, 0
        if version in (2, 3):
            hsize = 32
        if version == 3:
            hsize = 36
            method, = struct.unpack_from("<I", head, 32)
        fh.seek(hsize)
        raw = fh.read(36 * count)
        if len(raw) != 36 * count:
            raise Ba2Error("%s: truncated file table" % path.name)
        fh.seek(names_at)
        names_raw = fh.read()
    entries = []
    p = 0
    for k in range(count):
        _h, _ext, _d, flags, off, packed, size, align = struct.unpack_from("<I4sIIQIII", raw, 36 * k)
        if align != ALIGN:
            raise Ba2Error("%s: entry %d has no 0xBAADF00D marker (wrong header size for version %d?)" % (path.name, k, version))
        if p + 2 > len(names_raw):
            raise Ba2Error("%s: name table ends at entry %d" % (path.name, k))
        ln, = struct.unpack_from("<H", names_raw, p)
        name = names_raw[p + 2:p + 2 + ln].decode("cp1252")
        p += 2 + ln
        entries.append(Entry(name, off, packed, size, flags))
    return Archive(path, version, kind, method, entries)


def read_entry(arc: Archive, e: Entry) -> bytes:
    with open(arc.path, "rb") as fh:
        fh.seek(e.offset)
        data = fh.read(e.packed or e.size)
    if not e.packed:
        return data
    if arc.version == 3 and arc.method == 3:
        return lz4_block(data, e.size)
    out = zlib.decompress(data)
    if len(out) != e.size:
        raise Ba2Error("%s: %s inflated to %d bytes, want %d" % (arc.path.name, e.name, len(out), e.size))
    return out


def write_archive(path, files: dict, version: int = 2, method: int = 0, compress: bool = False) -> None:
    """Write a GNRL archive (tests only: the fixtures of test_wp023.py). files: name -> bytes."""
    names = list(files)
    hsize = 24 if version not in (2, 3) else (36 if version == 3 else 32)
    head = MAGIC + struct.pack("<I", version) + b"GNRL" + struct.pack("<I", len(names))
    data_at = hsize + 36 * len(names)
    blobs, table, off = [], b"", data_at
    for n in names:
        raw = files[n]
        if compress:
            packed = zlib.compress(raw) if method == 0 else lz4_literal(raw)
            blob, psize = packed, len(packed)
        else:
            blob, psize = raw, 0
        ext = (n.rsplit(".", 1)[-1] + "\0\0\0\0")[:4].encode("latin1")
        table += struct.pack("<I4sIIQIII", 0, ext, 0, 0, off, psize, len(raw), ALIGN)
        blobs.append(blob)
        off += len(blob)
    names_at = off
    head += struct.pack("<Q", names_at)
    if version in (2, 3):
        head += struct.pack("<II", 1, 0)
    if version == 3:
        head += struct.pack("<I", method)
    nt = b"".join(struct.pack("<H", len(n.encode("cp1252"))) + n.encode("cp1252") for n in names)
    Path(path).write_bytes(head + table + b"".join(blobs) + nt)


def lz4_literal(raw: bytes) -> bytes:
    """A valid LZ4 block that stores raw as one literal run (tests only)."""
    n = len(raw)
    if n < 15:
        return bytes([n << 4]) + raw
    out = bytearray([15 << 4])
    k = n - 15
    while k >= 255:
        out.append(255)
        k -= 255
    out.append(k)
    return bytes(out) + raw
