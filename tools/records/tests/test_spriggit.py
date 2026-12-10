import os
import struct
import sys
import unittest
from pathlib import Path

from _helpers import HERE, tmpdir
from recordslib import esp, spriggit

def rec(sig, fid, body):
    return sig + struct.pack("<IIIIHH", len(body), 0, fid, 0, 0, 0) + body


def group(label, recs):
    body = b"".join(recs)
    return b"GRUP" + struct.pack("<I", 24 + len(body)) + label + struct.pack("<IIHH", 0, 0, 0, 0) + body


FAKE = [sys.executable, str(HERE / "fake_spriggit.py")]


class Spriggit(unittest.TestCase):
    def setUp(self):
        self.d = tmpdir()
        self.plugin = self.d / "SkipTracer.esm"
        self.plugin.write_bytes(esp.synth_plugin(masters=["Starfield.esm"], flags=0x401, records=group(b"KYWD", [rec(b"KYWD", 0x01000801, b"EDID\4\0Bbb\0"),
                                                                   rec(b"KYWD", 0x01000800, b"EDID\4\0Aaa\0")])))
        os.environ.pop("FAKE_SPRIGGIT_MODE", None)

    def tearDown(self):
        os.environ.pop("FAKE_SPRIGGIT_MODE", None)

    def run_(self, **kw):
        return spriggit.run(FAKE, self.plugin, self.d / "work", self.d / "Data", "0.41.0", "Spriggit.Yaml.Starfield", **kw)

    def test_good(self):
        rep = self.run_()
        self.assertEqual(rep["files"], 2)
        self.assertTrue(rep["byteIdentical"])
        self.assertTrue((self.d / "work" / "spriggit-log.txt").is_file())

    def test_drift(self):
        os.environ["FAKE_SPRIGGIT_MODE"] = "drift"
        with self.assertRaises(spriggit.SpriggitError) as cm:
            self.run_()
        self.assertEqual(cm.exception.code, "E_ROUNDTRIP_DIFF")

    def test_corrupt(self):
        # a changed byte inside a record keeps the record list, so the YAML compare catches it
        os.environ["FAKE_SPRIGGIT_MODE"] = "corrupt"
        with self.assertRaises(spriggit.SpriggitError) as cm:
            self.run_()
        self.assertEqual(cm.exception.code, "E_ROUNDTRIP_DIFF")

    def test_truncate(self):
        os.environ["FAKE_SPRIGGIT_MODE"] = "truncate"
        with self.assertRaises(spriggit.SpriggitError) as cm:
            self.run_()
        self.assertEqual(cm.exception.code, "E_ROUNDTRIP_BYTES")

    def test_reorder_passes(self):
        # bor finding F3: Spriggit 0.41 returns records in EditorID order; same records, not same bytes
        os.environ["FAKE_SPRIGGIT_MODE"] = "reorder"
        rep = self.run_()
        self.assertFalse(rep["byteIdentical"])

    def test_exit_code(self):
        os.environ["FAKE_SPRIGGIT_MODE"] = "fail"
        with self.assertRaises(spriggit.SpriggitError) as cm:
            self.run_()
        self.assertEqual(cm.exception.code, "E_SPRIGGIT_EXIT")

    def test_compare_and_update(self):
        committed = self.d / "plugin" / "SkipTracer"
        rep = self.run_(compare=committed)
        self.assertTrue(rep["exportDiff"])  # nothing committed yet: every file differs
        self.run_(compare=committed, update=True)
        self.assertEqual(self.run_(compare=committed)["exportDiff"], [])

    def test_commands_match_p5(self):
        cmds = spriggit.commands(["Spriggit.CLI.exe"], Path("in/SkipTracer.esm"), Path("w"), "D", "0.41.0", "Spriggit.Yaml.Starfield")
        self.assertEqual([n for n, _ in cmds], ["serialize-1", "deserialize-1", "serialize-2"])
        for _, c in cmds:
            self.assertEqual(c[c.index("-p") + 1], "Spriggit.Yaml.Starfield")
            self.assertEqual(c[c.index("-v") + 1], "0.41.0")
        self.assertEqual(cmds[0][1][cmds[0][1].index("-g") + 1], "Starfield")
        self.assertEqual(Path(cmds[1][1][cmds[1][1].index("-o") + 1]).name, "SkipTracer.esm")


if __name__ == "__main__":
    unittest.main()
