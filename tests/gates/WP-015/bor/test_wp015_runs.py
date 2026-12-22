"""Cloud unit tests of the pure parts of wp015_runs.py (no game, no MO2, no .NET)."""
import json
import os
import re
import sys
import tempfile
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wp015_runs as w  # noqa: E402

PSC = w.HARNESS_PSC.read_text(encoding="utf-8")


class Args(unittest.TestCase):
    def test_session_enables_the_test_mods_and_never_lists_the_companion(self):
        args = w.game_args(Path("out"), "SkTr-dev", "ships", 1, "coc NewAtlantisSpaceport")
        self.assertEqual(args[0], "run")
        mods = [args[i + 1] for i, x in enumerate(args) if x == "--mod"]
        plugins = [args[i + 1] for i, x in enumerate(args) if x == "--plugin"]
        self.assertEqual(mods, ["SkTr-Proto-WP015", "SkTr-Proto-WP015-Mode"])
        # b26: the committed plan has fullCellVariants true, so the dev-only plugin C is on too
        self.assertEqual(plugins, ["SkTr_Proto_WP015.esm", "SkTr_Proto_WP015_Ships.esm", "SkTr_Proto_WP015_FullCell.esm", "SkTr_Proto_WP015_Mode.esm"])
        self.assertNotIn("BlueprintShips-SkTr_Proto_WP015.esm", args)
        self.assertEqual(args[args.index("--user-log") + 1], "SkTr_Harness015")
        self.assertEqual(args[args.index("--bat-line") + 1], "coc NewAtlantisSpaceport")
        self.assertIn("Papyrus:bEnableLogging=1", args)

    def test_full_cell_plugin_only_with_the_plan_option(self):
        # b26: plugin C is built, deployed and enabled only with "fullCellVariants": true (control: false or absent)
        on = {"fullCellVariants": True, "plugins": {"A": {}, "B": {}, "C": {}}}
        self.assertEqual(w.ship_files(on), ["SkTr_Proto_WP015_Ships.esm", "BlueprintShips-SkTr_Proto_WP015.esm", "SkTr_Proto_WP015_FullCell.esm"])
        self.assertIn("SkTr_Proto_WP015_FullCell.esm", w.session_plugins(on))
        for off in ({"fullCellVariants": False, "plugins": {"C": {}}}, {"plugins": {"C": {}}}):
            self.assertEqual(w.ship_files(off), ["SkTr_Proto_WP015_Ships.esm", "BlueprintShips-SkTr_Proto_WP015.esm"])
            self.assertEqual(w.session_plugins(off), ["SkTr_Proto_WP015.esm", "SkTr_Proto_WP015_Ships.esm", "SkTr_Proto_WP015_Mode.esm"])

    def test_first_line_is_coc_except_long_which_loads_the_given_save(self):
        self.assertEqual(w.first_bat_line("soak", None), "coc NewAtlantisSpaceport")
        self.assertEqual(w.first_bat_line("long", "LONG-1"), "load LONG-1")
        with self.assertRaises(SystemExit):
            w.first_bat_line("long", None)

    def test_compile_never_release(self):
        args = w.compile_args({"papyrusFlags": "Starfield_Papyrus_Flags.flg"}, Path("o"), [Path("a"), Path("b")])
        self.assertNotIn("-release", " ".join(args).lower())
        self.assertNotIn("-final", " ".join(args).lower())
        self.assertEqual(args[0], "SkTr_Proto015_Harness.psc")

    def test_proto_build_is_frozen_without_game_data(self):
        cmd = w.records_cmd(Path("o"))
        self.assertIn("--frozen", cmd)
        self.assertEqual(cmd[cmd.index("--data") + 1], "none")
        self.assertTrue(str(cmd[cmd.index("--config") + 1]).endswith("records.config.json"))

    def test_ship_tool_command_names_the_plan(self):
        cmd = w.ship_tool_cmd("mode", "--value", "4", "--out", "x")
        self.assertIn("--project", cmd)
        self.assertEqual(cmd[cmd.index("--") + 1], "mode")
        self.assertTrue(cmd[cmd.index("--plan") + 1].endswith("ships.plan.json"))


class Harness(unittest.TestCase):
    def test_program_numbers_equal_the_harness(self):
        for name, (number, _, _) in w.PROGRAMS.items():
            const = {"ships": "P_SHIPS", "dock": "P_DOCK", "guard": "P_GUARD", "soak": "P_SOAK", "control": "P_CONTROL",
                     "g60": "P_G60", "g61": "P_G61", "hail": "P_HAIL", "long": "P_LONG"}[name]
            self.assertRegex(PSC, r"Int Property %s = %d AutoReadOnly" % (const, number))

    def test_session_counts_equal_the_harness_tuning(self):
        self.assertRegex(PSC, r"Int Property SoakBlocks = %d " % w.PROGRAMS["soak"][1])
        self.assertRegex(PSC, r"Int Property G60Rounds = %d " % w.PROGRAMS["g60"][1])
        self.assertEqual(w.PROGRAMS["control"][1], w.PROGRAMS["soak"][1])

    def test_done_and_save_names_match_the_harness(self):
        self.assertTrue(re.search(w.DONE_RE, "[t] SKTR|DONE|H015|program=soak session=1 next=wp015-soak-next1"))
        self.assertIn('"SKTR|DONE|H015|program="', PSC)
        self.assertIn('LogName = "SkTr_Harness015"', PSC)
        self.assertIn('"wp015-" + name + "-next" + iBlock', PSC)
        self.assertIn('"wp015-" + asName + "-b" + aiBlock + "-m" + i', PSC)

    def test_harness_never_prints_the_fail_word(self):
        strings = re.findall(r'"([^"]*)"', PSC)
        self.assertFalse([s for s in strings if re.search(r"\bFAIL\b", s, re.I)])


class Chain(unittest.TestCase):
    def test_next_save_from_the_done_line(self):
        log = "[1] SKTR|H015|START when=start session=1\n[2] SKTR|DONE|H015|program=soak session=1 next=wp015-soak-next1\n"
        self.assertEqual(w.next_save(log, "soak"), "wp015-soak-next1")
        self.assertIsNone(w.next_save(log.replace("wp015-soak-next1", "end"), "soak"))
        self.assertIsNone(w.next_save("[1] SKTR|H015|START when=start session=1\n", "soak"))
        self.assertIsNone(w.next_save(log, "g60"))


class Sizes(unittest.TestCase):
    def test_median_of_three_per_block_and_newest_match(self):
        with tempfile.TemporaryDirectory() as d:
            folder = Path(d)
            for b, base in ((1, 1000), (5, 1600)):
                for i, extra in zip((1, 2, 3), (0, 50, 10)):
                    (folder / ("wp015-soak-b%d-m%d.sfs" % (b, i))).write_bytes(b"x" * (base + extra))
            old = folder / "Save12_wp015-soak-b1-m2.sfs"
            old.write_bytes(b"x" * 5)
            os.utime(old, (time.time() - 1000, time.time() - 1000))
            t = w.size_table(folder, {"soak": range(1, 6), "control": range(1, 6)})
            self.assertEqual(t["soak"]["b1"]["median"], 1010)
            self.assertEqual(t["soak"]["b5"]["median"], 1610)
            self.assertNotIn("b2", t["soak"])
            self.assertNotIn("control", t)
            json.dumps(t)


class Redact(unittest.TestCase):
    def test_user_folder_and_login_name(self):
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
                del os.environ["USERNAME"]
            else:
                os.environ["USERNAME"] = old


if __name__ == "__main__":
    unittest.main()
