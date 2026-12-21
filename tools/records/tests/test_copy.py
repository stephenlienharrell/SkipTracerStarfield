"""Copy records (WP-017): duplicates of vanilla records, Story Manager quest nodes only as copies, vanilla scripts by
an explicit config list."""
import unittest

from _helpers import codes_of as _codes_of, config, plan_specs as _plan_specs
from recordslib import planner

COPY_CFG = {"allowCopy": True}


def plan_specs(records, **k):
    return _plan_specs(records, cfg=k.pop("cfg", None) or config(**COPY_CFG), **k)


def codes_of(records, **k):
    return _codes_of(records, cfg=k.pop("cfg", None) or config(**COPY_CFG), **k)

TA_BRANCH = "000057:SFBGS003.esm"
TA_LAST = "000058:SFBGS003.esm"


def kw(e="SkTr_T_KW", **k):
    r = {"kind": "Copy", "editorId": e, "recordType": "Keyword", "copyFrom": "0024AF:SFBGS003.esm"}
    r.update(k)
    return r


def quest(e="SkTr_T_Mission", **k):
    r = {"kind": "Copy", "editorId": e, "recordType": "Quest", "copyFrom": "00004A:SFBGS003.esm", "name": "Test job"}
    r.update(k)
    return r


def node(e="SkTr_T_Node", **k):
    r = {"kind": "Copy", "editorId": e, "recordType": "StoryManagerQuestNode", "copyFrom": TA_LAST, "parent": TA_BRANCH,
         "previousSibling": TA_LAST, "quests": ["SkTr_T_Mission"], "eventKeyword": "SkTr_T_KW"}
    r.update(k)
    return r


class CopyPlan(unittest.TestCase):
    def test_fields_and_refs(self):
        plan, _, _ = plan_specs([kw(), quest(), node(),
                                 {"kind": "Copy", "editorId": "SkTr_T_Poster", "recordType": "MiscItem",
                                  "copyFrom": {"record": "000CF2:SFBGS003.esm", "property": "WantedPoster"}},
                                 {"kind": "Copy", "editorId": "SkTr_T_Button", "recordType": "Activator",
                                  "copyFrom": "006C08:SFBGS003.esm", "dropScripts": True}])
        by = {r["editorId"]: r for r in plan["records"]}
        n = by["SkTr_T_Node"]
        self.assertEqual(n["recordType"], "StoryManagerQuestNode")
        self.assertEqual(n["parent"], TA_BRANCH)
        self.assertEqual(n["previousSibling"], TA_LAST)
        self.assertEqual(n["quests"], [by["SkTr_T_Mission"]["formId"] + ":SkipTracer.esp"])
        self.assertEqual(n["eventKeyword"], by["SkTr_T_KW"]["formId"] + ":SkipTracer.esp")
        self.assertEqual(by["SkTr_T_Poster"]["copyFrom"], "000CF2:SFBGS003.esm")
        self.assertEqual(by["SkTr_T_Poster"]["copyFromProperty"], "WantedPoster")
        self.assertIsNone(by["SkTr_T_Poster"]["dropScripts"])  # keep the source's scripts
        self.assertTrue(by["SkTr_T_Button"]["dropScripts"])
        self.assertEqual(by["SkTr_T_Mission"]["name"], "Test job")
        self.assertEqual(plan["masters"], ["SFBGS003.esm"])

    def test_node_needs_parent_sibling_and_own_quests(self):
        self.assertIn("E_REQUIRED", codes_of([kw(), quest(), node(parent=None)]))
        self.assertIn("E_REQUIRED", codes_of([kw(), quest(), node(previousSibling=None)]))
        self.assertIn("E_REQUIRED", codes_of([kw(), quest(), node(quests=[])]))
        self.assertIn("E_REF_KIND", codes_of([kw(), quest(), node(quests=["00004A:SFBGS003.esm"])]))

    def test_node_wiring_kinds(self):
        self.assertIn("E_REF_KIND", codes_of([kw(), quest(), node(eventKeyword="SkTr_T_Mission")]))
        self.assertIn("E_REF_KIND", codes_of([kw(), quest(), node(quests=["SkTr_T_KW"])]))
        self.assertIn("E_REF_KIND", codes_of([kw(), quest(), node(parent="SkTr_T_Node2"), node("SkTr_T_Node2")]))
        self.assertIn("E_REF_KIND", codes_of([kw(), quest(), node(previousSibling="SkTr_T_Node")]))
        # chained after our own first node: allowed
        self.assertEqual(codes_of([kw(), quest(), node(), node("SkTr_T_Node2", previousSibling="SkTr_T_Node")]), [])

    def test_field_rules(self):
        self.assertIn("E_ENUM", codes_of([kw(recordType="Npc")]))
        self.assertIn("E_REQUIRED", codes_of([kw(recordType=None)]))
        self.assertIn("E_REQUIRED", codes_of([kw(copyFrom=None)]))
        self.assertIn("E_TYPE", codes_of([kw(copyFrom="SkTr_T_Other")]))
        self.assertIn("E_UNKNOWN_FIELD", codes_of([kw(dropScripts=True)]))
        self.assertIn("E_UNKNOWN_FIELD", codes_of([node(name="x"), kw(), quest()]))
        self.assertIn("E_UNKNOWN_FIELD", codes_of([kw(parent=TA_BRANCH)]))
        self.assertIn("E_UNSUPPORTED", codes_of([kw(scripts=[{"name": "SkTr:X"}])]))
        self.assertIn("E_UNKNOWN_FIELD", codes_of([kw(copyFrom={"record": "000CF2:SFBGS003.esm", "property": "P", "x": 1})]))
        self.assertIn("E_MASTER_NOT_ALLOWED", codes_of([kw(copyFrom="000001:sfta01.esm")]))
        self.assertIn("E_OVERRIDE", codes_of([kw(formKey="0024AF:SFBGS003.esm")]))

    def test_story_manager_kind_stays_unsupported(self):
        self.assertIn("E_UNSUPPORTED", codes_of([{"kind": "StoryManagerQuestNode", "editorId": "SkTr_T_SM"}]))


class CopyNeedsConfigFlag(unittest.TestCase):
    def test_refused_without_allow_copy(self):
        self.assertFalse(planner.load_config().get("allowCopy"))  # records.config.json keeps it off
        self.assertIn("E_UNSUPPORTED", _codes_of([kw()]))
        self.assertIn("E_UNSUPPORTED", _codes_of([kw()], cfg=config(allowCopy=False)))
        self.assertEqual(codes_of([kw()]), [])


class VanillaScripts(unittest.TestCase):
    Q = {"kind": "Quest", "editorId": "SkTr_T_Q", "scripts": [{"name": "SFBGS003:SFBGS003_WantedPosterQuestScript"}]}

    def test_refused_unless_listed(self):
        self.assertIn("E_PREFIX", codes_of([self.Q]))
        cfg = config(vanillaScripts=["SFBGS003:SFBGS003_WantedPosterQuestScript"], **COPY_CFG)
        self.assertEqual(codes_of([self.Q], cfg=cfg), [])
        other = {"kind": "Quest", "editorId": "SkTr_T_Q", "scripts": [{"name": "SFBGS003:Other"}]}
        self.assertIn("E_PREFIX", codes_of([other], cfg=cfg))


if __name__ == "__main__":
    unittest.main()
