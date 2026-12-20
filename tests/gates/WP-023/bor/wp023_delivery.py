"""wp023_delivery.py: how is each vanilla line spoken (quiet, normal, raised, yell), and splices whose pieces match.

Stephen, listening session b20, clip 1: "Combines yelling and talking all into one sentence ... the cuts were probably
fine if they weren't in such different voice tones." The old picks matched words and cut points only. This tool
measures the delivery of every transcribed base-game line of the test voices and picks the pieces again.
Measurement only: no AI voice, no generated audio; every sound stays a vanilla recording. Windowless, never starts a game.

    .venv\\Scripts\\python.exe tests\\gates\\WP-023\\bor\\wp023_delivery.py features [--jobs 8]
    .venv\\Scripts\\python.exe tests\\gates\\WP-023\\bor\\wp023_delivery.py classify
    .venv\\Scripts\\python.exe tests\\gates\\WP-023\\bor\\wp023_delivery.py select
    .venv\\Scripts\\python.exe tests\\gates\\WP-023\\bor\\wp023_delivery.py ab

features  per file: frame tracks (10 ms) of pitch, energy and spectral tilt into <work>\\delivery-cache\\<voice>.npz (not in
          git); per line the medians over the voiced frames.
classify  an effort score per line, relative to its own voice, and the class; delivery\\<voice>.csv and classes.json.
select    for every spliced test line, the piece sets of one class, cheapest first; delivery\\proposal.json.
ab        <work>\\delivery-ab\\NN_<line>_OLD.wav / _NEW.wav and README.txt.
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

WP = HERE.parent
OUT = WP / "delivery"
BASE = Path(r"E:\SFVoiceWork")
WORK = BASE / "WP023"
CACHE = WORK / "delivery-cache"
TIMING = BASE / "out" / "timing"
DIALOGUE = BASE / "out" / "dialogue_with_voicetypes.csv"
HOP, WIN = 0.010, 0.040
VOICED = 0.17  # height of the pitch peak (compressed autocorrelation) that counts as voiced
RADIO = {"eclipticfemale01"}  # recorded through a helmet radio (nothing below 300 Hz, distorted): no pitch can be read,
#                               so the loud frames stand in for the voiced ones and only tilt and loudness can count
PLUGIN = "starfield.esm"


def spec() -> dict:
    return json.loads((WP / "testset" / "cutspec.json").read_text(encoding="utf-8"))


def spliced(s: dict) -> list:
    return [ln for ln in s["lines"] if ln["route"] == "splice" and len(ln["fragments"]) > 1]


def voices(s: dict) -> list:
    return sorted({ln["voice_type"] for ln in spliced(s)})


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
    return {"f0": np.where(voiced, f0, 0.0).astype(np.float32), "e": e.astype(np.float32), "tilt": tilt.astype(np.float32)}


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
    sex = {ln["voice_type"]: ln["sex"] for ln in s["lines"]}
    bad = 0
    with ProcessPoolExecutor(a.jobs) as ex:
        for vt in voices(s):
            fs = base_files(vt)
            res = list(ex.map(_one, [(str(wav_of(vt, r)), sex[vt] == "F") for r in fs], chunksize=16))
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
        self.names = {k.split("/")[0] for k in self.z.files}
        self.mem = {}

    def get(self, wem: str) -> dict:
        if wem not in self.mem:
            self.mem[wem] = {k: self.z["%s/%s" % (wem, k)] for k in ("f0", "e", "tilt")}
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
        for r in base_files(vt):
            if r["WEM_FILE"] not in tr.names:
                continue
            m = summary(tr.get(r["WEM_FILE"]), radio=vt in RADIO)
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
        meta[vt] = {"lines": len(recs), "reference_lines": len(ref), "combat_lines": len(shout), "separation_auc": round(sep, 3),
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

# The delivery each line asks for (first = preferred). From the line's words, staging and the emotion in its row: a quiet
# threat or a dry remark is spoken, not shouted; an order over comms or PA may be raised. Nothing asks for a yell.
INTENT = {
    "Mags_a1": ("normal",), "Brask_k1": ("normal",), "Patience_e5": ("normal", "raised"), "Pell_p3": ("normal",),
    "Harrow_p5": ("normal", "raised"), "Merriday_k1": ("normal",), "Mags_h1": ("normal", "raised"), "Plumb_s4": ("normal",),
    "Brask_s1": ("normal", "raised"), "Marrick_m2": ("normal",),
}
C_PIECE, C_SECOND = 2.5, 1.5
NEAR = 0.6  # every piece's sentence scores within this of one common level (a class edge between two near scores is no reason to refuse)
KEEP_SETS = 60  # sets per line that are built and given to the speech recognizer
PADS = (20, 0, -30, -60)  # ms kept around a cut, negative = cut inside the timed word (word timings are only good to
#                          a few hundredths of a second, so a neighbouring syllable can leak in): all are tried
GAP = {"": 40, ",": 120, ".": 220}  # ms between pieces: inside a phrase as before, longer where the line has a comma or full stop


def norm_word(w: str) -> str:
    return re.sub(r"[^a-z0-9']", "", w.lower().replace("\u2019", "'")).strip("'")


def stop_of(w: str) -> str:
    w = w.rstrip("\"'\u201d")
    return "" if not w else "." if w[-1:] in ".?!" else "," if w[-1:] in ",;:-\u2014\u2026" else ""


class Voice:
    """Words, tracks and the delivery score of every sentence of one voice."""

    def __init__(self, vt: str, meta: dict):
        self.vt, self.v, self.radio, self.tr = vt, meta["voices"][vt], vt in RADIO, Tracks(vt)
        self.info = {r["wem"]: r for r in rows(OUT / (vt + ".csv")) if r["info"]}
        self.words = {}
        for r in rows(TIMING / (vt + "_words.csv")):
            if r["WEM_FILE"] in self.info:
                self.words.setdefault(r["WEM_FILE"], []).append((r["WORD"], float(r["START_S"]), float(r["END_S"]), float(r["PROB"])))
        self.cache = {}

    def sentence(self, wem: str, i: int, j: int):
        """(score, class) of the sentence(s) holding words i..j, falling back to the whole file."""
        ws = self.words[wem]
        a, b = i, j
        while a > 0 and stop_of(ws[a - 1][0]) != ".":
            a -= 1
        while b < len(ws) - 1 and stop_of(ws[b][0]) != ".":
            b += 1
        k = (wem, a, b)
        if k not in self.cache:
            m = summary(self.tr.get(wem), ws[a][1], ws[b][2], self.radio)
            if not m or m["voiced_s"] < 0.15:
                m = summary(self.tr.get(wem), radio=self.radio)
            sc = score_of(m, self.v)
            self.cache[k] = (sc, klass(sc, self.v["cuts"]))
        return self.cache[k]

    def piece(self, wem: str, i: int, j: int):
        ws = self.words[wem]
        s, e = ws[i][1], ws[j][2]
        t = self.tr.get(wem)
        m = summary(t, s, e, self.radio) or summary(t, ws[max(0, i - 2)][1], ws[min(len(ws) - 1, j + 2)][2], self.radio)
        if not m:
            return None
        v = np.flatnonzero(t["f0"][int(s / HOP):int(e / HOP)] > 0)
        st = 12 * np.log2(t["f0"][int(s / HOP):int(e / HOP)][v] / 100.0) if len(v) >= 4 and not self.radio else np.zeros(4)
        en = t["e"]
        floor = []
        for x, edge in ((s, i == 0), (e, j == len(ws) - 1)):
            k = int(x / HOP)
            near = en[max(0, k - 5):k + 4]
            floor.append(30.0 if edge else float(m["loud_db"] - near.min()) if len(near) else 0.0)
        sc, cl = self.sentence(wem, i, j)
        n = max(3, len(st) // 3)
        return {"wem": wem, "i": i, "j": j, "start_s": s, "end_s": e, "prob": min(w[3] for w in ws[i:j + 1]), "score": sc, "cls": cl,
                "span_score": score_of(m, self.v), "f0_st": m["f0_st"], "f0_in": float(np.median(st[:n])), "f0_out": float(np.median(st[-n:])),
                "tilt_db": m["tilt_db"], "loud_db": m["loud_db"], "cut_in_db": floor[0], "cut_out_db": floor[1],
                "starts": i == 0 or stop_of(ws[i - 1][0]) != "", "ends": stop_of(ws[j][0]) or ("." if j == len(ws) - 1 else ""),
                "edge": "both" if i == 0 and j == len(ws) - 1 else "start" if i == 0 else "end" if j == len(ws) - 1 else "mid"}

    def find(self, phrase: list) -> list:
        n, out = len(phrase), []
        for wem, ws in self.words.items():
            ks = [norm_word(w[0]) for w in ws]
            for i in range(len(ks) - n + 1):
                if ks[i:i + n] == phrase and all(stop_of(w[0]) == "" for w in ws[i:i + n - 1]):
                    p = self.piece(wem, i, i + n - 1)
                    if p and p["prob"] >= 0.6 and p["end_s"] - p["start_s"] >= 0.08 * n:
                        out.append(p)
        return out


def unary(p: dict, starts: bool, ends: str) -> float:
    c = sum(max(0.0, 12.0 - p[k]) / 12.0 for k in ("cut_in_db", "cut_out_db"))
    c += 0.8 * (starts != p["starts"]) + (0.0 if ends == p["ends"] else 0.3 if ends and p["ends"] else 0.8)
    return c + max(0.0, 0.9 - p["prob"]) + 0.25 * abs(p["span_score"] - p["score"])


def pair(a: dict, b: dict, radio: bool, sentence_break: bool) -> float:
    w = 0.4 if sentence_break else 1.0
    c = abs(a["score"] - b["score"]) + 0.1 * abs(a["tilt_db"] - b["tilt_db"]) + 0.08 * max(0.0, abs(a["loud_db"] - b["loud_db"]) - 3)
    if not radio:
        c += w * 0.25 * max(0.0, abs(a["f0_out"] - b["f0_in"]) - 1.5) + 0.12 * abs(a["f0_st"] - b["f0_st"])
    return c - (0.7 if a["wem"] == b["wem"] else 0.0)


def choose(voice: Voice, text: str, classes: tuple):
    """Cheapest set of pieces for text: every way of splitting it, one delivery level for all pieces (Viterbi per level)."""
    toks = text.split()
    n = len(toks)
    ws, stops = [norm_word(w) for w in toks], [stop_of(w) for w in toks]
    spans = {(i, j): voice.find(ws[i:j + 1]) for i in range(n) for j in range(i, n)
             if all(s != "." for s in stops[i:j])}
    cuts = voice.v["cuts"]
    lo, hi = min(cuts[0] - 1.0, -1.0), cuts[2]
    found = {}
    for level in np.arange(lo, hi, 0.2):
        cl = klass(level, cuts)
        if cl not in classes:
            continue
        add = C_SECOND * classes.index(cl)
        state = {-1: [(add, None, [])]}  # end word -> [(cost, last piece, path)]
        for j in range(n):
            outs = []
            for i in range(j + 1):
                prev = state.get(i - 1)
                cand = [(unary(p, i == 0 or stops[i - 1] != "", stops[j]) + 1.5 * abs(p["score"] - level) + C_PIECE, p)
                        for p in spans.get((i, j), []) if abs(p["score"] - level) <= NEAR and p["cls"] == cl and p["span_score"] < cuts[2]]
                if not prev or not cand:
                    continue
                cand.sort(key=lambda q: q[0])
                for u, p in cand[:60]:
                    ways = sorted(((c0 + (pair(l0, p, voice.radio, stops[i - 1] == ".") if l0 else 0.0), path0) for c0, l0, path0 in prev), key=lambda q: q[0])
                    for c, path in ways[:max(6, 200 // len(cand))]:
                        outs.append((c + u, p, path + [dict(p, text=" ".join(toks[i:j + 1]), stop=stops[j])]))
            if outs:
                outs.sort(key=lambda q: q[0])
                state[j] = outs[:200]
        for c, _p, path in state.get(n - 1, []):
            k = tuple((p["wem"], p["i"], p["j"]) for p in path)
            if k not in found or c < found[k][0]:
                found[k] = (c, cl, path)
    # The cheapest sets, with each piece held to its share (a word with many recordings gives them all a turn, a word with
    # one recording is in every set), so a badly cut piece cannot sink them all.
    best, uses, alts = [], {}, {}
    for _c, _cl, path in found.values():
        for p in path:
            alts.setdefault(p["text"], set()).add((p["wem"], p["i"], p["j"]))
    cap = {k: max(KEEP_SETS // 4, 2 * KEEP_SETS // len(v)) for v in alts.values() for k in v}
    for c, cl, path in sorted(found.values(), key=lambda q: q[0]):
        ks = [(p["wem"], p["i"], p["j"]) for p in path]
        if len(best) < KEEP_SETS and (len(found) <= KEEP_SETS or all(uses.get(k, 0) < cap[k] for k in ks)):
            best.append((c, cl, path))
            for k in ks:
                uses[k] = uses.get(k, 0) + 1
    have = {"%s" % " ".join(toks[i:j + 1]): {c: sum(p["cls"] == c for p in v) for c in CLASSES} for (i, j), v in spans.items() if v}
    return best, have


def old_pieces(voice: Voice, ln: dict) -> list:
    out = []
    for f in ln["fragments"]:
        ws = voice.words.get(f["wem"], [])
        idx = [k for k, w in enumerate(ws) if w[1] >= f["start_s"] - 0.011 and w[2] <= f["end_s"] + 0.011]
        p = voice.piece(f["wem"], idx[0], idx[-1]) if idx else None
        out.append(dict(p or {"wem": f["wem"], "cls": "not measured", "score": float("nan"), "f0_st": float("nan"), "tilt_db": float("nan")}, text=f["text"]))
    return out


def spread(ps: list, k: str):
    v = [p[k] for p in ps if p.get(k) == p.get(k)]
    return round(max(v) - min(v), 2) if v else None


KEEP = ("text", "wem", "start_s", "end_s", "edge", "stop", "prob", "cls", "score", "span_score", "f0_st", "tilt_db", "loud_db", "cut_in_db", "cut_out_db")


def trim(y, rate: int):
    """Word timings can carry silence: keep from 20 ms before the first to 40 ms after the last frame within 30 dB of the loudest."""
    e, n = dsp.frame_energy(y, rate)
    k = np.flatnonzero(e >= e.max() * 1e-3)
    if not len(k):
        return y
    return y[max(0, k[0] * n - int(0.020 * rate)):min(len(y), (k[-1] + 1) * n + int(0.040 * rate))]


def slim(voice: Voice, p: dict) -> dict:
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


def build(voice_type: str, path: list, joins: list, pad: int, s: dict):
    parts, rate = [], 44100
    for p in path:
        y, rt = dsp.read_wav(next((BASE / "wav" / voice_type).rglob("*_%s.wav" % p["wem"])))
        if rt != rate:  # a few vanilla files are 48 kHz: band-limited resampling of the whole file
            y, rt = resample(y, rt, rate), rate
        dur = p["end_s"] - p["start_s"]
        inset = min(max(0, -pad) / 1000.0, 0.25 * dur)  # never more than a quarter of the timed word from each side
        a = p["start_s"] + (0.0 if p["edge"] in ("start", "both") else inset)
        end = None if p["edge"] in ("end", "both") else p["end_s"] - inset
        search = min(s["edge_search_ms"] if not inset else 15, 500.0 * dur)  # the quiet-frame search stays inside the word
        seg = trim(dsp.cut(y, rt, a, end, search, max(0, pad), p["edge"])[0], rt)
        if len(seg) < 0.6 * dur * rt:  # the cut lost the word: this piece and pad do not go together
            return None
        parts.append(seg)
    z, _joins, gains = dsp.build_line(parts, joins, rate, s["fade_ms"])
    return z, rate, gains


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


def cmd_select(a) -> int:
    s, meta = spec(), json.loads((OUT / "classes.json").read_text(encoding="utf-8"))
    vs, out = {}, []
    tries = WORK / "delivery-cache" / "tries"
    tries.mkdir(parents=True, exist_ok=True)
    for f in tries.glob("*.wav"):
        f.unlink()
    plan = {}
    for ln in spliced(s):
        voice = vs.setdefault(ln["voice_type"], None) or Voice(ln["voice_type"], meta)
        vs[ln["voice_type"]] = voice
        sets, have = choose(voice, ln["text"], INTENT[ln["line_key"]])
        plan[ln["line_key"]] = (sets, have)
        for k, (_c, _cl, path) in enumerate(sets):
            joins = [{"gap_ms": GAP[p["stop"]], "xfade_ms": 8} for p in path[:-1]]
            for pad in PADS:
                b = build(ln["voice_type"], path, joins, pad, s)
                if b is None:
                    continue
                z, rate, _g = b
                dsp.write_wav(tries / ("%s.%03d.%d.wav" % (ln["line_key"], k, pad)), z, rate)
    heard = listen(tries)
    for ln in spliced(s):
        vt = ln["voice_type"]
        voice = vs[vt]
        old = old_pieces(voice, ln)
        sets, have = plan[ln["line_key"]]
        ranked = []
        for k, (c, cl, path) in enumerate(sets):
            for pad in PADS:
                h = heard.get("%s.%03d.%d.wav" % (ln["line_key"], k, pad))
                if h is None:
                    continue
                ranked.append((-match(h["text"], ln["text"]), c - 6.0 * h["prob"], c, cl, path, pad, h))
        ranked.sort(key=lambda q: q[:2])
        best = ranked[0][2:5] if ranked else None
        rec = {"n": ln["n"], "line_key": ln["line_key"], "speaker": ln["speaker"], "voice_type": vt, "text": ln["text"], "wanted": list(INTENT[ln["line_key"]]),
               "pitch_readable": vt not in RADIO, "old": [slim(voice, p) for p in old],
               "old_spread": {k: spread(old, k) for k in ("score", "f0_st", "tilt_db")}, "available": have}
        if best:
            c, cl, path = best
            pad, h = ranked[0][5:7]
            good = -ranked[0][0]
            assert all(p["cls"] == cl for p in path), (ln["line_key"], [p["cls"] for p in path])
            rec.update(result="consistent" if good == 1.0 else "one tone, but the words are not heard cleanly", pad_ms=pad, heard=h["text"],
                       heard_match=round(good, 2), heard_prob=round(h["prob"], 2), sets_built=len(sets), wavs_heard=len(ranked),
                       sets_heard_right=len({id(q[4]) for q in ranked if q[0] == -1.0}), delivery=cl, cost=round(c, 2), new=[slim(voice, p) for p in path],
                       new_spread={k: spread(path, k) for k in ("score", "f0_st", "tilt_db")},
                       joins=[{"gap_ms": GAP[p["stop"]], "xfade_ms": 8} for p in path[:-1]])
        else:
            rec.update(result="no consistent set: rewrite or re-voice", delivery=None, new=[])
        out.append(rec)
        print("\n%d %s  %s\n  OLD %s  spread %s" % (ln["n"], ln["line_key"], ln["text"], " + ".join("[%s] %s" % (p["text"], p["cls"]) for p in old), rec["old_spread"]))
        print("  NEW %s" % rec["result"], rec["delivery"], rec.get("cost"), " + ".join("[%s] %s@%.2f %s" % (p["text"], p["wem"], p["start_s"], p["context"]) for p in rec["new"]), rec.get("new_spread"),
              "\n      heard=%r match=%s sets right=%s/%s" % (rec.get("heard"), rec.get("heard_match"), rec.get("sets_heard_right"), rec.get("sets_built")))
        if not best:
            print("  AVAILABLE " + "; ".join("%s: %s" % (k, {c: n for c, n in v.items() if n}) for k, v in have.items()))
    (OUT / "proposal.json").write_text(json.dumps({"format": "sktr-wp023-delivery-proposal/1", "status": "proposal: not in cutspec.json until Stephen has heard the pairs",
                                                  "gaps_ms": GAP, "lines": out}, indent=1, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    print("\nSELECT OK lines=%d consistent=%d" % (len(out), sum(r["result"] == "consistent" for r in out)))
    return 0


def cmd_ab(a) -> int:
    s = spec()
    prop = json.loads((OUT / "proposal.json").read_text(encoding="utf-8"))
    by = {ln["line_key"]: ln for ln in s["lines"]}
    d = WORK / "delivery-ab"
    d.mkdir(parents=True, exist_ok=True)
    for f in list(d.glob("*_OLD.wav")) + list(d.glob("*_NEW.wav")):
        f.unlink()
    lines, sums = ["Old and new cuts of the spliced test lines (Skip Tracer voice test, batch b20).",
             "Double-click a file to play it. OLD = the cut you heard in the game, NEW = pieces picked to share one tone of voice.",
             "No radio or PA effect is added here, so the tone is easier to judge (Harrow's voice is recorded through a helmet radio).",
             "Every piece is an original Starfield recording.", ""], {}
    for r in prop["lines"]:
        ln, stem = by[r["line_key"]], "%02d_%s" % (r["n"], r["line_key"])
        x, rate = dsp.read_wav(WORK / "masters" / (r["line_key"] + ".wav"))
        dsp.write_wav(d / (stem + "_OLD.wav"), x, rate)
        lines += ["%s  %s: \"%s\"" % (stem, r["speaker"], r["text"]), "    OLD: " + ", ".join("\"%s\" %s" % (p["text"], p["cls"]) for p in r["old"])]
        if r["new"]:
            z, rate, gains = build(r["voice_type"], r["new"], r["joins"], r["pad_ms"], s)
            dsp.write_wav(d / (stem + "_NEW.wav"), z, rate)
            sums[r["line_key"]] = {"seconds_old": round(len(x) / rate, 2), "seconds_new": round(len(z) / rate, 2), "gains_db": gains}
            lines.append("    NEW: all %s: %s" % (r["delivery"], ", ".join("\"%s\"" % p["text"] for p in r["new"])))
            lines.append("    The speech recognizer hears NEW as: \"%s\"%s" % (r["heard"], "" if r["heard_match"] == 1.0 else "  (not exactly the words; listen for a stray syllable at a cut)"))
        else:
            lines.append("    NEW: none. No set of pieces with one tone exists; this line needs other words.")
        lines.append("")
    (d / "README.txt").write_bytes("\r\n".join(lines).encode("utf-8"))
    print(json.dumps(sums, indent=1))
    print("AB OK %s pairs=%d" % (d, len(sums)))
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="wp023_delivery.py")
    sub = ap.add_subparsers(dest="cmd", required=True)
    f = sub.add_parser("features")
    f.add_argument("--jobs", type=int, default=8)
    c = sub.add_parser("classify")
    c.add_argument("--verbose", action="store_true")
    sub.add_parser("select")
    sub.add_parser("ab")
    a = ap.parse_args(argv)
    return {"features": cmd_features, "classify": cmd_classify, "select": cmd_select, "ab": cmd_ab}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
