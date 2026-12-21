"""Plugin header reading, the authoring-mode-B convert (.esp work file -> medium-master .esm) and the header rules.

Mode B (MASTER-PLAN section 2.2): records are authored in the work file SkipTracer.esp and every build converts
it to a same-named SkipTracer.esm. FID change (docs/parts/FID/research.md): Starfield stores FormIDs per master
style. In a full plugin (the .esp) own records are <number of full masters><6 hex> (01xxxxxx); in a medium plugin
(the .esm) they are FD <number of medium masters><4 hex> (FD01xxxx with Starfield.esm + SFBGS003.esm), the form the
Creation Kit writes and SF1Edit expects. So a flag-only convert is right only for a work file with no records;
convert() refuses any other (E_CONVERT_RECORDS) and the generator's convert is the C# `esm` command (Mutagen
re-encodes every FormID). check_reencode() then proves, byte by byte, that the .esm is the .esp with only the flags
and the own FormIDs changed.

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
FLAG_COMPRESSED = 0x40000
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
    exact=True (records.config.json mastersExact, PE-6) also requires the masters to be the whole list, in order.
    Master names compare without case (Windows file names; the game's SFBGS003.esm says "starfield.esm", wp-017 b23)."""
    allowed_l = [a.lower() for a in allowed_masters]
    for m in info["masters"]:
        if m.lower() not in allowed_l:
            raise HeaderError("E_MASTER_NOT_ALLOWED", f"master {m} is not allowed (only {', '.join(allowed_masters)}; D214)")
    order = [allowed_l.index(m.lower()) for m in info["masters"]]
    if order != sorted(order) or len(set(order)) != len(order):
        raise HeaderError("E_MASTER_ORDER", f"masters {info['masters']} are not in the order {allowed_masters}")
    if exact and [m.lower() for m in info["masters"]] != allowed_l:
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
    n = len(walk(data)["records"])
    if n:
        raise HeaderError("E_CONVERT_RECORDS", f"{src.name} holds {n} records: a flag-only convert would leave their own "
                          "FormIDs in the full style (01xxxxxx, an SF1Edit HITME in a medium plugin); use "
                          "`sktr_records.py esm` (Mutagen re-encodes every FormID, docs/parts/FID)")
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


# ---- FormID encoding (FID change; mirrors tools/build/esm.mjs encoding/classify, xEdit GetFileFileID)

def encoding(masters, medium_masters, is_medium):
    """How a plugin with these masters encodes FormIDs. medium_masters: names of the masters that are medium."""
    med = {m.lower() for m in medium_masters}
    full = [m for m in masters if m.lower() not in med]
    medium = [m for m in masters if m.lower() in med]
    return {"full": full, "medium": medium, "isMedium": bool(is_medium),
            "ownLabel": (f"FD{len(medium):02X}xxxx" if is_medium else f"{len(full):02X}xxxxxx")}


def classify(fid, enc):
    """(kind, master, obj): kind own | full | medium | invalid, as the file stores the FormID."""
    top = fid >> 24
    if top == 0xFD:
        mi, obj = (fid >> 16) & 0xFF, fid & 0xFFFF
        if mi < len(enc["medium"]):
            return "medium", enc["medium"][mi], obj
        if enc["isMedium"] and mi == len(enc["medium"]):
            return "own", None, obj
        return "invalid", None, obj
    if top == 0xFE:
        return "invalid", None, fid & 0xFFF
    if top < len(enc["full"]):
        return "full", enc["full"][top], fid & 0xFFFFFF
    if not enc["isMedium"] and top == len(enc["full"]):
        return "own", None, fid & 0xFFFFFF
    return "invalid", None, fid & 0xFFFFFF


def own_form_id(enc, obj):
    if enc["isMedium"]:
        return 0xFD000000 | (len(enc["medium"]) << 16) | (obj & 0xFFFF)
    return (len(enc["full"]) << 24) | (obj & 0xFFFFFF)


def canonical(fid, enc):
    """The FormID as (owner, object ID): owner is a master name or None for the plugin itself (xEdit's fixed FormID:
    any index past the masters of its style means the plugin itself). Null and hard-coded IDs below 0x800 keep their
    raw value."""
    top = fid >> 24
    if top == 0xFD:
        mi, obj = (fid >> 16) & 0xFF, fid & 0xFFFF
        return (enc["medium"][mi] if mi < len(enc["medium"]) else None, obj)
    if top == 0xFE:
        return ("<light>", fid)
    if top < len(enc["full"]):
        return (enc["full"][top], fid & 0xFFFFFF)
    return (None, fid & 0xFFFFFF)


FORMID_GROUP_TYPES = {1, 6, 7, 8, 9, 10}  # group labels that hold a parent FormID (world, cell, topic, quest...)


def walk(data):
    """Every group and record after the TES4 record, in file order.

    Returns {"tes4": bytes, "items": [...]}: groups as ("GRUP", offset, header bytes) and records as
    ("REC", offset, header bytes, data bytes, decompressed data or None); plus "records" (the record items)."""
    if len(data) < HEADER_SIZE or data[:4] != b"TES4":
        raise HeaderError("E_NOT_PLUGIN", "file does not start with a TES4 record")
    end = HEADER_SIZE + struct.unpack_from("<I", data, 4)[0]
    items = []

    def go(pos, stop, depth):
        while pos < stop:
            if pos + HEADER_SIZE > stop:
                raise HeaderError("E_NOT_PLUGIN", f"truncated header at offset {pos}")
            sig = data[pos:pos + 4]
            size = struct.unpack_from("<I", data, pos + 4)[0]
            if sig == b"GRUP":
                if size < HEADER_SIZE or pos + size > stop or depth > 16:
                    raise HeaderError("E_NOT_PLUGIN", f"bad group at offset {pos}")
                items.append(("GRUP", pos, data[pos:pos + HEADER_SIZE]))
                go(pos + HEADER_SIZE, pos + size, depth + 1)
                pos += size
            else:
                if pos + HEADER_SIZE + size > stop:
                    raise HeaderError("E_NOT_PLUGIN", f"record at offset {pos} runs past its group")
                flags = struct.unpack_from("<I", data, pos + 8)[0]
                body = data[pos + HEADER_SIZE:pos + HEADER_SIZE + size]
                raw = None
                if flags & FLAG_COMPRESSED:
                    import zlib
                    raw = zlib.decompress(body[4:])
                items.append(("REC", pos, data[pos:pos + HEADER_SIZE], body, raw))
                pos += HEADER_SIZE + size

    go(end, len(data), 0)
    return {"tes4": data[:end], "items": items, "records": [i for i in items if i[0] == "REC"]}


def _pair_diff(a, b, base, frm, to, where, problems):
    """Bytes a and b differ only inside 2-byte runs frm -> to (the top half of a little-endian FormID; one of the two
    bytes may be equal, e.g. 00 01 -> 00 FD for a plugin with no medium master). Returns the number of runs."""
    if len(a) != len(b):
        problems.append(f"{where}: length {len(a)} -> {len(b)}")
        return 0
    n, i = 0, 0
    while i < len(a):
        if a[i] != b[i]:
            for j in (i, i - 1):
                if j >= 2 and a[j:j + 2] == frm and b[j:j + 2] == to:
                    n += 1
                    i = j + 2
                    break
            else:
                problems.append(f"{where}: byte at offset {base + i} {a[i]:02X} -> {b[i]:02X} is not part of an own FormID "
                                f"{frm[::-1].hex().upper()}xxxx -> {to[::-1].hex().upper()}xxxx")
                return n
            continue
        i += 1
    return n


def check_reencode(esp_bytes, esm_bytes, medium_masters, allowed_masters=None):
    """Prove the .esm is the work .esp with only the Master/Medium flags and the own FormIDs changed.

    Own FormIDs go from the full style (<full count><6 hex>) to the medium style (FD <medium count><4 hex>); every
    other byte stays: record and group headers, field data (decompressed when a record is compressed), FormIDs of
    master records. Record headers and FormID-labelled groups are checked by value; field FormIDs by the byte rule
    (two bytes <00><full count> become <medium count><FD> and the two below are unchanged). A field the writer did not
    re-encode is no difference at all, so the .esm is also scanned for the full-style form of every own FormID
    (<full count> 00 <object ID of an own record>; no master's record can have that form): at any offset inside each
    subrecord's data, except the navmesh geometry (NAVM NVNM), whose vertex, triangle, cover and grid arrays are
    numbers that can hold those four bytes by chance (WP-006 b21: 01000B00 inside a CK-made NVNM). There only the
    real FormID positions are checked: the pathing-cell parent world (+8) and, when that is null, the parent cell
    (+12), after the version and the PathingCell magic; an NVNM without that magic is scanned whole (fail closed).
    The NVNM edge and door links are not located (their offsets follow the version-dependent triangle size): Mutagen
    parses NVNM and re-encodes its links like any other link, and the pair check above still proves every changed
    byte is an own-FormID run. Returns a report dict; raises HeaderError E_REENCODE on the first file with problems."""
    hp, hm = read_header(esp_bytes), read_header(esm_bytes)
    problems = []
    if [m.lower() for m in hp["masters"]] != [m.lower() for m in hm["masters"]]:
        problems.append(f"masters {hp['masters']} -> {hm['masters']}")
    if hp["medium"] or hp["master"]:
        problems.append(f"the work file already has flags 0x{hp['flags']:X}")
    if hm["flags"] != (hp["flags"] | FLAG_MASTER | FLAG_MEDIUM):
        problems.append(f"flags 0x{hp['flags']:X} -> 0x{hm['flags']:X}, want 0x{hp['flags'] | FLAG_MASTER | FLAG_MEDIUM:X}")
    ep = encoding(hp["masters"], medium_masters, False)
    em = encoding(hm["masters"], medium_masters, True)
    if len(ep["full"]) > 0xFC or len(em["medium"]) > 0xFF:
        problems.append("too many masters")
    frm = bytes([0x00, len(ep["full"])])
    to = bytes([len(em["medium"]), 0xFD])
    ta, tb = bytearray(esp_bytes[:hp["headerBytes"]]), bytearray(esm_bytes[:hm["headerBytes"]])
    ta[FLAGS_OFFSET:FLAGS_OFFSET + 4] = tb[FLAGS_OFFSET:FLAGS_OFFSET + 4] = b"\0\0\0\0"
    if ta != tb:
        problems.append("TES4 record differs beyond the flags")
    wa, wb = walk(esp_bytes), walk(esm_bytes)
    if len(wa["items"]) != len(wb["items"]):
        problems.append(f"{len(wa['items'])} groups and records -> {len(wb['items'])}")
    headers = labels = fields = 0
    own_seen = set()
    for x, y in zip(wa["items"], wb["items"]):
        if problems:
            break
        if x[0] != y[0]:
            problems.append(f"item at offset {x[1]} is a {x[0]} in the .esp and a {y[0]} in the .esm")
            break
        if x[0] == "GRUP":
            ha, hb = bytearray(x[2]), bytearray(y[2])
            ha[4:8] = hb[4:8] = b"\0\0\0\0"  # sizes follow from the contents (compressed records may change size)
            gtype = struct.unpack_from("<i", x[2], 12)[0]
            la, lb = struct.unpack_from("<I", x[2], 8)[0], struct.unpack_from("<I", y[2], 8)[0]
            if gtype in FORMID_GROUP_TYPES:
                if not _same_id(la, lb, ep, em, f"group label at offset {x[1]}", problems):
                    break
                labels += la != lb
                ha[8:12] = hb[8:12] = b"\0\0\0\0"
            if ha != hb:
                problems.append(f"group header at offset {x[1]} differs beyond its size and label")
            continue
        ha, hb = bytearray(x[2]), bytearray(y[2])
        fa, fb = struct.unpack_from("<I", x[2], 12)[0], struct.unpack_from("<I", y[2], 12)[0]
        sig = x[2][:4].decode("latin-1")
        if not _same_id(fa, fb, ep, em, f"{sig} at offset {x[1]}", problems):
            break
        if classify(fb, em)[0] == "own":
            own_seen.add(fb)
        headers += fa != fb
        ha[12:16] = hb[12:16] = b"\0\0\0\0"
        compressed = x[4] is not None or y[4] is not None
        if compressed:
            ha[4:8] = hb[4:8] = b"\0\0\0\0"
        if ha != hb:
            problems.append(f"{sig} {fb:08X} header differs beyond its FormID")
            break
        if compressed and (x[4] is None or y[4] is None):
            problems.append(f"{sig} {fb:08X} is compressed in only one file")
            break
        da, db = (x[4], y[4]) if compressed else (x[3], y[3])
        fields += _pair_diff(da, db, x[1] + HEADER_SIZE, frm, to, f"{sig} {fb:08X} data", problems)
    nvnm = {"positional": 0, "whole": 0}
    if not problems:
        stale = {struct.pack("<I", (len(ep["full"]) << 24) | (f & 0xFFFF)) for f in own_seen}
        for item in wb["records"]:
            stale_scan(item, stale, problems, nvnm)
    if problems:
        raise HeaderError("E_REENCODE", "; ".join(problems[:10]))
    rep = {"records": len(wb["records"]), "own": len(own_seen), "ownPrefix": em["ownLabel"], "reencodedHeaders": headers,
           "reencodedGroupLabels": labels, "reencodedFieldIds": fields, "flagsAfter": f"0x{hm['flags']:X}"}
    if nvnm["positional"] or nvnm["whole"]:
        rep["navmeshGeometry"] = {"parentChecked": nvnm["positional"], "scannedWhole": nvnm["whole"]}
    return rep


NVNM_MAGIC = 0xA5E9A03C  # the NVNM "Pathing Cell" CRC hash value that SF1Edit names PathingCell (WP-006 dump of 2 NAVMs)


def subrecords(body):
    """[(type, offset of the data in body, data)] of a record body, honouring XXXX (u32 size of the next subrecord).
    None when the body does not parse as subrecords (the caller then scans the body whole)."""
    out, pos, big = [], 0, None
    while pos < len(body):
        if pos + 6 > len(body):
            return None
        typ = body[pos:pos + 4]
        size = struct.unpack_from("<H", body, pos + 4)[0]
        if typ == b"XXXX":
            if size != 4 or pos + 10 > len(body):
                return None
            big = struct.unpack_from("<I", body, pos + 6)[0]
            pos += 10
            continue
        if big is not None:
            size, big = big, None
        start = pos + 6
        if start + size > len(body):
            return None
        out.append((typ, start, body[start:start + size]))
        pos = start + size
    return out


def nvnm_formid_offsets(data):
    """Offsets of the FormIDs at fixed places in an NVNM (navmesh geometry) subrecord: the pathing-cell parent world
    (+8) and, when it is null, the parent cell (+12; a world parent is followed by grid coordinates instead). None when
    the layout is not the known one (no PathingCell magic at +4)."""
    if len(data) < 16 or struct.unpack_from("<I", data, 4)[0] != NVNM_MAGIC:
        return None
    return [8] if struct.unpack_from("<I", data, 8)[0] else [8, 12]


def stale_scan(item, stale, problems, nvnm=None):
    """Own FormIDs left in the full style in one record of the .esm (check_reencode): `stale` holds their 4-byte forms;
    every find is appended to `problems`; `nvnm` counts the NVNM subrecords checked by position or scanned whole."""
    sig = item[2][:4]
    body = item[4] if item[4] is not None else item[3]
    subs = subrecords(body)
    where = f"{sig.decode('latin-1')} at offset {item[1]}"
    for typ, start, data in ([(None, 0, body)] if subs is None else subs):
        if sig == b"NAVM" and typ == b"NVNM":
            offsets = nvnm_formid_offsets(data)
            if offsets is not None:
                if nvnm is not None:
                    nvnm["positional"] += 1
                for off in offsets:
                    if data[off:off + 4] in stale:
                        fid = struct.unpack_from("<I", data, off)[0]
                        problems.append(f"{where}: own FormID left in the full style {fid:08X} at data offset "
                                        f"{start + off} (NVNM pathing-cell parent)")
                continue
            if nvnm is not None:
                nvnm["whole"] += 1
        for word in stale:
            at = data.find(word)
            if at >= 0:
                fid = struct.unpack("<I", word)[0]
                problems.append(f"{where}: own FormID left in the full style {fid:08X} at data offset {start + at}")


def _same_id(fa, fb, ep, em, where, problems):
    """fa (in the .esp) and fb (in the .esm) name the same form, and fb is in the .esm's canonical encoding."""
    ka, _, oa = classify(fa, ep)
    kb, _, ob = classify(fb, em)
    if ka == "own":
        if fb != own_form_id(em, oa):
            problems.append(f"{where}: own {fa:08X} -> {fb:08X}, want {own_form_id(em, oa):08X}")
            return False
        return True
    if fa != fb:
        problems.append(f"{where}: {fa:08X} ({ka}) changed to {fb:08X} ({kb})")
        return False
    if kb == "invalid":
        problems.append(f"{where}: {fb:08X} is not a valid FormID for this plugin")
        return False
    return True
