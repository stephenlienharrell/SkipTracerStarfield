"""sktr_shot.py: save a full-screen PNG as evidence (plan/03 §4.1, §14; WP-037).

Run through the venv path (never bare python3):
    E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe tools\\pc\\sktr_shot.py <line ID> <name> --epoch E1 [--build 3]

Writes evidence\\E<n>\\[build-<k>\\]<ID>-<name>.png under E:\\SkipTracerDev\\ (never overwrites: -2, -3 ...),
and prints the path and its SHA-256 (screenshots stay on bor; the pack lists the hash, plan/03 §14).
Capture: mss (all monitors as one image, or --monitor N). Fallback with no install: PowerShell's .NET
System.Drawing capture of the virtual screen. A shell screenshot may not reset the computer-use idle clock
(plan/03 §11; WP-002 tests it), so it is evidence only.
"""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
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


def main(argv=None, grabbers=None) -> int:
    ap = argparse.ArgumentParser(prog="sktr_shot.py")
    ap.add_argument("id")
    ap.add_argument("name")
    ap.add_argument("--epoch", required=True)
    ap.add_argument("--build")
    ap.add_argument("--monitor", type=int, default=0, help="0 = all monitors (mss numbering)")
    ap.add_argument("--out-root", help="default E:\\SkipTracerDev\\evidence")
    args = ap.parse_args(argv)
    path = target_path(args)
    guard_write(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    order = grabbers or [("mss", lambda p: grab_mss(p, args.monitor)), ("powershell", grab_powershell)]
    errors = []
    for name, fn in order:
        try:
            fn(path)
            if path.is_file() and path.stat().st_size > 0:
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
