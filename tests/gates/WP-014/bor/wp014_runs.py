"""wp014_runs.py: WP-014 (player capture transport G-19, hunter survival G-59) on bor, text only (leaf-wp-014.2;
docs/parts/WP-014/bor-run.md).

Run through the venv (never a bare python3):
    .venv\\Scripts\\python.exe tests\\gates\\WP-014\\bor\\wp014_runs.py <command> ...

SkipTracer.esm and its scripts come from tools\\build.ps1 (bor-run.md A2); this runner adds the dev-only prototype
plugin SkTr_Proto_WP014.esm and its sessions:
  build    one copy of the prototype plugin per session plan (PLANS below; only the values of Plan, Method, Trials and
           RowTag differ, never a FormID) from bor\\harness\\records with its own frozen lock and no game data, into
           <dev root>\\scratch\\WP014\\out\\<plan>; --method A|B sets the method of the plans that use the chosen one.
           evidence\\build.txt, evidence\\build.json.
  compile  PapyrusCompiler from <dev root>\\build.config.json, never -release: the two prototype scripts, imports =
           their folder + the vanilla sources. evidence\\compile.txt/.json.
  deploy   (MO2 closed) SkipTracer.esm and every "SkipTracer - *.ba2" of the newest build.ps1 package into the MO2 mod
           SkipTracer-work (its loose Scripts\\ removed), the two .pex into the MO2 mod SkTr-Proto014. evidence\\deploy.json.
  run      --plan <name>: (MO2 closed, PC free) puts that plan's plugin copy into SkTr-Proto014, then one sktr_game.py
           session: the bat line of the plan (a coc or a load), the mods SkipTracer-work and SkTr-Proto014 and their
           plugins on for the session only, Papyrus logging on, user log SkTr_Proto014, done line SKTR|DONE|H014|.
           --row <tag> --save <name> for the save-bound rows (plan row). evidence\\session-<plan>[-<row>-<k>]\\.
  saves    lists the WP-014 named saves in the profile's saves folder (name, size, sha256). evidence\\saves.json.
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
SPEC_NAME = "proto014.yaml"
LOCK_NAME = "formids.lock.json"
SCRIPTS = ("SkTr_Proto014.psc", "SkTr_Proto014Core.psc")
WP_DIR = REPO / "tests" / "gates" / "WP-014"
EVIDENCE = WP_DIR / "evidence"

CORE_PLUGIN = "SkipTracer.esm"
CORE_MOD = "SkipTracer-work"
PROTO_PLUGIN = "SkTr_Proto_WP014.esm"
PROTO_MOD = "SkTr-Proto014"
ARCHIVE_RE = re.compile(r"^SkipTracer - .+\.ba2$", re.I)
USER_LOG = "SkTr_Proto014"
DONE_RE = r"SKTR\|DONE\|H014\|"
SAVE_PREFIX = "SkTr_WP014"
PLANET_CELL = "NewAtlantisSpaceport"  # proven coc start (WP-044, WP-206); the where line records interior/planet
INTERIOR_CELL = "SkTr_TestCell"        # our own interior (WP-006)
INI = ("Papyrus:bEnableLogging=1", "Papyrus:bEnableTrace=1", "Papyrus:bLoadDebugInformation=1",
       "General:bAlwaysActive=1", "General:bPauseOnAltTab=0")
ROW_TAGS = ("pilot-ground", "pilot-space", "dialogue", "menu", "zerog", "companion-crew", "ship-interior")

# plan name -> (property values, bat line, timeout seconds). "chosen" = the --method given to build (the G-19 choice).
PLANS = {
    "method-a": ({"Plan": "methods", "Method": "A"}, "coc " + PLANET_CELL, 3600),
    "method-b": ({"Plan": "methods", "Method": "B"}, "coc " + PLANET_CELL, 3600),
    "capture-planet": ({"Plan": "capture", "Method": "chosen", "Trials": 20}, "coc " + PLANET_CELL, 3600),
    "capture-cell": ({"Plan": "capture", "Method": "chosen", "Trials": 5}, "coc " + INTERIOR_CELL, 1800),
    "rows": ({"Plan": "rows", "Method": "chosen"}, "coc " + PLANET_CELL, 3600),
    "survival": ({"Plan": "survival", "Method": "chosen", "Trials": 20}, "coc " + PLANET_CELL, 5400),
    "yield": ({"Plan": "yield", "Method": "chosen"}, "coc " + PLANET_CELL, 1200),
    "save-stale": ({"Plan": "savestale", "Method": "chosen"}, "coc " + PLANET_CELL, 900),
    "load-stale": ({"Plan": "loadcheck", "Method": "chosen"}, "load " + SAVE_PREFIX + "_stale", 900),
    "save-fade": ({"Plan": "savefade", "Method": "chosen"}, "coc " + PLANET_CELL, 900),
    "load-fade": ({"Plan": "loadcheck", "Method": "chosen"}, "load " + SAVE_PREFIX + "_fade", 900),
    "row": ({"Plan": "row", "Method": "chosen", "Trials": 1}, None, 1200),
}
PROP_RE = r"(\{name: %s, type: (?:string|int), value: )([^}]*)(\})"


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
    return _common().dev_path("scratch", "WP014")


def build_config(path: str) -> dict:
    p = Path(path) if path else _common().dev_path("build.config.json")
    if not p.is_file():
        raise SystemExit("ERROR: no build config at %s (docs/parts/WP-004/bor-run.md C2 makes it)" % p)
    return json.loads(p.read_text(encoding="utf-8-sig"))


# ------------------------------------------------------------------ pure helpers (unit-tested in the cloud)

def plan_values(plan: str, method: str, row: str = "none") -> dict:
    """The property values of one plan's plugin copy. Only Plan, Method, Trials and RowTag ever change."""
    if plan not in PLANS:
        raise SystemExit("ERROR: unknown plan %r (one of %s)" % (plan, ", ".join(PLANS)))
    if method not in ("A", "B"):
        raise SystemExit("ERROR: --method must be A or B")
    vals = dict(PLANS[plan][0])
    if vals.get("Method") == "chosen":
        vals["Method"] = method
    if plan == "row":
        if row not in ROW_TAGS:
            raise SystemExit("ERROR: --row must be one of %s" % ", ".join(ROW_TAGS))
        vals["RowTag"] = row
    return vals


def variant_spec(text: str, values: dict) -> str:
    """The committed spec with the values of the named properties replaced; refuses a property it cannot find once."""
    for name, value in values.items():
        pat = re.compile(PROP_RE % re.escape(name))
        if len(pat.findall(text)) != 1:
            raise SystemExit("ERROR: property %s is not exactly once in %s" % (name, SPEC_NAME))
        text = pat.sub(lambda m: m.group(1) + str(value) + m.group(3), text)
    return text


def variant_config(cfg: dict, spec_dir: Path, out_dir: Path) -> dict:
    """The harness config pointed at one variant's spec folder; the committed lock (frozen) is copied beside it."""
    c = dict(cfg)
    c["specDir"] = str(spec_dir)
    c["lockFile"] = str(spec_dir / LOCK_NAME)
    c["outDir"] = str(out_dir)
    return c


def bat_line(plan: str, save: str = "") -> str:
    line = PLANS[plan][1]
    if plan == "row":
        if not save:
            raise SystemExit("ERROR: plan row needs --save <name> (a prepared save in the profile, bor-run.md Part D)")
        return "load " + save
    return line


def records_cmd(config: Path, out: Path) -> list:
    return [sys.executable, str(REPO / "tools" / "records" / "sktr_records.py"), "--config", str(config), "build",
            "--frozen", "--out", str(out), "--data", "none"]


def compile_args(cfg: dict, script: str, out: Path, imports: list) -> list:
    """PapyrusCompiler arguments, one script per call, never -release or -final (MASTER-PLAN 2.5, P-01)."""
    return [script, "-f=" + cfg["papyrusFlags"], "-i=" + ";".join(str(i) for i in imports), "-o=" + str(out)]


def variants() -> list:
    """Every plugin copy build makes: (folder name, plan, row). Plan row gets one copy per row tag."""
    out = []
    for plan in PLANS:
        if plan == "row":
            out += [("row-" + t, plan, t) for t in ROW_TAGS]
        else:
            out.append((plan, plan, "none"))
    return out


def variant_name(plan: str, row: str = "") -> str:
    return "row-" + row if plan == "row" else plan


def session_name(plan: str, row: str = "", k: int = 0) -> str:
    if plan == "row":
        return "session-row-%s-%d" % (row, k)
    return "session-" + plan


def game_args(plan: str, out: Path, profile: str, save: str = "", row: str = "", k: int = 0) -> list:
    rid = "wp014-" + (plan if plan != "row" else "row-%s-%d" % (row, k))
    args = ["run", "--id", rid, "--profile", profile, "--user-log", USER_LOG, "--done", DONE_RE,
            "--timeout", str(PLANS[plan][2]), "--out", str(out), "--bat-line", bat_line(plan, save),
            "--mod", CORE_MOD, "--mod", PROTO_MOD, "--plugin", CORE_PLUGIN, "--plugin", PROTO_PLUGIN]
    for kv in INI:
        args += ["--ini", kv]
    return args


def pick_package(work_dir: Path) -> Path:
    found = [p / "package" for p in work_dir.glob("dev-*") if (p / "package" / CORE_PLUGIN).is_file()]
    if not found:
        raise SystemExit("ERROR: no %s\\dev-*\\package with %s (run tools\\build.ps1 -SkipXEdit first)" % (work_dir, CORE_PLUGIN))
    return max(found, key=lambda p: (p / CORE_PLUGIN).stat().st_mtime)


def package_files(package: Path) -> list:
    names = [CORE_PLUGIN] + sorted(p.name for p in package.iterdir() if p.is_file() and ARCHIVE_RE.match(p.name))
    if not (package / CORE_PLUGIN).is_file():
        raise SystemExit("ERROR: %s has no %s" % (package, CORE_PLUGIN))
    if not any(n.lower() == "skiptracer - main.ba2" for n in names):
        raise SystemExit("ERROR: %s has no SkipTracer - Main.ba2 (the scripts archive)" % package)
    return names


# ------------------------------------------------------------------ commands (bor)

def cmd_build(a) -> int:
    c = _common()
    cfg = json.loads(HARNESS_CONFIG.read_text(encoding="utf-8"))
    spec = (HARNESS_DIR / "records" / SPEC_NAME).read_text(encoding="utf-8")
    root = c.guard_write(scratch() / "out")
    if root.exists():
        shutil.rmtree(root)
    log, rec = [], {"format": "sktr-wp014-build/1", "recorded_utc": utc(), "method": a.method, "plans": {}}
    ok = True
    for name, plan, row in variants():
        vals = plan_values(plan, a.method, row)
        d = root / name
        specs = d / "records"
        specs.mkdir(parents=True)
        (specs / SPEC_NAME).write_text(variant_spec(spec, vals), encoding="utf-8")
        shutil.copy2(HARNESS_DIR / LOCK_NAME, specs / LOCK_NAME)
        conf = d / "records.config.json"
        save_json(conf, variant_config(cfg, specs, d / "out"))
        cmd = records_cmd(conf, d / "out")
        r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
        esm = d / "out" / PROTO_PLUGIN
        log.append("PLAN=%s VALUES=%s\nCOMMAND=%s\nEXIT=%d\n%s%s" % (name, json.dumps(vals, sort_keys=True), subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr))
        rec["plans"][name] = {"exit": r.returncode, "values": vals, "sha256": c.sha256_file(esm) if esm.is_file() else "MISSING"}
        ok = ok and r.returncode == 0 and esm.is_file()
    write_lf(EVIDENCE / "build.txt", redact("\n".join(log)))
    save_json(EVIDENCE / "build.json", rec)
    print(("BUILD OK %s plans=%d method=%s" % (PROTO_PLUGIN, len(variants()), a.method)) if ok else "BUILD FAILED (see tests\\gates\\WP-014\\evidence\\build.txt)")
    return 0 if ok else 1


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
    log, rec, ok = [], {"format": "sktr-wp014-compile/1", "recorded_utc": utc(), "release_flag": False, "scripts": {}}, True
    for script in SCRIPTS:
        args = compile_args(cfg, script, out, [HARNESS_DIR] + vanilla)
        r = subprocess.run([cfg["papyrusCompiler"]] + args, cwd=str(HARNESS_DIR), capture_output=True, text=True,
                           encoding="utf-8", errors="replace")
        pex = out / Path(script).with_suffix(".pex").name
        log.append("COMMAND=PapyrusCompiler.exe %s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(args), r.returncode, r.stdout, r.stderr))
        rec["scripts"][script] = {"exit": r.returncode, "pex": c.sha256_file(pex) if pex.is_file() else "MISSING"}
        ok = ok and r.returncode == 0 and pex.is_file()
    rec["vanilla_dirs"] = len(vanilla)
    write_lf(EVIDENCE / "compile.txt", redact("\n".join(log)))
    save_json(EVIDENCE / "compile.json", rec)
    print("COMPILE OK scripts=%d" % len(SCRIPTS) if ok else "COMPILE FAILED (see tests\\gates\\WP-014\\evidence\\compile.txt)")
    return 0 if ok else 1


def cmd_deploy(a, procs=None) -> int:
    c = _common()
    import sktr_mo2
    sktr_mo2.require_closed(procs)
    package = Path(a.package) if a.package else pick_package(Path(build_config(a.config)["workDir"]))
    names = package_files(package)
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
    proto = c.guard_write(c.dev_path("MO2", "mods", PROTO_MOD))
    if proto.exists():
        shutil.rmtree(proto)
    (proto / "Scripts").mkdir(parents=True)
    for script in SCRIPTS:
        pex = scratch() / "pex" / Path(script).with_suffix(".pex").name
        if not pex.is_file():
            raise SystemExit("ERROR: missing %s (run compile first)" % pex)
        shutil.copy2(pex, proto / "Scripts" / pex.name)
        files[PROTO_MOD + "/Scripts/" + pex.name] = c.sha256_file(proto / "Scripts" / pex.name)
    rec = {"format": "sktr-wp014-deploy/1", "recorded_utc": utc(), "package": package.parent.name,
           "loose_scripts_in_core": (core / "Scripts").exists(), "files": files}
    save_json(EVIDENCE / "deploy.json", rec)
    print("DEPLOY OK %s (%s) + %s scripts" % (CORE_MOD, ", ".join(names), PROTO_MOD))
    return 0


def put_plan(plan: str, row: str = "") -> str:
    """Copies the plan's plugin copy into the prototype mod (MO2 closed); returns its sha256."""
    c = _common()
    src = scratch() / "out" / variant_name(plan, row) / "out" / PROTO_PLUGIN
    if not src.is_file():
        raise SystemExit("ERROR: missing %s (run build first)" % src)
    dst = c.guard_write(c.dev_path("MO2", "mods", PROTO_MOD)) / PROTO_PLUGIN
    shutil.copy2(src, dst)
    return c.sha256_file(dst)


def cmd_run(a) -> int:
    import sktr_mo2
    sktr_mo2.require_closed(None)
    times = a.times if a.plan == "row" else 1
    worst = 0
    for k in range(1, times + 1):
        name = session_name(a.plan, a.row, k)
        out = EVIDENCE / name
        if out.exists():
            shutil.rmtree(out)
        out.mkdir(parents=True)
        sha = put_plan(a.plan, a.row)
        built = json.loads((EVIDENCE / "build.json").read_text(encoding="utf-8")) if (EVIDENCE / "build.json").is_file() else {}
        entry = built.get("plans", {}).get(variant_name(a.plan, a.row), {})
        save_json(out / "plan.json", {"format": "sktr-wp014-session-plan/1", "plan": a.plan, "row": a.row or "none",
                                      "sha256": sha, "built_sha256": entry.get("sha256", "MISSING"),
                                      "values": entry.get("values", {}), "recorded_utc": utc()})
        cmd = [sys.executable, str(REPO / "tools" / "pc" / "sktr_game.py")] + game_args(a.plan, out, a.profile, a.save, a.row, k)
        r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
        write_lf(out / "run-console.txt", redact("PLUGIN_SHA256=%s\nCOMMAND=%s\nEXIT=%d\n%s%s" % (sha, subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
        for p in out.rglob("*"):
            if p.is_file() and p.suffix.lower() in (".log", ".txt", ".md", ".json"):
                write_lf(p, redact(p.read_text(encoding="utf-8", errors="replace")))
        print("RUN %s EXIT %d (sktr_game.py; 0 = DONE seen, the game quit by itself, restore equal)" % (name, r.returncode))
        worst = worst or r.returncode
    return worst


def cmd_saves(a) -> int:
    c = _common()
    folder = c.dev_path("MO2", "profiles", a.profile, "saves")
    found = {}
    if folder.is_dir():
        for p in sorted(folder.iterdir()):
            if p.is_file() and p.name.startswith(SAVE_PREFIX):
                found[p.name] = {"bytes": p.stat().st_size, "sha256": c.sha256_file(p)}
    save_json(EVIDENCE / "saves.json", {"format": "sktr-wp014-saves/1", "recorded_utc": utc(), "profile": a.profile, "saves": found})
    print("SAVES %d %s" % (len(found), " ".join(sorted(found))))
    return 0


def cmd_status(a) -> int:
    for name in ("build.json", "compile.json", "deploy.json", "saves.json"):
        p = EVIDENCE / name
        print("%s: %s" % (name, p.read_text(encoding="utf-8").strip() if p.is_file() else "missing"))
    for d in sorted(EVIDENCE.glob("session-*")):
        ex = d / "exit.txt"
        print("%s exit.txt: %s" % (d.name, ex.read_text(encoding="utf-8").strip() if ex.is_file() else "missing"))
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    b = sub.add_parser("build")
    b.add_argument("--method", default="A", help="the G-19 method the later plans use (A or B; bor-run.md C1 prints it)")
    c = sub.add_parser("compile")
    c.add_argument("--config", help="build config (default <dev root>\\build.config.json)")
    d = sub.add_parser("deploy")
    d.add_argument("--package", help="build.ps1 package folder (default the newest <workDir>\\dev-*\\package)")
    d.add_argument("--config", help="build config (default <dev root>\\build.config.json)")
    r = sub.add_parser("run")
    r.add_argument("--plan", required=True, choices=sorted(PLANS))
    r.add_argument("--profile", default="SkTr-dev")
    r.add_argument("--row", default="", help="plan row: the row tag (%s)" % ", ".join(ROW_TAGS))
    r.add_argument("--save", default="", help="plan row: the prepared save to load")
    r.add_argument("--times", type=int, default=5, help="plan row: sessions (one capture each)")
    s = sub.add_parser("saves")
    s.add_argument("--profile", default="SkTr-dev")
    sub.add_parser("status")
    a = ap.parse_args(argv)
    if a.cmd == "run" and a.plan == "row":
        plan_values("row", "A", a.row)
        bat_line("row", a.save)
    return {"build": cmd_build, "compile": cmd_compile, "deploy": cmd_deploy, "run": cmd_run, "saves": cmd_saves,
            "status": cmd_status}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
