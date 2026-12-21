"""wp016_runs.py: WP-016 (ship state reads, gates G-03, G-05, G-21, G-22) on bor, text only (leaf-wp-016.2;
docs/parts/WP-016/bor-run.md).

Run through the venv (never a bare python3):
    .venv\\Scripts\\python.exe tests\\gates\\WP-016\\bor\\wp016_runs.py <command> ...

Commands ("run" starts the game through tools\\pc\\sktr_game.py: "PC free" only; the rest are windowless):
  shiptests  dotnet test of the ship tool (tests\\gates\\WP-016\\bor\\shiptool, synthetic masters) with the records
             generator's real output of bor\\proto passed in WP016_GENERATED_ESM; evidence\\shiptool-test.txt/.json.
  build      1. the records generator: the harness quest of SkTr_Proto_WP016.esm from bor\\proto\\records (frozen
             lock, no game data) into <dev root>\\scratch\\WP016\\gen; 2. the ship tool adds the AVIF, the two module
             copies and the three ship copies of bor\\proto\\ships.json, reading Starfield.esm and
             BlueprintShips-Starfield.esm from the game's Data folder (read-only), into <dev root>\\scratch\\WP016\\out.
             Logs evidence\\build.txt and evidence\\ships.txt; the final file's hash in
             tests\\gates\\WP-016\\proto\\SkTr_Proto_WP016.esm.sha256; the ship tool's read-back report in
             tests\\gates\\WP-016\\proto\\ships-report.json and the generator's dump in tests\\gates\\WP-016\\proto\\.
  compile    PapyrusCompiler from <dev root>\\build.config.json, never -release: the harness, imports = its folder + the
             vanilla sources only. evidence\\compile.txt, evidence\\compile.json.
  deploy     (MO2 closed) the plugin and the harness .pex into the MO2 mod SkTr-Proto-WP016 (replaced whole);
             evidence\\deploy.json. The profile's lists are not touched (the run enables the mod for its session only).
  run        one sktr_game.py session (MO2 closed, PC free): bat "coc NewAtlantisSpaceport", the mod SkTr-Proto-WP016
             and its plugin on for the session only, Papyrus logging on, user log SkTr_Harness016, done line
             SKTR|DONE|H016|; evidence\\session\\ (user log, Papyrus SkTr lines, exit.txt, localappdata records).
  status     print the evidence JSON files.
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
PROTO_DIR = HERE / "proto"
PROTO_CONFIG = PROTO_DIR / "records.config.json"
SHIPS_SPEC = PROTO_DIR / "ships.json"
HARNESS_PSC = PROTO_DIR / "SkTr_Proto016_Harness.psc"
SHIPTOOL = HERE / "shiptool"
WP_DIR = REPO / "tests" / "gates" / "WP-016"
EVIDENCE = WP_DIR / "evidence"
PROTO_REC = WP_DIR / "proto"
HASH_RECORD = PROTO_REC / "SkTr_Proto_WP016.esm.sha256"

PLUGIN = "SkTr_Proto_WP016.esm"
MOD = "SkTr-Proto-WP016"
USER_LOG = "SkTr_Harness016"
COC_CELL = "NewAtlantisSpaceport"  # exterior spaceport; coc starts and spawns proven there (WP-005, WP-021, WP-044, WP-206)
DONE_RE = r"SKTR\|DONE\|H016\|"
INI = ("Papyrus:bEnableLogging=1", "Papyrus:bEnableTrace=1", "Papyrus:bLoadDebugInformation=1",
       "General:bAlwaysActive=1", "General:bPauseOnAltTab=0")
TIMEOUT = 1500  # the harness needs about 6 minutes after the load; a stalled step shows in the user log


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
    return _common().dev_path("scratch", "WP016")


def proto_config() -> dict:
    return json.loads(PROTO_CONFIG.read_text(encoding="utf-8"))


def game_data() -> str:
    """The game's Data folder (read-only here): SKTR_GAME_DATA, else the proto config's bor.gameData."""
    return os.environ.get("SKTR_GAME_DATA") or proto_config()["bor"]["gameData"]


def dotnet_exe() -> str:
    """SKTR_DOTNET, else <bor.dotnetRoot>\\dotnet.exe when it exists, else dotnet on PATH (as run_dotnet_tests.py)."""
    if os.environ.get("SKTR_DOTNET"):
        return os.environ["SKTR_DOTNET"]
    root = proto_config().get("bor", {}).get("dotnetRoot")
    if root and (Path(root) / "dotnet.exe").is_file():
        return str(Path(root) / "dotnet.exe")
    return "dotnet"


def build_config(path: str) -> dict:
    p = Path(path) if path else _common().dev_path("build.config.json")
    if not p.is_file():
        raise SystemExit("ERROR: no build config at %s (docs/parts/WP-004/bor-run.md C2 makes it)" % p)
    return json.loads(p.read_text(encoding="utf-8-sig"))


# ------------------------------------------------------------------ pure helpers (unit-tested in the cloud)

def records_cmd(out: Path) -> list:
    return [sys.executable, str(REPO / "tools" / "records" / "sktr_records.py"), "--config", str(PROTO_CONFIG), "build",
            "--frozen", "--out", str(out), "--data", "none"]


def shiptool_cmd(dotnet: str, gen_esm: Path, out_dir: Path, data: str, report: Path) -> list:
    return [dotnet, "run", "--project", str(SHIPTOOL / "Proto016Ships" / "Proto016Ships.csproj"), "-c", "Release", "--",
            "build", "--spec", str(SHIPS_SPEC), "--in", str(gen_esm), "--out-dir", str(out_dir), "--data", data,
            "--report", str(report)]


def shiptests_cmd(dotnet: str) -> list:
    return [dotnet, "test", str(SHIPTOOL / "Proto016Ships.Tests" / "Proto016Ships.Tests.csproj"), "-c", "Release"]


def compile_args(cfg: dict, out: Path, imports: list) -> list:
    """PapyrusCompiler arguments, one script per call, never -release or -final (MASTER-PLAN 2.5, P-01)."""
    return [HARNESS_PSC.name, "-f=" + cfg["papyrusFlags"], "-i=" + ";".join(str(i) for i in imports), "-o=" + str(out)]


def game_args(out: Path, profile: str) -> list:
    args = ["run", "--id", "wp016-ships", "--profile", profile, "--user-log", USER_LOG, "--done", DONE_RE,
            "--timeout", str(TIMEOUT), "--out", str(out), "--bat-line", "coc " + COC_CELL,
            "--mod", MOD, "--plugin", PLUGIN]
    for kv in INI:
        args += ["--ini", kv]
    return args


def test_counts(text: str) -> dict:
    """dotnet test summary line: Passed!/Failed! - Failed: n, Passed: n, Skipped: n, Total: n."""
    m = re.search(r"(Passed|Failed)!\s+-\s+Failed:\s+(\d+),\s+Passed:\s+(\d+),\s+Skipped:\s+(\d+),\s+Total:\s+(\d+)", text)
    if not m:
        return {}
    return {"result": m.group(1), "failed": int(m.group(2)), "passed": int(m.group(3)), "skipped": int(m.group(4)),
            "total": int(m.group(5))}


def shiptool_sources_sha256() -> str:
    """One hash over the ship tool's sources and the spec (sorted relative paths and bytes), so evidence goes stale
    when the code or ships.json changes."""
    import hashlib
    h = hashlib.sha256()
    files = [p for p in SHIPTOOL.rglob("*") if p.is_file() and p.suffix in (".cs", ".csproj", ".json")
             and "bin" not in p.relative_to(SHIPTOOL).parts and "obj" not in p.relative_to(SHIPTOOL).parts]
    files.append(SHIPS_SPEC)
    for p in sorted(files, key=lambda q: q.relative_to(REPO).as_posix()):
        h.update(p.relative_to(REPO).as_posix().encode("utf-8") + b"\0")
        h.update(p.read_bytes().replace(b"\r\n", b"\n") + b"\0")
    return h.hexdigest()


# ------------------------------------------------------------------ commands (bor)

def run_gen(out: Path) -> subprocess.CompletedProcess:
    if out.exists():
        shutil.rmtree(out)
    return subprocess.run(records_cmd(out), cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")


def cmd_shiptests(a) -> int:
    c = _common()
    gen = c.guard_write(scratch() / "gen-test")
    g = run_gen(gen)
    if g.returncode != 0 or not (gen / PLUGIN).is_file():
        write_lf(EVIDENCE / "shiptool-test.txt", redact("GENERATOR EXIT=%d\n%s%s" % (g.returncode, g.stdout, g.stderr)))
        print("SHIPTESTS FAILED: the generator did not build the harness plugin (see shiptool-test.txt)")
        return 1
    cmd = shiptests_cmd(dotnet_exe())
    env = dict(os.environ, WP016_GENERATED_ESM=str(gen / PLUGIN), DOTNET_CLI_TELEMETRY_OPTOUT="1", DOTNET_NOLOGO="1")
    r = subprocess.run(cmd, cwd=str(SHIPTOOL), capture_output=True, text=True, encoding="utf-8", errors="replace", env=env)
    text = "COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)
    write_lf(EVIDENCE / "shiptool-test.txt", redact(text))
    counts = test_counts(r.stdout + r.stderr)
    rec = {"format": "sktr-wp016-shiptests/1", "recorded_utc": utc(), "exit": r.returncode, "counts": counts,
           "sourceSha256": shiptool_sources_sha256()}
    save_json(EVIDENCE / "shiptool-test.json", rec)
    ok = r.returncode == 0 and counts.get("failed") == 0 and counts.get("passed", 0) > 0
    print("SHIPTESTS %s %s" % ("OK" if ok else "FAILED", json.dumps(counts, sort_keys=True)))
    return 0 if ok else 1


def cmd_build(a) -> int:
    c = _common()
    gen = c.guard_write(scratch() / "gen")
    g = run_gen(gen)
    write_lf(EVIDENCE / "build.txt", redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(records_cmd(gen)), g.returncode, g.stdout, g.stderr)))
    if g.returncode != 0 or not (gen / PLUGIN).is_file():
        save_json(EVIDENCE / "build.json", {"format": "sktr-wp016-build/1", "recorded_utc": utc(), "exit": g.returncode,
                                            "stage": "generator", "sha256": "MISSING"})
        print("BUILD FAILED at the generator (see tests\\gates\\WP-016\\evidence\\build.txt)")
        return 1
    out = c.guard_write(scratch() / "out")
    if out.exists():
        shutil.rmtree(out)
    report = EVIDENCE / "ships-report.json"
    cmd = shiptool_cmd(dotnet_exe(), gen / PLUGIN, out, game_data(), report)
    env = dict(os.environ, DOTNET_CLI_TELEMETRY_OPTOUT="1", DOTNET_NOLOGO="1")
    r = subprocess.run(cmd, cwd=str(SHIPTOOL), capture_output=True, text=True, encoding="utf-8", errors="replace", env=env)
    write_lf(EVIDENCE / "ships.txt", redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
    esm = out / PLUGIN
    rec = {"format": "sktr-wp016-build/1", "recorded_utc": utc(), "exit": r.returncode, "stage": "ships",
           "generator_sha256": c.sha256_file(gen / PLUGIN), "sha256": c.sha256_file(esm) if esm.is_file() else "MISSING",
           "esm": PLUGIN, "sourceSha256": shiptool_sources_sha256()}
    save_json(EVIDENCE / "build.json", rec)
    if r.returncode != 0 or not esm.is_file():
        print("BUILD FAILED at the ship tool (see tests\\gates\\WP-016\\evidence\\ships.txt)")
        return 1
    PROTO_REC.mkdir(parents=True, exist_ok=True)
    write_lf(HASH_RECORD, "%s  %s\n" % (rec["sha256"], PLUGIN))
    if report.is_file():
        write_lf(PROTO_REC / "ships-report.json", redact(report.read_text(encoding="utf-8")))
    for name in ("dump-esm.json", "plan.json"):
        if (gen / name).is_file():
            write_lf(PROTO_REC / ("generator-" + name), redact((gen / name).read_text(encoding="utf-8")))
    print("BUILD OK %s %s" % (PLUGIN, rec["sha256"]))
    print("plugin: %s" % esm)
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
    args = compile_args(cfg, out, [PROTO_DIR] + vanilla)
    r = subprocess.run([cfg["papyrusCompiler"]] + args, cwd=str(PROTO_DIR), capture_output=True, text=True,
                       encoding="utf-8", errors="replace")
    pex = out / HARNESS_PSC.with_suffix(".pex").name
    write_lf(EVIDENCE / "compile.txt", redact("COMMAND=PapyrusCompiler.exe %s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(args), r.returncode, r.stdout, r.stderr)))
    rec = {"format": "sktr-wp016-compile/1", "recorded_utc": utc(), "release_flag": False, "exit": r.returncode,
           "script": HARNESS_PSC.name, "pex": c.sha256_file(pex) if pex.is_file() else "MISSING", "vanilla_dirs": len(vanilla)}
    save_json(EVIDENCE / "compile.json", rec)
    ok = r.returncode == 0 and pex.is_file()
    print("COMPILE OK" if ok else "COMPILE FAILED (see tests\\gates\\WP-016\\evidence\\compile.txt)")
    return 0 if ok else 1


def cmd_deploy(a, procs=None) -> int:
    c = _common()
    import sktr_mo2
    sktr_mo2.require_closed(procs)
    esm = scratch() / "out" / PLUGIN
    pex = scratch() / "pex" / HARNESS_PSC.with_suffix(".pex").name
    for f in (esm, pex):
        if not f.is_file():
            raise SystemExit("ERROR: missing %s (run build and compile first)" % f)
    recorded = HASH_RECORD.read_text(encoding="utf-8").split()[0] if HASH_RECORD.is_file() else ""
    if c.sha256_file(esm) != recorded:
        raise SystemExit("ERROR: %s does not hash to the recorded build (%s): run build again" % (esm, HASH_RECORD.name))
    mod = c.guard_write(c.dev_path("MO2", "mods", MOD))
    if mod.exists():
        shutil.rmtree(mod)
    (mod / "Scripts").mkdir(parents=True)
    shutil.copy2(esm, mod / PLUGIN)
    shutil.copy2(pex, mod / "Scripts" / pex.name)
    rec = {"format": "sktr-wp016-deploy/1", "recorded_utc": utc(), "mod": MOD,
           "files": {PLUGIN: c.sha256_file(mod / PLUGIN), "Scripts/" + pex.name: c.sha256_file(mod / "Scripts" / pex.name)}}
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
    write_lf(EVIDENCE / "run-console.txt", redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
    for p in out.rglob("*"):
        if p.is_file() and p.suffix.lower() in (".log", ".txt", ".md", ".json"):
            write_lf(p, redact(p.read_text(encoding="utf-8", errors="replace")))
    print("RUN EXIT %d (sktr_game.py; 0 = DONE seen, the game quit by itself, restore equal)" % r.returncode)
    return r.returncode


def cmd_status(a) -> int:
    for name in ("shiptool-test.json", "build.json", "compile.json", "deploy.json"):
        p = EVIDENCE / name
        print("%s: %s" % (name, p.read_text(encoding="utf-8").strip() if p.is_file() else "missing"))
    ex = EVIDENCE / "session" / "exit.txt"
    print("session exit.txt: %s" % (ex.read_text(encoding="utf-8").strip() if ex.is_file() else "missing"))
    return 0


COMMANDS = {"shiptests": cmd_shiptests, "build": cmd_build, "compile": cmd_compile, "deploy": cmd_deploy,
            "run": cmd_run, "status": cmd_status}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("shiptests")
    sub.add_parser("build")
    c = sub.add_parser("compile")
    c.add_argument("--config", help="build config (default <dev root>\\build.config.json)")
    sub.add_parser("deploy")
    r = sub.add_parser("run")
    r.add_argument("--profile", default="SkTr-dev")
    sub.add_parser("status")
    a = ap.parse_args(argv)
    return COMMANDS[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
