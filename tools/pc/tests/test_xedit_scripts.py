"""Static checks of the SF1Edit Pascal scripts (they cannot run in the cloud; the read-only rules run here
and in tools/gates/wp-037/check-xedit-readonly.mjs)."""
import re
import unittest

from _helpers import PC, read
import sktr_xedit

SCRIPTS = ["SkTr_Report.pas", "SkTr_ListHoldingCellLinks.pas", "SkTr_DumpText.pas", "SkTr_DumpCrewLoot.pas",
           "SkTr_VanillaQuestRewards.pas"]
BUILTINS = {"name", "count", "pi", "addmasters"}


class PasTests(unittest.TestCase):
    def test_each_script(self):
        for name in SCRIPTS:
            with self.subTest(name=name):
                text = read(PC / "xedit" / name)
                code = sktr_xedit.strip_pascal(text)
                self.assertRegex(code, r"(?i)\bunit\s+%s\s*;" % re.escape(name[:-4]))
                for fn in ("Initialize", "Process", "Finalize"):
                    self.assertRegex(code, r"(?i)\bfunction\s+%s\b" % fn)
                self.assertNotRegex(code, r"(?i)\bforward\s*;")
                declared = {m.lower() for m in re.findall(r"(?i)\b(?:function|procedure)\s+(\w+)", code)}
                self.assertEqual(declared & BUILTINS, set())
                begins = len(re.findall(r"(?i)\b(?:begin|try|case)\b", code))
                ends = len(re.findall(r"(?i)\bend\b", code))
                self.assertEqual(begins + 1, ends, "begin/try/case vs end (+1 for the unit's end.)")
                self.assertIn("SaveToFile(ProgramPath + 'SkTr-reports\\%s.txt')" % name[:-4], text)
                self.assertTrue(all(ord(ch) < 128 for ch in text), "ASCII only")
                self.assertEqual(sktr_xedit.pas_violations(text), [])


if __name__ == "__main__":
    unittest.main()
