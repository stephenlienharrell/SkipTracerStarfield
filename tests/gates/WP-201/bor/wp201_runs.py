"""wp201_runs.py: WP-201 (quest lifecycle: stop, start and reset of repeatable quests) on bor, text only (leaf-wp-201.2;
docs/parts/WP-201/bor-run.md).

Run through the venv (never a bare python3):
    .venv\\Scripts\\python.exe tests\\gates\\WP-201\\bor\\wp201_runs.py <command> ...

Commands ("run" starts the game through tools\\pc\\sktr_game.py: "PC free" only; the rest are windowless):
  build    the test plugin SkTr_Proto_WP201.esm from bor\\proto\\records (frozen lock, no game data, allowSceneProbe)
           with the records generator (tools\\records\\sktr_records.py build: plan, write, dump, verify, esm, dump,
           verify, header) into <dev root>\\scratch\\WP201\\out; log evidence\\build.txt; the built file's hash in
           tests\\gates\\WP-201\\proto\\SkTr_Proto_WP201.esm.sha256 and evidence\\build.json.
  compile  PapyrusCompiler from <dev root>\\build.config.json, never -release or -final, one script per call: the
           harness, the test quest script and the four committed stage-fragment scripts (bor\\proto\\Fragments\\Quests,
           generated from the spec; leaf-wp-201.1 checks they are current), imports = bor\\proto + the vanilla
           sources. Log evidence\\compile.txt, evidence\\compile.json.
  deploy   (MO2 closed) the plugin and every .pex (fragments under Scripts\\Fragments\\Quests) into the MO2 mod
           SkTr-Proto-WP201 (replaced whole); evidence\\deploy.json. The profile's lists are not touched (the run
           enables the mod for its session only).
  run      one sktr_game.py session (MO2 closed, PC free, about 15 minutes): bat "coc NewAtlantisSpaceport", the mod
           SkTr-Proto-WP201 and its plugin on for the session only, Papyrus logging on, user log SkTr_Harness201, done
           line SKTR|DONE|H201|; evidence\\session\\ (user log, Papyrus SkTr lines, exit.txt, localappdata records).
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
PROTO_DIR = HERE / "proto"
PROTO_CONFIG = PROTO_DIR / "records.config.json"
WP_DIR = REPO / "tests" / "gates" / "WP-201"
EVIDENCE = WP_DIR / "evidence"
HASH_RECORD = WP_DIR / "proto" / "SkTr_Proto_WP201.esm.sha256"

PLUGIN = "SkTr_Proto_WP201.esm"
MOD = "SkTr-Proto-WP201"
USER_LOG = "SkTr_Harness201"
COC_CELL = "NewAtlantisSpaceport"  # an interior that loads fast and has navmesh (WP-002, WP-005, WP-206)
DONE_RE = r"SKTR\|DONE\|H201\|"
INI = ("Papyrus:bEnableLogging=1", "Papyrus:bEnableTrace=1", "Papyrus:bLoadDebugInformation=1",
       "General:bAlwaysActive=1", "General:bPauseOnAltTab=0")
# 50 raw + 50 routine cycles of about 5 s each, 20 quick, 20 pair, the forced cases, the load: about 15 minutes
TIMEOUT = 2700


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
    return _common().dev_path("scratch", "WP201")


def build_config(path: str) -> dict:
    p = Path(path) if path else _common().dev_path("build.config.json")
    if not p.is_file():
        raise SystemExit("ERROR: no build config at %s (docs/parts/WP-004/bor-run.md C2 makes it)" % p)
    return json.loads(p.read_text(encoding="utf-8-sig"))


# ------------------------------------------------------------------ pure helpers (unit-tested in the cloud)

def scripts() -> list:
    """The scripts to compile, relative to bor\\proto (namespace folders for the fragments), in a fixed order."""
    out = ["SkTr_Proto201_Harness.psc", "SkTr_Proto201_Life.psc"]
    frag = PROTO_DIR / "Fragments" / "Quests"
    out += sorted("Fragments\\Quests\\" + p.name for p in frag.glob("QF_SkTr_Proto201_*.psc"))
    return out


def pex_rel(script: str) -> str:
    """Where the compiler writes a script's .pex under -o (namespace folders kept), with / separators."""
    return script.replace("\\", "/")[:-len(".psc")] + ".pex"


def records_cmd(out: Path) -> list:
    return [sys.executable, str(REPO / "tools" / "records" / "sktr_records.py"), "--config", str(PROTO_CONFIG), "build",
            "--frozen", "--out", str(out), "--data", "none"]


def compile_args(cfg: dict, script: str, out: Path, imports: list) -> list:
    """PapyrusCompiler arguments, one script per call, never -release or -final (MASTER-PLAN 2.5, P-01)."""
    return [script, "-f=" + cfg["papyrusFlags"], "-i=" + ";".join(str(i) for i in imports), "-o=" + str(out)]


def game_args(out: Path, profile: str) -> list:
    args = ["run", "--id", "wp201-lifecycle", "--profile", profile, "--user-log", USER_LOG, "--done", DONE_RE,
            "--timeout", str(TIMEOUT), "--out", str(out), "--bat-line", "coc " + COC_CELL,
            "--mod", MOD, "--plugin", PLUGIN]
    for kv in INI:
        args += ["--ini", kv]
    return args


def find_pex(out: Path, script: str) -> Path:
    """The compiled file: at its namespace path under -o, or (if this compiler flattens namespaces) by name."""
    p = out.joinpath(*pex_rel(script).split("/"))
    if p.is_file():
        return p
    name = Path(pex_rel(script)).name
    hits = [h for h in out.rglob(name) if h.is_file()]
    return hits[0] if len(hits) == 1 else p


# ------------------------------------------------------------------ commands (bor)

def cmd_build(a) -> int:
    c = _common()
    out = c.guard_write(scratch() / "out")
    if out.exists():
        shutil.rmtree(out)
    cmd = records_cmd(out)
    r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
    write_lf(EVIDENCE / "build.txt", redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
    esm = out / PLUGIN
    rec = {"format": "sktr-wp201-build/1", "recorded_utc": utc(), "exit": r.returncode,
           "sha256": c.sha256_file(esm) if esm.is_file() else "MISSING", "esm": PLUGIN}
    save_json(EVIDENCE / "build.json", rec)
    if r.returncode != 0 or not esm.is_file():
        print("BUILD FAILED (see tests\\gates\\WP-201\\evidence\\build.txt)")
        return 1
    write_lf(HASH_RECORD, "%s  %s\n" % (rec["sha256"], PLUGIN))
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
    log, results, ok = [], {}, True
    for s in scripts():
        args = compile_args(cfg, s, out, [PROTO_DIR] + vanilla)
        r = subprocess.run([cfg["papyrusCompiler"]] + args, cwd=str(PROTO_DIR), capture_output=True, text=True,
                           encoding="utf-8", errors="replace")
        pex = find_pex(out, s)
        log.append("COMMAND=PapyrusCompiler.exe %s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(args), r.returncode, r.stdout, r.stderr))
        results[pex_rel(s)] = c.sha256_file(pex) if pex.is_file() else "MISSING"
        ok = ok and r.returncode == 0 and pex.is_file()
    write_lf(EVIDENCE / "compile.txt", redact("\n".join(log)))
    rec = {"format": "sktr-wp201-compile/1", "recorded_utc": utc(), "release_flag": False, "scripts": len(results),
           "pex": results, "vanilla_dirs": len(vanilla), "ok": ok}
    save_json(EVIDENCE / "compile.json", rec)
    print("COMPILE OK scripts=%d" % len(results) if ok else "COMPILE FAILED (see tests\\gates\\WP-201\\evidence\\compile.txt)")
    return 0 if ok else 1


def cmd_deploy(a, procs=None) -> int:
    c = _common()
    import sktr_mo2
    sktr_mo2.require_closed(procs)
    esm = scratch() / "out" / PLUGIN
    pex_dir = scratch() / "pex"
    if not esm.is_file():
        raise SystemExit("ERROR: missing %s (run build first)" % esm)
    recorded = HASH_RECORD.read_text(encoding="utf-8").split()[0] if HASH_RECORD.is_file() else ""
    if c.sha256_file(esm) != recorded:
        raise SystemExit("ERROR: %s does not hash to the recorded build (%s): run build again" % (esm, HASH_RECORD.name))
    pexes = {}
    for s in scripts():
        p = find_pex(pex_dir, s)
        if not p.is_file():
            raise SystemExit("ERROR: missing %s (run compile first)" % p)
        pexes[pex_rel(s)] = p
    mod = c.guard_write(c.dev_path("MO2", "mods", MOD))
    if mod.exists():
        shutil.rmtree(mod)
    (mod / "Scripts").mkdir(parents=True)
    shutil.copy2(esm, mod / PLUGIN)
    files = {PLUGIN: c.sha256_file(mod / PLUGIN)}
    for rel, src in pexes.items():
        dst = mod.joinpath("Scripts", *rel.split("/"))
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
        files["Scripts/" + rel] = c.sha256_file(dst)
    save_json(EVIDENCE / "deploy.json", {"format": "sktr-wp201-deploy/1", "recorded_utc": utc(), "mod": MOD, "files": files})
    print("DEPLOY OK %s files=%d" % (MOD, len(files)))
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
    sub.add_parser("deploy")
    r = sub.add_parser("run")
    r.add_argument("--profile", default="SkTr-dev")
    sub.add_parser("status")
    a = ap.parse_args(argv)
    return {"build": cmd_build, "compile": cmd_compile, "deploy": cmd_deploy, "run": cmd_run, "status": cmd_status}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
