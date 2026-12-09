import unittest

from _helpers import TempDir
import sktr_common as c


class GuardTests(unittest.TestCase):
    FORBIDDEN = [
        r"E:\Wabbajack\My Starfield List\_project\evidence\x.txt",  # sktr-guard: refusal test input
        r"E:\Wabbajack\x",  # sktr-guard: refusal test input
        r"e:/wabbajack/My Starfield List/mods/x",  # sktr-guard: refusal test input
        r"\\?\E:\Wabbajack\My Starfield List\profiles\a.txt",  # sktr-guard: refusal test input
        r"E:\SkipTracerDev\..\Wabbajack\My Starfield List\x",  # sktr-guard: refusal test input
        r"D:\Games\WABBAJACK\list\x",  # sktr-guard: refusal test input
    ]
    ALLOWED = [r"E:\SkipTracerDev\evidence\E1\x.png", r"E:\SkipTracerBackup\saves", "relative/evidence/x.txt"]

    def test_forbidden_paths_refused(self):
        for p in self.FORBIDDEN:
            with self.subTest(p=p):
                self.assertTrue(c.is_under_forbidden(p))
                with self.assertRaises(c.SafetyError):
                    c.guard_write(p)
                with self.assertRaises(c.SafetyError):
                    c.guard_exec(p)

    def test_allowed_paths(self):
        for p in self.ALLOWED:
            with self.subTest(p=p):
                self.assertFalse(c.is_under_forbidden(p))
                c.guard_write(p)

    def test_is_inside(self):
        self.assertTrue(c.is_inside(r"E:\SkipTracerDev\SaveLibrary\NEW", r"E:\SkipTracerDev\SaveLibrary"))
        self.assertTrue(c.is_inside(r"e:\skiptracerdev\savelibrary", r"E:\SkipTracerDev\SaveLibrary\\"))
        self.assertFalse(c.is_inside(r"E:\SkipTracerDev\SaveLibraryX", r"E:\SkipTracerDev\SaveLibrary"))

    def test_crlf_write_and_read(self):
        with TempDir() as d:
            p = d / "x.txt"
            c.write_text_crlf(p, "a\nb\n")
            self.assertEqual(p.read_bytes(), b"a\r\nb\r\n")
            self.assertEqual(c.read_lines(p), ["a", "b"])

    def test_unique_path(self):
        with TempDir() as d:
            (d / "a.png").write_bytes(b"1")
            self.assertEqual(c.unique_path(d / "a.png").name, "a-2.png")


if __name__ == "__main__":
    unittest.main()
