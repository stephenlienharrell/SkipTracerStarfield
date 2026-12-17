"""Cloud unit tests of the pure parts of wp206_runs.py (no game, no MO2)."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wp206_runs as w  # noqa: E402


class Args(unittest.TestCase):
    def test_game_args_enable_the_test_mod_for_the_session_only(self):
        args = w.game_args(Path("out"), "SkTr-dev")
        self.assertEqual(args[0], "run")
        self.assertIn("coc NewAtlantisSpaceport", args)
        self.assertEqual(args[args.index("--mod") + 1], "SkTr-Proto-WP206")
        self.assertEqual(args[args.index("--plugin") + 1], "SkTr_Proto_WP206.esm")
        self.assertEqual(args[args.index("--user-log") + 1], "SkTr_Harness206")
        self.assertIn("Papyrus:bEnableLogging=1", args)

    def test_compile_never_release(self):
        args = w.compile_args({"papyrusFlags": "Starfield_Papyrus_Flags.flg"}, Path("o"), [Path("a"), Path("b")])
        self.assertNotIn("-release", " ".join(args).lower())
        self.assertNotIn("-final", " ".join(args).lower())
        self.assertEqual(args[0], "SkTr_Proto206_Harness.psc")

    def test_build_is_frozen_without_game_data(self):
        cmd = w.records_cmd(Path("o"))
        self.assertIn("--frozen", cmd)
        self.assertEqual(cmd[cmd.index("--data") + 1], "none")
        self.assertTrue(str(cmd[cmd.index("--config") + 1]).endswith("records.config.json"))

    def test_done_matches_the_harness_line(self):
        import re
        self.assertTrue(re.search(w.DONE_RE, "[t] SKTR|DONE|H206|quests=6 aliascount=4"))
        psc = (w.HARNESS_PSC).read_text(encoding="utf-8")
        self.assertIn('"SKTR|DONE|H206|quests="', psc)
        self.assertIn('LogName = "SkTr_Harness206"', psc)

    def test_harness_never_prints_the_fail_word(self):
        import re
        psc = w.HARNESS_PSC.read_text(encoding="utf-8")
        strings = re.findall(r'"([^"]*)"', psc)
        self.assertFalse([s for s in strings if re.search(r"\bFAIL\b", s, re.I)])


class Redact(unittest.TestCase):
    def test_user_folder_and_login_name(self):
        import os
        old = os.environ.get("USERNAME")
        os.environ["USERNAME"] = "Alexandra"
        try:
            raw = "C:\\Users\\Alexandra\\AppData x C:/Users/Alexandra/y {\"p\":\"C:\\\\Users\\\\Alexandra\"} owner Alexandra; Alexandrasson"
            out = w.redact(raw)
            self.assertNotIn("Alexandra\\", out)
            self.assertNotIn("Users/Alexandra", out)
            self.assertIn("owner USER;", out)
            self.assertIn("Alexandrasson", out)
            self.assertEqual(out.count("Users"), 3)
            self.assertEqual(w.redact(out), out)
        finally:
            if old is None:
                os.environ.pop("USERNAME", None)
            else:
                os.environ["USERNAME"] = old


if __name__ == "__main__":
    unittest.main()
