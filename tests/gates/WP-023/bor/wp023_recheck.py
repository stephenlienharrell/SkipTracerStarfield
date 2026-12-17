"""wp023_recheck.py: master-free checks of WP-023 session recordings (numpy only; written for the bor b17 analysis,
docs/parts/WP-023/b17-analysis.md). Reads a session's loopback WAV and its harness log; never writes audio.

    python tests/gates/WP-023/bor/wp023_recheck.py --session <tag>=<recording.wav> [--session ...] [--json out.json]

The evidence folder gives each session's harness log and recording start (session-<tag>/meta.json). Per session:
  align     the log clock against the recording: START and ready offsets (the log stamps are whole seconds)
  timing    'said' talk time against the line's text length and its audio length (a line the engine cannot find audio
            for is still 'talked' for a time that follows the text: b17)
  energy    speech-band (300-3400 Hz) energy per line window: p90 of 25 ms frames over the median of the ambience
            window, against 2.5 s slices of the ambience window itself (the null)
  pairs     the same audio said twice in one session (a vanilla file referenced and byte-copied, a line repeated by the
            speaker model): the best normalised cross-correlation of any 0.5 s loud chunk of one window against the
            other, against the same score for unrelated line pairs. A line that sounded repeats its own waveform.
With two sessions: 'timeline', the lag at which 1 s chunks of the first recording best match the second (a game whose
ambience is the same from load on matches at one constant lag).
"""

from __future__ import annotations

import argparse
import datetime as _dt
import itertools
import json
import re
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import wp023_dsp as dsp  # noqa: E402

EVIDENCE = HERE.parent / "evidence"
CUTSPEC = HERE.parent / "testset" / "cutspec.json"
R = dsp.DET_RATE
CHUNK_S = 0.5
FLOOR_DB = -58.0  # 8 kHz speech-band chunk RMS floor for a chunk to be scored (well under the ~-40 dB ambience)


def events(log: Path, started_local: str):
    t0 = _dt.datetime.strptime(started_local, "%Y-%m-%d %H:%M:%S.%f")
    ev = []
    for line in log.read_text(encoding="utf-8", errors="replace").splitlines():
        m = re.match(r"\[(\d{1,2}):(\d{2}):(\d{2})\]\s*(.*)$", line.strip())
        if m:
            t = t0.replace(hour=int(m.group(1)), minute=int(m.group(2)), second=int(m.group(3)), microsecond=0)
            ev.append(((t - t0).total_seconds(), m.group(4)))
    lines, marks = [], {}
    for k, (s, msg) in enumerate(ev):
        for name in ("START", "ready", "ambience"):
            if ("|%s" % name) in msg and name not in marks:
                marks[name] = s
        if "|line|" in msg:
            end, said = next(((t, m) for t, m in ev[k + 1:] if "|said|" in m), (s + 10, ""))
            mm = re.search(r"sec=(\w) key=(\S+) v=(\S+)", msg)
            how = re.search(r"how=(\S+)", msg)
            secs = re.search(r"secs=([\d.]+)", said)
            lines.append({"sec": mm.group(1), "key": mm.group(2), "v": mm.group(3).lower(), "how": how.group(1) if how else "",
                          "t": s, "end": end, "talked": "talked=true" in said.lower(), "secs": float(secs.group(1)) if secs else None})
    return lines, marks


def env_db(y, frame=0.025, hop=0.01):
    n, h = int(frame * R), int(hop * R)
    m = 1 + max(0, len(y) - n) // h
    idx = np.arange(m)[:, None] * h + np.arange(n)[None, :]
    return 10 * np.log10((y[np.minimum(idx, len(y) - 1)] ** 2).mean(1) + 1e-12)


def best_chunk(a, b, chunk=CHUNK_S, hop=0.1):
    """Best NCC of any loud chunk of a against any lag in b: (score, chunk start in a s, lag in b s)."""
    n = int(chunk * R)
    fl = 10 ** (FLOOR_DB / 20) * np.sqrt(n)
    if len(a) < n or len(b) < n:
        return (0.0, None, None)
    cs = np.concatenate([[0.0], np.cumsum(b * b)])
    en = np.sqrt(np.maximum(cs[n:] - cs[:-n], 0.0))
    size = 1 << int(np.ceil(np.log2(len(b) + n)))
    B = np.fft.rfft(b, size)
    best = (0.0, None, None)
    for i in range(0, len(a) - n + 1, int(hop * R)):
        r = a[i:i + n] - a[i:i + n].mean()
        rn = float(np.sqrt((r * r).sum()))
        if rn < fl * 3:
            continue
        c = np.fft.irfft(B * np.conj(np.fft.rfft(r, size)), size)[:len(b) - n + 1]
        s = np.where(en > fl, c / np.maximum(en * rn, 1e-12), 0.0)
        k = int(np.argmax(s))
        if s[k] > best[0]:
            best = (round(float(s[k]), 3), round(i / R, 2), round(k / R, 2))
    return best


def session(tag: str, wav: Path, texts: dict, durs: dict) -> dict:
    meta = json.loads((EVIDENCE / ("session-" + tag) / "meta.json").read_text(encoding="utf-8"))
    log = EVIDENCE / ("session-" + tag) / "SkTr_Harness023.user.log"
    lines, marks = events(log, meta["recording"]["started_local"])
    x, sr = dsp.read_wav(wav)
    y = dsp.band8k(x, sr)
    win = lambda a, b: y[int(max(0.0, a) * R):int(max(0.0, b) * R)]
    amb = (marks["ready"] + 1, marks["ambience"] - 0.5)
    ae = env_db(win(*amb))
    med = float(np.median(ae))
    nulls = []
    for s in np.arange(amb[0], amb[1] - 2.5 + 1e-9, 0.5):
        e = env_db(win(s, s + 2.5))
        nulls.append(round(float(np.percentile(e, 90) - med), 1))
    out_lines = []
    for ln in lines:
        e = env_db(win(ln["t"] + 0.3, ln["end"] + 1.0))
        out_lines.append({**{k: ln[k] for k in ("sec", "key", "v", "how", "t", "talked", "secs")},
                          "chars": len(texts.get(ln["key"], "")), "audio_s": durs.get(ln["key"]),
                          "rise_p90_db": round(float(np.percentile(e, 90) - med), 1)})
    # talk time against text length (NPC lines that talked)
    tl = [(l["chars"], l["secs"]) for l in out_lines if l["talked"] and l["secs"] and l["chars"] and not l["key"].startswith("PLAYER")]
    fit = None
    if len(tl) >= 3:
        X = np.array(tl, dtype=float)
        b, a = np.polyfit(X[:, 0], X[:, 1], 1)
        fit = {"n": len(tl), "intercept_s": round(float(a), 3), "s_per_char": round(float(b), 4),
               "r": round(float(np.corrcoef(X[:, 0], X[:, 1])[0, 1]), 3)}
    ad = [(l["audio_s"], l["secs"]) for l in out_lines if l["talked"] and l["secs"] and l["audio_s"] and not l["key"].startswith("PLAYER")]
    r_audio = round(float(np.corrcoef(np.array(ad)[:, 0], np.array(ad)[:, 1])[0, 1]), 3) if len(ad) >= 3 else None
    # pairs: the same audio twice in this session
    W = lambda l: win(l["t"] - 1, l["end"] + 2)
    find = lambda sec, key, v, how=None: next((l for l in lines if l["sec"] == sec and l["key"] == key and l["v"] == v and (how is None or l["how"].lower() == how.lower())), None)
    want = [(("R", "Inevitable_i1", "ref-troi"), ("R", "Inevitable_i1", "bytecopy")),
            (("R", "Harrow_p2", "ref-troi"), ("R", "Harrow_p2", "bytecopy")),
            (("R", "Delgado_d10", "ref-troi"), ("L", "Delgado_d10", "bytecopy")),
            (("L", "Mags_h1", "splice"), ("S", "Mags_h1", "splice", "near")),
            (("R", "Inevitable_i1", "bytecopy"), ("S", "Inevitable_i1", "bytecopy", "near")),
            (("S", "Inevitable_i1", "bytecopy", "near"), ("S", "Inevitable_i1", "bytecopy", "inhead")),
            (("S", "Mags_h1", "splice", "near"), ("S", "Mags_h1", "splice", "inhead"))]
    same = []
    for a_, b_ in want:
        la, lb = find(*a_), find(*b_)
        if la and lb:
            s, at, lag = best_chunk(W(la), W(lb))
            same.append({"a": " ".join(a_[:3] + a_[3:]), "b": " ".join(b_[:3] + b_[3:]), "score": s,
                         "a_offset_s": None if at is None else round(at - 1, 2), "b_offset_s": None if lag is None else round(lag - 1, 2)})
    ls = [l for l in lines if l["sec"] == "L"]
    unrel = [best_chunk(W(p), W(q))[0] for p, q in itertools.combinations(ls, 2) if p["key"] != q["key"] and q["t"] - p["end"] > 3]
    return {"tag": tag, "mode": meta.get("mode"), "recording_s": round(len(x) / sr, 1),
            "align": {"start_s": marks.get("START"), "ready_s": marks.get("ready"), "ambience_s": marks.get("ambience")},
            "ambience_median_db": round(med, 1), "null_rise_p90_db": nulls, "lines": out_lines,
            "talk_vs_text": fit, "talk_vs_audio_r": r_audio,
            "same_audio_pairs": same,
            "unrelated_pairs": {"n": len(unrel), "median": round(float(np.median(unrel)), 3) if unrel else None,
                                "p90": round(float(np.percentile(unrel, 90)), 3) if unrel else None}}


def timeline(wa: Path, wb: Path, until: float) -> dict:
    xa, ra = dsp.read_wav(wa)
    xb, rb = dsp.read_wav(wb)
    a, b = dsp.band8k(xa, ra), dsp.band8k(xb, rb)
    n, lags = R, []
    for s in np.arange(5.0, until, 5.0):
        r = a[int(s * R):int(s * R) + n]
        if len(r) < n or float(np.sqrt((r * r).mean())) < 10 ** (-55 / 20):
            continue
        lo = max(0, int((s - 10) * R))
        seg = b[lo:int((s + 15) * R)]
        sc, _at, lag = best_chunk(r, seg, chunk=1.0, hop=1.0)
        if lag is not None:
            lags.append((round(float(s), 1), round(lo / R + lag - s, 2), sc))
    good = [l for _s, l, sc in lags if sc >= 0.5]
    vals, counts = np.unique(np.round(good, 1), return_counts=True) if good else (np.array([]), np.array([]))
    return {"chunks": len(lags), "matched_0_5": len(good), "mode_lag_s": float(vals[np.argmax(counts)]) if len(vals) else None,
            "at_mode_lag": int(counts.max()) if len(counts) else 0, "samples": lags}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--session", action="append", required=True, help="<tag>=<recording.wav>")
    ap.add_argument("--json")
    a = ap.parse_args(argv)
    cs = json.loads(CUTSPEC.read_text(encoding="utf-8"))
    texts = {l["line_key"]: l["text"] for l in cs["lines"]}
    durs = {}
    for l in cs["lines"]:
        fr = l["fragments"]
        if all(f.get("end_s") is not None for f in fr) and l["kind"] in ("SPLICE", "TRIM"):
            durs[l["line_key"]] = round(sum(f["end_s"] - f["start_s"] for f in fr) + sum((j.get("gap_ms") or 0) / 1000 for j in (l.get("joins") or [])), 2)
        elif l["kind"] == "WHOLE" and fr[0].get("duration_s"):
            durs[l["line_key"]] = fr[0]["duration_s"]
    sessions = [s.split("=", 1) for s in a.session]
    out = {"format": "sktr-wp023-recheck/1", "sessions": [session(t, Path(w), texts, durs) for t, w in sessions]}
    if len(sessions) >= 2:
        until = min(s["recording_s"] for s in out["sessions"]) - 20
        out["timeline"] = timeline(Path(sessions[0][1]), Path(sessions[1][1]), until)
    for s in out["sessions"]:
        print("RECHECK %s mode=%s talk_vs_text=%s talk_vs_audio_r=%s same_audio=%s unrelated=%s" % (
            s["tag"], s["mode"], s["talk_vs_text"], s["talk_vs_audio_r"], [p["score"] for p in s["same_audio_pairs"]], s["unrelated_pairs"]))
    if "timeline" in out:
        t = out["timeline"]
        print("TIMELINE chunks=%d matched=%d mode_lag_s=%s at_mode_lag=%d" % (t["chunks"], t["matched_0_5"], t["mode_lag_s"], t["at_mode_lag"]))
    if a.json:
        Path(a.json).write_text(json.dumps(out, indent=1) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
