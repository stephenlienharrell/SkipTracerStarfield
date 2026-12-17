"""WP-206: the alias layout field of the plan (vanilla ALFG + VTCK by default; probes only in a dev-only config)."""
import unittest

from _helpers import EXAMPLES, codes_of, config, plan_specs
from recordslib import planner


def quest(*aliases):
    return [{"kind": "Quest", "editorId": "SkTr_L_Q", "aliases": list(aliases)}]


def layouts(plan):
    plan = plan[0] if isinstance(plan, tuple) else plan
    return [a["layout"] for r in plan["records"] if r["kind"] == "Quest" for a in r["aliases"]]


class AliasLayout(unittest.TestCase):
    def test_default_is_vanilla_for_every_alias(self):
        plan = plan_specs(quest(*[{"id": i, "name": f"A{i}"} for i in range(4)],
                                {"id": 4, "name": "L", "type": "location"}))
        self.assertEqual(layouts(plan), ["vanilla"] * 5)

    def test_examples_plan_is_vanilla(self):
        plan, _, _ = planner.make_plan(EXAMPLES, config(), None)
        got = layouts(plan)
        self.assertTrue(got)
        self.assertEqual(set(got), {"vanilla"})

    def test_probe_refused_in_the_real_config(self):
        self.assertIn("E_UNSUPPORTED", codes_of(quest({"id": 0, "name": "A", "layoutProbe": "b12"})))

    def test_probe_allowed_in_a_dev_config(self):
        cfg = config(allowAliasLayoutProbe=True)
        plan = plan_specs(quest({"id": 0, "name": "A", "layoutProbe": "b12"}, {"id": 1, "name": "B", "layoutProbe": "noVtck"},
                                {"id": 2, "name": "C", "layoutProbe": "noAlfg"}, {"id": 3, "name": "D"},
                                {"id": 4, "name": "L", "type": "location", "layoutProbe": "b12"}), cfg=cfg)
        self.assertEqual(layouts(plan), ["b12", "noVtck", "noAlfg", "vanilla", "b12"])

    def test_unknown_probe_and_vtck_probe_on_location_are_errors(self):
        cfg = config(allowAliasLayoutProbe=True)
        self.assertIn("E_ENUM", codes_of(quest({"id": 0, "name": "A", "layoutProbe": "weird"}), cfg=cfg))
        self.assertIn("E_ENUM", codes_of(quest({"id": 0, "name": "L", "type": "location", "layoutProbe": "noVtck"}), cfg=cfg))

    def test_real_config_has_no_probe_flag(self):
        self.assertFalse(planner.load_config().get("allowAliasLayoutProbe"))


if __name__ == "__main__":
    unittest.main()
