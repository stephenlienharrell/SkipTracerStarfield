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


if __name__ == "__main__":
    unittest.main()
