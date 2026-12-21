"""Cloud unit tests of the pure parts of wp013_runs.py (no game, no MO2)."""
import json
import os
import re
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import wp013_runs as w  # noqa: E402


class Sessions(unittest.TestCase):
    def test_chain_and_counts(self):
        ids = w.chain()
        self.assertEqual(ids[:2], ["api", "ft"])
        self.assertEqual(len([i for i in ids if i.startswith("load")]), 20)
        self.assertEqual(ids[-2:], ["waitna", "waitslow"])
        self.assertNotIn("play", ids)  # computer use only when named
        self.assertEqual(w.chain(["play"]), ["play"])
        self.assertEqual(w.chain(None, "waitna"), ["waitna", "waitslow"])
        with self.assertRaises(ValueError):
            w.chain(["nope"])

    def test_bat_lines(self):
        state = {"sessions": {"api": {"save_stem": "SkTr013_api"}}}
        self.assertEqual(w.bat_lines(w.BY_ID["api"], state), ["coc NewAtlantisSpaceport"])
        self.assertEqual(w.bat_lines(w.BY_ID["ft"], state), ["coc CityNewAtlantisLodgeInt"])
        self.assertEqual(w.bat_lines(w.BY_ID["load07"], state), ["load SkTr013_api"])
        self.assertEqual(w.bat_lines(w.BY_ID["play"], state), ["load SkTr013_api"])
        self.assertEqual(w.bat_lines(w.BY_ID["waitslow"], state, "SomeCell"), ["coc SomeCell"])
        with self.assertRaises(RuntimeError):
            w.bat_lines(w.BY_ID["load01"], {"sessions": {}})

    def test_only_api_and_ft_give_the_ship_and_only_api_saves(self):
        self.assertEqual(sorted(s.id for s in w.SESSIONS if s.give), ["api", "ft"])
        self.assertEqual([s.id for s in w.SESSIONS if s.save], ["api"])
        self.assertEqual(w.BY_ID["api"].save, "SkTr013_api")


class Variants(unittest.TestCase):
    def test_variant_sets_each_value_once(self):
        tpl = w.PROTO_SPEC.read_text(encoding="utf-8")
        v = w.variant_spec(tpl, w.BY_ID["waitslow"])
        self.assertIn("{name: Mode, type: string, value: \"WAIT\"}", v)
        self.assertIn("{name: SessionId, type: string, value: \"waitslow\"}", v)
        self.assertIn("{name: Place, type: string, value: \"slow\"}", v)
        self.assertIn("{name: SaveName, type: string, value: \"\"}", v)
        self.assertIn("{name: GiveHomeShip, type: bool, value: false}", v)
        a = w.variant_spec(tpl, w.BY_ID["api"])
        self.assertIn("{name: SaveName, type: string, value: \"SkTr013_api\"}", a)
        self.assertIn("{name: GiveHomeShip, type: bool, value: true}", a)
        with self.assertRaises(ValueError):
            w.variant_spec(tpl.replace("{name: Place,", "{name: Plaice,"), w.BY_ID["api"])

    def test_every_variant_plans_with_the_frozen_lock(self):
        tpl = w.PROTO_SPEC.read_text(encoding="utf-8")
        for sid in ("api", "ft", "load01", "waitna", "waitslow", "play"):
            with tempfile.TemporaryDirectory() as d:
                (Path(d) / "specs").mkdir()
                (Path(d) / "specs" / "proto013.yaml").write_text(w.variant_spec(tpl, w.BY_ID[sid]), encoding="utf-8")
                r = subprocess.run([sys.executable, str(w.REPO / "tools" / "records" / "sktr_records.py"), "--config",
                                    str(w.PROTO_CONFIG), "plan", "--frozen", "--specs", str(Path(d) / "specs"),
                                    "--out", str(Path(d) / "plan.json")], capture_output=True, text=True)
                self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
                self.assertIn("lockChanged=false", r.stdout)
                plan = json.loads((Path(d) / "plan.json").read_text(encoding="utf-8"))
                drv = [x for x in plan["records"] if x["editorId"] == "SkTr_Proto013_Driver"][0]
                mode = [p for p in drv["scripts"][0]["properties"] if p["name"] == "Mode"][0]["value"]
                self.assertEqual(mode, w.BY_ID[sid].mode)


class Args(unittest.TestCase):
    def test_game_args_enable_the_test_mod_for_the_session_only(self):
        args = w.game_args(w.BY_ID["api"], Path("out"), "SkTr-dev", ["coc NewAtlantisSpaceport"])
        self.assertEqual(args[0], "run")
        self.assertEqual(args[args.index("--mod") + 1], "SkTr-Proto-WP013")
        self.assertEqual(args[args.index("--plugin") + 1], "SkTr_Proto_WP013.esm")
        self.assertEqual(args[args.index("--user-log") + 1], "SkTr_Probe013")
        self.assertEqual(args[args.index("--bat-line") + 1], "coc NewAtlantisSpaceport")
        self.assertIn("Papyrus:bEnableLogging=1", args)
        play = w.game_args(w.BY_ID["play"], Path("out"), "SkTr-dev", ["load x"])
        self.assertGreaterEqual(float(play[play.index("--timeout") + 1]), 4 * 3600)

    def test_compile_never_release(self):
        for s in w.SCRIPTS:
            args = w.compile_args({"papyrusFlags": "Starfield_Papyrus_Flags.flg"}, s, Path("o"), [Path("a"), Path("b")])
            self.assertNotIn("-release", " ".join(args).lower())
            self.assertNotIn("-final", " ".join(args).lower())
            self.assertEqual(args[0], s)

    def test_done_matches_the_driver_line(self):
        self.assertTrue(re.search(w.DONE_RE, "[t] SKTR|DONE|P013|mode=API session=api when=start rt=1 gt=2"))
        psc = (w.PROTO_DIR / "SkTr_Proto013_Driver.psc").read_text(encoding="utf-8")
        self.assertIn('Line("SKTR|DONE|P013|mode="', psc)
        self.assertIn('LogName = "SkTr_Probe013"', psc)
        probe = (w.PROTO_DIR / "SkTr_Proto013_Probe.psc").read_text(encoding="utf-8")
        self.assertIn('LogName = "SkTr_Probe013"', probe)

    def test_scripts_never_print_the_fail_word(self):
        for s in w.SCRIPTS:
            text = (w.PROTO_DIR / s).read_text(encoding="utf-8")
            self.assertIsNone(re.search(r'"[^"\n]*\bFAIL\b', text), s)


class Helpers(unittest.TestCase):
    def test_find_save_prefers_the_named_new_save(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            old = d / "Save1_SkTr013_api.sfs"
            old.write_bytes(b"x")
            os.utime(old, (time.time() - 3600, time.time() - 3600))
            since = time.time()
            (d / "Autosave1.sfs").write_bytes(b"x")
            named = d / "Save2_SkTr013_api.sfs"
            named.write_bytes(b"x")
            self.assertEqual(w.find_save(d, "SkTr013_api", since), named)
            self.assertIsNone(w.find_save(d / "none", "x", since))

    def test_redact(self):
        os.environ["USERNAME"] = "Alexandra"
        t = w.redact(r"C:\Users\Alexandra\Documents and Alexandra and C:/Users/Bob/x")
        self.assertNotIn("Alexandra", t)
        self.assertNotIn("Bob", t)
        self.assertIn(r"C:\Users\USER", t)


if __name__ == "__main__":
    unittest.main()
