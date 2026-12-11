"""FID change: the medium FormID encoding (own records FD01xxxx), the byte-level re-encode check, the refusal of a
flag-only convert of a work file with records, the .esm dump rekey and the Spriggit step's encoding-blind compare."""
import os
import struct
import sys
import unittest
import zlib

from _helpers import HERE, tmpdir
from recordslib import esp, spriggit, verify

MASTERS = ["Starfield.esm", "SFBGS003.esm"]
MEDIUM = ["SFBGS003.esm"]


def rec(sig, fid, body, flags=0):
    return sig + struct.pack("<IIIIHH", len(body), flags, fid, 0, 0, 0) + body


def group(label, children, gtype=0):
    body = b"".join(children)
    lab = label if isinstance(label, bytes) else struct.pack("<I", label)
    return b"GRUP" + struct.pack("<I", 24 + len(body)) + lab + struct.pack("<iHHHH", gtype, 0, 0, 0, 0) + body


def pair(own_esp=0x01000000, own_esm=0xFD010000, compressed=False, tweak=None, masters=None):
    """The same synthetic plugin twice: a work .esp (own index 01) and the .esm (own FD01), built from one spec.

    Records: a GLOB, a QUST with a reference to an own GLOB, a Starfield.esm keyword and a SFBGS003.esm keyword, a
    DIAL under the quest's children group (type 10, label = quest FormID) and an INFO under the topic's children
    group (type 7, label = topic FormID) that points back at the quest; optionally the quest compressed."""
    def build(own, flags):
        o = lambda n: own | n  # noqa: E731
        qbody = b"EDID\x0c\x00SkTr_Quest\x00" + b"KWDA\x0c\x00" + struct.pack("<III", o(0x800), 0x00012345, 0xFD0008AB)
        if compressed:
            qrec = rec(b"QUST", o(0x801), struct.pack("<I", len(qbody)) + zlib.compress(qbody), flags=esp.FLAG_COMPRESSED)
        else:
            qrec = rec(b"QUST", o(0x801), qbody)
        info = rec(b"INFO", o(0x803), b"QSTI\x04\x00" + struct.pack("<I", o(0x801)))
        dial = rec(b"DIAL", o(0x802), b"EDID\x0a\x00SkTr_Dial\x00")
        groups = [group(b"GLOB", [rec(b"GLOB", o(0x800), b"FLTV\x04\x00\x00\x00\x80\x3f")]),
                  group(b"QUST", [qrec, group(o(0x801), [dial, group(o(0x802), [info], 7)], 10)])]
        return esp.synth_plugin(masters or MASTERS, flags=flags, records=b"".join(groups))
    a = build(own_esp, 0)
    b = bytearray(build(own_esm, 0x401))
    if tweak:
        tweak(b)
    return a, bytes(b)


class Encoding(unittest.TestCase):
    def test_classify(self):
        enc = esp.encoding(MASTERS, MEDIUM, True)
        self.assertEqual(enc["ownLabel"], "FD01xxxx")
        want = {0x00012345: "full", 0xFD0008AB: "medium", 0xFD010800: "own", 0xFD01FFFF: "own", 0x01000800: "invalid",
                0x02000800: "invalid", 0xFD020800: "invalid", 0xFE000800: "invalid"}
        for fid, kind in want.items():
            self.assertEqual(esp.classify(fid, enc)[0], kind, hex(fid))
        self.assertEqual(esp.own_form_id(enc, 0x819), 0xFD010819)  # the SF1Edit "should be FD010819" example

    def test_full_plugin_and_companion(self):
        work = esp.encoding(MASTERS, MEDIUM, False)
        self.assertEqual(esp.classify(0x01000800, work)[0], "own")
        self.assertEqual(esp.classify(0xFD010800, work)[0], "invalid")
        comp = esp.encoding(MASTERS + ["SkipTracer.esm"], MEDIUM + ["SkipTracer.esm"], True)
        self.assertEqual(esp.own_form_id(comp, 0x800), 0xFD020800)
        self.assertEqual(esp.classify(0xFD010800, comp)[:2], ("medium", "SkipTracer.esm"))

    def test_canonical_matches_xedit_fixed_formid(self):
        enc = esp.encoding(MASTERS, MEDIUM, True)
        self.assertEqual(esp.canonical(0xFD010800, enc), esp.canonical(0x01000800, enc))
        self.assertEqual(esp.canonical(0xFD0008AB, enc), ("SFBGS003.esm", 0x8AB))
        self.assertEqual(esp.canonical(0x00012345, enc), ("Starfield.esm", 0x12345))


class Reencode(unittest.TestCase):
    def test_good_pair(self):
        a, b = pair()
        rep = esp.check_reencode(a, b, MEDIUM)
        self.assertEqual(rep["records"], 4)
        self.assertEqual(rep["own"], 4)
        self.assertEqual(rep["ownPrefix"], "FD01xxxx")
        self.assertEqual(rep["reencodedHeaders"], 4)
        self.assertEqual(rep["reencodedGroupLabels"], 2)
        self.assertEqual(rep["reencodedFieldIds"], 2)  # the quest's own keyword, the INFO's quest link
        self.assertEqual(rep["flagsAfter"], "0x401")

    def test_no_medium_master_gives_fd00(self):
        # the examples plugin of WP-141 H5 lists only Starfield.esm: own records FD00xxxx, only the top byte changes
        a, b = pair(own_esm=0xFD000000, masters=["Starfield.esm"])
        rep = esp.check_reencode(a, b, MEDIUM)
        self.assertEqual(rep["ownPrefix"], "FD00xxxx")
        self.assertEqual(rep["reencodedFieldIds"], 2)
        a, b = pair(own_esm=0xFD010000, masters=["Starfield.esm"])
        with self.assertRaises(esp.HeaderError):
            esp.check_reencode(a, b, MEDIUM)

    def test_good_pair_compressed(self):
        a, b = pair(compressed=True)
        self.assertEqual(esp.check_reencode(a, b, MEDIUM)["reencodedFieldIds"], 2)

    def assertFlagged(self, a, b, needle):
        with self.assertRaises(esp.HeaderError) as cm:
            esp.check_reencode(a, b, MEDIUM)
        self.assertEqual(cm.exception.code, "E_REENCODE")
        self.assertIn(needle, str(cm.exception))

    def test_flag_only_convert_is_flagged(self):
        # the old mode-B convert: flags set, own FormIDs left at 01
        a, _ = pair()
        b = bytearray(a)
        struct.pack_into("<I", b, 8, 0x401)
        self.assertFlagged(a, bytes(b), "want FD010800")

    def test_wrong_own_prefix_flagged(self):
        a, b = pair(own_esm=0xFD020000)
        self.assertFlagged(a, b, "want FD010800")

    def test_master_ref_changed_flagged(self):
        a, b = pair()
        i = b.index(struct.pack("<I", 0xFD0008AB))
        self.assertFlagged(a, b[:i] + struct.pack("<I", 0xFD0108AB) + b[i + 4:], "not part of an own FormID")

    def test_other_byte_changed_flagged(self):
        a, b = pair()
        i = b.index(b"\x00\x00\x80\x3f")
        self.assertFlagged(a, b[:i + 3] + b"\x40" + b[i + 4:], "not part of an own FormID")

    def test_field_left_at_01_flagged(self):
        # a field FormID Mutagen did not re-encode (stays 01xxxxxx while the header became FD01)
        a, b = pair()
        i = b.index(b"QSTI") + 6
        self.assertFlagged(a, b[:i] + struct.pack("<I", 0x01000801) + b[i + 4:], "own FormID left in the full style")

    def test_flags_flagged(self):
        a, b = pair()
        b = bytearray(b)
        struct.pack_into("<I", b, 8, 0x481)
        self.assertFlagged(a, bytes(b), "flags 0x0 -> 0x481")

    def test_masters_flagged(self):
        a, _ = pair()
        b = esp.synth_plugin(["Starfield.esm"], flags=0x401, records=a[esp.read_header(a)["headerBytes"]:])
        self.assertFlagged(a, b, "masters")


class Convert(unittest.TestCase):
    def test_flag_only_convert_refuses_records(self):
        d = tmpdir()
        a, _ = pair()
        src = d / "SkipTracer.esp"
        src.write_bytes(a)
        with self.assertRaises(esp.HeaderError) as cm:
            esp.convert(src, d / "SkipTracer.esm", MASTERS)
        self.assertEqual(cm.exception.code, "E_CONVERT_RECORDS")
        self.assertFalse((d / "SkipTracer.esm").exists())

    def test_flag_only_convert_of_an_empty_work_file(self):
        d = tmpdir()
        src = d / "SkipTracer.esp"
        src.write_bytes(esp.synth_plugin(MASTERS, records=group(b"GLOB", [])))
        rep = esp.convert(src, d / "SkipTracer.esm", MASTERS)
        self.assertEqual(rep["flagsAfter"], "0x401")


class Rekey(unittest.TestCase):
    def test_rekey(self):
        dump = {"plugin": "SkipTracer.esm", "records": [{"formId": "000800", "faction": "000809:SkipTracer.esm",
                                                         "race": "2BBC09:Starfield.esm", "kw": ["000807:SkipTracer.esm"]}]}
        got = verify.rekey(dump, "SkipTracer.esm", "SkipTracer.esp")
        self.assertEqual(got["plugin"], "SkipTracer.esp")
        self.assertEqual(got["records"][0]["faction"], "000809:SkipTracer.esp")
        self.assertEqual(got["records"][0]["race"], "2BBC09:Starfield.esm")
        self.assertEqual(got["records"][0]["kw"], ["000807:SkipTracer.esp"])
        self.assertEqual(dump["plugin"], "SkipTracer.esm")  # input untouched


FAKE = [sys.executable, str(HERE / "fake_spriggit.py")]


class EsmCommand(unittest.TestCase):
    """sktr_records.py esm: the C# writer (faked) then the byte-level re-encode check."""

    def run_esm(self, esm_bytes):
        import subprocess
        from _helpers import RECORDS
        d = tmpdir()
        a, _ = pair()
        (d / "SkipTracer.esp").write_bytes(a)
        (d / "source.esm").write_bytes(esm_bytes)
        (d / "plan.json").write_text("{}", encoding="utf-8")
        fake = str(HERE / "fake_dotnet.py")
        if os.name == "nt":
            # Windows cannot run a #! script: a .cmd wrapper runs the fake through this Python (bor, 2026-12-11).
            wrapper = d / "dotnet.cmd"
            wrapper.write_text('@"%s" "%s" %%*\r\n' % (sys.executable, fake), encoding="utf-8")
            fake = str(wrapper)
        env = dict(os.environ, SKTR_DOTNET=fake, FAKE_ESM_SOURCE=str(d / "source.esm"))
        return subprocess.run([sys.executable, str(RECORDS / "sktr_records.py"), "esm", "--plan", str(d / "plan.json"),
                               "--in", str(d / "SkipTracer.esp"), "--out", str(d / "SkipTracer.esm"), "--data", "none"],
                              capture_output=True, text=True, env=env)

    def test_good(self):
        r = self.run_esm(pair()[1])
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("REENCODE OK", r.stdout)
        self.assertIn('"ownPrefix": "FD01xxxx"', r.stdout)

    def test_flag_only_esm_fails(self):
        a, _ = pair()
        b = bytearray(a)
        struct.pack_into("<I", b, 8, 0x401)
        r = self.run_esm(bytes(b))
        self.assertEqual(r.returncode, 1, r.stdout)
        self.assertIn("E_REENCODE", r.stdout)


class SpriggitEncoding(unittest.TestCase):
    def setUp(self):
        self.d = tmpdir()
        self.plugin = self.d / "SkipTracer.esm"
        self.plugin.write_bytes(pair()[1])
        os.environ.pop("FAKE_SPRIGGIT_MODE", None)

    def tearDown(self):
        os.environ.pop("FAKE_SPRIGGIT_MODE", None)

    def run_(self):
        return spriggit.run(FAKE, self.plugin, self.d / "work", self.d / "Data", "0.41.0", "Spriggit.Yaml.Starfield",
                            medium_masters=MEDIUM)

    def test_rebuilt_01_encoding_is_the_same_records(self):
        os.environ["FAKE_SPRIGGIT_MODE"] = "medium01"
        rep = self.run_()
        self.assertFalse(rep["byteIdentical"])
        self.assertFalse(rep["sameFormIdEncoding"])

    def test_wrong_object_id_still_caught(self):
        os.environ["FAKE_SPRIGGIT_MODE"] = "medium01bad"
        with self.assertRaises(spriggit.SpriggitError) as cm:
            self.run_()
        self.assertEqual(cm.exception.code, "E_ROUNDTRIP_BYTES")

    def test_good_keeps_encoding(self):
        rep = self.run_()
        self.assertTrue(rep["byteIdentical"])
        self.assertTrue(rep["sameFormIdEncoding"])


if __name__ == "__main__":
    unittest.main()
