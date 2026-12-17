"""Leveled NPC lists (LVLN) and outfits (OTFT) in the planner (WP-044)."""
import unittest

from _helpers import codes_of, plan_specs

V_NPC = "001691E5:Starfield.esm"
RACE = "00347D:Starfield.esm"


def lvln(e="SkTr_T_LL", **kw):
    r = {"kind": "LeveledNpc", "editorId": e, "entries": [{"reference": V_NPC}]}
    r.update(kw)
    return r


class LeveledNpcPlan(unittest.TestCase):
    def test_defaults_and_fields(self):
        plan, _, _ = plan_specs([lvln(flags=["CalculateFromAllLevelsLessThanOrEqualPlayer"])])
        r = plan["records"][0]
        self.assertEqual(r["kind"], "LeveledNpc")
        self.assertEqual(r["chanceNone"], 0.0)
        self.assertEqual(r["maxCount"], 0)
        self.assertEqual(r["flags"], ["CalculateFromAllLevelsLessThanOrEqualPlayer"])
        self.assertEqual(r["entries"], [{"reference": "1691E5:Starfield.esm", "level": 1, "count": 1, "chanceNone": 0}])

    def test_own_reference_and_npc_template_on_list(self):
        plan, _, _ = plan_specs([
            lvln("SkTr_T_Inner"),
            lvln("SkTr_T_Outer", entries=[{"reference": "SkTr_T_Inner", "level": 3}]),
            {"kind": "Npc", "editorId": "SkTr_T_Npc", "template": "SkTr_T_Outer", "race": RACE},
        ])
        by = {r["editorId"]: r for r in plan["records"]}
        self.assertEqual(by["SkTr_T_Outer"]["entries"][0]["reference"], by["SkTr_T_Inner"]["formId"] + ":SkipTracer.esp")
        self.assertEqual(by["SkTr_T_Npc"]["template"], by["SkTr_T_Outer"]["formId"] + ":SkipTracer.esp")

    def test_needs_entries(self):
        self.assertIn("E_REQUIRED", codes_of([{"kind": "LeveledNpc", "editorId": "SkTr_T_LL"}]))
        self.assertIn("E_REQUIRED", codes_of([lvln(entries=[])]))

    def test_ranges_and_kinds(self):
        self.assertIn("E_RANGE", codes_of([lvln(entries=[{"reference": V_NPC, "level": 0}])]))
        self.assertIn("E_RANGE", codes_of([lvln(entries=[{"reference": V_NPC, "chanceNone": 101}])]))
        self.assertIn("E_RANGE", codes_of([lvln(chanceNone=150)]))
        self.assertIn("E_RANGE", codes_of([lvln(maxCount=300)]))
        self.assertIn("E_ENUM", codes_of([lvln(flags=["NotAFlag"])]))
        g = {"kind": "Global", "editorId": "SkTr_T_G"}
        self.assertIn("E_REF_KIND", codes_of([g, lvln(entries=[{"reference": "SkTr_T_G"}])]))

    def test_unsupported_parts(self):
        self.assertIn("E_UNSUPPORTED", codes_of([lvln(useGlobal="000001:Starfield.esm")]))
        self.assertIn("E_UNSUPPORTED", codes_of([lvln(entries=[{"reference": V_NPC, "conditions": []}])]))
        self.assertIn("E_UNKNOWN_FIELD", codes_of([lvln(entries=[{"reference": V_NPC, "lvl": 1}])]))


class OutfitPlan(unittest.TestCase):
    def test_items(self):
        plan, _, _ = plan_specs([{"kind": "Outfit", "editorId": "SkTr_T_O", "items": ["22766B:Starfield.esm", "5441:SFBGS003.esm"]}])
        self.assertEqual(plan["records"][0]["items"], ["22766B:Starfield.esm", "005441:SFBGS003.esm"])
        self.assertEqual(plan["masters"], ["Starfield.esm", "SFBGS003.esm"])

    def test_needs_items_and_refuses_own_records(self):
        self.assertIn("E_REQUIRED", codes_of([{"kind": "Outfit", "editorId": "SkTr_T_O"}]))
        self.assertIn("E_REF_KIND", codes_of([{"kind": "Global", "editorId": "SkTr_T_G"},
                                             {"kind": "Outfit", "editorId": "SkTr_T_O", "items": ["SkTr_T_G"]}]))
        self.assertIn("E_FORMKEY_RANGE", codes_of([{"kind": "Outfit", "editorId": "SkTr_T_O", "items": ["15441:SFBGS003.esm"]}]))


if __name__ == "__main__":
    unittest.main()
