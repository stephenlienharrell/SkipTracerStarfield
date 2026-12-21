"""WP-006 b21 fix 1: check_reencode and CK navmesh geometry.

On bor (2026-12-20) the build with the CK navmesh carried over stopped with
  E_REENCODE: NAVM at offset 5956: own FormID left in the full style 01000B00 at data offset 2182
although the .esm was right: 000B00 is an own keyword made after the navmesh, and the four bytes 00 0B 00 01 sat inside
the NVNM geometry (vertex/triangle/cover/grid numbers) of the CK-made navmesh, which the old scan searched at any
offset. These tests build a synthetic work .esp / .esm pair with a compressed NAVM whose NVNM geometry holds exactly
those bytes, and check that (a) the pair now passes, (b) the fixture really is the bor case (the old any-offset scan
flags it), and (c) a true unre-encoded FormID is still flagged (test_control_*).

NVNM layout used (READ from the SF1Edit dump of the two WP-006 navmeshes, plugin/dump/SkipTracer.esm/NAVM/, field
names; offsets as in Fallout 4, INFERRED for Starfield version 17): u32 version, u32 PathingCell CRC hash
(0xA5E9A03C), FormID parent world, then the parent cell FormID when the world is null (else i16 grid Y, i16 grid X),
then the geometry arrays (u32 vertex count, vertices of 3 floats + u32, triangles, ...)."""
import struct
import unittest
import zlib

import _helpers  # noqa: F401  (puts tools/records on sys.path)
from recordslib import esp

MASTERS = ["Starfield.esm", "SFBGS003.esm"]
MEDIUM = ["SFBGS003.esm"]
BOR_BYTES = struct.pack("<I", 0x01000B00)  # the four bytes bor's scan matched (00 0B 00 01)
PATHING_CELL = 0xA5E9A03C  # NVNM CRC hash value SF1Edit names PathingCell


def rec(sig, fid, body, flags=0):
    return sig + struct.pack("<IIIIHH", len(body), flags, fid, 0, 0, 0) + body


def sub(typ, data):
    if len(data) > 0xFFFF:
        return b"XXXX" + struct.pack("<HI", 4, len(data)) + typ + struct.pack("<H", 0) + data
    return typ + struct.pack("<H", len(data)) + data


def group(label, children, gtype=0):
    body = b"".join(children)
    lab = label if isinstance(label, bytes) else struct.pack("<I", label)
    return b"GRUP" + struct.pack("<I", 24 + len(body)) + lab + struct.pack("<iHHHH", gtype, 0, 0, 0, 0) + body


def nvnm(world, cell, geometry, magic=PATHING_CELL, grid=(3, -2)):
    head = struct.pack("<III", 17, magic, world)
    head += struct.pack("<I", cell) if not world else struct.pack("<hh", *grid)
    return head + geometry


def geometry(pad=0):
    """Vertex and triangle numbers that hold BOR_BYTES twice, at offsets that are no FormID: one vertex whose x float is
    the bytes 00 0B 00 01 (a tiny denormal-free float 2.35e-38) and a triangle whose edge links read 0x0B00, 0x0100."""
    verts = [(0.375, 3.7249908, 0.058659315), (15.925001, -15.925009, 0.058659315)]
    out = struct.pack("<I", len(verts) + 1)
    for v in verts:
        out += struct.pack("<fffI", *v, 1)
    out += BOR_BYTES + struct.pack("<ffI", 1.5, 0.058659315, 1)
    out += struct.pack("<I", 1) + struct.pack("<hhhhhhfHH", 0, 1, 2, 0x0B00, 0x0100, -1, 3.4028235e38, 0x800, 0)
    out += struct.pack("<II", 0, 0)  # edge links, door links: none (as in both WP-006 navmeshes)
    return out + b"\x7f" * pad


def build(own, flags, navm_cell=None, navm_world=None, magic=PATHING_CELL, pad=0, qust_kw=None):
    """One plugin: an own keyword 000B00 (its full-style bytes are BOR_BYTES), an own cell 000A02, an own world 000A40,
    a QUST that names the keyword, and a compressed NAVM 000A36 under the cell whose NVNM holds geometry().
    navm_cell / navm_world / qust_kw override the FormIDs written into those fields (for the controls)."""
    o = lambda n: own | n  # noqa: E731
    world = o(0xA40) if navm_world is None and navm_cell == "world" else (navm_world or 0)
    cell = 0 if world else (o(0xA02) if navm_cell in (None, "world") else navm_cell)
    raw = sub(b"NVNM", nvnm(world, cell, geometry(pad), magic)) + sub(b"MNAM", b"")
    navm = rec(b"NAVM", o(0xA36), struct.pack("<I", len(raw)) + zlib.compress(raw), flags=esp.FLAG_COMPRESSED)
    qbody = sub(b"EDID", b"SkTr_Q\x00") + sub(b"KWDA", struct.pack("<I", qust_kw if qust_kw is not None else o(0xB00)))
    groups = [group(b"KYWD", [rec(b"KYWD", o(0xB00), sub(b"EDID", b"SkTr_KW_GruntTier1\x00"))]),
              group(b"WRLD", [rec(b"WRLD", o(0xA40), sub(b"EDID", b"SkTr_W\x00"))]),
              group(b"QUST", [rec(b"QUST", o(0x801), qbody)]),
              group(b"CELL", [rec(b"CELL", o(0xA02), sub(b"EDID", b"SkTr_TestCell\x00")),
                              group(o(0xA02), [group(o(0xA02), [navm], 9)], 6)])]
    return esp.synth_plugin(MASTERS, flags=flags, records=b"".join(groups))


def pair(**esm_kw):
    """(.esp, .esm): the .esm re-encoded (own FD01xxxx) except for what esm_kw leaves in the full style."""
    esp_kw = {k: v for k, v in esm_kw.items() if k in ("magic", "pad")}
    if esm_kw.get("navm_cell") == "world":
        esp_kw["navm_cell"] = "world"
    return build(0x01000000, 0, **esp_kw), build(0xFD010000, 0x401, **esm_kw)


def old_any_offset_scan(esm_bytes, words):
    """The check_reencode stale scan as merged at a68793d: every record body, any offset."""
    hits = []
    for item in esp.walk(esm_bytes)["records"]:
        body = item[4] if item[4] is not None else item[3]
        hits += [(item[2][:4], w) for w in words if body.find(w) >= 0]
    return hits


class NavmeshPass(unittest.TestCase):
    def test_pass_geometry_with_own_formid_bytes(self):
        a, b = pair()
        rep = esp.check_reencode(a, b, MEDIUM)
        self.assertEqual(rep["records"], 5)
        self.assertEqual(rep["own"], 5)
        self.assertEqual(rep["navmeshGeometry"], {"parentChecked": 1, "scannedWhole": 0})
        self.assertEqual(rep["reencodedFieldIds"], 2)  # the QUST keyword and the NVNM parent cell
        self.assertEqual(esp.NVNM_MAGIC, PATHING_CELL)

    def test_pass_fixture_is_the_bor_case(self):
        a, b = pair()
        hits = old_any_offset_scan(b, [BOR_BYTES])
        self.assertIn((b"NAVM", BOR_BYTES), hits)  # the old scan would have stopped the build here, as on bor
        self.assertNotIn(BOR_BYTES, b)  # compressed: the bytes are only in the decompressed NVNM, as in the CK file

    def test_pass_world_parent(self):
        a, b = pair(navm_cell="world")
        rep = esp.check_reencode(a, b, MEDIUM)
        self.assertEqual(rep["navmeshGeometry"]["parentChecked"], 1)

    def test_pass_xxxx_sized_nvnm(self):
        a, b = pair(pad=70000)
        rep = esp.check_reencode(a, b, MEDIUM)
        self.assertEqual(rep["navmeshGeometry"], {"parentChecked": 1, "scannedWhole": 0})

    def test_pass_subrecord_walk(self):
        body = sub(b"EDID", b"x\x00") + sub(b"NVNM", b"y" * 70000) + sub(b"MNAM", b"")
        subs = esp.subrecords(body)
        self.assertEqual([s[0] for s in subs], [b"EDID", b"NVNM", b"MNAM"])
        self.assertEqual(len(subs[1][2]), 70000)
        self.assertIsNone(esp.subrecords(b"EDID\x10\x00ab"))  # runs past the body


class NavmeshControls(unittest.TestCase):
    def flagged(self, a, b, needle):
        with self.assertRaises(esp.HeaderError) as cm:
            esp.check_reencode(a, b, MEDIUM)
        self.assertEqual(cm.exception.code, "E_REENCODE")
        self.assertIn(needle, str(cm.exception))
        return str(cm.exception)

    def test_control_parent_cell_left_full(self):
        a, b = pair(navm_cell=0x01000A02)
        msg = self.flagged(a, b, "01000A02")
        self.assertIn("NVNM pathing-cell parent", msg)

    def test_control_parent_world_left_full(self):
        a, b = pair(navm_cell="world", navm_world=0x01000A40)
        self.flagged(a, b, "01000A40 at data offset 14 (NVNM pathing-cell parent)")

    def test_control_unknown_nvnm_layout_scanned_whole(self):
        a, b = pair(magic=0x12345678)
        self.flagged(a, b, "01000B00")

    def test_control_quest_field_left_full_next_to_navm(self):
        a, b = pair(qust_kw=0x01000B00)
        msg = self.flagged(a, b, "QUST at offset")
        self.assertIn("01000B00", msg)

    def test_control_parent_left_full_in_xxxx_nvnm(self):
        a, b = pair(navm_cell=0x01000A02, pad=70000)
        self.flagged(a, b, "NVNM pathing-cell parent")

    def test_control_unparsable_body_scanned_whole(self):
        item = ("REC", 0, b"KYWD" + b"\0" * 20, b"EDID\x40\x00" + BOR_BYTES, None)
        problems = []
        esp.stale_scan(item, {BOR_BYTES}, problems)
        self.assertEqual(len(problems), 1)
        self.assertIn("01000B00", problems[0])


if __name__ == "__main__":
    unittest.main()
