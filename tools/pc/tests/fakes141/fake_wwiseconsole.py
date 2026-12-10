"""Fake WwiseConsole.exe for the sktr_wwise.py tests (WP-141 leaf 141.2).

convert-external-source <wproj> --source-file <x.wsources> --output Windows <dir> --platform Windows --no-wwise-dat
writes <dir>/Windows/<stem>.wem for every <Source Path=...> in the list: a RIFF/WAVE file with format tag 0xFFFF,
1 channel, 44100 Hz and a sample count at fmt+0x18, like the P7 output on bor. Test knobs:
SKTR_FAKE_WWISE_RATE (another rate), SKTR_FAKE_WWISE_CHANNELS, SKTR_FAKE_WWISE_DROP=1 (skip the last source),
SKTR_FAKE_WWISE_EXIT (exit code).
"""
import os
import re
import struct
import sys
from pathlib import Path


def wem(rate, ch, seconds):
    fmt = struct.pack("<HHIIHH", 0xFFFF, ch, rate, 6023, 0, 0) + b"\x00" * 8 + struct.pack("<I", int(seconds * rate)) + b"\x00" * 0x26
    data = b"\x5a" * 512
    body = b"WAVE" + b"fmt " + struct.pack("<I", len(fmt)) + fmt + b"data" + struct.pack("<I", len(data)) + data
    return b"RIFF" + struct.pack("<I", len(body)) + body


def main():
    a = sys.argv[1:]
    if not a or a[0] != "convert-external-source":
        print("Usage: WwiseConsole operation --help")
        return 1
    src = Path(a[a.index("--source-file") + 1])
    out = Path(a[a.index("--output") + 2])
    text = src.read_text(encoding="utf-8")
    root = Path(re.search(r'Root="([^"]+)"', text).group(1))
    paths = re.findall(r'<Source Path="([^"]+)"', text)
    if os.environ.get("SKTR_FAKE_WWISE_DROP") == "1":
        paths = paths[:-1]
    rate = int(os.environ.get("SKTR_FAKE_WWISE_RATE", "44100"))
    ch = int(os.environ.get("SKTR_FAKE_WWISE_CHANNELS", "1"))
    (out / "Windows").mkdir(parents=True, exist_ok=True)
    for p in paths:
        if not (root / p).is_file():
            print("Error: source not found " + p)
            return 2
        (out / "Windows" / (Path(p).stem + ".wem")).write_bytes(wem(rate, ch, 6.009))
    print("Converted %d external source(s)" % len(paths))
    return int(os.environ.get("SKTR_FAKE_WWISE_EXIT", "0"))


if __name__ == "__main__":
    sys.exit(main())
