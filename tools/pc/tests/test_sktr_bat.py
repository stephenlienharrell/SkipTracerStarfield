import unittest

from _helpers import TempDir, run_main, write
import sktr_bat


class BatTests(unittest.TestCase):
    def test_visits_and_cgf(self):
        with TempDir() as d:
            case = write(d / "E1-X01.txt", "ID: E1-X01\nSAVE: NEW\nCONSOLE: coc SkTr_TestCell\nCONSOLE: dbg crime uc 15000\n"
                         "WAIT: SKTR\\|DBG\nCONSOLE: dbg dump\nPASS: x\n", crlf=True)
            (d / "game").mkdir()
            code, out, err = run_main(sktr_bat.main, ["E1-X01", "--case", str(case), "--game-root", str(d / "game")])
            self.assertEqual(code, 0, err)
            first = (d / "game" / "sktr_E1-X01.txt").read_bytes()
            self.assertEqual(first, b'coc SkTr_TestCell\r\ncgf "SkTr:Debug.Run" "crime" "uc" "15000"\r\n')
            self.assertEqual((d / "game" / "sktr_E1-X01_2.txt").read_bytes(), b'cgf "SkTr:Debug.Run" "dump"\r\n')

    def test_dependent_commands_refused(self):
        with TempDir() as d:
            code, out, err = run_main(sktr_bat.main, ["E1-X02", "--line", "dbg band 3", "--line", "dbg dump",
                                                      "--game-root", str(d)])
            self.assertEqual(code, 1)
            self.assertIn("TP-17", err)
            self.assertEqual(list(d.iterdir()), [])
            code, out, err = run_main(sktr_bat.main, ["E1-X03", "--line", "setstage SkTr_Debug 10", "--line", "getstage SkTr_Debug",
                                                      "--game-root", str(d)])
            self.assertEqual(code, 1)

    def test_refuses_forbidden_root(self):
        code, out, err = run_main(sktr_bat.entry, ["E1-X04", "--line", "tgm", "--game-root", r"E:\Wabbajack\My Starfield List\Stock Game"])  # sktr-guard: refusal test input
        self.assertEqual(code, 9)
        self.assertIn("refused", err)


if __name__ == "__main__":
    unittest.main()
