import shutil
import unittest

from _helpers import FIX, TempDir, read, run_main, write
import sktr_log

LOGS = FIX / "logs"


def L(*argv):
    return run_main(sktr_log.main, list(argv))


class ParseTests(unittest.TestCase):
    def test_sktr_kinds(self):
        self.assertEqual(sktr_log.parse_sktr("SKTR|MARK|E1-F02"), ("MARK", ["E1-F02"]))
        self.assertEqual(sktr_log.parse_sktr("sktr|state|band=1"), ("STATE", ["KV", "band", "1"]))
        self.assertEqual(sktr_log.parse_sktr("SKTR|STATE|director=phase=quiet|timer=3.5"),
                         ("STATE", ["KV", "director", "phase=quiet|timer=3.5"]))
        self.assertEqual(sktr_log.parse_sktr("SKTR|STATE|END|id=7|lines=9")[1][0], "END")
        self.assertEqual(sktr_log.parse_sktr("SKTR|SCENE|SkTr_Scene_X|intro"), ("SCENE", ["SkTr_Scene_X", "intro"]))
        self.assertIsNone(sktr_log.parse_sktr("[Core] init"))

    def test_timestamps(self):
        e = sktr_log.read_entries(LOGS / "commands.log")
        self.assertEqual(e[0].ts.hour, 22)
        m = sktr_log.TS_RE.match("[01/02/2026 - 12:05:01AM] x")
        self.assertEqual(sktr_log.parse_ts(m).hour, 0)

    def test_retail_timestamp_form(self):
        # WP-006: the retail game writes "[hh:mm:ss] text" (WP-005 bor evidence); dumps in that form must read too.
        m = sktr_log.TS_RE.match("[16:37:29] SKTR|MARK|X")
        self.assertIsNotNone(m)
        self.assertEqual(m.group(8), "SKTR|MARK|X")
        self.assertEqual((sktr_log.parse_ts(m).hour, sktr_log.parse_ts(m).minute), (16, 37))
        with TempDir() as d:
            log = d / "Papyrus.0.log"
            lines = ["[16:36:51] Papyrus log opened (PC-64)"]
            for i in (1, 2):
                lines += ["[16:37:%02d] SKTR|STATE|BEGIN|id=%d" % (i, i), "[16:37:%02d] SKTR|STATE|band=%d" % (i, i),
                          "[16:37:%02d] SKTR|STATE|END|id=%d|lines=1" % (i, i)]
            write(log, "\n".join(lines) + "\n", crlf=True)
            code, out, err = L("diff-state", "--log", str(log))
            self.assertEqual(code, 0, out + err)
            self.assertIn("DIFF a=1 b=2 changed=1", out)

    def test_spec_dump(self):
        entries = sktr_log.read_entries(FIX / "sktr-format" / "spec.log")
        dumps = sktr_log.extract_dumps(entries)
        self.assertEqual(len(dumps), 1)
        d = dumps[0]
        self.assertTrue(d.complete, d.problem)
        self.assertEqual(d.id, "7")
        self.assertEqual(len(d.pairs), 9)
        dd = d.as_dict()
        self.assertEqual(dd["director"], "phase=quiet|timer=3.5")
        self.assertEqual(dd["roster[1]"], "03:Active")
        self.assertEqual(dd["roster[2]"], "07:Parked")
        self.assertEqual(dd["debug_mode"], "1")

    def test_bad_count_and_open_dump(self):
        dumps = sktr_log.extract_dumps(sktr_log.read_entries(FIX / "sktr-format" / "bad-count.log"))
        self.assertEqual([d.complete for d in dumps], [False, False])
        self.assertIn("lines=4", dumps[0].problem)
        self.assertIn("no END", dumps[1].problem)


class CommandTests(unittest.TestCase):
    def test_timeline_count_rate(self):
        log = str(LOGS / "commands.log")
        code, out, _ = L("timeline", "--log", log)
        self.assertEqual(code, 0)
        self.assertIn("TIMELINE lines=25", out)
        code, out, _ = L("count", "[Director] tick", "--log", log)
        self.assertIn("COUNT 3", out)
        code, out, _ = L("rate", "--log", log)
        self.assertEqual(code, 1)           # three identical lines inside one minute
        self.assertIn("over=1", out)
        code, out, _ = L("rate", "--log", log, "--max", "3")
        self.assertEqual(code, 0)

    def test_diff_and_roster(self):
        log = str(LOGS / "commands.log")
        code, out, _ = L("diff-state", "--log", log)
        self.assertEqual(code, 0)
        self.assertIn("~ band: 1 -> 2", out)
        self.assertIn("+ roster.11.status=Active", out)
        self.assertIn("- roster.07.status=Parked", out)
        self.assertIn("DIFF a=1 b=2 changed=3 added=1 removed=1", out)
        code, out, _ = L("roster-diff", "--log", log)
        self.assertIn("[03]", out)
        self.assertIn("entries_changed=3", out)
        self.assertNotIn("band", out)

    def test_state_and_hb_and_wait(self):
        log = str(LOGS / "commands.log")
        code, out, _ = L("state", "--log", log)
        self.assertEqual(code, 0)
        self.assertIn("STATE id=2 lines=5 complete", out)
        code, out, _ = L("state", "--log", str(FIX / "sktr-format" / "bad-count.log"))
        self.assertEqual(code, 3)
        code, out, _ = L("hb", "--log", log)
        self.assertIn("HB n=3", out)
        self.assertIn("max=310", out)
        code, out, _ = L("wait", r"SKTR\|STATE\|END\|id=2", "--log", log, "--timeout", "1")
        self.assertEqual(code, 0)
        code, out, _ = L("wait", "never there", "--log", log, "--timeout", "0.6")
        self.assertEqual(code, 1)

    def test_summary_clean_and_stackdump(self):
        code, out, _ = L("summary", "--log", str(LOGS / "clean.log"), "--no-baseline")
        self.assertEqual(code, 0, out)
        self.assertIn("bad_hits=0", out)
        code, out, _ = L("summary", "--log", str(LOGS / "stackdump.log"), "--no-baseline")
        self.assertEqual(code, 1)
        self.assertIn("stack_dumps=1", out)
        self.assertIn("HIT stack-dump", out)

    def test_each_badpattern_class(self):
        for cls in ("cannot-bind", "script-missing", "missing-property", "none-object", "stack-dump"):
            with self.subTest(cls=cls):
                code, out, _ = L("summary", "--log", str(FIX / "badpatterns" / (cls + ".log")), "--no-baseline")
                self.assertEqual(code, 1)
                self.assertIn("HIT %s " % cls, out)

    def test_baseline(self):
        args = ["summary", "--log", str(FIX / "baseline" / "session.log")]
        code, out, _ = L(*args, "--baseline", str(FIX / "baseline" / "vanilla-baseline.log"))
        self.assertIn("bad_hits=1 sktr_bad_hits=1 baseline_removed=1", out)
        code, out, _ = L(*args, "--no-baseline")
        self.assertIn("bad_hits=2 sktr_bad_hits=1 baseline_removed=0", out)

    def test_match_case_and_slot(self):
        log = str(LOGS / "match.log")
        code, out, _ = L("timeline", "--log", log, "--slot", "FD01")
        self.assertIn("TIMELINE lines=5", out)
        self.assertNotIn("FD000E93", out)
        self.assertNotIn("FD020B11", out)
        self.assertIn("skTR_Proto", out)
        code, out, _ = L("timeline", "--log", log)
        self.assertIn("TIMELINE lines=4", out)
        code, out, err = L("timeline", "--log", log, "--slot", "FD00")
        self.assertEqual(code, 2)
        with TempDir() as d:
            rep = write(d / "r.txt", "FILE=SkipTracer.esm SLOT=FD01\n")
            code, out, _ = L("timeline", "--log", log, "--report", str(rep))
            self.assertIn("TIMELINE lines=5", out)

    def test_frametimes(self):
        with TempDir() as d:
            rows = "Application,MsBetweenPresents\n" + "".join("Starfield.exe,%s\n" % v for v in [16.7] * 99 + [50.0])
            p = write(d / "pm.csv", rows)
            code, out, _ = L("frametimes", str(p))
            self.assertEqual(code, 0)
            self.assertIn("FRAMES n=100", out)
            self.assertIn("low1_fps=20.0", out)


class RotationTests(unittest.TestCase):
    def test_mark_survives_rotation(self):
        rot = LOGS / "rotation"
        with TempDir() as d:
            logs, state = d / "logs", d / "marks"
            logs.mkdir()
            shutil.copyfile(rot / "session-a-before.log", logs / "Papyrus.0.log")
            code, out, _ = L("mark", "E1-ROT", "--log-dir", str(logs), "--state-dir", str(state))
            self.assertEqual(code, 0, out)
            with open(logs / "Papyrus.0.log", "a", encoding="utf-8", newline="") as fh:
                fh.write(read(rot / "session-a-after.log"))
            (logs / "Papyrus.0.log").rename(logs / "Papyrus.1.log")      # the game restarts
            shutil.copyfile(rot / "session-b.log", logs / "Papyrus.0.log")
            case = write(d / "E1-ROT.txt", "ID: E1-ROT\nLOG: exactly 3 /\\[Core\\] version check/\nLOG: none /\\[Core\\] init/\n"
                         "LOG: exactly 1 /\\[Debug\\] load message/\n", crlf=True)
            code, out, _ = L("check", "E1-ROT", "--case", str(case), "--log-dir", str(logs), "--state-dir", str(state))
            self.assertEqual(code, 0, out)
            self.assertIn("CHECK E1-ROT PASS", out)
            code, out, _ = L("check", "E1-ROT", "--expect", "exactly 4 /version check/", "--log-dir", str(logs), "--state-dir", str(state))
            self.assertEqual(code, 1)

    def test_marker_line_without_mark_file(self):
        with TempDir() as d:
            logs = d / "logs"
            logs.mkdir()
            shutil.copyfile(LOGS / "commands.log", logs / "Papyrus.0.log")
            code, out, _ = L("check", "E1-T01", "--expect", "exactly 2 /\\[Core\\] init/", "--expect", "errors 0",
                             "--expect", "state band=2", "--no-baseline", "--log-dir", str(logs), "--state-dir", str(d / "m"))
            self.assertEqual(code, 0, out)

    def test_crlf_log(self):
        with TempDir() as d:
            p = write(d / "crlf.log", read(LOGS / "commands.log"), crlf=True)
            code, out, _ = L("diff-state", "--log", str(p))
            self.assertIn("changed=3 added=1 removed=1", out)


if __name__ == "__main__":
    unittest.main()
