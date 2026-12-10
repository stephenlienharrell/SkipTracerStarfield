"""Cloud tests of wp005_runs.py (leaf-wp-005.1): pure helpers and the session chain with a fake sktr_game runner.
Run: python -m unittest discover -s tests/gates/WP-005/bor -t tests/gates/WP-005/bor"""

import json
import os
import re
import shutil
import sys
import tempfile
import time
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import wp005_runs as wp  # noqa: E402


class Helpers(unittest.TestCase):
    def test_lock_ids_match_lock(self):
        ids = json.loads((wp.REPO / "plugin" / "records" / "formids.lock.json").read_text(encoding="utf-8"))["ids"]
        got = wp.lock_ids()
        self.assertEqual(got["CoreFormId"], int(ids["SkTr_Core"]["formId"], 16))
        self.assertEqual(got["DebugModeFormId"], int(ids["SkTr_G_DebugMode"]["formId"], 16))

    def test_variant_spec_sets_every_session_value(self):
        t = wp.HARNESS_SPEC.read_text(encoding="utf-8")
        s = wp.BY_ID["quitb"]
        out = wp.variant_spec(t, s, "request")
        self.assertIn('{name: Mode, type: string, value: "CHECK_SETDEBUG_SAVE"}', out)
        self.assertIn('{name: SaveName, type: string, value: "SkTr005_debug"}', out)
        self.assertIn('{name: SessionId, type: string, value: "quitb"}', out)
        self.assertIn('{name: SaveMethod, type: string, value: "request"}', out)
        self.assertIn("{name: GiveHomeShip, type: bool, value: false}", out)
        self.assertIn("{name: ReadyTimeout, type: float, value: 300.0}", out)
        # only property values changed: same lines, same order
        self.assertEqual(len(t.splitlines()), len(out.splitlines()))

    def test_variant_spec_plans(self):
        # every variant is a valid spec for the generator with the frozen harness lock
        import subprocess
        tmp = Path(tempfile.mkdtemp())
        try:
            for s in wp.SESSIONS:
                d = tmp / s.id
                d.mkdir()
                (d / "h.yaml").write_text(wp.variant_spec(wp.HARNESS_SPEC.read_text(encoding="utf-8"), s), encoding="utf-8")
                r = subprocess.run([sys.executable, str(wp.REPO / "tools" / "records" / "sktr_records.py"), "--config",
                                    str(wp.HARNESS_CONFIG), "plan", "--frozen", "--specs", str(d), "--out", str(d / "plan.json")],
                                   cwd=str(wp.REPO), capture_output=True, text=True)
                self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
                plan = json.loads((d / "plan.json").read_text(encoding="utf-8"))
                props = {p["name"]: p["value"] for p in plan["records"][0]["scripts"][0]["properties"]}
                self.assertEqual(props["Mode"], s.mode)
                self.assertEqual(props["SessionId"], s.id)
                self.assertIs(props["GiveHomeShip"], s.give_ship)
                self.assertEqual(props["HomeShipQuestId"], 0x174A2)
                self.assertEqual(plan["records"][0]["formId"], "000800")
        finally:
            shutil.rmtree(tmp)

    def test_give_ship_only_on_coc_starts(self):
        # a coc start has no home ship (it skips MQ101): the harness gives one there and nowhere else
        given = sorted(s.id for s in wp.SESSIONS if s.give_ship)
        self.assertEqual(given, ["flagsrel", "scratch", "vanilla"])
        t = wp.HARNESS_SPEC.read_text(encoding="utf-8")
        self.assertIn("{name: GiveHomeShip, type: bool, value: true}", wp.variant_spec(t, wp.BY_ID["vanilla"]))
        self.assertIn("{name: GiveHomeShip, type: bool, value: false}", wp.variant_spec(t, wp.BY_ID["midsave"]))
        self.assertIn("{name: GiveHomeShip, type: bool, value: false}", wp.variant_spec(t, wp.BY_ID["newgame"]))

    def test_base_save_fallback_bat(self):
        self.assertEqual(wp.bat_lines(wp.BY_ID["vanilla"], {}, "Save12_Stephen"), ["load Save12_Stephen"])
        # only the vanilla session changes
        self.assertEqual(wp.bat_lines(wp.BY_ID["scratch"], {}, "Save12_Stephen"), ["coc NewAtlantisSpaceport"])

    def test_variant_spec_refuses_missing_property(self):
        with self.assertRaises(ValueError):
            wp.variant_spec("records: []\n", wp.BY_ID["scratch"])

    def test_bat_lines(self):
        self.assertEqual(wp.bat_lines(wp.BY_ID["scratch"], {}), ["coc NewAtlantisSpaceport"])
        st = {"sessions": {"vanilla": {"save_stem": "SkTr005_vanilla"}}}
        self.assertEqual(wp.bat_lines(wp.BY_ID["midsave"], st), ["load SkTr005_vanilla"])
        with self.assertRaises(RuntimeError):
            wp.bat_lines(wp.BY_ID["reload1"], st)

    def test_chain(self):
        self.assertEqual(wp.chain(), ["vanilla", "scratch", "midsave", "reload1", "reload2", "reload3", "reload4",
                                      "reload5", "quitb", "shot", "flagsrel"])
        self.assertEqual(wp.chain(from_="reload5"), ["reload5", "quitb", "shot", "flagsrel"])
        self.assertEqual(wp.chain(only=["journal"]), ["journal"])
        with self.assertRaises(ValueError):
            wp.chain(only=["nope"])

    def test_chain_loads_follow_saves(self):
        made = set()
        for sid in wp.chain():
            s = wp.BY_ID[sid]
            if s.start.startswith("load:"):
                self.assertIn(s.start.split(":", 1)[1], made, sid)
            if s.save:
                made.add(sid)

    def test_game_args(self):
        args = wp.game_args(wp.BY_ID["vanilla"], Path("out"), "SkTr-dev", ["coc X"])
        self.assertIn("SkTr_Harness005.esm", args)
        self.assertNotIn("SkipTracer.esm", args)
        args = wp.game_args(wp.BY_ID["midsave"], Path("out"), "SkTr-dev", ["load Y"])
        self.assertIn("SkipTracer.esm", args)
        self.assertIn("Papyrus:bEnableTrace=1", args)
        self.assertEqual(args[args.index("--user-log") + 1], "SkTr_Harness005")

    def test_find_save(self):
        tmp = Path(tempfile.mkdtemp())
        try:
            old = tmp / "Save1_old.sfs"
            old.write_text("x")
            os.utime(old, (time.time() - 3600, time.time() - 3600))
            since = time.time()
            a = tmp / "Save2_SkTr005_mid.sfs"
            a.write_text("x")
            b = tmp / "Autosave3.sfs"
            b.write_text("x")
            os.utime(b, (since + 5, since + 5))
            self.assertEqual(wp.find_save(tmp, "SkTr005_mid", since), a)
            self.assertEqual(wp.find_save(tmp, "other", since), b)
            self.assertIsNone(wp.find_save(tmp / "none", "x", since))
        finally:
            shutil.rmtree(tmp)

    def test_active_conflicts(self):
        self.assertEqual(wp.active_conflicts(["# x", "*SkipTracer.esm", "SkTr_Harness005.esm"]), [])
        self.assertEqual(wp.active_conflicts(["*SkTr_Harness005.esm"]), ["SkTr_Harness005.esm"])


class Chain(unittest.TestCase):
    """The whole default chain with a fake game: each fake session writes the harness's save and a Papyrus log."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.env = {k: os.environ.get(k) for k in ("SKTR_DEV_ROOT", "SKTR_MYGAMES")}
        os.environ["SKTR_DEV_ROOT"] = str(self.tmp / "dev")
        os.environ["SKTR_MYGAMES"] = str(self.tmp / "mygames")
        self.ev = wp.EVIDENCE
        wp.EVIDENCE = self.tmp / "evidence"
        for s in wp.SESSIONS:
            v = self.tmp / "dev" / "scratch" / "WP005" / "variants" / s.id / "out"
            v.mkdir(parents=True)
            (v / wp.HARNESS_PLUGIN).write_text("variant " + s.id)
        rel = self.tmp / "dev" / "scratch" / "WP005" / "pex" / "release" / "SkTr"
        rel.mkdir(parents=True)
        (rel / "Log.pex").write_text("release log")
        core = self.tmp / "dev" / "MO2" / "mods" / wp.CORE_MOD / "Scripts" / "SkTr"
        core.mkdir(parents=True)
        (core / "Log.pex").write_text("dev log")
        (self.tmp / "dev" / "MO2" / "mods" / wp.HARNESS_MOD).mkdir(parents=True)
        (self.tmp / "dev" / "MO2" / "profiles" / "SkTr-dev" / "saves").mkdir(parents=True)
        self.plugins = self.tmp / "dev" / "MO2" / "profiles" / "SkTr-dev" / "plugins.txt"
        self.plugins.write_text("# This file was automatically generated by Mod Organizer.\r\n*SkipTracer.esm\r\n", encoding="utf-8")
        (self.tmp / "mygames" / "Logs" / "Script").mkdir(parents=True)
        self.calls = []

    def tearDown(self):
        wp.EVIDENCE = self.ev
        for k, v in self.env.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
        shutil.rmtree(self.tmp)

    def fake(self, cmd, s, out):
        self.calls.append((s.id, cmd))
        harness = (self.tmp / "dev" / "MO2" / "mods" / wp.HARNESS_MOD / wp.HARNESS_PLUGIN).read_text()
        self.assertEqual(harness, "variant " + s.id)
        active = "*SkipTracer.esm" in self.plugins.read_text(encoding="utf-8").splitlines()
        self.assertEqual(active, s.core, s.id)
        logpex = (self.tmp / "dev" / "MO2" / "mods" / wp.CORE_MOD / "Scripts" / "SkTr" / "Log.pex").read_text()
        self.assertEqual(logpex, "release log" if s.release else "dev log")
        if s.save:
            (self.tmp / "dev" / "MO2" / "profiles" / "SkTr-dev" / "saves" / ("Save9_%s.sfs" % s.save)).write_text("s")
        (self.tmp / "mygames" / "Logs" / "Script" / "Papyrus.0.log").write_text("[10:00:00] session %s\n" % s.id)
        return 0

    def test_default_chain(self):
        class A:
            profile, only, from_, keep_going = "SkTr-dev", None, None, False
        self.assertEqual(wp.cmd_run(A(), runner=self.fake), 0)
        self.assertEqual([c[0] for c in self.calls], wp.chain())
        state = json.loads((self.tmp / "evidence" / "runs.json").read_text())
        self.assertEqual(state["sessions"]["midsave"]["save_stem"], "Save9_SkTr005_mid")
        bat = dict((sid, cmd[cmd.index("--bat-line") + 1]) for sid, cmd in self.calls)
        self.assertEqual(bat["reload3"], "load Save9_SkTr005_mid")
        self.assertEqual(bat["quitb"], "load Save9_SkTr005_quit")
        self.assertEqual(bat["shot"], "load Save9_SkTr005_debug")
        self.assertTrue(state["sessions"]["flagsrel"]["release"])
        self.assertIn("session reload2", (self.tmp / "evidence" / "sessions" / "reload2" / "papyrus.log").read_text())
        self.assertIn("*SkipTracer.esm", self.plugins.read_text(encoding="utf-8").splitlines())
        self.assertTrue(state["sessions"]["vanilla"]["plugins_restored"])
        # the dev Log.pex is back after the release session
        self.assertEqual((self.tmp / "dev" / "MO2" / "mods" / wp.CORE_MOD / "Scripts" / "SkTr" / "Log.pex").read_text(), "dev log")

    def test_base_save_chain(self):
        class A:
            profile, only, from_, keep_going, base_save = "SkTr-dev", "vanilla,midsave", None, False, "Save3_Own"
        self.assertEqual(wp.cmd_run(A(), runner=self.fake), 0)
        bat = dict((sid, cmd[cmd.index("--bat-line") + 1]) for sid, cmd in self.calls)
        self.assertEqual(bat["vanilla"], "load Save3_Own")
        self.assertEqual(bat["midsave"], "load Save9_SkTr005_vanilla")
        state = json.loads((self.tmp / "evidence" / "runs.json").read_text())
        self.assertTrue(state["sessions"]["vanilla"]["give_home_ship"])
        self.assertFalse(state["sessions"]["midsave"]["give_home_ship"])

    def test_missing_save_stops_the_chain(self):
        class A:
            profile, only, from_, keep_going = "SkTr-dev", "vanilla,scratch", None, False

        def nosave(cmd, s, out):
            self.calls.append((s.id, cmd))
            return 0
        self.assertEqual(wp.cmd_run(A(), runner=nosave), 8)
        self.assertEqual([c[0] for c in self.calls], ["vanilla"])


class HarnessSource(unittest.TestCase):
    def test_harness_properties_match_spec(self):
        psc = wp.HARNESS_PSC.read_text(encoding="utf-8")
        props = sorted(re.findall(r"^\w+ Property (\w+)", psc, re.M))
        spec = re.findall(r"\{name: (\w+), type:", wp.HARNESS_SPEC.read_text(encoding="utf-8"))
        self.assertEqual(spec, sorted(spec), "spec properties in name order (PE-3)")
        self.assertEqual(props, spec)

    def test_modes_handled(self):
        psc = wp.HARNESS_PSC.read_text(encoding="utf-8")
        for m in set(s.mode for s in wp.SESSIONS):
            if m not in ("CHECK", "CHECK_SAVE", "FIRST"):
                self.assertIn('"%s"' % m, psc, m)


if __name__ == "__main__":
    unittest.main()
