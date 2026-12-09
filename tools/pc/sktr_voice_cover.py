"""sktr_voice_cover.py: which voiced lines fired, and is each lip file in place (plan/03 §4.1; audit VO-21, VO-25; WP-037).

Run through the venv path (never bare python3):
    ...\\.venv\\Scripts\\python.exe tools\\pc\\sktr_voice_cover.py --manifest docs\\voice-manifest.csv
        [--log-dir DIR | --log F ...] [--from ID] [--asset-root E:\\SkipTracerDev\\MO2\\mods\\SkipTracer-work]
        [--out cover.csv] [--require-all]

Lists every voiced response in docs/voice-manifest.csv (WP-114, WP-125) and marks which ones fired.
"Fired" means only (VO-25):
  (a) a `SKTR|SAY|<line ID>` line (from `dbg say`), or
  (b) a `SKTR|SCENE|<scene>|<phase>` line written by the scene's owner script, joined to line IDs through
      the manifest: every row whose scene column equals <scene> (case-insensitive) and whose phase column
      is empty or equals <phase>.
No per-INFO logging fragments exist, and no other log line counts.
Lip check: the lip file exists and is newer than its WAV. The length match is not done unless WP-023
documents how to read an .ffxanim length (audit VO-21, TP-10).
Manifest columns are read by header name (case-insensitive): line_id (required), scene, phase, wav, lip
(aliases: lineid/id, scene_edid, scene_phase, wav_path/wav_master, lip_path/ffxanim). The manifest format is
WP-114's; if it names these columns differently, add the alias here.
Exit: 0 ok, 1 --require-all and a line did not fire or a lip check failed, 2 usage.
"""

from __future__ import annotations

import argparse
import csv
import sys
from pathlib import Path, PureWindowsPath

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sktr_common import SafetyError, die, guard_write  # noqa: E402
import sktr_log  # noqa: E402

ALIASES = {
    "line_id": ("line_id", "lineid", "id", "line"),
    "scene": ("scene", "scene_edid", "scene_id"),
    "phase": ("phase", "scene_phase"),
    "wav": ("wav", "wav_path", "wav_master"),
    "lip": ("lip", "lip_path", "ffxanim", "ffxanim_path"),
}


def read_manifest(path) -> list[dict]:
    with open(path, "r", encoding="utf-8-sig", errors="replace", newline="") as fh:
        reader = csv.DictReader(fh)
        header = {h.strip().lower(): h for h in (reader.fieldnames or [])}
        cols = {}
        for key, names in ALIASES.items():
            cols[key] = next((header[n] for n in names if n in header), None)
        if not cols["line_id"]:
            die("manifest %s has no line_id column (have: %s)" % (path, ", ".join(header)))
        rows = []
        for r in reader:
            row = {k: (r.get(c) or "").strip() if c else "" for k, c in cols.items()}
            if row["line_id"]:
                rows.append(row)
    return rows


def fired_from_log(entries, rows) -> dict:
    """{line_id: 'say' | 'scene:<scene>|<phase>'} from SKTR|SAY and SKTR|SCENE lines only."""
    ids = {r["line_id"].lower(): r["line_id"] for r in rows}
    fired = {}
    for e in entries:
        parsed = sktr_log.parse_sktr(e.text)
        if not parsed:
            continue
        kind, fields = parsed
        if kind == "SAY" and fields:
            lid = ids.get(fields[0].strip().lower())
            if lid:
                fired.setdefault(lid, "say")
        elif kind == "SCENE" and len(fields) >= 2:
            scene, phase = fields[0].strip().lower(), fields[1].strip().lower()
            for r in rows:
                if r["scene"] and r["scene"].lower() == scene and (not r["phase"] or r["phase"].lower() == phase):
                    fired.setdefault(r["line_id"], "scene:%s|%s" % (fields[0].strip(), fields[1].strip()))
    return fired


def lip_status(row: dict, asset_root: Path | None) -> str:
    if not row["lip"] and not row["wav"]:
        return "no-paths"

    def resolve(p: str) -> Path:
        q = Path(p) if PureWindowsPath(p).drive else Path(p.replace("\\", "/"))
        return q if q.is_absolute() or asset_root is None else asset_root / q

    lip = resolve(row["lip"]) if row["lip"] else None
    wav = resolve(row["wav"]) if row["wav"] else None
    if lip is None or not lip.is_file():
        return "lip-missing"
    if wav is None or not wav.is_file():
        return "wav-missing"
    return "ok" if lip.stat().st_mtime > wav.stat().st_mtime else "lip-older-than-wav"


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="sktr_voice_cover.py")
    ap.add_argument("--manifest", required=True)
    ap.add_argument("--log-dir"); ap.add_argument("--state-dir"); ap.add_argument("--log", action="append")
    ap.add_argument("--from", dest="from_id")
    ap.add_argument("--asset-root")
    ap.add_argument("--no-lip", action="store_true", help="skip the lip check (log-only coverage)")
    ap.add_argument("--out")
    ap.add_argument("--require-all", action="store_true")
    args = ap.parse_args(argv)
    rows = read_manifest(args.manifest)
    entries = sktr_log.load_from(args)
    fired = fired_from_log(entries, rows)
    root = Path(args.asset_root) if args.asset_root else None
    out_rows, lip_bad = [], 0
    for r in rows:
        lip = "skipped" if args.no_lip else lip_status(r, root)
        lip_bad += lip not in ("ok", "skipped")
        out_rows.append({"line_id": r["line_id"], "fired": "yes" if r["line_id"] in fired else "no",
                         "via": fired.get(r["line_id"], ""), "lip": lip})
    if args.out:
        guard_write(args.out)
        with open(args.out, "w", encoding="utf-8", newline="") as fh:
            w = csv.DictWriter(fh, fieldnames=["line_id", "fired", "via", "lip"], lineterminator="\n")
            w.writeheader()
            w.writerows(out_rows)
    for r in out_rows:
        print("%-24s fired=%-3s lip=%-18s %s" % (r["line_id"], r["fired"], r["lip"], r["via"]))
    n_fired = sum(1 for r in out_rows if r["fired"] == "yes")
    print("VOICE-COVER voiced=%d fired=%d not_fired=%d lip_problems=%d" % (len(rows), n_fired, len(rows) - n_fired, lip_bad))
    if args.require_all and (n_fired < len(rows) or lip_bad):
        return 1
    return 0


def entry(argv=None) -> int:
    try:
        return main(argv)
    except SafetyError as exc:
        print(str(exc), file=sys.stderr)
        return 9


if __name__ == "__main__":
    sys.exit(entry())
