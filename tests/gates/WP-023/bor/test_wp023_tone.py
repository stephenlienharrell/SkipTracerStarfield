"""Tests for the tone rework: wp023_pick.py (one delivery per line, clean edges, question rule, size) and the cut
points of wp023_delivery.py (the measured valley, never outward).
    python -m unittest discover -s tests/gates/WP-023/bor -t tests/gates/WP-023/bor -p "test_*.py"

Synthetic data only: fake voices written to a temp folder and harmonic tones. No game file, no vanilla audio, no speech
recognizer. Every rule has a control: the same input with the one fault removed must pass.
"""
from __future__ import annotations

import csv
import json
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
import wp023_pick as pick  # noqa: E402

RATE = 44100


def piece(text, wem="a", cls="normal", score=0.0, gap_in=None, gap_out=None, dip_in=None, dip_out=None, src_stop=".", i=0, j=0, **kw):
    return dict(text=text, wem=wem, cls=cls, score=score, gap_before_s=gap_in, gap_after_s=gap_out, dip_in_db=dip_in, dip_out_db=dip_out,
                src_stop=src_stop, i=i, j=j, start_s=0.0, end_s=0.3, edge="mid", **kw)


class RuleTests(unittest.TestCase):
    """violations(): each rule flags its fault, and the control without the fault is clean."""

    def test_one_delivery(self):
        ok = [piece("Hold", src_stop=""), piece("position.", wem="b")]
        self.assertEqual(pick.violations(ok, "Hold position."), [])
        mixed = [piece("Hold", src_stop=""), piece("position.", wem="b", cls="yell", score=0.5)]
        self.assertTrue(any(v.startswith("R_ONE classes") for v in pick.violations(mixed, "Hold position.")))
        unmeasured = [piece("Hold", src_stop=""), piece("position.", wem="b", cls="not measured")]
        self.assertTrue(any(v.startswith("R_ONE") for v in pick.violations(unmeasured, "Hold position.")))

    def test_spread(self):
        far = [piece("Hold", src_stop="", score=-0.6), piece("position.", wem="b", score=0.7)]
        self.assertTrue(any(v.startswith("R_SPREAD") for v in pick.violations(far, "Hold position.")))
        near = [piece("Hold", src_stop="", score=-0.5), piece("position.", wem="b", score=0.7)]
        self.assertEqual(pick.violations(near, "Hold position."), [])

    def test_words_must_be_the_line(self):
        short = [piece("Hold", src_stop="")]
        self.assertTrue(any("the pieces say" in v for v in pick.violations(short, "Hold position.")))

    def test_question_rule(self):
        # a question's last word rises: it never ends a statement, nor the middle of a phrase
        q = [piece("Hold", src_stop="?"), piece("position.", wem="b")]
        self.assertTrue(any(v.startswith("R_TYPE") for v in pick.violations(q, "Hold position.")))
        q_end = [piece("Hold", src_stop=""), piece("position.", wem="b", src_stop="?")]
        self.assertTrue(any(v.startswith("R_TYPE") for v in pick.violations(q_end, "Hold position.")))
        # and a question in the line needs one in the source
        self.assertTrue(any(v.startswith("R_TYPE") for v in pick.violations([piece("Ready?")], "Ready?")))
        self.assertEqual(pick.violations([piece("Ready?", src_stop="?")], "Ready?"), [])

    def test_edge_rule(self):
        # b20 line 02: "at home" cut right where "here" ends (no pause in the timing, no dip): refused
        tight = [piece("Make", src_stop=""), piece("at home.", wem="b", gap_in=0.0, dip_in=-0.9)]
        self.assertTrue(any(v.startswith("R_EDGE") for v in pick.violations(tight, "Make at home.")))
        # the same cut with a measured pause of 9 dB, or a 40 ms pause in the timing: clean
        self.assertEqual(pick.violations([tight[0], dict(tight[1], dip_in_db=9.0)], "Make at home."), [])
        self.assertEqual(pick.violations([tight[0], dict(tight[1], gap_before_s=0.04)], "Make at home."), [])
        # unmeasured dip at a tight cut: refused when measuring, allowed only in the cloud's class-only estimate
        un = [tight[0], dict(tight[1], dip_in_db=None)]
        self.assertTrue(any(v.startswith("R_EDGE") for v in pick.violations(un, "Make at home.", mode="measured")))
        self.assertEqual(pick.violations(un, "Make at home.", mode="off"), [])
        # a file edge (gap None) is always clean
        self.assertEqual(pick.violations([piece("Make", src_stop=""), piece("at home.", wem="b", gap_in=None)], "Make at home."), [])

    def test_yell_span(self):
        p = [piece("Hold", src_stop="", span_score=3.5), piece("position.", wem="b", span_score=0.1)]
        self.assertTrue(any(v.startswith("R_YELL") for v in pick.violations(p, "Hold position.", yell_cut=3.0)))
        self.assertEqual(pick.violations(p, "Hold position.", yell_cut=4.0), [])

    def test_size(self):
        four = [piece(w, wem=str(k), src_stop="" if k < 3 else ".") for k, w in enumerate("You're not crew yet.".split())]
        self.assertTrue(any(v.startswith("R_SIZE") for v in pick.violations(four, "You're not crew yet.", "in-person")))
        self.assertEqual(pick.violations(four, "You're not crew yet.", "comms"), [])
        self.assertEqual(pick.max_pieces("in-person/hail"), 3)
        self.assertEqual(pick.max_pieces("helmet"), 5)

    def test_stop_of(self):
        self.assertEqual([pick.stop_of(w) for w in ("go", "go,", "go.", "go!", "go?", "go...", "\"go?\"")], ["", ",", ".", ".", "?", ".", "?"])


class FakeVoice:
    """A picker source from a table: phrase -> pieces."""
    audio, radio, cuts = False, False, [-1.0, 1.0, 3.0]

    def __init__(self, table):
        self.table = table

    def find(self, phrase):
        return [dict(p) for p in self.table.get(" ".join(phrase), [])]


class ChooseTests(unittest.TestCase):
    def test_mixed_classes_give_nothing_and_one_class_gives_a_set(self):
        t = {"hold": [piece("Hold", wem="h", src_stop="", score=0.0)], "position": [piece("position.", wem="p", cls="yell", score=3.5)]}
        sets, have = pick.choose(FakeVoice(t), "Hold position.")
        self.assertEqual(sets, [])
        self.assertEqual(have["position."]["yell"], 1)
        t["position"].append(piece("position.", wem="q", score=0.2))
        sets, _ = pick.choose(FakeVoice(t), "Hold position.")
        self.assertEqual([[p["wem"] for p in path] for _c, _cl, path in sets], [["h", "q"]])
        self.assertTrue(all(not pick.violations(path, "Hold position.") for _c, _cl, path in sets))

    def test_a_tight_cut_is_refused_and_a_clean_one_taken(self):
        t = {"hold": [piece("Hold", wem="h", src_stop="")], "position": [piece("position.", wem="tight", gap_in=0.0, dip_in=1.0)]}
        self.assertEqual(pick.choose(FakeVoice(t), "Hold position.")[0], [])
        t["position"].append(piece("position.", wem="clean", gap_in=0.0, dip_in=12.0))
        sets, _ = pick.choose(FakeVoice(t), "Hold position.")
        self.assertEqual(sets[0][2][1]["wem"], "clean")

    def test_neighbouring_words_of_one_file_are_one_cut(self):
        t = {"stand down": [piece("Stand down.", wem="f", i=0, j=1, src_stop=".", gap_out=0.38)],
             "area secure": [piece("Area secure.", wem="f", i=2, j=3, gap_in=0.38)]}
        sets, _ = pick.choose(FakeVoice(t), "Stand down. Area secure.")
        path = sets[0][2]
        self.assertEqual(len(path), 1)
        self.assertEqual((path[0]["i"], path[0]["j"], path[0]["text"]), (0, 3, "Stand down. Area secure."))

    def test_size_limit_in_the_search(self):
        words = "You're not crew yet.".split()
        t = {pick.norm_word(w): [piece(w, wem="w%d" % k, src_stop="" if k < 3 else ".")] for k, w in enumerate(words)}
        self.assertEqual(pick.choose(FakeVoice(t), "You're not crew yet.", staging="in-person")[0], [])
        self.assertEqual(len(pick.choose(FakeVoice(t), "You're not crew yet.", staging="comms")[0][0][2]), 4)

    def test_preferred_class(self):
        t = {"hold": [piece("Hold", wem="n", src_stop="", score=0.0), piece("Hold", wem="r", src_stop="", cls="raised", score=2.0)],
             "position": [piece("position.", wem="n2", score=0.0), piece("position.", wem="r2", cls="raised", score=2.0)]}
        sets, _ = pick.choose(FakeVoice(t), "Hold position.")
        self.assertEqual(sets[0][1], "normal")
        self.assertEqual({s[1] for s in sets}, {"normal", "raised"})


class CorpusTests(unittest.TestCase):
    """The cloud corpus: words from the timing table, classes from delivery/<voice>.csv, optional sentence and edge tables."""

    def corpus(self, d: Path, sentences=None, edges=None):
        (d / "classes.json").write_text(json.dumps({"voices": {"fv": {"cuts": [-1.0, 1.0, 3.0]}}}))
        with open(d / "fv.csv", "w", newline="") as f:
            w = csv.writer(f)
            w.writerow(["wem", "info", "cls", "score", "f0_st", "tilt_db", "loud_db"])
            w.writerow(["f1", "1", "normal", "0.1", "5", "-10", "-30"])
            w.writerow(["f2", "2", "yell", "3.5", "15", "-2", "-20"])
        with open(d / "fv_words.csv", "w", newline="") as f:
            w = csv.writer(f)
            w.writerow(["VOICE_TYPE", "WEM_FILE", "WORD_INDEX", "WORD", "START_S", "END_S", "PROB"])
            for k, (wd, a, b) in enumerate([("Hold", 0.0, 0.3), ("still.", 0.3, 0.6), ("Your", 1.0, 1.2), ("position.", 1.2, 1.6)]):
                w.writerow(["fv", "f1", k, wd, a, b, 0.99])
            w.writerow(["fv", "f2", 0, "position!", 0.0, 0.4, 0.99])
        for name, rows_ in (("sentences", sentences), ("edges", edges)):
            if rows_:
                (d / name).mkdir()
                with open(d / name / "fv.csv", "w", newline="") as f:
                    csv.writer(f).writerows(rows_)
        return pick.Corpus("fv", d, d)

    def test_file_level_and_gaps(self):
        with tempfile.TemporaryDirectory() as t:
            c = self.corpus(Path(t))
            self.assertEqual(c.level, "file")
            ps = c.find(["position"])
            self.assertEqual(sorted(p["cls"] for p in ps), ["normal", "yell"])
            p = next(p for p in ps if p["wem"] == "f1")
            self.assertEqual((p["gap_before_s"], p["gap_after_s"], p["src_stop"]), (0.0, None, "."))
            h = c.find(["hold"])[0]
            self.assertEqual((h["gap_before_s"], h["gap_after_s"], h["dip_out_db"]), (None, 0.0, None))

    def test_sentence_and_edge_tables(self):
        with tempfile.TemporaryDirectory() as t:
            c = self.corpus(Path(t), sentences=[["wem", "a", "b", "score", "cls", "f0_st", "tilt_db", "loud_db"],
                                                ["f1", "0", "1", "2.0", "raised", "9", "-8", "-25"], ["f1", "2", "3", "0.0", "normal", "5", "-10", "-30"]],
                            edges=[["wem", "i", "dip_db", "valley_s"], ["f1", "0", "12.5", "0.31"], ["f1", "1", "20", "0.8"]])
            self.assertEqual(c.level, "sentence")
            self.assertEqual(c.find(["hold"])[0]["cls"], "raised")
            self.assertEqual(c.find(["hold"])[0]["dip_out_db"], 12.5)
            self.assertEqual(next(p for p in c.find(["position"]) if p["wem"] == "f1")["cls"], "normal")


class ValleyTests(unittest.TestCase):
    """The cut sits in the measured pause, never inside the neighbour; the dip is measured there."""

    def test_valley_finds_the_pause_off_the_timing(self):
        e5 = np.full(200, -20.0)  # 1 s of speech at -20 dB in 5 ms frames
        e5[86:92] = -55.0  # the real pause: 0.430-0.460 s, while the timing says the words meet at 0.400 s
        dip, t = dl.valley(e5, ("one", 0.1, 0.40, 1.0), ("two", 0.40, 0.8, 1.0))
        self.assertAlmostEqual(t, 0.4325, delta=0.006)
        self.assertAlmostEqual(dip, 35.0, delta=0.5)

    def test_no_pause_no_dip(self):
        e5 = np.full(200, -20.0)
        e5[80] = -22.0
        dip, _t = dl.valley(e5, ("one", 0.1, 0.40, 1.0), ("two", 0.40, 0.8, 1.0))
        self.assertLess(dip, pick.MIN_DIP_DB)

    def test_search_stops_at_the_middle_of_the_words(self):
        e5 = np.full(200, -20.0)
        e5[40] = -80.0  # 0.20 s: inside word one, before its middle (0.25 s)
        _dip, t = dl.valley(e5, ("one", 0.1, 0.40, 1.0), ("two", 0.40, 0.8, 1.0))
        self.assertGreaterEqual(t, 0.36)


class LeakTests(unittest.TestCase):
    """b20 lines 08 and 09: 20 ms of pad outward at a cut with no pause let the neighbour in. The new cut takes the piece
    from the measured valley inward only: no energy of the neighbour's pitch is left in it."""

    def file(self, d: Path):
        t = np.arange(int(0.9 * RATE)) / RATE
        x = np.zeros_like(t)
        a = (t >= 0.10) & (t < 0.43)  # word one at 220 Hz, really ending at 0.43 s
        b = (t >= 0.46) & (t < 0.80)  # word two at 660 Hz, starting at 0.46 s
        x[a] = 0.3 * np.sin(2 * math.pi * 220 * t[a])
        x[b] = 0.3 * np.sin(2 * math.pi * 660 * t[b])
        (d / "wav" / "fv").mkdir(parents=True)
        dsp.write_wav(d / "wav" / "fv" / "fv_w1.wav", x, RATE)
        return x

    def share_220(self, seg):
        f = np.abs(np.fft.rfft(seg)) ** 2
        fr = np.fft.rfftfreq(len(seg), 1 / RATE)
        return float(f[(fr > 180) & (fr < 260)].sum() / f.sum())

    def test_the_cut_leaves_the_neighbour_out(self):
        with tempfile.TemporaryDirectory() as td:
            d = Path(td)
            x = self.file(d)
            m5 = int(0.005 * RATE)
            e5 = 10 * np.log10((x[:len(x) // m5 * m5].reshape(-1, m5) ** 2).mean(axis=1) + 1e-12)
            voice = mock.Mock()
            voice.vt = "fv"
            voice.words = {"w1": [("one", 0.10, 0.40, 1.0), ("two", 0.40, 0.80, 1.0)]}  # the timing is 30 ms early
            voice.edge = lambda wem, k: dl.valley(e5, voice.words[wem][k], voice.words[wem][k + 1])
            p = {"wem": "w1", "i": 1, "j": 1, "start_s": 0.40, "end_s": 0.80, "edge": "end", "stop": "."}
            with mock.patch.object(dl, "BASE", d):
                for off in dl.OFFSETS:
                    z, rate, _g, cuts, _t = dl.build(voice, [p], [], off, {"fade_ms": 6})
                    self.assertGreaterEqual(cuts[0][0], 0.43 - 0.0051)  # never before the pause: no outward pad
                    self.assertLess(self.share_220(z), 0.01, off)
            # control: the b20 way (the timing point and 20 ms outward) keeps the neighbour's tail
            old = x[int((0.40 - 0.020) * RATE):int(0.80 * RATE)]
            self.assertGreater(self.share_220(old), 0.05)


class PipelineTests(unittest.TestCase):
    """The bor commands end to end on a fake voice (real WAVs of tones, no game, no recognizer): classify, sentences,
    coverage, select (the recognizer replaced by a stand-in that hears the right words), ab, seed and masters. Every set
    that comes out is checked against the hard rules again."""

    WORDS = {  # file -> (words, pitch Hz, category): calm talk at 120 Hz, combat barks at 300 Hz
        "c1": ("Hold still. Your position.", 120, "Scene"), "c2": ("Nothing personal.", 125, "Scene"), "c3": ("Hold the line.", 118, "Scene"),
        "c4": ("Position is good.", 122, "Scene"), "y1": ("Hold position!", 300, "Combat"), "y2": ("Get down!", 310, "Combat"),
        "y3": ("Position, now!", 305, "Combat"),
    }

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        d = self.d = Path(self.tmp.name)
        vt = "fakevoice"
        (d / "wav" / vt).mkdir(parents=True)
        (d / "out" / "timing").mkdir(parents=True)
        (d / "delivery").mkdir()
        (d / "WP023" / "masters").mkdir(parents=True)
        (d / "WP023" / "delivery-cache").mkdir(parents=True)
        files, words, dlg, pack = [], [], [], {}
        for wem, (text, f0, cat) in self.WORDS.items():
            ws = text.split()
            t = np.arange(int(RATE * (0.35 * len(ws) + 0.2))) / RATE
            x = np.zeros_like(t)
            for k, w in enumerate(ws):
                a, b = 0.1 + 0.35 * k, 0.1 + 0.35 * k + 0.30  # 50 ms of silence between words; the timing says they touch
                m = (t >= a) & (t < b)
                x[m] = sum(0.2 / h * np.sin(2 * math.pi * f0 * h * t[m]) for h in range(1, 8))
                words.append([vt, wem, k, w, "%.3f" % (0.1 + 0.35 * k), "%.3f" % (0.1 + 0.35 * (k + 1)), "0.99"])
            name = "Starfield.esm/%s/%s_%s.wav" % (vt, vt, wem)
            (d / "wav" / vt / "Starfield.esm" / vt).mkdir(parents=True, exist_ok=True)
            dsp.write_wav(d / "wav" / vt / name, x, RATE)
            files.append([vt, wem, name, "%.3f" % (len(x) / RATE), "ok", len(ws)])
            dlg.append([vt, "sound\\voice\\starfield.esm\\%s\\%s.wem" % (vt, wem), "000%s" % wem, "Q", cat, "Custom", "Neutral"])
            for k2, v in dl.tracks(d / "wav" / vt / name, False).items():
                pack["%s/%s" % (wem, k2)] = v
        np.savez(d / "WP023" / "delivery-cache" / (vt + ".npz"), **pack)
        for name, head, table in ((d / "out" / "timing" / (vt + "_files.csv"), ["VOICE_TYPE", "WEM_FILE", "WAV_FILE", "DURATION_S", "STATUS", "N_WORDS"], files),
                                  (d / "out" / "timing" / (vt + "_words.csv"), ["VOICE_TYPE", "WEM_FILE", "WORD_INDEX", "WORD", "START_S", "END_S", "PROB"], words),
                                  (d / "out" / "dlg.csv", ["VOICE_TYPE", "VOICE_FILE", "INFO_FORMID", "QUEST_EDID", "CATEGORY", "SUBTYPE", "EMOTION"], dlg),
                                  (d / "index.csv", ["line_key", "tag", "voice_type", "staging", "cuts", "text", "source_infos", "speaker"],
                                   [["Fake_a1", "SPLICE", vt, "in-person", "2", "Hold position.", "", "Fake"],
                                    ["Fake_w1", "WHOLE", vt, "in-person", "", "Nothing personal.", "", "Fake"]])):
            with open(name, "w", encoding="utf-8", newline="") as f:
                w = csv.writer(f)
                w.writerow(head)
                w.writerows(table)
        dsp.write_wav(d / "WP023" / "masters" / "Fake_a1.wav", np.zeros(RATE // 2), RATE)  # the b20 master
        (d / "delivery" / "rewrite-options.json").write_text(json.dumps({"lines": [{"n": 1, "line_key": "Fake_a1", "speaker": "Fake", "voice_type": vt,
            "staging": "in-person", "text": "Hold position.", "options": [{"option": "A", "text": "Nothing personal.", "classes": ["normal"]}]}]}))
        (d / "evidence" / "w2").mkdir(parents=True)
        (d / "evidence" / "index.json").write_text("{}")
        (d / "evidence" / "w2" / "facefx-run.log").write_text("log")
        (d / "evidence" / "session-lines").mkdir()
        (d / "evidence" / "session-lines" / "meta.json").write_text("{}")
        spec = {"fade_ms": 6, "edge_search_ms": 40, "lines": [{"n": 1, "line_key": "Fake_a1", "speaker": "Fake", "voice_type": vt, "text": "Hold position.",
                                                              "staging": "in-person", "route": "splice", "sex": "M",
                                                              "fragments": [{"wem": "c1", "start_s": 0.1, "end_s": 0.45, "text": "Hold"},
                                                                            {"wem": "y1", "start_s": 0.45, "end_s": 0.8, "text": "position."}]}]}
        heard = lambda folder: {f.name: {"text": "Nothing personal." if f.name.startswith("Fake_a1.A.") else "Hold position.", "prob": 0.95}
                                for f in Path(folder).glob("*.wav")}
        self.patches = [mock.patch.multiple(dl, BASE=d, WORK=d / "WP023", CACHE=d / "WP023" / "delivery-cache", TIMING=d / "out" / "timing",
                                            DIALOGUE=d / "out" / "dlg.csv", OUT=d / "delivery", INDEX=d / "index.csv", REWRITES=d / "delivery" / "rewrite-options.json",
                                            EVIDENCE_TONE=d / "evidence-tone", WP=d, listen=heard),
                        mock.patch.object(dl, "spec", lambda: spec)]  # 'spec' is a keyword of patch.multiple itself
        for p in self.patches:
            p.start()

    def tearDown(self):
        for p in self.patches:
            p.stop()
        self.tmp.cleanup()

    def test_the_tone_commands_end_to_end(self):
        a = mock.Mock(verbose=False)
        d = self.d
        self.assertEqual(dl.cmd_classify(a), 0)
        meta = json.loads((d / "delivery" / "classes.json").read_text())["voices"]["fakevoice"]
        self.assertEqual((meta["classes"]["yell"] + meta["classes"]["raised"] > 0, meta["radio"]), (True, False))
        self.assertEqual(dl.cmd_sentences(a), 0)
        edges = (d / "delivery" / "edges" / "fakevoice.csv").read_text().splitlines()
        self.assertGreater(len(edges), 5)
        self.assertTrue(all(float(r.split(",")[2]) > 20 for r in edges[1:]))  # every pause between the fake words is measured deep
        self.assertEqual(dl.cmd_coverage(a), 0)
        cov = json.loads((d / "delivery" / "coverage-bor.json").read_text())
        self.assertEqual((cov["totals"]["voiced"], cov["totals"]["splice"], cov["totals"]["single_today"]), (2, 1, 2))
        line = cov["lines"][0]
        self.assertEqual(line["measured"]["result"], "single")
        self.assertNotIn("text", cov["lines"][1])  # the WHOLE row's (vanilla) text stays out
        self.assertEqual(dl.cmd_select(a), 0)
        prop = json.loads((d / "delivery" / "proposal-tone.json").read_text())
        tl = next(r for r in prop["lines"] if "option" not in r)
        self.assertEqual(tl["result"], "consistent")
        self.assertEqual(len({p["cls"] for p in tl["new"]}), 1)
        self.assertEqual({p["cls"] for p in tl["new"]}, {tl["delivery"]})
        self.assertEqual(pick.violations(tl["new"], tl["text"], tl["staging"], None, "measured"), [])
        opt = next(r for r in prop["lines"] if r.get("option") == "A")
        self.assertEqual([p["wem"] for p in opt["new"]], ["c2"])  # a whole recording: no cut at all
        self.assertEqual(dl.cmd_ab(a), 0)
        names = sorted(f.name for f in (d / "WP023" / dl.AB).glob("*.wav"))
        self.assertEqual(names, ["01_Fake_a1_B20.wav", "01_Fake_a1_TONE.wav", "01_Fake_a1_option-A.wav"])
        self.assertEqual(dl.cmd_seed(a), 0)
        self.assertTrue((d / "evidence-tone" / "w2" / "facefx-run.log").is_file())
        self.assertFalse((d / "evidence-tone" / "session-lines").exists())  # leaf-wp-023.2's sessions are not copied
        self.assertEqual(dl.cmd_masters(a), 0)
        cut = json.loads((d / "evidence-tone" / "cut-tone.json").read_text())
        self.assertEqual(cut["lines"]["Fake_a1"]["delivery"], tl["delivery"])
        self.assertEqual(len(cut["lines"]["Fake_a1"]["joins_s"]), len(tl["new"]) - 1)
        x, _r = dsp.read_wav(d / "WP023" / "masters" / "Fake_a1.wav")
        self.assertGreater(float(np.abs(x).max()), 0.01)  # the b20 placeholder master was replaced by the new cut


if __name__ == "__main__":
    unittest.main()
