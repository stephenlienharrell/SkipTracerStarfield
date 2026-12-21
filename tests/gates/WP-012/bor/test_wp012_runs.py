"""Cloud unit tests of the pure parts of wp012_runs.py (no game, no MO2)."""
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wp012_runs as w  # noqa: E402

PICKS = {"headpart_hdpt": "0ABCDE:Starfield.esm"}
TEMPLATE = w.TEMPLATE.read_text(encoding="utf-8")

LOOKUP = "\n".join([
    "SkTr_Lookup012 report (read-only lookup of Starfield.esm for WP-012)",
    "FILE=Starfield.esm",
    "REC|hdpt|011111|BeardFull01|Facial Hair|Playable|Beards\\BeardFull01.nif",
    "REC|hdpt|1227D4|Human_Male_Jewelry_Bridge_01_M|Misc|Playable|Jewelry\\BridgeM.nif",
    "REC|hdpt|1F7EF3|Human_Female_Jewelry_Bridge_01_F|Misc|Playable|Jewelry\\BridgeF.nif",
    "REC|book|1CCFB0|MS04_LeonSlate2|Leon Voclain - Mantis Revealed|Items\\Slate.nif",
    "REC|csty|178CA4|csCrimsonFleet_LowLevel",
    "REC|glob|000039|GameDaysPassed",
    "LOOKUP012 END hdpt=3 book=1 csty=1 glob=1",
])


class Render(unittest.TestCase):
    def test_session_values_are_written(self):
        out = w.render(TEMPLATE, w.BY_ID["apply"], PICKS)
        self.assertIn("{name: Mode, type: string, value: APPLY}", out)
        self.assertIn('{name: SessionId, type: string, value: "apply"}', out)
        self.assertIn('{name: SaveName, type: string, value: "SkTr012_apply"}', out)
        self.assertIn('value: "0ABCDE:Starfield.esm"', out)
        self.assertNotIn("@", out.replace("@anthropic", ""))

    def test_forty_struct_rows(self):
        out = w.render(TEMPLATE, w.BY_ID["apply"], PICKS)
        self.assertEqual(out.count("{name: Index, type: int, value: "), 40)
        self.assertIn("value: row39}", out)

    def test_v1_keeps_the_added_alias_commented(self):
        out = w.render(TEMPLATE, w.BY_ID["apply"], PICKS)
        self.assertIn("#V2#", out)
        self.assertNotIn("\n      - {id: 1, name: P012_Added", out)

    def test_v2_adds_the_alias(self):
        out = w.render(TEMPLATE, w.BY_ID["aliasv2"], PICKS)
        self.assertNotIn("#V2#", out)
        self.assertIn("\n      - {id: 1, name: P012_Added", out)

    def test_bad_pick_is_refused(self):
        with self.assertRaises(ValueError):
            w.render(TEMPLATE, w.BY_ID["apply"], {"headpart_hdpt": "SkTr_Scar"})

    def test_token_twice_is_refused(self):
        with self.assertRaises(ValueError):
            w.render(TEMPLATE + "\n# @MODE@\n", w.BY_ID["apply"], PICKS)

    def test_eyes_holds_for_the_operator(self):
        out = w.render(TEMPLATE, w.BY_ID["eyes"], PICKS)
        self.assertIn("{name: HoldSeconds, type: float, value: 480.0}", out)


class Lookup(unittest.TestCase):
    def test_pick_is_the_configured_stand_in(self):
        p = w.parse_lookup(LOOKUP)
        self.assertEqual(p["headpart_hdpt"], "1F7EF3:Starfield.esm")
        self.assertEqual(p["headpart_editor_id"], "Human_Female_Jewelry_Bridge_01_F")
        self.assertEqual(p["confirmed"]["glob_000039"], "GameDaysPassed")
        cfg = json.loads(w.HEADPART_CONFIG.read_text(encoding="utf-8"))
        self.assertEqual(w.parse_lookup(LOOKUP, dict(cfg, use="male"))["headpart_hdpt"], "1227D4:Starfield.esm")

    def test_no_end_line_is_refused(self):
        with self.assertRaises(ValueError):
            w.parse_lookup(LOOKUP.replace("LOOKUP012 END", "x"))

    def test_missing_stand_in_is_refused(self):
        for bad in (LOOKUP.replace("REC|hdpt|1F7EF3", "REC|hdpt|1F7EF4"),
                    LOOKUP.replace("Human_Female_Jewelry_Bridge_01_F", "Human_Female_Jewelry_Brow_01_F"),
                    LOOKUP.replace("|Jewelry\\BridgeF.nif", "|"),
                    LOOKUP.replace("Jewelry_Bridge_01_F|Misc|", "Jewelry_Bridge_01_F||")):
            with self.assertRaises(ValueError):
                w.parse_lookup(bad)

    def test_unconfirmed_vanilla_id_is_refused(self):
        with self.assertRaises(ValueError):
            w.parse_lookup(LOOKUP.replace("REC|csty|178CA4", "REC|csty|178CA5"))


class Chain(unittest.TestCase):
    def test_default_chain_leaves_out_the_operator_session(self):
        self.assertEqual(w.chain(), ["apply", "reload", "aged", "aliasv2"])
        self.assertEqual(w.chain(["eyes"]), ["eyes"])
        self.assertEqual(w.chain(from_="aged"), ["aged", "aliasv2"])
        with self.assertRaises(ValueError):
            w.chain(["nope"])

    def test_loads_use_the_recorded_save(self):
        st = {"sessions": {"apply": {"save_stem": "SkTr012_apply"}}}
        self.assertEqual(w.bat_lines(w.BY_ID["apply"], {}), ["coc NewAtlantisSpaceport"])
        self.assertEqual(w.bat_lines(w.BY_ID["reload"], st), ["load SkTr012_apply"])
        with self.assertRaises(LookupError):
            w.bat_lines(w.BY_ID["aged"], st)

    def test_game_args(self):
        args = w.game_args(w.BY_ID["eyes"], Path("o"), "SkTr-dev", ["load x"])
        self.assertEqual(args[args.index("--mod") + 1], "SkTr-Proto-WP012")
        self.assertEqual(args[args.index("--plugin") + 1], "SkTr_Proto_WP012.esm")
        self.assertEqual(args[args.index("--timeout") + 1], "1380")
        self.assertIn("load x", args)


class Shots(unittest.TestCase):
    def test_shot_lines_and_operator_captures(self):
        sw = w.ShotWatch("eyes")
        log = "SKTR|H012|shot|name=hud-A-token\n"
        self.assertEqual(sw.due(log, 1.0), ["eyes-hud-A-token"])
        self.assertEqual(sw.due(log, 2.0), [])
        log += "SKTR|H012|operator|ready hold=480\n"
        self.assertEqual(sw.due(log, 10.0), [])
        self.assertEqual(sw.due(log, 41.0), ["eyes-operator-01"])
        self.assertEqual(sw.due(log, 42.0), [])
        log += "SKTR|H012|operator|end held=480\n"
        self.assertEqual(sw.due(log, 200.0), [])

    def test_outcome(self):
        self.assertEqual(w.outcome("SELF", "SKTR|DONE|H012|session=apply"), "DONE_SELF")
        self.assertEqual(w.outcome("SELF", ""), "CRASH")
        self.assertEqual(w.outcome("KILLED_AT_TIMEOUT", ""), "HANG_KILLED")


class Eyes(unittest.TestCase):
    def test_items(self):
        self.assertEqual(w.parse_eyes_items(["hud-token=yes", "scar-visible=unclear"]),
                         {"hud-token": "yes", "scar-visible": "unclear"})
        for bad in (["hud=yes"], ["hud-token=maybe"], ["hud-token"]):
            with self.assertRaises(ValueError):
                w.parse_eyes_items(bad)


class CloudRender(unittest.TestCase):
    def test_committed_cloud_render_is_current(self):
        picks = json.loads(w.CLOUD_PICKS.read_text(encoding="utf-8"))
        want = w.render(TEMPLATE, w.BY_ID["apply"], picks)
        got = (w.CLOUD_RENDER / "proto012.yaml").read_text(encoding="utf-8")
        self.assertEqual(got, want)


if __name__ == "__main__":
    unittest.main()
