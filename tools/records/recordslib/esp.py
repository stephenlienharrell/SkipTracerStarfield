"""Plugin header reading, the authoring-mode-B convert (.esp work file -> medium-master .esm) and the header rules.

Mode B (MASTER-PLAN section 2.2): records are authored in the work file SkipTracer.esp and every build converts
it to a same-named SkipTracer.esm. A plugin's records store FormIDs as (master index << 24 | local ID), and the
file name appears nowhere inside the file, so the convert only sets two bits of the TES4 record header flags:
Master (0x1) and Medium (0x400). Every other byte stays the same; convert() checks that.

TES4 layout (Starfield, as in Fallout 4): a 24-byte record header (type 'TES4', u32 data size, u32 flags,
u32 FormID, u32 version control, u16 form version, u16 unknown), then subrecords (4-byte type, u16 size,
data). An 'XXXX' subrecord carries a u32 size for the next subrecord. MAST subrecords are zero-terminated
master file names.
"""
from __future__ import annotations

import hashlib
import struct
from pathlib import Path

FLAG_MASTER = 0x1
FLAG_LOCALIZED = 0x80
FLAG_LIGHT = 0x100
FLAG_MEDIUM = 0x400
FLAGS_OFFSET = 8
HEADER_SIZE = 24


class HeaderError(Exception):
    def __init__(self, code, msg):
        self.code = code
        super().__init__(f"{code}: {msg}")


def read_header(data: bytes):
    if len(data) < HEADER_SIZE or data[:4] != b"TES4":
        raise HeaderError("E_NOT_PLUGIN", "file does not start with a TES4 record")
    size, flags, form_id = struct.unpack_from("<III", data, 4)
    end = HEADER_SIZE + size
    if end > len(data):
        raise HeaderError("E_NOT_PLUGIN", f"TES4 data size {size} runs past the end of the file ({len(data)} bytes)")
    masters, author, hedr = [], None, None
    pos, big = HEADER_SIZE, None
    while pos < end:
        if pos + 6 > end:
            raise HeaderError("E_NOT_PLUGIN", "truncated subrecord in TES4")
        typ = data[pos:pos + 4].decode("latin-1")
        (sz,) = struct.unpack_from("<H", data, pos + 4)
        pos += 6
        if big is not None:
            sz, big = big, None
        body = data[pos:pos + sz]
        if len(body) != sz:
            raise HeaderError("E_NOT_PLUGIN", f"subrecord {typ} runs past the TES4 record")
        pos += sz
        if typ == "XXXX":
            (big,) = struct.unpack("<I", body)
        elif typ == "MAST":
            masters.append(body.split(b"\0", 1)[0].decode("utf-8"))
        elif typ == "CNAM":
            author = body.split(b"\0", 1)[0].decode("utf-8", "replace")
        elif typ == "HEDR" and sz >= 12:
            version, num_records, next_id = struct.unpack_from("<fII", body)
            hedr = {"version": round(version, 4), "numRecords": num_records, "nextObjectId": next_id}
    return {"flags": flags, "master": bool(flags & FLAG_MASTER), "medium": bool(flags & FLAG_MEDIUM),
            "light": bool(flags & FLAG_LIGHT), "localized": bool(flags & FLAG_LOCALIZED),
            "masters": masters, "author": author, "hedr": hedr, "headerBytes": end}


def check_header(info, allowed_masters, expect_esm, exact=False):
    """Raise HeaderError on the first broken rule. allowed_masters: ordered names (Starfield.esm, SFBGS003.esm).
    exact=True (records.config.json mastersExact, PE-6) also requires the masters to be the whole list, in order."""
    for m in info["masters"]:
        if m not in allowed_masters:
            raise HeaderError("E_MASTER_NOT_ALLOWED", f"master {m} is not allowed (only {', '.join(allowed_masters)}; D214)")
    order = [allowed_masters.index(m) for m in info["masters"]]
    if order != sorted(order) or len(set(order)) != len(order):
        raise HeaderError("E_MASTER_ORDER", f"masters {info['masters']} are not in the order {allowed_masters}")
    if exact and list(info["masters"]) != list(allowed_masters):
        raise HeaderError("E_MASTERS_EXACT", f"masters {info['masters']} must be exactly {list(allowed_masters)} (PE-6)")
    if info["light"]:
        raise HeaderError("E_FLAGS", "the Light (small master) flag is set; SkipTracer is a medium master")
    if expect_esm and not (info["master"] and info["medium"]):
        raise HeaderError("E_FLAGS", f"expected Master and Medium flags, header flags are 0x{info['flags']:X}")
    if not expect_esm and info["master"]:
        raise HeaderError("E_FLAGS", "the work .esp already has the Master flag; mode B converts it at build time")


def convert(src: Path, dst: Path, allowed_masters, exact=False):
    """Mode-B convert. Returns a report dict; raises HeaderError if a rule fails."""
    src, dst = Path(src), Path(dst)
    if src.suffix.lower() != ".esp" or dst.suffix.lower() != ".esm" or src.stem != dst.stem:
        raise HeaderError("E_CONVERT_NAME", f"convert takes Name.esp to the same-named Name.esm ({src.name} -> {dst.name})")
    data = src.read_bytes()
    info = read_header(data)
    check_header(info, allowed_masters, expect_esm=False, exact=exact)
    out = bytearray(data)
    struct.pack_into("<I", out, FLAGS_OFFSET, info["flags"] | FLAG_MASTER | FLAG_MEDIUM)
    diff = [i for i in range(len(data)) if data[i] != out[i]]
    if not diff or any(not FLAGS_OFFSET <= i < FLAGS_OFFSET + 4 for i in diff) or len(out) != len(data):
        raise HeaderError("E_CONVERT_BYTES", f"convert changed bytes outside the TES4 flags field: {diff[:8]}")
    after = read_header(bytes(out))
    check_header(after, allowed_masters, expect_esm=True, exact=exact)
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_bytes(bytes(out))
    return {"in": src.name, "out": dst.name, "bytes": len(out), "flagsBefore": f"0x{info['flags']:X}",
            "flagsAfter": f"0x{after['flags']:X}", "masters": after["masters"], "changedOffsets": diff,
            "sha256In": hashlib.sha256(data).hexdigest(), "sha256Out": hashlib.sha256(bytes(out)).hexdigest()}


def synth_plugin(masters, flags=0, author="SkTr test", records=b""):
    """A minimal TES4-headed plugin for tests (HEDR, CNAM, MAST/DATA pairs, then raw record bytes)."""
    def sub(t, body):
        return t.encode() + struct.pack("<H", len(body)) + body
    body = sub("HEDR", struct.pack("<fII", 0.96, 0, 0x800)) + sub("CNAM", author.encode() + b"\0")
    for m in masters:
        body += sub("MAST", m.encode() + b"\0") + sub("DATA", b"\0" * 8)
    head = b"TES4" + struct.pack("<IIIIHH", len(body), flags, 0, 0, 0x0237, 0)
    return head + body + records
