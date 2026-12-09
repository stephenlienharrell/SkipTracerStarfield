"""sktr_audio.py: measure that a sound played, and screen splice joins and filters (plan/03 §4.1, §4.4; WP-037).

Claude cannot hear. These checks show that audio is present and flag obvious defects; they never judge
voice, splice or filter quality (that is Stephen's listening pass, D139).

Run through the venv path (never bare python3):
    ...\\.venv\\Scripts\\python.exe tools\\pc\\sktr_audio.py level --seconds 8 [--pre 2] [--save F.wav]
    ...\\.venv\\Scripts\\python.exe tools\\pc\\sktr_audio.py level --wav F.wav [--pre 2]
    ...\\.venv\\Scripts\\python.exe tools\\pc\\sktr_audio.py selftest
    ...\\.venv\\Scripts\\python.exe tools\\pc\\sktr_audio.py joins F.wav --at 1.20,2.85 [--wem F.wem]
    ...\\.venv\\Scripts\\python.exe tools\\pc\\sktr_audio.py spectrum F.wav --band 300-3400

level     records the default output's loopback (soundcard) for --seconds; the first --pre seconds (2 s) are
          the silence baseline taken just before the line (trigger the line when GO is printed). Reports peak
          and RMS of the baseline and of the rest; PLAYED when the line is at least --min-rise dB (10) above
          the baseline and its peak is above --floor dBFS (-50). Music and effects at 0, voice 100 (§3.3).
selftest  plays a 1 kHz tone and records it; if the tool cannot read it (a powered-down default device),
          voice lines this session are "not run", never "fail" (audit TP-12). Exit 0 ok, 10 not readable.
joins     at each splice point (seconds; --at or a sidecar <wav>.joins.txt, one time per line): the gap
          (silence run across the join), a click (a sample jump far above the local slope) and the level step
          (RMS 50 ms before and after). Runs on the WAV masters in E:\\SFVoiceWork, each linked by hash to its
          .wem (--wem prints both hashes), because soundfile cannot open .wem (audit TP-10).
spectrum  share of energy outside --band (Hz); BAND-LIMITED when it is under --max-outside (5 %).
Exit codes: 0 pass, 1 a check failed, 2 usage, 10 audio device not readable.
"""

from __future__ import annotations

import argparse
import sys
import wave
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sktr_common import SafetyError, die, guard_write, read_lines, sha256_file  # noqa: E402

EPS = 1e-12


def db(x: float) -> float:
    return 20.0 * np.log10(max(float(x), EPS))


def read_wav(path) -> tuple[np.ndarray, int]:
    """Mono float32 in [-1, 1]. soundfile if present, else the standard wave module (PCM 16/24/32)."""
    try:
        import soundfile as sf
        data, sr = sf.read(str(path), dtype="float32", always_2d=True)
        return data.mean(axis=1), int(sr)
    except ImportError:
        pass
    with wave.open(str(path), "rb") as w:
        sr, ch, width, n = w.getframerate(), w.getnchannels(), w.getsampwidth(), w.getnframes()
        raw = w.readframes(n)
    if width == 2:
        a = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768.0
    elif width == 4:
        a = np.frombuffer(raw, dtype="<i4").astype(np.float32) / 2147483648.0
    elif width == 3:
        b = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 3)
        v = (b[:, 0].astype(np.int32) | (b[:, 1].astype(np.int32) << 8) | (b[:, 2].astype(np.int32) << 16))
        v = np.where(v >= 1 << 23, v - (1 << 24), v)
        a = v.astype(np.float32) / float(1 << 23)
    else:
        die("unsupported WAV sample width %d" % width)
    return a.reshape(-1, ch).mean(axis=1), sr


def write_wav(path, samples: np.ndarray, sr: int) -> None:
    guard_write(path)
    pcm = np.clip(samples, -1.0, 1.0)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((pcm * 32767.0).astype("<i2").tobytes())


def rms(x: np.ndarray) -> float:
    return float(np.sqrt(np.mean(np.square(x, dtype=np.float64)))) if len(x) else 0.0


def analyze_level(x: np.ndarray, sr: int, pre: float, min_rise: float = 10.0, floor: float = -50.0) -> dict:
    k = int(pre * sr)
    if k <= 0 or k >= len(x):
        die("recording shorter than the %.1f s baseline" % pre)
    base, line = x[:k], x[k:]
    r = {
        "base_peak_db": db(np.max(np.abs(base))), "base_rms_db": db(rms(base)),
        "peak_db": db(np.max(np.abs(line))), "rms_db": db(rms(line)),
    }
    r["rise_db"] = r["rms_db"] - r["base_rms_db"]
    r["played"] = r["rise_db"] >= min_rise and r["peak_db"] > floor
    return r


def analyze_join(x: np.ndarray, sr: int, t: float, silence_db: float = -60.0, max_gap_ms: float = 250.0,
                 click_factor: float = 8.0, max_step_db: float = 6.0) -> dict:
    i = int(round(t * sr))
    if i <= 0 or i >= len(x):
        return {"t": t, "ok": False, "problem": "outside the file"}
    thr = 10 ** (silence_db / 20.0)
    # gap: the silent run that contains or touches the join
    lo = i
    while lo > 0 and abs(x[lo - 1]) < thr:
        lo -= 1
    hi = i
    while hi < len(x) and abs(x[hi]) < thr:
        hi += 1
    gap_ms = (hi - lo) * 1000.0 / sr
    # click: largest sample-to-sample jump within 2 ms of the join vs the median jump of the 50 ms around it
    w2, w50 = max(1, int(0.002 * sr)), max(4, int(0.05 * sr))
    d = np.abs(np.diff(x[max(0, i - w50): min(len(x), i + w50)]))
    near = np.abs(np.diff(x[max(0, i - w2): min(len(x), i + w2 + 1)]))
    local = float(np.median(d)) if len(d) else 0.0
    jump = float(np.max(near)) if len(near) else 0.0
    click = jump > click_factor * max(local, 1e-4) and jump > 0.05
    before, after = x[max(0, i - w50): i], x[i: i + w50]
    step = abs(db(rms(after)) - db(rms(before))) if rms(before) > thr and rms(after) > thr else 0.0
    problems = []
    if gap_ms > max_gap_ms:
        problems.append("gap %.0f ms" % gap_ms)
    if click:
        problems.append("click (jump %.3f vs local %.4f)" % (jump, local))
    if step > max_step_db:
        problems.append("level step %.1f dB" % step)
    return {"t": t, "gap_ms": gap_ms, "click": click, "step_db": step, "ok": not problems, "problem": "; ".join(problems)}


def analyze_spectrum(x: np.ndarray, sr: int, lo: float, hi: float) -> float:
    spec = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2
    freqs = np.fft.rfftfreq(len(x), 1.0 / sr)
    total = float(np.sum(spec)) + EPS
    inside = float(np.sum(spec[(freqs >= lo) & (freqs <= hi)]))
    return 1.0 - inside / total


# ---------------------------------------------------------------------------- device I/O (bor only)

def record_loopback(seconds: float, sr: int = 48000) -> np.ndarray:
    import soundcard as sc
    spk = sc.default_speaker()
    mic = sc.get_microphone(id=str(spk.name), include_loopback=True)
    print("GO: recording %.1f s from the loopback of %s" % (seconds, spk.name), flush=True)
    data = mic.record(samplerate=sr, numframes=int(seconds * sr))
    return np.asarray(data, dtype=np.float32).mean(axis=1)


def cmd_level(args) -> int:
    if args.save:
        guard_write(args.save)  # refuse a forbidden target before anything is recorded
    if args.wav:
        x, sr = read_wav(args.wav)
    else:
        sr = 48000
        try:
            x = record_loopback(args.seconds, sr)
        except Exception as exc:  # no device, powered-down output
            print("LEVEL not run: audio device not readable (%s)" % exc)
            return 10
        if args.save:
            write_wav(args.save, x, sr)
    r = analyze_level(x, sr, args.pre, args.min_rise, args.floor)
    print("LEVEL base_rms=%.1f dBFS rms=%.1f dBFS peak=%.1f dBFS rise=%.1f dB %s"
          % (r["base_rms_db"], r["rms_db"], r["peak_db"], r["rise_db"], "PLAYED" if r["played"] else "SILENT"))
    return 0 if r["played"] else 1


def cmd_selftest(args) -> int:
    try:
        import soundcard as sc
        import threading
        sr = 48000
        t = np.arange(int(2.0 * sr)) / sr
        tone = (0.3 * np.sin(2 * np.pi * 1000.0 * t)).astype(np.float32)
        spk = sc.default_speaker()
        th = threading.Thread(target=lambda: spk.play(np.concatenate([np.zeros(int(1.0 * sr), np.float32), tone]), samplerate=sr))
        th.start()
        x = record_loopback(3.0, sr)
        th.join()
    except Exception as exc:
        print("SELFTEST not run: audio device not readable (%s); voice lines this session are not run" % exc)
        return 10
    r = analyze_level(x, sr, 1.0)
    print("SELFTEST rise=%.1f dB %s" % (r["rise_db"], "OK" if r["played"] else "NOT READABLE"))
    return 0 if r["played"] else 10


def join_points(args) -> list[float]:
    if args.at:
        return [float(v) for v in args.at.split(",") if v.strip()]
    side = Path(str(args.wav) + ".joins.txt")
    if side.is_file():
        return [float(l.strip()) for l in read_lines(side) if l.strip() and not l.strip().startswith("#")]
    die("no join points: give --at or %s" % side)


def cmd_joins(args) -> int:
    x, sr = read_wav(args.wav)
    if args.wem:
        print("HASH wav=%s wem=%s" % (sha256_file(args.wav), sha256_file(args.wem)))
    results = [analyze_join(x, sr, t, max_gap_ms=args.max_gap_ms, max_step_db=args.max_step_db) for t in join_points(args)]
    for r in results:
        print("JOIN t=%.3f gap_ms=%.0f click=%s step_db=%.1f %s" % (
            r["t"], r.get("gap_ms", 0), r.get("click", False), r.get("step_db", 0), "OK" if r["ok"] else "CHECK: " + r["problem"]))
    bad = sum(1 for r in results if not r["ok"])
    print("JOINS n=%d flagged=%d" % (len(results), bad))
    return 1 if bad else 0


def cmd_spectrum(args) -> int:
    x, sr = read_wav(args.wav)
    lo, _, hi = args.band.partition("-")
    outside = analyze_spectrum(x, sr, float(lo), float(hi))
    ok = outside <= args.max_outside / 100.0
    print("SPECTRUM band=%s outside=%.2f%% %s" % (args.band, outside * 100, "BAND-LIMITED" if ok else "FULL-BAND"))
    return 0 if ok else 1


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="sktr_audio.py")
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("level"); p.add_argument("--seconds", type=float, default=8.0); p.add_argument("--pre", type=float, default=2.0)
    p.add_argument("--wav"); p.add_argument("--save"); p.add_argument("--min-rise", type=float, default=10.0)
    p.add_argument("--floor", type=float, default=-50.0); p.set_defaults(fn=cmd_level)
    p = sub.add_parser("selftest"); p.set_defaults(fn=cmd_selftest)
    p = sub.add_parser("joins"); p.add_argument("wav"); p.add_argument("--at"); p.add_argument("--wem")
    p.add_argument("--max-gap-ms", type=float, default=250.0); p.add_argument("--max-step-db", type=float, default=6.0)
    p.set_defaults(fn=cmd_joins)
    p = sub.add_parser("spectrum"); p.add_argument("wav"); p.add_argument("--band", default="300-3400")
    p.add_argument("--max-outside", type=float, default=5.0); p.set_defaults(fn=cmd_spectrum)
    args = ap.parse_args(argv)
    return args.fn(args)


def entry(argv=None) -> int:
    try:
        return main(argv)
    except SafetyError as exc:
        print(str(exc), file=sys.stderr)
        return 9


if __name__ == "__main__":
    sys.exit(entry())
