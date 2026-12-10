"""wp005_runs.py: the WP-005 in-game init-count runs on bor, text only (leaf-wp-005.2; docs/parts/WP-005/bor-run.md).

Run through the venv (never a bare python3):
    .venv\\Scripts\\python.exe tests\\gates\\WP-005\\bor\\wp005_runs.py <command> ...

Commands (all windowless except "run", which starts the game through tools\\pc\\sktr_game.py: "PC free" only):
  variants     write one harness spec per session into <scratch>\\variants\\<id>\\specs (Mode, SaveName, SessionId,
               GiveHomeShip and the other per-session values), then build each with tools\\records (frozen harness lock) into
               <scratch>\\variants\\<id>\\SkTr_Harness005.esm; evidence\\harness-variants.json lists their hashes.
  compile      PapyrusCompiler from E:\\SkipTracerDev\\build.config.json (the build's compiler, flags and vanilla
               sources), one script per call: every .psc under scripts\\Source without -release (dev pex), Log.psc
               again WITH -release (the compile-flags pair, P-01, FH-1), and the harness script. One log per call
               under evidence\\compile\\; evidence\\compile.json.
  deploy       copy SkipTracer.esm (--esm) and the dev pex into the MO2 mod SkipTracer-work (WP-004's work mod, the
               build's esmSource), the harness pex into the MO2 mod SkTr-Harness005 (MO2 closed);
               evidence\\deploy.json.
  run          the session chain (default: vanilla scratch midsave reload1-5 quitb shot flagsrel; --only/--from
               pick a part; journal and newgame run only when named). Before each session the variant harness
               plugin goes into SkTr-Harness005 (and for flagsrel the -release Log.pex into SkipTracer-work, put
               back after); for vanilla, SkipTracer.esm is turned off in plugins.txt for that session and put back. Each session is one sktr_game.py run (bat start: coc or load, harness log, self quit,
               restore); then the full Papyrus.0.log is copied and the save the harness made is found.
               evidence\\sessions\\<id>\\, evidence\\runs.json. Stops at the first failed session.
               --base-save <stem>: the fallback when the harness cannot give a coc start a home ship: the vanilla
               session loads that save (Stephen's own game past the Frontier hand-over, SkipTracer.esm off; open item
               N25) instead of a coc start, and saves it again as the base save.
  status       print runs.json as one line per session.

Sessions and what the gates read (tools/gates/wp-005/check-sessions.mjs, check-init-log.mjs):
  vanilla   coc start, SkipTracer.esm off, harness VANILLA gives the home ship, save SkTr005_vanilla (the base save)
  scratch   coc start, plugin on, harness gives the home ship, FIRST (no save)        (scratch start; -release pair: dev)
  midsave   load SkTr005_vanilla with the plugin on, CHECK_SAVE, save SkTr005_mid     (mid-save install)
  reload1-4 load SkTr005_mid, CHECK                                                   (five reloads)
  reload5   load SkTr005_mid, CHECK_SAVE, save SkTr005_quit                           (fifth reload; quit to desktop)
  quitb     load SkTr005_quit, CHECK_SETDEBUG_SAVE (SkTr_G_DebugMode=1), save SkTr005_debug  (load after the quit)
  shot      load SkTr005_debug, SHOT: window captures while the debug Message shows   (debug message on load)
  flagsrel  coc start, plugin on, home ship given, Log.pex WITH -release, FIRST        (-release pair: release)
  journal   load SkTr005_debug, JOURNAL hold (a person or computer use opens the journal; manual gate)
  newgame   Stephen's N25 case: no coc; he starts a New Game from the menu and plays until the Frontier is his
            home ship (Core waits for it, MASTER-PLAN 2.10); the harness then checks, and quits the game.
Home ship: a coc start skips MQ101, so the player has no home ship and SkTr_Core waits for one (MASTER-PLAN 2.10).
In every coc session (give_ship) the harness hands the player the vanilla Frontier through the vanilla quest
SQ_PlayerShip (ResetHomeShip, as MQ101 does; SkTr_Harness005.GiveShip cites the lines). Sessions that load a save get
the ship from the save: the base save (vanilla) carries it to midsave, reload1-5, quitb, shot and journal.
Each launch is a fresh game process: "five reloads" are five launches that each load the same save (a reload inside
one session needs window input; docs/parts/WP-005/plan-edits.md).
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
import time
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(REPO / "tools" / "pc"))
from sktr_common import dev_path, guard_write, read_text, sha256_file, write_text_lf  # noqa: E402
import sktr_mo2  # noqa: E402

HERE = Path(__file__).resolve().parent
HARNESS_DIR = HERE / "harness"
HARNESS_SPEC = HARNESS_DIR / "records" / "harness005.yaml"
HARNESS_CONFIG = HARNESS_DIR / "records.config.json"
HARNESS_PSC = HARNESS_DIR / "SkTr_Harness005.psc"
EVIDENCE = REPO / "tests" / "gates" / "WP-005" / "evidence"
CORE_LOCK = REPO / "plugin" / "records" / "formids.lock.json"
USER_LOG = "SkTr_Harness005"
CORE_MOD = "SkipTracer-work"  # WP-004's work mod (build.ps1 esmSource); deploy adds the dev .pex beside the plugin
HARNESS_MOD = "SkTr-Harness005"
CORE_PLUGIN = "SkipTracer.esm"
HARNESS_PLUGIN = "SkTr_Harness005.esm"
COC_CELL = "NewAtlantisSpaceport"  # saving works there (WP-002 dev-session.md); QASmoke refuses saves
PAPYRUS_INI = ("Papyrus:bEnableLogging=1", "Papyrus:bEnableTrace=1", "Papyrus:bLoadDebugInformation=1")
MODES = ("VANILLA", "FIRST", "CHECK", "CHECK_SAVE", "CHECK_SETDEBUG_SAVE", "SHOT", "JOURNAL")


class Session:
    def __init__(self, sid, mode, start, core=True, save="", release=False, hold=20.0, ready=300.0, timeout=900.0,
                 manual=False):
        assert mode in MODES, mode
        self.id, self.mode, self.start, self.core, self.save = sid, mode, start, core, save
        self.release, self.hold, self.ready, self.timeout, self.manual = release, hold, ready, timeout, manual
        # a coc start has no home ship (it skips MQ101): the harness gives one. Loads inherit it; the menu New Game
        # gets the Frontier from MQ101 itself.
        self.give_ship = start == "coc"


SESSIONS = [
    Session("vanilla", "VANILLA", "coc", core=False, save="SkTr005_vanilla"),
    Session("scratch", "FIRST", "coc"),
    Session("midsave", "CHECK_SAVE", "load:vanilla", save="SkTr005_mid"),
    Session("reload1", "CHECK", "load:midsave"),
    Session("reload2", "CHECK", "load:midsave"),
    Session("reload3", "CHECK", "load:midsave"),
    Session("reload4", "CHECK", "load:midsave"),
    Session("reload5", "CHECK_SAVE", "load:midsave", save="SkTr005_quit"),
    Session("quitb", "CHECK_SETDEBUG_SAVE", "load:reload5", save="SkTr005_debug"),
    Session("shot", "SHOT", "load:quitb", hold=20.0),
    Session("flagsrel", "FIRST", "coc", release=True),
    Session("journal", "JOURNAL", "load:quitb", hold=240.0, timeout=1200.0, manual=True),
    Session("newgame", "FIRST", "menu", ready=3000.0, timeout=3900.0, manual=True),
]
BY_ID = {s.id: s for s in SESSIONS}
DEFAULT_CHAIN = [s.id for s in SESSIONS if not s.manual]


# ------------------------------------------------------------------ pure helpers (unit-tested in the cloud)

def lock_ids(lock_path: Path = CORE_LOCK) -> dict:
    ids = json.loads(read_text(lock_path))["ids"]
    return {"CoreFormId": int(ids["SkTr_Core"]["formId"], 16), "DebugModeFormId": int(ids["SkTr_G_DebugMode"]["formId"], 16)}


def variant_spec(template: str, s: Session, save_method: str = "byname", lock=None) -> str:
    """The harness spec with this session's values. Every replaced property must be in the template exactly once."""
    lock = lock or lock_ids()
    values = {
        "Mode": s.mode, "SaveName": s.save, "SessionId": s.id, "SaveMethod": save_method,
        "GiveHomeShip": s.give_ship, "HoldSeconds": float(s.hold), "ReadyTimeout": float(s.ready),
        "CoreFormId": lock["CoreFormId"], "DebugModeFormId": lock["DebugModeFormId"],
    }
    out = template
    for name, val in values.items():
        pat = re.compile(r"(\{name: %s, type: (\w+), value: )([^}]*)(\})" % re.escape(name))
        hits = pat.findall(out)
        if len(hits) != 1:
            raise ValueError("harness spec: property %s found %d times (want 1)" % (name, len(hits)))
        if isinstance(val, bool):
            lit = "true" if val else "false"
        elif isinstance(val, str):
            lit = json.dumps(val)
        elif isinstance(val, float):
            lit = repr(val)
        else:
            lit = str(int(val))
        out = pat.sub(lambda m: m.group(1) + lit + m.group(4), out)
    return out


def bat_lines(s: Session, state: dict, base_save: str = "") -> list:
    if base_save and s.id == "vanilla":
        return ["load " + base_save]  # fallback: Stephen's own save past the Frontier hand-over (N25)
    if s.start == "coc":
        return ["coc " + COC_CELL]
    if s.start == "menu":
        return ["help"]  # the bat must hold a line (sktr_game.py); New Game is Stephen's click
    if s.start.startswith("load:"):
        src = s.start.split(":", 1)[1]
        stem = (state.get("sessions", {}).get(src) or {}).get("save_stem")
        if not stem:
            raise RuntimeError("session %s loads the save of %s, which has no recorded save (run %s first)" % (s.id, src, src))
        return ["load " + stem]
    raise ValueError("bad start %r" % s.start)


def chain(only=None, from_=None) -> list:
    if only:
        bad = [i for i in only if i not in BY_ID]
        if bad:
            raise ValueError("unknown session(s): " + ", ".join(bad))
        return list(only)
    ids = list(DEFAULT_CHAIN)
    if from_:
        if from_ not in ids:
            raise ValueError("unknown --from session " + from_)
        ids = ids[ids.index(from_):]
    return ids


def game_args(s: Session, out: Path, profile: str, bats: list) -> list:
    args = ["run", "--id", "wp005-" + s.id, "--profile", profile, "--user-log", USER_LOG,
            "--timeout", str(int(s.timeout)), "--out", str(out)]
    for b in bats:
        args += ["--bat-line", b]
    for kv in PAPYRUS_INI:
        args += ["--ini", kv]
    args += ["--mod", HARNESS_MOD, "--plugin", HARNESS_PLUGIN]
    if s.core:
        args += ["--mod", CORE_MOD, "--plugin", CORE_PLUGIN]
    return args


def find_save(saves_dir: Path, name: str, since: float):
    """The save this session made: a .sfs written at or after `since`; one whose stem contains `name` first,
    else the newest (Game.RequestSave names its own file)."""
    if not saves_dir.is_dir():
        return None
    new = [p for p in saves_dir.glob("*.sfs") if p.stat().st_mtime >= since - 1]
    if not new:
        return None
    named = [p for p in new if name and name.lower() in p.stem.lower()]
    pool = named or new
    return max(pool, key=lambda p: p.stat().st_mtime)


def active_conflicts(plugins_lines: list) -> list:
    """The harness plugin must not be on in the profile itself: each run enables it and sktr_game restores the list.
    (SkipTracer.esm may be on: WP-004 enabled the work mod; the vanilla session turns it off for itself.)"""
    act = {p.lower() for p in sktr_mo2.active_plugins(plugins_lines)}
    return [p for p in (HARNESS_PLUGIN,) if p.lower() in act]


def redact(text: str) -> str:
    prof = os.environ.get("USERPROFILE")
    if prof and len(prof) > 3:
        text = re.sub(re.escape(prof.rstrip("\\/")), lambda m: "C:\\Users\\USER", text, flags=re.I)
    return text


def utc() -> str:
    return _dt.datetime.now(_dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def load_state(path: Path) -> dict:
    return json.loads(read_text(path)) if path.is_file() else {"format": "sktr-wp005-runs/1", "sessions": {}}


def save_state(path: Path, state: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(path, json.dumps(state, indent=1, sort_keys=True) + "\n")


# ------------------------------------------------------------------ bor steps

def scratch() -> Path:
    return dev_path("scratch", "WP005")


def venv_python() -> str:
    return sys.executable


def cmd_variants(a) -> int:
    template = read_text(HARNESS_SPEC)
    rows, ok = [], True
    for s in SESSIONS:
        vdir = guard_write(scratch() / "variants" / s.id)
        if vdir.exists():
            shutil.rmtree(vdir)
        (vdir / "specs").mkdir(parents=True)
        write_text_lf(vdir / "specs" / "harness005.yaml", variant_spec(template, s, a.save_method))
        cmd = [venv_python(), str(REPO / "tools" / "records" / "sktr_records.py"), "--config", str(HARNESS_CONFIG), "build",
               "--frozen", "--specs", str(vdir / "specs"), "--out", str(vdir / "out"), "--data", "none"]
        r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
        log = EVIDENCE / "variants" / ("build-%s.txt" % s.id)
        log.parent.mkdir(parents=True, exist_ok=True)
        write_text_lf(log, redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
        esm = vdir / "out" / HARNESS_PLUGIN
        good = r.returncode == 0 and esm.is_file()
        ok = ok and good
        rows.append({"session": s.id, "mode": s.mode, "save": s.save, "give_home_ship": s.give_ship, "exit": r.returncode,
                     "sha256": sha256_file(esm) if esm.is_file() else "MISSING"})
        print("%-9s %-20s %s" % (s.id, s.mode, "OK" if good else "FAILED (see %s)" % log.name))
    save_state(EVIDENCE / "harness-variants.json", {"format": "sktr-wp005-variants/1", "recorded_utc": utc(),
                                                     "save_method": a.save_method,
                                                     "variants": rows})
    print("VARIANTS OK" if ok else "VARIANTS FAILED")
    return 0 if ok else 1


def build_config(path: str) -> dict:
    p = Path(path) if path else dev_path("build.config.json")
    if not p.is_file():
        raise SystemExit("ERROR: no build config at %s (docs/parts/WP-004/bor-run.md C2 makes it)" % p)
    return json.loads(read_text(p))


def compile_one(cfg: dict, src_root: Path, rel: str, out: Path, imports: list, release: bool, log: Path) -> dict:
    args = [rel, "-f=" + cfg["papyrusFlags"], "-i=" + ";".join(str(i) for i in imports), "-o=" + str(out)]
    if release:
        args.append("-release")
    out.mkdir(parents=True, exist_ok=True)
    r = subprocess.run([cfg["papyrusCompiler"]] + args, cwd=str(src_root), capture_output=True, text=True,
                       encoding="utf-8", errors="replace")
    pex = out / Path(rel).with_suffix(".pex")
    log.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(log, redact("COMMAND=PapyrusCompiler.exe %s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(args), r.returncode, r.stdout, r.stderr)))
    return {"script": rel.replace("\\", "/"), "release": release, "exit": r.returncode,
            "pex": sha256_file(pex) if pex.is_file() else "MISSING", "log": log.name}


def cmd_compile(a) -> int:
    cfg = build_config(a.config)
    src = REPO / "scripts" / "Source"
    vanilla = [Path(v) for v in cfg.get("vanillaSourceDirs", [])]
    base = guard_write(scratch() / "pex")
    if base.exists():
        shutil.rmtree(base)
    ev = EVIDENCE / "compile"
    dev, rows = [], []
    for p in sorted(src.rglob("*.psc")):
        rel = str(p.relative_to(src))
        dev.append(compile_one(cfg, src, rel, base / "dev", [src] + vanilla, False, ev / ("dev-" + rel.replace(os.sep, "_").replace("/", "_") + ".txt")))
    rel_log = compile_one(cfg, src, os.path.join("SkTr", "Log.psc"), base / "release", [src] + vanilla, True, ev / "release-SkTr_Log.psc.txt")
    harness = compile_one(cfg, HARNESS_DIR, HARNESS_PSC.name, base / "harness", [HARNESS_DIR, src] + vanilla, False, ev / "harness-SkTr_Harness005.psc.txt")
    rows = {"format": "sktr-wp005-compile/1", "recorded_utc": utc(), "psc_count": len(dev),
            "dev": dev, "release": rel_log, "harness": harness}
    save_state(EVIDENCE / "compile.json", rows)
    bad = [r for r in dev + [rel_log, harness] if r["exit"] != 0 or r["pex"] == "MISSING"]
    for r in bad:
        print("FAILED %s (release=%s) see %s" % (r["script"], r["release"], r["log"]))
    print("compiled dev=%d release=1 harness=1 failed=%d" % (len(dev), len(bad)))
    print("COMPILE OK" if not bad else "COMPILE FAILED")
    return 0 if not bad else 1


def mod_dir(name: str) -> Path:
    return dev_path("MO2", "mods", name)


def cmd_deploy(a) -> int:
    sktr_mo2.require_closed()
    esm = Path(a.esm)
    if not esm.is_file():
        raise SystemExit("ERROR: no plugin at %s" % esm)
    dev_pex = scratch() / "pex" / "dev"
    hpex = scratch() / "pex" / "harness" / "SkTr_Harness005.pex"
    if not dev_pex.is_dir() or not hpex.is_file():
        raise SystemExit("ERROR: run 'compile' first (no %s or %s)" % (dev_pex, hpex))
    core, harness = guard_write(mod_dir(CORE_MOD)), guard_write(mod_dir(HARNESS_MOD))
    # the work mod may hold other files of other packages: replace only the plugin and its Scripts folder
    if (core / "Scripts").exists():
        shutil.rmtree(core / "Scripts")
    if harness.exists():
        shutil.rmtree(harness)
    (core / "Scripts").mkdir(parents=True)
    shutil.copy2(esm, core / CORE_PLUGIN)
    files = []
    for p in sorted(dev_pex.rglob("*.pex")):
        to = core / "Scripts" / p.relative_to(dev_pex)
        to.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(p, to)
        files.append({"file": to.relative_to(core).as_posix(), "sha256": sha256_file(to)})
    (harness / "Scripts").mkdir(parents=True)
    shutil.copy2(hpex, harness / "Scripts" / hpex.name)
    rec = {"format": "sktr-wp005-deploy/1", "recorded_utc": utc(), "core_mod": CORE_MOD, "harness_mod": HARNESS_MOD,
           "esm_sha256": sha256_file(core / CORE_PLUGIN), "pex": files,
           "harness_pex_sha256": sha256_file(harness / "Scripts" / hpex.name)}
    save_state(EVIDENCE / "deploy.json", rec)
    print("deployed %s + %d pex to %s; harness pex to %s" % (CORE_PLUGIN, len(files), CORE_MOD, HARNESS_MOD))
    print("DEPLOY OK")
    return 0


def user_log_path() -> Path:
    import sktr_game
    return sktr_game.mygames() / "Logs" / "Script" / "User" / ("%s.0.log" % USER_LOG)


def papyrus_log_path() -> Path:
    import sktr_game
    return sktr_game.mygames() / "Logs" / "Script" / "Papyrus.0.log"


def shots_during(popen, s: Session, out: Path, poll: float = 1.0) -> list:
    """SHOT session: when the harness logs shot-now, take window captures (sktr_shot.py --window, PrintWindow; no
    input) every 1.5 s for 15 s. The PNGs stay on bor; their paths and hashes go to shots.txt."""
    taken, ul = [], user_log_path()
    while popen.poll() is None:
        text = read_text(ul) if ul.is_file() else ""
        if re.search(r"SKTR\|H005\|shot-now", text) and re.search(r"session=shot\b", text, re.I):
            for k in range(10):
                r = subprocess.run([venv_python(), str(REPO / "tools" / "pc" / "sktr_shot.py"), "WP005", "debugmsg-%02d" % k,
                                    "--epoch", "E1", "--window", "Starfield.exe"], capture_output=True, text=True,
                                   encoding="utf-8", errors="replace")
                taken.append("exit=%d %s" % (r.returncode, (r.stdout + r.stderr).strip().replace("\n", " | ")))
                time.sleep(1.5)
            break
        time.sleep(poll)
    write_text_lf(out / "shots.txt", redact("\n".join(taken) + "\n"))
    return taken


def run_session(s: Session, state: dict, profile: str, runner=None, base_save: str = "") -> int:
    out = EVIDENCE / "sessions" / s.id
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    variant = scratch() / "variants" / s.id / "out" / HARNESS_PLUGIN
    if not variant.is_file():
        raise SystemExit("ERROR: no harness variant for %s (run 'variants')" % s.id)
    shutil.copy2(variant, guard_write(mod_dir(HARNESS_MOD) / HARNESS_PLUGIN))
    log_target = mod_dir(CORE_MOD) / "Scripts" / "SkTr" / "Log.pex"
    kept = None
    if s.release:
        rel = scratch() / "pex" / "release" / "SkTr" / "Log.pex"
        if not rel.is_file():
            raise SystemExit("ERROR: no -release Log.pex (run 'compile')")
        kept = scratch() / "Log.dev.pex"
        shutil.copy2(log_target, guard_write(kept))
        shutil.copy2(rel, guard_write(log_target))
    plugins = sktr_mo2.profile_dir(profile) / "plugins.txt"
    plugins_before = None
    if not s.core:
        # the core plugin off for this session only; sktr_game backs up and restores the list as it finds it
        plugins_before = sktr_mo2.read_list(plugins)
        sktr_mo2.write_list(plugins, sktr_mo2.set_plugin(plugins_before, CORE_PLUGIN, False))
    rec = {"mode": s.mode, "started_utc": utc(), "variant_sha256": sha256_file(variant),
           "log_pex_sha256": sha256_file(log_target) if log_target.is_file() else "MISSING", "release": s.release}
    since = time.time()
    try:
        bats = bat_lines(s, state, base_save)
        rec["bat"] = bats
        rec["give_home_ship"] = s.give_ship
        cmd = [venv_python(), str(REPO / "tools" / "pc" / "sktr_game.py")] + game_args(s, out, profile, bats)
        if runner:
            code = runner(cmd, s, out)
        else:
            popen = subprocess.Popen(cmd, cwd=str(REPO))
            if s.mode == "SHOT":
                rec["shots"] = len(shots_during(popen, s, out))
            code = popen.wait()
    finally:
        if plugins_before is not None:
            sktr_mo2.write_list(plugins, plugins_before)
            rec["plugins_restored"] = sktr_mo2.read_list(plugins) == plugins_before
        if kept is not None:
            shutil.copy2(kept, log_target)
            rec["log_pex_restored_sha256"] = sha256_file(log_target)
    rec["exit"] = code
    pap = papyrus_log_path()
    if pap.is_file():
        write_text_lf(out / "papyrus.log", redact(read_text(pap)))
    rec["papyrus_copied"] = pap.is_file()
    if s.save:
        found = find_save(sktr_mo2.profile_dir(profile) / "saves", s.save, since)
        rec["save_stem"] = found.stem if found else None
        if not found and code == 0:
            code = rec["exit"] = 8
            rec["error"] = "no save written during the session"
    rec["finished_utc"] = utc()
    state.setdefault("sessions", {})[s.id] = rec
    return code


def cmd_run(a, runner=None) -> int:
    if not runner:
        sktr_mo2.require_closed()
    conflicts = active_conflicts(sktr_mo2.read_list(sktr_mo2.profile_dir(a.profile) / "plugins.txt"))
    if conflicts:
        print("ERROR: %s active in profile %s; turn it off (each run turns it on and back off)" % (", ".join(conflicts), a.profile), file=sys.stderr)
        return 9
    state_path = EVIDENCE / "runs.json"
    state = load_state(state_path)
    ids = chain(a.only.split(",") if a.only else None, a.from_)
    for sid in ids:
        s = BY_ID[sid]
        print("== session %s (%s, start %s)" % (s.id, s.mode, s.start))
        code = run_session(s, state, a.profile, runner, getattr(a, "base_save", "") or "")
        save_state(state_path, state)
        print("   exit=%d save=%s" % (code, state["sessions"][sid].get("save_stem")))
        if code != 0 and not a.keep_going:
            print("RUNS STOPPED at %s (exit %d)" % (sid, code))
            return code
    print("RUNS DONE " + " ".join(ids))
    return 0


def cmd_status(a) -> int:
    state = load_state(EVIDENCE / "runs.json")
    for sid, r in sorted(state.get("sessions", {}).items()):
        print("%-9s exit=%s mode=%s save=%s" % (sid, r.get("exit"), r.get("mode"), r.get("save_stem")))
    return 0


def main(argv=None, runner=None) -> int:
    ap = argparse.ArgumentParser(prog="wp005_runs.py", description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    v = sub.add_parser("variants")
    v.add_argument("--save-method", choices=("byname", "request"), default="byname")
    c = sub.add_parser("compile")
    c.add_argument("--config", default="")
    d = sub.add_parser("deploy")
    d.add_argument("--esm", required=True)
    r = sub.add_parser("run")
    r.add_argument("--profile", default="SkTr-dev")
    r.add_argument("--only")
    r.add_argument("--from", dest="from_")
    r.add_argument("--keep-going", action="store_true")
    r.add_argument("--base-save", default="", help="fallback base save stem for the vanilla session (bor-run.md)")
    sub.add_parser("status")
    a = ap.parse_args(argv)
    if a.cmd == "variants":
        return cmd_variants(a)
    if a.cmd == "compile":
        return cmd_compile(a)
    if a.cmd == "deploy":
        return cmd_deploy(a)
    if a.cmd == "run":
        return cmd_run(a, runner)
    return cmd_status(a)


if __name__ == "__main__":
    raise SystemExit(main())
