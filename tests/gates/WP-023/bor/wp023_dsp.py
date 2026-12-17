"""wp023_dsp.py: plain signal processing for the WP-023 splice test (numpy only; no machine learning anywhere, D25).

Cut, join, trim and filter vanilla voice audio that vgmstream decoded to WAV. Every step is deterministic arithmetic
on samples: windowed energy, linear gain, raised-cosine fades, silence, and RBJ biquad filters. Nothing here
generates speech or uses a trained model; word times come from the cut spec (Whisper timing is measurement only).

  read_wav / write_wav     RIFF PCM 16/24/32-bit or float32, mono or stereo in; mono 16-bit PCM out (WwiseConsole input)
  refine_edge              moves a cut edge to the quietest 5 ms frame within +-search of the given time
  build_line               cuts fragments, matches their loudness, joins them with a gap or a crossfade; returns the
                           samples and the join times (for tools/pc/sktr_audio.py joins)
  apply_chain              a named filter chain from filters.json (comms, PA, helmet)
  levels                   peak and RMS in dBFS
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path

import numpy as np

EPS = 1e-12


def read_wav(path):
    b = Path(path).read_bytes()
    if b[:4] != b"RIFF" or b[8:12] != b"WAVE":
        raise ValueError("%s: not a RIFF WAVE file" % path)
    o, fmt, data = 12, None, None
    while o + 8 <= len(b):
        cid, ln = b[o:o + 4], struct.unpack_from("<I", b, o + 4)[0]
        if cid == b"fmt ":
            fmt = struct.unpack_from("<HHIIHH", b, o + 8)
            if fmt[0] == 0xFFFE and ln >= 40:  # WAVE_FORMAT_EXTENSIBLE: the sub-format GUID starts with the real tag
                fmt = (struct.unpack_from("<H", b, o + 8 + 24)[0],) + fmt[1:]
        elif cid == b"data":
            data = b[o + 8:o + 8 + ln]
        o += 8 + ln + (ln % 2)
    if fmt is None or data is None:
        raise ValueError("%s: no fmt or data chunk" % path)
    tag, ch, rate, _avg, _align, bits = fmt
    if tag == 1 and bits == 16:
        x = np.frombuffer(data[:len(data) // 2 * 2], dtype="<i2").astype(np.float64) / 32768.0
    elif tag == 1 and bits == 24:
        a = np.frombuffer(data[:len(data) // 3 * 3], dtype=np.uint8).reshape(-1, 3).astype(np.int32)
        v = a[:, 0] | (a[:, 1] << 8) | (a[:, 2] << 16)
        v = np.where(v >= 1 << 23, v - (1 << 24), v)
        x = v.astype(np.float64) / float(1 << 23)
    elif tag == 1 and bits == 32:
        x = np.frombuffer(data[:len(data) // 4 * 4], dtype="<i4").astype(np.float64) / float(1 << 31)
    elif tag == 3 and bits == 32:
        x = np.frombuffer(data[:len(data) // 4 * 4], dtype="<f4").astype(np.float64)
    else:
        raise ValueError("%s: unsupported WAV format tag=%d bits=%d" % (path, tag, bits))
    if ch > 1:
        x = x[:len(x) // ch * ch].reshape(-1, ch).mean(axis=1)
    return x, rate


def write_wav(path, x, rate: int) -> None:
    x = np.clip(np.asarray(x, dtype=np.float64), -1.0, 1.0)
    pcm = np.round(x * 32767.0).astype("<i2").tobytes()
    fmt = struct.pack("<HHIIHH", 1, 1, rate, rate * 2, 2, 16)
    body = b"WAVE" + b"fmt " + struct.pack("<I", 16) + fmt + b"data" + struct.pack("<I", len(pcm)) + pcm
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_bytes(b"RIFF" + struct.pack("<I", len(body)) + body)


def db(v: float) -> float:
    return 20.0 * math.log10(max(v, EPS))


def levels(x) -> dict:
    x = np.asarray(x, dtype=np.float64)
    if not len(x):
        return {"peak_db": -240.0, "rms_db": -240.0, "seconds": 0.0}
    return {"peak_db": round(db(float(np.max(np.abs(x)))), 2), "rms_db": round(db(float(np.sqrt(np.mean(x * x)))), 2)}


def frame_energy(x, rate: int, frame_ms: float = 5.0):
    n = max(1, int(rate * frame_ms / 1000.0))
    m = len(x) // n
    if m == 0:
        return np.array([float(np.mean(x * x)) if len(x) else 0.0]), n
    e = (x[:m * n].reshape(m, n) ** 2).mean(axis=1)
    return e, n


def refine_edge(x, rate: int, t: float, search_ms: float, side: str) -> float:
    """Quietest 5 ms frame within [t - search, t + search]; side 'start' keeps the frame's start, 'end' its end.
    The window never crosses the file's ends. Returns seconds."""
    e, n = frame_energy(x, rate)
    lo = max(0, int((t - search_ms / 1000.0) * rate) // n)
    hi = min(len(e) - 1, int((t + search_ms / 1000.0) * rate) // n)
    if hi < lo:
        return min(max(t, 0.0), len(x) / rate)
    k = lo + int(np.argmin(e[lo:hi + 1]))
    return (k * n if side == "start" else min(len(x), (k + 1) * n)) / rate


def fade(seg, rate: int, fade_ms: float):
    seg = np.array(seg, dtype=np.float64)
    n = min(len(seg) // 2, int(rate * fade_ms / 1000.0))
    if n > 1:
        w = 0.5 - 0.5 * np.cos(np.linspace(0.0, math.pi, n))
        seg[:n] *= w
        seg[-n:] *= w[::-1]
    return seg


def active_rms(seg) -> float:
    """RMS of the frames within 30 dB of the segment's loudest frame (ignores the silence around a word)."""
    if not len(seg):
        return 0.0
    e, _n = frame_energy(seg, 44100)
    if not len(e) or float(e.max()) <= 0.0:
        return 0.0
    keep = e[e >= e.max() * 1e-3]
    return float(math.sqrt(float(keep.mean())))


def cut(x, rate: int, start: float, end, search_ms: float, pad_ms: float, edge: str):
    """One fragment: the given span, edges refined to quiet frames (a file edge is kept as is), padded, faded later.
    end None = to the end of the file. Returns (segment, refined start, refined end)."""
    dur = len(x) / rate
    s = 0.0 if start <= 0.0005 else refine_edge(x, rate, start, search_ms, "start")
    e_ = dur if end is None else refine_edge(x, rate, end, search_ms, "end")
    if e_ <= s:
        e_ = dur if end is None else min(dur, max(end, s + 0.01))
    a = max(0.0, s - (pad_ms / 1000.0 if s > 0.0005 else 0.0))
    b = min(dur, e_ + (pad_ms / 1000.0 if end is not None else 0.0))
    return x[int(round(a * rate)):int(round(b * rate))], s, e_


def build_line(parts, joins, rate: int, fade_ms: float, max_gain_db: float = 6.0):
    """parts: list of (segment). joins: list of {gap_ms, xfade_ms} between parts. Loudness: every part scaled to the
    median active RMS of the parts, within +-max_gain_db. Returns (samples, join_times_s, gains_db)."""
    rms = [active_rms(p) for p in parts]
    target = float(np.median([r for r in rms if r > 0])) if any(r > 0 for r in rms) else 0.0
    gains = []
    out = np.zeros(0)
    times = []
    for k, p in enumerate(parts):
        g = 0.0 if rms[k] <= 0 or target <= 0 else max(-max_gain_db, min(max_gain_db, db(target) - db(rms[k])))
        gains.append(round(g, 2))
        seg = fade(p * (10 ** (g / 20.0)), rate, fade_ms)
        if k == 0:
            out = seg
            continue
        j = joins[k - 1] if k - 1 < len(joins) else {}
        gap = int(rate * float(j.get("gap_ms", 40)) / 1000.0)
        xf = int(rate * float(j.get("xfade_ms", 0)) / 1000.0)
        if gap > 0:
            times.append(round(len(out) / rate + gap / 2.0 / rate, 4))
            out = np.concatenate([out, np.zeros(gap), seg])
        else:
            xf = min(xf, len(out), len(seg))
            times.append(round((len(out) - xf / 2.0) / rate, 4))
            if xf > 0:
                head = out[:-xf]
                mix = out[-xf:] + seg[:xf]
                out = np.concatenate([head, mix, seg[xf:]])
            else:
                out = np.concatenate([out, seg])
    peak = float(np.max(np.abs(out))) if len(out) else 0.0
    if peak > 0.891:  # keep 1 dB of headroom
        out = out * (0.891 / peak)
    return out, times, gains


# ---------------------------------------------------------------- filters (RBJ cookbook biquads)

def biquad(kind: str, f0: float, rate: int, q: float = 0.7071, gain_db: float = 0.0):
    a = 10 ** (gain_db / 40.0)
    w = 2 * math.pi * f0 / rate
    cw, sw = math.cos(w), math.sin(w)
    al = sw / (2 * q)
    if kind == "lowpass":
        b = [(1 - cw) / 2, 1 - cw, (1 - cw) / 2]
        aa = [1 + al, -2 * cw, 1 - al]
    elif kind == "highpass":
        b = [(1 + cw) / 2, -(1 + cw), (1 + cw) / 2]
        aa = [1 + al, -2 * cw, 1 - al]
    elif kind == "peak":
        b = [1 + al * a, -2 * cw, 1 - al * a]
        aa = [1 + al / a, -2 * cw, 1 - al / a]
    else:
        raise ValueError("unknown biquad %s" % kind)
    return [v / aa[0] for v in b], [1.0, aa[1] / aa[0], aa[2] / aa[0]]


def lfilter(b, a, x):
    try:  # scipy when present (faster); the plain loop gives the same result
        from scipy.signal import lfilter as _lf  # type: ignore
        return _lf(b, a, x)
    except Exception:
        y = np.zeros(len(x))
        x1 = x2 = y1 = y2 = 0.0
        b0, b1, b2 = b
        _a0, a1, a2 = a
        for i, xi in enumerate(np.asarray(x, dtype=np.float64).tolist()):
            yi = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
            x2, x1, y2, y1 = x1, xi, y1, yi
            y[i] = yi
        return y


def noise(n: int, seed: int):
    """White noise from a fixed seed (deterministic: the same master every run)."""
    return np.random.default_rng(seed).standard_normal(n)


def apply_chain(x, rate: int, chain: dict):
    """Steps (filters.json): highpass/lowpass/peak {f, q, gain_db}, drive {amount} (tanh), echo {taps: [[ms, db]]},
    noise {db, highpass, lowpass, seed}, tail_ms (silence added first so echoes ring out), out_peak_db."""
    y = np.concatenate([np.asarray(x, dtype=np.float64), np.zeros(int(rate * chain.get("tail_ms", 0) / 1000.0))])
    for st in chain["steps"]:
        k = st["type"]
        if k in ("highpass", "lowpass", "peak"):
            b, a = biquad(k, st["f"], rate, st.get("q", 0.7071), st.get("gain_db", 0.0))
            for _ in range(int(st.get("order", 1))):
                y = lfilter(b, a, y)
        elif k == "drive":
            amt = float(st["amount"])
            y = np.tanh(y * amt) / math.tanh(amt)
        elif k == "echo":
            dry = y.copy()
            for ms, gdb in st["taps"]:
                d = int(rate * ms / 1000.0)
                if 0 < d < len(y):
                    y[d:] += dry[:-d] * (10 ** (gdb / 20.0))
        elif k == "noise":
            nz = noise(len(y), int(st.get("seed", 23)))
            if st.get("highpass"):
                nz = lfilter(*biquad("highpass", st["highpass"], rate), nz)
            if st.get("lowpass"):
                nz = lfilter(*biquad("lowpass", st["lowpass"], rate), nz)
            r = float(np.sqrt(np.mean(nz * nz))) or 1.0
            y = y + nz / r * (10 ** (st["db"] / 20.0))
        else:
            raise ValueError("unknown filter step %s" % k)
    peak = float(np.max(np.abs(y))) if len(y) else 0.0
    want = 10 ** (chain.get("out_peak_db", -1.0) / 20.0)
    if peak > 0:
        y = y * (want / peak)
    return y


def load_chains(path) -> dict:
    return json.loads(Path(path).read_text(encoding="utf-8"))["chains"]


def band_share(x, rate: int, lo: float, hi: float) -> float:
    """Share of energy outside [lo, hi] Hz (a filtered comms line should be mostly inside its band)."""
    if not len(x):
        return 0.0
    spec = np.abs(np.fft.rfft(x)) ** 2
    f = np.fft.rfftfreq(len(x), 1.0 / rate)
    tot = float(spec.sum()) or 1.0
    return float(spec[(f < lo) | (f > hi)].sum()) / tot
