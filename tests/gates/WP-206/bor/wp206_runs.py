"""wp206_runs.py: WP-206 (generated quests with several reference aliases) on bor, text only (leaf-wp-206.2;
docs/parts/WP-206/bor-run.md).

Run through the venv (never a bare python3):
    .venv\\Scripts\\python.exe tests\\gates\\WP-206\\bor\\wp206_runs.py <command> ...

Commands ("run" starts the game through tools\\pc\\sktr_game.py: "PC free" only; the rest are windowless):
  build    the test plugin SkTr_Proto_WP206.esm from bor\\proto\\records (frozen lock, no game data) with the records
           generator (tools\\records\\sktr_records.py build: plan, write, dump, verify, esm, dump, verify, header) into
           <dev root>\\scratch\\WP206\\out; log evidence\\build.txt; the built file's hash in
           tests\\gates\\WP-206\\proto\\SkTr_Proto_WP206.esm.sha256 and evidence\\build.json.
  compile  PapyrusCompiler from <dev root>\\build.config.json, never -release: the harness script with imports = its
           folder + the vanilla sources only (vanilla types only). Log evidence\\compile.txt, evidence\\compile.json.
  deploy   (MO2 closed) the plugin and the harness .pex into the MO2 mod SkTr-Proto-WP206 (replaced whole);
           evidence\\deploy.json. The profile's lists are not touched (the run enables the mod for its session only).
  run      one sktr_game.py session (MO2 closed): bat "coc NewAtlantisSpaceport", the mod SkTr-Proto-WP206 and its
           plugin on for the session only, Papyrus logging on, user log SkTr_Harness206, done line SKTR|DONE|H206|;
           evidence\\session\\ (user log, Papyrus SkTr lines, exit.txt, localappdata records).
  status   print the evidence JSON files.
"""

from __future__ import annotations

import argparse
import datetime as _dt
import json
import os
import re
import shutil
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
HARNESS_PSC = PROTO_DIR / "SkTr_Proto206_Harness.psc"
WP_DIR = REPO / "tests" / "gates" / "WP-206"
EVIDENCE = WP_DIR / "evidence"
HASH_RECORD = WP_DIR / "proto" / "SkTr_Proto_WP206.esm.sha256"

PLUGIN = "SkTr_Proto_WP206.esm"
MOD = "SkTr-Proto-WP206"
USER_LOG = "SkTr_Harness206"
COC_CELL = "NewAtlantisSpaceport"  # saving and loading work there (WP-002, WP-005, WP-021)
DONE_RE = r"SKTR\|DONE\|H206\|"
INI = ("Papyrus:bEnableLogging=1", "Papyrus:bEnableTrace=1", "Papyrus:bLoadDebugInformation=1",
       "General:bAlwaysActive=1", "General:bPauseOnAltTab=0")
TIMEOUT = 900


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


def scratch() -> Path:
    return dev_path("scratch", "WP206")


def build_config(path: str) -> dict:
    p = Path(path) if path else dev_path("build.config.json")
    if not p.is_file():
        raise SystemExit("ERROR: no build config at %s (docs/parts/WP-004/bor-run.md C2 makes it)" % p)
    return json.loads(read_text(p))


def records_cmd(out: Path) -> list:
    return [sys.executable, str(REPO / "tools" / "records" / "sktr_records.py"), "--config", str(PROTO_CONFIG), "build",
            "--frozen", "--out", str(out), "--data", "none"]


def compile_args(cfg: dict, out: Path, imports: list) -> list:
    """PapyrusCompiler arguments, one script per call, never -release (MASTER-PLAN 2.5)."""
    return [HARNESS_PSC.name, "-f=" + cfg["papyrusFlags"], "-i=" + ";".join(str(i) for i in imports), "-o=" + str(out)]


def game_args(out: Path, profile: str) -> list:
    args = ["run", "--id", "wp206-aliases", "--profile", profile, "--user-log", USER_LOG, "--done", DONE_RE,
            "--timeout", str(TIMEOUT), "--out", str(out), "--bat-line", "coc " + COC_CELL,
            "--mod", MOD, "--plugin", PLUGIN]
    for kv in INI:
        args += ["--ini", kv]
    return args


def cmd_build(a) -> int:
    out = guard_write(scratch() / "out")
    if out.exists():
        shutil.rmtree(out)
    cmd = records_cmd(out)
    r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
    write_text_lf(EVIDENCE / "build.txt", redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
    esm = out / PLUGIN
    rec = {"format": "sktr-wp206-build/1", "recorded_utc": utc(), "exit": r.returncode,
           "sha256": sha256_file(esm) if esm.is_file() else "MISSING", "esm": PLUGIN}
    save_json(EVIDENCE / "build.json", rec)
    if r.returncode != 0 or not esm.is_file():
        print("BUILD FAILED (see tests\\gates\\WP-206\\evidence\\build.txt)")
        return 1
    HASH_RECORD.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(HASH_RECORD, "%s  %s\n" % (rec["sha256"], PLUGIN))
    print("BUILD OK %s %s" % (PLUGIN, rec["sha256"]))
    print("plugin: %s" % esm)
    return 0


def cmd_compile(a) -> int:
    cfg = build_config(a.config)
    vanilla = [Path(v) for v in cfg.get("vanillaSourceDirs", [])]
    if not vanilla:
        raise SystemExit("ERROR: build config has no vanillaSourceDirs")
    out = guard_write(scratch() / "pex")
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    args = compile_args(cfg, out, [PROTO_DIR] + vanilla)
    r = subprocess.run([cfg["papyrusCompiler"]] + args, cwd=str(PROTO_DIR), capture_output=True, text=True,
                       encoding="utf-8", errors="replace")
    pex = out / HARNESS_PSC.with_suffix(".pex").name
    write_text_lf(EVIDENCE / "compile.txt", redact("COMMAND=PapyrusCompiler.exe %s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(args), r.returncode, r.stdout, r.stderr)))
    rec = {"format": "sktr-wp206-compile/1", "recorded_utc": utc(), "release_flag": False, "exit": r.returncode,
           "script": HARNESS_PSC.name, "pex": sha256_file(pex) if pex.is_file() else "MISSING", "vanilla_dirs": len(vanilla)}
    save_json(EVIDENCE / "compile.json", rec)
    ok = r.returncode == 0 and pex.is_file()
    print("COMPILE OK" if ok else "COMPILE FAILED (see tests\\gates\\WP-206\\evidence\\compile.txt)")
    return 0 if ok else 1


def cmd_deploy(a, procs=None) -> int:
    sktr_mo2.require_closed(procs)
    esm = scratch() / "out" / PLUGIN
    pex = scratch() / "pex" / HARNESS_PSC.with_suffix(".pex").name
    for f in (esm, pex):
        if not f.is_file():
            raise SystemExit("ERROR: missing %s (run build and compile first)" % f)
    recorded = read_text(HASH_RECORD).split()[0] if HASH_RECORD.is_file() else ""
    if sha256_file(esm) != recorded:
        raise SystemExit("ERROR: %s does not hash to the recorded build (%s): run build again" % (esm, HASH_RECORD.name))
    mod = guard_write(dev_path("MO2", "mods", MOD))
    if mod.exists():
        shutil.rmtree(mod)
    (mod / "Scripts").mkdir(parents=True)
    shutil.copy2(esm, mod / PLUGIN)
    shutil.copy2(pex, mod / "Scripts" / pex.name)
    rec = {"format": "sktr-wp206-deploy/1", "recorded_utc": utc(), "mod": MOD,
           "files": {PLUGIN: sha256_file(mod / PLUGIN), "Scripts/" + pex.name: sha256_file(mod / "Scripts" / pex.name)}}
    save_json(EVIDENCE / "deploy.json", rec)
    print("DEPLOY OK %s" % MOD)
    return 0


def cmd_run(a) -> int:
    out = EVIDENCE / "session"
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    cmd = [sys.executable, str(REPO / "tools" / "pc" / "sktr_game.py")] + game_args(out, a.profile)
    r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
    write_text_lf(EVIDENCE / "run-console.txt", redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
    for p in out.rglob("*"):
        if p.is_file() and p.suffix.lower() in (".log", ".txt", ".md", ".json"):
            write_text_lf(p, redact(read_text(p)))
    print("RUN EXIT %d (sktr_game.py; 0 = DONE seen, the game quit by itself, restore equal)" % r.returncode)
    return r.returncode


def cmd_status(a) -> int:
    for name in ("build.json", "compile.json", "deploy.json"):
        p = EVIDENCE / name
        print("%s: %s" % (name, read_text(p).strip() if p.is_file() else "missing"))
    ex = EVIDENCE / "session" / "exit.txt"
    print("session exit.txt: %s" % (read_text(ex).strip() if ex.is_file() else "missing"))
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("build")
    c = sub.add_parser("compile")
    c.add_argument("--config", help="build config (default <dev root>\\build.config.json)")
    sub.add_parser("deploy")
    r = sub.add_parser("run")
    r.add_argument("--profile", default="SkTr-dev")
    sub.add_parser("status")
    a = ap.parse_args(argv)
    return {"build": cmd_build, "compile": cmd_compile, "deploy": cmd_deploy, "run": cmd_run, "status": cmd_status}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
