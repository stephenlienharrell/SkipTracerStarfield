"""wp023_delivery.py: how is each vanilla line spoken (quiet, normal, raised, yell), and splices whose pieces match.

Stephen, listening session b20, clip 1: "Combines yelling and talking all into one sentence ... the cuts were probably
fine if they weren't in such different voice tones." The old picks matched words and cut points only. This tool
measures the delivery of every transcribed base-game line of every spliced voice and picks the pieces again. Since the
tone rework (leaf-wp-023.4/.5) the rules and the picker live in wp023_pick.py: one delivery per line is a hard rule
for every line of the dialogue index, and a cut inside a file must sit in a measured pause (R_EDGE).
Measurement only: no AI voice, no generated audio; every sound stays a vanilla recording. Windowless, never starts a game.

    .venv\\Scripts\\python.exe tests\\gates\\WP-023\\bor\\wp023_delivery.py features [--jobs 8]
    .venv\\Scripts\\python.exe tests\\gates\\WP-023\\bor\\wp023_delivery.py classify
    .venv\\Scripts\\python.exe tests\\gates\\WP-023\\bor\\wp023_delivery.py sentences
    .venv\\Scripts\\python.exe tests\\gates\\WP-023\\bor\\wp023_delivery.py coverage
    .venv\\Scripts\\python.exe tests\\gates\\WP-023\\bor\\wp023_delivery.py select
    .venv\\Scripts\\python.exe tests\\gates\\WP-023\\bor\\wp023_delivery.py ab
    .venv\\Scripts\\python.exe tests\\gates\\WP-023\\bor\\wp023_delivery.py seed
    .venv\\Scripts\\python.exe tests\\gates\\WP-023\\bor\\wp023_delivery.py masters

features  per file: frame tracks (10 ms) of pitch, energy and spectral tilt into <work>\\delivery-cache\\<voice>.npz (not in
          git); per line the medians over the voiced frames.
classify  an effort score per line, relative to its own voice, and the class; delivery\\<voice>.csv and classes.json.
sentences per sentence the delivery (delivery\\sentences\\<voice>.csv) and per word edge the measured dip (delivery\\edges\\
          <voice>.csv): numbers only, so the cloud can run the picker without audio.
coverage  the picker over every SPLICE line of docs\\dialogue-index.csv with the measured tables: delivery\\coverage-bor.json.
select    for every spliced test line and every rewrite option (delivery\\rewrite-options.json), the piece sets of one
          class with clean edges, built and heard by the recognizer; delivery\\proposal-tone.json and edge-calibration.json.
ab        <work>\\delivery-ab-tone\\: NN_<line>_B20.wav (the cut in the game so far), _TONE.wav (the new pick),
          _option-A.wav ... for the rewrite options, and README.txt: Stephen's interim test, no game needed.
seed      copies the text evidence into tests\\gates\\WP-023\\evidence-tone\\ (the tone run's own evidence folder; the
          leaf-wp-023.2 evidence stays as it is).
rough     after ab: one line's options with no clean set (default Marrick_m2), built with a looser cut rule and named _ROUGH, to
          judge the wording only; delivery\\rough-<line>.json names the words with no clean piece.
masters   writes the new masters of the test lines (only where a tone set exists) and evidence-tone\\cut.json.
"""
from __future__ import annotations

import argparse
import csv
import difflib
import json
import math
import re
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import wp023_dsp as dsp  # noqa: E402
import wp023_pick as pick  # noqa: E402
import wp023_spec as wspec  # noqa: E402

WP = HERE.parent
REPO = WP.parent.parent.parent
OUT = WP / "delivery"
INDEX = REPO / "docs" / "dialogue-index.csv"
BASE = Path(r"E:\SFVoiceWork")
WORK = BASE / "WP023"
CACHE = WORK / "delivery-cache"
TIMING = BASE / "out" / "timing"
DIALOGUE = BASE / "out" / "dialogue_with_voicetypes.csv"
HOP, WIN = 0.010, 0.040
VOICED = 0.17  # height of the pitch peak (compressed autocorrelation) that counts as voiced
RADIO = set(pick.RADIO)  # recorded through a helmet radio (nothing below 300 Hz, distorted): no pitch can be read,
#                               so the loud frames stand in for the voiced ones and only tilt and loudness can count
PLUGIN = "starfield.esm"


def spec() -> dict:
    """The cut spec with Stephen's picked wordings (delivery/rewrite-options.json, 'chosen')."""
    return wspec.apply_picks(json.loads((WP / "testset" / "cutspec.json").read_text(encoding="utf-8")))


def spliced(s: dict) -> list:
    return [ln for ln in s["lines"] if ln["route"] == "splice" and len(ln["fragments"]) > 1]


def index_splices() -> list:
    """Every SPLICE row of the dialogue index (docs/dialogue-index.csv, the 422 voiced lines plus the minors)."""
    return [r for r in rows(INDEX) if (r.get("tag") or r.get("kind")) == "SPLICE"] if INDEX.is_file() else []


def voices(s: dict) -> list:
    """The test lines' voices and every voice a SPLICE line of the dialogue index is cast in."""
    return sorted({ln["voice_type"] for ln in spliced(s)} | {r["voice_type"] for r in index_splices()})


def female(vt: str) -> bool:
    return "female" in vt or vt.startswith("npcf")


def rows(path: Path) -> list:
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def base_files(vt: str) -> list:
    """The transcribed base-game files of a voice (the cut spec allows base game and SFBGS003 only)."""
    return [r for r in rows(TIMING / (vt + "_files.csv")) if r["WAV_FILE"].lower().startswith(PLUGIN) and r["STATUS"] == "ok"]


def wav_of(vt: str, r: dict) -> Path:
    return BASE / "wav" / vt / r["WAV_FILE"]


# ------------------------------------------------------------------ measurement

def tracks(path: Path, female: bool) -> dict:
    """10 ms tracks: f0 (Hz, 0 = unvoiced), energy dB, tilt dB (1-5 kHz against 80 Hz-1 kHz: pressed, loud voices are
    brighter whatever the recording level). Pitch: autocorrelation of the compressed spectrum, small octave cost."""
    x, sr = dsp.read_wav(path)
    n, hop = int(WIN * sr), int(HOP * sr)
    if len(x) < n + hop:
        x = np.concatenate([x, np.zeros(n + hop - len(x))])
    fr = np.lib.stride_tricks.sliding_window_view(x, n)[::hop]
    w = np.hanning(n)
    y = (fr - fr.mean(axis=1, keepdims=True)) * w
    nfft = 1 << int(math.ceil(math.log2(2 * n)))
    P = np.abs(np.fft.rfft(y, nfft, axis=1)) ** 2
    e = 10 * np.log10(np.mean(y * y, axis=1) + 1e-12)
    f = np.fft.rfftfreq(nfft, 1.0 / sr)
    lo = P[:, (f >= 80) & (f < 1000)].sum(axis=1)
    hi = P[:, (f >= 1000) & (f < 5000)].sum(axis=1)
    tilt = 10 * np.log10((hi + 1e-12) / (lo + 1e-12))
    # Compressed spectrum (power 0.35): a resonance or a radio filter that removed the fundamental no longer wins over the
    # spacing of the harmonics (the eclipticfemale01 lines are recorded through a helmet radio).
    ac = np.fft.irfft(np.maximum(P, 1e-14) ** 0.35 * ((f > 60) & (f < 3000)), nfft, axis=1)[:, :n]
    r = ac / (ac[:, :1] + 1e-12)
    f_lo, f_hi = (110.0, 650.0) if female else (65.0, 500.0)
    a, b = int(sr / f_hi), min(int(sr / f_lo), n - 2)
    lags = np.arange(a, b)
    cost = r[:, a:b] - 0.02 * np.log2(lags / a)
    k = np.argmax(cost, axis=1)
    peak = r[np.arange(len(r)), a + k]
    f0 = sr / lags[k]
    voiced = (peak > VOICED) & (e > e.max() - 35) & (k > 0) & (k < len(lags) - 1)
    m5 = int(0.005 * sr)
    k5 = len(x) // m5
    e5 = 10 * np.log10((x[:k5 * m5].reshape(k5, m5) ** 2).mean(axis=1) + 1e-12)  # 5 ms frames, no window: the cut valleys
    return {"f0": np.where(voiced, f0, 0.0).astype(np.float32), "e": e.astype(np.float32), "tilt": tilt.astype(np.float32),
            "e5": e5.astype(np.float32)}


def summary(t: dict, a: float = 0.0, b: float = 1e9, radio: bool = False) -> dict | None:
    if radio:
        t = {**t, "f0": np.where(t["e"] > t["e"].max() - 18, 100.0, 0.0)}
    i, j = int(max(0, a) / HOP), int(min(b / HOP, len(t["f0"])))
    f0, e, tl = t["f0"][i:j], t["e"][i:j], t["tilt"][i:j]
    v = f0 > 0
    if v.sum() < 4:
        return None
    st = 12 * np.log2(f0[v] / 100.0)
    return {"f0_st": float(np.median(st)), "f0_hi": float(np.percentile(st, 90)), "range_st": float(np.percentile(st, 90) - np.percentile(st, 10)),
            "loud_db": float(np.median(e[v])), "tilt_db": float(np.median(tl[v])), "voiced_s": float(v.sum() * HOP)}


def _one(args):
    path, female = args
    try:
        return tracks(Path(path), female)
    except Exception as ex:  # reported by the caller
        return repr(ex)


def cmd_features(a) -> int:
    CACHE.mkdir(parents=True, exist_ok=True)
    s = spec()
    bad = 0
    with ProcessPoolExecutor(a.jobs) as ex:
        for vt in voices(s):
            fs = base_files(vt)
            res = list(ex.map(_one, [(str(wav_of(vt, r)), female(vt)) for r in fs], chunksize=16))
            pack, n = {}, 0
            for r, t in zip(fs, res):
                if isinstance(t, str):
                    bad += 1
                    print("PROBLEM %s %s" % (r["WAV_FILE"], t))
                    continue
                for k, v in t.items():
                    pack["%s/%s" % (r["WEM_FILE"], k)] = v
                n += 1
            np.savez(CACHE / (vt + ".npz"), **pack)
            print("FEATURES %s files=%d" % (vt, n), flush=True)
    print("FEATURES %s" % ("OK" if not bad else "PROBLEMS %d" % bad))
    return 0 if not bad else 1


class Tracks:
    def __init__(self, vt: str):
        self.z = np.load(CACHE / (vt + ".npz"))
        self.files = set(self.z.files)
        self.names = {k.split("/")[0] for k in self.z.files}
        self.mem = {}

    def get(self, wem: str) -> dict:
        if wem not in self.mem:
            self.mem[wem] = {k: self.z["%s/%s" % (wem, k)] for k in ("f0", "e", "tilt", "e5") if "%s/%s" % (wem, k) in self.files}
        return self.mem[wem]


# ------------------------------------------------------------------ classes

def context() -> dict:
    """voice file -> the dialogue export's facts (quest, category, subtype, emotion, INFO)."""
    want = set(voices(spec()))
    out = {}
    for r in rows(DIALOGUE):
        if r["VOICE_TYPE"].lower() in want and r["VOICE_FILE"].lower().startswith("sound\\voice\\%s\\" % PLUGIN):
            out.setdefault((r["VOICE_TYPE"].lower(), Path(r["VOICE_FILE"].replace("\\", "/")).stem.lower()), r)
    return out


def robust(v):
    v = np.asarray(v, float)
    m = np.median(v)
    return m, max(0.01, 1.4826 * np.median(np.abs(v - m)))


FEATS = ("f0_st", "f0_hi", "tilt_db", "loud_db")


def is_shout(m) -> bool:
    return m["category"] in ("Combat", "Detection") and not m["subtype"].endswith("To Normal")


def is_talk(m) -> bool:
    return m["category"] == "Scene" or m["subtype"] in ("Hello", "Goodbye", "Idle", "Blocking Hellos")


def auc(hi, lo) -> float:
    """Chance that a combat line measures higher than a talk line (0.5 = the feature says nothing)."""
    lo = np.sort(np.asarray(lo, float))
    hi = np.asarray(hi, float)
    return float((np.searchsorted(lo, hi, "left") + np.searchsorted(lo, hi, "right")).mean() / 2 / len(lo))


def score_of(m: dict, v: dict) -> float:
    return sum(v["weights"][k] * (m[k] - v["norm"][k][0]) / v["norm"][k][1] for k in FEATS)


CLASSES = ("quiet", "normal", "raised", "yell")


def klass(score: float, cuts: list) -> str:
    return CLASSES[sum(score >= c for c in cuts)]


def cmd_classify(a) -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    ctx, meta = context(), {}
    for vt in voices(spec()):
        tr, recs = Tracks(vt), []
        # A helmet-radio voice (no energy under 300 Hz) shows almost no voiced frames among its loud ones: then only tilt
        # and loudness can count (eclipticfemale01, b20). Measured per voice, so a new radio voice is found too.
        share = [float(np.mean(t["f0"][t["e"] > t["e"].max() - 18] > 0)) for t in (tr.get(r["WEM_FILE"]) for r in base_files(vt)[:400]
                                                                                 if r["WEM_FILE"] in tr.names) if len(t["e"])]
        voiced_share = float(np.median(share)) if share else 0.0
        radio = vt in RADIO or voiced_share < 0.15
        for r in base_files(vt):
            if r["WEM_FILE"] not in tr.names:
                continue
            m = summary(tr.get(r["WEM_FILE"]), radio=radio)
            if not m or m["voiced_s"] < 0.25:
                continue
            c = ctx.get((vt, r["WEM_FILE"].lower()), {})
            m.update(wem=r["WEM_FILE"], rate_wps=float(r["N_WORDS"]) / max(0.2, float(r["DURATION_S"])), info=c.get("INFO_FORMID", ""),
                     quest=c.get("QUEST_EDID", ""), category=c.get("CATEGORY", ""), subtype=c.get("SUBTYPE", ""), emotion=c.get("EMOTION", ""))
            recs.append(m)
        talk = [m for m in recs if is_talk(m)]
        shout = [m for m in recs if is_shout(m)]
        ref = talk if len(talk) >= 40 else recs
        norm = {k: robust([m[k] for m in ref]) for k in FEATS}
        power = {k: auc([m[k] for m in shout], [m[k] for m in ref]) for k in FEATS}
        gain = {k: max(0.0, power[k] - 0.5) for k in FEATS}
        weights = {k: gain[k] / (sum(gain.values()) or 1.0) for k in FEATS}
        v = {"norm": norm, "weights": weights}
        for m in recs:
            m["score"] = score_of(m, v)
        ss = np.array([m["score"] for m in ref])
        cuts = [float(np.percentile(ss, 15)), float(np.percentile(ss, 75)), float(np.percentile(ss, 95))]
        for m in recs:
            m["cls"] = klass(m["score"], cuts)
        sep = auc([m["score"] for m in shout], [m["score"] for m in ref])
        meta[vt] = {"radio": radio, "voiced_share": round(voiced_share, 3), "lines": len(recs), "reference_lines": len(ref), "combat_lines": len(shout), "separation_auc": round(sep, 3),
                    "feature_auc": {k: round(x, 3) for k, x in power.items()}, "weights": {k: round(x, 4) for k, x in weights.items()}, "norm": {k: [round(x, 3) for x in v] for k, v in norm.items()},
                    "cuts": [round(c, 3) for c in cuts], "classes": {c: sum(m["cls"] == c for m in recs) for c in CLASSES}}
        cols = ["wem", "info", "cls", "score", "f0_st", "f0_hi", "range_st", "tilt_db", "loud_db", "rate_wps", "voiced_s", "category", "subtype", "emotion", "quest"]
        with open(OUT / (vt + ".csv"), "w", encoding="utf-8", newline="\n") as f:
            w = csv.writer(f, lineterminator="\n")
            w.writerow(cols)
            for m in sorted(recs, key=lambda q: q["wem"]):
                w.writerow([("%.2f" % m[c]) if isinstance(m[c], float) else m[c] for c in cols])
        print("%-22s lines=%5d auc=%.3f %s %s" % (vt, len(recs), sep, meta[vt]["feature_auc"], meta[vt]["classes"]))
        by = {}
        for m in recs:
            by.setdefault((m["category"], m["subtype"]), []).append(m)
        for k, v in sorted(by.items(), key=lambda q: -np.median([m["score"] for m in q[1]])):
            if len(v) >= 15 and a.verbose:
                print("    %-40s n=%4d score=%6.2f yell+raised=%3d%%" % ("/".join(k), len(v), np.median([m["score"] for m in v]),
                                                                        100 * np.mean([m["cls"] in ("raised", "yell") for m in v])))
    (OUT / "classes.json").write_text(json.dumps({"format": "sktr-wp023-delivery/1", "voices": meta}, indent=1) + "\n", encoding="utf-8", newline="\n")
    print("CLASSIFY OK")
    return 0


# ------------------------------------------------------------------ selection

# The delivery each test line asks for (first = preferred). From the line's words, staging and the emotion in its row: a
# quiet threat or a dry remark is spoken, not shouted; an order over comms or PA may be raised. Nothing asks for a yell.
# Any other line (rewrite options) takes its classes from the option's entry in delivery/rewrite-options.json.
INTENT = {
    "Mags_a1": ("normal",), "Brask_k1": ("normal",), "Patience_e5": ("normal", "raised"), "Pell_p3": ("normal",),
    "Harrow_p5": ("normal", "raised"), "Merriday_k1": ("normal",), "Mags_h1": ("normal", "raised"), "Plumb_s4": ("normal",),
    "Brask_s1": ("normal", "raised"), "Marrick_m2": ("normal",),
}
C_SECOND = 1.5
NEAR = pick.NEAR
KEEP_SETS = pick.KEEP  # sets per line that are built and given to the speech recognizer
# A cut inside a file sits in the quietest 5 ms of the pause between the two timed words (never inside the neighbour:
# the search stops at the middle of each word). OFFSETS move it that many ms into the piece's own word (word timings
# are only good to a few hundredths of a second); never outward, so no pad can add a neighbour's sound (b20: lines 08
# and 09 were built with 20 ms outward at cuts with no pause, and the recognizer heard a stray syllable).
OFFSETS = (0, 15, 30)
SEARCH_S = 0.040
GAP = {"": 40, ",": 120, ".": 220, "?": 220}  # ms between pieces: inside a phrase, at a comma, at a full stop or question
REWRITES = OUT / "rewrite-options.json"


def norm_word(w: str) -> str:
    return pick.norm_word(w)


def stop_of(w: str) -> str:
    return pick.stop_of(w)


class Voice:
    """Words, tracks, the delivery score of every sentence and the measured dip at every word edge of one voice."""
    audio = True

    def __init__(self, vt: str, meta: dict):
        self.vt, self.v, self.tr = vt, meta["voices"][vt], Tracks(vt)
        self.radio = vt in RADIO or bool(self.v.get("radio"))
        self.cuts = self.v["cuts"]
        self.info = {r["wem"]: r for r in rows(OUT / (vt + ".csv")) if r["info"]}
        self.words = {}
        for r in rows(TIMING / (vt + "_words.csv")):
            if r["WEM_FILE"] in self.info:
                self.words.setdefault(r["WEM_FILE"], []).append((r["WORD"], float(r["START_S"]), float(r["END_S"]), float(r["PROB"])))
        self.index = {}
        for wem, ws in self.words.items():
            for k, w in enumerate(ws):
                self.index.setdefault(norm_word(w[0]), []).append((wem, k))
        self.cache, self.edges = {}, {}

    def sentence_span(self, wem: str, i: int, j: int):
        ws = self.words[wem]
        a, b = i, j
        while a > 0 and not pick.is_end(stop_of(ws[a - 1][0])):
            a -= 1
        while b < len(ws) - 1 and not pick.is_end(stop_of(ws[b][0])):
            b += 1
        return a, b

    def sentence(self, wem: str, i: int, j: int):
        """(score, class, summary) of the sentence(s) holding words i..j, falling back to the whole file."""
        a, b = self.sentence_span(wem, i, j)
        ws = self.words[wem]
        k = (wem, a, b)
        if k not in self.cache:
            m = summary(self.tr.get(wem), ws[a][1], ws[b][2], self.radio)
            if not m or m["voiced_s"] < 0.15:
                m = summary(self.tr.get(wem), radio=self.radio)
            sc = score_of(m, self.v)
            self.cache[k] = (sc, klass(sc, self.cuts), m)
        return self.cache[k]

    def edge(self, wem: str, k: int):
        """The pause between word k and word k + 1: (dip dB, time of the quietest 5 ms) or (None, None) without the 5 ms
        track. The search runs SEARCH_S around the timed boundary and never past the middle of either word."""
        if (wem, k) in self.edges:
            return self.edges[(wem, k)]
        t, ws = self.tr.get(wem), self.words[wem]
        res = (None, None)
        e5 = t.get("e5")
        if e5 is not None and len(e5) and k + 1 < len(ws):
            res = valley(e5, ws[k], ws[k + 1])
        self.edges[(wem, k)] = res
        return res

    def piece(self, wem: str, i: int, j: int):
        ws = self.words[wem]
        s, e = ws[i][1], ws[j][2]
        t = self.tr.get(wem)
        m = summary(t, s, e, self.radio) or summary(t, ws[max(0, i - 2)][1], ws[min(len(ws) - 1, j + 2)][2], self.radio)
        if not m:
            return None
        v = np.flatnonzero(t["f0"][int(s / HOP):int(e / HOP)] > 0)
        st = 12 * np.log2(t["f0"][int(s / HOP):int(e / HOP)][v] / 100.0) if len(v) >= 4 and not self.radio else np.zeros(4)
        sc, cl, sm = self.sentence(wem, i, j)
        n = max(3, len(st) // 3)
        dip_in = None if i == 0 else self.edge(wem, i - 1)[0]
        dip_out = None if j == len(ws) - 1 else self.edge(wem, j)[0]
        return {"wem": wem, "i": i, "j": j, "start_s": s, "end_s": e, "prob": min(w[3] for w in ws[i:j + 1]), "score": sc, "cls": cl,
                "span_score": score_of(m, self.v), "f0_st": m["f0_st"], "f0_in": float(np.median(st[:n])), "f0_out": float(np.median(st[-n:])),
                "tilt_db": m["tilt_db"], "loud_db": m["loud_db"], "dip_in_db": dip_in, "dip_out_db": dip_out,
                "gap_before_s": None if i == 0 else round(ws[i][1] - ws[i - 1][2], 3), "gap_after_s": None if j == len(ws) - 1 else round(ws[j + 1][1] - ws[j][2], 3),
                "starts": i == 0 or stop_of(ws[i - 1][0]) != "", "src_stop": stop_of(ws[j][0]) or ("." if j == len(ws) - 1 else ""),
                "edge": "both" if i == 0 and j == len(ws) - 1 else "start" if i == 0 else "end" if j == len(ws) - 1 else "mid"}

    def find(self, phrase: list) -> list:
        n, out = len(phrase), []
        for wem, i in self.index.get(phrase[0], []):
            ws = self.words[wem]
            if i + n > len(ws) or [norm_word(w[0]) for w in ws[i:i + n]] != phrase or any(stop_of(w[0]) for w in ws[i:i + n - 1]):
                continue
            p = self.piece(wem, i, i + n - 1)
            if p and p["prob"] >= 0.6 and p["end_s"] - p["start_s"] >= 0.08 * n:
                out.append(p)
        return out


def valley(e5, w0, w1):
    """w0, w1: neighbouring timed words (word, start, end, prob). Returns (dip dB, valley time s): the quietest 5 ms frame
    within SEARCH_S of the boundary (not past either word's middle), against the median level of the two words' loud
    frames."""
    b = (w0[2] + w1[1]) / 2
    lo, hi = max((w0[1] + w0[2]) / 2, b - SEARCH_S), min((w1[1] + w1[2]) / 2, b + SEARCH_S)
    i0, i1 = int(lo / 0.005), int(math.ceil(hi / 0.005))
    i1 = min(i1, len(e5))
    if i1 <= i0:
        return None, None
    k = i0 + int(np.argmin(e5[i0:i1]))
    span = e5[int(w0[1] / 0.005):min(len(e5), int(math.ceil(w1[2] / 0.005)))]
    loud = span[span > span.max() - 30] if len(span) else span
    if not len(loud):
        return None, None
    return round(float(np.median(loud) - e5[k]), 2), round((k + 0.5) * 0.005, 4)


def choose(voice, text: str, classes: tuple, staging: str = "in-person"):
    """The picker of wp023_pick with this voice's measured pieces (hard rules R_ONE ... R_SIZE, measured edges)."""
    return pick.choose(voice, text, classes, staging, "measured", KEEP_SETS, {c: C_SECOND * k for k, c in enumerate(classes)})


def old_pieces(voice: Voice, ln: dict) -> list:
    out = []
    for f in ln["fragments"]:
        ws = voice.words.get(f["wem"], [])
        idx = [k for k, w in enumerate(ws) if w[1] >= f["start_s"] - 0.011 and w[2] <= f["end_s"] + 0.011]
        p = voice.piece(f["wem"], idx[0], idx[-1]) if idx else None
        out.append(dict(p or {"wem": f["wem"], "cls": "not measured", "score": float("nan"), "f0_st": float("nan"), "tilt_db": float("nan")}, text=f["text"]))
    return out


def spread(ps: list, k: str):
    v = [p[k] for p in ps if isinstance(p.get(k), (int, float)) and p.get(k) == p.get(k)]
    return round(max(v) - min(v), 2) if v else None


KEEP = ("text", "wem", "i", "j", "start_s", "end_s", "edge", "stop", "src_stop", "prob", "cls", "score", "span_score", "f0_st", "tilt_db", "loud_db",
        "gap_before_s", "gap_after_s", "dip_in_db", "dip_out_db")


def trim(y, rate: int):
    """Word timings can carry silence: keep from 20 ms before the first to 40 ms after the last frame within 30 dB of the loudest."""
    e, n = dsp.frame_energy(y, rate)
    k = np.flatnonzero(e >= e.max() * 1e-3)
    if not len(k):
        return y
    return y[max(0, k[0] * n - int(0.020 * rate)):min(len(y), (k[-1] + 1) * n + int(0.040 * rate))]


def slim(voice, p: dict) -> dict:
    r = voice.info.get(p["wem"], {})
    d = {k: (round(p[k], 3) if isinstance(p[k], float) else p[k]) for k in KEEP if k in p}
    return {**{k: (None if v != v else v) for k, v in d.items()}, "info": r.get("info"), "quest": r.get("quest"), "context": "%s/%s" % (r.get("category"), r.get("subtype"))}


def resample(x, a: int, b: int):
    n = int(round(len(x) * b / a))
    f = np.fft.rfft(x)
    g = np.zeros(n // 2 + 1, complex)
    k = min(len(f), len(g))
    g[:k] = f[:k]
    return np.fft.irfft(g, n) * (n / len(x))


def cut_points(voice: Voice, p: dict, offset_ms: int):
    """(start s, end s or None) of a piece: a file edge stays the file edge; an inner edge is the measured valley of the
    pause, moved offset_ms into the piece's own word (at most a quarter of that word), never outward."""
    ws = voice.words[p["wem"]]
    i, j = p["i"], p["j"]
    off = offset_ms / 1000.0
    if i == 0:
        a = 0.0
    else:
        v = voice.edge(p["wem"], i - 1)[1]
        a = (v if v is not None else ws[i][1]) + min(off, 0.25 * (ws[i][2] - ws[i][1]))
    if j == len(ws) - 1:
        b = None
    else:
        v = voice.edge(p["wem"], j)[1]
        b = (v if v is not None else ws[j][2]) - min(off, 0.25 * (ws[j][2] - ws[j][1]))
    return a, b


def build(voice: Voice, path: list, joins: list, offset_ms: int, s: dict):
    parts, rate, cuts = [], 44100, []
    for p in path:
        y, rt = dsp.read_wav(next((BASE / "wav" / voice.vt).rglob("*_%s.wav" % p["wem"])))
        if rt != rate:  # a few vanilla files are 48 kHz: band-limited resampling of the whole file
            y, rt = resample(y, rt, rate), rate
        a, b = cut_points(voice, p, offset_ms)
        seg = y[int(round(a * rt)):(len(y) if b is None else int(round(b * rt)))]
        if p["edge"] in ("start", "end", "both"):
            seg = trim(seg, rt) if p["edge"] == "both" else seg
        if len(seg) < 0.6 * (p["end_s"] - p["start_s"]) * rt:  # the cut lost the word
            return None
        parts.append(seg)
        cuts.append([round(a, 4), None if b is None else round(b, 4)])
    z, times, gains = dsp.build_line(parts, joins, rate, s["fade_ms"])
    return z, rate, gains, cuts, times


def listen(folder: Path) -> dict:
    """What the speech recognizer already used for the word timings (local, offline) hears in every WAV of a folder."""
    r = subprocess.run(["py", "-I", str(HERE / "wp023_listen.py"), str(folder)], capture_output=True, text=True, encoding="utf-8", errors="replace",
                       creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    if r.returncode:
        raise SystemExit("recognizer failed: " + r.stderr[-500:])
    return json.loads((folder / "heard.json").read_text(encoding="utf-8"))


def said(text: str) -> list:
    return [w for w in (norm_word(x) for x in text.split()) if w]


def match(heard: str, text: str) -> float:
    return difflib.SequenceMatcher(None, said(heard), said(text), autojunk=False).ratio()


def meta_json() -> dict:
    return json.loads((OUT / "classes.json").read_text(encoding="utf-8"))


def cmd_sentences(a) -> int:
    """Numbers only (no words): per sentence its delivery, per word edge its dip, for wp023_pick.Corpus in the cloud."""
    meta = meta_json()
    (OUT / "sentences").mkdir(parents=True, exist_ok=True)
    (OUT / "edges").mkdir(parents=True, exist_ok=True)
    for vt in voices(spec()):
        voice = Voice(vt, meta)
        sent, edges = [], []
        for wem, ws in sorted(voice.words.items()):
            a0 = 0
            for k in range(len(ws)):
                if pick.is_end(stop_of(ws[k][0])) or k == len(ws) - 1:
                    sc, cl, m = voice.sentence(wem, a0, k)
                    sent.append([wem, a0, k, "%.3f" % sc, cl, "%.2f" % m["f0_st"], "%.2f" % m["tilt_db"], "%.2f" % m["loud_db"]])
                    a0 = k + 1
                if k + 1 < len(ws):
                    d, t = voice.edge(wem, k)
                    if d is not None:
                        edges.append([wem, k, "%.2f" % d, "%.4f" % t])
        for name, head, table in (("sentences", ["wem", "a", "b", "score", "cls", "f0_st", "tilt_db", "loud_db"], sent),
                                  ("edges", ["wem", "i", "dip_db", "valley_s"], edges)):
            with open(OUT / name / (vt + ".csv"), "w", encoding="utf-8", newline="\n") as f:
                w = csv.writer(f, lineterminator="\n")
                w.writerow(head)
                w.writerows(table)
        print("SENTENCES %s sentences=%d edges=%d" % (vt, len(sent), len(edges)), flush=True)
    print("SENTENCES OK voices=%d" % len(voices(spec())))
    return 0


def cmd_coverage(a) -> int:
    res = pick.coverage(INDEX, TIMING, OUT)
    res["measured_on"] = "bor (sentence delivery and measured edges)"
    (OUT / "coverage-bor.json").write_text(json.dumps(res, indent=1, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    t = res["totals"]
    print("COVERAGE OK " + " ".join("%s=%s" % kv for kv in t.items()))
    return 0


def targets(s: dict) -> list:
    """The spliced test lines and every rewrite option: (key, line dict for the output, classes, staging)."""
    out = []
    for ln in spliced(s):
        out.append((ln["line_key"], {"n": ln["n"], "line_key": ln["line_key"], "speaker": ln["speaker"], "voice_type": ln["voice_type"],
                                     "text": ln["text"], "staging": ln["staging"], **({"picked": ln["picked"]} if ln.get("picked") else {})}, tuple(ln.get("picked_classes") or INTENT.get(ln["line_key"], ("normal", "raised"))), ln))
    if REWRITES.is_file():
        rw = json.loads(REWRITES.read_text(encoding="utf-8"))
        for line in rw["lines"]:
            for o in line["options"]:
                key = "%s.%s" % (line["line_key"], o["option"])
                out.append((key, {"n": line["n"], "line_key": line["line_key"], "option": o["option"], "speaker": line["speaker"],
                                  "voice_type": line["voice_type"], "text": o["text"], "staging": line["staging"]}, tuple(o["classes"]), None))
    return out


def calibration(vs: dict, meta: dict) -> dict:
    """The measured dips at every inner cut of b20's re-picked sets (proposal.json), beside what the recognizer heard:
    does R_EDGE refuse the sets that were heard with a stray syllable, and keep the ones heard right?"""
    old = json.loads((OUT / "proposal.json").read_text(encoding="utf-8")) if (OUT / "proposal.json").is_file() else {"lines": []}
    out = []
    for r in old["lines"]:
        if not r.get("new"):
            continue
        voice = vs.get(r["voice_type"]) or vs.setdefault(r["voice_type"], Voice(r["voice_type"], meta))
        pieces = []
        for p in r["new"]:
            ws = voice.words.get(p["wem"], [])
            idx = [k for k, w in enumerate(ws) if w[1] >= p["start_s"] - 0.011 and w[2] <= p["end_s"] + 0.011]
            q = voice.piece(p["wem"], idx[0], idx[-1]) if idx else None
            if q:
                pieces.append(dict(q, text=p["text"]))
        refused = pick.violations(pieces, r["text"], "PA" if r["line_key"] == "Mags_h1" else "in-person", None, "measured") if len(pieces) == len(r["new"]) else ["not measured"]
        out.append({"line_key": r["line_key"], "heard_match": r.get("heard_match"), "pad_ms_b20": r.get("pad_ms"),
                    "edges": [{"text": q["text"], "gap_before_s": q["gap_before_s"], "dip_in_db": q["dip_in_db"], "gap_after_s": q["gap_after_s"],
                               "dip_out_db": q["dip_out_db"], "src_stop": q["src_stop"]} for q in pieces],
                    "new_rules": [v for v in refused if not v.startswith("R_SIZE")]})
    return {"format": "sktr-wp023-edge-calibration/1", "MIN_DIP_DB": pick.MIN_DIP_DB, "MIN_GAP_S": pick.MIN_GAP_S, "lines": out}


def cmd_select(a) -> int:
    s, meta = spec(), meta_json()
    vs, out = {}, []
    tries = WORK / "delivery-cache" / "tries-tone"
    tries.mkdir(parents=True, exist_ok=True)
    for f in tries.glob("*.wav"):
        f.unlink()
    plan = {}
    for key, rec, classes, _ln in targets(s):
        vt = rec["voice_type"]
        voice = vs.get(vt) or vs.setdefault(vt, Voice(vt, meta))
        sets, have = choose(voice, rec["text"], classes, rec["staging"])
        plan[key] = (sets, have)
        for k, (_c, _cl, path) in enumerate(sets):
            joins = [{"gap_ms": GAP[p["stop"]], "xfade_ms": 8} for p in path[:-1]]
            for off in OFFSETS:
                b = build(voice, path, joins, off, s)
                if b is not None:
                    dsp.write_wav(tries / ("%s.%03d.%d.wav" % (key, k, off)), b[0], b[1])
    heard = listen(tries) if any(tries.glob("*.wav")) else {}
    for key, rec, classes, ln in targets(s):
        vt = rec["voice_type"]
        voice = vs[vt]
        sets, have = plan[key]
        ranked = []
        for k, (c, cl, path) in enumerate(sets):
            for off in OFFSETS:
                h = heard.get("%s.%03d.%d.wav" % (key, k, off))
                if h is not None:
                    ranked.append((-match(h["text"], rec["text"]), c - 6.0 * h["prob"], c, cl, path, off, h))
        ranked.sort(key=lambda q: q[:2])
        rec.update(wanted=list(classes), pitch_readable=not voice.radio, available=have)
        if ln is not None:
            old = old_pieces(voice, ln)
            rec.update(old=[slim(voice, p) for p in old], old_spread={k: spread(old, k) for k in ("score", "f0_st", "tilt_db")})
        if ranked:
            _m, _r, c, cl, path, off, h = ranked[0]
            bad = pick.violations(path, rec["text"], rec["staging"], voice.cuts[2], "measured")
            if bad:  # never reached: choose() checks every set; kept as the last guard before anything is built from it
                raise SystemExit("%s: the chosen set breaks %s" % (key, bad))
            good = -ranked[0][0]
            rec.update(result="consistent" if good == 1.0 else "one tone, but the words are not heard cleanly", offset_ms=off, heard=h["text"],
                       heard_match=round(good, 2), heard_prob=round(h["prob"], 2), sets_built=len(sets), wavs_heard=len(ranked),
                       sets_heard_right=len({id(q[4]) for q in ranked if q[0] == -1.0}), delivery=cl, cost=round(c, 2), new=[slim(voice, p) for p in path],
                       new_spread={k: spread(path, k) for k in ("score", "f0_st", "tilt_db")}, continuity=pick.continuity(path, voice.radio),
                       joins=[{"gap_ms": GAP[p["stop"]], "xfade_ms": 8} for p in path[:-1]])
        else:
            rec.update(result="no consistent set: rewrite", delivery=None, new=[])
        out.append(rec)
        print("%s  %s -> %s %s heard=%r" % (key, rec["text"], rec["result"], rec.get("delivery"), rec.get("heard")), flush=True)
    cal = calibration(vs, meta)
    (OUT / "edge-calibration.json").write_text(json.dumps(cal, indent=1, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    (OUT / "proposal-tone.json").write_text(json.dumps({"format": "sktr-wp023-tone-proposal/1", "status": "proposal: Stephen hears the A/B files first",
                                                        "rules": {"SPREAD": pick.SPREAD, "MIN_GAP_S": pick.MIN_GAP_S, "MIN_DIP_DB": pick.MIN_DIP_DB,
                                                                  "OFFSETS_MS": OFFSETS, "SEARCH_S": SEARCH_S},
                                                        "gaps_ms": GAP, "lines": out}, indent=1, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    tl = [r for r in out if "option" not in r]
    print("CALIBRATION " + " ".join("%s:%s:%s" % (c["line_key"], c["heard_match"], "refused" if c["new_rules"] else "kept") for c in cal["lines"]))
    print("SELECT OK lines=%d consistent=%d one_tone=%d none=%d options=%d options_built=%d" % (
        len(tl), sum(r["result"] == "consistent" for r in tl), sum(bool(r["new"]) for r in tl), sum(not r["new"] for r in tl),
        len(out) - len(tl), sum(bool(r["new"]) for r in out if "option" in r)))
    return 0


AB = "delivery-ab-tone"


def cmd_ab(a) -> int:
    s, meta = spec(), meta_json()
    prop = json.loads((OUT / "proposal-tone.json").read_text(encoding="utf-8"))
    d = WORK / AB
    d.mkdir(parents=True, exist_ok=True)
    for f in d.glob("*.wav"):
        f.unlink()
    vs, sums = {}, {}
    lines = ["Skip Tracer voice test: the spliced test lines again, every piece in ONE tone of voice (tone run).",
             "Double-click a file to play it. No game needed.",
             "  NN_<line>_B20.wav   the cut you heard in the game (b20)",
             "  NN_<line>_TONE.wav  the new cut: all pieces of one delivery, every cut in a measured pause",
             "  NN_<line>_option-A.wav, -B, -C   other wordings for lines that cannot be built in one tone",
             "    (pick one per line in plan/asks/2026-12-21-voice-rewrite-options.md)",
             "  NN_<line>_option-A_ROUGH.wav   one tone, but one cut is not in a clean pause: only to judge the wording",
             "No radio, PA or helmet effect is added here, so the tone is easier to judge. Every piece is an original",
             "Starfield recording, cut and joined. No AI voice, no generated sound.", ""]
    for r in prop["lines"]:
        stem = "%02d_%s" % (r["n"], r["line_key"])
        name = stem + ("_option-%s" % r["option"] if "option" in r else "_TONE")
        if "option" not in r:
            old = WORK / "masters" / (r["line_key"] + ".wav")
            if old.is_file() and not (d / (stem + "_B20.wav")).exists():
                x, rate = dsp.read_wav(old)
                dsp.write_wav(d / (stem + "_B20.wav"), x, rate)
            lines.append("%s  %s: \"%s\"%s" % (stem, r["speaker"], r["text"], "  (Stephen picked option %s)" % r["picked"] if r.get("picked") else ""))
        else:
            lines.append("%s  %s, option %s: \"%s\"" % (stem, r["speaker"], r["option"], r["text"]))
        if r["new"]:
            voice = vs.get(r["voice_type"]) or vs.setdefault(r["voice_type"], Voice(r["voice_type"], meta))
            b = build(voice, r["new"], r["joins"], r["offset_ms"], s)
            if b is None:
                raise SystemExit("%s: the chosen set no longer builds" % name)
            dsp.write_wav(d / (name + ".wav"), b[0], b[1])
            sums[name] = {"seconds": round(len(b[0]) / b[1], 2), "gains_db": b[2], "cuts_s": b[3], "delivery": r["delivery"], "heard_match": r["heard_match"]}
            lines.append("    %s.wav: all pieces %s: %s" % (name, r["delivery"], ", ".join("\"%s\"" % p["text"] for p in r["new"])))
            lines.append("    The speech recognizer hears it as: \"%s\"%s" % (r["heard"], "" if r["heard_match"] == 1.0 else "  (not exactly the words: listen for a stray syllable at a cut)"))
        else:
            lines.append("    no file: no set of pieces in one tone with clean cuts exists for these words.")
        lines.append("")
    (d / "README.txt").write_bytes("\r\n".join(lines).encode("utf-8"))
    (OUT / "ab-tone.json").write_text(json.dumps({"format": "sktr-wp023-ab-tone/1", "folder": str(d), "files": sums}, indent=1) + "\n", encoding="utf-8", newline="\n")
    print("AB OK %s files=%d" % (d, len(sums)))
    return 0


ROUGH_DIP_DB = 4.0  # 'rough' only: the cut rule loosened from MIN_DIP_DB, every other hard rule unchanged


def cmd_rough(a) -> int:
    """After ab: the options of one line that have no clean set, built with cuts of at least ROUGH_DIP_DB, so Stephen can
    judge the wording. Named _ROUGH, never used for a master. Says which words have no clean piece."""
    s, meta = spec(), meta_json()
    line = next(x for x in json.loads(REWRITES.read_text(encoding="utf-8"))["lines"] if x["line_key"] == a.line)
    d, tries = WORK / AB, WORK / "delivery-cache" / "tries-rough"
    tries.mkdir(parents=True, exist_ok=True)
    for f in tries.glob("*.wav"):
        f.unlink()
    voice, todo, out = Voice(line["voice_type"], meta), {}, []
    clean = pick.MIN_DIP_DB
    for o in line["options"]:
        toks = pick.tokens(o["text"])
        no_clean = []
        for t in toks:
            ok = [p for p in voice.find([norm_word(t)]) if not pick.piece_violations(p, stop_of(t), None, voice.cuts[2], "measured")]
            if not any(p["cls"] in o["classes"] for p in ok):
                no_clean.append(t)
        rec = {"option": o["option"], "text": o["text"], "words_without_clean_piece": no_clean}
        out.append(rec)
        if choose(voice, o["text"], tuple(o["classes"]), line["staging"])[0]:
            rec["result"] = "has a clean set: see ab"
            continue
        pick.MIN_DIP_DB = ROUGH_DIP_DB
        try:
            sets, _have = choose(voice, o["text"], tuple(o["classes"]), line["staging"])
        finally:
            pick.MIN_DIP_DB = clean
        rec["result"] = "rough" if sets else "no one-tone set"
        for k, (c, cl, path) in enumerate(sets):
            joins = [{"gap_ms": GAP[p["stop"]], "xfade_ms": 8} for p in path[:-1]]
            for off in OFFSETS:
                b = build(voice, path, joins, off, s)
                if b is not None:
                    name = "%s.%03d.%d.wav" % (o["option"], k, off)
                    dsp.write_wav(tries / name, b[0], b[1])
                    todo[name] = (rec, c, cl, path, off, b)
    heard = listen(tries) if todo else {}
    best = {}
    for name, (rec, c, cl, path, off, b) in todo.items():
        h = heard[name]
        r = (-match(h["text"], rec["text"]), c - 6.0 * h["prob"])
        if rec["option"] not in best or r < best[rec["option"]][0]:
            best[rec["option"]] = (r, name, cl, path, off, b, h)
    stem = "%02d_%s" % (line["n"], line["line_key"])
    for f in d.glob(stem + "_option-*_ROUGH.wav"):
        f.unlink()
    notes = ["", "%s: rough previews of the options (one tone, one cut not in a clean pause)" % stem]
    for rec in out:
        if rec["option"] in best:
            r, _name, cl, path, off, b, h = best[rec["option"]]
            wav = "%s_option-%s_ROUGH.wav" % (stem, rec["option"])
            dsp.write_wav(d / wav, b[0], b[1])
            rec.update(file=wav, delivery=cl, heard=h["text"], heard_match=round(-r[0], 2), offset_ms=off, seconds=round(len(b[0]) / b[1], 2), new=[slim(voice, p) for p in path],
                       rough_cuts=[v for v in pick.violations(path, rec["text"], line["staging"], voice.cuts[2], "measured")])
            notes.append("    %s: \"%s\", all pieces %s. The speech recognizer hears: \"%s\"" % (wav, rec["text"], cl, h["text"]))
        else:
            notes.append("    option %s \"%s\": %s" % (rec["option"], rec["text"], rec["result"]))
        if rec["words_without_clean_piece"]:
            notes.append("        no clean recording in this voice and tone for: %s" % ", ".join(rec["words_without_clean_piece"]))
        print("ROUGH %s.%s %s -> %s heard=%r no_clean=%s" % (line["line_key"], rec["option"], rec["text"], rec["result"], rec.get("heard"), rec["words_without_clean_piece"]))
    with open(d / "README.txt", "ab") as f:
        f.write("\r\n".join(notes + [""]).encode("utf-8"))
    (OUT / ("rough-%s.json" % line["line_key"])).write_text(json.dumps({"format": "sktr-wp023-rough/1", "line_key": line["line_key"], "rough_dip_db": ROUGH_DIP_DB,
                                                                        "min_dip_db": clean, "options": out}, indent=1, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    print("ROUGH OK files=%d" % len(best))
    return 0


EVIDENCE_TONE = WP / "evidence-tone"


def cmd_seed(a) -> int:
    """The tone run keeps its own evidence: a copy of leaf-wp-023.2's text evidence (not its game sessions) to start from."""
    src = WP / "evidence"
    n = 0
    for p in sorted(src.rglob("*")):
        r = p.relative_to(src)
        if p.is_dir() or r.parts[0].startswith("session-") or r.name.startswith("gate-check-") or p.suffix.lower() not in (".json", ".txt", ".log", ".md"):
            continue
        q = EVIDENCE_TONE / r
        q.parent.mkdir(parents=True, exist_ok=True)
        q.write_bytes(p.read_bytes())
        n += 1
    print("SEED OK files=%d into %s" % (n, EVIDENCE_TONE))
    return 0


def cmd_masters(a) -> int:
    """The new masters of the spliced test lines (only where a tone set exists; the others keep their b20 master and
    wait for Stephen's rewrite pick), and evidence-tone/cut.json."""
    import hashlib
    s, meta = spec(), meta_json()
    prop = json.loads((OUT / "proposal-tone.json").read_text(encoding="utf-8"))
    vs, res, kept = {}, {}, []
    for r in prop["lines"]:
        if "option" in r:
            continue
        mp = WORK / "masters" / (r["line_key"] + ".wav")
        if not r["new"]:
            kept.append(r["line_key"])
            continue
        bad = pick.violations(r["new"], r["text"], r["staging"], meta["voices"][r["voice_type"]]["cuts"][2], "measured")
        if bad:
            raise SystemExit("%s breaks %s" % (r["line_key"], bad))
        voice = vs.get(r["voice_type"]) or vs.setdefault(r["voice_type"], Voice(r["voice_type"], meta))
        z, rate, gains, cuts, times = build(voice, r["new"], r["joins"], r["offset_ms"], s)
        dsp.write_wav(mp, z, rate)
        (mp.parent / (r["line_key"] + ".joins.txt")).write_text("".join("%.4f\n" % t for t in times), encoding="utf-8", newline="\n")
        res[r["line_key"]] = {"rate": rate, "seconds": round(len(z) / rate, 3), **dsp.levels(z), "gains_db": gains, "delivery": r["delivery"],
                              "joins": r["joins"], "joins_s": times, "fragments": [{"wem": p["wem"], "words": [p["i"], p["j"]], "cut_s": c, "cls": p["cls"]} for p, c in zip(r["new"], cuts)],
                              "sha256": hashlib.sha256(mp.read_bytes()).hexdigest()}
    EVIDENCE_TONE.mkdir(parents=True, exist_ok=True)
    (EVIDENCE_TONE / "cut-tone.json").write_text(json.dumps({"format": "sktr-wp023-cut-tone/1", "lines": res, "kept_b20": kept, "problems": []},
                                                            indent=1, sort_keys=True) + "\n", encoding="utf-8", newline="\n")
    print("MASTERS OK new=%d kept_b20=%d (%s)" % (len(res), len(kept), ", ".join(kept)))
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="wp023_delivery.py")
    sub = ap.add_subparsers(dest="cmd", required=True)
    f = sub.add_parser("features")
    f.add_argument("--jobs", type=int, default=8)
    c = sub.add_parser("classify")
    c.add_argument("--verbose", action="store_true")
    for name in ("sentences", "coverage", "select", "ab", "seed", "masters"):
        sub.add_parser(name)
    r = sub.add_parser("rough")
    r.add_argument("--line", default="Marrick_m2")
    a = ap.parse_args(argv)
    return {"features": cmd_features, "classify": cmd_classify, "sentences": cmd_sentences, "coverage": cmd_coverage, "select": cmd_select,
            "ab": cmd_ab, "rough": cmd_rough, "seed": cmd_seed, "masters": cmd_masters}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
