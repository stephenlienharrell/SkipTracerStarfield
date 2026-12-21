"""Cloud tests of wp006_runs.py (leaf-wp-006.1): pure helpers, the variant specs and the harness-line check.
Run: python -m unittest discover -s tests/gates/WP-006/bor -t tests/gates/WP-006/bor"""

import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
if os.environ.get("SKTR_WP006_RUNS_PY"):
    # leaf-fix-b21.1 G6c: run these tests against another copy of the runner (the one merged at a68793d)
    import importlib.util
    _spec = importlib.util.spec_from_file_location("wp006_runs", os.environ["SKTR_WP006_RUNS_PY"])
    wp = importlib.util.module_from_spec(_spec)
    sys.modules["wp006_runs"] = wp
    _spec.loader.exec_module(wp)
else:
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
        self.assertEqual(wp.chain(only=["term"]), ["term"])
        self.assertEqual((wp.BY_ID["term"].mode, wp.BY_ID["term"].manual), ("HOLD", True))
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


def _plugin(path, flags):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"TES4" + (100).to_bytes(4, "little") + flags.to_bytes(4, "little") + b"\0" * 12)


class ConsoleId(unittest.TestCase):
    """setstage needs SkTr_DebugCmd's load-order FormID (WP-006 b10 X7: no runtime EditorIDs)."""

    def test_medium_slot_counts_only_existing_medium_plugins(self):
        flags = {"Starfield.esm": 0x1, "A.esm": 0x401, "Gone.esm": None, "S.esm": 0x101, "B.esm": 0x401,
                 "SkipTracer.esm": 0x401, "After.esm": 0x401}
        order = ["Starfield.esm", "A.esm", "Gone.esm", "S.esm", "B.esm", "SkipTracer.esm", "After.esm"]
        slot, skipped = wp.medium_slot(order, "SkipTracer.esm", flags.get)
        self.assertEqual((slot, skipped), (2, ["Gone.esm"]))
        self.assertEqual(wp.console_id(slot, 0x0A1A), "FD020A1A")
        self.assertEqual(wp.console_id(8, 0x0A1A), "FD080A1A")  # the b10 X7 run's working ID
        with self.assertRaises(ValueError):
            wp.medium_slot(order, "Missing.esm", flags.get)
        with self.assertRaises(ValueError):
            wp.medium_slot(["S.esm"], "S.esm", flags.get)  # a small plugin has no FD ID

    def test_logged_id(self):
        text = ("[01:31:25] SkTr_Harness006 SKTR|H006|NOTE console setstage FD080A1A 20 quest=[SkTr:Test:DebugCmd "
                "<SkTr_DebugCmd (FD080A1A)>]\n")
        self.assertEqual(wp.logged_console_id(text), "FD080A1A")
        self.assertIsNone(wp.logged_console_id("nothing"))

    def test_console_id_command_from_a_profile(self):
        tmp = Path(tempfile.mkdtemp())
        old = os.environ.get("SKTR_DEV_ROOT")
        os.environ["SKTR_DEV_ROOT"] = str(tmp)
        try:
            prof = tmp / "MO2" / "profiles" / "SkTr-dev"
            prof.mkdir(parents=True)
            (prof / "modlist.txt").write_text("# header\n+SkipTracer-work\n+Other\n-Off\n", encoding="utf-8")
            (prof / "plugins.txt").write_text("# header\n*Other.esm\nSkipTracer.esm\n", encoding="utf-8")
            data = tmp / "Stock Game" / "Data"
            _plugin(data / "Starfield.esm", 0x1)
            _plugin(data / "SFBGS003.esm", 0x401)
            _plugin(data / "SFBGS004.esm", 0x401)
            _plugin(data / "BlueprintShips-Starfield.esm", 0x401)
            _plugin(tmp / "MO2" / "mods" / "Other" / "Other.esm", 0x401)
            _plugin(tmp / "MO2" / "mods" / "SkipTracer-work" / "SkipTracer.esm", 0x401)
            _plugin(tmp / "MO2" / "mods" / "Off" / "Hidden.esm", 0x401)
            log = tmp / "user.log"
            want = "FD03%04X" % wp.lock_ids()["DebugCmdFormId"]
            log.write_text("SKTR|H006|NOTE console setstage %s 20 quest=x\n" % want, encoding="utf-8")
            self.assertEqual(wp.main(["console-id", "--profile", "SkTr-dev", "--log", str(log)]), 0)
            log.write_text("SKTR|H006|NOTE console setstage FD090A1A 20 quest=x\n", encoding="utf-8")
            self.assertEqual(wp.main(["console-id", "--profile", "SkTr-dev", "--log", str(log)]), 3)
        finally:
            if old is None:
                os.environ.pop("SKTR_DEV_ROOT", None)
            else:
                os.environ["SKTR_DEV_ROOT"] = old
            shutil.rmtree(tmp)


class Deploy(unittest.TestCase):
    """WP-006 b21 fix 4: deploy removes our own stale archives from SkipTracer-work, nothing else."""

    def test_deploy_removes_only_our_stale_archives(self):
        tmp = Path(tempfile.mkdtemp())
        old_root, old_ev, old_closed = os.environ.get("SKTR_DEV_ROOT"), wp.EVIDENCE, wp.sktr_mo2.require_closed
        os.environ["SKTR_DEV_ROOT"] = str(tmp)
        wp.EVIDENCE = tmp / "evidence"
        wp.sktr_mo2.require_closed = lambda *a, **k: None
        try:
            pex = wp.scratch() / "pex"
            (pex / "dev" / "SkTr").mkdir(parents=True)
            (pex / "dev" / "SkTr" / "Debug.pex").write_bytes(b"new dev pex")
            (pex / "harness").mkdir(parents=True)
            (pex / "harness" / "SkTr_Harness006.pex").write_bytes(b"harness pex")
            esm = tmp / "built" / "SkipTracer.esm"
            esm.parent.mkdir()
            esm.write_bytes(b"TES4 built plugin")
            core = tmp / "MO2" / "mods" / wp.CORE_MOD
            (core / "Scripts" / "SkTr").mkdir(parents=True)
            (core / "Scripts" / "SkTr" / "Debug.pex").write_bytes(b"old loose pex")
            ours = ["SkipTracer - Main.ba2", "skiptracer - textures.BA2"]
            others = ["OtherMod - Main.ba2", "SkipTracer.ba2", "SkipTracer - Main.ba2.bak", "meta.ini"]
            for n in ours + others:
                (core / n).write_bytes(b"x")
            self.assertTrue((core / "SkipTracer - Main.ba2").is_file())  # the stale archive is there before
            self.assertEqual(wp.main(["deploy", "--esm", str(esm)]), 0)
            for n in ours:
                self.assertFalse((core / n).exists(), n + " (our stale archive) is still in " + wp.CORE_MOD)
            for n in others:
                self.assertTrue((core / n).is_file(), n + " was removed")
            self.assertEqual((core / "Scripts" / "SkTr" / "Debug.pex").read_bytes(), b"new dev pex")
            self.assertEqual((core / wp.CORE_PLUGIN).read_bytes(), b"TES4 built plugin")
            rec = json.loads((tmp / "evidence" / "deploy.json").read_text(encoding="utf-8"))
            self.assertEqual(sorted(rec["removed_archives"]), sorted(ours))
        finally:
            wp.EVIDENCE, wp.sktr_mo2.require_closed = old_ev, old_closed
            if old_root is None:
                os.environ.pop("SKTR_DEV_ROOT", None)
            else:
                os.environ["SKTR_DEV_ROOT"] = old_root
            shutil.rmtree(tmp)


if __name__ == "__main__":
    unittest.main()
