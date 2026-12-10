"""sktr_uia.py on the bor P9 dumps and on a fake element tree (WP-141 leaf 141.2). pywinauto is not needed: the
fake tree has the read interface of a pywinauto wrapper and records every input method called on it."""
import unittest
from pathlib import Path

from _helpers import REPO, TempDir, read, run_main
import sktr_uia

P9 = REPO / "tests" / "gates" / "WP-205" / "evidence" / "P9"
RUN_ID = "MainWindow.centralWidget.categoriesSplitter.splitter.layoutWidget_2.startGroup.startButton"
INPUT_METHODS = ("invoke", "click", "click_input", "double_click_input", "type_keys", "set_focus", "set_edit_text",
                 "select", "toggle", "expand", "collapse", "press_mouse_input", "send_keystrokes", "set_text")


class FakeElem:
    calls = []

    def __init__(self, ct, name, aid, cls="", kids=()):
        self.element_info = sktr_uia.Info(ct, name, aid, cls)
        self._kids = list(kids)

    def children(self):
        return list(self._kids)

    def __getattr__(self, attr):
        if attr in INPUT_METHODS:
            def rec(*a, **k):
                FakeElem.calls.append((attr, self.element_info.automation_id))
            return rec
        raise AttributeError(attr)


def fake_mo2():
    run = FakeElem("Button", "Run", RUN_ID, "QPushButton")
    group = FakeElem("Custom", "", "startGroup", "QFrame", [run, FakeElem("Button", "Shortcut", "link", "QPushButton")])
    return [FakeElem("Window", "Mod Organizer", "MainWindow", "MainWindow", [group])]


class DumpParseTests(unittest.TestCase):
    def test_finds_mo2_run_button_in_bor_dump(self):
        code, out, err = run_main(sktr_uia.main, ["find", "ModOrganizer", "--auto-id", RUN_ID,
                                                  "--from-dump", str(P9 / "uia-mo2.txt")])
        self.assertEqual(code, 0, err)
        self.assertIn("MATCHES=1", out)
        self.assertIn("FOUND Button name='Run'", out)

    def test_finds_ck_menu_items_in_bor_dump(self):
        code, out, err = run_main(sktr_uia.main, ["find", "CreationKit", "--control-type", "MenuItem",
                                                  "--from-dump", str(P9 / "uia-creationkit.txt")])
        self.assertEqual(code, 0, err)
        self.assertIn("name='Audio'", out)

    def test_no_match_exit_1(self):
        code, out, err = run_main(sktr_uia.main, ["find", "x", "--name", "NoSuchButton", "--from-dump", str(P9 / "uia-mo2.txt")])
        self.assertEqual(code, 1)
        self.assertIn("MATCHES=0", out)

    def test_dump_round_trip(self):
        roots = sktr_uia.parse_dump(read(P9 / "uia-mo2.txt"))
        again = sktr_uia.parse_dump("\n".join(sktr_uia.dump_lines(roots, 40)))
        flat = lambda rs: [e.element_info.automation_id for r in rs for _d, e, _p in sktr_uia.walk(r, 0, 40)]  # noqa: E731
        self.assertEqual(flat(again), flat(roots))
        self.assertGreater(len(flat(roots)), 20)


class ReadOnlyTests(unittest.TestCase):
    def setUp(self):
        FakeElem.calls = []

    def test_dump_and_find_call_no_input_method(self):
        with TempDir() as d:
            code, out, err = run_main(lambda a: sktr_uia.main(a, lambda p: fake_mo2()), ["dump", "ModOrganizer", str(d / "t.txt")])
            self.assertEqual(code, 0, err)
            self.assertIn("auto_id=%r" % RUN_ID, read(d / "t.txt"))
            code, out, err = run_main(lambda a: sktr_uia.main(a, lambda p: fake_mo2()), ["find", "ModOrganizer", "--name", "Run"])
            self.assertEqual(code, 0, err)
        self.assertEqual(FakeElem.calls, [])

    def test_invoke_refused_without_flag(self):
        code, out, err = run_main(lambda a: sktr_uia.main(a, lambda p: fake_mo2()), ["invoke", "ModOrganizer", "--auto-id", RUN_ID])
        self.assertEqual(code, 4)
        self.assertIn("not proven", err)
        self.assertEqual(FakeElem.calls, [])

    def test_invoke_with_flag_calls_exactly_one(self):
        code, out, err = run_main(lambda a: sktr_uia.main(a, lambda p: fake_mo2()),
                                  ["invoke", "ModOrganizer", "--auto-id", RUN_ID, "--unproven-invoke"])
        self.assertEqual(code, 0, err)
        self.assertEqual(FakeElem.calls, [("invoke", RUN_ID)])


if __name__ == "__main__":
    unittest.main()
