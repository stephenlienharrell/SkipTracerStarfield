import unittest

import numpy as np

from _helpers import TempDir, run_main
import sktr_audio as a

SR = 48000


def tone(sec, freq=440.0, amp=0.3):
    t = np.arange(int(sec * SR)) / SR
    return (amp * np.sin(2 * np.pi * freq * t)).astype(np.float32)


class AudioTests(unittest.TestCase):
    def test_level_played_and_silent(self):
        rng = np.random.default_rng(1)
        noise = (rng.standard_normal(2 * SR) * 1e-4).astype(np.float32)
        with TempDir() as d:
            a.write_wav(d / "line.wav", np.concatenate([noise, tone(2.0)]), SR)
            code, out, _ = run_main(a.main, ["level", "--wav", str(d / "line.wav")])
            self.assertEqual(code, 0, out)
            self.assertIn("PLAYED", out)
            a.write_wav(d / "quiet.wav", np.concatenate([noise, noise]), SR)
            code, out, _ = run_main(a.main, ["level", "--wav", str(d / "quiet.wav")])
            self.assertEqual(code, 1)
            self.assertIn("SILENT", out)

    def test_wave_fallback_matches(self):
        with TempDir() as d:
            a.write_wav(d / "t.wav", tone(0.5), SR)
            x, sr = a.read_wav(d / "t.wav")
            self.assertEqual(sr, SR)
            self.assertAlmostEqual(float(np.max(np.abs(x))), 0.3, places=2)

    def test_joins(self):
        smooth = np.concatenate([tone(0.5, 300), tone(0.5, 300)])            # continuous phase: clean join at 0.5
        gap = np.concatenate([tone(0.5, 300), np.zeros(int(0.4 * SR), np.float32), tone(0.5, 300)])
        click = tone(1.0, 300).copy()
        click[int(0.5 * SR)] = 0.95
        step = np.concatenate([tone(0.5, 300, 0.3), tone(0.5, 300, 0.03)])
        with TempDir() as d:
            for name, sig, at in (("smooth", smooth, "0.5"), ("gap", gap, "0.6"), ("click", click, "0.5"), ("step", step, "0.5")):
                a.write_wav(d / (name + ".wav"), sig, SR)
            code, out, _ = run_main(a.main, ["joins", str(d / "smooth.wav"), "--at", "0.5"])
            self.assertEqual(code, 0, out)
            for name, at, word in (("gap", "0.6", "gap"), ("click", "0.5", "click"), ("step", "0.5", "level step")):
                with self.subTest(name=name):
                    code, out, _ = run_main(a.main, ["joins", str(d / (name + ".wav")), "--at", at])
                    self.assertEqual(code, 1, out)
                    self.assertIn(word, out)
            (d / "smooth.wav.joins.txt").write_text("# splice points\n0.5\n", encoding="utf-8")
            code, out, _ = run_main(a.main, ["joins", str(d / "smooth.wav"), "--wem", str(d / "smooth.wav")])
            self.assertIn("HASH wav=", out)
            self.assertIn("JOINS n=1 flagged=0", out)

    def test_spectrum(self):
        rng = np.random.default_rng(2)
        white = (rng.standard_normal(SR) * 0.1).astype(np.float32)
        spec = np.fft.rfft(white)
        f = np.fft.rfftfreq(len(white), 1 / SR)
        spec[(f < 300) | (f > 3400)] = 0
        band = np.fft.irfft(spec, n=len(white)).astype(np.float32)
        with TempDir() as d:
            a.write_wav(d / "white.wav", white, SR)
            a.write_wav(d / "band.wav", band, SR)
            code, out, _ = run_main(a.main, ["spectrum", str(d / "band.wav")])
            self.assertEqual(code, 0, out)
            code, out, _ = run_main(a.main, ["spectrum", str(d / "white.wav")])
            self.assertEqual(code, 1, out)


if __name__ == "__main__":
    unittest.main()
