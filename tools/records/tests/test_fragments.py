import unittest

from _helpers import FIXTURES, tmpdir
from recordslib import fragments, planner


class Fragments(unittest.TestCase):
    def setUp(self):
        self.plan = planner.load_json(FIXTURES / "verify" / "plan.json")

    def test_render(self):
        src = self.plan["fragmentSources"][0]
        text = fragments.render(src)
        self.assertIn("\r\n", text)
        self.assertNotIn("\n", text.replace("\r\n", ""))
        self.assertIn(f"Scriptname {src['script']} Extends Quest Hidden Const", text)
        for f in src["fragments"]:
            self.assertIn(f"Function {f['function']}()", text)
            self.assertIn(f"kmyQuest.{f['call']}", text)
        self.assertEqual(text.count("Function "), len(src["fragments"]))
        self.assertEqual(text.count("EndFunction"), len(src["fragments"]))

    def test_emit_paths(self):
        out = tmpdir()
        written = fragments.emit(self.plan, out)
        self.assertEqual(len(written), len(self.plan["fragmentSources"]))
        for p in written:
            rel = p.relative_to(out).as_posix()
            self.assertTrue(rel.startswith("Fragments/Quests/QF_"), rel)
            self.assertTrue(rel.endswith(".psc"))

    def test_quest_vmad_matches_source(self):
        quests = {r["fragmentScript"]: r for r in self.plan["records"] if r["kind"] == "Quest" and r["fragmentScript"]}
        for src in self.plan["fragmentSources"]:
            q = quests[src["script"]]
            self.assertEqual([f["function"] for f in q["fragments"]], [f["function"] for f in src["fragments"]])


if __name__ == "__main__":
    unittest.main()
