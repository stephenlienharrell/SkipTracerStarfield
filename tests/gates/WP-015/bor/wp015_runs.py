"""wp015_runs.py: WP-015 (ship spawning, the legendary copy, boarding, the release guard, the signature-ship lifecycle,
landing, the hail) on bor, text only (leaf-wp-015.2 and leaf-wp-015.3; docs/parts/WP-015/bor-run.md).

Run through the venv (never a bare python3):
    .venv\\Scripts\\python.exe tests\\gates\\WP-015\\bor\\wp015_runs.py <command> ...

Windowless commands (Stephen may use the PC; MO2 must be closed only for deploy):
  inspect      the ship tool (tools\\gates\\wp-015\\ships, .NET 10) reads Starfield.esm, SFBGS003.esm and
               BlueprintShips-Starfield.esm (read-only) and reports the Camulus and Razorleaf records, their blueprint
               cells and which plugin each link comes from; evidence\\inspect.json, evidence\\inspect.txt.
  build-ships  the ship tool writes plugin A (SkTr_Proto_WP015_Ships.esm) and plugin B
               (BlueprintShips-SkTr_Proto_WP015.esm) into <dev root>\\scratch\\WP015\\out; report
               evidence\\build-ships.json; hashes in tests\\gates\\WP-015\\proto\\plugins.sha256.
  build-proto  the records generator builds SkTr_Proto_WP015.esm (harness quest, keyword, hail message) from
               bor\\proto (frozen lock, no game data); evidence\\build-proto.txt; its hash in the same hash file.
  compile      PapyrusCompiler from <dev root>\\build.config.json, never -release: the harness with imports = its
               folder + the vanilla sources; evidence\\compile.txt, evidence\\compile.json.
  deploy       (MO2 closed) the three plugins and the harness .pex into the MO2 mod SkTr-Proto-WP015 (replaced whole);
               evidence\\deploy.json. The profile's lists are not touched.
  sizes        reads the measure saves (wp015-<program>-b<k>-m1..3) of soak, control and long from the profile's saves
               folder and writes evidence\\sizes.json (median per block, plan/03 save-size method).
  clean-saves  deletes this WP's own saves (names starting wp015-) from the profile's saves folder, after sizes.
  status       prints the evidence files and which sessions exist.

The game command (PC free only):
  run --program <ships|dock|guard|soak|control|g60|g61|hail|long> [--start-save NAME]
               writes the mode plugin (one Global = the program number) into the MO2 mod SkTr-Proto-WP015-Mode, then
               runs the program's sessions one after another through tools\\pc\\sktr_game.py: the first starts with
               "coc <cell>" (long: "load <--start-save>"), each later one with "load <the save the harness named in
               its DONE line>". Mods SkTr-Proto-WP015 and SkTr-Proto-WP015-Mode and the plugins SkTr_Proto_WP015.esm,
               SkTr_Proto_WP015_Ships.esm (b26: + SkTr_Proto_WP015_FullCell.esm with fullCellVariants) and
               SkTr_Proto_WP015_Mode.esm are on for each session only. The companion
               BlueprintShips-SkTr_Proto_WP015.esm is never listed: the ships program tests that it auto-activates.
               Evidence: evidence\\<program>\\session-<k>\\ (user log, Papyrus lines, exit.txt, session.json).
"""

from __future__ import annotations

import argparse
import datetime as _dt
import json
import os
import re
import shutil
import statistics
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(REPO / "tools" / "pc"))
from sktr_common import dev_path, guard_write, read_text, sha256_file, write_text_lf  # noqa: E402
import sktr_mo2  # noqa: E402

HERE = Path(__file__).resolve().parent
PROTO_DIR = HERE / "proto"
PROTO_CONFIG = PROTO_DIR / "records.config.json"
HARNESS_PSC = PROTO_DIR / "SkTr_Proto015_Harness.psc"
SHIPS_PLAN = HERE / "ships" / "ships.plan.json"
SHIP_TOOL = REPO / "tools" / "gates" / "wp-015" / "ships"
WP_DIR = REPO / "tests" / "gates" / "WP-015"
EVIDENCE = WP_DIR / "evidence"
HASHES = WP_DIR / "proto" / "plugins.sha256"

PROTO = "SkTr_Proto_WP015.esm"
SHIPS_A = "SkTr_Proto_WP015_Ships.esm"
SHIPS_B = "BlueprintShips-SkTr_Proto_WP015.esm"
SHIPS_C = "SkTr_Proto_WP015_FullCell.esm"  # b26: dev-only full-cell plugin, only with ships.plan.json fullCellVariants
MODE = "SkTr_Proto_WP015_Mode.esm"
MOD = "SkTr-Proto-WP015"
MODE_MOD = "SkTr-Proto-WP015-Mode"
USER_LOG = "SkTr_Harness015"
COC_CELL = "NewAtlantisSpaceport"  # saving and loading work there (WP-002, WP-005, WP-021, WP-206)
DONE_RE = r"SKTR\|DONE\|H015\|"
INI = ("Papyrus:bEnableLogging=1", "Papyrus:bEnableTrace=1", "Papyrus:bLoadDebugInformation=1",
       "General:bAlwaysActive=1", "General:bPauseOnAltTab=0")

# program -> (number in the harness, sessions, timeout per session in seconds)
PROGRAMS = {
    "ships": (1, 1, 1800),  # b26: four more fights (full-cell copies and the vanilla Razorleaf)
    "dock": (2, 1, 900),
    "guard": (3, 2, 1200),
    "soak": (4, 5, 2400),
    "control": (5, 5, 1800),
    "g60": (6, 20, 900),
    "g61": (7, 1, 5400),
    "hail": (8, 1, 900),
    "long": (9, 1, 2400),
}
SIZE_PROGRAMS = {"soak": range(1, 6), "control": range(1, 6), "long": range(0, 2)}
SAVE_EXT = ".sfs"


def utc() -> str:
    return _dt.datetime.now(_dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def redact(text: str) -> str:
    """The repo is public: the Windows user folder (any C:\\Users\\<name>, also with / or doubled \\) becomes
    C:\\Users\\USER, and the login name (USERNAME, 3 or more characters) as a whole word becomes USER."""
    text = re.sub(r"([A-Za-z]:(?:\\{1,2}|/)Users(?:\\{1,2}|/))([^\\/;:\s\"'<>|*?]+)",
                  lambda m: m.group(0) if m.group(2).upper() == "USER" else m.group(1) + "USER", text, flags=re.I)
    name = os.environ.get("USERNAME", "")
    if len(name) >= 3 and name.upper() != "USER":
        text = re.sub(r"(?<![A-Za-z0-9_])" + re.escape(name) + r"(?![A-Za-z0-9_])", "USER", text)
    return text


def save_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(path, json.dumps(data, indent=1, sort_keys=True) + "\n")


def scratch(*parts: str) -> Path:
    return dev_path("scratch", "WP015", *parts)


def records_config() -> dict:
    return json.loads(read_text(PROTO_CONFIG))


def game_data(a) -> str:
    return getattr(a, "data", None) or os.environ.get("SKTR_GAME_DATA") or records_config()["bor"]["gameData"]


def dotnet() -> str:
    root = os.environ.get("DOTNET_ROOT") or records_config()["bor"]["dotnetRoot"]
    exe = Path(root) / ("dotnet.exe" if os.name == "nt" else "dotnet")
    return str(exe) if exe.is_file() else "dotnet"


def ship_tool_cmd(command: str, *args: str) -> list:
    return [dotnet(), "run", "--project", str(SHIP_TOOL), "-c", "Release", "--", command, "--plan", str(SHIPS_PLAN), *args]


def records_cmd(out: Path) -> list:
    return [sys.executable, str(REPO / "tools" / "records" / "sktr_records.py"), "--config", str(PROTO_CONFIG), "build",
            "--frozen", "--out", str(out), "--data", "none"]


def compile_args(cfg: dict, out: Path, imports: list) -> list:
    """PapyrusCompiler arguments, one script per call, never -release (MASTER-PLAN 2.5)."""
    return [HARNESS_PSC.name, "-f=" + cfg["papyrusFlags"], "-i=" + ";".join(str(i) for i in imports), "-o=" + str(out)]


def full_cell(plan: dict | None = None) -> bool:
    """b26: ships.plan.json "fullCellVariants": true adds the dev-only plugin C (SkTr_Proto_WP015_FullCell.esm)."""
    plan = plan if plan is not None else json.loads(read_text(SHIPS_PLAN))
    return plan.get("fullCellVariants") is True and "C" in plan.get("plugins", {})


def ship_files(plan: dict | None = None) -> list:
    """The ship plugins the build writes: A and B, plus C with fullCellVariants."""
    return [SHIPS_A, SHIPS_B] + ([SHIPS_C] if full_cell(plan) else [])


def session_plugins(plan: dict | None = None) -> list:
    """The plugins listed for every session: never the companion (the ships program tests its auto-activation);
    b26: plugin C (a plain medium master) with fullCellVariants."""
    return [PROTO, SHIPS_A] + ([SHIPS_C] if full_cell(plan) else []) + [MODE]


def first_bat_line(program: str, start_save: str | None) -> str:
    if program == "long":
        if not start_save:
            raise SystemExit("ERROR: run --program long needs --start-save <the LONG save of WP-009a>")
        return "load " + start_save
    return "coc " + COC_CELL


def game_args(out: Path, profile: str, program: str, k: int, bat_line: str) -> list:
    _, _, timeout = PROGRAMS[program]
    args = ["run", "--id", "wp015-%s-%d" % (program, k), "--profile", profile, "--user-log", USER_LOG, "--done", DONE_RE,
            "--timeout", str(timeout), "--out", str(out), "--bat-line", bat_line,
            "--mod", MOD, "--mod", MODE_MOD]
    for p in session_plugins():
        args += ["--plugin", p]
    for kv in INI:
        args += ["--ini", kv]
    return args


def next_save(user_log_text: str, program: str) -> str | None:
    """The save the harness named in its DONE line for this program ("end" or no DONE line: None)."""
    found = None
    for m in re.finditer(r"SKTR\|DONE\|H015\|program=(\S+) session=(\d+) next=(\S+)", user_log_text):
        if m.group(1).lower() == program.lower():  # the game may print a word in another case
            found = m.group(3)
    if found is None or found.lower() == "end":
        return None
    # b23 (bor): the save named "wp015-control-next1" came back as "wp015-Control-next1" (the game folds a literal to the case
    # it met first); Windows loads it either way, and the session check wants the lower-case name
    return found.lower() if found.lower().startswith("wp015-") else found


def run_capture(cmd: list, log: Path, cwd: Path = REPO) -> int:
    r = subprocess.run(cmd, cwd=str(cwd), capture_output=True, text=True, encoding="utf-8", errors="replace")
    write_text_lf(log, redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline([str(c) for c in cmd]), r.returncode, r.stdout, r.stderr)))
    return r.returncode


def record_hash(name: str, digest: str) -> None:
    rows = {}
    if HASHES.is_file():
        for line in read_text(HASHES).splitlines():
            parts = line.split()
            if len(parts) == 2:
                rows[parts[1]] = parts[0]
    rows[name] = digest
    HASHES.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(HASHES, "".join("%s  %s\n" % (rows[k], k) for k in sorted(rows)))


def recorded_hash(name: str) -> str:
    if not HASHES.is_file():
        return ""
    for line in read_text(HASHES).splitlines():
        parts = line.split()
        if len(parts) == 2 and parts[1] == name:
            return parts[0]
    return ""


# ------------------------------------------------------------------ commands

def cmd_inspect(a) -> int:
    out = EVIDENCE / "inspect.json"
    rc = run_capture(ship_tool_cmd("inspect", "--data", game_data(a), "--out", str(out)), EVIDENCE / "inspect.txt")
    if out.is_file():
        write_text_lf(out, redact(read_text(out)))
    print("INSPECT EXIT %d (evidence\\inspect.json, inspect.txt)" % rc)
    return rc


def cmd_build_ships(a) -> int:
    out = guard_write(scratch("out"))
    out.mkdir(parents=True, exist_ok=True)
    for f in (SHIPS_A, SHIPS_B, SHIPS_C):
        if (out / f).exists():
            (out / f).unlink()
    report = EVIDENCE / "build-ships.json"
    rc = run_capture(ship_tool_cmd("build", "--data", game_data(a), "--out-dir", str(out), "--report", str(report),
                                   "--source", a.source), EVIDENCE / "build-ships.txt")
    if report.is_file():
        write_text_lf(report, redact(read_text(report)))
    ok = rc == 0 and all((out / f).is_file() for f in ship_files())
    if ok:
        for f in ship_files():
            record_hash(f, sha256_file(out / f))
    print("BUILD SHIPS %s (evidence\\build-ships.json)" % ("OK" if ok else "FAILED exit %d" % rc))
    return 0 if ok else 1


def cmd_build_proto(a) -> int:
    work = guard_write(scratch("proto"))
    if work.exists():
        shutil.rmtree(work)
    rc = run_capture(records_cmd(work), EVIDENCE / "build-proto.txt")
    esm = work / PROTO
    if rc != 0 or not esm.is_file():
        print("BUILD PROTO FAILED (see tests\\gates\\WP-015\\evidence\\build-proto.txt)")
        return 1
    out = guard_write(scratch("out"))
    out.mkdir(parents=True, exist_ok=True)
    shutil.copy2(esm, out / PROTO)
    record_hash(PROTO, sha256_file(out / PROTO))
    print("BUILD PROTO OK %s %s" % (PROTO, recorded_hash(PROTO)))
    return 0


def build_config(path: str | None) -> dict:
    p = Path(path) if path else dev_path("build.config.json")
    if not p.is_file():
        raise SystemExit("ERROR: no build config at %s (docs/parts/WP-004/bor-run.md C2 makes it)" % p)
    return json.loads(read_text(p))


def cmd_compile(a) -> int:
    cfg = build_config(a.config)
    vanilla = [Path(v) for v in cfg.get("vanillaSourceDirs", [])]
    if not vanilla:
        raise SystemExit("ERROR: build config has no vanillaSourceDirs")
    out = guard_write(scratch("pex"))
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    args = compile_args(cfg, out, [PROTO_DIR] + vanilla)
    r = subprocess.run([cfg["papyrusCompiler"]] + args, cwd=str(PROTO_DIR), capture_output=True, text=True,
                       encoding="utf-8", errors="replace")
    pex = out / HARNESS_PSC.with_suffix(".pex").name
    write_text_lf(EVIDENCE / "compile.txt", redact("COMMAND=PapyrusCompiler.exe %s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(args), r.returncode, r.stdout, r.stderr)))
    rec = {"format": "sktr-wp015-compile/1", "recorded_utc": utc(), "release_flag": False, "exit": r.returncode,
           "script": HARNESS_PSC.name, "pex": sha256_file(pex) if pex.is_file() else "MISSING", "vanilla_dirs": len(vanilla)}
    save_json(EVIDENCE / "compile.json", rec)
    ok = r.returncode == 0 and pex.is_file()
    print("COMPILE OK" if ok else "COMPILE FAILED (see tests\\gates\\WP-015\\evidence\\compile.txt)")
    return 0 if ok else 1


def cmd_deploy(a, procs=None) -> int:
    sktr_mo2.require_closed(procs)
    out = scratch("out")
    pex = scratch("pex") / HARNESS_PSC.with_suffix(".pex").name
    files = [out / PROTO] + [out / f for f in ship_files()]
    for f in files + [pex]:
        if not f.is_file():
            raise SystemExit("ERROR: missing %s (run build-proto, build-ships and compile first)" % f)
    for f in files:
        if sha256_file(f) != recorded_hash(f.name):
            raise SystemExit("ERROR: %s does not hash to the recorded build (%s): build again" % (f, HASHES.name))
    mod = guard_write(dev_path("MO2", "mods", MOD))
    if mod.exists():
        shutil.rmtree(mod)
    (mod / "Scripts").mkdir(parents=True)
    for f in files:
        shutil.copy2(f, mod / f.name)
    shutil.copy2(pex, mod / "Scripts" / pex.name)
    rec = {"format": "sktr-wp015-deploy/1", "recorded_utc": utc(), "mod": MOD,
           "files": {**{f.name: sha256_file(mod / f.name) for f in files}, "Scripts/" + pex.name: sha256_file(mod / "Scripts" / pex.name)}}
    save_json(EVIDENCE / "deploy.json", rec)
    print("DEPLOY OK %s" % MOD)
    return 0


def write_mode(program: str, procs=None) -> Path:
    """The mode plugin for this program, into its own MO2 mod (replaced whole); MO2 must be closed."""
    sktr_mo2.require_closed(procs)
    number = PROGRAMS[program][0]
    work = guard_write(scratch("mode-%s" % program))
    if work.exists():
        shutil.rmtree(work)
    rc = run_capture(ship_tool_cmd("mode", "--value", str(number), "--out", str(work)), EVIDENCE / program / "mode.txt")
    if rc != 0 or not (work / MODE).is_file():
        raise SystemExit("ERROR: the mode plugin was not written (evidence\\%s\\mode.txt)" % program)
    mod = guard_write(dev_path("MO2", "mods", MODE_MOD))
    if mod.exists():
        shutil.rmtree(mod)
    mod.mkdir(parents=True)
    shutil.copy2(work / MODE, mod / MODE)
    return mod / MODE


def cmd_run(a) -> int:
    program = a.program
    number, sessions, _ = PROGRAMS[program]
    pdir = EVIDENCE / program
    if pdir.exists():
        shutil.rmtree(pdir)
    pdir.mkdir(parents=True)
    mode = write_mode(program)
    bat = first_bat_line(program, a.start_save)
    for k in range(1, sessions + 1):
        out = pdir / ("session-%d" % k)
        out.mkdir(parents=True)
        cmd = [sys.executable, str(REPO / "tools" / "pc" / "sktr_game.py")] + game_args(out, a.profile, program, k, bat)
        r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
        write_text_lf(out / "run-console.txt", redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
        for p in out.rglob("*"):
            if p.is_file() and p.suffix.lower() in (".log", ".txt", ".md", ".json"):
                write_text_lf(p, redact(read_text(p)))
        logs = [] if (out / (USER_LOG + ".user.log")).is_file() else [p for p in out.glob(USER_LOG + "*.log") if "before-run" not in p.name]
        if logs and logs[0].name != USER_LOG + ".user.log":
            logs[0].rename(out / (USER_LOG + ".user.log"))
        log_path = out / (USER_LOG + ".user.log")
        text = read_text(log_path) if log_path.is_file() else ""
        save_json(out / "session.json", {"format": "sktr-wp015-session/1", "program": program, "number": number, "session": k,
                                         "bat": bat, "plugins": session_plugins(), "mods": [MOD, MODE_MOD],
                                         "mode_sha256": sha256_file(mode), "exit": r.returncode, "recorded_utc": utc()})
        print("SESSION %s %d/%d EXIT %d" % (program, k, sessions, r.returncode))
        nxt = next_save(text, program)
        if k < sessions:
            if r.returncode not in (0, 1) or not nxt:
                print("RUN STOPPED %s after session %d (exit %d, next save %s)" % (program, k, r.returncode, nxt))
                return 1
            bat = "load " + nxt
    print("RUN DONE %s sessions=%d" % (program, sessions))
    return 0


def saves_dir(profile: str) -> Path:
    return dev_path("MO2", "profiles", profile, "saves")


def find_save(folder: Path, name: str) -> Path | None:
    """The newest save file whose name holds the requested name (the game may prefix or suffix it)."""
    hits = [p for p in folder.glob("*" + SAVE_EXT) if name.lower() in p.stem.lower()]
    exact = [p for p in hits if p.stem.lower() == name.lower()]
    pick = exact or hits
    return max(pick, key=lambda p: p.stat().st_mtime) if pick else None


def size_table(folder: Path, programs=SIZE_PROGRAMS) -> dict:
    table = {"format": "sktr-wp015-sizes/1", "recorded_utc": utc(), "method": "plan/03: 60 s idle, three saves, median"}
    for program, blocks in programs.items():
        rows = {}
        for b in blocks:
            names = ["wp015-%s-b%d-m%d" % (program, b, i) for i in (1, 2, 3)]
            files = [find_save(folder, n) for n in names]
            if not all(files):
                continue
            sizes = [f.stat().st_size for f in files]
            rows["b%d" % b] = {"saves": [f.name for f in files], "sizes": sizes, "median": int(statistics.median(sizes))}
        if rows:
            table[program] = rows
    return table


def cmd_sizes(a) -> int:
    table = size_table(saves_dir(a.profile))
    save_json(EVIDENCE / "sizes.json", table)
    print("SIZES %s" % " ".join("%s=%d" % (p, len(v)) for p, v in table.items() if isinstance(v, dict)))
    return 0


def cmd_clean_saves(a) -> int:
    folder = guard_write(saves_dir(a.profile))
    gone = [p for p in folder.glob("wp015-*") if p.is_file()]
    for p in gone:
        p.unlink()
    print("CLEAN SAVES removed=%d (only wp015-* in %s)" % (len(gone), folder.name))
    return 0


def cmd_status(a) -> int:
    for name in ("build-ships.json", "compile.json", "deploy.json", "sizes.json"):
        print("%s: %s" % (name, "present" if (EVIDENCE / name).is_file() else "missing"))
    for program in PROGRAMS:
        d = EVIDENCE / program
        n = len(list(d.glob("session-*"))) if d.is_dir() else 0
        print("%s: %d/%d sessions" % (program, n, PROGRAMS[program][1]))
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ("inspect", "build-ships"):
        p = sub.add_parser(name)
        p.add_argument("--data", help="game Data folder (default: SKTR_GAME_DATA or the proto config's bor.gameData)")
        if name == "build-ships":
            p.add_argument("--source", default="winner", choices=("winner", "base"))
    sub.add_parser("build-proto")
    c = sub.add_parser("compile")
    c.add_argument("--config", help="build config (default <dev root>\\build.config.json)")
    sub.add_parser("deploy")
    r = sub.add_parser("run")
    r.add_argument("--program", required=True, choices=sorted(PROGRAMS))
    r.add_argument("--profile", default="SkTr-dev")
    r.add_argument("--start-save", help="long only: the LONG save (WP-009a) to start from")
    for name in ("sizes", "clean-saves", "status"):
        p = sub.add_parser(name)
        p.add_argument("--profile", default="SkTr-dev")
    a = ap.parse_args(argv)
    fn = {"inspect": cmd_inspect, "build-ships": cmd_build_ships, "build-proto": cmd_build_proto, "compile": cmd_compile,
          "deploy": cmd_deploy, "run": cmd_run, "sizes": cmd_sizes, "clean-saves": cmd_clean_saves, "status": cmd_status}[a.cmd]
    return fn(a)


if __name__ == "__main__":
    sys.exit(main())
