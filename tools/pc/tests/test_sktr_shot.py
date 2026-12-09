import struct
import unittest
import zlib

from _helpers import TempDir, run_main
import sktr_shot


def tiny_png(path):
    raw = b"\x00\xff\x00\x00"
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))


class ShotTests(unittest.TestCase):
    def test_path_fallback_and_no_overwrite(self):
        def broken(p):
            raise RuntimeError("no display")
        with TempDir() as d:
            grabbers = [("mss", broken), ("fake", tiny_png)]
            args = ["E1-F04", "dt-page1", "--epoch", "E1", "--build", "3", "--out-root", str(d)]
            code, out, err = run_main(lambda a: sktr_shot.main(a, grabbers), args)
            self.assertEqual(code, 0, err)
            self.assertIn("via=fake", out)
            self.assertTrue((d / "E1" / "build-3" / "E1-F04-dt-page1.png").is_file())
            code, out, err = run_main(lambda a: sktr_shot.main(a, grabbers), args)
            self.assertTrue((d / "E1" / "build-3" / "E1-F04-dt-page1-2.png").is_file())

    def test_all_fail(self):
        def broken(p):
            raise RuntimeError("no display")
        with TempDir() as d:
            code, out, err = run_main(lambda a: sktr_shot.main(a, [("mss", broken)]), ["E1-F04", "x", "--epoch", "E1", "--out-root", str(d)])
            self.assertEqual(code, 1)

    def test_bad_names(self):
        with TempDir() as d:
            code, out, err = run_main(sktr_shot.main, ["../x", "y", "--epoch", "E1", "--out-root", str(d)])
            self.assertEqual(code, 2)
            code, out, err = run_main(sktr_shot.main, ["E1-F04", "y", "--epoch", "R1", "--out-root", str(d)])
            self.assertEqual(code, 2)


if __name__ == "__main__":
    unittest.main()
