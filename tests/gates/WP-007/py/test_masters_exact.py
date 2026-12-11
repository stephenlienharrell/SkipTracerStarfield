"""PE-6 (WP-007): mastersExact in tools/records. Kept outside tools/records/tests so the suite counts other ledgers pin
(leaf-wp-005.1 G-py: records=109) stay as they are. Run: python -m unittest discover -s tests/gates/WP-007/py -t tests/gates/WP-007/py"""

import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
RECORDS = REPO / "tools" / "records"
sys.path.insert(0, str(RECORDS))
from recordslib import esp  # noqa: E402

ALLOWED = ["Starfield.esm", "SFBGS003.esm"]
CLI = [sys.executable, str(RECORDS / "sktr_records.py")]


def run(*args):
    return subprocess.run(CLI + [str(a) for a in args], capture_output=True, text=True)


class MastersExact(unittest.TestCase):
    def setUp(self):
        self.d = Path(tempfile.mkdtemp())

    def tearDown(self):
        shutil.rmtree(self.d)

    def test_exact_accepts_pair(self):
        info = esp.read_header(esp.synth_plugin(masters=ALLOWED, flags=esp.FLAG_MASTER | esp.FLAG_MEDIUM))
        esp.check_header(info, ALLOWED, expect_esm=True, exact=True)

    def test_exact_refuses_one_master(self):
        info = esp.read_header(esp.synth_plugin(masters=["Starfield.esm"], flags=esp.FLAG_MASTER | esp.FLAG_MEDIUM))
        esp.check_header(info, ALLOWED, expect_esm=True)  # the subset rule alone still accepts it
        with self.assertRaises(esp.HeaderError) as cm:
            esp.check_header(info, ALLOWED, expect_esm=True, exact=True)
        self.assertEqual(cm.exception.code, "E_MASTERS_EXACT")

    def test_exact_refuses_no_master(self):
        info = esp.read_header(esp.synth_plugin(masters=[], flags=esp.FLAG_MASTER | esp.FLAG_MEDIUM))
        with self.assertRaises(esp.HeaderError) as cm:
            esp.check_header(info, ALLOWED, expect_esm=True, exact=True)
        self.assertEqual(cm.exception.code, "E_MASTERS_EXACT")

    def test_exact_convert_refuses_one_master(self):
        src = self.d / "SkipTracer.esp"
        src.write_bytes(esp.synth_plugin(masters=["Starfield.esm"]))
        with self.assertRaises(esp.HeaderError) as cm:
            esp.convert(src, src.with_suffix(".esm"), ALLOWED, exact=True)
        self.assertEqual(cm.exception.code, "E_MASTERS_EXACT")
        self.assertFalse(src.with_suffix(".esm").exists())

    def test_cli_config(self):
        """The shipped config has mastersExact; a one-master .esm fails, the same file passes without it."""
        one = self.d / "SkipTracer.esm"
        one.write_bytes(esp.synth_plugin(masters=["Starfield.esm"], flags=0x401))
        h = run("header", "--plugin", one)
        self.assertEqual(h.returncode, 1, h.stdout)
        self.assertIn("E_MASTERS_EXACT", h.stdout)
        cfg = json.loads((RECORDS / "records.config.json").read_text(encoding="utf-8"))
        self.assertIs(cfg["mastersExact"], True)
        cfg.pop("mastersExact")
        (self.d / "cfg.json").write_text(json.dumps(cfg), encoding="utf-8")
        h2 = run("--config", self.d / "cfg.json", "header", "--plugin", one)
        self.assertEqual(h2.returncode, 0, h2.stdout + h2.stderr)
        pair = self.d / "Pair.esm"
        pair.write_bytes(esp.synth_plugin(masters=ALLOWED, flags=0x401))
        self.assertEqual(run("header", "--plugin", pair).returncode, 0)


if __name__ == "__main__":
    unittest.main()
