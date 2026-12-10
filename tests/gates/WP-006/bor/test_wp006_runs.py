"""Cloud tests of wp006_runs.py (leaf-wp-006.1): pure helpers, the variant specs and the harness-line check.
Run: python -m unittest discover -s tests/gates/WP-006/bor -t tests/gates/WP-006/bor"""

import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import wp006_runs as wp  # noqa: E402


class Helpers(unittest.TestCase):
    def test_lock_ids_match_lock(self):
        ids = json.loads((wp.REPO / "plugin" / "records" / "formids.lock.json").read_text(encoding="utf-8"))["ids"]
        got = wp.lock_ids()
        for prop, edid in wp.LOCK_PROPS.items():
            self.assertEqual(got[prop], int(ids[edid]["formId"], 16), prop)
        self.assertEqual(got["cells"]["SkTr_TestCell"], int(ids["SkTr_TestCell"]["formId"], 16))
        self.assertEqual(got["cells"]["SkTr_HoldingCell"], int(ids["SkTr_HoldingCell"]["formId"], 16))

    def test_variant_spec_sets_every_session_value(self):
        t = wp.HARNESS_SPEC.read_text(encoding="utf-8")
        lock = wp.lock_ids()
        out = wp.variant_spec(t, wp.BY_ID["holding"])
        self.assertIn('{name: Mode, type: string, value: "CELL"}', out)
        self.assertIn('{name: SessionId, type: string, value: "holding"}', out)
        self.assertIn("{name: TargetCellFormId, type: int, value: %d}" % lock["cells"]["SkTr_HoldingCell"], out)
        self.assertIn("{name: DebugCmdFormId, type: int, value: %d}" % lock["DebugCmdFormId"], out)
        self.assertEqual(len(t.splitlines()), len(out.splitlines()))

    def test_variant_spec_refuses_a_missing_property(self):
        t = wp.HARNESS_SPEC.read_text(encoding="utf-8").replace("{name: SessionId,", "{name: SessionIdX,")
        with self.assertRaises(ValueError):
            wp.variant_spec(t, wp.BY_ID["cell"])

    def test_variant_spec_plans(self):
        tmp = Path(tempfile.mkdtemp())
        try:
            for s in wp.SESSIONS:
                d = tmp / s.id
                d.mkdir()
                (d / "h.yaml").write_text(wp.variant_spec(wp.HARNESS_SPEC.read_text(encoding="utf-8"), s), encoding="utf-8")
                r = subprocess.run([sys.executable, str(wp.REPO / "tools" / "records" / "sktr_records.py"), "--config",
                                    str(wp.HARNESS_CONFIG), "plan", "--frozen", "--specs", str(d), "--out", str(d / "plan.json")],
                                   cwd=str(wp.REPO), capture_output=True, text=True, encoding="utf-8")
                self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
                plan = json.loads((d / "plan.json").read_text(encoding="utf-8"))
                self.assertEqual(plan["masters"], ["Starfield.esm"])
                props = {p["name"]: p["value"] for p in plan["records"][0]["scripts"][0]["properties"]}
                self.assertEqual(props["Mode"], s.mode)
                self.assertEqual(props["HomeShipQuestId"], 0x174A2)
        finally:
            shutil.rmtree(tmp)

    def test_chain_and_bat(self):
        self.assertEqual(wp.chain(), ["cell", "holding", "refuse", "verbs"])
        self.assertEqual(wp.chain(only=["hold"]), ["hold"])
        self.assertEqual(wp.chain(from_="refuse"), ["refuse", "verbs"])
        with self.assertRaises(ValueError):
            wp.chain(only=["nope"])
        self.assertEqual(wp.bat_lines(wp.BY_ID["holding"]), ["coc SkTr_HoldingCell"])
        args = wp.game_args(wp.BY_ID["verbs"], Path("x"), "SkTr-dev")
        self.assertIn("coc SkTr_TestCell", args)
        self.assertEqual(args.count("--plugin"), 2)


LOG_OK = """[16:36:51] Papyrus log opened (PC-64)
[16:37:29] SkTr_Harness006 SKTR|H006|START session=cell mode=Cell
[16:37:29] SkTr_Harness006 SKTR|H006|cell-form|PASS id=2562
[16:37:29] SkTr_Harness006 SKTR|H006|coc-cell|PASS in=x want=x
[16:37:29] SkTr_Harness006 SKTR|H006|coc-3d|PASS
[16:37:34] SkTr_Harness006 SKTR|H006|coc-floor|PASS z0=0.1 z1=0.1
[16:37:34] SkTr_Harness006 SKTR|DONE|H006|mode=Cell pass=4 fail=0
"""


class HarnessLines(unittest.TestCase):
    def test_good_session(self):
        self.assertEqual(wp.check_harness(LOG_OK, "CELL", wp.WANT_ITEMS["CELL"]), [])

    def test_failed_item_and_missing_done(self):
        bad = LOG_OK.replace("coc-floor|PASS", "coc-floor|FAIL").replace("fail=0", "fail=1")
        probs = wp.check_harness(bad, "CELL", wp.WANT_ITEMS["CELL"])
        self.assertTrue(any("coc-floor" in p for p in probs))
        self.assertTrue(any("fail=1" in p for p in probs))
        cut = "\n".join(LOG_OK.splitlines()[:-1])
        self.assertIn("no SKTR|DONE|H006 line (the run did not finish)", wp.check_harness(cut, "CELL", []))

    def test_wrong_mode(self):
        self.assertTrue(wp.check_harness(LOG_OK, "VERBS", []))

    def test_check_command(self):
        tmp = Path(tempfile.mkdtemp())
        try:
            log = tmp / "papyrus.log"
            log.write_text(LOG_OK, encoding="utf-8")
            self.assertEqual(wp.main(["check", "cell", "--log", str(log)]), 0)
            self.assertEqual(wp.main(["check", "verbs", "--log", str(log)]), 1)
        finally:
            shutil.rmtree(tmp)


if __name__ == "__main__":
    unittest.main()
