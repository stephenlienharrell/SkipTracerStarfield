"""Tests for the WP-023 bor scripts (leaf-wp-023.1 G5; run in the cloud and on bor):
    python -m unittest discover -s tests/gates/WP-023/bor -t tests/gates/WP-023/bor -p "test_*.py"

Everything runs on synthetic data: a BA2 written by the test, WAVs of tone bursts, a fake vgmstream and the
WP-141 fake WwiseConsole. No game file, no vanilla audio and no network.
"""

from __future__ import annotations

import json
import math
import os
import shutil
import struct
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[3]
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(REPO / "tools" / "pc"))

import numpy as np  # noqa: E402

import wp023_ba2 as ba2  # noqa: E402
import wp023_dsp as dsp  # noqa: E402
import wp023_esm as esm  # noqa: E402
import wp023_spec as spec  # noqa: E402

FAKE_WWISE = REPO / "tools" / "pc" / "tests" / "fakes141" / "fake_wwiseconsole.py"
RATE = 44100


def tone_wav(path: Path, seconds: float, bursts, rate: int = RATE, amp: float = 0.4, freq: float = 220.0) -> None:
    """Silence with a tone burst over each (start, end) span: a stand-in for words."""
    n = max(1, int(round(seconds * rate)))
    x = np.zeros(n)
    t = np.arange(n) / rate
    for s, e in bursts:
        m = (t >= s) & (t < e)
        x[m] = amp * np.sin(2 * math.pi * freq * t[m])
    dsp.write_wav(path, x, rate)


FAKE_VGMSTREAM = '''import shutil, struct, sys, math
from pathlib import Path
a = sys.argv[1:]
out, src = Path(a[a.index("-o") + 1]), Path(a[-1])
b = src.read_bytes()
tag = struct.unpack_from("<H", b, 20)[0] if b[:4] == b"RIFF" else None
if tag == 0xFFFF:  # a fake .wem from the fake WwiseConsole: decode to 1 s of tone
    import array
    n = 44100
    pcm = array.array("h", [int(8000 * math.sin(2 * math.pi * 220 * i / 44100)) for i in range(n)]).tobytes()
    fmt = struct.pack("<HHIIHH", 1, 1, 44100, 88200, 2, 16)
    body = b"WAVE" + b"fmt " + struct.pack("<I", 16) + fmt + b"data" + struct.pack("<I", len(pcm)) + pcm
    out.write_bytes(b"RIFF" + struct.pack("<I", len(body)) + body)
elif b[:4] == b"RIFF":
    shutil.copyfile(src, out)
else:
    sys.exit(3)
'''


class Ba2Tests(unittest.TestCase):
    def test_versions_and_methods(self):
        files = {"sound\\voice\\starfield.esm\\vt\\0011aabb.wem": b"RIFF" + b"x" * 300,
                 "sound\\voice\\starfield.esm\\vt\\0011aabb.ffxanim": b"FFX" * 50}
        with tempfile.TemporaryDirectory() as d:
            for ver, meth, comp in ((1, 0, False), (2, 0, False), (2, 0, True), (3, 0, True), (3, 3, True)):
                p = Path(d) / ("a%d%d%d.ba2" % (ver, meth, comp))
                ba2.write_archive(p, files, version=ver, method=meth, compress=comp)
                arc = ba2.open_archive(p)
                self.assertEqual(arc.version, ver)
                for name, raw in files.items():
                    e = arc.find(name.upper().replace("\\", "/"))
                    self.assertIsNotNone(e)
                    self.assertEqual(ba2.read_entry(arc, e), raw)

    def test_lz4_match(self):
        # literals "abcd", then a match of 8 bytes at offset 4: abcd abcd abcd
        blk = bytes([0x44]) + b"abcd" + bytes([4, 0])
        self.assertEqual(ba2.lz4_block(blk, 12), b"abcdabcdabcd")
        with self.assertRaises(ba2.Ba2Error):
            ba2.lz4_block(blk, 13)

    def test_not_ba2(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "x.ba2"
            p.write_bytes(b"NOPE" + b"\0" * 40)
            with self.assertRaises(ba2.Ba2Error):
                ba2.open_archive(p)


class DspTests(unittest.TestCase):
    def test_wav_round_trip_and_stereo(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "a.wav"
            tone_wav(p, 1.0, [(0.2, 0.6)])
            x, r = dsp.read_wav(p)
            self.assertEqual(r, RATE)
            self.assertEqual(len(x), RATE)
            # a stereo 16-bit file reads as mono
            pcm = np.round(np.stack([x, x], axis=1) * 32767).astype("<i2").tobytes()
            fmt = struct.pack("<HHIIHH", 1, 2, RATE, RATE * 4, 4, 16)
            body = b"WAVE" + b"fmt " + struct.pack("<I", 16) + fmt + b"data" + struct.pack("<I", len(pcm)) + pcm
            q = Path(d) / "s.wav"
            q.write_bytes(b"RIFF" + struct.pack("<I", len(body)) + body)
            y, _ = dsp.read_wav(q)
            self.assertLess(float(np.max(np.abs(y - x))), 1e-3)

    def test_refine_edge_finds_the_gap(self):
        x = np.concatenate([np.ones(4410) * 0.5, np.zeros(441), np.ones(4410) * 0.5])  # 0.1 s, 10 ms gap, 0.1 s
        t = dsp.refine_edge(x, RATE, 0.095, 40, "start")
        self.assertTrue(0.0995 <= t <= 0.1105, t)
        t2 = dsp.refine_edge(x, RATE, 0.12, 40, "end")
        self.assertTrue(0.0995 <= t2 <= 0.1105, t2)

    def test_build_line_joins_and_gain(self):
        a = np.sin(np.arange(4410) / 10.0) * 0.5
        b = np.sin(np.arange(4410) / 10.0) * 0.05  # 20 dB quieter: limited to +6 dB
        y, joins, gains = dsp.build_line([a, b], [{"gap_ms": 40, "xfade_ms": 8}], RATE, 6)
        self.assertEqual(len(joins), 1)
        self.assertAlmostEqual(joins[0], (4410 + 882) / RATE, places=3)
        self.assertEqual(len(y), 4410 * 2 + 1764)
        self.assertLessEqual(max(abs(g) for g in gains), 6.0)
        y2, joins2, _ = dsp.build_line([a, a], [{"gap_ms": 0, "xfade_ms": 10}], RATE, 6)
        self.assertEqual(len(y2), 4410 * 2 - 441)
        self.assertLessEqual(float(np.max(np.abs(y2))), 0.8911)

    def test_chains_band_limit_and_determinism(self):
        chains = dsp.load_chains(HERE / "filters.json")
        self.assertEqual(sorted(chains), ["PA", "comms", "helmet"])
        rng = np.random.default_rng(5)
        x = rng.standard_normal(RATE // 2) * 0.2
        for name, ch in chains.items():
            y1 = dsp.apply_chain(x, RATE, ch)
            y2 = dsp.apply_chain(x, RATE, ch)
            self.assertTrue(np.array_equal(y1, y2), name)
            self.assertAlmostEqual(dsp.levels(y1)["peak_db"], ch.get("out_peak_db", -1.0), places=1)
            self.assertEqual(len(y1), len(x) + int(RATE * ch.get("tail_ms", 0) / 1000.0))
        comms = dsp.apply_chain(x, RATE, chains["comms"])
        self.assertLess(dsp.band_share(comms, RATE, 160, 5100), dsp.band_share(x, RATE, 160, 5100) / 4)


def sub(t: bytes, v: bytes) -> bytes:
    return t + struct.pack("<H", len(v)) + v


def record(sig: bytes, fid: int, data: bytes) -> bytes:
    return sig + struct.pack("<IIIIHH", len(data), 0, fid, 0, 0, 0) + data


def group(label: bytes, gtype: int, body: bytes) -> bytes:
    return b"GRUP" + struct.pack("<I", 24 + len(body)) + label + struct.pack("<iHHHH", gtype, 0, 0, 0, 0) + body


def info(edid: str, fid: int, wem: int, n_resp: int = 1) -> bytes:
    d = sub(b"EDID", edid.encode() + b"\0")
    for k in range(n_resp):
        d += sub(b"TRDA", struct.pack("<IIf", 0, wem + k, 0.0)) + sub(b"NAM1", b"line\0") + sub(b"NAM2", b"\0") + sub(b"NAM3", b"\0") + sub(b"NAM4", b"\0")
    d += sub(b"TIQS", struct.pack("<HH", 0xFFFF, 10)) + sub(b"NAM0", b"\0")
    return record(b"INFO", fid, d)


def tiny_plugin() -> bytes:
    tes4 = record(b"TES4", 0, sub(b"HEDR", struct.pack("<fII", 0.96, 3, 0x900)))
    dial = record(b"DIAL", 0xFD010801, sub(b"EDID", b"SkTr_T\0"))
    kids = group(struct.pack("<I", 0xFD010801), 7, info("SkTr_A", 0xFD010802, 0x00230101) + info("SkTr_B", 0xFD010803, 0x00230201, 2))
    return tes4 + group(b"QUST", 0, record(b"QUST", 0xFD010800, sub(b"EDID", b"SkTr_Q\0")) + group(struct.pack("<I", 0xFD010800), 10, dial + kids))


class EsmTests(unittest.TestCase):
    def test_patch_ops_and_sizes(self):
        with tempfile.TemporaryDirectory() as d:
            src, dst, pj = Path(d) / "a.esm", Path(d) / "b.esm", Path(d) / "p.json"
            src.write_bytes(tiny_plugin())
            pj.write_text(json.dumps({"patches": [
                {"info": "SkTr_A", "op": "dnam", "target": "0024EB0F"}, {"info": "SkTr_A", "op": "strip"},
                {"info": "SkTr_B", "op": "troi", "response": 2, "target": "FD00E2DB"},
                {"info": "SkTr_B", "op": "wem", "response": 1, "wem": "0017F885"}]}))
            done = esm.patch_file(src, dst, pj)
            self.assertEqual(len(done), 4)
            items = esm.load(dst)
            a = esm.find_info(items, "SkTr_A")
            types = [t for t, _v in a.subs()]
            self.assertEqual(types, [b"EDID", b"DNAM", b"TIQS", b"NAM0"])
            b = esm.find_info(items, "SkTr_B")
            subs = b.subs()
            k = [i for i, (t, _v) in enumerate(subs) if t == b"TROI"]
            self.assertEqual(len(k), 1)
            self.assertEqual(subs[k[0] - 1][0], b"TRDA")
            self.assertEqual(struct.unpack_from("<I", subs[k[0] - 1][1], 4)[0], 0x00230202)  # TROI sits in response 2
            self.assertEqual(struct.unpack("<I", subs[k[0]][1])[0], 0xFD00E2DB)
            self.assertEqual(struct.unpack_from("<I", subs[1][1], 4)[0], 0x0017F885)
            raw = dst.read_bytes()
            top = struct.unpack_from("<I", raw, 4)[0]
            g = 24 + top
            self.assertEqual(raw[g:g + 4], b"GRUP")
            self.assertEqual(struct.unpack_from("<I", raw, g + 4)[0], len(raw) - g)  # the outer group size follows the edits
            lines = esm.dump_infos(items, "SkTr_")
            self.assertIn("  DNAM 0024EB0F", lines)

    def test_verify(self):
        patches = [{"info": "SkTr_A", "op": "dnam", "target": "0024EB0F"}, {"info": "SkTr_A", "op": "strip"},
                   {"info": "SkTr_B", "op": "troi", "response": 2, "target": "FD00E2DB"}]
        items = esm.parse_items(tiny_plugin(), 0, len(tiny_plugin()))
        before = {c for c, _t in esm.verify(items, patches, {"SkTr_A": "00230101", "SkTr_B": "00230201"})}
        self.assertEqual(before, {"E_NO_DNAM", "E_RESPONSE_LEFT", "E_NO_TROI"})  # unpatched: every patch is missing
        esm.apply(items, patches)
        self.assertEqual(esm.verify(items, patches, {"SkTr_A": "00230101", "SkTr_B": "00230201"}), [])
        bad = esm.verify(items, patches, {"SkTr_B": "00230299"})
        self.assertEqual([c for c, _t in bad], ["E_WEM"])

    def test_errors(self):
        items = esm.parse_items(tiny_plugin(), 0, len(tiny_plugin()))
        with self.assertRaises(esm.EsmError):
            esm.apply(items, [{"info": "SkTr_A", "op": "troi", "response": 2, "target": "00000001"}])
        with self.assertRaises(esm.EsmError):
            esm.apply(items, [{"info": "SkTr_Missing", "op": "strip"}])


class SpecTests(unittest.TestCase):
    def test_committed_files_are_current(self):
        self.assertEqual(spec.main(["check"]), 0)

    def test_stored_fid(self):
        self.assertEqual(spec.stored_fid("0024EB0F:Starfield.esm"), "0024EB0F")
        self.assertEqual(spec.stored_fid("FD00E2DB:SFBGS003.esm"), "FD00E2DB")
        with self.assertRaises(ValueError):
            spec.stored_fid("FD01E2DB:SFBGS003.esm")


class PickedWordingTests(unittest.TestCase):
    """Stephen's wording picks (delivery/rewrite-options.json, 'chosen') reach the plugin text; the cut spec stays."""

    def test_committed_picks_reach_the_records(self):
        s = spec.spec()
        by = {ln["line_key"]: ln for ln in s["lines"]}
        rw = json.loads(spec.REWRITES.read_text(encoding="utf-8"))
        for line in rw["lines"]:
            o = spec.chosen_option(line)
            self.assertEqual(by[line["line_key"]]["text"], o["text"] if o else line["text"])
            if o:
                self.assertIn(json.dumps(o["text"]), spec.records_yaml(s))
                self.assertNotIn(json.dumps(line["text"]), spec.records_yaml(s))

    def test_unknown_option_is_refused(self):
        with self.assertRaises(SystemExit):
            spec.chosen_option({"line_key": "X", "chosen": "D", "options": [{"option": "A", "text": "a"}]})

    def test_no_pick_changes_nothing(self):
        s = {"lines": [{"line_key": "X", "text": "old"}]}
        spec.apply_picks(s, {"lines": [{"line_key": "X", "options": []}]})
        self.assertEqual(s, {"lines": [{"line_key": "X", "text": "old"}]})


class PipelineTests(unittest.TestCase):
    """index, extract, decode, playercheck, cut, filter, abclip, convert, stage on a fake game folder."""

    @classmethod
    def setUpClass(cls):
        cls.tmp = Path(tempfile.mkdtemp(prefix="sktr-wp023-"))
        cls.data, cls.work, cls.ev = cls.tmp / "Data", cls.tmp / "work", cls.tmp / "evidence"
        cls.data.mkdir()
        s = spec.spec()
        import wp023_voice as v
        cls.v = v
        v.EVIDENCE = cls.ev
        by_archive = {}
        for f in v.sources(s):
            dur = f.get("duration_s") or 3.0
            bursts = [(w["start_s"], w["end_s"]) for w in f.get("words", [])] or [(0.1, dur - 0.1)]
            if "playervoicemale01" in f["voice_type"]:
                bursts = []  # one silent player file: the pre-check must say MIXED
            w = cls.tmp / "w.wav"
            tone_wav(w, dur, bursts)
            arc = by_archive.setdefault(f["archive"], {})
            arc[f["path"]] = w.read_bytes()
            if "npcfinevitable" in f["voice_type"]:
                continue  # as on bor: no vanilla lip anywhere for Inevitable's comms lines (staged lipless)
            if f["plugin"].lower() == "sfbgs003.esm":
                # a Creation has no FaceAnimation archive: its lips can only sit in its '- Main' archive
                by_archive.setdefault("SFBGS003 - Main.ba2", {})[f["path"][:-4] + ".ffxanim"] = b"FFXANIM-FAKE" + f["wem"].encode()
                continue
            arc[f["path"][:-4] + ".ffxanim"] = b"FFXANIM-FAKE" + f["wem"].encode()
        for name, files in by_archive.items():
            ba2.write_archive(cls.data / name, files, version=2, compress=True)
        fake = cls.tmp / "fake_vgmstream.py"
        fake.write_text(FAKE_VGMSTREAM)
        cls.base = ["--data", str(cls.data), "--work", str(cls.work), "--vgmstream", str(fake),
                    "--wwise-console", str(FAKE_WWISE), "--project", str(cls.tmp / "fake.wproj")]

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(cls.tmp, ignore_errors=True)

    def step(self, *args):
        return self.v.main(self.base + list(args))

    def test_pipeline(self):
        for st in ("index", "extract", "decode", "playercheck", "cut", "filter", "abclip", "convert", "stage"):
            self.assertEqual(self.step(st), 0, st)
        ev = lambda n: json.loads((self.ev / n).read_text())
        s = spec.spec()
        self.assertEqual(ev("index.json")["sources"], len(self.v.sources(s)))
        self.assertEqual(ev("player-precheck.json")["verdict"], "MIXED")
        cut = ev("cut.json")["lines"]
        for ln in s["lines"]:
            if ln["route"] == "splice":
                self.assertEqual(len(cut[ln["line_key"]]["joins_s"]), ln["cuts"] - 1, ln["line_key"])
                for fr in cut[ln["line_key"]]["fragments"]:  # refined edges stay within the search window
                    self.assertLessEqual(abs(fr["moved_ms"][0]), s["edge_search_ms"] + 5.1)
        filt = ev("filter.json")["files"]
        self.assertIn("Mags_h1.comms", filt)
        self.assertIn("Brask_s1.PA", filt)
        self.assertIn("Marrick_m2.helmet", filt)
        conv = ev("convert.json")
        encoded = [r for r in self.v.variant_rows() if r["source"].startswith("master:")]
        self.assertEqual(conv["files"], len(encoded))
        stage = ev("stage.json")
        voice = [f for f in stage["files"] if f.endswith(".wem")]
        expected = [r for r in self.v.variant_rows() if r["source"].startswith(("master:", "bytecopy:"))]
        self.assertEqual(len(voice), len(expected))
        self.assertFalse(any(f.endswith(".wav") for f in stage["files"]))
        lips = [f for f in stage["files"] if f.endswith(".ffxanim")]
        inev = [r for r in expected if r["lip"] == "vanilla-renamed" and r["voice_type"] == "sfbgs003_npcfinevitable"]
        self.assertEqual(len(inev), 4)
        self.assertEqual(len(lips), len([r for r in expected if r["lip"] == "vanilla-renamed"]) - len(inev))
        self.assertEqual(sorted((x["line_key"], x["variant"]) for x in stage["lipless_vanilla"]),
                         sorted((r["line_key"], r["variant"]) for r in inev))
        self.assertEqual(stage["problems"], [])
        self.assertEqual(len(stage["ck_lips_missing"]), len([r for r in expected if r["lip"] == "ck"]))
        idx = ev("index.json")
        # the Creation's '- Main' archive was read: Agent No. 1's lip was found there (positive control of the search)
        self.assertEqual(idx["lip_archives"]["sfbgs003.esm"], ["SFBGS003 - Main.ba2"])
        self.assertEqual(idx["entries"]["sound\\voice\\sfbgs003.esm\\sfbgs003_npcxagentno1\\0083ce7a.ffxanim"]["archive"],
                         "SFBGS003 - Main.ba2")
        self.assertEqual(len(idx["no_vanilla_lip"]), 3)
        for f in voice:  # the folder is our plugin's, never a vanilla path (FH-8)
            self.assertTrue(f.startswith("Sound/Voice/SkTr_Proto_WP023.esm/"), f)


class LiplessRuleTests(unittest.TestCase):
    """stage's rule for a vanilla source with no lip file: only WHOLE lines staged where no face is seen."""

    def setUp(self):
        import wp023_voice as v
        self.v = v
        self.f = {"path": "sound\\voice\\sfbgs003.esm\\vt\\0054af04.wem", "plugin": "SFBGS003.esm"}
        self.idx = {"format": "sktr-wp023-index/2", "entries": {}, "no_vanilla_lip": [self.f["path"]],
                    "lip_archives": {"sfbgs003.esm": ["SFBGS003 - Main.ba2"]}}

    def test_whole_comms_line_may_go_lipless(self):
        self.assertIsNone(self.v.lipless_reason({"kind": "WHOLE", "staging": "comms"}, self.f, self.idx))
        self.assertIsNone(self.v.lipless_reason({"kind": "WHOLE", "staging": "PA"}, self.f, self.idx))

    def test_in_person_line_fails(self):
        self.assertIn("in-person", self.v.lipless_reason({"kind": "WHOLE", "staging": "in-person"}, self.f, self.idx))
        self.assertIsNotNone(self.v.lipless_reason({"kind": "WHOLE", "staging": "helmet"}, self.f, self.idx))

    def test_trim_or_splice_fails(self):
        self.assertIsNotNone(self.v.lipless_reason({"kind": "TRIM", "staging": "comms"}, self.f, self.idx))
        self.assertIsNotNone(self.v.lipless_reason({"kind": "SPLICE", "staging": "comms"}, self.f, self.idx))

    def test_unsearched_or_old_index_fails(self):
        ln = {"kind": "WHOLE", "staging": "comms"}
        old = dict(self.idx, format="sktr-wp023-index/1")
        self.assertIn("re-run index", self.v.lipless_reason(ln, self.f, old))
        unsearched = dict(self.idx, lip_archives={"sfbgs003.esm": []})
        self.assertIn("unsearched", self.v.lipless_reason(ln, self.f, unsearched))
        found = dict(self.idx, entries={"sound\\voice\\sfbgs003.esm\\vt\\0054af04.ffxanim": {}})
        self.assertIn("re-run extract", self.v.lipless_reason(ln, self.f, found))


def glob_record(edid: str, fid: int, value: float) -> bytes:
    return record(b"GLOB", fid, sub(b"EDID", edid.encode() + b"\0") + sub(b"FNAM", b"f") + sub(b"FLTV", struct.pack("<f", value)))


def speech(seconds: float, seed: int, rate: int = 48000):
    """A speech-like stand-in: band-limited noise under a random syllable envelope (deterministic)."""
    r = np.random.default_rng(seed)
    n = int(seconds * rate)
    env, t = np.zeros(n), 0
    while t < n:
        ln, gap = int(r.uniform(0.08, 0.3) * rate), int(r.uniform(0.02, 0.2) * rate)
        env[t:t + ln] = np.hanning(min(ln, n - t)) * r.uniform(0.3, 1.0)
        t += ln + gap
    X = np.fft.rfft(r.standard_normal(n))
    f = np.fft.rfftfreq(n, 1.0 / rate)
    X[(f < 200) | (f > 4000)] = 0
    return np.fft.irfft(X, n) * env


class B16FixTests(unittest.TestCase):
    """The bor b16 findings (docs/parts/WP-023/bor-run.md 'Re-run 2'): each fix on synthetic data or the b16 evidence."""

    B16 = HERE.parent / "fixtures" / "b16"  # copies of the b16 evidence (the re-run replaces tests/gates/WP-023/evidence)
    F = json.loads((HERE.parent / "fixtures" / "b16" / "b16.json").read_text())

    def test_mode_global_written_into_the_plugin(self):  # finding 6
        raw = tiny_plugin() + group(b"GLOB", 0, glob_record("SkTr_P023_G_Mode", 0xFD010900, 7.0))
        items = esm.parse_items(raw, 0, len(raw))
        self.assertEqual(esm.set_global(items, "SkTr_P023_G_Mode", 1.0), 7.0)
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "x.esm"
            esm.save(items, p)
            self.assertEqual(esm.get_global(esm.load(p), "SkTr_P023_G_Mode"), 1.0)
            self.assertEqual(p.stat().st_size, len(raw))  # same size: only the 4-byte value changed
        with self.assertRaises(esm.EsmError):
            esm.set_global(items, "SkTr_Missing", 1.0)

    def test_speaker_check_flags_an_info_without_anam(self):  # finding 1
        items = esm.parse_items(tiny_plugin(), 0, len(tiny_plugin()))
        bad = esm.verify(items, [], {}, ["SkTr_A"])
        self.assertEqual([c for c, _t in bad], ["E_NO_SPEAKER"])
        a = esm.find_info(items, "SkTr_A")
        subs = a.subs()
        subs.append([b"ANAM", struct.pack("<I", 0xFD010801)])
        a.set_subs(subs)
        self.assertEqual(esm.verify(items, [], {}, ["SkTr_A"]), [])

    def test_generator_names_a_speaker_on_every_npc_info(self):  # finding 1
        y = spec.RECORDS.read_text(encoding="utf-8")
        infos = y.count("          - editorId: SkTr_P023_I")
        speakers = y.count("            speaker: SkTr_P023_Npc_")
        players = len([r for r in csv_rows() if r["voice_type"].startswith("playervoice")]) // 2
        self.assertEqual(speakers, infos - players)
        self.assertIn("AmbienceSeconds", spec.HARNESS.read_text(encoding="utf-8"))  # finding 4

    def test_generic_fallback_folder_by_sex(self):  # finding 1
        import wp023_voice as v
        self.assertEqual(v.generic_vt("crimsonfleetfemale01"), "GenericFemaleEvenToned")
        self.assertEqual(v.generic_vt("sfbgs003_npcxagentno1"), "GenericMaleEvenToned")
        self.assertEqual(v.generic_vt(spec.LIPFAIL["voice_type"]), "GenericMaleEvenToned")

    def test_lipharvest_speaker_first_then_generic_renamed(self):  # finding 1 (scripted fallback)
        import wp023_voice as v
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            mod, over, work, ev = d / "mod", d / "overwrite", d / "work", d / "ev"
            ev.mkdir()
            saved = (v.require_mo2_closed, v.mod_dir, v.dev_path, v.EVIDENCE)
            try:
                v.require_mo2_closed, v.mod_dir, v.EVIDENCE = (lambda: None), (lambda: mod), ev
                v.dev_path = lambda *a: over if a == ("MO2", "overwrite") else d / "x"
                rows = [r for r in v.variant_rows() if r["lip"] in ("ck", "ck-fail-expected")]
                wavs = {}
                for r in rows:
                    rel = v.voice_dir(Path(""), r["voice_type"]) / (r["wem_file"] + ".wav")
                    wavs[rel.as_posix()] = {"line_key": r["line_key"], "variant": r["variant"], "voice_type": r["voice_type"]}
                    (mod / rel).parent.mkdir(parents=True, exist_ok=True)
                    (mod / rel).write_bytes(b"RIFF")
                    g = v.voice_dir(over, v.generic_vt(r["voice_type"])) / (r["wem_file"].upper() + ".ffxanim")
                    other = v.voice_dir(over, "GenericFemaleEvenToned" if "Male" in g.parent.name else "GenericMaleEvenToned") / g.name
                    for p, size in ((g, 2220 if r["lip"] == "ck-fail-expected" else 9000 + len(wavs)), (other, 5)):
                        p.parent.mkdir(parents=True, exist_ok=True)
                        p.write_bytes(b"F" * size)
                first = rows[0]
                own = v.voice_dir(over, first["voice_type"]) / (first["wem_file"] + ".ffxanim")
                own.parent.mkdir(parents=True, exist_ok=True)
                own.write_bytes(b"S" * 12345)
                (ev / "lipstage.json").write_text(json.dumps({"wavs": wavs, "generic_fallback": {}, "staged_epoch": time.time() - 60}))
                flog = d / "facefx-run.log"
                flog.write_text("Scanning dialogue topics...\n26 ffxanim files successfully copied into 'X'.\nDone!\n")
                self.assertEqual(v.main(["--work", str(work), "lipharvest", "--facefx-log", str(flog)]), 0)
                rec = json.loads((ev / "lips.json").read_text())
            finally:
                v.require_mo2_closed, v.mod_dir, v.dev_path, v.EVIDENCE = saved
            self.assertEqual(rec["generated"], len(rows))
            self.assertEqual(rec["routes"]["speaker"], [first["wem_file"]])
            self.assertEqual(len(rec["routes"]["generic"]), len(rows) - 1)
            for r in rows:  # the sex-matched file, never the other sex's (5 bytes), renamed into the speaker folder
                lip = work / "lips" / r["voice_type"] / (r["wem_file"] + ".ffxanim")
                self.assertTrue(lip.is_file(), lip)
                self.assertGreater(lip.stat().st_size, 5)
            self.assertTrue(rec["flat_lip_rule"]["control_flat"])
            self.assertEqual(rec["flat_lip_rule"]["flat"], [])
            self.assertFalse(any(p.is_file() for p in (over / "Sound").rglob("*")))  # overwrite emptied (moved out)
            self.assertFalse(any(p.suffix == ".wav" for p in mod.rglob("*")))

    def test_flat_lip_rule(self):  # finding 2: the b16 sizes, and a flat real lip flagged
        found = {k: {"bytes": b} for k, b in self.F["lip_bytes"].items()}
        import wp023_voice as v
        r = v.flat_lips(found, "00239901")
        self.assertTrue(r["control_flat"])
        self.assertEqual(r["flat"], [])
        found["00230101"]["bytes"] = 2300
        r = v.flat_lips(found, "00239901")
        self.assertEqual(r["flat"], ["00230101"])
        self.assertFalse(r["control_flat"])

    def test_ffxc_time_from_the_b16_log(self):  # finding 2 (time per file from the compiler's own log)
        import wp023_voice as v
        t = (self.B16 / "ffxc_00.log").read_text(encoding="utf-8")
        self.assertEqual(v.ffxc_seconds([t]), (13, 5.279))

    def test_session_log_is_this_sessions(self):  # finding 3, on the b16 'main' session's two log copies
        import wp023_voice as v
        started = self.F["main_recording_started_local"]
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            shutil.copy2(self.B16 / "main.before-run.log", d / "SkTr_Harness023.before-run.log")
            with self.assertRaises(SystemExit):  # only the previous session's copy: refused
                v.session_log(d, started)
            shutil.copy2(self.B16 / "main.before-run.log", d / "SkTr_Harness023.0.log")  # START 15:52, recording 15:57
            with self.assertRaises(SystemExit):
                v.session_log(d, started)
            (d / "SkTr_Harness023.0.log").unlink()
            shutil.copy2(self.B16 / "main.user.log", d / "SkTr_Harness023.user.log")
            self.assertEqual(v.session_log(d, started).name, "SkTr_Harness023.user.log")

    def test_variant_case_and_expected_wavs(self):  # finding 7: Papyrus logged 'trim' as 'Trim'
        import wp023_voice as v
        exp = v.expected_wavs(Path("W"), spec.spec())
        self.assertIn(("AgentNo1_a16", "trim"), exp)
        self.assertIn(("Delgado_d10", "ctl-nopath"), exp)
        self.assertEqual(len(exp[("PLAYER_Harrow_p6", "player-bytecopy")]), 2)

    def test_detector_finds_the_line_in_loud_babble(self):  # finding 5
        rate = 48000
        refs = [0.5 * speech(2.0 + 0.1 * k, 1000 + k, 44100) for k in range(8)]
        r8 = [dsp.band8k(r, 44100) for r in refs]
        babble = sum(speech(20, 500 + k, rate) for k in range(6))
        rec = babble / np.std(babble) * 0.05
        y = np.interp(np.arange(int(len(refs[0]) * rate / 44100)) * 44100 / rate, np.arange(len(refs[0])), refs[0])
        rng = np.random.default_rng(3)
        tail = np.exp(-np.arange(rate // 2) / (0.1 * rate)) * rng.standard_normal(rate // 2)
        tail[0] = 0.0
        tail *= np.sqrt(1.0 / np.sum(tail ** 2))  # reverb as loud as the direct sound
        tail[0] = 1.0
        y = np.convolve(y, tail)[:len(y) + rate // 4]
        y = 0.5 * (y + np.concatenate([np.zeros(29), y[:-29]]))  # two speakers 0.6 ms apart, summed to mono
        y = y / np.std(y[np.abs(y) > 1e-9]) * 0.05  # the line as loud as the six-voice babble (b16: 0-4 dB rise)
        rec[8 * rate:8 * rate + len(y)] += y
        hit = dsp.detect(dsp.band8k(rec[7 * rate:12 * rate], rate), [r8[0]], r8[1:])
        self.assertTrue(hit["played"], hit)
        self.assertGreater(hit["score"], 0.2)
        miss = dsp.detect(dsp.band8k(rec[13 * rate:18 * rate], rate), [r8[0]], r8[1:])  # babble alone
        self.assertFalse(miss["played"], miss)
        self.assertLess(miss["score"], dsp.NCC_MIN)
        decoy = dsp.detect(dsp.band8k(rec[7 * rate:12 * rate], rate), [r8[3]], [r8[k] for k in range(8) if k != 3])
        self.assertFalse(decoy["played"], decoy)  # another line's WAV over the same window

    def test_measure_end_to_end(self):  # findings 3, 4, 5, 7 together, on a synthetic session
        import zlib
        import wp023_voice as v
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            work, ev = d / "work", d / "ev"
            exp = v.expected_wavs(work, spec.spec())
            for paths in exp.values():
                for p in paths:
                    if not p.is_file():
                        dsp.write_wav(p, 0.5 * speech(2.0, zlib.crc32(p.relative_to(work).as_posix().encode()), 44100), 44100)
            rate = 48000
            babble = sum(speech(40, 900 + k, rate) for k in range(6))
            rec = babble / np.std(babble) * 0.05
            for key, v_, at in (("Mags_a1", "splice", 20.4), ("AgentNo1_a16", "trim", 26.3)):
                y, r_ = dsp.read_wav(exp[(key, v_)][0])
                y = np.interp(np.arange(int(len(y) * rate / r_)) * r_ / rate, np.arange(len(y)), y)
                y = y / np.std(y[np.abs(y) > 0]) * 0.05
                rec[int(at * rate):int(at * rate) + len(y)] += y
            wav = d / "t.wav"
            dsp.write_wav(wav, rec / np.max(np.abs(rec)) * 0.5, rate)
            sess = ev / "session-t"
            sess.mkdir(parents=True)
            log = ["[10:00:05] SKTR|P023|START mode=7", "[10:00:10] SKTR|P023|ready|p3d=true waited=0 mode=7",
                   "[10:00:18] SKTR|P023|ambience|secs=8.000000",
                   "[10:00:20] SKTR|P023|line|sec=L key=Mags_a1 v=splice wem=00230101 stage=10 speaker=x vt=y how=say",
                   "[10:00:24] SKTR|P023|said|sec=L key=Mags_a1 v=splice talked=true secs=2 said=true ended=true",
                   "[10:00:26] SKTR|P023|line|sec=L key=AgentNo1_a16 v=Trim wem=00230c01 stage=120 speaker=x vt=y how=say",
                   "[10:00:30] SKTR|P023|said|sec=L key=AgentNo1_a16 v=Trim talked=true secs=2 said=true ended=true",
                   "[10:00:32] SKTR|P023|line|sec=R key=Delgado_d10 v=ctl-nopath wem=0017f885 stage=160 speaker=x vt=y how=say",
                   "[10:00:36] SKTR|P023|said|sec=R key=Delgado_d10 v=ctl-nopath talked=false secs=2 said=false ended=false",
                   "[10:00:38] SKTR|DONE|P023|lines=3"]
            (sess / "SkTr_Harness023.user.log").write_text("\n".join(log) + "\n")
            (sess / "SkTr_Harness023.before-run.log").write_text("\n".join(l.replace("[10:", "[09:") for l in log) + "\n")
            (sess / "meta.json").write_text(json.dumps({"tag": "t", "mode": 7, "recording": {"wav": str(wav), "started_local": "2026-12-17 10:00:00.000000", "error": None}}))
            saved = v.EVIDENCE
            try:
                v.EVIDENCE = ev
                self.assertEqual(v.main(["--work", str(work), "measure", "--tag", "t"]), 0)
            finally:
                v.EVIDENCE = saved
            m = json.loads((ev / "measure-t.json").read_text())
            self.assertEqual(m["log"], "SkTr_Harness023.user.log")
            self.assertEqual(m["mode_logged"], 7)
            self.assertGreaterEqual(m["ambience_window_s"], 3)
            self.assertTrue(m["null_control"]["ok"], m["null_control"])
            got = {(l["key"], l["v"]): l for l in m["lines"]}
            self.assertTrue(got[("Mags_a1", "splice")]["played"], got[("Mags_a1", "splice")])
            self.assertTrue(got[("AgentNo1_a16", "trim")]["played"], got[("AgentNo1_a16", "trim")])
            self.assertEqual(got[("AgentNo1_a16", "trim")]["v_logged"], "Trim")
            self.assertFalse(got[("Delgado_d10", "ctl-nopath")]["played"], got[("Delgado_d10", "ctl-nopath")])

    def test_shot_epoch_is_valid(self):  # finding 8
        import re
        import wp023_voice as v
        self.assertRegex(v.SHOT_EPOCH, re.compile(r"^E\d+$"))


def npc_record(edid: str, fid: int, vtck: int, female: bool, template_flags: int, height=None) -> bytes:
    d = sub(b"EDID", edid.encode() + b"\0") + sub(b"ACBS", struct.pack("<I", 1 if female else 0) + b"\0" * 10 + struct.pack("<H", template_flags))
    d += sub(b"VTCK", struct.pack("<I", vtck)) + sub(b"TPLT", struct.pack("<I", 0x346D1D))
    if height is not None:
        d += sub(b"NAM6", struct.pack("<f", height)) + sub(b"NAM4", struct.pack("<f", height))
    return record(b"NPC_", fid, d)


class B17FixTests(unittest.TestCase):
    """The bor b17 findings (docs/parts/WP-023/b17-analysis.md, bor-run.md 'Re-run 3'), on the b17 evidence copies."""

    B17 = HERE.parent / "fixtures" / "b17"

    def harvest_env(self, d: Path):
        import wp023_voice as v
        mod, over, work, ev = d / "mod", d / "overwrite", d / "work", d / "ev"
        ev.mkdir(parents=True, exist_ok=True)
        saved = (v.require_mo2_closed, v.mod_dir, v.dev_path, v.EVIDENCE, v.FACEFX_LOG)
        v.require_mo2_closed, v.mod_dir, v.EVIDENCE = (lambda: None), (lambda: mod), ev
        v.dev_path = lambda *a: over if a == ("MO2", "overwrite") else d / "x"
        v.FACEFX_LOG = ev / "w2" / "facefx-run.log"
        return v, saved, mod, over, work, ev

    def restore(self, v, saved):
        v.require_mo2_closed, v.mod_dir, v.dev_path, v.EVIDENCE, v.FACEFX_LOG = saved

    def test_npcs_carry_their_own_voice_type(self):  # finding 1: no Traits from the crowd template
        y = spec.RECORDS.read_text(encoding="utf-8")
        uta = [l for l in y.splitlines() if l.strip().startswith("useTemplateActors:")]
        self.assertEqual(len(uta), 11)
        self.assertFalse(any("Traits" in l for l in uta), uta)
        self.assertEqual(y.count("    flags: [Female]"), len({vt for vt, s in spec.voice_sex(spec.spec()).items() if s == "F"}))
        pj = json.loads(spec.PATCHES.read_text(encoding="utf-8"))["patches"]
        hs = [p for p in pj if p["op"] == "height"]
        self.assertEqual(len(hs), 11)
        self.assertIn({"npc": "SkTr_P023_Npc_Sfbgs003Npcxagentno1", "op": "height", "value": 1.0, "voice": "FD000E92", "female": False}, hs)

    def test_verify_flags_a_templated_voice(self):  # finding 1: the b17 NPC (Traits, height 0) flagged; patched passes
        raw = tiny_plugin() + group(b"NPC_", 0, npc_record("SkTr_N", 0xFD010805, 0x00010B2C, False, 0x0D73, 0.0))
        items = esm.parse_items(raw, 0, len(raw))
        op = [{"npc": "SkTr_N", "op": "height", "value": 1.0, "voice": "00010B2C", "female": True}]
        self.assertEqual(sorted(c for c, _t in esm.verify(items, op, {}, ())), ["E_NO_HEIGHT", "E_SEX", "E_TEMPLATE_VOICE"])
        raw = tiny_plugin() + group(b"NPC_", 0, npc_record("SkTr_N", 0xFD010805, 0x00010B2C, True, 0x0D72))
        items = esm.parse_items(raw, 0, len(raw))
        esm.apply(items, op)
        self.assertEqual(esm.verify(items, op, {}, ()), [])
        self.assertIn("NPC_ SkTr_N VTCK 00010B2C FEMALE 1 TEMPLATE_FLAGS 0D72 TRAITS 0 HEIGHT 1.0 1.0", esm.dump_npcs(items))
        bad = [dict(op[0], voice="00010B2A")]
        self.assertEqual([c for c, _t in esm.verify(items, bad, {}, ())], ["E_VOICE"])

    def test_facefx_log_b17(self):  # findings 1 and 2: the folders the CK searched, 0 ffxanim
        import wp023_voice as v
        f = v.facefx_log((self.B17 / "facefx-run.log").read_text(encoding="utf-8-sig"))
        self.assertEqual(f["copied"], 0)
        self.assertEqual(f["skipped"], 25)
        self.assertTrue(f["done"])
        self.assertEqual(f["searched"]["00230101"], ["GenericCrowdFemale04"])
        self.assertEqual(f["searched"]["00230c01"], ["GenericCrowdMale04"])
        self.assertEqual(f["searched"]["00230f01"], ["GenericMaleEvenToned", "GenericFemaleEvenToned"])
        self.assertEqual(f["searched"]["00239901"], ["GenericCrowdMale04"])

    def test_lipstage_stages_into_the_logged_and_generic_folders(self):  # finding 1 (fallback)
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            v, saved, mod, over, work, ev = self.harvest_env(d)
            try:
                for r in v.variant_rows():
                    if r["lip"] == "ck":
                        p = v.master_path(work, r["source"][7:].partition(".")[0])
                        p.parent.mkdir(parents=True, exist_ok=True)
                        tone_wav(p, 0.5, [(0.1, 0.3)])
                (ev / "w2").mkdir()
                shutil.copy2(self.B17 / "facefx-run.log", ev / "w2" / "facefx-run.log")
                t0 = time.time()
                self.assertEqual(v.main(["--work", str(work), "lipstage"]), 0)
                st = json.loads((ev / "lipstage.json").read_text())
            finally:
                self.restore(v, saved)
            self.assertGreaterEqual(st["staged_epoch"], t0 - 1)
            self.assertEqual(st["previous_facefx_log"]["folders"], sorted(v.GENERIC_FOLDERS))
            mags = [k for k, x in st["generic_fallback"].items() if x.endswith("crimsonfleetfemale01/00230101.wav")]
            self.assertEqual(sorted(Path(k).parent.name for k in mags), sorted(v.GENERIC_FOLDERS))
            self.assertEqual(len(st["wavs"]), 13)
            self.assertEqual(len(st["generic_fallback"]), 13 * 4)
            for k in st["generic_fallback"]:
                self.assertTrue((mod / k).is_file(), k)
                self.assertGreaterEqual((mod / k).stat().st_mtime, t0 - 1)

    def b17_state(self, d: Path, v, mod, ev, copied: int, fresh_log: bool, lip_age: float):
        """b17: lips beside the staged WAVs (b16's, lip_age s before the staging) and a FaceFX log of this run."""
        since = time.time() - 30
        wavs = {}
        for r in v.variant_rows():
            if r["lip"] not in ("ck", "ck-fail-expected"):
                continue
            rel = v.voice_dir(Path(""), r["voice_type"]) / (r["wem_file"] + ".wav")
            wavs[rel.as_posix()] = {"line_key": r["line_key"], "variant": r["variant"], "voice_type": r["voice_type"]}
            (mod / rel).parent.mkdir(parents=True, exist_ok=True)
            (mod / rel).write_bytes(b"RIFF")
            lip = (mod / rel).with_suffix(".ffxanim")
            lip.write_bytes(b"F" * (2220 if r["lip"] == "ck-fail-expected" else 9000))
            os.utime(lip, (since + lip_age, since + lip_age))
        (ev / "lipstage.json").write_text(json.dumps({"format": "sktr-wp023-lipstage/3", "wavs": wavs, "generic_fallback": {}, "staged_epoch": since}))
        (ev / "w2").mkdir(exist_ok=True)
        flog = ev / "w2" / "facefx-run.log"
        text = (self.B17 / "facefx-run.log").read_text(encoding="utf-8-sig")
        flog.write_text(text.replace("0 ffxanim files", "%d ffxanim files" % copied))
        stamp = since + (10 if fresh_log else -3600)
        os.utime(flog, (stamp, stamp))
        return wavs

    def test_lipharvest_refuses_the_b17_false_pass(self):  # finding 2: b16's lips, 0 ffxanim made: FAIL, nothing moved
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            v, saved, mod, over, work, ev = self.harvest_env(d)
            try:
                wavs = self.b17_state(d, v, mod, ev, copied=0, fresh_log=True, lip_age=-3060)
                self.assertEqual(v.main(["--work", str(work), "lipharvest"]), 3)
                rec = json.loads((ev / "lips.json").read_text())
            finally:
                self.restore(v, saved)
            self.assertEqual(rec["format"], "sktr-wp023-lips/3")
            self.assertEqual(rec["generated"], 0)
            self.assertEqual(len(rec["stale"]), 13)
            self.assertEqual(rec["facefx_log"]["copied"], 0)
            self.assertTrue(any("0 ffxanim" in p for p in rec["problems"]), rec["problems"])
            self.assertEqual(rec["moved_out"], 0)
            for rel in wavs:  # the WAVs stay for the next CK run
                self.assertTrue((mod / rel).is_file())
            self.assertFalse((work / "lips").exists())

    def test_lipharvest_controls(self):  # finding 2: each b17 condition alone fails; the fresh run passes
        for copied, fresh, age, code, why in ((26, True, -3060, 3, "old lips only"), (26, False, 5, 3, "old FaceFX log"),
                                               (0, True, 5, 3, "0 ffxanim in the log"), (26, True, 5, 0, "this run's lips")):
            with tempfile.TemporaryDirectory() as d:
                d = Path(d)
                v, saved, mod, over, work, ev = self.harvest_env(d)
                try:
                    self.b17_state(d, v, mod, ev, copied=copied, fresh_log=fresh, lip_age=age)
                    got = v.main(["--work", str(work), "lipharvest"])
                    rec = json.loads((ev / "lips.json").read_text())
                finally:
                    self.restore(v, saved)
                self.assertEqual(got, code, (why, rec["problems"]))
                if code == 0:
                    self.assertEqual(rec["generated"], 13)
                    self.assertEqual(rec["problems"], [])
                    self.assertFalse(any(p.suffix == ".wav" for p in mod.rglob("*")))

    def test_recheck_finds_a_repeated_waveform(self):  # finding 3 (master-free pair check, b17-analysis.md)
        import wp023_recheck as rc
        a = speech(4.0, 11, rc.R) * 0.05
        line = speech(1.2, 12, rc.R) * 0.1
        w1, w2 = a.copy(), speech(4.0, 13, rc.R) * 0.05
        w1[8000:8000 + len(line)] += line
        w2[20000:20000 + len(line)] += 0.5 * line  # the same line, quieter, elsewhere in the other window
        s, at, lag = rc.best_chunk(w1, w2)
        self.assertGreater(s, 0.6)
        self.assertAlmostEqual(lag - at, (20000 - 8000) / rc.R, delta=0.05)
        self.assertLess(rc.best_chunk(a, w2)[0], 0.3)  # no shared waveform

    def test_detector_thresholds_hold_on_the_b17_recordings(self):  # finding 3
        """The retuned NCC_MIN against b17's real numbers (bor measured them with the masters): the player byte copy
        (the one line that played) stays above it with the ratio to its decoys, every other score (expected WAVs of
        lines that did not sound, every decoy, the null control on the ambience) stays below it."""
        played, chance, nulls = [], [], []
        for t in ("lines", "main", "voices"):
            m = json.loads((self.B17 / ("measure-%s.json" % t)).read_text())
            nulls.append(m["null_control"]["max_score"])
            for l in m["lines"]:
                chance.append(l["decoy_max"])
                (played if l["v"] == "player-bytecopy" else chance).append(l["score"])
        self.assertEqual(len(played), 1)
        self.assertGreaterEqual(played[0], dsp.NCC_MIN * 1.5)
        self.assertLess(max(chance) * 1.2, dsp.NCC_MIN)
        self.assertLess(max(nulls) * 2, dsp.NCC_MIN)
        m = json.loads((self.B17 / "measure-lines.json").read_text())
        pl = next(l for l in m["lines"] if l["v"] == "player-bytecopy")
        self.assertGreaterEqual(pl["score"], dsp.NCC_RATIO * pl["decoy_max"])


def csv_rows():
    import csv
    with open(spec.VOICE_FILES, "r", encoding="utf-8", newline="") as fh:
        return list(csv.DictReader(fh))


if __name__ == "__main__":
    unittest.main()
