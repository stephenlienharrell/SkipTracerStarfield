"""sktr_xedit.py: run one read-only SF1Edit script unattended and check MO2 overwrite (plan/03 §2 rule 3, §4.1; WP-037).

Called by tools\\pc\\sktr_xedit.ps1 (the name the plan uses), or directly through the venv path:
    E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe tools\\pc\\sktr_xedit.py run SkTr_Report.pas [--short]

Commands
    run <script.pas> [--profile SkTr-dev] [--short] [--timeout 900] [--out FILE]
        1. refuses a script that fails the read-only rules (tools/pc/xedit/readonly-rules.json);
        2. refuses to start if MO2 overwrite is not empty (a leftover cannot be told from this run's output);
        3. copies the script into <SF1Edit folder>\\Edit Scripts\\ and runs SF1Edit64 with
           -D:<Stock Game\\Data\\> -P:<plugins.txt> -autoload -nobuildrefs "-script:<name>" -autoexit,
           through MO2 (default: `ModOrganizer.exe -p <profile> run <SF1Edit64.exe> -a "<args>"`, so our
           plugin from the MO2 mods folder is visible) or directly (--launch direct), with a timeout;
        4. after the run, lists MO2 overwrite: any file there fails the run (exit 3) and is listed, never
           deleted here (plan/03 §6.4 step 3: Claude empties it of SkTr leftovers by hand, reports the rest);
        5. copies the report the script wrote (<SF1Edit folder>\\SkTr-reports\\<script>.txt) to --out.
    gate <report.txt> [--file SkipTracer.esm]
        the plan/03 §6.5 header gate on a SkTr_Report output: masters exactly Starfield.esm,SFBGS003.esm,
        MEDIUM=1, LOCALIZED=0, OVERRIDES=0, ITM=0, DELETED=0, HITME=0, ERRORS=0, OUTOFRANGE=0, a slot FDxx.
    check-script <script.pas>
        the read-only rules alone.

Exit codes: 0 ok, 2 usage, 3 overwrite not empty after the run, 4 overwrite not empty before the run,
5 no report written, 6 read-only rule broken, 7 timeout, 8 header gate failed, 9 safety refusal
(a path inside the forbidden modlist tree, sktr_common.py).
[Inferred, confirmed on bor by WP-002: the MO2 2.5 command line `-p <profile> run <exe> -a <args>`, and
that -script: accepts a file name from the Edit Scripts folder.]
Test hook: a --sf1edit path ending in .py is run with this interpreter (the cloud fixtures use a fake SF1Edit).
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sktr_common import (SafetyError, dev_path, die, guard_exec, guard_write, is_windows,  # noqa: E402
                         read_text, sha256_file, timestamp, write_text_crlf)

HERE = Path(__file__).resolve().parent
XEDIT_DIR = HERE / "xedit"
RULES = XEDIT_DIR / "readonly-rules.json"
SHORT_PLUGINS = ("Starfield.esm", "SFBGS003.esm", "SkipTracer.esm")
EXPECTED_MASTERS = "Starfield.esm,SFBGS003.esm"


# ---------------------------------------------------------------------------- read-only rules

def strip_pascal(text: str, keep_strings: bool = False) -> str:
    """Remove { } (* *) // comments, and string literals unless keep_strings."""
    out, i, n = [], 0, len(text)
    while i < n:
        c = text[i]
        if c == "{":
            j = text.find("}", i + 1)
            i = n if j < 0 else j + 1
            out.append(" ")
        elif text.startswith("(*", i):
            j = text.find("*)", i + 2)
            i = n if j < 0 else j + 2
            out.append(" ")
        elif text.startswith("//", i):
            j = text.find("\n", i)
            i = n if j < 0 else j
        elif c == "'":
            j = i + 1
            while j < n:
                if text[j] == "'" and j + 1 < n and text[j + 1] == "'":
                    j += 2
                    continue
                if text[j] == "'":
                    break
                j += 1
            out.append(text[i:j + 1] if keep_strings else "''")
            i = j + 1
        else:
            out.append(c)
            i += 1
    return "".join(out)


def pas_violations(text: str, rules: dict | None = None) -> list[str]:
    rules = rules or json.loads(read_text(RULES))
    forbidden = {w.lower() for w in rules["forbidden"]}
    unless_method = {w.lower() for w in rules["forbiddenUnlessMethod"]}
    code = strip_pascal(text)
    found = []
    for m in re.finditer(r"[A-Za-z_][A-Za-z0-9_]*", code):
        word = m.group(0).lower()
        before = code[: m.start()].rstrip()
        is_method = before.endswith(".")
        if word in forbidden:
            found.append("forbidden call %s" % m.group(0))
        elif word in unless_method and not is_method and code[m.end():].lstrip().startswith("("):
            found.append("forbidden global %s( (only a .%s method on a string list is allowed)" % (m.group(0), m.group(0)))
    with_strings = strip_pascal(text, keep_strings=True)
    prefix = rules["saveToFilePrefix"].lower()
    for m in re.finditer(r"savetofile\s*\(", with_strings, re.I):
        arg = with_strings[m.end():].lstrip().lower()
        if not arg.startswith(prefix):
            found.append("SaveToFile outside the report folder (argument must start %s)" % rules["saveToFilePrefix"])
        elif ".." in arg.split(";", 1)[0]:
            found.append("SaveToFile climbs out of the report folder (..)")
    return found


# ---------------------------------------------------------------------------- report parsing

def parse_report(text: str) -> list[dict]:
    """FILE=... lines of a SkTr_Report output as dicts."""
    out = []
    for line in text.splitlines():
        line = line.strip()
        if line.startswith("FILE="):
            out.append(dict(tok.split("=", 1) for tok in line.split() if "=" in tok))
    return out


def header_gate(text: str, file_name: str = "SkipTracer.esm") -> list[str]:
    """Problems with our plugin's header and counts (plan/03 §6.5 step 4; audit P-04, P-06, P-07)."""
    rows = [r for r in parse_report(text) if r.get("FILE", "").lower() == file_name.lower()]
    if len(rows) != 1:
        return ["report has %d FILE=%s lines, want 1" % (len(rows), file_name)]
    r = rows[0]
    problems = []
    if r.get("MASTERS") != EXPECTED_MASTERS:
        problems.append("MASTERS=%s, want %s" % (r.get("MASTERS"), EXPECTED_MASTERS))
    for key, want in (("MEDIUM", "1"), ("LOCALIZED", "0"), ("OVERRIDES", "0"), ("ITM", "0"), ("DELETED", "0"),
                      ("HITME", "0"), ("ERRORS", "0"), ("OUTOFRANGE", "0")):
        if r.get(key) != want:
            problems.append("%s=%s, want %s" % (key, r.get(key), want))
    slot = r.get("SLOT", "")
    if slot == "" and r.get("RECORDS") == "0":
        pass  # a plugin with no records has no slot to report (WP-004 empty SkipTracer.esm, bor X1 2026-12-10)
    elif not re.match(r"^FD[0-9A-F]{2}$", slot, re.I) or slot.upper() == "FD00":
        problems.append("SLOT=%s, want FDxx (not FD00)" % r.get("SLOT"))
    return problems


def sig_counts(text: str, file_name: str = "SkipTracer.esm") -> dict:
    for r in parse_report(text):
        if r.get("FILE", "").lower() == file_name.lower():
            out = {}
            for part in filter(None, r.get("SIGCOUNTS", "").split(";")):
                sig, _, n = part.partition(":")
                out[sig] = int(n) if n.isdigit() else 0
            return out
    return {}


# ---------------------------------------------------------------------------- running

def overwrite_files(overwrite: Path) -> list[str]:
    if not overwrite.is_dir():
        return []
    return sorted(str(p.relative_to(overwrite)) for p in overwrite.rglob("*") if p.is_file() or
                  (p.is_dir() and not any(p.iterdir())))


def _dev_sf1edit(sf1edit=None) -> dict:
    return {"SF1Edit64.exe": [str(sf1edit or dev_path("Tools", "SF1Edit", "SF1Edit64.exe"))]}


def sf1edit_running(sf1edit=None, procs=None) -> bool:
    """The dev SF1Edit only (by executable path): Stephen's own modlist SF1Edit never counts."""
    if procs is None:
        from sktr_game import Procs
        procs = Procs()
    return bool(procs.owned(["SF1Edit64.exe"], _dev_sf1edit(sf1edit)))


def kill_sf1edit(sf1edit=None, procs=None) -> None:
    """Kill the dev SF1Edit by pid; never by image name (that would also end Stephen's own SF1Edit)."""
    if procs is None:
        from sktr_game import Procs
        procs = Procs()
    for _, pid in procs.owned(["SF1Edit64.exe"], _dev_sf1edit(sf1edit)):
        procs.kill_tree(pid)


def build_command(args, sf1edit: Path, script_name: str, plugins: Path) -> list[str]:
    data = str(args.data).rstrip("\\/") + "\\"
    xargs = ['-D:%s' % data, '-P:%s' % plugins, "-autoload"]
    if not args.build_refs:
        xargs.append("-nobuildrefs")
    xargs += ["-script:%s" % script_name, "-autoexit"]
    exe = [sys.executable, str(sf1edit)] if sf1edit.suffix.lower() == ".py" else [str(sf1edit)]
    if args.launch == "direct":
        return exe + xargs
    mo2 = guard_exec(args.mo2)
    joined = subprocess.list2cmdline(xargs)
    return [str(mo2), "-p", args.profile, "run", str(sf1edit), "-a", joined]


def cmd_run(args) -> int:
    for target in (args.out, args.work, args.overwrite):
        if target:
            guard_write(target)  # refuse a forbidden write target before anything runs
    script = Path(args.script)
    if not script.is_file():
        script = XEDIT_DIR / args.script
    if not script.is_file():
        die("no script %s" % args.script)
    if not script.name.lower().startswith("sktr_") or script.suffix.lower() != ".pas":
        die("only our SkTr_*.pas scripts are run")
    bad = pas_violations(read_text(script))
    if bad:
        for b in bad:
            print("READ-ONLY RULE: " + b, file=sys.stderr)
        return 6
    sf1edit = guard_exec(Path(args.sf1edit))
    if not sf1edit.is_file():
        die("no SF1Edit at %s" % sf1edit)
    overwrite = Path(args.overwrite)
    before = overwrite_files(overwrite)
    if before:
        print("OVERWRITE NOT EMPTY BEFORE RUN (%d): %s" % (len(before), ", ".join(before[:20])), file=sys.stderr)
        return 4

    plugins = Path(args.plugins) if args.plugins else dev_path("MO2", "profiles", args.profile, "plugins.txt")
    if args.short:
        short = Path(args.work) / ("short-plugins-%s.txt" % args.profile)
        guard_write(short)
        short.parent.mkdir(parents=True, exist_ok=True)
        write_text_crlf(short, "".join("*%s\n" % p for p in SHORT_PLUGINS + tuple(args.extra or ())))
        plugins = short

    edit_scripts = sf1edit.parent / "Edit Scripts"
    reports = sf1edit.parent / "SkTr-reports"
    for folder in (edit_scripts, reports):
        guard_write(folder)
        folder.mkdir(parents=True, exist_ok=True)
    guard_write(edit_scripts / script.name)
    shutil.copy2(script, edit_scripts / script.name)
    report = reports / (script.stem + ".txt")
    old_mtime = report.stat().st_mtime if report.exists() else None

    cmd = build_command(args, sf1edit, script.name, plugins)
    print("RUN " + subprocess.list2cmdline(cmd))
    start = time.monotonic()
    proc = subprocess.Popen(cmd)
    timed_out = False
    try:
        proc.wait(timeout=args.timeout)
    except subprocess.TimeoutExpired:
        timed_out = True
        proc.kill()
        kill_sf1edit(sf1edit)
    while not timed_out and sf1edit_running(sf1edit):  # MO2 may return before SF1Edit ends
        if time.monotonic() - start > args.timeout:
            timed_out = True
            kill_sf1edit(sf1edit)
            break
        time.sleep(2)

    after = overwrite_files(overwrite)
    if args.build_refs and after:
        # With references built, SF1Edit saves its reference cache next to itself; under MO2's VFS that lands in
        # overwrite\SF1Edit Cache\*.refcache (bor 2026-12-11, WP-010 RefBy). Only that cache is moved out, to
        # E:\SkipTracerDev\xedit-refcache\<stamp>\ (nothing is deleted); anything else still fails the run.
        cache = [f for f in after if re.fullmatch(r"SF1Edit Cache[\\/][^\\/]+\.refcache", f, re.I)]
        if cache:
            dest = dev_path("xedit-refcache", timestamp())
            guard_write(dest)
            dest.mkdir(parents=True, exist_ok=True)
            for f in cache:
                shutil.move(str(overwrite / f), str(dest / Path(f).name))
            cdir = overwrite / "SF1Edit Cache"
            if cdir.is_dir() and not any(cdir.iterdir()):
                cdir.rmdir()
            print("REFCACHE MOVED %d -> %s" % (len(cache), dest))
            after = overwrite_files(overwrite)
    if after:
        print("OVERWRITE NOT EMPTY AFTER RUN (%d):" % len(after), file=sys.stderr)
        for f in after:
            print("  " + f, file=sys.stderr)
        print("Nothing was deleted. Empty it of SkTr leftovers by hand and report anything else (plan/03 §6.4).", file=sys.stderr)
        return 3
    if timed_out:
        print("TIMEOUT after %ds" % args.timeout, file=sys.stderr)
        return 7
    if not report.is_file() or (old_mtime is not None and report.stat().st_mtime <= old_mtime):
        print("NO REPORT: %s was not written by this run" % report, file=sys.stderr)
        return 5
    out = Path(args.out) if args.out else dev_path("evidence", "xedit", "%s-%s.txt" % (script.stem, timestamp()))
    guard_write(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(report, out)
    text = read_text(out)
    for line in text.splitlines()[-5:]:
        print(line)
    print("XEDIT OK script=%s report=%s sha256=%s overwrite=empty" % (script.name, out, sha256_file(out)))
    if args.gate:
        problems = header_gate(text, args.file)
        for p in problems:
            print("HEADER GATE: " + p, file=sys.stderr)
        if problems:
            return 8
        print("HEADER GATE OK file=%s" % args.file)
    return 0


def cmd_gate(args) -> int:
    problems = header_gate(read_text(args.report), args.file)
    for p in problems:
        print("HEADER GATE: " + p)
    if problems:
        return 8
    print("HEADER GATE OK file=%s" % args.file)
    return 0


def cmd_check_script(args) -> int:
    bad = pas_violations(read_text(args.script))
    for b in bad:
        print("READ-ONLY RULE: " + b)
    print("SCRIPT %s %s" % (args.script, "READ-ONLY" if not bad else "WRITES"))
    return 6 if bad else 0


def build_parser() -> argparse.ArgumentParser:
    ap = argparse.ArgumentParser(prog="sktr_xedit.py")
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("run")
    p.add_argument("script")
    p.add_argument("--profile", default="SkTr-dev")
    p.add_argument("--short", action="store_true", help="short plugins.txt: Starfield.esm, SFBGS003.esm, SkipTracer.esm")
    p.add_argument("--extra", action="append", help="add a plugin to the short list")
    p.add_argument("--plugins", help="a plugins.txt to pass with -P:")
    p.add_argument("--sf1edit", default=str(dev_path("Tools", "SF1Edit", "SF1Edit64.exe")))
    p.add_argument("--mo2", default=str(dev_path("MO2", "ModOrganizer.exe")))
    p.add_argument("--launch", choices=("mo2", "direct"), default="mo2")
    p.add_argument("--data", default=str(dev_path("Stock Game", "Data")))
    p.add_argument("--overwrite", default=str(dev_path("MO2", "overwrite")))
    p.add_argument("--work", default=str(dev_path("work")))
    p.add_argument("--timeout", type=int, default=900)
    p.add_argument("--build-refs", action="store_true")
    p.add_argument("--out")
    p.add_argument("--gate", action="store_true", help="apply the header gate to the report (SkTr_Report.pas)")
    p.add_argument("--file", default="SkipTracer.esm")
    p.set_defaults(fn=cmd_run)
    p = sub.add_parser("gate"); p.add_argument("report"); p.add_argument("--file", default="SkipTracer.esm"); p.set_defaults(fn=cmd_gate)
    p = sub.add_parser("check-script"); p.add_argument("script"); p.set_defaults(fn=cmd_check_script)
    return ap


def main(argv=None) -> int:
    args = build_parser().parse_args(argv)
    try:
        return args.fn(args)
    except SafetyError as exc:
        print(str(exc), file=sys.stderr)
        return 9


if __name__ == "__main__":
    sys.exit(main())
