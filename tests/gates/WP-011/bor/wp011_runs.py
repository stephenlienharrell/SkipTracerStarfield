"""wp011_runs.py: WP-011 (gate G-10, tracker device terminal) on bor, text only (leaf-wp-011.2;
docs/parts/WP-011/bor-run.md).

Run through the venv (never a bare python3):
    .venv\\Scripts\\python.exe tests\\gates\\WP-011\\bor\\wp011_runs.py <command> ...

Commands ("run-s1" and "run-d" start the game through tools\\pc\\sktr_game.py: "PC free" only; the rest are windowless):
  vanilla  read-only Mutagen lookup in Starfield.esm (SkTrRecords vanilla --data): the terminal menus that use
           templates or text tags, and the weapons, aid items and terminals by EditorID; the full report stays on bor
           (<dev root>\\scratch\\WP011\\vanilla.json: it holds vanilla game text, never committed); its hash and the
           command log go to evidence\\vanilla.json.meta and evidence\\vanilla.txt.
  build    renders the device items from evidence\\picks.json (tools\\gates\\wp-011\\render-items.mjs), then builds the
           two test plugins with the records generator (frozen locks; game data for the copies) into
           <dev root>\\scratch\\WP011\\out-proto and out-auto; logs evidence\\build-proto.txt, build-auto.txt; hashes in
           tests\\gates\\WP-011\\proto\\*.sha256 and evidence\\build.json.
  compile  PapyrusCompiler from <dev root>\\build.config.json, never -release: both scripts with imports = their
           folder + the vanilla sources. Logs evidence\\compile.txt, evidence\\compile.json.
  deploy   (MO2 closed) both plugins and both .pex into the MO2 mod SkTr-Proto-WP011 (replaced whole);
           evidence\\deploy.json. The profile's lists are not touched (each run enables what it needs, for itself).
  run-s1   session S1 (no person; about 10 minutes; quits itself): bat "coc NewAtlantisSpaceport", the mod and BOTH
           plugins on for the session only, user log SkTr_Harness011, done line SKTR|DONE|H011|; a watcher captures
           the game window (tools\\pc\\sktr_shot.py --window, no input) at every "SKTR|H011|shot|" line;
           evidence\\s1\\ (user log, Papyrus SkTr lines, exit.txt, localappdata records), evidence\\s1-shots.json.
  run-d    session D (a person plays: Stephen, or Claude in a computer-use block): the mod and the device plugin
           only (no harness), bat from --save (load <save>) or else "coc NewAtlantisSpaceport", done line
           SKTR|DONE|H011D| (the terminal's "End test session"), timeout --minutes (default 60); the same shot
           watcher is off (the person takes screenshots with tools\\pc\\sktr_shot.py); evidence\\d\\.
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
import threading
import time
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(REPO / "tools" / "pc"))
from sktr_common import dev_path, guard_write, read_text, sha256_file, write_text_lf  # noqa: E402
import sktr_mo2  # noqa: E402

HERE = Path(__file__).resolve().parent
SCRIPTS = HERE / "scripts"
DEVICE_PSC = SCRIPTS / "SkTr_Proto011_Device.psc"
AUTO_PSC = SCRIPTS / "SkTr_Proto011_Auto.psc"
PROTO_CONFIG = HERE / "proto" / "records.config.json"
AUTO_CONFIG = HERE / "auto" / "records.config.json"
WP_DIR = REPO / "tests" / "gates" / "WP-011"
EVIDENCE = WP_DIR / "evidence"
HASH_DIR = WP_DIR / "proto"
RENDER = REPO / "tools" / "gates" / "wp-011" / "render-items.mjs"

PLUGIN = "SkTr_Proto_WP011.esm"
AUTO_PLUGIN = "SkTr_Proto_WP011_Auto.esm"
MOD = "SkTr-Proto-WP011"
USER_LOG = "SkTr_Harness011"
COC_CELL = "NewAtlantisSpaceport"  # a city; saving, loading and coc starts work there (WP-002, WP-005, WP-206)
DONE_S1 = r"SKTR\|DONE\|H011\|"
DONE_D = r"SKTR\|DONE\|H011D\|"
SHOT_RE = re.compile(r"SKTR\|H011\|shot\|name=([A-Za-z0-9_-]+)")
INI = ("Papyrus:bEnableLogging=1", "Papyrus:bEnableTrace=1", "Papyrus:bLoadDebugInformation=1",
       "General:bAlwaysActive=1", "General:bPauseOnAltTab=0")
TIMEOUT_S1 = 1500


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
    return dev_path("scratch", "WP011")


def config_json(path: Path) -> dict:
    return json.loads(read_text(path))


def game_data() -> str:
    return os.environ.get("SKTR_GAME_DATA") or config_json(PROTO_CONFIG)["bor"]["gameData"]


def build_config(path: str) -> dict:
    p = Path(path) if path else dev_path("build.config.json")
    if not p.is_file():
        raise SystemExit("ERROR: no build config at %s (docs/parts/WP-004/bor-run.md C2 makes it)" % p)
    return json.loads(read_text(p))


def dotnet_cmd() -> list:
    sys.path.insert(0, str(REPO / "tools" / "records"))
    import sktr_records  # noqa: E402
    return [sktr_records.dotnet_exe(config_json(PROTO_CONFIG)), "run", "--project",
            str(REPO / "tools" / "records" / "SkTrRecords"), "-c", "Release", "--"]


def vanilla_args(out: Path, data: str) -> list:
    return ["vanilla", "--data", data, "--out", str(out), "--plugin", "Starfield.esm"]


def records_cmd(config: Path, out: Path, data: str) -> list:
    return [sys.executable, str(REPO / "tools" / "records" / "sktr_records.py"), "--config", str(config), "build",
            "--frozen", "--out", str(out), "--data", data]


def compile_args(cfg: dict, script: Path, out: Path, imports: list) -> list:
    """PapyrusCompiler arguments, one script per call, never -release (MASTER-PLAN 2.5)."""
    return [script.name, "-f=" + cfg["papyrusFlags"], "-i=" + ";".join(str(i) for i in imports), "-o=" + str(out)]


def game_args(out: Path, profile: str, session: str, save: str = "", minutes: float = 60.0) -> list:
    if session == "s1":
        args = ["run", "--id", "wp011-s1", "--profile", profile, "--user-log", USER_LOG, "--done", DONE_S1,
                "--timeout", str(TIMEOUT_S1), "--out", str(out), "--bat-line", "coc " + COC_CELL,
                "--mod", MOD, "--plugin", PLUGIN, "--plugin", AUTO_PLUGIN]
    else:
        bat = ("load " + save) if save else ("coc " + COC_CELL)
        args = ["run", "--id", "wp011-d", "--profile", profile, "--user-log", USER_LOG, "--done", DONE_D,
                "--timeout", str(int(minutes * 60)), "--out", str(out), "--bat-line", bat,
                "--mod", MOD, "--plugin", PLUGIN]
    for kv in INI:
        args += ["--ini", kv]
    return args


def run_logged(cmd: list, log: Path, cwd: Path = REPO) -> subprocess.CompletedProcess:
    r = subprocess.run(cmd, cwd=str(cwd), capture_output=True, text=True, encoding="utf-8", errors="replace")
    write_text_lf(log, redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
    return r


# ------------------------------------------------------------------ vanilla lookup

def cmd_vanilla(a) -> int:
    data = a.data or game_data()
    out = guard_write(scratch() / "vanilla.json")
    out.parent.mkdir(parents=True, exist_ok=True)
    r = run_logged(dotnet_cmd() + vanilla_args(out, data), EVIDENCE / "vanilla.txt")
    meta = {"format": "sktr-wp011-vanilla-meta/1", "recorded_utc": utc(), "exit": r.returncode,
            "sha256": sha256_lf(out) if out.is_file() else "MISSING", "path": "scratch/WP011/vanilla.json"}
    save_json(EVIDENCE / "vanilla.json.meta", meta)
    ok = r.returncode == 0 and out.is_file()
    print(("VANILLA LOOKUP OK %s" % meta["sha256"]) if ok else "VANILLA LOOKUP FAILED (see tests\\gates\\WP-011\\evidence\\vanilla.txt)")
    return 0 if ok else 1


def sha256_lf(path: Path) -> str:
    import hashlib
    return hashlib.sha256(read_text(path).replace("\r\n", "\n").encode("utf-8")).hexdigest()


# ------------------------------------------------------------------ build, compile, deploy

def cmd_build(a) -> int:
    data = a.data or game_data()
    r = subprocess.run(["node", str(RENDER), "render", "--picks", str(EVIDENCE / "picks.json")], cwd=str(REPO),
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    write_text_lf(EVIDENCE / "render.txt", redact("EXIT=%d\n%s%s" % (r.returncode, r.stdout, r.stderr)))
    if r.returncode != 0:
        print("RENDER FAILED (see tests\\gates\\WP-011\\evidence\\render.txt)")
        return 1
    rec = {"format": "sktr-wp011-build/1", "recorded_utc": utc(), "plugins": {}}
    ok = True
    for name, config, esm in (("proto", PROTO_CONFIG, PLUGIN), ("auto", AUTO_CONFIG, AUTO_PLUGIN)):
        out = guard_write(scratch() / ("out-" + name))
        if out.exists():
            shutil.rmtree(out)
        r = run_logged(records_cmd(config, out, data), EVIDENCE / ("build-%s.txt" % name))
        f = out / esm
        sha = sha256_file(f) if f.is_file() else "MISSING"
        rec["plugins"][esm] = {"exit": r.returncode, "sha256": sha}
        if r.returncode != 0 or not f.is_file():
            ok = False
            continue
        HASH_DIR.mkdir(parents=True, exist_ok=True)
        write_text_lf(HASH_DIR / (esm + ".sha256"), "%s  %s\n" % (sha, esm))
        print("BUILD OK %s %s" % (esm, sha))
    save_json(EVIDENCE / "build.json", rec)
    if not ok:
        print("BUILD FAILED (see tests\\gates\\WP-011\\evidence\\build-*.txt)")
        return 1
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
    rec = {"format": "sktr-wp011-compile/1", "recorded_utc": utc(), "release_flag": False, "scripts": {},
           "vanilla_dirs": len(vanilla)}
    log = []
    ok = True
    for psc in (DEVICE_PSC, AUTO_PSC):
        args = compile_args(cfg, psc, out, [SCRIPTS] + vanilla)
        r = subprocess.run([cfg["papyrusCompiler"]] + args, cwd=str(SCRIPTS), capture_output=True, text=True,
                           encoding="utf-8", errors="replace")
        pex = out / psc.with_suffix(".pex").name
        log.append("COMMAND=PapyrusCompiler.exe %s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(args), r.returncode, r.stdout, r.stderr))
        rec["scripts"][psc.name] = {"exit": r.returncode, "pex": sha256_file(pex) if pex.is_file() else "MISSING"}
        ok = ok and r.returncode == 0 and pex.is_file()
    write_text_lf(EVIDENCE / "compile.txt", redact("\n".join(log)))
    save_json(EVIDENCE / "compile.json", rec)
    print("COMPILE OK" if ok else "COMPILE FAILED (see tests\\gates\\WP-011\\evidence\\compile.txt)")
    return 0 if ok else 1


def cmd_deploy(a, procs=None) -> int:
    sktr_mo2.require_closed(procs)
    files = {PLUGIN: scratch() / "out-proto" / PLUGIN, AUTO_PLUGIN: scratch() / "out-auto" / AUTO_PLUGIN}
    for psc in (DEVICE_PSC, AUTO_PSC):
        files["Scripts/" + psc.with_suffix(".pex").name] = scratch() / "pex" / psc.with_suffix(".pex").name
    for f in files.values():
        if not f.is_file():
            raise SystemExit("ERROR: missing %s (run build and compile first)" % f)
    for esm in (PLUGIN, AUTO_PLUGIN):
        rec = HASH_DIR / (esm + ".sha256")
        recorded = read_text(rec).split()[0] if rec.is_file() else ""
        if sha256_file(files[esm]) != recorded:
            raise SystemExit("ERROR: %s does not hash to the recorded build (%s): run build again" % (files[esm], rec.name))
    mod = guard_write(dev_path("MO2", "mods", MOD))
    if mod.exists():
        shutil.rmtree(mod)
    (mod / "Scripts").mkdir(parents=True)
    out = {}
    for rel, src in files.items():
        dst = mod / Path(rel)
        shutil.copy2(src, dst)
        out[rel] = sha256_file(dst)
    save_json(EVIDENCE / "deploy.json", {"format": "sktr-wp011-deploy/1", "recorded_utc": utc(), "mod": MOD, "files": out})
    print("DEPLOY OK %s" % MOD)
    return 0


# ------------------------------------------------------------------ sessions

def shot_lines(text: str) -> list:
    """The shot names of a harness log, in order (duplicates kept: each line is one capture)."""
    return SHOT_RE.findall(text)


def shot_cmd(name: str) -> list:
    """One window capture (sktr_shot.py: line ID WP011, epoch E1 -> <dev root>\\evidence\\E1\\WP011-<name>.png)."""
    return [sys.executable, str(REPO / "tools" / "pc" / "sktr_shot.py"), "WP011", name, "--epoch", "E1",
            "--window", "Starfield.exe"]


class ShotWatcher(threading.Thread):
    """Polls the harness user log while the game runs; captures the game window (no input, sktr_shot.py --window)
    once per new shot line. Records each capture's exit, path and hash, and keeps stderr (handbook: capture tools in
    a watcher thread fail silently otherwise); stops capturing after 3 failures in a row."""

    def __init__(self, log_path: Path, started: float, poll: float = 0.5):
        super().__init__(daemon=True)
        self.log_path, self.started, self.poll = log_path, started, poll
        self.stop = threading.Event()
        self.shots = []
        self.seen = 0
        self.fails = 0

    def run(self):
        while not self.stop.is_set():
            self.step()
            time.sleep(self.poll)
        self.step()

    def step(self):
        p = self.log_path
        if not p.is_file() or p.stat().st_mtime < self.started:
            return
        names = shot_lines(read_text(p))
        while self.seen < len(names):
            name = names[self.seen]
            self.seen += 1
            if self.fails >= 3:
                self.shots.append({"name": name, "skipped": "3 failures in a row"})
                continue
            cmd = shot_cmd(name)
            r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
            m = re.search(r"([0-9a-f]{64})", r.stdout)
            self.shots.append({"name": name, "exit": r.returncode, "sha256": m.group(1) if m else None,
                               "stdout": redact(r.stdout.strip())[-400:], "stderr": redact(r.stderr.strip())[-400:]})
            self.fails = 0 if r.returncode == 0 else self.fails + 1


def user_log_path() -> Path:
    import sktr_game  # noqa: E402
    return sktr_game.mygames() / "Logs" / "Script" / "User" / ("%s.0.log" % USER_LOG)


def run_session(a, session: str) -> int:
    out = EVIDENCE / ("s1" if session == "s1" else "d")
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    cmd = [sys.executable, str(REPO / "tools" / "pc" / "sktr_game.py")] + game_args(out, a.profile, session,
                                                                                     getattr(a, "save", ""), getattr(a, "minutes", 60.0))
    watcher = None
    if session == "s1":
        watcher = ShotWatcher(user_log_path(), time.time())
        watcher.start()
    r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
    if watcher:
        watcher.stop.set()
        watcher.join(timeout=60)
        save_json(EVIDENCE / "s1-shots.json", {"format": "sktr-wp011-shots/1", "recorded_utc": utc(), "shots": watcher.shots})
    write_text_lf(EVIDENCE / ("run-%s-console.txt" % session), redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
    for p in out.rglob("*"):
        if p.is_file() and p.suffix.lower() in (".log", ".txt", ".md", ".json"):
            write_text_lf(p, redact(read_text(p)))
    print("RUN %s EXIT %d (sktr_game.py; 0 = DONE seen, the game quit by itself, restore equal)" % (session.upper(), r.returncode))
    return r.returncode


def cmd_run_s1(a) -> int:
    return run_session(a, "s1")


def cmd_run_d(a) -> int:
    return run_session(a, "d")


def cmd_status(a) -> int:
    for name in ("vanilla.json.meta", "picks.json", "build.json", "compile.json", "deploy.json", "s1-shots.json"):
        p = EVIDENCE / name
        print("%s: %s" % (name, read_text(p).strip()[:600] if p.is_file() else "missing"))
    for s in ("s1", "d"):
        ex = EVIDENCE / s / "exit.txt"
        print("%s exit.txt: %s" % (s, read_text(ex).strip() if ex.is_file() else "missing"))
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    v = sub.add_parser("vanilla")
    v.add_argument("--data", help="game Data folder (default: SKTR_GAME_DATA or the config's bor path)")
    b = sub.add_parser("build")
    b.add_argument("--data", help="game Data folder (default as for vanilla)")
    c = sub.add_parser("compile")
    c.add_argument("--config", help="build config (default <dev root>\\build.config.json)")
    sub.add_parser("deploy")
    r = sub.add_parser("run-s1")
    r.add_argument("--profile", default="SkTr-dev")
    d = sub.add_parser("run-d")
    d.add_argument("--profile", default="SkTr-dev")
    d.add_argument("--save", default="", help="a save name for the startup bat (load <save>); default: coc in the city")
    d.add_argument("--minutes", type=float, default=60.0)
    sub.add_parser("status")
    a = ap.parse_args(argv)
    return {"vanilla": cmd_vanilla, "build": cmd_build, "compile": cmd_compile, "deploy": cmd_deploy,
            "run-s1": cmd_run_s1, "run-d": cmd_run_d, "status": cmd_status}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
