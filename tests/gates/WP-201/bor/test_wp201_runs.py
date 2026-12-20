"""Cloud unit tests of the pure parts of wp201_runs.py (no game, no MO2)."""
import re
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wp201_runs as w  # noqa: E402


class Args(unittest.TestCase):
    def test_game_args_enable_the_test_mod_for_the_session_only(self):
        args = w.game_args(Path("out"), "SkTr-dev")
        self.assertEqual(args[0], "run")
        self.assertIn("coc NewAtlantisSpaceport", args)
        self.assertEqual(args[args.index("--mod") + 1], "SkTr-Proto-WP201")
        self.assertEqual(args[args.index("--plugin") + 1], "SkTr_Proto_WP201.esm")
        self.assertEqual(args[args.index("--user-log") + 1], "SkTr_Harness201")
        self.assertIn("Papyrus:bEnableLogging=1", args)
        self.assertGreaterEqual(int(args[args.index("--timeout") + 1]), 1800)

    def test_compile_never_release(self):
        for s in w.scripts():
            args = w.compile_args({"papyrusFlags": "Starfield_Papyrus_Flags.flg"}, s, Path("o"), [Path("a"), Path("b")])
            self.assertNotIn("-release", " ".join(args).lower())
            self.assertNotIn("-final", " ".join(args).lower())
            self.assertEqual(args[0], s)

    def test_scripts_are_the_harness_the_quest_script_and_every_committed_fragment(self):
        s = w.scripts()
        self.assertEqual(s[:2], ["SkTr_Proto201_Harness.psc", "SkTr_Proto201_Life.psc"])
        frags = [x for x in s if x.startswith("Fragments\\Quests\\QF_SkTr_Proto201_")]
        self.assertEqual(len(frags), 4)
        for f in frags:
            self.assertTrue((w.PROTO_DIR / f.replace("\\", "/")).is_file(), f)
        self.assertEqual(w.pex_rel(frags[0]), frags[0].replace("\\", "/")[:-4] + ".pex")

    def test_find_pex_keeps_or_finds_the_namespace_path(self):
        with tempfile.TemporaryDirectory() as d:
            out = Path(d)
            nested = out / "Fragments" / "Quests" / "QF_SkTr_Proto201_X_00001603.pex"
            nested.parent.mkdir(parents=True)
            nested.write_bytes(b"x")
            self.assertEqual(w.find_pex(out, "Fragments\\Quests\\QF_SkTr_Proto201_X_00001603.psc"), nested)
            flat = out / "SkTr_Proto201_Life.pex"
            flat.write_bytes(b"y")
            self.assertEqual(w.find_pex(out, "SkTr_Proto201_Life.psc"), flat)

    def test_build_is_frozen_without_game_data(self):
        cmd = w.records_cmd(Path("o"))
        self.assertIn("--frozen", cmd)
        self.assertEqual(cmd[cmd.index("--data") + 1], "none")
        self.assertTrue(str(cmd[cmd.index("--config") + 1]).endswith("records.config.json"))

    def test_done_matches_the_harness_line(self):
        self.assertTrue(re.search(w.DONE_RE, "[t] SKTR|DONE|H201|raw=50 routine=50 quick=20 pair=20 forced=4 pings=280 cycles=50"))
        psc = (w.PROTO_DIR / "SkTr_Proto201_Harness.psc").read_text(encoding="utf-8")
        self.assertIn('"SKTR|DONE|H201|raw="', psc)
        self.assertIn('LogName = "SkTr_Harness201"', psc)

    def test_scripts_never_print_the_fail_word(self):
        for name in ("SkTr_Proto201_Harness.psc", "SkTr_Proto201_Life.psc"):
            psc = (w.PROTO_DIR / name).read_text(encoding="utf-8")
            strings = re.findall(r'"([^"]*)"', psc)
            self.assertFalse([s for s in strings if re.search(r"fail", s, re.I)], name)


class Redact(unittest.TestCase):
    def test_user_folder_and_login_name(self):
        import os
        old = os.environ.get("USERNAME")
        os.environ["USERNAME"] = "Alexandra"
        try:
            raw = "C:\\Users\\Alexandra\\AppData x C:/Users/Alexandra/y owner Alexandra; Alexandrasson"
            out = w.redact(raw)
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
