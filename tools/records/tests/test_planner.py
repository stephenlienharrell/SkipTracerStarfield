import json
import unittest

from _helpers import EXAMPLES, FIXTURES, codes_of, config, plan_specs, tmpdir, write_spec
from recordslib import planner

BANNED = "".join(("Ne", "mesis"))  # assembled at run time (AGENTS.md, D131); join, not "+", which CPython folds into the .pyc


class ExamplesPlan(unittest.TestCase):
    def setUp(self):
        self.plan, self.lock, self.changed = planner.make_plan(EXAMPLES, config(), None)

    def test_every_brief_kind_present(self):
        kinds = {r["kind"] for r in self.plan["records"]}
        self.assertTrue({"Global", "Keyword", "Faction", "Message", "Quest", "DialogTopic", "DialogResponses", "Npc",
                         "TerminalMenu", "Terminal"} <= kinds)
        alias_types = {a["type"] for r in self.plan["records"] if r["kind"] == "Quest" for a in r["aliases"]}
        self.assertEqual(alias_types, {"reference", "location"})

    def test_fields_match_schema(self):
        fields = planner.load_schema()["fields"]["kinds"]
        for r in self.plan["records"]:
            self.assertEqual(sorted(k for k in r if k != "kind"), sorted(fields[r["kind"]]["fields"]), r["editorId"])

    def test_masters_and_ids(self):
        self.assertEqual(self.plan["masters"], ["Starfield.esm"])
        ids = [int(r["formId"], 16) for r in self.plan["records"]]
        self.assertEqual(ids, sorted(ids))
        self.assertEqual(min(ids), 0x800)
        self.assertEqual(len(ids), len(set(ids)))

    def test_deterministic_bytes(self):
        again, _, _ = planner.make_plan(EXAMPLES, config(), None)
        self.assertEqual(planner.dumps(self.plan), planner.dumps(again))

    def test_own_links_use_work_file(self):
        text = json.dumps(self.plan)
        self.assertIn(":SkipTracer.esp", text)
        self.assertNotIn(":SkipTracer.esm\"", text)

    def test_fragment_script_name_and_source(self):
        q = next(r for r in self.plan["records"] if r["kind"] == "Quest")
        self.assertEqual(q["fragmentScript"], f"Fragments:Quests:QF_{q['editorId']}_{int(q['formId'], 16):08X}")
        self.assertEqual([f["function"] for f in q["fragments"]], ["Fragment_Stage_0010_Item_00", "Fragment_Stage_0100_Item_00"])
        src = self.plan["fragmentSources"][0]
        self.assertEqual(src["castTo"], "SkTr:Example:ExampleQuest")
        self.assertEqual([f["call"] for f in src["fragments"]], ["OnStage10()", "OnDone()"])

    def test_stage_log_entry_always_present(self):
        q = next(r for r in self.plan["records"] if r["kind"] == "Quest")
        self.assertTrue(all(len(s["logEntries"]) == 1 for s in q["stages"]))
        done = next(s for s in q["stages"] if s["index"] == 100)
        self.assertEqual(done["logEntries"][0]["flags"], ["CompleteQuest"])

    def test_conditions_normalized(self):
        info = next(r for r in self.plan["records"] if r["editorId"] == "SkTr_Example_Info_Line")
        by_fn = {c["function"]: c for c in info["conditions"]}
        self.assertEqual(by_fn["GetStageDone"]["param2"], 10)
        self.assertTrue(by_fn["GetGlobalValue"]["or"])
        self.assertEqual(by_fn["GetStage"]["op"], "GreaterThanOrEqualTo")
        self.assertEqual(info["setParentQuestStage"], {"onBegin": -1, "onEnd": 100})
        self.assertEqual(info["responses"][0]["wemFile"], 0x0031BBE8)

    def test_templated_npc_and_copy(self):
        npcs = {r["editorId"]: r for r in self.plan["records"] if r["kind"] == "Npc"}
        t = npcs["SkTr_Example_Npc_Templated"]
        self.assertEqual(t["template"], "06631A:Starfield.esm")
        self.assertIn("Traits", t["useTemplateActors"])
        c = npcs["SkTr_Example_Npc_Copy"]
        self.assertIsNone(c["factions"])
        self.assertIsNone(c["flags"])
        self.assertEqual(c["copyFrom"], "06631A:Starfield.esm")

    def test_default_template_flags_are_all(self):
        plan, _, _ = plan_specs([{"kind": "Npc", "editorId": "SkTr_T_N", "race": "2BBC09:Starfield.esm", "template": "06631A:Starfield.esm"}])
        self.assertEqual(len(plan["records"][0]["useTemplateActors"]), 13)

    def test_script_property_types(self):
        q = next(r for r in self.plan["records"] if r["kind"] == "Quest")
        types = [p["type"] for p in q["scripts"][0]["properties"]]
        self.assertEqual(sorted(set(types)), ["bool", "float", "int", "object", "string"])
        vanilla = next(p for p in q["scripts"][0]["properties"] if p["name"] == "SkTr_PlayerRace")
        self.assertEqual(vanilla["value"], "2BBC09:Starfield.esm")


class Locking(unittest.TestCase):
    BASE = [{"kind": "Global", "editorId": "SkTr_L_A", "value": 1}, {"kind": "Global", "editorId": "SkTr_L_B", "value": 2}]

    def ids(self, plan):
        return {r["editorId"]: r["formId"] for r in plan["records"]}

    def test_added_record_keeps_old_ids(self):
        p1, lock, _ = plan_specs(self.BASE)
        p2, lock2, changed = plan_specs([{"kind": "Keyword", "editorId": "SkTr_L_K"}] + self.BASE, lock)
        self.assertTrue(changed)
        for k, v in self.ids(p1).items():
            self.assertEqual(self.ids(p2)[k], v)
        self.assertEqual(self.ids(p2)["SkTr_L_K"], "000802")

    def test_removed_id_never_reused(self):
        _, lock, _ = plan_specs(self.BASE)
        p2, lock2, _ = plan_specs(self.BASE[:1] + [{"kind": "Global", "editorId": "SkTr_L_C"}], lock)
        self.assertIn("SkTr_L_B", lock2["retired"])
        self.assertEqual(self.ids(p2)["SkTr_L_C"], "000802")
        p3, lock3, _ = plan_specs(self.BASE, lock2)
        self.assertEqual(self.ids(p3)["SkTr_L_B"], "000801")  # revived with its old ID
        self.assertIn("SkTr_L_C", lock3["retired"])

    def test_frozen(self):
        _, lock, _ = plan_specs(self.BASE)
        plan_specs(self.BASE, lock, frozen=True)  # unchanged lock: fine
        self.assertEqual(codes_of(self.BASE + [{"kind": "Keyword", "editorId": "SkTr_L_K"}], lock=lock, frozen=True), ["E_LOCK_CHANGED"])

    def test_kind_change_refused(self):
        _, lock, _ = plan_specs(self.BASE)
        self.assertIn("E_KIND_CHANGED", codes_of([{"kind": "Keyword", "editorId": "SkTr_L_A"}, self.BASE[1]], lock=lock))

    def test_range_exhausted(self):
        cfg = config(firstFormId="000800", lastFormId="000801")
        recs = [{"kind": "Keyword", "editorId": f"SkTr_R_{i}"} for i in range(3)]
        self.assertIn("E_RANGE", codes_of(recs, cfg=cfg))

    def test_lock_for_other_plugin_refused(self):
        _, lock, _ = plan_specs(self.BASE)
        lock["plugin"] = "Other.esp"
        self.assertIn("E_LOCK", codes_of(self.BASE, lock=lock))


class Rules(unittest.TestCase):
    def test_banned_word_in_text(self):
        self.assertIn("E_BANNED_WORD", codes_of([{"kind": "Message", "editorId": "SkTr_B_M", "text": f"The {BANNED} returns"}]))

    def test_banned_word_in_editor_id(self):
        self.assertIn("E_BANNED_WORD", codes_of([{"kind": "Keyword", "editorId": f"SkTr_{BANNED}_K"}]))

    def test_alias_id_required(self):
        self.assertIn("E_REQUIRED", codes_of([{"kind": "Quest", "editorId": "SkTr_A_Q", "aliases": [{"name": "A"}]}]))

    def test_forced_reference_must_be_a_placed_ref(self):
        # WP-012: a vanilla placed ref by FormKey or one of our cell refs by EditorID; any other own record is refused.
        recs = [{"kind": "Keyword", "editorId": "SkTr_A_K"},
                {"kind": "Quest", "editorId": "SkTr_A_Q", "aliases": [{"id": 0, "name": "A", "forcedReference": "SkTr_A_K"}]}]
        self.assertIn("E_REF_KIND", codes_of(recs))
        recs = [{"kind": "Quest", "editorId": "SkTr_A_Q", "aliases": [{"id": 0, "name": "A", "forcedReference": 5}]}]
        self.assertIn("E_PLACED_REF", codes_of(recs))

    def test_nested_kinds_must_be_nested(self):
        self.assertIn("E_NESTING", codes_of([{"kind": "DialogTopic", "editorId": "SkTr_N_T"}]))

    def test_property_list_types_not_supported(self):
        recs = [{"kind": "Quest", "editorId": "SkTr_P_Q", "scripts": [{"name": "SkTr:P", "properties": [{"name": "L", "type": "objectList", "value": []}]}]}]
        self.assertIn("E_ENUM", codes_of(recs))

    def test_script_prefix(self):
        self.assertIn("E_PREFIX", codes_of([{"kind": "Quest", "editorId": "SkTr_P_Q", "scripts": [{"name": "OtherScript"}]}]))


class SpecFiles(unittest.TestCase):
    def test_yaml_and_json_both_read(self):
        d = tmpdir()
        write_spec(d, "a.json", [{"kind": "Global", "editorId": "SkTr_F_A"}])
        (d / "sub").mkdir()
        (d / "sub" / "b.yaml").write_text("records:\n  - {kind: Global, editorId: SkTr_F_B, value: 2}\n", encoding="utf-8")
        plan, _, _ = planner.make_plan(d, config(), None)
        self.assertEqual([r["editorId"] for r in plan["records"]], ["SkTr_F_A", "SkTr_F_B"])

    def test_bad_yaml(self):
        d = tmpdir()
        (d / "bad.yaml").write_text("records: [ {kind: Global\n", encoding="utf-8")
        with self.assertRaises(planner.PlanError) as cm:
            planner.make_plan(d, config(), None)
        self.assertEqual(cm.exception.codes(), ["E_PARSE"])

    def test_lock_files_in_spec_folder_ignored(self):
        d = tmpdir()
        write_spec(d, "a.json", [{"kind": "Global", "editorId": "SkTr_F_A"}])
        (d / "formids.lock.json").write_text("{}", encoding="utf-8")
        plan, _, _ = planner.make_plan(d, config(), None)
        self.assertEqual(len(plan["records"]), 1)

    def test_declared_masters_with_no_records(self):
        # WP-004: the empty SkipTracer.esm declares both masters; no record refers to them.
        d = tmpdir()
        (d / "plugin.yaml").write_text("masters: [SFBGS003.esm, Starfield.esm]\nrecords: []\n", encoding="utf-8")
        plan, lock, changed = planner.make_plan(d, config(), None)
        self.assertEqual(plan["masters"], ["Starfield.esm", "SFBGS003.esm"])  # config order, not spec order
        self.assertEqual(plan["records"], [])
        self.assertEqual(lock["ids"], {})

    def test_declared_masters_merge_with_used(self):
        d = tmpdir()
        (d / "plugin.yaml").write_text("masters: [SFBGS003.esm]\nrecords: []\n", encoding="utf-8")
        write_spec(d, "a.json", [{"kind": "Faction", "editorId": "SkTr_F_A",
                                  "relations": [{"target": "01A3E2:Starfield.esm", "reaction": "Enemy"}]}])
        plan, _, _ = planner.make_plan(d, config(), None)
        self.assertEqual(plan["masters"], ["Starfield.esm", "SFBGS003.esm"])

    def test_master_names_in_any_case_take_the_config_spelling(self):
        # wp-017 b23: Windows file names are case-insensitive; the plan always carries the config's spelling.
        d = tmpdir()
        (d / "plugin.yaml").write_text("masters: [sfbgs003.ESM]\nrecords: []\n", encoding="utf-8")
        write_spec(d, "a.json", [{"kind": "Faction", "editorId": "SkTr_F_A",
                                  "relations": [{"target": "01A3E2:starfield.esm", "reaction": "Enemy"}]}])
        plan, _, _ = planner.make_plan(d, config(), None)
        self.assertEqual(plan["masters"], ["Starfield.esm", "SFBGS003.esm"])
        self.assertEqual(plan["records"][0]["relations"][0]["target"], "01A3E2:Starfield.esm")

    def test_control_other_master_any_case_still_refused(self):
        d = tmpdir()
        write_spec(d, "a.json", [{"kind": "Faction", "editorId": "SkTr_F_A",
                                  "relations": [{"target": "01A3E2:blueprintships-starfield.esm", "reaction": "Enemy"}]}])
        with self.assertRaises(planner.PlanError) as cm:
            planner.make_plan(d, config(), None)
        self.assertEqual(cm.exception.codes(), ["E_MASTER_NOT_ALLOWED"])

    def test_declared_master_not_allowed(self):
        d = tmpdir()
        (d / "plugin.yaml").write_text("masters: [Starfield.esm, SFBGS003.esm, sfta01.esm]\nrecords: []\n", encoding="utf-8")
        with self.assertRaises(planner.PlanError) as cm:
            planner.make_plan(d, config(), None)
        self.assertEqual(cm.exception.codes(), ["E_MASTER_NOT_ALLOWED"])

    def test_declared_masters_must_be_a_list(self):
        d = tmpdir()
        (d / "plugin.yaml").write_text("masters: Starfield.esm\nrecords: []\n", encoding="utf-8")
        with self.assertRaises(planner.PlanError) as cm:
            planner.make_plan(d, config(), None)
        self.assertEqual(cm.exception.codes(), ["E_TYPE"])


def _fixture_case(name):
    def t(self):
        d = FIXTURES / "specs" / name
        want = (d / "expect.txt").read_text(encoding="utf-8").strip()
        with self.assertRaises(planner.PlanError) as cm:
            planner.make_plan(d, config(), None)
        self.assertIn(want, cm.exception.codes(), cm.exception.errors)
    return t


class BadSpecFixtures(unittest.TestCase):
    pass


for _d in sorted((FIXTURES / "specs").iterdir()):
    setattr(BadSpecFixtures, "test_" + _d.name.replace("-", "_"), _fixture_case(_d.name))


def _unsupported_case(item):
    def t(self):
        self.assertIn("E_UNSUPPORTED", codes_of(item["probe"]), item["id"])
    return t


class Unsupported(unittest.TestCase):
    pass


for _it in planner.load_schema()["unsupported"]:
    setattr(Unsupported, "test_" + _it["id"].replace("-", "_"), _unsupported_case(_it))


if __name__ == "__main__":
    unittest.main()
