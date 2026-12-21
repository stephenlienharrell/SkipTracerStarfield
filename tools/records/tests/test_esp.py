import struct
import unittest

from _helpers import tmpdir
from recordslib import esp

ALLOWED = ["Starfield.esm", "SFBGS003.esm"]
RECORDS = b"GRUP" + struct.pack("<I", 24) + b"GLOB" + b"\0" * 12  # opaque tail: must survive the convert


class Convert(unittest.TestCase):
    def write(self, name, **kw):
        d = tmpdir()
        p = d / name
        p.write_bytes(esp.synth_plugin(**kw))
        return p

    def test_sets_master_and_medium_only(self):
        src = self.write("SkipTracer.esp", masters=["Starfield.esm"], records=RECORDS)
        rep = esp.convert(src, src.with_suffix(".esm"), ALLOWED)
        before, after = src.read_bytes(), src.with_suffix(".esm").read_bytes()
        self.assertEqual(len(before), len(after))
        self.assertTrue(all(8 <= i < 12 for i in rep["changedOffsets"]))
        info = esp.read_header(after)
        self.assertTrue(info["master"] and info["medium"] and not info["light"])
        self.assertEqual(rep["flagsAfter"], "0x401")
        self.assertTrue(after.endswith(RECORDS))

    def test_keeps_other_flags(self):
        src = self.write("SkipTracer.esp", masters=["Starfield.esm"], flags=esp.FLAG_LOCALIZED)
        rep = esp.convert(src, src.with_suffix(".esm"), ALLOWED)
        self.assertEqual(rep["flagsAfter"], "0x481")

    def test_lower_case_master_passes_header_check(self):
        # wp-017 b23: the game's SFBGS003.esm says "starfield.esm"; the same file for Windows.
        info = esp.read_header(esp.synth_plugin(masters=["starfield.esm", "sfbgs003.esm"], flags=0x401))
        esp.check_header(info, ALLOWED, expect_esm=True, exact=True)

    def test_control_lower_case_other_master_refused(self):
        info = esp.read_header(esp.synth_plugin(masters=["starfield.esm", "blueprintships-starfield.esm"], flags=0x401))
        with self.assertRaises(esp.HeaderError) as cm:
            esp.check_header(info, ALLOWED, expect_esm=True)
        self.assertEqual(cm.exception.code, "E_MASTER_NOT_ALLOWED")
        info = esp.read_header(esp.synth_plugin(masters=["sfbgs003.esm", "starfield.esm"], flags=0x401))
        with self.assertRaises(esp.HeaderError) as cm:
            esp.check_header(info, ALLOWED, expect_esm=True)
        self.assertEqual(cm.exception.code, "E_MASTER_ORDER")

    def test_third_master_refused(self):
        src = self.write("SkipTracer.esp", masters=["Starfield.esm", "sfta01.esm"])
        with self.assertRaises(esp.HeaderError) as cm:
            esp.convert(src, src.with_suffix(".esm"), ALLOWED)
        self.assertEqual(cm.exception.code, "E_MASTER_NOT_ALLOWED")
        self.assertFalse(src.with_suffix(".esm").exists())

    def test_master_order(self):
        info = esp.read_header(esp.synth_plugin(masters=["SFBGS003.esm", "Starfield.esm"]))
        with self.assertRaises(esp.HeaderError) as cm:
            esp.check_header(info, ALLOWED, expect_esm=False)
        self.assertEqual(cm.exception.code, "E_MASTER_ORDER")

    def test_already_master_work_file_refused(self):
        src = self.write("SkipTracer.esp", masters=["Starfield.esm"], flags=esp.FLAG_MASTER)
        with self.assertRaises(esp.HeaderError) as cm:
            esp.convert(src, src.with_suffix(".esm"), ALLOWED)
        self.assertEqual(cm.exception.code, "E_FLAGS")

    def test_light_flag_refused(self):
        info = esp.read_header(esp.synth_plugin(masters=["Starfield.esm"], flags=esp.FLAG_MASTER | esp.FLAG_LIGHT))
        with self.assertRaises(esp.HeaderError):
            esp.check_header(info, ALLOWED, expect_esm=True)

    def test_name_rule(self):
        src = self.write("SkipTracer.esp", masters=["Starfield.esm"])
        with self.assertRaises(esp.HeaderError) as cm:
            esp.convert(src, src.parent / "Other.esm", ALLOWED)
        self.assertEqual(cm.exception.code, "E_CONVERT_NAME")

    def test_header_fields(self):
        info = esp.read_header(esp.synth_plugin(masters=["Starfield.esm", "SFBGS003.esm"], author="A"))
        self.assertEqual(info["masters"], ["Starfield.esm", "SFBGS003.esm"])
        self.assertEqual(info["author"], "A")
        self.assertEqual(info["hedr"]["nextObjectId"], 0x800)

    def test_xxxx_large_subrecord(self):
        def sub(t, body):
            return t.encode() + struct.pack("<H", len(body)) + body
        big = b"x" * 70000
        body = b"XXXX" + struct.pack("<HI", 4, len(big)) + b"ONAM" + struct.pack("<H", 0) + big + sub("MAST", b"Starfield.esm\0")
        data = b"TES4" + struct.pack("<IIIIHH", len(body), 0, 0, 0, 0, 0) + body
        self.assertEqual(esp.read_header(data)["masters"], ["Starfield.esm"])

    def test_not_a_plugin(self):
        with self.assertRaises(esp.HeaderError) as cm:
            esp.read_header(b"GRUP" + b"\0" * 30)
        self.assertEqual(cm.exception.code, "E_NOT_PLUGIN")


if __name__ == "__main__":
    unittest.main()
