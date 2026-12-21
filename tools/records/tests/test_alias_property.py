"""WP-018: script properties that name a quest alias (plan type "alias", value {quest, alias})."""
import unittest

from _helpers import codes_of, config, plan_specs
from recordslib import planner


def specs(props, aliases=None, other=True):
    recs = [{"kind": "Quest", "editorId": "SkTr_AP_Q",
             "scripts": [{"name": "SkTr:Test:AP", "properties": props}],
             "aliases": aliases if aliases is not None else [{"id": 0, "name": "Target"}, {"id": 3, "name": "Where", "type": "location"}]},
            {"kind": "Global", "editorId": "SkTr_AP_G", "value": 1}]
    if other:
        recs.append({"kind": "Quest", "editorId": "SkTr_AP_Other", "aliases": [{"id": 5, "name": "Five"}]})
    return recs


def props_of(plan, edid="SkTr_AP_Q"):
    plan = plan[0] if isinstance(plan, tuple) else plan
    q = next(r for r in plan["records"] if r["editorId"] == edid)
    return {p["name"]: p for p in q["scripts"][0]["properties"]}


class AliasProperty(unittest.TestCase):
    def test_own_and_other_quest_aliases_resolve(self):
        plan = plan_specs(specs([
            {"name": "Target", "type": "alias", "value": {"quest": "SkTr_AP_Q", "alias": 0}},
            {"name": "Where", "type": "alias", "value": {"quest": "SkTr_AP_Q", "alias": 3}},
            {"name": "Five", "type": "alias", "value": {"quest": "SkTr_AP_Other", "alias": 5}},
            {"name": "G", "type": "object", "value": "SkTr_AP_G"}]))
        p = props_of(plan)
        self.assertEqual(p["Target"]["type"], "alias")
        self.assertRegex(p["Target"]["value"]["quest"], r"^[0-9A-F]{6}:SkipTracer\.esp$")
        self.assertEqual(p["Target"]["value"]["alias"], 0)
        self.assertEqual(p["Where"]["value"]["alias"], 3)
        self.assertNotEqual(p["Five"]["value"]["quest"], p["Target"]["value"]["quest"])
        self.assertEqual(p["G"]["type"], "object")

    def test_vanilla_quest_alias_is_a_formkey(self):
        plan = plan_specs(specs([{"name": "V", "type": "alias", "value": {"quest": "00283B:SFBGS003.esm", "alias": 3}}]))
        self.assertEqual(props_of(plan)["V"]["value"], {"quest": "00283B:SFBGS003.esm", "alias": 3})

    def test_missing_alias_id_on_our_quest_is_an_error(self):
        self.assertIn("E_ALIAS_ID", codes_of(specs([{"name": "X", "type": "alias", "value": {"quest": "SkTr_AP_Q", "alias": 7}}])))

    def test_alias_property_must_name_a_quest(self):
        self.assertIn("E_REF_KIND", codes_of(specs([{"name": "X", "type": "alias", "value": {"quest": "SkTr_AP_G", "alias": 0}}])))
        self.assertIn("E_REQUIRED", codes_of(specs([{"name": "X", "type": "alias", "value": {"alias": 0}}])))
        self.assertIn("E_REQUIRED", codes_of(specs([{"name": "X", "type": "alias", "value": {"quest": "SkTr_AP_Q"}}])))

    def test_bad_shapes_are_errors(self):
        self.assertIn("E_TYPE", codes_of(specs([{"name": "X", "type": "alias", "value": "SkTr_AP_Q"}])))
        self.assertIn("E_UNKNOWN_FIELD", codes_of(specs([{"name": "X", "type": "alias",
                                                          "value": {"quest": "SkTr_AP_Q", "alias": 0, "extra": 1}}])))
        self.assertIn("E_RANGE", codes_of(specs([{"name": "X", "type": "alias", "value": {"quest": "SkTr_AP_Q", "alias": -1}}])))

    def test_unknown_type_message_names_alias(self):
        self.assertIn("E_ENUM", codes_of(specs([{"name": "X", "type": "aliasref", "value": 1}])))


class VanillaScripts(unittest.TestCase):
    """WP-018: a vanilla script reused on our own record (G-25: SFBGS003_SQ_Bounty_QuestScript on our contract quest)
    is allowed only when the config lists it in vanillaScripts; the real config lists none until a WP decides it."""

    def spec(self):
        return [{"kind": "Quest", "editorId": "SkTr_VS_Q", "scripts": [{"name": "SFBGS003_SQ_Bounty_QuestScript"}]}]

    def test_refused_without_the_config_list(self):
        self.assertIn("E_PREFIX", codes_of(self.spec()))

    def test_allowed_when_listed(self):
        plan = plan_specs(self.spec(), cfg=config(vanillaScripts=["SFBGS003_SQ_Bounty_QuestScript"]))
        q = next(r for r in plan[0]["records"] if r["editorId"] == "SkTr_VS_Q")
        self.assertEqual(q["scripts"][0]["name"], "SFBGS003_SQ_Bounty_QuestScript")

    def test_other_vanilla_script_still_refused(self):
        self.assertIn("E_PREFIX", codes_of(self.spec(), cfg=config(vanillaScripts=["SFBGS003_WantedPosterQuestScript"])))

    def test_real_config_lists_none(self):
        self.assertFalse(planner.load_config().get("vanillaScripts"))


if __name__ == "__main__":
    unittest.main()
