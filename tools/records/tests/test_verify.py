import copy
import json
import unittest

from _helpers import FIXTURES
from recordslib import verify


def load(name):
    return json.loads((FIXTURES / "verify" / name).read_text(encoding="utf-8"))


class Verify(unittest.TestCase):
    def setUp(self):
        self.plan, self.dump = load("plan.json"), load("dump-good.json")

    def test_good_dump(self):
        self.assertEqual(verify.verify(self.plan, self.dump), [])

    def test_lost_vmad_property(self):
        codes = {c for c, *_ in verify.verify(self.plan, load("dump-missing-vmad-prop.json"))}
        self.assertEqual(codes, {"E_FIELD_MISSING"})

    def test_moved_formid(self):
        d = copy.deepcopy(self.dump)
        d["records"][0]["formId"] = "00FFFE"
        codes = {c for c, *_ in verify.verify(self.plan, d)}
        self.assertEqual(codes, {"E_RECORD_MISSING", "E_RECORD_EXTRA"})

    def test_float32_tolerance(self):
        d = copy.deepcopy(self.dump)
        g = next(r for r in d["records"] if r["kind"] == "Global" and r["value"] == 0.25)
        g["value"] = 0.25000000001
        self.assertEqual(verify.verify(self.plan, d), [])
        g["value"] = 0.3
        self.assertEqual([c for c, *_ in verify.verify(self.plan, d)], ["E_VALUE_DIFF"])

    def test_masters_diff(self):
        d = copy.deepcopy(self.dump)
        d["masters"] = ["Starfield.esm", "SFBGS003.esm"]
        self.assertEqual([c for c, *_ in verify.verify(self.plan, d)], ["E_MASTERS_DIFF"])

    def test_master_case_is_not_a_diff(self):
        # wp-017 b23: the game's SFBGS003.esm spells "starfield.esm"; a read-back in that spelling is the same plugin.
        d = copy.deepcopy(self.dump)
        d["masters"] = [m.lower() for m in d["masters"]]
        p = copy.deepcopy(self.plan)
        p["masters"] = [m.upper() for m in p["masters"]]
        self.assertEqual(verify.verify(p, d), [])

    def test_formkey_plugin_case_is_not_a_diff(self):
        self.assertEqual(verify.fold_formkey("015302:starfield.esm"), verify.fold_formkey("015302:Starfield.esm"))
        out = []
        verify._cmp("x", {"parent": "015302:Starfield.esm"}, {"parent": "015302:starfield.esm"}, out, False)
        self.assertEqual(out, [])

    def test_control_other_master_or_id_still_differs(self):
        d = copy.deepcopy(self.dump)
        d["masters"] = ["starfield.esm", "BlueprintShips-Starfield.esm"]
        self.assertEqual([c for c, *_ in verify.verify(self.plan, d)], ["E_MASTERS_DIFF"])
        for got in ("015302:sfbgs003.esm", "015303:starfield.esm", "015302:starfield.esp"):
            out = []
            verify._cmp("x", "015302:Starfield.esm", got, out, False)
            self.assertEqual([c for c, *_ in out], ["E_VALUE_DIFF"], got)

    def test_extra_list_item(self):
        d = copy.deepcopy(self.dump)
        q = next(r for r in d["records"] if r["kind"] == "Quest")
        q["stages"].append(copy.deepcopy(q["stages"][0]))
        self.assertIn("E_VALUE_DIFF", [c for c, *_ in verify.verify(self.plan, d)])

    def test_copied_npc_null_fields_skipped(self):
        plan = copy.deepcopy(self.plan)
        dump = copy.deepcopy(self.dump)
        rec = {"kind": "Npc", "editorId": "SkTr_V_Copy", "formId": "00F000", "name": None, "shortName": None, "race": None,
               "template": None, "useTemplateActors": None, "copyFrom": "06631A:Starfield.esm", "flags": None,
               "factions": None, "keywords": None, "voice": None}
        plan["records"].append(rec)
        got = dict(rec, name="Coffee drinker", race="2BBC09:Starfield.esm", useTemplateActors=["Traits"], copyFrom=None,
                   flags=["Unique"], factions=[], keywords=[], voice="01E43D:Starfield.esm")
        dump["records"].append(got)
        self.assertEqual(verify.verify(plan, dump), [])


if __name__ == "__main__":
    unittest.main()
