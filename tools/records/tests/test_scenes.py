"""WP-201: timer scenes in a quest spec, only with allowSceneProbe (the dev-only lifecycle test plugin). Since b22 a
scene is vanilla-shaped: an actor bound to a quest alias, phases with WNAM, timer actions with ALID and FNAM."""
import unittest

from _helpers import codes_of, config, plan_specs
from recordslib import planner, verify


ACTOR_ALIAS = {"id": 2, "name": "SkTr_S_Actor", "forcedReference": "000014:Starfield.esm"}


def quest(*scenes, **extra):
    q = {"kind": "Quest", "editorId": "SkTr_S_Q", "aliases": [dict(ACTOR_ALIAS)], "scenes": list(scenes)}
    q.update(extra)
    return [q]


def timer_scene(edid="SkTr_S_Scene", **over):
    s = {"editorId": edid, "actors": [{"alias": "SkTr_S_Actor", "behaviorFlags": ["DeathPause"]}], "phases": [{"name": "Hold"}],
         "actions": [{"type": "timer", "index": 1, "name": "Hold", "alias": "SkTr_S_Actor", "startPhase": 0, "endPhase": 0,
                      "minSeconds": 5, "maxSeconds": 10}]}
    s.update(over)
    return s


ALLOW = dict(allowSceneProbe=True)


class Scenes(unittest.TestCase):
    def test_refused_in_the_real_config(self):
        self.assertIn("E_UNSUPPORTED", codes_of(quest(timer_scene())))
        self.assertFalse(planner.load_config().get("allowSceneProbe"))

    def test_top_level_scene_kind_stays_unsupported(self):
        self.assertIn("E_UNSUPPORTED", codes_of([{"kind": "Scene", "editorId": "SkTr_S_Top"}], cfg=config(**ALLOW)))

    def test_timer_scene_plans_with_its_own_formid_and_the_quest_link(self):
        plan, lock, _ = plan_specs(quest(timer_scene(flags=["Interruptable"])), cfg=config(**ALLOW))
        recs = {r["editorId"]: r for r in plan["records"]}
        q, s = recs["SkTr_S_Q"], recs["SkTr_S_Scene"]
        self.assertEqual(s["kind"], "Scene")
        self.assertNotEqual(s["formId"], q["formId"])
        self.assertTrue(s["quest"].startswith(q["formId"] + ":"))
        self.assertEqual(s["flags"], ["Interruptable"])
        self.assertEqual(s["actors"], [{"alias": 2, "flags": [], "behaviorFlags": ["DeathPause"]}])
        self.assertEqual(s["phases"], [{"name": "Hold", "editorWidth": 350}])
        self.assertEqual(s["actions"], [{"type": "timer", "index": 1, "name": "Hold", "alias": 2, "flags": [], "startPhase": 0,
                                         "endPhase": 0, "minSeconds": 5.0, "maxSeconds": 10.0}])
        self.assertEqual(s["lastActionIndex"], 1)
        self.assertEqual(lock["ids"]["SkTr_S_Scene"]["kind"], "Scene")
        self.assertEqual(sorted(k for k in s if k != "kind"), sorted(planner.load_schema()["fields"]["kinds"]["Scene"]["fields"]))

    def test_script_property_can_name_the_scene(self):
        q = quest(timer_scene(), scripts=[{"name": "SkTr_S_Script", "properties": [{"name": "TheScene", "type": "object", "value": "SkTr_S_Scene"}]}])
        plan, _, _ = plan_specs(q, cfg=config(**ALLOW))
        recs = {r["editorId"]: r for r in plan["records"]}
        prop = recs["SkTr_S_Q"]["scripts"][0]["properties"][0]
        self.assertEqual(prop["value"], recs["SkTr_S_Scene"]["formId"] + ":" + plan["plugin"])

    def test_only_timer_actions(self):
        cfg = config(**ALLOW)
        bad_type = timer_scene(actions=[{"type": "dialogue", "index": 1, "alias": "SkTr_S_Actor"}])
        self.assertIn("E_UNSUPPORTED", codes_of(quest(bad_type), cfg=cfg))
        self.assertIn("E_UNSUPPORTED", codes_of(quest(timer_scene(fragments=[{}])), cfg=cfg))

    def test_vanilla_shape_actor_alias_flags_width(self):
        """b22: no vanilla scene is without actors; vanilla timer actions hold ALID and FNAM; phases hold WNAM."""
        cfg = config(**ALLOW)
        self.assertEqual(list(codes_of(quest(timer_scene()), cfg=cfg)), [])
        self.assertIn("E_REQUIRED", codes_of(quest(timer_scene(actors=[])), cfg=cfg))
        self.assertIn("E_UNRESOLVED", codes_of(quest(timer_scene(actors=[{"alias": "NoSuchAlias"}])), cfg=cfg))
        no_alias = timer_scene(actions=[{"type": "timer", "index": 1}])
        self.assertIn("E_REQUIRED", codes_of(quest(no_alias), cfg=cfg))
        other = quest(timer_scene(actions=[{"type": "timer", "index": 1, "alias": "SkTr_S_Other"}]))
        other[0]["aliases"].append({"id": 3, "name": "SkTr_S_Other"})
        self.assertIn("E_UNRESOLVED", codes_of(other, cfg=cfg))  # an alias of the quest, but not a scene actor
        self.assertIn("E_ENUM", codes_of(quest(timer_scene(actors=[{"alias": "SkTr_S_Actor", "behaviorFlags": ["Sometimes"]}])), cfg=cfg))
        flagged = timer_scene(actions=[{"type": "timer", "index": 1, "alias": "SkTr_S_Actor", "flags": ["IgnoreForCompletion"]}],
                              phases=[{"name": "Hold", "editorWidth": 200}])
        plan, _, _ = plan_specs(quest(flagged), cfg=cfg)
        s = next(r for r in plan["records"] if r["kind"] == "Scene")
        self.assertEqual(s["actions"][0]["flags"], ["IgnoreForCompletion"])
        self.assertEqual(s["phases"][0]["editorWidth"], 200)

    def test_shape_errors(self):
        cfg = config(**ALLOW)
        self.assertIn("E_REQUIRED", codes_of(quest(timer_scene(phases=[])), cfg=cfg))
        self.assertIn("E_REQUIRED", codes_of(quest(timer_scene(actions=[])), cfg=cfg))
        A = {"type": "timer", "alias": "SkTr_S_Actor"}
        self.assertIn("E_RANGE", codes_of(quest(timer_scene(actions=[dict(A, index=1, minSeconds=9, maxSeconds=1)])), cfg=cfg))
        self.assertIn("E_RANGE", codes_of(quest(timer_scene(actions=[dict(A, index=1, startPhase=1)])), cfg=cfg))
        two = [dict(A, index=1), dict(A, index=1)]
        self.assertIn("E_DUPLICATE", codes_of(quest(timer_scene(actions=two)), cfg=cfg))
        self.assertIn("E_ENUM", codes_of(quest(timer_scene(flags=["NoSuchFlag"])), cfg=cfg))
        self.assertIn("E_UNKNOWN_FIELD", codes_of(quest(timer_scene(color="red")), cfg=cfg))

    def test_verify_catches_a_lost_actor_and_alias(self):
        plan, _, _ = plan_specs(quest(timer_scene()), cfg=config(**ALLOW))
        dump = {"masters": plan["masters"], "records": [dict(r) for r in plan["records"]]}
        s = next(r for r in dump["records"] if r["kind"] == "Scene")
        s["actors"] = []
        self.assertIn("E_FIELD_MISSING", {c for c, *_ in verify.verify(plan, dump)})
        s["actors"] = next(r for r in plan["records"] if r["kind"] == "Scene")["actors"]
        s["actions"] = [dict(a, alias=None) for a in s["actions"]]
        self.assertNotEqual(verify.verify(plan, dump), [])

    def test_verify_catches_a_lost_action_and_a_changed_time(self):
        plan, _, _ = plan_specs(quest(timer_scene()), cfg=config(**ALLOW))
        dump = {"masters": plan["masters"], "records": [dict(r) for r in plan["records"]]}
        self.assertEqual(verify.verify(plan, dump), [])
        s = next(r for r in dump["records"] if r["kind"] == "Scene")
        s["actions"] = []
        self.assertIn("E_FIELD_MISSING", {c for c, *_ in verify.verify(plan, dump)})
        s["actions"] = [dict(plan_rec) for plan_rec in next(r for r in plan["records"] if r["kind"] == "Scene")["actions"]]
        s["actions"][0]["maxSeconds"] = 11.0
        self.assertIn("E_VALUE_DIFF", {c for c, *_ in verify.verify(plan, dump)})


if __name__ == "__main__":
    unittest.main()
