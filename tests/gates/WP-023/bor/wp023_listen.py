"""wp023_listen.py <folder>: what the local speech recognizer hears in every WAV of a folder -> <folder>\heard.json.

Measurement only, offline (the faster-whisper model of the word timings, E:\SFVoiceWork\models). It gets no hint of the
intended words. Runs with the Python that has faster-whisper:  py -I wp023_listen.py <folder>
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, r"E:\SFVoiceWork\scripts")
from word_timing import decode_16k  # noqa: E402  (also adds the CUDA folders)
from faster_whisper import WhisperModel  # noqa: E402

folder = Path(sys.argv[1])
model = WhisperModel("large-v3", device="cuda", compute_type="float16", download_root=r"E:\SFVoiceWork\models", local_files_only=True)
out = {}
for f in sorted(folder.glob("*.wav")):
    segs, _ = model.transcribe(decode_16k(str(f)), language="en", beam_size=5, word_timestamps=True, vad_filter=False, condition_on_previous_text=False)
    segs = list(segs)
    ws = [w for s in segs for w in s.words]
    out[f.name] = {"text": " ".join(s.text.strip() for s in segs), "prob": round(sum(w.probability for w in ws) / max(1, len(ws)), 3)}
(folder / "heard.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
print("LISTEN OK files=%d" % len(out))