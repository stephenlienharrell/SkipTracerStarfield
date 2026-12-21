"""Tests for wp023_delivery.py (how a vanilla line is spoken, and splices whose pieces match):
    python -m unittest discover -s tests/gates/WP-023/bor -t tests/gates/WP-023/bor -p "test_*.py"

Everything runs on synthetic data: harmonic tones, noise, and a small fake voice written to a temp folder. No game file,
no vanilla audio, no speech recognizer.
"""

from __future__ import annotations

import csv
import math
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import numpy as np  # noqa: E402

import wp023_delivery as dl  # noqa: E402
import wp023_dsp as dsp  # noqa: E402

RATE = 44100


def harmonics(f0: float, first: int = 1, slope: float = 1.0, seconds: float = 0.6, rate: int = RATE, amp: float = 0.3):
    """A voice-like tone: harmonics of f0 up to 4 kHz, each k ** -slope high; first=2 leaves the fundamental out."""
    t = np.arange(int(round(seconds * rate))) / rate
    x = sum(k ** -slope * np.sin(2 * math.pi * f0 * k * t + 0.7 * k * k) for k in range(first, int(4000 / f0) + 1))
    return amp * x / np.abs(x).max()


def measure(x, female: bool, rate: int = RATE) -> dict:
    with tempfile.TemporaryDirectory() as d:
        dsp.write_wav(Path(d) / "a.wav", x, rate)
        return dl.tracks(Path(d) / "a.wav", female)


class MeasureTests(unittest.TestCase):
    def check_pitch(self, t: dict, f0: float) -> None:
        self.assertGreater(float(np.mean(t["f0"] > 0)), 0.9)  # voiced throughout
        off = np.abs(t["f0"][t["f0"] > 0] / f0 - 1)
        self.assertGreater(float(np.mean(off < 0.02)), 0.95)  # no octave jumps

    def test_pitch_of_a_harmonic_tone(self):
        self.check_pitch(measure(harmonics(110.0), False), 110.0)
        self.check_pitch(measure(harmonics(220.0), True), 220.0)

    def test_pitch_without_the_fundamental(self):
        self.check_pitch(measure(harmonics(110.0, first=2), False), 110.0)
        self.check_pitch(measure(harmonics(220.0, first=2), True), 220.0)

    def test_noise_is_unvoiced(self):
        x = 0.1 * np.random.default_rng(23).standard_normal(RATE)
        for female in (False, True):
            t = measure(x, female)
            self.assertLess(float(np.mean(t["f0"] > 0)), 0.05)
            self.assertIsNone(dl.summary({k: v[:3] for k, v in t.items()}))  # too little to measure

    def test_tilt_is_brightness_and_not_level(self):
        soft, bright = harmonics(110.0, slope=2.0), harmonics(110.0, slope=0.5)
        a, b, c = (dl.summary(measure(x, False)) for x in (soft, bright, bright * 0.1))
        self.assertGreater(b["tilt_db"], a["tilt_db"] + 6)
        self.assertAlmostEqual(c["tilt_db"], b["tilt_db"], delta=0.3)
        self.assertAlmostEqual(b["loud_db"] - c["loud_db"], 20.0, delta=0.3)
        self.assertAlmostEqual(b["f0_st"], 12 * math.log2(1.1), delta=0.35)  # semitones above 100 Hz


class WordTests(unittest.TestCase):
    def test_stop_of(self):
        # Since the tone rework a question keeps its own stop ('?'): a piece from a question never ends a statement (R_TYPE)
        for w, want in (("go", ""), ("it's", ""), ("go.", "."), ("What?", "?"), ("\"Now!\"", "."), ("now.\u201d", "."),
                        ("well,", ","), ("wait\u2026", ","), ("no\u2014", ",")):
            self.assertEqual(dl.stop_of(w), want, w)

    def test_stop_of_a_lone_quote_mark_is_no_full_stop(self):
        for w in ("\"", "'", ""):
            self.assertEqual(dl.stop_of(w), "", repr(w))

    def test_norm_word_and_said(self):
        self.assertEqual(dl.norm_word("Don\u2019t,"), "don't")
        self.assertEqual(dl.norm_word("'Captain!'"), "captain")
        self.assertEqual(dl.said("Hold  - position, Deck 9."), ["hold", "position", "deck", "9"])

    def test_match(self):
        self.assertEqual(dl.match("hold position", "Hold, position!"), 1.0)
        self.assertAlmostEqual(dl.match("hold", "Hold position."), 2 / 3)  # a lost word costs
        self.assertLess(dl.match("position hold", "Hold position."), 1.0)  # and so does the order
        self.assertEqual(dl.match("", "Hold position."), 0.0)


class ClassTests(unittest.TestCase):
    def test_auc(self):
        self.assertEqual(dl.auc([5, 6], [1, 2, 3]), 1.0)
        self.assertEqual(dl.auc([1, 2], [5, 6, 7]), 0.0)
        self.assertEqual(dl.auc([4, 4], [4, 4, 4]), 0.5)  # ties say nothing
        self.assertAlmostEqual(dl.auc([2], [3, 1, 2, 0]), 2.5 / 4)  # unsorted input, one tie

    def test_klass_edges(self):
        got = [dl.klass(s, [-1.0, 1.0, 3.0]) for s in (-1.01, -1.0, 0.99, 1.0, 2.99, 3.0)]
        self.assertEqual(got, ["quiet", "normal", "normal", "raised", "raised", "yell"])


class AudioTests(unittest.TestCase):
    def test_trim(self):
        x = np.zeros(RATE)
        a, b = int(0.3 * RATE), int(0.6 * RATE)
        x[a:b] = harmonics(220.0, seconds=0.3)[:b - a]
        y = dl.trim(x, RATE)
        self.assertAlmostEqual(len(y) / RATE, 0.3 + 0.020 + 0.040, delta=0.011)  # two 5 ms frames
        self.assertAlmostEqual(np.flatnonzero(y)[0] / RATE, 0.020, delta=0.006)
        self.assertAlmostEqual(float((y * y).sum()), float((x * x).sum()), places=6)  # none of the word is lost
        self.assertEqual(len(dl.trim(x[a:b], RATE)), b - a)  # nothing to trim: stays inside the array

    def test_resample_48000_to_44100(self):
        x = harmonics(220.0, rate=48000)
        y = dl.resample(x, 48000, 44100)
        self.assertEqual(len(y), round(len(x) * 44100 / 48000))
        f0 = measure(y, True)["f0"]
        self.assertAlmostEqual(float(np.median(f0[f0 > 0])), 220.0, delta=3.0)  # 202 Hz if only the rate label changed
        self.assertAlmostEqual(float(np.sqrt(np.mean(y * y))), float(np.sqrt(np.mean(x * x))), delta=0.002)


class ChooseTests(unittest.TestCase):
    """A fake voice whose score is simply its pitch in semitones above 100 Hz: -1 to 1 normal, 1 to 3 raised, 3 up yell."""

    META = {"voices": {"fakevoice": {"weights": {"f0_st": 1.0, "f0_hi": 0.0, "tilt_db": 0.0, "loud_db": 0.0},
                                     "norm": {k: [0.0, 1.0] for k in dl.FEATS}, "cuts": [-1.0, 1.0, 3.0]}}}

    def voice(self, files: dict):
        """files: name -> (words, score). Every word lasts 0.3 s with 0.1 s of silence around it."""
        with tempfile.TemporaryDirectory() as d:
            p, pack, info, words = Path(d), {}, [["wem", "info"]], [["WEM_FILE", "WORD", "START_S", "END_S", "PROB"]]
            for wem, (text, score) in files.items():
                ws = text.split()
                f0 = np.zeros(40 * len(ws) + 10, np.float32)
                for k, w in enumerate(ws):
                    f0[40 * k + 10:40 * k + 40] = 100.0 * 2 ** (score / 12)
                    words.append([wem, w, "%.2f" % (0.4 * k + 0.1), "%.2f" % (0.4 * k + 0.4), "0.95"])
                pack[wem + "/f0"] = f0
                pack[wem + "/e"] = np.where(f0 > 0, -20.0, -60.0).astype(np.float32)
                pack[wem + "/tilt"] = np.full(len(f0), -10.0, np.float32)
                info.append([wem, "00012345"])
            np.savez(p / "fakevoice.npz", **pack)
            for name, table in (("fakevoice.csv", info), ("fakevoice_words.csv", words)):
                with open(p / name, "w", encoding="utf-8", newline="") as f:
                    csv.writer(f).writerows(table)
            with mock.patch.multiple(dl, OUT=p, TIMING=p, CACHE=p):
                v = dl.Voice("fakevoice", self.META)
                for wem in files:
                    v.tr.get(wem)  # into memory, so the temp folder can go
                v.tr.z.close()
        return v

    def picked(self, files: dict, text: str, classes: tuple):
        sets, have = dl.choose(self.voice(files), text, classes)
        return [[p["wem"] for p in path] for _c, _cl, path in sets], have

    def test_a_yelled_piece_is_not_mixed_into_a_normal_line(self):
        files = {"calm_hold": ("Hold still.", 0.0), "yell_pos": ("position.", 8.0)}
        sets, have = self.picked(files, "Hold position.", ("normal", "raised"))
        self.assertEqual(sets, [])
        self.assertEqual(have["position."]["yell"], 1)  # the words were there: refused for the delivery alone
        # The same recording spoken normally is taken, and a calm one with a worse cut beats the yell.
        self.assertEqual(self.picked({**files, "yell_pos": ("position.", 0.0)}, "Hold position.", ("normal",))[0], [["calm_hold", "yell_pos"]])
        self.assertEqual(self.picked({**files, "calm_pos": ("your position is", 0.2)}, "Hold position.", ("normal",))[0], [["calm_hold", "calm_pos"]])

    def test_pieces_share_one_level_and_only_a_wanted_class(self):
        files = {"hold": ("Hold still.", -0.5), "pos": ("position.", 2.0)}
        self.assertEqual(self.picked(files, "Hold position.", ("normal", "raised"))[0], [])  # both classes wanted, too far apart
        both = {"hold": ("Hold still.", 2.0), "pos": ("position.", 2.0)}
        self.assertEqual(self.picked(both, "Hold position.", ("normal",))[0], [])
        self.assertEqual(self.picked(both, "Hold position.", ("normal", "raised"))[0], [["hold", "pos"]])

    def test_a_missing_word_gives_nothing(self):
        files = {"hold": ("Hold still.", 0.0), "pos": ("position.", 0.0)}
        sets, have = self.picked(files, "Hold that position.", ("normal", "raised"))
        self.assertEqual(sets, [])
        self.assertEqual(sorted(have), ["Hold", "position."])

    def test_an_uncut_recording_comes_first(self):
        files = {"hold": ("Hold still.", 0.0), "pos": ("position.", 0.0), "whole": ("Hold position.", 0.0)}
        sets, _have = self.picked(files, "Hold position.", ("normal",))
        self.assertEqual(sets[0], ["whole"])
        self.assertIn(["hold", "pos"], sets)


if __name__ == "__main__":
    unittest.main()
