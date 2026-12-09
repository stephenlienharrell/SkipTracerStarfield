import json
import unittest

from _helpers import FIX, TempDir, read, run_main, tree, write
import sktr_ck_harvest as h

HF = FIX / "harvest"
GOOD = str(FIX / "xedit" / "good-report.txt")
BAD = str(FIX / "xedit" / "bad-report.txt")


def build(d, spec_name):
    spec = json.loads(read(HF / spec_name))
    extra = None
    if "base" in spec:
        extra = (spec["unknownFile"], spec["unknownContent"])
        spec = json.loads(read(HF / spec["base"]))
    for rel, text in spec["overwrite"].items():
        write(d / "overwrite" / rel, text)
    for rel, text in spec["work"].items():
        write(d / "mods" / "SkipTracer-work" / rel, text)
    if extra:
        write(d / "overwrite" / extra[0], extra[1])
    (d / "repo").mkdir()
    return spec


def H(d, *extra):
    return run_main(h.main, ["--overwrite", str(d / "overwrite"), "--mods", str(d / "mods"), "--repo", str(d / "repo"),
                             "--skip-dump"] + list(extra))


class ClassifyTests(unittest.TestCase):
    def test_known_and_unknown(self):
        self.assertEqual(h.classify("SkipTracer.esm")[0], "plugin")
        self.assertEqual(h.classify("Scripts\\Source\\User\\SkTr\\Core.psc")[2], "scripts/Source/SkTr/Core.psc")
        self.assertEqual(h.classify("Scripts/Source/Fragments/Quests/QF_SkTr_Core_00000800.psc")[2],
                         "scripts/Source/Fragments/Quests/QF_SkTr_Core_00000800.psc")
        for unknown in ("Scripts/Source/Fragments/Quests/QF_MQ101_00000800.psc", "Scripts/Quest.pex", "Starfield.esm",
                        "Interface/x.swf", "Sound/Voice/Starfield.esm/x.wem", "Scripts/Source/SkTr.psc"):
            with self.subTest(p=unknown):
                self.assertIsNone(h.classify(unknown))


class HarvestTests(unittest.TestCase):
    def test_unknown_stops_everything(self):
        with TempDir() as d:
            build(d, "unknown.json")
            before_ow, before_mods = tree(d / "overwrite"), tree(d / "mods")
            code, out, err = H(d, "--header-report", GOOD)
            self.assertEqual(code, 5, out + err)
            self.assertIn("UNKNOWN Interface", err.replace("\\", "/"))
            self.assertEqual(tree(d / "overwrite"), before_ow)
            self.assertEqual(tree(d / "mods"), before_mods)
            self.assertEqual(tree(d / "repo"), {})

    def test_clean_harvest(self):
        with TempDir() as d:
            spec = build(d, "clean.json")
            code, out, err = H(d, "--header-report", GOOD)
            self.assertEqual(code, 0, out + err)
            self.assertEqual(tree(d / "overwrite"), {})
            work = tree(d / "mods" / "SkipTracer-work")
            for rel in spec["expectWork"]:
                self.assertIn(rel, work)
            self.assertEqual(work["SkipTracer.esm"], spec["overwrite"]["SkipTracer.esm"].encode())
            for rel in spec["expectMods"]:
                self.assertIn(rel, tree(d / "mods"))
            repo = tree(d / "repo")
            for rel in spec["expectRepo"]:
                self.assertIn(rel, repo)
            man = json.loads(read(d / "repo" / "plugin" / "harvest-manifest.json"))
            self.assertEqual(len(man["files"]), len(spec["expectWork"]))
            self.assertEqual(man["sigcounts"], {"GLOB": 2, "QUST": 10})
            # a second session: the CK edited a source in place inside the work mod
            write(d / "mods" / "SkipTracer-work" / "Scripts" / "Source" / "SkTr" / "Ledger.psc", "ScriptName SkTr:Ledger\r\n; v3\r\n")
            code, out, err = H(d, "--header-report", GOOD)
            self.assertEqual(code, 0, out + err)
            self.assertIn("changed     SkipTracer-work", out)
            self.assertIn("v3", read(d / "repo" / "scripts" / "Source" / "SkTr" / "Ledger.psc"))

    def test_header_gate_failure_stops(self):
        with TempDir() as d:
            build(d, "clean.json")
            code, out, err = H(d, "--header-report", BAD)
            self.assertEqual(code, 8, out + err)
            self.assertIn("HEADER GATE", err)
            self.assertFalse((d / "repo" / "plugin" / "harvest-manifest.json").exists())

    def test_record_drop_needs_allow(self):
        with TempDir() as d:
            build(d, "clean.json")
            write(d / "repo" / "plugin" / "harvest-manifest.json", json.dumps({"files": {}, "sigcounts": {"QUST": 11}}))
            code, out, err = H(d, "--header-report", GOOD)
            self.assertEqual(code, 8)
            self.assertIn("QUST fell 11 -> 10", err)

    def test_missing_dump_script_stops(self):
        with TempDir() as d:
            build(d, "clean.json")
            code, out, err = run_main(h.main, ["--overwrite", str(d / "overwrite"), "--mods", str(d / "mods"),
                                               "--repo", str(d / "repo"), "--header-report", GOOD,
                                               "--xedit-dir", str(d / "no-scripts")])
            self.assertEqual(code, 7)
            self.assertIn("SkTr_DumpPlugin.pas", err)


if __name__ == "__main__":
    unittest.main()
