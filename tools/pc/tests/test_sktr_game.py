"""sktr_game.py on the fake layout of fakes141/ (WP-141 leaf 141.2). The game, MO2 and tasklist are fakes; the
restore, records and INI logic are the real code."""
import json
import subprocess
import sys
import unittest
from pathlib import Path

from _helpers import TempDir, env, run_main
import sktr_game

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / "fakes141"))
import layout  # noqa: E402


def session(d, *extra, mode=None, busy=None):
    L = layout.make(d)
    e = dict(L["env"])
    if mode:
        e["SKTR_FAKE_MODE"] = mode
    if busy:
        Path(e["SKTR_FAKE_PROCS"]).write_text(json.dumps(busy), encoding="utf-8")
    args = ["run", "--id", "T1", "--bat-line", "coc qasmoke", "--mo2", L["paths"]["mo2"], "--out", L["paths"]["out"],
            "--poll", "0.05", "--mo2-grace", "0.3", "--start-timeout", "10", "--timeout", "20"] + list(extra)
    with env(**e):
        code, out, err = run_main(sktr_game.main, args)
    return L, code, out, err


class IniTests(unittest.TestCase):
    def test_set_existing_key_keeps_other_lines(self):
        t = "[Papyrus]\nbEnableTrace=1\n\n[General]\nsStartingConsoleCommand=\nsFoo=bar\n"
        got = sktr_game.ini_set(t, "general", "sstartingconsolecommand", "bat sktr_x")
        self.assertEqual(got, "[Papyrus]\nbEnableTrace=1\n\n[General]\nsStartingConsoleCommand=bat sktr_x\nsFoo=bar\n")

    def test_add_key_to_section_and_new_section(self):
        t = "[General]\nsFoo=bar\n\n[Display]\nbFull Screen=1\n"
        got = sktr_game.ini_set(t, "General", "sStartingConsoleCommand", "bat a")
        self.assertIn("[General]\nsFoo=bar\nsStartingConsoleCommand=bat a\n\n[Display]", got)
        got = sktr_game.ini_set("[A]\nx=1\n", "B", "y", "2")
        self.assertEqual(got, "[A]\nx=1\n\n[B]\ny=2\n")

    def test_value_with_spaces_in_key(self):
        got = sktr_game.ini_set("[Display]\nbFull Screen=1\n", "Display", "bFull Screen", "0")
        self.assertEqual(got, "[Display]\nbFull Screen=0\n")


class LogTests(unittest.TestCase):
    def test_counts_on_the_bor_p2_log(self):
        log = Path(sktr_game.__file__).resolve().parents[2] / "tests/gates/WP-205/evidence/P2/runs/p2-run1/SkTr_Probe.user.log"
        text = log.read_text(encoding="utf-8")
        c = sktr_game.count_log(text, r"SKTR\|PROBE\|PASS", sktr_game.DEFAULT_FAIL)
        self.assertGreaterEqual(c["done"], 1)
        self.assertGreaterEqual(c["pass"], 1)

    def test_fail_regex_ignores_counters(self):
        text = "SKTR|DONE|X|pass=3 fail=0\nSKTR|X|core|PASS ok\n"
        self.assertEqual(sktr_game.count_log(text, sktr_game.DEFAULT_DONE, sktr_game.DEFAULT_FAIL)["fail"], 0)
        self.assertEqual(sktr_game.count_log(text + "SKTR|X|core1|FAIL down\n", sktr_game.DEFAULT_DONE, sktr_game.DEFAULT_FAIL)["fail"], 1)

    def test_check_log_command(self):
        with TempDir() as d:
            f = d / "u.log"
            f.write_text("SKTR|X|a|PASS\nSKTR|DONE|X|pass=1 fail=0\n", encoding="utf-8")
            self.assertEqual(run_main(sktr_game.main, ["check-log", str(f)])[0], 0)
            f.write_text("SKTR|X|a|FAIL\nSKTR|DONE|X|pass=0 fail=1\n", encoding="utf-8")
            self.assertEqual(run_main(sktr_game.main, ["check-log", str(f)])[0], 1)


class SessionTests(unittest.TestCase):
    def test_self_quit_restores_everything(self):
        with TempDir() as d:
            L, code, out, err = session(d)
            self.assertEqual(code, 0, out + err)
            p = Path(L["paths"]["profile"])
            for n, t in L["profile_files"].items():
                self.assertEqual((p / n).read_bytes(), t.encode("utf-8"), n)
            self.assertEqual(list(Path(L["paths"]["game_root"]).iterdir()), [])
            cat = Path(L["paths"]["localappdata"]) / "ContentCatalog.txt"
            self.assertEqual(cat.read_bytes(), layout.CATALOG.encode("utf-8"))
            seen = json.loads((Path(L["paths"]["state"]) / "seen.json").read_text(encoding="utf-8"))
            self.assertEqual(seen["ini_cmd"], "bat sktr_T1")
            self.assertEqual(seen["bat_text"], "coc qasmoke\r\n")
            self.assertTrue(seen["fullscreen_off"])
            o = Path(L["paths"]["out"])
            for n in ("exit.txt", "SkTr_Harness.user.log", "localappdata-before.txt", "localappdata-backup.txt",
                      "localappdata-after.txt", "localappdata-restored.txt", "localappdata-session.md", "overwrite-after.txt"):
                self.assertTrue((o / n).is_file(), n)
            self.assertIn("EXIT_REASON=SELF", (o / "exit.txt").read_text(encoding="utf-8"))
            sessions = list(Path(L["paths"]["backup_root"]).iterdir())
            self.assertEqual(len(sessions), 1)
            self.assertTrue((sessions[0] / "Pipeline.cache").is_file())
            self.assertTrue((sessions[0] / "profile-SkTr-dev" / "plugins.txt").is_file())
            # Pipeline.cache is kept in the backup, not restored
            self.assertNotEqual((Path(L["paths"]["localappdata"]) / "Pipeline.cache").read_bytes(), (sessions[0] / "Pipeline.cache").read_bytes())

    def test_extra_mod_and_plugin_for_the_run_only(self):
        with TempDir() as d:
            L, code, out, err = session(d, "--mod", "SkTr-Harness", "--plugin", "SkTr_Harness.esm")
            self.assertEqual(code, 0, out + err)
            seen = json.loads((Path(L["paths"]["state"]) / "seen.json").read_text(encoding="utf-8"))
            self.assertIn("+SkTr-Harness\r\n", seen["modlist"])
            self.assertIn("*SkTr_Harness.esm", seen["plugins"])
            self.assertNotIn("SkTr-Harness", (Path(L["paths"]["profile"]) / "modlist.txt").read_text(encoding="utf-8"))

    def test_fail_line_gives_exit_1(self):
        with TempDir() as d:
            L, code, out, err = session(d, mode="fail")
            self.assertEqual(code, 1, out + err)
            self.assertIn("log_fail=1", out)

    def test_hang_is_killed_and_restored(self):
        with TempDir() as d:
            L, code, out, err = session(d, "--timeout", "1.5", mode="hang")
            self.assertEqual(code, 7, out + err)
            self.assertIn("EXIT_REASON=KILLED_AT_TIMEOUT", out)
            self.assertEqual((Path(L["paths"]["localappdata"]) / "ContentCatalog.txt").read_bytes(), layout.CATALOG.encode("utf-8"))

    def test_game_never_starts(self):
        with TempDir() as d:
            L, code, out, err = session(d, "--start-timeout", "0.5", mode="no-start")
            self.assertEqual(code, 5, out + err)
            self.assertIn("EXIT_REASON=GAME_NEVER_STARTED", out)

    def test_busy_writes_nothing(self):
        with TempDir() as d:
            L, code, out, err = session(d, busy=[{"name": "CreationKit.exe", "pid": 7}])
            self.assertEqual(code, 6)
            self.assertIn("CreationKit.exe", err)
            self.assertFalse(Path(L["paths"]["backup_root"]).exists())
            self.assertFalse(Path(L["paths"]["out"]).exists())

    def test_overwrite_not_empty_gives_exit_3(self):
        with TempDir() as d:
            L = layout.make(d)
            (Path(L["paths"]["overwrite"]) / "left.txt").write_text("x", encoding="utf-8")
            with env(**L["env"]):
                code, out, err = run_main(sktr_game.main, ["run", "--id", "T3", "--bat-line", "coc qasmoke", "--mo2", L["paths"]["mo2"],
                                                           "--out", L["paths"]["out"], "--poll", "0.05", "--mo2-grace", "0.3"])
            self.assertEqual(code, 3, out + err)

    def test_bad_id_and_missing_bat(self):
        with TempDir() as d:
            L = layout.make(d)
            with env(**L["env"]):
                self.assertEqual(run_main(sktr_game.main, ["run", "--id", "../x", "--bat-line", "a"])[0], 2)
                code, out, err = run_main(sktr_game.main, ["run", "--id", "T4", "--mo2", L["paths"]["mo2"], "--out", L["paths"]["out"]])
            self.assertEqual(code, 2)
            # the run stopped before launch, and what it had backed up is back
            self.assertEqual((Path(L["paths"]["localappdata"]) / "ContentCatalog.txt").read_bytes(), layout.CATALOG.encode("utf-8"))

    def test_restore_command_from_a_session_folder(self):
        with TempDir() as d:
            L, code, out, err = session(d)
            sess = next(Path(L["paths"]["backup_root"]).iterdir())
            prof = Path(L["paths"]["profile"])
            (prof / "plugins.txt").write_text("changed\r\n", encoding="utf-8")
            (Path(L["paths"]["localappdata"]) / "ContentCatalog.txt").write_text("changed", encoding="utf-8")
            with env(**L["env"]):
                code, out, err = run_main(sktr_game.main, ["restore", "--session", str(sess)])
            self.assertEqual(code, 0, err)
            self.assertEqual((prof / "plugins.txt").read_bytes(), L["profile_files"]["plugins.txt"].encode("utf-8"))
            self.assertEqual((Path(L["paths"]["localappdata"]) / "ContentCatalog.txt").read_bytes(), layout.CATALOG.encode("utf-8"))

    def test_records_redact_the_user_folder(self):
        with TempDir() as d:
            L = layout.make(d)
            fake_profile = str(Path(L["paths"]["root"]) / "Users" / "USER")
            with env(USERPROFILE=fake_profile):
                self.assertEqual(sktr_game.redact(fake_profile + "\\AppData"), "C:\\Users\\USER\\AppData")


class ProcsTests(unittest.TestCase):
    def test_fake_list_and_names(self):
        with TempDir() as d:
            f = d / "p.json"
            f.write_text(json.dumps([{"name": "starfield.exe", "pid": 5}, {"name": "x.exe", "pid": 6}]), encoding="utf-8")
            p = sktr_game.Procs(fake=str(f))
            self.assertEqual(p.running(["Starfield.exe"]), [("starfield.exe", 5)])
            self.assertEqual(p.running(["ModOrganizer.exe"]), [])

    def test_path_aware_only_dev_copy_counts(self):
        dev = "E:\\SkipTracerDev\\MO2\\ModOrganizer.exe"
        mine = "E:\\Wabbajack\\My Starfield List\\ModOrganizer.exe"
        with TempDir() as d:
            f = d / "p.json"
            f.write_text(json.dumps([{"name": "ModOrganizer.exe", "pid": 7, "path": mine},
                                     {"name": "ModOrganizer.exe", "pid": 8, "path": dev.lower().replace("\\", "/")},
                                     {"name": "ModOrganizer.exe", "pid": 9},
                                     {"name": "Starfield.exe", "pid": 10, "path": "C:\\Steam\\Starfield.exe"}]),
                         encoding="utf-8")
            p = sktr_game.Procs(fake=str(f))
            at = {"ModOrganizer.exe": [dev]}
            # positive control: name-only sees all three MO2s
            self.assertEqual(len(p.running(["ModOrganizer.exe"])), 3)
            # path-aware: Stephen's MO2 (7) never counts; unreadable path (9) refuses but is never killed
            self.assertEqual(p.running(["ModOrganizer.exe"], at), [("ModOrganizer.exe", 8), ("ModOrganizer.exe", 9)])
            self.assertEqual(p.owned(["ModOrganizer.exe"], at), [("ModOrganizer.exe", 8)])
            # names not in `at` stay name-only (the game blocks wherever it runs from)
            self.assertEqual(p.running(["Starfield.exe"], at), [("Starfield.exe", 10)])

    def test_stephens_mo2_does_not_block_run(self):
        with TempDir() as d:
            f = d / "p.json"
            f.write_text(json.dumps([{"name": "ModOrganizer.exe", "pid": 7,
                                      "path": "E:\\Wabbajack\\My Starfield List\\ModOrganizer.exe"}]), encoding="utf-8")
            p = sktr_game.Procs(fake=str(f))
            self.assertEqual(p.running(sktr_game.BUSY, sktr_game.dev_tools_at()), [])


if __name__ == "__main__":
    unittest.main()
