import json
import struct
import unittest
import zlib

from _helpers import TempDir, env, run_main
import sktr_shot


def png(path, w, h, pixel, ctype=2, filt=0):
    """An 8-bit PNG of one colour; filt sets every row's filter type (the decoder must undo it)."""
    bpp = {0: 1, 2: 3, 6: 4}[ctype]
    row = bytes(pixel) * w
    raw, prev = b"", bytes(len(row))
    for _ in range(h):
        if filt == 0:
            enc = row
        elif filt == 1:
            enc = bytes((row[i] - (row[i - bpp] if i >= bpp else 0)) & 255 for i in range(len(row)))
        elif filt == 2:
            enc = bytes((row[i] - prev[i]) & 255 for i in range(len(row)))
        elif filt == 3:
            enc = bytes((row[i] - (((row[i - bpp] if i >= bpp else 0) + prev[i]) >> 1)) & 255 for i in range(len(row)))
        else:
            def paeth(a, b, c):
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                return a if pa <= pb and pa <= pc else b if pb <= pc else c
            enc = bytes((row[i] - paeth(row[i - bpp] if i >= bpp else 0, prev[i], prev[i - bpp] if i >= bpp else 0)) & 255
                        for i in range(len(row)))
        raw += bytes([filt]) + enc
        prev = row

    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, ctype, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))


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



class WindowModeTests(unittest.TestCase):
    ARGS = ["E1-F04", "dt", "--epoch", "E1", "--window", "4242"]

    def test_no_screen_fallback_in_window_mode(self):
        called = []
        def screen(p):
            called.append("screen")
            png(p, 16, 16, (200, 200, 200))
        def broken(p):
            raise RuntimeError("PrintWindow failed")
        with TempDir() as d:
            grabbers = [("printwindow", broken), ("mss", screen), ("powershell", screen)]
            code, out, err = run_main(lambda a: sktr_shot.main(a, grabbers), self.ARGS + ["--out-root", str(d)])
            self.assertEqual(code, 1)
            self.assertEqual(called, [])

    def test_black_frame_exit_6_and_lit_frame_ok(self):
        with TempDir() as d:
            code, out, err = run_main(lambda a: sktr_shot.main(a, [("printwindow", lambda p: png(p, 32, 32, (0, 0, 0)))]),
                                      self.ARGS + ["--out-root", str(d)])
            self.assertEqual(code, 6)
            self.assertIn("nonblack=0.000", out)
            self.assertIn("black frame", err)
            code, out, err = run_main(lambda a: sktr_shot.main(a, [("printwindow", lambda p: png(p, 32, 32, (90, 120, 30)))]),
                                      self.ARGS + ["--out-root", str(d)])
            self.assertEqual(code, 0, err)
            self.assertIn("size=32x32 nonblack=1.000", out)

    def test_image_name_resolved_from_process_list(self):
        with TempDir() as d:
            procs = d / "procs.json"
            procs.write_text(json.dumps([{"name": "Starfield.exe", "pid": 777}]), encoding="utf-8")
            with env(SKTR_FAKE_PROCS=str(procs)):
                self.assertEqual(sktr_shot.window_pid("Starfield"), 777)
                with self.assertRaises(RuntimeError):
                    sktr_shot.window_pid("Other.exe")

    def test_decoder_undoes_every_filter_and_colour_type(self):
        with TempDir() as d:
            for filt in range(5):
                for ctype, px in ((2, (10, 200, 40)), (6, (10, 200, 40, 255)), (0, (180,))):
                    f = d / ("f%d-%d.png" % (filt, ctype))
                    png(f, 17, 9, px, ctype, filt)
                    w, h, lit = sktr_shot.png_nonblack(f, step=1)
                    self.assertEqual((w, h, lit), (17, 9, 1.0), (filt, ctype))
                f = d / ("dark%d.png" % filt)
                png(f, 17, 9, (5, 5, 5), 2, filt)
                self.assertEqual(sktr_shot.png_nonblack(f, step=1)[2], 0.0)


if __name__ == "__main__":
    unittest.main()
