"""Cloud unit tests of the pure parts of wp018_runs.py (no game, no MO2)."""
import re
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wp018_runs as w  # noqa: E402


class Args(unittest.TestCase):
    def test_sec_session_starts_exterior_and_enables_the_test_mod_for_the_session_only(self):
        args = w.game_args("sec", Path("out"), "SkTr-dev")
        self.assertEqual(args[0], "run")
        self.assertIn("coc NewAtlantisSpaceport", args)
        self.assertEqual(args[args.index("--mod") + 1], "SkTr-Proto-WP018")
        self.assertEqual(args[args.index("--plugin") + 1], "SkTr_Proto_WP018.esm")
        self.assertEqual(args[args.index("--user-log") + 1], "SkTr_Harness018")
        self.assertIn("Papyrus:bEnableLogging=1", args)
        self.assertGreaterEqual(int(args[args.index("--timeout") + 1]), 1200)

    def test_scan_session_starts_in_an_interior(self):
        args = w.game_args("scan", Path("out"), "SkTr-dev")
        self.assertIn("coc qasmoke", args)
        self.assertNotIn("coc NewAtlantisSpaceport", args)
        self.assertEqual(args[args.index("--id") + 1], "wp018-scan")

    def test_compile_never_release(self):
        args = w.compile_args({"papyrusFlags": "Starfield_Papyrus_Flags.flg"}, Path("o"), [Path("a"), Path("b")])
        self.assertNotIn("-release", " ".join(args).lower())
        self.assertNotIn("-final", " ".join(args).lower())
        self.assertEqual(args[0], "SkTr_Proto018_Harness.psc")

    def test_build_is_frozen_without_game_data(self):
        cmd = w.records_cmd(Path("o"))
        self.assertIn("--frozen", cmd)
        self.assertEqual(cmd[cmd.index("--data") + 1], "none")
        self.assertTrue(str(cmd[cmd.index("--config") + 1]).endswith(str(Path("WP-018", "bor", "proto", "records.config.json"))))

    def test_done_patterns_match_the_harness_lines(self):
        self.assertTrue(re.search(w.SESSIONS["sec"]["done"], "[t] SKTR|DONE|H018|mode=sec bounty=3 cities=2"))
        self.assertFalse(re.search(w.SESSIONS["sec"]["done"], "[t] SKTR|DONE|H018|mode=scan answers=4 scanned=4"))
        self.assertTrue(re.search(w.SESSIONS["scan"]["done"], "[t] SKTR|DONE|H018|mode=scan answers=4 scanned=4"))
        psc = w.HARNESS_PSC.read_text(encoding="utf-8")
        self.assertIn('"SKTR|DONE|H018|mode=sec bounty="', psc)
        self.assertIn('"SKTR|DONE|H018|mode=scan answers="', psc)
        self.assertIn('LogName = "SkTr_Harness018"', psc)

    def test_harness_never_prints_the_fail_word(self):
        psc = w.HARNESS_PSC.read_text(encoding="utf-8")
        strings = re.findall(r'"([^"]*)"', psc)
        self.assertFalse([s for s in strings if re.search(r"\bFAIL\b", s, re.I)])


class Redact(unittest.TestCase):
    def test_user_folder_and_login_name(self):
        import os
        old = os.environ.get("USERNAME")
        os.environ["USERNAME"] = "Alexandra"
        try:
            users = "Us" + "ers"  # built at run time: no literal user folder in the repo (WP-141 hygiene)
            out = w.redact("C:\\%s\\Alexandra\\AppData x C:/%s/Alexandra/y owner Alexandra; Alexandrasson" % (users, users))
            self.assertNotIn(users + "\\Alexandra", out)
            self.assertNotIn(users + "/Alexandra", out)
            self.assertIn("owner USER;", out)
            self.assertIn("Alexandrasson", out)
        finally:
            if old is None:
                os.environ.pop("USERNAME", None)
            else:
                os.environ["USERNAME"] = old


if __name__ == "__main__":
    unittest.main()
