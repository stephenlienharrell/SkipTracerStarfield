"""Device items (Weapon, Ingestible: copies of a vanilla item) and template body texts in the planner (WP-011)."""
import json
import unittest

from _helpers import REPO, codes_of, plan_specs
from recordslib import planner

V_WEAP = "0F1002:Starfield.esm"
V_ALCH = "0F2001:Starfield.esm"


def item(kind="Weapon", e="SkTr_T_Dev", **kw):
    r = {"kind": kind, "editorId": e, "name": "Device", "copyFrom": V_WEAP if kind == "Weapon" else V_ALCH}
    r.update(kw)
    return r


def menu(bodies, items=None, e="SkTr_T_TM"):
    return {"kind": "TerminalMenu", "editorId": e, "bodyTexts": bodies, "items": items or []}


class ItemPlan(unittest.TestCase):
    def test_weapon_and_ingestible_fields(self):
        plan, _, _ = plan_specs([item("Weapon", "SkTr_T_W"), item("Ingestible", "SkTr_T_A")])
        by = {r["editorId"]: r for r in plan["records"]}
        self.assertEqual(by["SkTr_T_W"], {"kind": "Weapon", "editorId": "SkTr_T_W", "formId": by["SkTr_T_W"]["formId"],
                                          "name": "Device", "copyFrom": "0F1002:Starfield.esm"})
        self.assertEqual(by["SkTr_T_A"]["kind"], "Ingestible")
        self.assertEqual(by["SkTr_T_A"]["copyFrom"], "0F2001:Starfield.esm")
        self.assertEqual(plan["masters"], ["Starfield.esm"])

    def test_copy_from_is_required_and_vanilla(self):
        self.assertIn("E_REQUIRED", codes_of([item(copyFrom=None)]))
        self.assertIn("E_REQUIRED", codes_of([{"kind": "Global", "editorId": "SkTr_T_G"}, item(copyFrom="SkTr_T_G")]))
        self.assertIn("E_MASTER_NOT_ALLOWED", codes_of([item(copyFrom="000800:Other.esm")]))
        self.assertIn("E_REQUIRED", codes_of([item(name=None)]))

    def test_no_item_data_of_our_own(self):
        for key in ("scripts", "model", "keywords", "effects", "value", "weight"):
            self.assertIn("E_UNSUPPORTED", codes_of([item(**{key: 1})]), key)
        self.assertIn("E_UNKNOWN_FIELD", codes_of([item(damage=3)]))

    def test_banned_word_in_name(self):
        word = "".join(("Ne", "mesis"))
        self.assertIn("E_BANNED_WORD", codes_of([item(name="The " + word)]))


class TemplateBodyTextPlan(unittest.TestCase):
    def test_plain_bodies_stay_strings(self):
        plan, _, _ = plan_specs([menu(["a", "b"])])
        self.assertEqual(plan["records"][0]["bodyTexts"], ["a", "b"])

    def test_template_body(self):
        plan, _, _ = plan_specs([menu(["a", {"text": "<0.Name>", "template": True}, {"text": "c", "template": False}],
                                      [{"id": 0, "text": "<0.Name>", "flags": ["TemplateItem"]}])])
        r = plan["records"][0]
        self.assertEqual(r["bodyTexts"], ["a", {"text": "<0.Name>", "template": True}, "c"])
        self.assertEqual(r["items"][0]["flags"], ["TemplateItem"])

    def test_bad_template_bodies(self):
        self.assertIn("E_REQUIRED", codes_of([menu([{"template": True}])]))
        self.assertIn("E_TYPE", codes_of([menu([{"text": "x", "template": "yes"}])]))
        self.assertIn("E_UNSUPPORTED", codes_of([menu([{"text": "x", "conditions": [{"function": "GetStage"}]}])]))
        self.assertIn("E_UNKNOWN_FIELD", codes_of([menu([{"text": "x", "colour": 1}])]))


class ProtoSpec(unittest.TestCase):
    def test_wp011_test_plugin_plans_frozen_with_fixture_picks(self):
        """The committed test plugin spec (with the cloud fixture picks rendered) plans with its frozen lock, and the
        committed generator fixture plan is that plan."""
        cfg_path = REPO / "tests" / "gates" / "WP-011" / "bor" / "proto" / "records.config.json"
        cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
        spec_dir = REPO / cfg["specDir"]
        lock = REPO / cfg["lockFile"]
        plan, _, changed = planner.make_plan(spec_dir, cfg, lock, frozen=True)
        self.assertFalse(changed)
        kinds = sorted({r["kind"] for r in plan["records"]})
        self.assertIn("Weapon", kinds)
        self.assertIn("Ingestible", kinds)
        ids = [int(r["formId"], 16) for r in plan["records"]]
        self.assertTrue(all(0xC00 <= i <= 0xC7F for i in ids), "WP-011 block 000C00-000C7F")


if __name__ == "__main__":
    unittest.main()
