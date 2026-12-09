"""sktr_bat.py: write a case's console lines into game-root batch files sktr_<ID>.txt (plan/03 §8.2; WP-037).

Run through the venv path (never bare python3):
    ...\\.venv\\Scripts\\python.exe tools\\pc\\sktr_bat.py <line ID> --case tests\\pc\\cases\\<ID>.txt [--game-root DIR]
    ...\\.venv\\Scripts\\python.exe tools\\pc\\sktr_bat.py <line ID> --line "coc SkTr_TestCell" --line "tgm"

In game: `bat sktr_<ID>` [Unverified-SF: `bat` in Starfield; WP-008 verifies it. If it does not work, the same
lines are typed through the clipboard: slower, not different].
One batch file per console visit (consecutive CONSOLE lines of the case): the first is sktr_<ID>.txt, the
next sktr_<ID>_2.txt, and so on. `dbg <verb> <args>` is written as `cgf "SkTr:Debug.Run" "<verb>" "<arg>" ...`
(plan/03 §8.1; [Unverified-SF: `cgf`]). Files are CRLF and go only into the dev game root
(default E:\\SkipTracerDev\\Stock Game\\, the one written exception for sktr_*.txt, plan/03 §2 rule 3).

Rule (audit TP-17): a batch runs every line at once while scripts are paused, so a visit may never hold a
command that changes state followed by one that reads it (`dbg crime uc 5` then `dbg dump`). Such a visit is
refused: split it in the case with a WAIT line. Reading verbs: dump, audit, mark, probe; reading vanilla
commands: getstage, sqs, sqv, getav, getitemcount, getglobalvalue, getfactionrank, help.
"""

from __future__ import annotations

import argparse
import re
import shlex
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sktr_common import SafetyError, dev_path, die, guard_write, is_inside, write_text_crlf  # noqa: E402

READ_VERBS = {"dump", "audit", "mark", "probe"}
READ_CMDS = ("getstage", "sqs", "sqv", "getav", "getitemcount", "getglobalvalue", "getfactionrank", "help",
             "getfactionrelation", "showinventory")


def expand(line: str) -> str:
    """dbg <verb> <args> -> cgf "SkTr:Debug.Run" "<verb>" "<arg>"... ; anything else unchanged."""
    s = line.strip()
    if not re.match(r"^dbg\s", s, re.I):
        return s
    parts = shlex.split(s, posix=True)[1:]
    if not parts:
        die("empty dbg line: %r" % line)
    return 'cgf "SkTr:Debug.Run" ' + " ".join('"%s"' % p.replace('"', "") for p in parts)


def is_reader(line: str) -> bool:
    s = line.strip().lower()
    if s.startswith("dbg "):
        return s.split()[1] in READ_VERBS
    cmd = s.split()[0] if s else ""
    cmd = cmd.split(".")[-1]  # player.getav
    return cmd in READ_CMDS


def is_dbg_writer(line: str) -> bool:
    s = line.strip().lower()
    return s.startswith("dbg ") and s.split()[1] not in READ_VERBS


def check_visit(lines: list[str]) -> str | None:
    seen_writer = None
    for l in lines:
        if seen_writer and is_reader(l):
            return "`%s` reads state that `%s` changes in the same visit (audit TP-17): add a WAIT between them" % (l, seen_writer)
        if is_dbg_writer(l) or re.match(r"^(setstage|set|player\.(additem|removeitem|setav|modav))\b", l.strip(), re.I):
            seen_writer = l.strip()
    return None


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="sktr_bat.py")
    ap.add_argument("id")
    ap.add_argument("--case")
    ap.add_argument("--line", action="append")
    ap.add_argument("--game-root", default=str(dev_path("Stock Game")))
    args = ap.parse_args(argv)
    if not re.match(r"^[A-Za-z0-9][A-Za-z0-9_.-]*$", args.id):
        die("bad line ID %r" % args.id)
    if args.case:
        from sktr_case import parse_case
        case = parse_case(args.case)
        if case.errors:
            die("case file %s: %s" % (args.case, "; ".join(case.errors)))
        visits = case.console_visits()
    elif args.line:
        visits = [args.line]
    else:
        die("give --case or --line")
    if not visits:
        die("no CONSOLE lines")
    root = Path(args.game_root)
    guard_write(root)
    if not root.is_dir():
        die("no game root at %s (batch files go only into the dev game copy's root)" % root)
    if is_inside(root, dev_path("SaveLibrary")):
        die("refused: the save library is not a game root")
    written = []
    for k, visit in enumerate(visits, 1):
        problem = check_visit(visit)
        if problem:
            die("visit %d: %s" % (k, problem), 1)
        name = "sktr_%s.txt" % args.id if k == 1 else "sktr_%s_%d.txt" % (args.id, k)
        path = root / name
        guard_write(path)
        write_text_crlf(path, "\n".join(expand(l) for l in visit) + "\n")
        written.append(path)
        print("BAT %s lines=%d  (in game: bat %s)" % (path, len(visit), path.stem))
    print("BAT files=%d" % len(written))
    return 0


def entry(argv=None) -> int:
    try:
        return main(argv)
    except SafetyError as exc:
        print(str(exc), file=sys.stderr)
        return 9


if __name__ == "__main__":
    sys.exit(entry())
