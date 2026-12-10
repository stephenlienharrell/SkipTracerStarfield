import json
import subprocess
import sys
import unittest

from _helpers import EXAMPLES, FIXTURES, HERE, RECORDS, tmpdir, write_spec
from recordslib import esp

CLI = [sys.executable, str(RECORDS / "sktr_records.py")]


def run(*args):
    return subprocess.run(CLI + [str(a) for a in args], capture_output=True, text=True)


class Cli(unittest.TestCase):
    def test_plan_writes_lock_then_frozen_passes(self):
        d = tmpdir()
        lock, out = d / "formids.lock.json", d / "plan.json"
        r = run("plan", "--specs", EXAMPLES, "--lock", lock, "--out", out)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("PLAN OK", r.stdout)
        self.assertTrue(lock.is_file())
        r2 = run("plan", "--specs", EXAMPLES, "--lock", lock, "--out", d / "plan2.json", "--frozen")
        self.assertEqual(r2.returncode, 0, r2.stdout)
        self.assertEqual(out.read_bytes(), (d / "plan2.json").read_bytes())

    def test_plan_errors_exit_1(self):
        d = tmpdir()
        write_spec(d / "s", "a.json", [{"kind": "Global", "editorId": "NoPrefix"}])
        r = run("plan", "--specs", d / "s", "--lock", d / "l.json", "--out", d / "p.json")
        self.assertEqual(r.returncode, 1)
        self.assertTrue(r.stdout.startswith("E_PREFIX"))

    def test_verify(self):
        good = run("verify", "--plan", FIXTURES / "verify" / "plan.json", "--dump", FIXTURES / "verify" / "dump-good.json")
        self.assertEqual(good.returncode, 0, good.stdout)
        bad = run("verify", "--plan", FIXTURES / "verify" / "plan.json", "--dump", FIXTURES / "verify" / "dump-missing-vmad-prop.json")
        self.assertEqual(bad.returncode, 1)
        self.assertIn("E_FIELD_MISSING", bad.stdout)

    def test_convert_and_header(self):
        d = tmpdir()
        (d / "SkipTracer.esp").write_bytes(esp.synth_plugin(masters=["Starfield.esm", "SFBGS003.esm"]))
        r = run("convert", "--in", d / "SkipTracer.esp", "--out", d / "SkipTracer.esm")
        self.assertEqual(r.returncode, 0, r.stdout)
        h = run("header", "--plugin", d / "SkipTracer.esm")
        self.assertEqual(h.returncode, 0, h.stdout)
        info = json.loads(h.stdout.split(" ", 2)[2])
        self.assertEqual(info["masters"], ["Starfield.esm", "SFBGS003.esm"])
        h2 = run("header", "--plugin", d / "SkipTracer.esp")
        self.assertEqual(h2.returncode, 0, h2.stdout)

    def test_fragments(self):
        d = tmpdir()
        r = run("fragments", "--plan", FIXTURES / "verify" / "plan.json", "--out", d)
        self.assertEqual(r.returncode, 0, r.stdout)
        self.assertEqual(len(list(d.rglob("*.psc"))), 1)

    def test_spriggit_with_fake(self):
        d = tmpdir()
        (d / "SkipTracer.esm").write_bytes(esp.synth_plugin(masters=["Starfield.esm"], flags=0x401))
        cli = f"{sys.executable}|{HERE / 'fake_spriggit.py'}"
        r = run("spriggit", "--plugin", d / "SkipTracer.esm", "--work", d / "w", "--cli", cli, "--data", d)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("SPRIGGIT OK", r.stdout)


class Fixtures(unittest.TestCase):
    def test_committed_fixtures_current(self):
        r = subprocess.run([sys.executable, str(HERE / "make_fixtures.py"), "--check"], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


if __name__ == "__main__":
    unittest.main()
