"""Cloud unit tests of the pure parts of wp014_runs.py (no game, no MO2, no Windows paths)."""
import json
import os
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wp014_runs as w  # noqa: E402

SPEC = (w.HARNESS_DIR / "records" / w.SPEC_NAME).read_text(encoding="utf-8")


class Args(unittest.TestCase):
    def test_game_args_enable_core_and_prototype_for_the_session_only(self):
        args = w.game_args("method-a", Path("out"), "SkTr-dev")
        self.assertEqual(args[0], "run")
        self.assertIn("coc NewAtlantisSpaceport", args)
        mods = [args[i + 1] for i, x in enumerate(args) if x == "--mod"]
        plugins = [args[i + 1] for i, x in enumerate(args) if x == "--plugin"]
        self.assertEqual(mods, ["SkipTracer-work", "SkTr-Proto014"])
        self.assertEqual(plugins, ["SkipTracer.esm", "SkTr_Proto_WP014.esm"])
        self.assertEqual(args[args.index("--user-log") + 1], "SkTr_Proto014")
        self.assertIn("Papyrus:bEnableLogging=1", args)
        self.assertEqual(args[args.index("--id") + 1], "wp014-method-a")

    def test_bat_lines_per_plan(self):
        self.assertEqual(w.bat_line("capture-cell"), "coc SkTr_TestCell")
        self.assertEqual(w.bat_line("load-stale"), "load SkTr_WP014_stale")
        self.assertEqual(w.bat_line("load-fade"), "load SkTr_WP014_fade")
        self.assertEqual(w.bat_line("row", "SHIP-pilot"), "load SHIP-pilot")
        with self.assertRaises(SystemExit):
            w.bat_line("row", "")

    def test_bat_lines_are_only_coc_or_load(self):
        # plan/03 section 8.5: no tgm, no kill of the player, no AI toggles in a defeat line; the bat starts a session only
        for plan in w.PLANS:
            line = w.bat_line(plan, "SomeSave")
            self.assertRegex(line, r"^(coc|load) [A-Za-z0-9_-]+$", plan)
            self.assertNotRegex(line.lower(), r"\b(tgm|tai|tcai|kill|killall|god)\b", plan)

    def test_compile_never_release(self):
        for script in w.SCRIPTS:
            args = w.compile_args({"papyrusFlags": "Starfield_Papyrus_Flags.flg"}, script, Path("o"), [Path("a")])
            joined = " ".join(args).lower()
            self.assertNotIn("-release", joined)
            self.assertNotIn("-final", joined)
            self.assertEqual(args[0], script)

    def test_build_is_frozen_without_game_data(self):
        cmd = w.records_cmd(Path("c.json"), Path("o"))
        self.assertIn("--frozen", cmd)
        self.assertEqual(cmd[cmd.index("--data") + 1], "none")

    def test_done_matches_the_harness_line(self):
        self.assertTrue(re.search(w.DONE_RE, "[t] SKTR|DONE|H014|plan=methods trials=20 defeats=20 captures=20 deaths=0"))
        psc = (w.HARNESS_DIR / "SkTr_Proto014.psc").read_text(encoding="utf-8")
        self.assertIn('"SKTR|DONE|H014|plan="', psc)

    def test_no_fail_literal_in_the_scripts(self):
        for script in w.SCRIPTS:
            text = (w.HARNESS_DIR / script).read_text(encoding="utf-8")
            self.assertIsNone(re.search(r"\bFAIL\b", text), script)


class Variants(unittest.TestCase):
    def test_every_plan_has_a_copy_and_row_one_per_tag(self):
        names = [v[0] for v in w.variants()]
        self.assertEqual(len(names), len(set(names)))
        for plan in w.PLANS:
            if plan != "row":
                self.assertIn(plan, names)
        for tag in w.ROW_TAGS:
            self.assertIn("row-" + tag, names)

    def test_chosen_method_and_row_tag(self):
        self.assertEqual(w.plan_values("capture-planet", "B")["Method"], "B")
        self.assertEqual(w.plan_values("method-a", "B")["Method"], "A")
        self.assertEqual(w.plan_values("row", "A", "menu")["RowTag"], "menu")
        with self.assertRaises(SystemExit):
            w.plan_values("row", "A", "bogus")
        with self.assertRaises(SystemExit):
            w.plan_values("method-a", "C")

    def test_variant_spec_changes_only_the_named_values(self):
        out = w.variant_spec(SPEC, {"Plan": "survival", "Method": "B", "Trials": 7, "RowTag": "zerog"})
        changed = [(a, b) for a, b in zip(SPEC.splitlines(), out.splitlines()) if a != b]
        self.assertEqual(len(changed), 4)
        self.assertIn("{name: Plan, type: string, value: survival}", out)
        self.assertIn("{name: Trials, type: int, value: 7}", out)
        self.assertEqual(len(SPEC.splitlines()), len(out.splitlines()))
        with self.assertRaises(SystemExit):
            w.variant_spec(SPEC, {"Bogus": 1})

    def test_variant_config_points_at_the_copy(self):
        cfg = json.loads(w.HARNESS_CONFIG.read_text(encoding="utf-8"))
        c = w.variant_config(cfg, Path("x") / "records", Path("x") / "out")
        self.assertEqual(c["lockFile"], str(Path("x") / "records" / w.LOCK_NAME))
        self.assertEqual(c["firstFormId"], "000F00")
        self.assertEqual(c["lastFormId"], "000FFF")
        self.assertEqual(list(c["allowedMasters"]), ["Starfield.esm"])

    def test_variant_plans_with_the_frozen_lock(self):
        """One variant planned by the real planner, frozen: no FormID changes."""
        cfg = json.loads(w.HARNESS_CONFIG.read_text(encoding="utf-8"))
        with tempfile.TemporaryDirectory() as d:
            specs = Path(d) / "records"
            specs.mkdir()
            (specs / w.SPEC_NAME).write_text(w.variant_spec(SPEC, w.plan_values("row", "A", "pilot-space")), encoding="utf-8")
            (specs / w.LOCK_NAME).write_bytes((w.HARNESS_DIR / w.LOCK_NAME).read_bytes())
            conf = Path(d) / "c.json"
            conf.write_text(json.dumps(w.variant_config(cfg, specs, Path(d) / "out")), encoding="utf-8")
            r = subprocess.run([sys.executable, str(w.REPO / "tools" / "records" / "sktr_records.py"), "--config", str(conf),
                                "plan", "--frozen", "--no-lock-write", "--out", str(Path(d) / "plan.json")],
                               capture_output=True, text=True)
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            self.assertIn("lockChanged=false", r.stdout)


class Redact(unittest.TestCase):
    def test_user_folder_and_login(self):
        old = os.environ.get("USERNAME")
        os.environ["USERNAME"] = "Zorbanian"
        try:
            sep = "\\"
            t = w.redact("C:" + sep + "Users" + sep + "Zorbanian" + sep + "Saves and Zorbanian ran; C:/Users/USER/x")
        finally:
            if old is None:
                del os.environ["USERNAME"]
            else:
                os.environ["USERNAME"] = old
        self.assertNotIn("Zorbanian", t)
        self.assertIn("C:\\Users\\USER\\Saves", t)


if __name__ == "__main__":
    unittest.main()
