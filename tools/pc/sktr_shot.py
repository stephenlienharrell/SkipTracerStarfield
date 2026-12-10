"""sktr_shot.py: save a PNG as evidence (plan/03 §4.1, §14; WP-037; window mode WP-141 leaf 141.2, WP-205 P3).

Run through the venv path (never bare python3):
    E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe tools\\pc\\sktr_shot.py <line ID> <name> --epoch E1 [--build 3]
    ... sktr_shot.py <line ID> <name> --epoch E1 --window Starfield.exe [--min-lit 0.02]

--window <image name or pid>: PrintWindow(PW_RENDERFULLCONTENT) of that process's main window only, through
tools\\pc\\sktr_capture_window.ps1 (P3, proven on bor in windowed mode; full screen untested). It reads the window's
own content, sends no input, does not raise or focus it, and never falls back to a screen-region copy (which could
pick up whatever else is on Stephen's screen). The PNG is decoded here and its non-black fraction printed; under
--min-lit (default 0.02) the run exits 6 (a black frame: minimised, full screen or not yet drawn), file kept.

Writes evidence\\E<n>\\[build-<k>\\]<ID>-<name>.png under E:\\SkipTracerDev\\ (never overwrites: -2, -3 ...),
and prints the path and its SHA-256 (screenshots stay on bor; the pack lists the hash, plan/03 §14).
Capture: mss (all monitors as one image, or --monitor N). Fallback with no install: PowerShell's .NET
System.Drawing capture of the virtual screen. A shell screenshot may not reset the computer-use idle clock
(plan/03 §11; WP-002 tests it), so it is evidence only.
"""

from __future__ import annotations

import argparse
import re
import struct
import subprocess
import sys
import zlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sktr_common import SafetyError, dev_path, die, guard_write, is_windows, sha256_file, unique_path  # noqa: E402

PS_CAPTURE = (
    "Add-Type -AssemblyName System.Windows.Forms,System.Drawing; "
    "$b=[System.Windows.Forms.SystemInformation]::VirtualScreen; "
    "$bmp=New-Object System.Drawing.Bitmap $b.Width,$b.Height; "
    "$g=[System.Drawing.Graphics]::FromImage($bmp); "
    "$g.CopyFromScreen($b.Left,$b.Top,0,0,$bmp.Size); "
    "$bmp.Save($env:SKTR_SHOT_PATH,[System.Drawing.Imaging.ImageFormat]::Png); $g.Dispose(); $bmp.Dispose()"
)


def target_path(args) -> Path:
    for v, what in ((args.id, "line ID"), (args.name, "name")):
        if not re.match(r"^[A-Za-z0-9][A-Za-z0-9_.-]*$", v):
            die("bad %s %r (letters, digits, - _ . only)" % (what, v))
    if not re.match(r"^E\d+$", args.epoch):
        die("bad epoch %r (E1, E2 ...)" % args.epoch)
    root = Path(args.out_root) if args.out_root else dev_path("evidence")
    folder = root / args.epoch
    if args.build:
        folder = folder / ("build-%s" % args.build)
    return unique_path(folder / ("%s-%s.png" % (args.id, args.name)))


def grab_mss(path: Path, monitor: int) -> None:
    import mss
    import mss.tools
    with mss.mss() as sct:
        shot = sct.grab(sct.monitors[monitor])
        mss.tools.to_png(shot.rgb, shot.size, output=str(path))


def grab_powershell(path: Path) -> None:
    if not is_windows():
        raise RuntimeError("the PowerShell fallback runs on Windows only")
    import os
    env = dict(os.environ, SKTR_SHOT_PATH=str(path))
    subprocess.run(["powershell.exe", "-NoProfile", "-NonInteractive", "-Command", PS_CAPTURE], env=env, check=True)


CAPTURE_PS1 = Path(__file__).resolve().parent / "sktr_capture_window.ps1"


def window_pid(target: str, lister=None) -> int:
    """A pid given as digits, or the first pid of an image name (tasklist on Windows; lister in tests)."""
    if target.isdigit():
        return int(target)
    if lister is None:
        from sktr_game import Procs
        lister = Procs()
    hits = lister.running([target if target.lower().endswith(".exe") else target + ".exe"])
    if not hits:
        raise RuntimeError("no running process %s" % target)
    return hits[0][1]


def grab_window(path: Path, pid: int) -> None:
    if not is_windows():
        raise RuntimeError("PrintWindow capture runs on Windows only")
    r = subprocess.run(["powershell.exe", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File",
                        str(CAPTURE_PS1), "-ProcessId", str(pid), "-Out", str(path)],
                       capture_output=True, text=True, encoding="utf-8", errors="replace", check=False)
    if r.returncode != 0 or "NO_MAIN_WINDOW" in r.stdout or "EMPTY_RECT" in r.stdout:
        raise RuntimeError("capture failed: %s %s" % (r.stdout.strip(), r.stderr.strip()))


def png_nonblack(path: Path, step: int = 8, threshold: float = 16.0) -> tuple[int, int, float]:
    """(width, height, fraction of grid pixels with luma above threshold) of an 8-bit non-interlaced PNG."""
    data = Path(path).read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("not a PNG")
    o, idat, w = 8, b"", None
    while o + 8 <= len(data):
        ln, typ = struct.unpack(">I4s", data[o:o + 8])
        body = data[o + 8:o + 8 + ln]
        if typ == b"IHDR":
            w, h, depth, ctype, _c, _f, interlace = struct.unpack(">IIBBBBB", body)
        elif typ == b"IDAT":
            idat += body
        elif typ == b"IEND":
            break
        o += 12 + ln
    if w is None or depth != 8 or interlace != 0 or ctype not in (0, 2, 4, 6):
        raise ValueError("unsupported PNG (8-bit, non-interlaced gray/RGB/RGBA only)")
    bpp = {0: 1, 2: 3, 4: 2, 6: 4}[ctype]
    raw = zlib.decompress(idat)
    stride = w * bpp
    prev = bytearray(stride)
    lit = n = 0
    pos = 0
    for y in range(h):
        ft = raw[pos]
        line = bytearray(raw[pos + 1:pos + 1 + stride])
        pos += 1 + stride
        for x in range(stride):
            a = line[x - bpp] if x >= bpp else 0
            b = prev[x]
            c = prev[x - bpp] if x >= bpp else 0
            if ft == 1:
                line[x] = (line[x] + a) & 255
            elif ft == 2:
                line[x] = (line[x] + b) & 255
            elif ft == 3:
                line[x] = (line[x] + ((a + b) >> 1)) & 255
            elif ft == 4:
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                line[x] = (line[x] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        if y % step == 0:
            for x in range(0, w, step):
                i = x * bpp
                if ctype in (0, 4):
                    luma = line[i]
                else:
                    luma = 0.299 * line[i] + 0.587 * line[i + 1] + 0.114 * line[i + 2]
                n += 1
                lit += luma > threshold
        prev = line
    return w, h, (lit / n if n else 0.0)


def main(argv=None, grabbers=None) -> int:
    ap = argparse.ArgumentParser(prog="sktr_shot.py")
    ap.add_argument("id")
    ap.add_argument("name")
    ap.add_argument("--epoch", required=True)
    ap.add_argument("--build")
    ap.add_argument("--monitor", type=int, default=0, help="0 = all monitors (mss numbering)")
    ap.add_argument("--out-root", help="default E:\\SkipTracerDev\\evidence")
    ap.add_argument("--window", help="capture only this process's window (image name or pid), PrintWindow (P3)")
    ap.add_argument("--min-lit", type=float, default=0.02, help="window mode: least non-black fraction (else exit 6)")
    args = ap.parse_args(argv)
    path = target_path(args)
    guard_write(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    if args.window:
        # Window mode: one grabber only; no screen-region fallback.
        try:
            pid = window_pid(args.window)
        except RuntimeError as exc:
            die(str(exc), 1)
        order = grabbers or [("printwindow", lambda p: grab_window(p, pid))]
        order = [g for g in order if g[0] not in ("mss", "powershell")]
        if not order:
            die("window mode has no window grabber", 1)
    else:
        order = grabbers or [("mss", lambda p: grab_mss(p, args.monitor)), ("powershell", grab_powershell)]
    errors = []
    for name, fn in order:
        try:
            fn(path)
            if path.is_file() and path.stat().st_size > 0:
                if args.window:
                    w, h, lit = png_nonblack(path)
                    print("SHOT %s via=%s size=%dx%d nonblack=%.3f sha256=%s" % (path, name, w, h, lit, sha256_file(path)))
                    if lit < args.min_lit:
                        print("ERROR: black frame (nonblack %.3f < %.3f): window minimised, full screen or not drawn yet" % (lit, args.min_lit), file=sys.stderr)
                        return 6
                    return 0
                print("SHOT %s via=%s sha256=%s" % (path, name, sha256_file(path)))
                return 0
            errors.append("%s wrote nothing" % name)
        except Exception as exc:  # try the next capture method
            errors.append("%s: %s" % (name, exc))
    die("no screenshot: " + "; ".join(errors), 1)


def entry(argv=None) -> int:
    try:
        return main(argv)
    except SafetyError as exc:
        print(str(exc), file=sys.stderr)
        return 9


if __name__ == "__main__":
    sys.exit(entry())
