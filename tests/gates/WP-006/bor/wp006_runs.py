"""wp006_runs.py: the WP-006 in-game runs on bor, text only (leaf-wp-006.2; docs/parts/WP-006/bor-run.md).

Run through the venv (never a bare python3):
    .venv\\Scripts\\python.exe tests\\gates\\WP-006\\bor\\wp006_runs.py <command> ...

Commands ("variants", "compile", "deploy", "status" are windowless; "run" starts the game: PC free only):
  variants   one harness spec per session into <scratch>\\variants\\<id>\\specs (Mode, SessionId, TargetCellFormId,
             HoldSeconds), each built with tools\\records (frozen harness lock) into <scratch>\\variants\\<id>\\out\\
             SkTr_Harness006.esm; evidence\\harness-variants.json lists their hashes.
  compile    PapyrusCompiler from E:\\SkipTracerDev\\build.config.json, one script per call: every .psc under scripts\\Source
             (dev pex, no -release: the SKTR lines are Debug.Trace, which -release strips; WP-005) and the harness script.
             One log per call under evidence\\compile\\; evidence\\compile.json.
  deploy     SkipTracer.esm (--esm) and the dev pex into the MO2 mod SkipTracer-work, the harness pex into SkTr-Harness006
             (MO2 closed); removes our own stale archives ("SkipTracer - *.ba2") from SkipTracer-work first, never any
             other file; evidence\\deploy.json lists them.
  run        the session chain (default: cell holding refuse verbs; "hold" and "term" only when named: they wait for a
             person or a computer-use block at the window). Each session is one tools\\pc\\sktr_game.py run (bat start "coc <cell>", harness log, self quit,
             restore); the full Papyrus.0.log is copied to evidence\\sessions\\<id>\\papyrus.log. evidence\\runs.json.
  status     runs.json as one line per session.
  console-id [--profile SkTr-dev] [--log <harness user log or papyrus log>]
             the console FormID of SkTr_DebugCmd ("setstage <ID> 20"; the console keeps no EditorIDs at runtime):
             FD<medium slot><local ID>, the slot counted from the profile (plugins.txt with the session's two plugins
             switched on, the engine order of sktr_mo2.effective_order, each plugin's header flags read from the
             enabled MO2 mods or Stock Game\Data); with --log (or the live harness user log if it exists) it also reads
             the ID the game logged at hold-now and prints MATCH or MISMATCH (the logged one wins). Windowless.

Sessions (what the gates read: tools/gates/wp-006/check-debug-log.mjs on the copied logs, check-harness-log in this file):
  cell      coc SkTr_TestCell, CELL: the coc start lands in the test cell and the floor holds  (acceptance: coc works)
  holding   coc SkTr_HoldingCell, CELL: the same for the holding cell (the console way in that the acceptance allows)
  refuse    coc SkTr_TestCell, REFUSE: debug mode 0, every verb through SkTr:Debug.Run -> one refusal line each
  verbs     coc SkTr_TestCell, VERBS: debug mode 1, every verb, mark, two dumps, audit control, seq selftest50, the
            SkTr_DebugCmd stage set twice, wait 2, debug mode 0 again
  hold      coc SkTr_TestCell, HOLD: debug mode 1, Arg1 = 1, hold 600 s for the computer-use block (the console lines),
            then quit                                                                          (manual: computer use)
  term      the same HOLD build and start, its own evidence folder: Stephen runs the 27 debug terminal items by hand
            (WP-006 b11: the STARWARE menu's keyboard focus is unreliable for a script and the mouse cannot move its
            cursor), then it quits by itself; timeout 1800 s because the hold timer pauses while the terminal is open
                                                                                               (manual: Stephen)
Home ship: every session is a coc start, so the harness gives the vanilla Frontier first (WP-005 GiveShip).
"""

from __future__ import annotations

import argparse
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
sys.path.insert(0, str(REPO / "tests" / "gates" / "WP-005" / "bor"))
from sktr_common import dev_path, guard_write, read_text, sha256_file, write_text_lf  # noqa: E402
import sktr_mo2  # noqa: E402
from wp005_runs import build_config, compile_one, redact, utc  # noqa: E402

HERE = Path(__file__).resolve().parent
HARNESS_DIR = HERE / "harness"
HARNESS_SPEC = HARNESS_DIR / "records" / "harness006.yaml"
HARNESS_CONFIG = HARNESS_DIR / "records.config.json"
HARNESS_PSC = HARNESS_DIR / "SkTr_Harness006.psc"
EVIDENCE = REPO / "tests" / "gates" / "WP-006" / "evidence"
CORE_LOCK = REPO / "plugin" / "records" / "formids.lock.json"
USER_LOG = "SkTr_Harness006"
CORE_MOD = "SkipTracer-work"
HARNESS_MOD = "SkTr-Harness006"
CORE_PLUGIN = "SkipTracer.esm"
HARNESS_PLUGIN = "SkTr_Harness006.esm"
PAPYRUS_INI = ("Papyrus:bEnableLogging=1", "Papyrus:bEnableTrace=1", "Papyrus:bLoadDebugInformation=1")
MODES = ("CELL", "REFUSE", "VERBS", "HOLD")
# the IDs the harness spec carries, by property name -> EditorID in plugin/records/formids.lock.json
LOCK_PROPS = {"CoreFormId": "SkTr_Core", "DbgArg1FormId": "SkTr_G_DbgArg1", "DebugCmdFormId": "SkTr_DebugCmd",
              "DebugModeFormId": "SkTr_G_DebugMode", "TerminalRefFormId": "SkTr_TestCell_DebugTerminalRef"}
# TES4 header record flags (Starfield): 0x100 small ("light") plugin, 0x400 medium plugin (esm-check.mjs, WP-004)
FLAG_SMALL, FLAG_MEDIUM = 0x100, 0x400
# Our own plugin's archives ("SkipTracer - Main.ba2", "SkipTracer - Textures.ba2", ...; packaging/archive2-manifest.json).
# deploy removes them from SkipTracer-work (WP-006 b21 fix 4): a package deployed earlier (wp044_runs.py deploy,
# build.ps1) leaves an archive whose scripts are older than the loose dev .pex this deploy puts there.
OWN_ARCHIVE_RE = re.compile(r"^SkipTracer - .+\.ba2$", re.I)


class Session:
    def __init__(self, sid, mode, cell, hold=600.0, timeout=900.0, manual=False):
        assert mode in MODES, mode
        assert cell in ("SkTr_TestCell", "SkTr_HoldingCell"), cell
        self.id, self.mode, self.cell, self.hold, self.timeout, self.manual = sid, mode, cell, hold, timeout, manual


SESSIONS = [
    Session("cell", "CELL", "SkTr_TestCell"),
    Session("holding", "CELL", "SkTr_HoldingCell"),
    Session("refuse", "REFUSE", "SkTr_TestCell"),
    Session("verbs", "VERBS", "SkTr_TestCell"),
    Session("hold", "HOLD", "SkTr_TestCell", hold=600.0, timeout=1200.0, manual=True),
    Session("term", "HOLD", "SkTr_TestCell", hold=600.0, timeout=1800.0, manual=True),
]
BY_ID = {s.id: s for s in SESSIONS}
DEFAULT_CHAIN = [s.id for s in SESSIONS if not s.manual]


# ------------------------------------------------------------------ pure helpers (unit-tested in the cloud)

def lock_ids(lock_path: Path = CORE_LOCK) -> dict:
    ids = json.loads(read_text(lock_path))["ids"]
    out = {prop: int(ids[edid]["formId"], 16) for prop, edid in LOCK_PROPS.items()}
    out["cells"] = {c: int(ids[c]["formId"], 16) for c in ("SkTr_TestCell", "SkTr_HoldingCell")}
    return out


def variant_spec(template: str, s: Session, lock=None) -> str:
    """The harness spec with this session's values. Every replaced property must be in the template exactly once."""
    lock = lock or lock_ids()
    values = {"Mode": s.mode, "SessionId": s.id, "HoldSeconds": float(s.hold), "TargetCellFormId": lock["cells"][s.cell]}
    values.update({k: lock[k] for k in LOCK_PROPS})
    out = template
    for name, val in values.items():
        pat = re.compile(r"(\{name: %s, type: (\w+), value: )([^}]*)(\})" % re.escape(name))
        if len(pat.findall(out)) != 1:
            raise ValueError("harness spec: property %s found %d times (want 1)" % (name, len(pat.findall(out))))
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


def bat_lines(s: Session) -> list:
    return ["coc " + s.cell]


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


def game_args(s: Session, out: Path, profile: str) -> list:
    args = ["run", "--id", "wp006-" + s.id, "--profile", profile, "--user-log", USER_LOG,
            "--timeout", str(int(s.timeout)), "--out", str(out)]
    for b in bat_lines(s):
        args += ["--bat-line", b]
    for kv in PAPYRUS_INI:
        args += ["--ini", kv]
    return args + ["--mod", HARNESS_MOD, "--plugin", HARNESS_PLUGIN, "--mod", CORE_MOD, "--plugin", CORE_PLUGIN]


HLINE = re.compile(r"SKTR\|H006\|([A-Za-z0-9_.-]+)\|(PASS|FAIL)\b(.*)$", re.I)
DONE = re.compile(r"SKTR\|DONE\|H006\|mode=(\w+) pass=(\d+) fail=(\d+)", re.I)


def harness_result(text: str) -> dict:
    """PASS/FAIL items and the DONE line of one session's harness lines (user log or Papyrus log)."""
    items, done = {}, None
    for line in text.splitlines():
        m = HLINE.search(line)
        if m:
            items.setdefault(m.group(1).lower(), []).append(m.group(2).upper())
        d = DONE.search(line)
        if d:
            done = {"mode": d.group(1).upper(), "pass": int(d.group(2)), "fail": int(d.group(3))}
    return {"items": items, "done": done}


def check_harness(text: str, mode: str, want_items: list) -> list:
    """Problems with a session's harness lines: a DONE line of that mode with fail=0, and every wanted item PASS."""
    r = harness_result(text)
    problems = []
    if not r["done"]:
        problems.append("no SKTR|DONE|H006 line (the run did not finish)")
    else:
        if r["done"]["mode"] != mode.upper():
            problems.append("DONE mode %s, want %s" % (r["done"]["mode"], mode))
        if r["done"]["fail"]:
            problems.append("DONE fail=%d" % r["done"]["fail"])
    for it in want_items:
        got = r["items"].get(it.lower())
        if not got or "FAIL" in got:
            problems.append("item %s: %s" % (it, ",".join(got) if got else "missing"))
    return problems


def load_state(path: Path) -> dict:
    return json.loads(read_text(path)) if path.is_file() else {"format": "sktr-wp006-runs/1", "sessions": {}}


def save_state(path: Path, state: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(path, json.dumps(state, indent=1, sort_keys=True) + "\n")


# ------------------------------------------------------------------ bor steps

def scratch() -> Path:
    return dev_path("scratch", "WP006")


def venv_python() -> str:
    return sys.executable


def mod_dir(name: str) -> Path:
    return dev_path("MO2", "mods", name)


def cmd_variants(a) -> int:
    template = read_text(HARNESS_SPEC)
    rows, ok = [], True
    for s in SESSIONS:
        vdir = guard_write(scratch() / "variants" / s.id)
        if vdir.exists():
            shutil.rmtree(vdir)
        (vdir / "specs").mkdir(parents=True)
        write_text_lf(vdir / "specs" / "harness006.yaml", variant_spec(template, s))
        cmd = [venv_python(), str(REPO / "tools" / "records" / "sktr_records.py"), "--config", str(HARNESS_CONFIG), "build",
               "--frozen", "--specs", str(vdir / "specs"), "--out", str(vdir / "out"), "--data", "none"]
        r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
        log = EVIDENCE / "variants" / ("build-%s.txt" % s.id)
        log.parent.mkdir(parents=True, exist_ok=True)
        write_text_lf(log, redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
        esm = vdir / "out" / HARNESS_PLUGIN
        good = r.returncode == 0 and esm.is_file()
        ok = ok and good
        rows.append({"session": s.id, "mode": s.mode, "cell": s.cell, "exit": r.returncode,
                     "sha256": sha256_file(esm) if esm.is_file() else "MISSING"})
        print("%-8s %-7s %s" % (s.id, s.mode, "OK" if good else "FAILED (see %s)" % log.name))
    save_state(EVIDENCE / "harness-variants.json", {"format": "sktr-wp006-variants/1", "recorded_utc": utc(), "variants": rows})
    print("VARIANTS OK" if ok else "VARIANTS FAILED")
    return 0 if ok else 1


def cmd_compile(a) -> int:
    cfg = build_config(a.config)
    src = REPO / "scripts" / "Source"
    vanilla = [Path(v) for v in cfg.get("vanillaSourceDirs", [])]
    base = guard_write(scratch() / "pex")
    if base.exists():
        shutil.rmtree(base)
    ev = EVIDENCE / "compile"
    dev = []
    for p in sorted(src.rglob("*.psc")):
        rel = str(p.relative_to(src))
        dev.append(compile_one(cfg, src, rel, base / "dev", [src] + vanilla, False, ev / ("dev-" + rel.replace(os.sep, "_").replace("/", "_") + ".txt")))
    harness = compile_one(cfg, HARNESS_DIR, HARNESS_PSC.name, base / "harness", [HARNESS_DIR, src] + vanilla, False, ev / "harness-SkTr_Harness006.psc.txt")
    save_state(EVIDENCE / "compile.json", {"format": "sktr-wp006-compile/1", "recorded_utc": utc(), "psc_count": len(dev),
                                           "dev": dev, "harness": harness})
    bad = [r for r in dev + [harness] if r["exit"] != 0 or r["pex"] == "MISSING"]
    for r in bad:
        print("FAILED %s see %s" % (r["script"], r["log"]))
    print("compiled dev=%d harness=1 failed=%d" % (len(dev), len(bad)))
    print("COMPILE OK" if not bad else "COMPILE FAILED")
    return 0 if not bad else 1


def cmd_deploy(a) -> int:
    sktr_mo2.require_closed()
    esm = Path(a.esm)
    if not esm.is_file():
        raise SystemExit("ERROR: no plugin at %s" % esm)
    dev_pex = scratch() / "pex" / "dev"
    hpex = scratch() / "pex" / "harness" / "SkTr_Harness006.pex"
    if not dev_pex.is_dir() or not hpex.is_file():
        raise SystemExit("ERROR: run 'compile' first (no %s or %s)" % (dev_pex, hpex))
    core, harness = guard_write(mod_dir(CORE_MOD)), guard_write(mod_dir(HARNESS_MOD))
    if (core / "Scripts").exists():
        shutil.rmtree(core / "Scripts")
    if harness.exists():
        shutil.rmtree(harness)
    removed = []
    if core.is_dir():
        for old in sorted(core.iterdir()):
            if old.is_file() and OWN_ARCHIVE_RE.match(old.name):
                old.unlink()
                removed.append(old.name)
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
    save_state(EVIDENCE / "deploy.json", {"format": "sktr-wp006-deploy/1", "recorded_utc": utc(), "core_mod": CORE_MOD,
                                          "harness_mod": HARNESS_MOD, "esm_sha256": sha256_file(core / CORE_PLUGIN),
                                          "pex": files, "harness_pex_sha256": sha256_file(harness / "Scripts" / hpex.name),
                                          "removed_archives": removed})
    for name in removed:
        print("removed stale archive %s/%s" % (CORE_MOD, name))
    print("deployed %s + %d pex to %s; harness pex to %s" % (CORE_PLUGIN, len(files), CORE_MOD, HARNESS_MOD))
    print("DEPLOY OK")
    return 0


def papyrus_log_path() -> Path:
    import sktr_game
    return sktr_game.mygames() / "Logs" / "Script" / "Papyrus.0.log"


def run_session(s: Session, state: dict, profile: str, runner=None) -> int:
    out = EVIDENCE / "sessions" / s.id
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    variant = scratch() / "variants" / s.id / "out" / HARNESS_PLUGIN
    if not variant.is_file():
        raise SystemExit("ERROR: no harness variant for %s (run 'variants')" % s.id)
    shutil.copy2(variant, guard_write(mod_dir(HARNESS_MOD) / HARNESS_PLUGIN))
    rec = {"mode": s.mode, "cell": s.cell, "started_utc": utc(), "variant_sha256": sha256_file(variant), "bat": bat_lines(s)}
    cmd = [venv_python(), str(REPO / "tools" / "pc" / "sktr_game.py")] + game_args(s, out, profile)
    code = runner(cmd, s, out) if runner else subprocess.run(cmd, cwd=str(REPO)).returncode
    rec["exit"] = code
    pap = papyrus_log_path() if not runner else out / "papyrus.log"
    if pap.is_file() and pap != out / "papyrus.log":
        write_text_lf(out / "papyrus.log", redact(read_text(pap)))
    rec["papyrus_copied"] = (out / "papyrus.log").is_file()
    rec["finished_utc"] = utc()
    state.setdefault("sessions", {})[s.id] = rec
    return code


def cmd_run(a, runner=None) -> int:
    if not runner:
        sktr_mo2.require_closed()
    act = {p.lower() for p in sktr_mo2.active_plugins(sktr_mo2.read_list(sktr_mo2.profile_dir(a.profile) / "plugins.txt"))}
    if HARNESS_PLUGIN.lower() in act:
        print("ERROR: %s active in profile %s; turn it off (each run turns it on and back off)" % (HARNESS_PLUGIN, a.profile), file=sys.stderr)
        return 9
    state_path = EVIDENCE / "runs.json"
    state = load_state(state_path)
    ids = chain(a.only.split(",") if a.only else None, a.from_)
    for sid in ids:
        s = BY_ID[sid]
        print("== session %s (%s, coc %s)" % (s.id, s.mode, s.cell))
        code = run_session(s, state, a.profile, runner)
        save_state(state_path, state)
        print("   exit=%d" % code)
        if code != 0 and not a.keep_going:
            print("RUNS STOPPED at %s (exit %d)" % (sid, code))
            return code
    print("RUNS DONE " + " ".join(ids))
    return 0


WANT_ITEMS = {
    "CELL": ["cell-form", "coc-cell", "coc-3d", "coc-floor"],
    "REFUSE": ["coc-cell", "coc-floor", "core-ready", "debugmode-0"],
    "VERBS": ["coc-cell", "coc-floor", "core-ready", "debugmode-1", "debugcmd-form", "debugcmd-not-running", "debugcmd-stage", "debugmode-0"],
    "HOLD": ["coc-cell", "core-ready", "debugmode-1", "dbgarg1-form", "terminal-ref", "debugcmd-console-id"],
}


def cmd_check(a) -> int:
    """A session's harness lines (from its copied Papyrus log): DONE of its mode with fail=0, its items PASS."""
    s = BY_ID[a.session]
    log = Path(a.log) if a.log else EVIDENCE / "sessions" / s.id / "papyrus.log"
    if not log.is_file():
        print("FAIL: no log %s" % log)
        return 1
    problems = check_harness(read_text(log), s.mode, WANT_ITEMS[s.mode])
    for p in problems:
        print("FAIL: " + p)
    if problems:
        return 1
    print("HARNESS OK session=%s mode=%s" % (s.id, s.mode))
    return 0


# ------------------------------------------------------------------ console FormIDs (setstage needs the runtime ID)

def plugin_flags(path: Path):
    """The TES4 header record flags of a plugin file, or None if it is not a plugin."""
    with open(path, "rb") as f:
        head = f.read(12)
    if len(head) < 12 or head[:4] != b"TES4":
        return None
    return int.from_bytes(head[8:12], "little")


def enabled_mods(profile: str) -> list:
    """modlist.txt '+' mods, highest priority first (MO2 lists the top as the winner)."""
    return [l[1:].strip() for l in sktr_mo2.read_list(sktr_mo2.profile_dir(profile) / "modlist.txt") if l.startswith("+")]


def find_plugin(name: str, mods: list, data_dirs: list):
    for m in mods:
        p = mod_dir(m) / name
        if p.is_file():
            return p
    for d in data_dirs:
        p = Path(d) / name
        if p.is_file():
            return p
    return None


def session_order(profile: str) -> list:
    """The engine load order of a hold session: the profile's plugins.txt with the harness and core plugins switched on
    the way sktr_game.py does it (set_plugin, harness first), in sktr_mo2.effective_order (P10)."""
    lines = sktr_mo2.read_list(sktr_mo2.profile_dir(profile) / "plugins.txt")
    for p in (HARNESS_PLUGIN, CORE_PLUGIN):
        lines = sktr_mo2.set_plugin(lines, p, True)
    return sktr_mo2.effective_order(sktr_mo2.active_plugins(lines))


def medium_slot(order: list, target: str, flags_of) -> tuple:
    """(slot, skipped): the index of target among the medium plugins of order that exist (flags_of(name) is None for a
    missing file, which the engine does not load)."""
    slot, skipped = 0, []
    for name in order:
        fl = flags_of(name)
        if fl is None:
            skipped.append(name)
            continue
        if name.lower() == target.lower():
            if not (fl & FLAG_MEDIUM) or (fl & FLAG_SMALL):
                raise ValueError("%s is not a medium plugin (flags 0x%X)" % (target, fl))
            return slot, skipped
        if (fl & FLAG_MEDIUM) and not (fl & FLAG_SMALL):
            slot += 1
    raise ValueError("%s is not in the load order (or its file is missing)" % target)


def console_id(slot: int, local_id: int) -> str:
    if not 0 <= slot <= 0xFF or not 0 <= local_id <= 0xFFFF:
        raise ValueError("slot %d / local ID %X out of the medium range" % (slot, local_id))
    return "FD%02X%04X" % (slot, local_id)


LOGGED_ID = re.compile(r"SKTR\|H006\|NOTE console setstage ([0-9A-Fa-f]{8}) 20")


def logged_console_id(text: str):
    m = None
    for m in LOGGED_ID.finditer(text):
        pass
    return m.group(1).upper() if m else None


def cmd_console_id(a) -> int:
    mods = enabled_mods(a.profile)
    data = [dev_path("Stock Game", "Data")]
    cache = {}

    def flags_of(name):
        if name not in cache:
            p = find_plugin(name, mods, data)
            cache[name] = plugin_flags(p) if p else None
        return cache[name]

    order = session_order(a.profile)
    try:
        slot, skipped = medium_slot(order, CORE_PLUGIN, flags_of)
    except ValueError as e:
        print("FAIL: " + str(e))
        return 1
    local = lock_ids()["DebugCmdFormId"]
    derived = console_id(slot, local)
    print("profile=%s medium_slot=%d (0x%02X) plugins=%d not_found=%s" % (a.profile, slot, slot, len(order), ",".join(skipped) or "-"))
    print("DERIVED setstage %s 20" % derived)
    log = Path(a.log) if a.log else live_user_log()
    if log and log.is_file():
        got = logged_console_id(read_text(log))
        if got:
            print("LOGGED  setstage %s 20 (%s)" % (got, log.name))
            print("MATCH" if got == derived else "MISMATCH: type the LOGGED ID (the game's own) and report the derivation")
            return 0 if got == derived else 3
    print("no logged ID yet (the hold session logs it at hold-now)")
    return 0


def live_user_log():
    try:
        import sktr_game
        return sktr_game.mygames() / "Logs" / "Script" / "User" / (USER_LOG + ".0.log")
    except Exception:  # noqa: BLE001 - the live log is optional
        return None


def cmd_status(a) -> int:
    state = load_state(EVIDENCE / "runs.json")
    for sid, r in sorted(state.get("sessions", {}).items()):
        print("%-8s exit=%s mode=%s cell=%s" % (sid, r.get("exit"), r.get("mode"), r.get("cell")))
    return 0


def main(argv=None, runner=None) -> int:
    ap = argparse.ArgumentParser(prog="wp006_runs.py", description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("variants")
    c = sub.add_parser("compile")
    c.add_argument("--config", default="")
    d = sub.add_parser("deploy")
    d.add_argument("--esm", required=True)
    r = sub.add_parser("run")
    r.add_argument("--profile", default="SkTr-dev")
    r.add_argument("--only")
    r.add_argument("--from", dest="from_")
    r.add_argument("--keep-going", action="store_true")
    k = sub.add_parser("check")
    k.add_argument("session", choices=sorted(BY_ID))
    k.add_argument("--log", default="")
    sub.add_parser("status")
    ci = sub.add_parser("console-id")
    ci.add_argument("--profile", default="SkTr-dev")
    ci.add_argument("--log", default="")
    a = ap.parse_args(argv)
    return {"variants": cmd_variants, "compile": cmd_compile, "deploy": cmd_deploy, "check": cmd_check,
            "status": cmd_status, "console-id": cmd_console_id}.get(a.cmd, lambda x: cmd_run(x, runner))(a)


if __name__ == "__main__":
    raise SystemExit(main())
