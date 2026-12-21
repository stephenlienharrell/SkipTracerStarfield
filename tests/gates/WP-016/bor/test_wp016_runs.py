"""Cloud unit tests of the pure parts of wp016_runs.py (no game, no MO2, no .NET)."""
import os
import re
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wp016_runs as w  # noqa: E402


class Args(unittest.TestCase):
    def test_game_args_enable_the_test_mod_for_the_session_only(self):
        args = w.game_args(Path("out"), "SkTr-dev")
        self.assertEqual(args[0], "run")
        self.assertIn("coc NewAtlantisSpaceport", args)
        self.assertEqual(args[args.index("--mod") + 1], "SkTr-Proto-WP016")
        self.assertEqual(args[args.index("--plugin") + 1], "SkTr_Proto_WP016.esm")
        self.assertEqual(args[args.index("--user-log") + 1], "SkTr_Harness016")
        self.assertEqual(args.count("--mod"), 1)
        self.assertIn("Papyrus:bEnableLogging=1", args)
        self.assertGreaterEqual(int(args[args.index("--timeout") + 1]), 900)

    def test_compile_never_release(self):
        args = w.compile_args({"papyrusFlags": "Starfield_Papyrus_Flags.flg"}, Path("o"), [Path("a"), Path("b")])
        self.assertNotIn("-release", " ".join(args).lower())
        self.assertNotIn("-final", " ".join(args).lower())
        self.assertEqual(args[0], "SkTr_Proto016_Harness.psc")

    def test_generator_is_frozen_without_game_data(self):
        cmd = w.records_cmd(Path("o"))
        self.assertIn("--frozen", cmd)
        self.assertEqual(cmd[cmd.index("--data") + 1], "none")
        self.assertTrue(str(cmd[cmd.index("--config") + 1]).endswith("records.config.json"))

    def test_shiptool_reads_game_data_and_writes_elsewhere(self):
        cmd = w.shiptool_cmd("dotnet", Path("gen") / w.PLUGIN, Path("out"), "D:\\Data", Path("r.json"))
        self.assertEqual(cmd[1], "run")
        self.assertTrue(cmd[cmd.index("--project") + 1].endswith("Proto016Ships.csproj"))
        self.assertEqual(cmd[cmd.index("--data") + 1], "D:\\Data")
        self.assertNotEqual(cmd[cmd.index("--in") + 1], cmd[cmd.index("--out-dir") + 1])
        self.assertTrue(cmd[cmd.index("--spec") + 1].endswith("ships.json"))
        self.assertIn("Release", cmd)

    def test_shiptests_run_the_test_project(self):
        cmd = w.shiptests_cmd("dotnet")
        self.assertEqual(cmd[1], "test")
        self.assertTrue(cmd[2].endswith("Proto016Ships.Tests.csproj"))

    def test_done_matches_the_harness_line(self):
        self.assertTrue(re.search(w.DONE_RE, "[t] SKTR|DONE|H016|ships=5 events=5 menus=0"))
        psc = w.HARNESS_PSC.read_text(encoding="utf-8")
        self.assertIn('"SKTR|DONE|H016|ships="', psc)
        self.assertIn('LogName = "SkTr_Harness016"', psc)

    def test_harness_never_prints_the_fail_word(self):
        psc = w.HARNESS_PSC.read_text(encoding="utf-8")
        strings = re.findall(r'"([^"]*)"', psc)
        self.assertFalse([s for s in strings if re.search(r"\bFAIL\b", s, re.I)])

    def test_test_counts_parses_the_dotnet_summary(self):
        c = w.test_counts("x\nPassed!  - Failed:     0, Passed:     8, Skipped:     0, Total:     8, Duration: 2 s - a.dll\n")
        self.assertEqual(c, {"result": "Passed", "failed": 0, "passed": 8, "skipped": 0, "total": 8})
        self.assertEqual(w.test_counts("no summary"), {})

    def test_source_hash_covers_the_spec(self):
        h1 = w.shiptool_sources_sha256()
        self.assertRegex(h1, r"^[0-9a-f]{64}$")
        self.assertEqual(h1, w.shiptool_sources_sha256())

    def test_game_data_env_wins(self):
        old = os.environ.get("SKTR_GAME_DATA")
        os.environ["SKTR_GAME_DATA"] = "X:\\Data"
        try:
            self.assertEqual(w.game_data(), "X:\\Data")
        finally:
            if old is None:
                del os.environ["SKTR_GAME_DATA"]
            else:
                os.environ["SKTR_GAME_DATA"] = old
        self.assertIn("Stock Game", w.proto_config()["bor"]["gameData"])


class Redact(unittest.TestCase):
    def test_user_folder_and_login_name(self):
        old = os.environ.get("USERNAME")
        name = "Alex" + "andra"
        os.environ["USERNAME"] = name
        try:
            root = "C:" + "\\" + "Users" + "\\"
            raw = root + name + "\\AppData x C:/" + "Users/" + name + "/y owner " + name + "; " + name + "sson"
            out = w.redact(raw)
            self.assertNotIn(name + "\\", out)
            self.assertNotIn("Users/" + name, out)
            self.assertIn("owner USER;", out)
            self.assertIn(name + "sson", out)
            self.assertEqual(w.redact(out), out)
        finally:
            if old is None:
                del os.environ["USERNAME"]
            else:
                os.environ["USERNAME"] = old


if __name__ == "__main__":
    unittest.main()
