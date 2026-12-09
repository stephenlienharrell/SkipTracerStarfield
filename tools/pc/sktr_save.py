"""sktr_save.py: save backup, restore, size and the save library index (plan/03 §2 rule 4, §4.1, §4.4, §7; WP-037).

Run through the venv path (never bare python3):
    E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe tools\\pc\\sktr_save.py <command> ...

Commands
    backup [--profile SkTr-dev]              copy the profile's saves\\ and INIs to backup\\saves-<date>-<time>\\
    restore <code> [as <name>] [--profile P] copy the library save into the profile's saves\\ under a new name
    size <save> [<save> ...] [--vanilla ...] median size of the saves (the §4.4 method: three saves, median),
                                             and dev minus vanilla when --vanilla saves are given
    list [--profile P]                       library codes with their meta.json summary, and the profile's saves
    index [--check]                          hash every library save against meta.json and write SaveLibrary\\index.md

Rules (plan/03 §2 rule 4, §7.2): the library is never a load target and never a restore target. `restore`
refuses any target inside SaveLibrary\\ (or any folder named SaveLibrary), never overwrites a save, and
writes nothing but the one copy; `backup` never writes into the library either. Nothing is ever deleted.
Paths: --dev-root (or SKTR_DEV_ROOT) replaces E:\\SkipTracerDev; --library, --saves-dir and --backup-dir
override the derived folders.
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import statistics
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sktr_common import (SafetyError, _components, dev_root, die, guard_write, is_inside,  # noqa: E402
                         read_text, sha256_file, timestamp, write_text_lf)

SAVE_EXT = ".sfs"
INI_NAMES = ("StarfieldCustom.ini", "StarfieldPrefs.ini", "Starfield.ini")
LIBRARY_NAME = "savelibrary"


def root(args) -> Path:
    return Path(args.dev_root or dev_root())


def library(args) -> Path:
    return Path(args.library) if args.library else root(args) / "SaveLibrary"


def profile_dir(args) -> Path:
    return root(args) / "MO2" / "profiles" / args.profile


def saves_dir(args) -> Path:
    return Path(args.saves_dir) if args.saves_dir else profile_dir(args) / "saves"


def refuse_library_target(target: Path, lib: Path) -> None:
    """The library is never written by restore or backup (plan/03 §2 rule 4, §7.2)."""
    if is_inside(target, lib) or LIBRARY_NAME in _components(str(target)):
        raise SafetyError("refused: %s is inside the save library (%s); the library is never a restore target" % (target, lib))


def cmd_backup(args) -> int:
    src = saves_dir(args)
    dest = Path(args.backup_dir) if args.backup_dir else root(args) / "backup" / ("saves-" + timestamp())
    guard_write(dest)
    refuse_library_target(dest, library(args))
    if dest.exists():
        die("backup folder %s already exists; nothing overwritten" % dest)
    dest.mkdir(parents=True)
    n = 0
    if src.is_dir():
        shutil.copytree(src, dest / "saves")
        n = sum(1 for p in (dest / "saves").rglob("*") if p.is_file())
    for name in INI_NAMES:
        ini = profile_dir(args) / name
        if ini.is_file():
            shutil.copy2(ini, dest / name)
    print("BACKUP %s files=%d" % (dest, n))
    return 0


def library_save(lib: Path, code: str) -> tuple[Path, dict]:
    if not re.match(r"^[A-Za-z0-9][A-Za-z0-9_.+-]*$", code):
        die("bad library code %r" % code)
    folder = lib / code
    if not folder.is_dir():
        die("no library save %s in %s" % (code, lib))
    saves = sorted(p for p in folder.iterdir() if p.suffix.lower() == SAVE_EXT and p.is_file())
    if len(saves) != 1:
        die("library folder %s holds %d %s files; want exactly one" % (folder, len(saves), SAVE_EXT))
    meta = {}
    if (folder / "meta.json").is_file():
        meta = json.loads(read_text(folder / "meta.json"))
    return saves[0], meta


def cmd_restore(args) -> int:
    lib = library(args)
    src, meta = library_save(lib, args.code)
    name = args.name or "%s-%s" % (args.code, timestamp())
    if not re.match(r"^[A-Za-z0-9][A-Za-z0-9 _.+-]*$", name):
        die("bad save name %r" % name)
    target_dir = saves_dir(args)
    try:
        guard_write(target_dir)
        refuse_library_target(target_dir, lib)
    except SafetyError as exc:
        print(str(exc), file=sys.stderr)
        return 4
    target = target_dir / (name + SAVE_EXT)
    if target.exists():
        die("%s exists; a restore never overwrites (pick another name)" % target)
    want = (meta.get("hash") or meta.get("sha256") or "").lower()
    if want and sha256_file(src) != want:
        die("library save %s does not match its meta.json hash; not restored" % src)
    target_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, target)
    if sha256_file(target) != sha256_file(src):
        die("copy of %s differs from the library file" % src)
    build = meta.get("build_tag") or meta.get("build") or "-"
    print("RESTORE %s -> %s (library build %s)" % (args.code, target, build))
    if args.build and build not in ("-", args.build):
        print("CROSS-BUILD: save made with %s, testing %s (plan/03 §6.1 step 9)" % (build, args.build))
    return 0


def resolve_save(args, name: str) -> Path:
    p = Path(name)
    if p.is_file():
        return p
    cand = saves_dir(args) / (name if name.lower().endswith(SAVE_EXT) else name + SAVE_EXT)
    if cand.is_file():
        return cand
    die("no save %s (looked in %s)" % (name, saves_dir(args)))


def cmd_size(args) -> int:
    dev = [resolve_save(args, n).stat().st_size for n in args.saves]
    if len(dev) != 3:
        print("NOTE: the plan/03 §4.4 method takes three saves after 60 s idle; got %d" % len(dev))
    med = statistics.median(dev)
    line = "SIZE n=%d median=%d" % (len(dev), med)
    if args.vanilla:
        van = [resolve_save(args, n).stat().st_size for n in args.vanilla]
        vmed = statistics.median(van)
        line += " vanilla_median=%d dev_minus_vanilla=%d" % (vmed, med - vmed)
    print(line)
    return 0


def cmd_list(args) -> int:
    lib = library(args)
    n = 0
    if lib.is_dir():
        for folder in sorted(p for p in lib.iterdir() if p.is_dir()):
            meta = {}
            if (folder / "meta.json").is_file():
                meta = json.loads(read_text(folder / "meta.json"))
            print("LIB %-14s made=%-14s build=%-10s %s" % (folder.name, meta.get("made", "?"),
                                                          meta.get("build_tag", "-"), meta.get("date", "")))
            n += 1
    sd = saves_dir(args)
    k = 0
    if sd.is_dir():
        for p in sorted(sd.glob("*" + SAVE_EXT)):
            print("SAVE %s %d" % (p.name, p.stat().st_size))
            k += 1
    print("LIST library=%d profile_saves=%d" % (n, k))
    return 0


def cmd_index(args) -> int:
    lib = library(args)
    if not lib.is_dir():
        die("no library at %s" % lib)
    rows, bad = [], 0
    for folder in sorted(p for p in lib.iterdir() if p.is_dir()):
        saves = sorted(p for p in folder.iterdir() if p.suffix.lower() == SAVE_EXT)
        meta = json.loads(read_text(folder / "meta.json")) if (folder / "meta.json").is_file() else {}
        problems = []
        if len(saves) != 1:
            problems.append("%d save files" % len(saves))
        if not meta:
            problems.append("no meta.json")
        digest = sha256_file(saves[0]) if len(saves) == 1 else ""
        want = (meta.get("hash") or meta.get("sha256") or "").lower()
        if digest and want and digest != want:
            problems.append("hash differs from meta.json")
        if digest and not want:
            problems.append("meta.json has no hash")
        bad += bool(problems)
        rows.append("| %s | %s | %s | %s | %s | %s |" % (
            folder.name, meta.get("made", "?"), meta.get("build_tag", "-"), meta.get("game_version", "?"),
            digest[:16] or "-", "; ".join(problems) or "ok"))
    text = ("# Save library index\n\nGenerated by `tools/pc/sktr_save.py index` (plan/03 §7.1). Copies only; never a load target.\n\n"
            "| Code | Made | Build | Game | SHA-256 (first 16) | Check |\n|---|---|---|---|---|---|\n" + "\n".join(rows) + "\n")
    if not args.check:
        guard_write(lib / "index.md")
        write_text_lf(lib / "index.md", text)  # the only file index writes, and never a save
    print("INDEX saves=%d problems=%d%s" % (len(rows), bad, " (check only)" if args.check else ""))
    return 1 if bad else 0


def build_parser() -> argparse.ArgumentParser:
    ap = argparse.ArgumentParser(prog="sktr_save.py")
    common = argparse.ArgumentParser(add_help=False)
    common.add_argument("--dev-root")
    common.add_argument("--library")
    common.add_argument("--saves-dir")
    common.add_argument("--profile", default="SkTr-dev")
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("backup", parents=[common]); p.add_argument("--backup-dir"); p.set_defaults(fn=cmd_backup)
    p = sub.add_parser("restore", parents=[common]); p.add_argument("code"); p.add_argument("rest", nargs="*")
    p.add_argument("--build", help="build tag under test, for the cross-build note"); p.set_defaults(fn=cmd_restore)
    p = sub.add_parser("size", parents=[common]); p.add_argument("saves", nargs="+"); p.add_argument("--vanilla", nargs="+")
    p.set_defaults(fn=cmd_size)
    p = sub.add_parser("list", parents=[common]); p.set_defaults(fn=cmd_list)
    p = sub.add_parser("index", parents=[common]); p.add_argument("--check", action="store_true"); p.set_defaults(fn=cmd_index)
    return ap


def main(argv=None) -> int:
    args = build_parser().parse_args(argv)
    if args.cmd == "restore":
        rest = args.rest
        if rest and rest[0].lower() == "as" and len(rest) == 2:
            args.name = rest[1]
        elif not rest:
            args.name = None
        else:
            die("usage: restore <code> [as <name>]")
    try:
        return args.fn(args)
    except SafetyError as exc:
        print(str(exc), file=sys.stderr)
        return 4


if __name__ == "__main__":
    sys.exit(main())
