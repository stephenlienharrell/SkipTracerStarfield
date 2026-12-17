"""wp023_esm.py: byte-level INFO patches for the WP-023 throwaway plugin (G-26b, reference without copy).

The records generator (tools/records) writes every INFO with its own responses and refuses `sharedInfo` (README,
'Not supported'). G-26b needs two fields it does not write, both READ in xEdit's wbDefinitionsSF1.pas (dev-4.1.6,
INFO 'Dialog response'; re-checked by tools/gates/wp-023/check-xedit-def.mjs):
  DNAM  'Shared INFO'    FormID of an INFO, on the INFO (after ENAM and TPIC, before GNAM and the responses)
  TROI  'Original INFO'  FormID of an INFO, inside one response (after TRDA and its TROT list, before NAM1)
TRDA ('Response Data') holds Emotion (FormID), WEM File (u32) and Emotion Out (float).

This module parses a plugin into its group tree, applies the patches named in a patches.json, writes the result with
every enclosing GRUP size recomputed, and dumps INFO subrecords as text for evidence. It never touches a vanilla
file: input and output are the test plugin only. FormIDs are written as the file stores them (MASTER-PLAN FID
research: a Starfield.esm reference 00xxxxxx, an SFBGS003.esm reference FD00xxxx, own records FD01xxxx).

Patch ops (patches.json "patches": [{info: <EditorID>, op: ..., ...}]):
  dnam   {target: "<FormID as stored, 8 hex>"}               insert or replace DNAM
  strip  {}                                                  drop every response subrecord (TRDA .. RVSH)
  troi   {response: <1-based>, target: "<8 hex>"}            insert or replace TROI in that response
  wem    {response: <1-based>, wem: "<8 hex>"}               set TRDA WEM File of that response
"""

from __future__ import annotations

import json
import struct
import zlib
from pathlib import Path

REC_HDR = 24
GRP_HDR = 24
COMPRESSED = 0x00040000
RESPONSE_SUBS = {b"TRDA", b"TROT", b"TROI", b"NAM1", b"NAM2", b"NAM3", b"NAM4", b"NAM9", b"BNAM", b"HNAM", b"HTID",
                 b"FNAM", b"PNAM", b"RVSH"}
HEAD_SUBS = {b"EDID", b"VMAD", b"BFCB", b"BFCE", b"ENAM", b"TPIC", b"DNAM"}


class EsmError(Exception):
    pass


class Record:
    def __init__(self, hdr: bytes, data: bytes):
        self.hdr = bytearray(hdr)
        self.sig = bytes(hdr[:4])
        flags = struct.unpack_from("<I", hdr, 8)[0]
        if flags & COMPRESSED:
            size = struct.unpack_from("<I", data, 0)[0]
            data = zlib.decompress(data[4:])
            if len(data) != size:
                raise EsmError("record %s: inflated %d, want %d" % (self.fid_hex(), len(data), size))
            struct.pack_into("<I", self.hdr, 8, flags & ~COMPRESSED)
        self.data = bytes(data)

    def fid(self) -> int:
        return struct.unpack_from("<I", self.hdr, 12)[0]

    def fid_hex(self) -> str:
        return "%08X" % self.fid()

    def subs(self) -> list:
        out, o, big = [], 0, None
        d = self.data
        while o + 6 <= len(d):
            t = d[o:o + 4]
            ln = struct.unpack_from("<H", d, o + 4)[0]
            if t == b"XXXX":
                big = struct.unpack_from("<I", d, o + 6)[0]
                o += 6 + ln
                continue
            if big is not None:
                ln, big = big, None
            out.append([t, d[o + 6:o + 6 + ln]])
            o += 6 + ln
        if o != len(d):
            raise EsmError("record %s: subrecords end at %d of %d" % (self.fid_hex(), o, len(d)))
        return out

    def set_subs(self, subs) -> None:
        parts = []
        for t, v in subs:
            if len(v) > 0xFFFF:
                parts.append(b"XXXX" + struct.pack("<HI", 4, len(v)) + t + struct.pack("<H", 0) + v)
            else:
                parts.append(t + struct.pack("<H", len(v)) + v)
        self.data = b"".join(parts)

    def edid(self) -> str:
        for t, v in self.subs():
            if t == b"EDID":
                return v.rstrip(b"\0").decode("cp1252", "replace")
        return ""

    def to_bytes(self) -> bytes:
        struct.pack_into("<I", self.hdr, 4, len(self.data))
        return bytes(self.hdr) + self.data


class Group:
    def __init__(self, hdr: bytes, children: list):
        self.hdr = bytearray(hdr)
        self.children = children

    def to_bytes(self) -> bytes:
        body = b"".join(c.to_bytes() for c in self.children)
        struct.pack_into("<I", self.hdr, 4, GRP_HDR + len(body))
        return bytes(self.hdr) + body


def parse_items(b: bytes, o: int, end: int) -> list:
    out = []
    while o < end:
        sig = b[o:o + 4]
        size = struct.unpack_from("<I", b, o + 4)[0]
        if sig == b"GRUP":
            if size < GRP_HDR or o + size > end:
                raise EsmError("bad GRUP size %d at %d" % (size, o))
            out.append(Group(b[o:o + GRP_HDR], parse_items(b, o + GRP_HDR, o + size)))
            o += size
        else:
            if o + REC_HDR + size > end:
                raise EsmError("record %r at %d runs past its group" % (sig, o))
            out.append(Record(b[o:o + REC_HDR], b[o + REC_HDR:o + REC_HDR + size]))
            o += REC_HDR + size
    return out


def load(path) -> list:
    b = Path(path).read_bytes()
    if b[:4] != b"TES4":
        raise EsmError("%s: not a plugin" % path)
    return parse_items(b, 0, len(b))


def save(items, path) -> None:
    Path(path).write_bytes(b"".join(i.to_bytes() for i in items))


def walk(items):
    for i in items:
        if isinstance(i, Group):
            yield from walk(i.children)
        else:
            yield i


def find_info(items, edid: str) -> Record:
    hits = [r for r in walk(items) if r.sig == b"INFO" and r.edid() == edid]
    if len(hits) != 1:
        raise EsmError("%d INFO records named %s" % (len(hits), edid))
    return hits[0]


def fid_bytes(hex8: str) -> bytes:
    v = int(hex8, 16)
    if not 0 <= v <= 0xFFFFFFFF:
        raise EsmError("bad FormID %s" % hex8)
    return struct.pack("<I", v)


def response_starts(subs) -> list:
    return [k for k, (t, _v) in enumerate(subs) if t == b"TRDA"]


def op_dnam(rec: Record, target: str) -> None:
    subs = [s for s in rec.subs() if s[0] != b"DNAM"]
    at = next((k for k, (t, _v) in enumerate(subs) if t not in HEAD_SUBS), len(subs))
    subs.insert(at, [b"DNAM", fid_bytes(target)])
    rec.set_subs(subs)


def op_strip(rec: Record) -> None:
    rec.set_subs([s for s in rec.subs() if s[0] not in RESPONSE_SUBS])


def op_troi(rec: Record, response: int, target: str) -> None:
    subs = rec.subs()
    starts = response_starts(subs)
    if not 1 <= response <= len(starts):
        raise EsmError("INFO %s has %d responses, not %d" % (rec.edid(), len(starts), response))
    k = starts[response - 1] + 1
    while k < len(subs) and subs[k][0] == b"TROT":
        k += 1
    if k < len(subs) and subs[k][0] == b"TROI":
        subs[k][1] = fid_bytes(target)
    else:
        subs.insert(k, [b"TROI", fid_bytes(target)])
    rec.set_subs(subs)


def op_wem(rec: Record, response: int, wem: str) -> None:
    subs = rec.subs()
    starts = response_starts(subs)
    if not 1 <= response <= len(starts):
        raise EsmError("INFO %s has %d responses, not %d" % (rec.edid(), len(starts), response))
    t, v = subs[starts[response - 1]]
    if len(v) < 8:
        raise EsmError("TRDA of %s is %d bytes" % (rec.edid(), len(v)))
    subs[starts[response - 1]][1] = v[:4] + struct.pack("<I", int(wem, 16)) + v[8:]
    rec.set_subs(subs)


def find_npc(items, edid: str) -> Record:
    hits = [r for r in walk(items) if r.sig == b"NPC_" and r.edid() == edid]
    if len(hits) != 1:
        raise EsmError("%d NPC_ records named %s" % (len(hits), edid))
    return hits[0]


TRAITS = 0x0001  # ACBS template flag 'Traits' (Mutagen Npc.TemplateActorType.Traits): carries voice type, sex, height


def op_height(rec: Record, value: float) -> None:
    """NAM6 (Height Min) and NAM4 (Height Max) of an NPC_ set to value (the records generator writes 0.0 and has no
    height field; a speaker that no longer takes Traits from its template needs its own height, bor b17)."""
    subs = rec.subs()
    f = struct.pack("<f", float(value))
    for sig in (b"NAM6", b"NAM4"):
        k = [i for i, (t, _v) in enumerate(subs) if t == sig]
        if k:
            subs[k[0]][1] = f
        else:
            subs.append([sig, f])
    rec.set_subs(subs)


def npc_facts(rec: Record) -> dict:
    """VTCK, the Female flag, the template flags (ACBS: flags u32 at 0, template flags u16 at 14) and NAM6/NAM4."""
    subs = dict((t, v) for t, v in rec.subs())
    acbs = subs.get(b"ACBS", b"")
    fl = lambda sig: struct.unpack("<f", subs[sig])[0] if len(subs.get(sig, b"")) == 4 else None
    return {"vtck": "%08X" % struct.unpack("<I", subs[b"VTCK"])[0] if len(subs.get(b"VTCK", b"")) == 4 else None,
            "female": bool(struct.unpack_from("<I", acbs, 0)[0] & 1) if len(acbs) >= 4 else None,
            "template_flags": struct.unpack_from("<H", acbs, 14)[0] if len(acbs) >= 16 else None,
            "height_min": fl(b"NAM6"), "height_max": fl(b"NAM4")}


def apply(items, patches: list) -> list:
    done = []
    for p in patches:
        op = p["op"]
        if op == "height":
            op_height(find_npc(items, p["npc"]), float(p["value"]))
            done.append("height %s %s" % (p["npc"], p["value"]))
            continue
        rec = find_info(items, p["info"])
        if op == "dnam":
            op_dnam(rec, p["target"])
        elif op == "strip":
            op_strip(rec)
        elif op == "troi":
            op_troi(rec, int(p.get("response", 1)), p["target"])
        elif op == "wem":
            op_wem(rec, int(p.get("response", 1)), p["wem"])
        else:
            raise EsmError("unknown op %s" % op)
        done.append("%s %s %s" % (op, p["info"], p.get("target", p.get("wem", ""))))
    return done


def dump_info(rec: Record) -> list:
    """Text lines: one per subrecord (type, size, and the value of the small FormID or TRDA fields)."""
    lines = ["INFO %s %s" % (rec.fid_hex(), rec.edid())]
    for t, v in rec.subs():
        name = t.decode("latin1")
        if t in (b"DNAM", b"TROI", b"GNAM", b"TPIC", b"ANAM") and len(v) == 4:
            lines.append("  %s %08X" % (name, struct.unpack("<I", v)[0]))
        elif t == b"TRDA" and len(v) >= 8:
            em, wem = struct.unpack_from("<II", v, 0)
            lines.append("  TRDA emotion=%08X wem=%08X size=%d" % (em, wem, len(v)))
        elif t in (b"NAM1", b"EDID"):
            lines.append("  %s %r" % (name, v.rstrip(b"\0").decode("cp1252", "replace")[:80]))
        else:
            lines.append("  %s size=%d" % (name, len(v)))
    return lines


def dump_infos(items, prefix: str = "") -> list:
    out = []
    for r in walk(items):
        if r.sig == b"INFO" and r.edid().startswith(prefix):
            out += dump_info(r)
    return out


def dump_npcs(items, prefix: str = "") -> list:
    """One line per NPC_: 'NPC_ <edid> VTCK <fid> FEMALE <0|1> TEMPLATE_FLAGS <hex> TRAITS <0|1> HEIGHT <min> <max>'."""
    out = []
    for r in walk(items):
        if r.sig == b"NPC_" and r.edid().startswith(prefix):
            f = npc_facts(r)
            tf = f["template_flags"]
            out.append("NPC_ %s VTCK %s FEMALE %d TEMPLATE_FLAGS %s TRAITS %s HEIGHT %s %s" % (
                r.edid(), f["vtck"], 1 if f["female"] else 0, "%04X" % tf if tf is not None else "?",
                "?" if tf is None else (1 if tf & TRAITS else 0), f["height_min"], f["height_max"]))
    return out


def patch_file(src, dst, patches_json) -> list:
    items = load(src)
    patches = json.loads(Path(patches_json).read_text(encoding="utf-8"))["patches"]
    done = apply(items, patches)
    save(items, dst)
    load(dst)  # parses again: every group size and subrecord boundary holds
    return done


def set_global(items, edid: str, value: float) -> float:
    """Set the value (FLTV, a float32) of the GLOB record named edid; returns the old value. Used by wp023_voice.py run
    on the session's copy of the deployed plugin (the harness mode: a 'set' after 'coc' in the startup bat never reached
    the harness on bor b16)."""
    hits = [r for r in walk(items) if r.sig == b"GLOB" and r.edid() == edid]
    if len(hits) != 1:
        raise EsmError("%d GLOB records named %s" % (len(hits), edid))
    subs = hits[0].subs()
    k = [i for i, (t, _v) in enumerate(subs) if t == b"FLTV"]
    if len(k) != 1 or len(subs[k[0]][1]) != 4:
        raise EsmError("GLOB %s has no single 4-byte FLTV" % edid)
    old = struct.unpack("<f", subs[k[0]][1])[0]
    subs[k[0]][1] = struct.pack("<f", float(value))
    hits[0].set_subs(subs)
    return old


def get_global(items, edid: str) -> float:
    for r in walk(items):
        if r.sig == b"GLOB" and r.edid() == edid:
            for t, v in r.subs():
                if t == b"FLTV" and len(v) == 4:
                    return struct.unpack("<f", v)[0]
    raise EsmError("no GLOB %s with a FLTV" % edid)


def verify(items, patches: list, wem_of: dict, speaker_infos=()) -> list:
    """Problems (code, text) of a built-and-patched test plugin: every dnam patch left a DNAM to its target ahead of
    the responses (E_NO_DNAM), every strip left no response (E_RESPONSE_LEFT), every troi left a TROI to its target in
    the response (E_NO_TROI), every other INFO's first TRDA holds the WEM File number of voice-files.csv (E_WEM), and
    every INFO of speaker_infos names a speaker NPC in its ANAM (E_NO_SPEAKER: the CK resolves a response's voice type
    for the FaceFX compiler from it). For every 'height' op (one per speaker NPC): NAM6/NAM4 at the value (E_NO_HEIGHT),
    no Traits template flag (E_TEMPLATE_VOICE: bor b17), the VTCK of the line's voice type (E_VOICE) and the Female flag
    of its sex (E_SEX)."""
    out = []
    stripped = {p["info"] for p in patches if p["op"] == "strip"}
    for p in [x for x in patches if x["op"] == "height"]:
        try:
            f = npc_facts(find_npc(items, p["npc"]))
        except EsmError as e:
            out.append(("E_MISSING", str(e)))
            continue
        if f["height_min"] != float(p["value"]) or f["height_max"] != float(p["value"]):
            out.append(("E_NO_HEIGHT", "%s height %s-%s, want %s" % (p["npc"], f["height_min"], f["height_max"], p["value"])))
        if f["template_flags"] is None or f["template_flags"] & TRAITS:
            out.append(("E_TEMPLATE_VOICE", "%s takes Traits (voice type, sex, height) from its template (template flags %s; bor b17: the CK "
                        "then looked in the template's GenericCrowd voice folders)" % (p["npc"], f["template_flags"])))
        if p.get("voice") and f["vtck"] != p["voice"].upper():
            out.append(("E_VOICE", "%s VTCK %s, want %s" % (p["npc"], f["vtck"], p["voice"])))
        if "female" in p and f["female"] != bool(p["female"]):
            out.append(("E_SEX", "%s Female flag %s, the voice is %s" % (p["npc"], f["female"], "F" if p["female"] else "M")))
    for p in [x for x in patches if x["op"] != "height"]:
        try:
            rec = find_info(items, p["info"])
        except EsmError as e:
            out.append(("E_MISSING", str(e)))
            continue
        subs = rec.subs()
        if p["op"] == "dnam":
            d = [k for k, (t, v) in enumerate(subs) if t == b"DNAM" and v == fid_bytes(p["target"])]
            first_resp = next((k for k, (t, _v) in enumerate(subs) if t == b"TRDA"), len(subs))
            if not d or d[0] > first_resp:
                out.append(("E_NO_DNAM", "%s has no DNAM %s ahead of its responses" % (p["info"], p["target"])))
        elif p["op"] == "strip":
            left = sorted({t.decode() for t, _v in subs if t in RESPONSE_SUBS})
            if left:
                out.append(("E_RESPONSE_LEFT", "%s still holds %s" % (p["info"], ",".join(left))))
        elif p["op"] == "troi":
            starts = response_starts(subs)
            k = int(p.get("response", 1))
            seg = subs[starts[k - 1]:(starts[k] if k < len(starts) else len(subs))] if len(starts) >= k else []
            if not any(t == b"TROI" and v == fid_bytes(p["target"]) for t, v in seg):
                out.append(("E_NO_TROI", "%s response %d has no TROI %s" % (p["info"], k, p["target"])))
    for edid, wem in sorted(wem_of.items()):
        if edid in stripped:
            continue
        try:
            rec = find_info(items, edid)
        except EsmError as e:
            out.append(("E_MISSING", str(e)))
            continue
        trda = [v for t, v in rec.subs() if t == b"TRDA"]
        got = "%08x" % struct.unpack_from("<I", trda[0], 4)[0] if trda and len(trda[0]) >= 8 else None
        if got != wem.lower():
            out.append(("E_WEM", "%s TRDA WEM File %s, voice-files.csv says %s" % (edid, got, wem)))
    for edid in sorted(set(speaker_infos)):
        try:
            rec = find_info(items, edid)
        except EsmError as e:
            out.append(("E_MISSING", str(e)))
            continue
        if not any(t == b"ANAM" and len(v) == 4 and v != b"\0\0\0\0" for t, v in rec.subs()):
            out.append(("E_NO_SPEAKER", "%s names no speaker NPC (ANAM)" % edid))
    return out


def main(argv=None) -> int:
    import argparse
    import csv
    import sys
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import wp023_spec as spec
    ap = argparse.ArgumentParser(description="WP-023 test-plugin INFO patch and check (no game data needed)")
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("patch")
    p.add_argument("--in", dest="src", required=True), p.add_argument("--out", required=True)
    p.add_argument("--patches", default=str(spec.PROTO / "patches.json"))
    v = sub.add_parser("verify")
    v.add_argument("--plugin", required=True), v.add_argument("--patches", default=str(spec.PROTO / "patches.json"))
    v.add_argument("--must-flag", help="positive control: these codes (comma list) must all be reported")
    d = sub.add_parser("dump")
    d.add_argument("--plugin", required=True)
    m = sub.add_parser("setmode", help="write the harness mode Global into a copy (what wp023_voice.py run does)")
    m.add_argument("--plugin", required=True), m.add_argument("--value", type=float, required=True)
    a = ap.parse_args(argv)
    if a.cmd == "setmode":
        items = load(a.plugin)
        old = set_global(items, "SkTr_P023_G_Mode", a.value)
        save(items, a.plugin)
        print("MODE SET %s -> %s" % (old, get_global(load(a.plugin), "SkTr_P023_G_Mode")))
        return 0
    if a.cmd == "patch":
        Path(a.out).parent.mkdir(parents=True, exist_ok=True)
        done = patch_file(a.src, a.out, a.patches)
        print("PATCH OK ops=%d" % len(done))
        return 0
    items = load(a.plugin)
    if a.cmd == "dump":
        print("\n".join(dump_infos(items, "SkTr_P023_") + dump_npcs(items, "SkTr_P023_")))
        return 0
    patches = json.loads(Path(a.patches).read_text(encoding="utf-8"))["patches"]
    with open(spec.VOICE_FILES, "r", encoding="utf-8", newline="") as fh:
        rows = list(csv.DictReader(fh))
    name = lambda r: "SkTr_P023_I99_LipFail" if r["line_key"] == spec.LIPFAIL["line_key"] else spec.info_edid(int(r["n"]), r["variant"])
    wem_of = {name(r): r["wem_file"] for r in rows}
    speaker_infos = [name(r) for r in rows if not r["voice_type"].startswith("playervoice")]
    probs = verify(items, patches, wem_of, speaker_infos)
    for c, t in probs:
        print("%s %s" % (c, t))
    if a.must_flag:
        want = [c for c in a.must_flag.split(",") if c]
        miss = [c for c in want if not any(c == x for x, _t in probs)]
        if miss:
            print("FAIL: control not flagged: " + ",".join(miss))
            return 1
        print("PATCH CONTROL FLAGGED " + ",".join(want))
        return 0
    if probs:
        return 1
    print("PATCHED PLUGIN OK infos=%d patches=%d speakers=%d npcs=%d" % (len(wem_of), len(patches), len(speaker_infos),
                                                                         sum(1 for p in patches if p["op"] == "height")))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
