import os
import shutil
import unittest
from pathlib import Path

from _helpers import FIX, PC, TempDir, env, read, run_main
import sktr_xedit

XFIX = FIX / "xedit"


def layout(d):
    tools = d / "Tools" / "SF1Edit"
    tools.mkdir(parents=True)
    shutil.copyfile(XFIX / "fake_sf1edit.py", tools / "fake_sf1edit.py")
    (d / "overwrite").mkdir()
    (d / "Data").mkdir()
    (d / "plugins.txt").write_text("*Starfield.esm\n", encoding="utf-8")
    return tools / "fake_sf1edit.py"


def X(d, fake, *extra):
    return run_main(sktr_xedit.main, ["run", "SkTr_Report.pas", "--launch", "direct", "--sf1edit", str(fake),
                                      "--overwrite", str(d / "overwrite"), "--data", str(d / "Data"),
                                      "--plugins", str(d / "plugins.txt"), "--out", str(d / "out" / "r.txt"),
                                      "--work", str(d / "work"), "--timeout", "60"] + list(extra))


class XeditTests(unittest.TestCase):
    def test_scripts_are_read_only(self):
        for pas in sorted((PC / "xedit").glob("*.pas")):
            with self.subTest(pas=pas.name):
                self.assertEqual(sktr_xedit.pas_violations(read(pas)), [])

    def test_control_script_flagged(self):
        bad = sktr_xedit.pas_violations(read(FIX / "xedit-writes" / "SkTr_Writes.pas"))
        self.assertGreaterEqual(len(bad), 13)
        self.assertFalse(any("method Add" in b for b in bad))

    def test_save_outside_report_folder_flagged(self):
        climb = "begin sl.SaveToFile(ProgramPath + 'SkTr-reports\\..\\..\\Data\\x.txt'); end."
        self.assertTrue(any(".." in b for b in sktr_xedit.pas_violations(climb)))
        ok = "begin sl.SaveToFile(ProgramPath + 'SkTr-reports\\SkTr_Report.txt'); end."
        self.assertEqual(sktr_xedit.pas_violations(ok), [])

    def test_clean_run(self):
        with TempDir() as d:
            fake = layout(d)
            code, out, err = X(d, fake, "--gate")
            self.assertEqual(code, 0, out + err)
            self.assertIn("XEDIT OK", out)
            self.assertIn("HEADER GATE OK", out)
            self.assertTrue((d / "out" / "r.txt").is_file())
            self.assertTrue((fake.parent / "Edit Scripts" / "SkTr_Report.pas").is_file())

    def test_overwrite_after_run_fails(self):
        with TempDir() as d:
            fake = layout(d)
            with env(FAKE_XEDIT_OVERWRITE=str(d / "overwrite")):
                code, out, err = X(d, fake)
            self.assertEqual(code, 3, out + err)
            self.assertIn("SkipTracer.esm", err)
            self.assertTrue((d / "overwrite" / "SkipTracer.esm").is_file())   # never deleted by the tool

    def test_overwrite_before_run_refused(self):
        with TempDir() as d:
            fake = layout(d)
            (d / "overwrite" / "leftover.txt").write_text("x", encoding="utf-8")
            code, out, err = X(d, fake)
            self.assertEqual(code, 4)

    def test_short_list_and_mo2_command(self):
        with TempDir() as d:
            fake = layout(d)
            code, out, err = X(d, fake, "--short")
            self.assertEqual(code, 0, err)
            self.assertEqual((d / "work" / "short-plugins-SkTr-dev.txt").read_bytes(),
                             b"*Starfield.esm\r\n*SFBGS003.esm\r\n*SkipTracer.esm\r\n")

        class A:
            data = r"E:\SkipTracerDev\Stock Game\Data"; build_refs = False; launch = "mo2"
            mo2 = r"E:\SkipTracerDev\MO2\ModOrganizer.exe"; profile = "SkTr-dev"
        cmd = sktr_xedit.build_command(A, Path(r"E:\SkipTracerDev\Tools\SF1Edit\SF1Edit64.exe"), "SkTr_Report.pas",
                                       Path(r"E:\SkipTracerDev\MO2\profiles\SkTr-dev\plugins.txt"))
        self.assertEqual(cmd[1:4], ["-p", "SkTr-dev", "run"])
        self.assertIn("-nobuildrefs", cmd[-1])
        self.assertIn(r'"-D:E:\SkipTracerDev\Stock Game\Data\\"', cmd[-1])

    def test_header_gate(self):
        self.assertEqual(sktr_xedit.header_gate(read(XFIX / "good-report.txt")), [])
        problems = sktr_xedit.header_gate(read(XFIX / "bad-report.txt"))
        self.assertTrue(any("MASTERS" in p for p in problems))
        self.assertTrue(any("MEDIUM" in p for p in problems))
        self.assertTrue(any("LOCALIZED" in p for p in problems))
        self.assertTrue(any("OVERRIDES" in p for p in problems))
        self.assertEqual(sktr_xedit.sig_counts(read(XFIX / "good-report.txt")), {"GLOB": 2, "QUST": 10})

    def test_header_gate_empty_plugin_has_no_slot(self):
        line = ("FILE=SkipTracer.esm MASTERS=Starfield.esm,SFBGS003.esm MEDIUM=1 LOCALIZED=0 OVERRIDES=0 ITM=0 "
                "DELETED=0 HITME=0 ERRORS=0 SKIPPED_SIGS= RECORDS=%s SLOT= OUTOFRANGE=0 FLAGS=0x00000401 SIGCOUNTS=\n")
        self.assertEqual(sktr_xedit.header_gate(line % "0"), [])
        self.assertTrue(any("SLOT" in p for p in sktr_xedit.header_gate(line % "3")))


if __name__ == "__main__":
    unittest.main()
