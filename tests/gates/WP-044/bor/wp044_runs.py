"""wp044_runs.py: WP-044 (hunter factions, grunt templates tiers 1-2, GruntSlots) on bor, text only (leaf-wp-044.2;
docs/parts/WP-044/bor-run.md).

Run through the venv (never a bare python3):
    .venv\\Scripts\\python.exe tests\\gates\\WP-044\\bor\\wp044_runs.py <command> ...

The real plugin and the real scripts come from tools\\build.ps1 (generator -> PapyrusCompiler -> checks -> Archive2 ->
package; bor-run.md A3). This runner adds only the test side and the session:
  build    the harness plugin SkTr_Harness044.esm from bor\\harness\\records (its own frozen lock, no game data) with
           the records generator into <dev root>\\scratch\\WP044\\out; evidence\\build.txt, evidence\\build.json.
  compile  PapyrusCompiler from <dev root>\\build.config.json, never -release: the harness script, imports = its folder
           + scripts\\Source (it casts to SkTr:Encounters:GruntSlots) + the vanilla sources. evidence\\compile.txt/.json.
  deploy   (MO2 closed) from the build.ps1 package folder (--package; default the newest <workDir>\\dev-*\\package):
           SkipTracer.esm and every "SkipTracer - *.ba2" into the MO2 mod SkipTracer-work, whose loose Scripts\\
           folder is removed (so the game reads the archived .pex, not an older loose copy); the harness plugin and
           .pex into the MO2 mod SkTr-Harness044 (replaced whole). evidence\\deploy.json.
  run      one sktr_game.py session (MO2 closed, PC free): bat "coc NewAtlantisSpaceport", the mods SkipTracer-work
           and SkTr-Harness044 and their plugins on for the session only, Papyrus logging on, user log
           SkTr_Harness044, done line SKTR|DONE|H044|. The harness spawns tier 1 and tier 2 grunts into the four
           alias slots of SkTr_Test_GruntSlots, logs them, cleans up and logs that they are gone.
           evidence\\session\\ (user log, Papyrus SkTr lines, exit.txt).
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

HERE = Path(__file__).resolve().parent
HARNESS_DIR = HERE / "harness"
HARNESS_CONFIG = HARNESS_DIR / "records.config.json"
HARNESS_PSC = HARNESS_DIR / "SkTr_Harness044.psc"
WP_DIR = REPO / "tests" / "gates" / "WP-044"
EVIDENCE = WP_DIR / "evidence"

CORE_PLUGIN = "SkipTracer.esm"
CORE_MOD = "SkipTracer-work"  # WP-004's work mod (build.config esmSource)
HARNESS_PLUGIN = "SkTr_Harness044.esm"
HARNESS_MOD = "SkTr-Harness044"
ARCHIVE_RE = re.compile(r"^SkipTracer - .+\.ba2$", re.I)
USER_LOG = "SkTr_Harness044"
COC_CELL = "NewAtlantisSpaceport"  # an interior that loads fast and allows spawns (WP-002, WP-005, WP-206)
DONE_RE = r"SKTR\|DONE\|H044\|"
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


def _common():
    import sktr_common  # bor only (Windows paths); imported late so the cloud unit tests need none of it
    return sktr_common


def save_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes((json.dumps(data, indent=1, sort_keys=True) + "\n").encode("utf-8"))


def write_lf(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(text.replace("\r\n", "\n").encode("utf-8"))


def scratch() -> Path:
    return _common().dev_path("scratch", "WP044")


def build_config(path: str) -> dict:
    p = Path(path) if path else _common().dev_path("build.config.json")
    if not p.is_file():
        raise SystemExit("ERROR: no build config at %s (docs/parts/WP-004/bor-run.md C2 makes it)" % p)
    return json.loads(p.read_text(encoding="utf-8-sig"))


# ------------------------------------------------------------------ pure helpers (unit-tested in the cloud)

def records_cmd(out: Path) -> list:
    return [sys.executable, str(REPO / "tools" / "records" / "sktr_records.py"), "--config", str(HARNESS_CONFIG), "build",
            "--frozen", "--out", str(out), "--data", "none"]


def compile_args(cfg: dict, out: Path, imports: list) -> list:
    """PapyrusCompiler arguments, one script per call, never -release or -final (MASTER-PLAN 2.5, P-01)."""
    return [HARNESS_PSC.name, "-f=" + cfg["papyrusFlags"], "-i=" + ";".join(str(i) for i in imports), "-o=" + str(out)]


def game_args(out: Path, profile: str) -> list:
    args = ["run", "--id", "wp044-grunts", "--profile", profile, "--user-log", USER_LOG, "--done", DONE_RE,
            "--timeout", str(TIMEOUT), "--out", str(out), "--bat-line", "coc " + COC_CELL,
            "--mod", CORE_MOD, "--mod", HARNESS_MOD, "--plugin", CORE_PLUGIN, "--plugin", HARNESS_PLUGIN]
    for kv in INI:
        args += ["--ini", kv]
    return args


def pick_package(work_dir: Path) -> Path:
    """The newest build.ps1 dev package: <workDir>\\dev-<sha7>[-dirty]\\package holding SkipTracer.esm."""
    found = [p / "package" for p in work_dir.glob("dev-*") if (p / "package" / CORE_PLUGIN).is_file()]
    if not found:
        raise SystemExit("ERROR: no %s\\dev-*\\package with %s (run tools\\build.ps1 -SkipXEdit first)" % (work_dir, CORE_PLUGIN))
    return max(found, key=lambda p: (p / CORE_PLUGIN).stat().st_mtime)


def package_files(package: Path) -> list:
    """What deploy copies from a package: the plugin and its archives (names checked, no other file)."""
    names = [CORE_PLUGIN] + sorted(p.name for p in package.iterdir() if p.is_file() and ARCHIVE_RE.match(p.name))
    if not (package / CORE_PLUGIN).is_file():
        raise SystemExit("ERROR: %s has no %s" % (package, CORE_PLUGIN))
    if not any(n.lower() == "skiptracer - main.ba2" for n in names):
        raise SystemExit("ERROR: %s has no SkipTracer - Main.ba2 (the scripts archive)" % package)
    return names


# ------------------------------------------------------------------ commands (bor)

def cmd_build(a) -> int:
    c = _common()
    out = c.guard_write(scratch() / "out")
    if out.exists():
        shutil.rmtree(out)
    cmd = records_cmd(out)
    r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
    write_lf(EVIDENCE / "build.txt", redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
    esm = out / HARNESS_PLUGIN
    rec = {"format": "sktr-wp044-build/1", "recorded_utc": utc(), "exit": r.returncode,
           "sha256": c.sha256_file(esm) if esm.is_file() else "MISSING", "esm": HARNESS_PLUGIN}
    save_json(EVIDENCE / "build.json", rec)
    if r.returncode != 0 or not esm.is_file():
        print("BUILD FAILED (see tests\\gates\\WP-044\\evidence\\build.txt)")
        return 1
    print("BUILD OK %s %s" % (HARNESS_PLUGIN, rec["sha256"]))
    return 0


def cmd_compile(a) -> int:
    c = _common()
    cfg = build_config(a.config)
    vanilla = [Path(v) for v in cfg.get("vanillaSourceDirs", [])]
    if not vanilla:
        raise SystemExit("ERROR: build config has no vanillaSourceDirs")
    out = c.guard_write(scratch() / "pex")
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    args = compile_args(cfg, out, [HARNESS_DIR, REPO / "scripts" / "Source"] + vanilla)
    r = subprocess.run([cfg["papyrusCompiler"]] + args, cwd=str(HARNESS_DIR), capture_output=True, text=True,
                       encoding="utf-8", errors="replace")
    pex = out / HARNESS_PSC.with_suffix(".pex").name
    write_lf(EVIDENCE / "compile.txt", redact("COMMAND=PapyrusCompiler.exe %s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(args), r.returncode, r.stdout, r.stderr)))
    rec = {"format": "sktr-wp044-compile/1", "recorded_utc": utc(), "release_flag": False, "exit": r.returncode,
           "script": HARNESS_PSC.name, "pex": c.sha256_file(pex) if pex.is_file() else "MISSING", "vanilla_dirs": len(vanilla)}
    save_json(EVIDENCE / "compile.json", rec)
    ok = r.returncode == 0 and pex.is_file()
    print("COMPILE OK" if ok else "COMPILE FAILED (see tests\\gates\\WP-044\\evidence\\compile.txt)")
    return 0 if ok else 1


def cmd_deploy(a, procs=None) -> int:
    c = _common()
    import sktr_mo2
    sktr_mo2.require_closed(procs)
    package = Path(a.package) if a.package else pick_package(Path(build_config(a.config)["workDir"]))
    names = package_files(package)
    esm = scratch() / "out" / HARNESS_PLUGIN
    pex = scratch() / "pex" / HARNESS_PSC.with_suffix(".pex").name
    for f in (esm, pex):
        if not f.is_file():
            raise SystemExit("ERROR: missing %s (run build and compile first)" % f)
    core = c.guard_write(c.dev_path("MO2", "mods", CORE_MOD))
    core.mkdir(parents=True, exist_ok=True)
    if (core / "Scripts").exists():  # loose .pex would win over the archive: the session must test the archive
        shutil.rmtree(core / "Scripts")
    for old in core.iterdir():
        if old.is_file() and ARCHIVE_RE.match(old.name):
            old.unlink()
    files = {}
    for n in names:
        shutil.copy2(package / n, core / n)
        files[CORE_MOD + "/" + n] = c.sha256_file(core / n)
    harness = c.guard_write(c.dev_path("MO2", "mods", HARNESS_MOD))
    if harness.exists():
        shutil.rmtree(harness)
    (harness / "Scripts").mkdir(parents=True)
    shutil.copy2(esm, harness / HARNESS_PLUGIN)
    shutil.copy2(pex, harness / "Scripts" / pex.name)
    files[HARNESS_MOD + "/" + HARNESS_PLUGIN] = c.sha256_file(harness / HARNESS_PLUGIN)
    files[HARNESS_MOD + "/Scripts/" + pex.name] = c.sha256_file(harness / "Scripts" / pex.name)
    rec = {"format": "sktr-wp044-deploy/1", "recorded_utc": utc(), "package": package.parent.name,
           "loose_scripts_in_core": (core / "Scripts").exists(), "files": files}
    save_json(EVIDENCE / "deploy.json", rec)
    print("DEPLOY OK %s (%s) + %s" % (CORE_MOD, ", ".join(names), HARNESS_MOD))
    return 0


def cmd_run(a) -> int:
    out = EVIDENCE / "session"
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    cmd = [sys.executable, str(REPO / "tools" / "pc" / "sktr_game.py")] + game_args(out, a.profile)
    r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
    write_lf(EVIDENCE / "run-console.txt", redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
    for p in out.rglob("*"):
        if p.is_file() and p.suffix.lower() in (".log", ".txt", ".md", ".json"):
            write_lf(p, redact(p.read_text(encoding="utf-8", errors="replace")))
    print("RUN EXIT %d (sktr_game.py; 0 = DONE seen, the game quit by itself, restore equal)" % r.returncode)
    return r.returncode


def cmd_status(a) -> int:
    for name in ("build.json", "compile.json", "deploy.json"):
        p = EVIDENCE / name
        print("%s: %s" % (name, p.read_text(encoding="utf-8").strip() if p.is_file() else "missing"))
    ex = EVIDENCE / "session" / "exit.txt"
    print("session exit.txt: %s" % (ex.read_text(encoding="utf-8").strip() if ex.is_file() else "missing"))
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("build")
    c = sub.add_parser("compile")
    c.add_argument("--config", help="build config (default <dev root>\\build.config.json)")
    d = sub.add_parser("deploy")
    d.add_argument("--package", help="build.ps1 package folder (default the newest <workDir>\\dev-*\\package)")
    d.add_argument("--config", help="build config (default <dev root>\\build.config.json)")
    r = sub.add_parser("run")
    r.add_argument("--profile", default="SkTr-dev")
    sub.add_parser("status")
    a = ap.parse_args(argv)
    return {"build": cmd_build, "compile": cmd_compile, "deploy": cmd_deploy, "run": cmd_run, "status": cmd_status}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
