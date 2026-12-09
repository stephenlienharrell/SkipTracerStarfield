import unittest

import sktr_case


class CaseTests(unittest.TestCase):
    def test_parse(self):
        c = sktr_case.parse_case_text([
            "# comment", "ID: E1-F02", "SAVE: NEW", "CONSOLE: dbg mark E1-F02", "CONSOLE: coc SkTr_TestCell",
            "WAIT: \\[Core\\] init", "SHOT: sqv - quest vars", "CONSOLE: dbg dump",
            "LOG: exactly 10 /\\[Core\\] init/", "LOG: none /error/i", "LOG: errors 0", "LOG: state debug_mode=1",
            "PASS: all LOG lines pass"])
        self.assertEqual(c.errors, [])
        self.assertEqual(c.id, "E1-F02")
        self.assertEqual(c.console_visits(), [["dbg mark E1-F02", "coc SkTr_TestCell"], ["dbg dump"]])
        self.assertEqual([x.op for x in c.logs], ["exactly", "none", "errors", "state"])
        self.assertEqual(c.logs[1].flags, "i")

    def test_errors(self):
        c = sktr_case.parse_case_text(["SAVE: NEW", "BOGUS: x", "LOG: exactly /x/", "LOG: none /(/"])
        self.assertEqual(len(c.errors), 4)


if __name__ == "__main__":
    unittest.main()
