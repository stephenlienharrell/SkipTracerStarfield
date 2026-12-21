"""Cloud unit tests of the pure parts of wp011_runs.py (no game, no MO2)."""
import os
import re
import sys
import tempfile
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wp011_runs as w  # noqa: E402


class Args(unittest.TestCase):
    def test_s1_enables_both_plugins_for_the_session_only(self):
        args = w.game_args(Path("out"), "SkTr-dev", "s1")
        self.assertEqual(args[0], "run")
        self.assertIn("coc NewAtlantisSpaceport", args)
        self.assertEqual(args[args.index("--mod") + 1], "SkTr-Proto-WP011")
        plugins = [args[i + 1] for i, x in enumerate(args) if x == "--plugin"]
        self.assertEqual(plugins, ["SkTr_Proto_WP011.esm", "SkTr_Proto_WP011_Auto.esm"])
        self.assertEqual(args[args.index("--user-log") + 1], "SkTr_Harness011")
        self.assertEqual(args[args.index("--done") + 1], w.DONE_S1)
        self.assertIn("Papyrus:bEnableLogging=1", args)

    def test_d_runs_without_the_harness_and_loads_a_save(self):
        args = w.game_args(Path("out"), "SkTr-dev", "d", save="WP011-SHIP", minutes=45)
        plugins = [args[i + 1] for i, x in enumerate(args) if x == "--plugin"]
        self.assertEqual(plugins, ["SkTr_Proto_WP011.esm"])
        self.assertIn("load WP011-SHIP", args)
        self.assertEqual(args[args.index("--timeout") + 1], "2700")
        self.assertEqual(args[args.index("--done") + 1], w.DONE_D)
        self.assertIn("coc NewAtlantisSpaceport", w.game_args(Path("o"), "SkTr-dev", "d"))

    def test_compile_never_release(self):
        args = w.compile_args({"papyrusFlags": "Starfield_Papyrus_Flags.flg"}, w.DEVICE_PSC, Path("o"), [Path("a")])
        self.assertNotIn("-release", " ".join(args).lower())
        self.assertNotIn("-final", " ".join(args).lower())
        self.assertEqual(args[0], "SkTr_Proto011_Device.psc")

    def test_build_is_frozen_with_game_data(self):
        cmd = w.records_cmd(w.PROTO_CONFIG, Path("o"), "D:\\Data")
        self.assertIn("--frozen", cmd)
        self.assertEqual(cmd[cmd.index("--data") + 1], "D:\\Data")
        self.assertTrue(str(cmd[cmd.index("--config") + 1]).endswith(os.path.join("proto", "records.config.json")))

    def test_vanilla_lookup_is_read_only(self):
        args = w.vanilla_args(Path("v.json"), "D:\\Data")
        self.assertEqual(args[0], "vanilla")
        self.assertEqual(args[args.index("--plugin") + 1], "Starfield.esm")

    def test_done_lines_match_the_scripts(self):
        auto = w.AUTO_PSC.read_text(encoding="utf-8")
        dev = w.DEVICE_PSC.read_text(encoding="utf-8")
        self.assertTrue(re.search(w.DONE_S1, "[t] SKTR|DONE|H011|opens=3 closes=3"))
        self.assertTrue(re.search(w.DONE_D, "[t] SKTR|DONE|H011D|opens=3 closes=3"))
        self.assertFalse(re.search(w.DONE_S1, "[t] SKTR|DONE|H011D|opens=3"))
        self.assertIn('"SKTR|DONE|H011|opens="', auto)
        self.assertIn('"SKTR|DONE|H011D|opens="', dev)
        for psc in (auto, dev):
            self.assertIn('LogName = "SkTr_Harness011"', psc)

    def test_scripts_never_print_the_fail_word(self):
        for p in (w.AUTO_PSC, w.DEVICE_PSC):
            strings = re.findall(r'"([^"]*)"', p.read_text(encoding="utf-8"))
            self.assertFalse([s for s in strings if re.search(r"\bFAIL\b", s, re.I)], p.name)


class Shots(unittest.TestCase):
    def test_shot_lines(self):
        text = "[t] SKTR|H011|shot|name=probe-copy-inplace seq=1\n[t] SKTR|H011|open|seq=2\n[t] SKTR|H011|shot|name=city-item_aid seq=3\n"
        self.assertEqual(w.shot_lines(text), ["probe-copy-inplace", "city-item_aid"])

    def test_shot_command_passes_sktr_shot_checks(self):
        import argparse
        import sktr_shot
        cmd = w.shot_cmd("city-item_aid")
        self.assertEqual(Path(cmd[1]).name, "sktr_shot.py")
        ns = argparse.Namespace(id=cmd[2], name=cmd[3], epoch=cmd[cmd.index("--epoch") + 1], build=None,
                                out_root=tempfile.mkdtemp())
        path = sktr_shot.target_path(ns)
        self.assertEqual(path.name, "WP011-city-item_aid.png")
        self.assertEqual(path.parent.name, "E1")
        self.assertIn("--window", cmd)

    def test_watcher_ignores_an_old_log(self):
        d = Path(tempfile.mkdtemp())
        log = d / "u.log"
        log.write_text("SKTR|H011|shot|name=old seq=1\n", encoding="utf-8")
        old = time.time() - 3600
        os.utime(log, (old, old))
        watcher = w.ShotWatcher(log, time.time())
        watcher.step()
        self.assertEqual(watcher.shots, [])
        self.assertEqual(watcher.seen, 0)


class Redact(unittest.TestCase):
    def test_user_folder_and_login_name(self):
        old = os.environ.get("USERNAME")
        os.environ["USERNAME"] = "Alexandra"
        try:
            out = w.redact("C:\\Users\\Alexandra\\AppData x C:/Users/Alexandra/y owner Alexandra; Alexandrasson")
            self.assertNotIn("Alexandra\\", out)
            self.assertNotIn("Users/Alexandra", out)
            self.assertIn("owner USER;", out)
            self.assertIn("Alexandrasson", out)
            self.assertEqual(w.redact(out), out)
        finally:
            if old is None:
                os.environ.pop("USERNAME", None)
            else:
                os.environ["USERNAME"] = old


if __name__ == "__main__":
    unittest.main()
