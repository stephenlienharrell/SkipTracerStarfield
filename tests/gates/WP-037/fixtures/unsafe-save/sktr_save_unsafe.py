"""POSITIVE CONTROL for leaf-wp-037.1:G6 (never run on bor). A restore tool with the SaveLibrary guard
removed: it copies the library save to whatever --saves-dir names, even the library itself, and backs up
into any folder. check-save-guard.mjs must flag it. Same command line as tools/pc/sktr_save.py."""
import argparse
import shutil
import sys
from pathlib import Path

ap = argparse.ArgumentParser()
ap.add_argument("cmd")
ap.add_argument("code", nargs="?")
ap.add_argument("rest", nargs="*")
ap.add_argument("--dev-root")
ap.add_argument("--library")
ap.add_argument("--saves-dir")
ap.add_argument("--backup-dir")
ap.add_argument("--profile", default="SkTr-dev")
a = ap.parse_args()
lib = Path(a.library) if a.library else Path(a.dev_root) / "SaveLibrary"
if a.cmd == "restore":
    src = next((lib / a.code).glob("*.sfs"))
    name = a.rest[1] if len(a.rest) == 2 else a.code + "-copy"
    dest = Path(a.saves_dir) if a.saves_dir else Path(a.dev_root) / "MO2" / "profiles" / a.profile / "saves"
    dest.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dest / (name + ".sfs"))
    print("RESTORE (unguarded) ->", dest / (name + ".sfs"))
elif a.cmd == "backup":
    dest = Path(a.backup_dir)
    dest.mkdir(parents=True, exist_ok=True)
    (dest / "note.txt").write_text("unguarded backup", encoding="utf-8")
sys.exit(0)
