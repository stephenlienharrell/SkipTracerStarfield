"""Cloud unit tests of the pure parts of wp019_runs.py (no game, no MO2)."""
import re
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wp019_runs as w  # noqa: E402


class Args(unittest.TestCase):
    def test_game_args_load_the_save_and_enable_the_test_mod_for_the_session_only(self):
        args = w.game_args(Path("out"), "SkTr-dev", "WP019-SHIP", False)
        self.assertEqual(args[0], "run")
        self.assertIn("load WP019-SHIP", args)
        self.assertEqual(args[args.index("--mod") + 1], "SkTr-Proto-WP019")
        self.assertEqual(args[args.index("--plugin") + 1], "SkTr_Proto_WP019.esm")
        self.assertEqual(args[args.index("--user-log") + 1], "SkTr_Harness019")
        self.assertNotIn("SkTr_Proto_WP019_PCM.esm", args)
        self.assertIn("Papyrus:bEnableLogging=1", args)
        self.assertGreaterEqual(float(args[args.index("--timeout") + 1]), 1200 + 180 + 1800)

    def test_with_pcm_adds_the_ck_plugin(self):
        args = w.game_args(Path("out"), "SkTr-dev", "WP019-SHIP", True, "two")
        mods = [args[i + 1] for i, a in enumerate(args) if a == "--mod"]
        plugins = [args[i + 1] for i, a in enumerate(args) if a == "--plugin"]
        self.assertEqual(mods, ["SkTr-Proto-WP019", "SkTr-Proto-WP019-PCM"])
        self.assertEqual(plugins, ["SkTr_Proto_WP019.esm", "SkTr_Proto_WP019_PCM.esm"])
        self.assertEqual(args[args.index("--id") + 1], "wp019-cruise-two")

    def test_save_name_is_refused_when_it_could_break_the_bat(self):
        for bad in ("", "a b", "x\nqqq", "a;b"):
            with self.assertRaises(SystemExit):
                w.game_args(Path("out"), "SkTr-dev", bad, False)

    def test_compile_never_release(self):
        for psc in w.SCRIPTS:
            args = w.compile_args({"papyrusFlags": "Starfield_Papyrus_Flags.flg"}, psc, Path("o"), [Path("a")])
            self.assertNotIn("-release", " ".join(args).lower())
            self.assertNotIn("-final", " ".join(args).lower())
            self.assertEqual(args[0], psc.name)

    def test_build_is_frozen_without_game_data(self):
        cmd = w.records_cmd(Path("o"))
        self.assertIn("--frozen", cmd)
        self.assertEqual(cmd[cmd.index("--data") + 1], "none")

    def test_done_matches_the_harness_line(self):
        self.assertTrue(re.search(w.DONE_RE, "[t] SKTR|DONE|H019|cruise=yes exit=layer arrival=yes reentry=yes landings=0 pcm=no"))
        psc = w.HARNESS_PSC.read_text(encoding="utf-8")
        self.assertIn('"SKTR|DONE|H019|cruise="', psc)
        self.assertIn('LogName = "SkTr_Harness019"', psc)
        self.assertIn('PcmPlugin = "%s"' % w.PCM_PLUGIN, psc)

    def test_scripts_never_print_the_fail_word(self):
        for psc in w.SCRIPTS:
            strings = re.findall(r'"([^"]*)"', psc.read_text(encoding="utf-8"))
            self.assertFalse([s for s in strings if re.search(r"\bFAIL\b", s, re.I)], psc.name)

    def test_find_pcm_plugin_prefers_overwrite_then_mod(self):
        with tempfile.TemporaryDirectory() as d:
            ow, mod = Path(d) / "overwrite", Path(d) / "mod"
            ow.mkdir()
            mod.mkdir()
            self.assertIsNone(w.find_pcm_plugin(ow, mod))
            (mod / w.PCM_PLUGIN).write_bytes(b"TES4")
            self.assertEqual(w.find_pcm_plugin(ow, mod), mod / w.PCM_PLUGIN)
            (ow / w.PCM_PLUGIN).write_bytes(b"TES4")
            self.assertEqual(w.find_pcm_plugin(ow, mod), ow / w.PCM_PLUGIN)


class Redact(unittest.TestCase):
    def test_user_folder_and_login_name(self):
        import os
        old = os.environ.get("USERNAME")
        os.environ["USERNAME"] = "Alexandra"
        try:
            out = w.redact("C:\\Users\\Alexandra\\AppData x C:/Users/Alexandra/y owner Alexandra; Alexandrasson")
            self.assertNotIn("Alexandra\\", out)
            self.assertNotIn("Users/Alexandra", out)
            self.assertIn("owner USER;", out)
            self.assertIn("Alexandrasson", out)
        finally:
            if old is None:
                os.environ.pop("USERNAME", None)
            else:
                os.environ["USERNAME"] = old


if __name__ == "__main__":
    unittest.main()
