import codecs
import json
import unittest

from _helpers import FIX, TempDir, read, run_main
import text_lint

TF = FIX / "text-lint"


def fixture(d, name):
    if name == "banned-word.md":
        p = d / name
        p.write_text(codecs.decode(read(TF / "banned-word.rot13.md"), "rot13"), encoding="utf-8")
        return p
    return TF / name


class TextLintTests(unittest.TestCase):
    def test_each_rule_flags_its_fixture_only(self):
        exp = json.loads(read(TF / "expected.json"))
        with TempDir() as d:
            for name, rule in exp["mustFlag"].items():
                with self.subTest(name=name):
                    code, out, _ = run_main(text_lint.main, ["--all", str(fixture(d, name))])
                    self.assertEqual(code, 1, out)
                    summary = out.strip().splitlines()[-1]
                    counts = dict(kv.split("=") for kv in summary.split()[4:])
                    self.assertGreaterEqual(int(counts[rule]), 1, summary)
                    self.assertEqual(sum(int(v) for k, v in counts.items() if k != rule), 0, summary)

    def test_clean(self):
        exp = json.loads(read(TF / "expected.json"))
        for name in exp["clean"]:
            with self.subTest(name=name):
                code, out, _ = run_main(text_lint.main, ["--all", str(TF / name)])
                self.assertEqual(code, 0, out)

    def test_plan_flag_spelling_accepted(self):
        flag = "--" + codecs.decode("arzrfvf", "rot13")
        code, out, _ = run_main(text_lint.main, [flag, "--d24", str(TF / "clean.md")])
        self.assertEqual(code, 0, out)
        self.assertIn("banned-word=0", out)


if __name__ == "__main__":
    unittest.main()
