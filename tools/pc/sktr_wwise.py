"""sktr_wwise.py: WAV to .wem with WwiseConsole, no Launcher and no GUI (WP-141 leaf 141.2; WP-205 P7).

Called by tools\\pc\\sktr_wwise.ps1, or directly through the venv path:
    E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe tools\\pc\\sktr_wwise.py convert --wav-dir <dir> --out <dir>

Commands
    convert --wav-dir D --out O [--project P.wproj] [--conversion NAME] [--wwise-console EXE] [--timeout S]
            [--name-map CSV --dest DIR]
        1. lists D\\*.wav (sorted) and reads each RIFF header (PCM expected);
        2. writes O\\sources.wsources (ExternalSourcesList, Root = D, one Source per WAV, CRLF);
        3. runs, as P7 did on bor (Wwise 2021.1.10, unregistered, about 1 s for 250 files):
           WwiseConsole.exe convert-external-source <wproj> --source-file <wsources> --output Windows <O\\wem>
                            --platform Windows --no-wwise-dat
        4. checks the output: one .wem per WAV (same stem), each RIFF with format tag 0xFFFF (Wwise Vorbis),
           1 channel, 44100 Hz: the format of the vanilla voice files (P7 format-compare);
        5. writes O\\wem-manifest.txt (name, bytes, sha256, tag, channels, rate, seconds) and, with --name-map
           (CSV "wav_stem,target_file"), copies each .wem to DIR\\<target_file> (the WEM File number name the
           generator's INFO record gives, e.g. 0031bbe8.wem).
        The project defaults to <dev root>\\scratch\\wwise\\Starfield\\Starfield.wproj, copied once from the CK's
        <Stock Game>\\Tools\\wwise\\Starfield\\ (never converted in the game folder itself).
    check <dir> [--expect N]      step 4 alone on a folder of .wem files
    info <file>...                one line per file: riff, tag, channels, rate, bits, data bytes, seconds

Exit codes: 0 ok, 2 usage, 3 no WAV or no WwiseConsole, 5 WwiseConsole failed or timed out, 8 output check
failed (count or format), 9 safety refusal. Test hook: a --wwise-console path ending in .py is run with this
interpreter (tools/pc/tests/fakes141/fake_wwiseconsole.py).
"""

from __future__ import annotations

import argparse
import csv
import shutil
import struct
import subprocess
import sys
from pathlib import Path
from xml.sax.saxutils import quoteattr

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sktr_common import (SafetyError, dev_path, die, guard_exec, guard_write, sha256_file,  # noqa: E402
                         write_text_crlf, write_text_lf)

DEFAULT_CONSOLE = r"C:\Audiokinetic\Wwise2021.1.10.7883\Authoring\x64\Release\bin\WwiseConsole.exe"
DEFAULT_CONVERSION = "VOC_VoiceCompressionTest_D_Vorbis_01"
WANT_TAG, WANT_CH, WANT_RATE = 0xFFFF, 1, 44100


def riff_info(path: Path) -> dict:
    """RIFF fields of a .wav or .wem (as tools/pc/probe/wem-info.ps1 reads them)."""
    b = Path(path).read_bytes()
    info = {"file": Path(path).name, "bytes": len(b), "riff": b[:4].decode("latin1"), "tag": None, "ch": None,
            "rate": None, "bits": None, "avg": None, "data": 0, "samples": None}
    if b[:4] != b"RIFF" or b[8:12] not in (b"WAVE", b"XWMA"):
        return info
    o = 12
    while o + 8 <= len(b):
        cid, ln = b[o:o + 4], struct.unpack_from("<I", b, o + 4)[0]
        if cid == b"fmt " and ln >= 16:
            tag, ch, rate, avg, _align, bits = struct.unpack_from("<HHIIHH", b, o + 8)
            info.update(tag=tag, ch=ch, rate=rate, avg=avg, bits=bits)
            if tag == 0xFFFF and ln >= 0x18 + 4:
                info["samples"] = struct.unpack_from("<I", b, o + 8 + 0x18)[0]
        elif cid == b"data":
            info["data"] = ln
        o += 8 + ln + (ln % 2)
    return info


def seconds(i: dict):
    if i.get("samples") and i.get("rate"):
        return round(i["samples"] / i["rate"], 3)
    if i.get("avg"):
        return round(i["data"] / i["avg"], 3)
    return None


def info_line(i: dict) -> str:
    return "%s  %d  riff=%s tag=%s ch=%s rate=%s bits=%s data=%d dur_s=%s" % (
        i["file"], i["bytes"], i["riff"], ("0x%04X" % i["tag"]) if i["tag"] is not None else "n/a", i["ch"], i["rate"],
        i["bits"], i["data"], seconds(i))


def _attr(v: str) -> str:
    """Always a double-quoted XML attribute (quoteattr alone switches to single quotes when v holds a quote)."""
    return quoteattr(v, {'"': "&quot;"})


def wsources(wav_dir: Path, wavs: list[Path], conversion: str) -> str:
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<ExternalSourcesList SchemaVersion="1" Root=%s>' % _attr(str(wav_dir.resolve()))]
    lines += ["  <Source Path=%s Conversion=%s/>" % (_attr(w.name), _attr(conversion)) for w in wavs]
    lines.append("</ExternalSourcesList>")
    return "\n".join(lines) + "\n"


def check_dir(wem_dir: Path, expect_stems=None, expect_n=None) -> tuple[list[str], list[dict]]:
    """Problems and infos for every .wem under wem_dir."""
    wems = sorted(wem_dir.rglob("*.wem")) if wem_dir.is_dir() else []
    infos = [riff_info(w) for w in wems]
    problems = []
    if expect_n is not None and len(wems) != expect_n:
        problems.append("COUNT %d .wem for %d input(s)" % (len(wems), expect_n))
    if expect_stems is not None:
        have = {w.stem.lower() for w in wems}
        for s in expect_stems:
            if s.lower() not in have:
                problems.append("MISSING %s.wem" % s)
    for i in infos:
        if i["riff"] != "RIFF" or i["tag"] != WANT_TAG or i["ch"] != WANT_CH or i["rate"] != WANT_RATE:
            problems.append("FORMAT %s: riff=%s tag=%s ch=%s rate=%s (want RIFF, 0xFFFF, %d, %d)" % (
                i["file"], i["riff"], i["tag"], i["ch"], i["rate"], WANT_CH, WANT_RATE))
    return problems, infos


def default_project() -> Path:
    proj = dev_path("scratch", "wwise", "Starfield")
    if not (proj / "Starfield.wproj").is_file():
        src = dev_path("Stock Game", "Tools", "wwise", "Starfield")
        if not (src / "Starfield.wproj").is_file():
            die("no Wwise project: neither %s nor %s holds Starfield.wproj (give --project)" % (proj, src), 3)
        guard_write(proj)
        shutil.copytree(src, proj, dirs_exist_ok=True)
    return proj / "Starfield.wproj"


def cmd_convert(a) -> int:
    wav_dir = Path(a.wav_dir)
    wavs = sorted(p for p in wav_dir.glob("*.wav") if p.is_file()) if wav_dir.is_dir() else []
    if not wavs:
        die("no .wav in %s" % wav_dir, 3)
    bad = [riff_info(w) for w in wavs]
    bad = [i for i in bad if i["riff"] != "RIFF" or i["tag"] not in (1, 0xFFFE)]
    if bad:
        die("not PCM WAV: %s" % ", ".join(i["file"] for i in bad), 3)
    out = guard_write(Path(a.out))
    wem_dir = out / "wem"
    if wem_dir.exists() and any(wem_dir.rglob("*.wem")):
        die("%s already holds .wem files; give an empty --out" % wem_dir)
    out.mkdir(parents=True, exist_ok=True)
    ws = out / "sources.wsources"
    write_text_crlf(ws, wsources(wav_dir, wavs, a.conversion))
    console = guard_exec(Path(a.wwise_console))
    proj = Path(a.project) if a.project else default_project()
    args = ["convert-external-source", str(proj), "--source-file", str(ws), "--output", "Windows", str(wem_dir),
            "--platform", "Windows", "--no-wwise-dat"]
    if str(console).lower().endswith(".py"):
        cmd = [sys.executable, str(console)] + args
    else:
        if not console.is_file():
            die("no WwiseConsole at %s" % console, 3)
        cmd = [str(console)] + args
    print("RUN " + subprocess.list2cmdline(cmd))
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=a.timeout, check=False)
    except subprocess.TimeoutExpired:
        print("ERROR: WwiseConsole timed out after %s s" % a.timeout, file=sys.stderr)
        return 5
    write_text_lf(out / "wwiseconsole.log", "EXIT=%s\n%s\n--- stderr ---\n%s" % (r.returncode, r.stdout, r.stderr))
    if r.returncode != 0:
        print("ERROR: WwiseConsole exit %s (see %s)" % (r.returncode, out / "wwiseconsole.log"), file=sys.stderr)
        return 5
    problems, infos = check_dir(wem_dir, [w.stem for w in wavs], len(wavs))
    rows = ["%s  %d  %s  tag=0x%04X ch=%s rate=%s dur_s=%s" % (i["file"], i["bytes"], sha256_file(next(wem_dir.rglob(i["file"]))),
                                                              i["tag"] or 0, i["ch"], i["rate"], seconds(i)) for i in infos]
    write_text_lf(out / "wem-manifest.txt", "\n".join(rows) + "\nCOUNT=%d\n" % len(infos))
    if problems:
        for p in problems:
            print("BAD " + p)
        return 8
    if a.name_map:
        if not a.dest:
            die("--name-map needs --dest")
        dest = guard_write(Path(a.dest))
        dest.mkdir(parents=True, exist_ok=True)
        with open(a.name_map, "r", encoding="utf-8-sig", newline="") as fh:
            for row in csv.reader(fh):
                if not row or row[0].startswith("#") or row[0] == "wav_stem":
                    continue
                stem, target = row[0].strip(), row[1].strip()
                src = next(iter(sorted(wem_dir.rglob(stem + ".wem"))), None)
                if src is None or "/" in target or "\\" in target or not target.lower().endswith(".wem"):
                    die("name map row %r: no %s.wem or a bad target name" % (row, stem), 8)
                shutil.copy2(src, dest / target)
                print("COPY %s -> %s" % (src.name, dest / target))
    print("WWISE OK converted=%d format=0xFFFF/%d ch/%d Hz" % (len(infos), WANT_CH, WANT_RATE))
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="sktr_wwise.py")
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("convert")
    c.add_argument("--wav-dir", required=True)
    c.add_argument("--out", required=True)
    c.add_argument("--project")
    c.add_argument("--conversion", default=DEFAULT_CONVERSION)
    c.add_argument("--wwise-console", default=DEFAULT_CONSOLE)
    c.add_argument("--timeout", type=float, default=1800.0)
    c.add_argument("--name-map")
    c.add_argument("--dest")
    k = sub.add_parser("check")
    k.add_argument("dir")
    k.add_argument("--expect", type=int)
    i = sub.add_parser("info")
    i.add_argument("files", nargs="+")
    a = ap.parse_args(argv)
    if a.cmd == "convert":
        return cmd_convert(a)
    if a.cmd == "check":
        problems, infos = check_dir(Path(a.dir), None, a.expect)
        for p in problems:
            print("BAD " + p)
        print("CHECKED %d .wem, %d problem(s)" % (len(infos), len(problems)))
        return 8 if problems else 0
    for f in a.files:
        print(info_line(riff_info(Path(f))))
    return 0


def entry(argv=None) -> int:
    try:
        return main(argv)
    except SafetyError as exc:
        print(str(exc), file=sys.stderr)
        return 9


if __name__ == "__main__":
    sys.exit(entry())
