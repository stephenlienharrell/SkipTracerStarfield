"""wp021_runs.py: WP-021 (Gate G-15, plugin removal behaviour) on bor, text only (leaf-wp-021.2;
docs/parts/WP-021/bor-run.md).

Run through the venv (never a bare python3):
    .venv\\Scripts\\python.exe tests\\gates\\WP-021\\bor\\wp021_runs.py <command> ...

Commands ("run" starts the game through tools\\pc\\sktr_game.py: "PC free" only; the rest are windowless):
  compile    PapyrusCompiler from E:\\SkipTracerDev\\build.config.json, one script per call, never -release:
             the harness with imports = its own folder + the vanilla sources ONLY (so a Skip Tracer script type in it
             fails the compile: it has to run after Skip Tracer is removed) and the stand-in encounter script with
             imports = its folder + scripts\\Source + vanilla. Logs under evidence\\compile\\, evidence\\compile.json.
  build      the stand-in plugin SkTr_Proto_WP021.esm from bor\\proto\\records (frozen lock) and one harness variant
             SkTr_Harness021.esm per session from bor\\harness\\records (Mode, SessionId, SaveName, GiveHomeShip,
             HoldSeconds; frozen lock, so every variant has the same FormIDs); evidence\\builds.json, build logs
             under evidence\\builds\\, the stand-in's hash in tests\\gates\\WP-021\\proto\\SkTr_Proto_WP021.esm.sha256.
  deploy     (MO2 closed) the v0 build: the stored tag zip of WP-007 (its SHA-256 must equal the build summary,
             default tests\\gates\\WP-007\\evidence\\build-summary-tag.json) installed with sktr_mo2.install_zip into
             the MO2 mod SkipTracer-v0 (packed: plugin + BA2, no loose script); the stand-in plugin and pex into
             SkTr-Proto-WP021; the harness pex into SkTr-Harness021. The profile's lists are put back as they were
             (each session sets its own). evidence\\deploy.json.
  run        the session chain (default: make-a keep-a removed-a reload-a make-b removed-b reload-b; --only/--from).
             Per session, with MO2 closed: the profile lists are copied aside; the lists are set for the session
             (SkipTracer-work off; SkipTracer-v0 and SkTr-Proto-WP021 on, or OFF with their plugins for a "removed"
             session = the removal through the dev MO2 profile files; SkTr-Harness021 on; any other SkTr harness or
             proto plugin off); the session's harness variant goes into SkTr-Harness021; one sktr_game.py run (bat
             start: coc or load, harness user log, self quit, ContentCatalog restore); the lists are put back.
             While the game runs: window captures (sktr_shot.py --window, PrintWindow, no input) until the harness
             logs START on a load (the load message, if any) and once after it; the harness heartbeat is watched
             (largest gap, hang flag). After: the full Papyrus.0.log, the outcome (DONE_SELF, CRASH, HANG_KILLED,
             KILLED_AFTER_DONE, NEVER_STARTED), Windows Application events and crash-dump names on a crash or kill,
             and the save the harness made. evidence\\sessions\\<id>\\, evidence\\runs.json. A session whose source
             save is missing is skipped (recorded); the chain goes on (a crash is a result, not a stop).
             Also evidence\\profile-before.txt and profile-after.txt (hashes of the profile's lists and INIs).
  status     print runs.json, one line per session.

Sessions (harness modes in bor\\harness\\SkTr_Harness021.psc):
  make-a     coc NewAtlantisSpaceport, everything on; home ship given; stand-in encounter live 60 s; save SkTr021_A
  keep-a     load SkTr021_A, everything on (the control: no removal); hold 5 min
  removed-a  load SkTr021_A with SkipTracer.esm and the stand-in REMOVED; 30 min heartbeat; save SkTr021_A_after
  reload-a   load SkTr021_A_after, still removed; hold 2 min
  make-b     as make-a, then the cleanup routine (stand-in stand-down: SkTr:CoreQuest.StopSystems + the F-72 stand-in
             steps), then save SkTr021_B
  removed-b  load SkTr021_B with both removed; 30 min heartbeat; save SkTr021_B_after
  reload-b   load SkTr021_B_after, still removed; hold 2 min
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
import tempfile
import time
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(REPO / "tools" / "pc"))
from sktr_common import dev_path, guard_write, is_windows, read_text, sha256_file, write_text_lf  # noqa: E402
import sktr_mo2  # noqa: E402

HERE = Path(__file__).resolve().parent
HARNESS_DIR = HERE / "harness"
HARNESS_SPEC = HARNESS_DIR / "records" / "harness021.yaml"
HARNESS_CONFIG = HARNESS_DIR / "records.config.json"
HARNESS_PSC = HARNESS_DIR / "SkTr_Harness021.psc"
PROTO_DIR = HERE / "proto"
PROTO_CONFIG = PROTO_DIR / "records.config.json"
PROTO_PSC = PROTO_DIR / "SkTr_Proto021_Enc.psc"
WP_DIR = REPO / "tests" / "gates" / "WP-021"
EVIDENCE = WP_DIR / "evidence"
PROTO_RECORD = WP_DIR / "proto"
DEFAULT_SUMMARY = REPO / "tests" / "gates" / "WP-007" / "evidence" / "build-summary-tag.json"

USER_LOG = "SkTr_Harness021"
MOD_WORK = "SkipTracer-work"   # WP-004's work mod: also holds a SkipTracer.esm, so it is off in every WP-021 session
MOD_V0 = "SkipTracer-v0"       # the v0 build, from the stored tag zip
MOD_PROTO = "SkTr-Proto-WP021"
MOD_HARNESS = "SkTr-Harness021"
CORE_PLUGIN = "SkipTracer.esm"
PROTO_PLUGIN = "SkTr_Proto_WP021.esm"
HARNESS_PLUGIN = "SkTr_Harness021.esm"
REMOVED_MODS = (MOD_V0, MOD_PROTO)
REMOVED_PLUGINS = (CORE_PLUGIN, PROTO_PLUGIN)
OTHER_TEST_PLUGIN_RE = re.compile(r"^SkTr_(Harness|Proto)", re.I)
COC_CELL = "NewAtlantisSpaceport"  # saving works there (WP-002); the WP-005 runs saved there
INI = ("Papyrus:bEnableLogging=1", "Papyrus:bEnableTrace=1", "Papyrus:bLoadDebugInformation=1",
       "General:bAlwaysActive=1", "General:bPauseOnAltTab=0")
MODES = ("MAKE", "MAKE_CLEAN", "KEEP", "REMOVED", "RELOAD")
CAPTURE_AT = (20.0, 45.0, 75.0, 120.0, 180.0, 270.0, 400.0)  # seconds after launch, until START is logged
HANG_GAP = 180.0  # seconds without a new heartbeat line during a hold (beats every 30 s)
START_RE = re.compile(r"SKTR\|H021\|START\b.*\bsession=([\w-]+)", re.I)
HB_RE = re.compile(r"SKTR\|H021\|hb\|n=(\d+)", re.I)
DONE_RE = re.compile(r"SKTR\|DONE\|H021\|", re.I)


class Session:
    def __init__(self, sid, mode, start, removed=False, save="", hold=60.0, timeout=None):
        assert mode in MODES, mode
        self.id, self.mode, self.start, self.removed, self.save = sid, mode, start, removed, save
        self.hold = float(hold)
        self.timeout = float(timeout if timeout is not None else hold + 900.0)
        # a coc start skips MQ101, so the player has no home ship (WP-005); a load inherits the ship of the save
        self.give_ship = start == "coc"


SESSIONS = [
    Session("make-a", "MAKE", "coc", save="SkTr021_A", hold=60),
    Session("keep-a", "KEEP", "load:make-a", hold=300),
    Session("removed-a", "REMOVED", "load:make-a", removed=True, save="SkTr021_A_after", hold=1800),
    Session("reload-a", "RELOAD", "load:removed-a", removed=True, hold=120),
    Session("make-b", "MAKE_CLEAN", "coc", save="SkTr021_B", hold=60),
    Session("removed-b", "REMOVED", "load:make-b", removed=True, save="SkTr021_B_after", hold=1800),
    Session("reload-b", "RELOAD", "load:removed-b", removed=True, hold=120),
]
BY_ID = {s.id: s for s in SESSIONS}
DEFAULT_CHAIN = [s.id for s in SESSIONS]


# ------------------------------------------------------------------ pure helpers (unit-tested in the cloud)

def variant_spec(template: str, s: Session, save_method: str = "byname") -> str:
    """The harness spec with this session's values. Every replaced property must be in the template exactly once."""
    values = {"Mode": s.mode, "SaveName": s.save, "SessionId": s.id, "SaveMethod": save_method,
              "GiveHomeShip": s.give_ship, "HoldSeconds": s.hold}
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
        else:
            lit = repr(float(val))
        out = pat.sub(lambda m: m.group(1) + lit + m.group(4), out)
    return out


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


def source_session(s: Session):
    return s.start.split(":", 1)[1] if s.start.startswith("load:") else None


def bat_lines(s: Session, state: dict) -> list:
    if s.start == "coc":
        return ["coc " + COC_CELL]
    src = source_session(s)
    if src is None:
        raise ValueError("bad start %r" % s.start)
    stem = (state.get("sessions", {}).get(src) or {}).get("save_stem")
    if not stem:
        raise LookupError("session %s loads the save of %s, which has no recorded save" % (s.id, src))
    return ["load " + stem]


def session_lists(modlist: list, plugins: list, lockedorder: list, removed: bool):
    """The profile lists for one session. Removal through the dev MO2 profile files: the v0 build's mod and the
    stand-in's mod off, their plugins off, their lockedorder lines dropped. The work mod (a second SkipTracer.esm) is
    off in every session; any other SkTr harness or proto plugin is off; the WP-021 harness is on, last."""
    ml = sktr_mo2.set_mod(modlist, MOD_WORK, False)
    for m in REMOVED_MODS:
        ml = sktr_mo2.set_mod(ml, m, not removed)
    ml = sktr_mo2.set_mod(ml, MOD_HARNESS, True)
    pl = list(plugins)
    for line in list(pl):
        name = line.lstrip("*").strip()
        if line.startswith("*") and OTHER_TEST_PLUGIN_RE.match(name) and name.lower() not in (PROTO_PLUGIN.lower(), HARNESS_PLUGIN.lower()):
            pl = sktr_mo2.set_plugin(pl, name, False)
    for p in REMOVED_PLUGINS:
        pl = sktr_mo2.set_plugin(pl, p, not removed)
    pl = sktr_mo2.set_plugin(pl, HARNESS_PLUGIN, True)
    lo = list(lockedorder)
    if removed:
        drop = {p.lower() for p in REMOVED_PLUGINS}
        lo = [l for l in lo if l.split("|", 1)[0].strip().lower() not in drop]
    return ml, pl, lo


def active_mods(modlist: list) -> list:
    return [l[1:] for l in modlist if l.startswith("+")]


def game_args(s: Session, out: Path, profile: str, bats: list) -> list:
    args = ["run", "--id", "wp021-" + s.id, "--profile", profile, "--user-log", USER_LOG,
            "--timeout", str(int(s.timeout)), "--out", str(out)]
    for b in bats:
        args += ["--bat-line", b]
    for kv in INI:
        args += ["--ini", kv]
    return args


def find_save(saves_dir: Path, name: str, since: float, method: str = "byname"):
    """The save this session made, written at or after `since`. byname: the file whose stem is exactly `name` (the
    WP-005 runs showed Game.RequestSaveByName writes <name>.sfs); request: the newest new save (Game.RequestSave
    names its own file)."""
    if not saves_dir.is_dir():
        return None
    new = [p for p in saves_dir.glob("*.sfs") if p.stat().st_mtime >= since - 1]
    if method == "byname":
        new = [p for p in new if p.stem.lower() == name.lower()]
    return max(new, key=lambda p: p.stat().st_mtime) if new else None


def exit_kv(text: str) -> dict:
    kv = {}
    for line in text.splitlines():
        if "=" in line:
            k, v = line.split("=", 1)
            kv[k.strip()] = v.strip()
    return kv


def outcome(exit_reason: str, user_log: str) -> str:
    """What happened to the game process: DONE_SELF (the harness logged DONE and the game quit by itself), CRASH (it
    ended by itself before DONE), HANG_KILLED (killed at the timeout before DONE), KILLED_AFTER_DONE, NEVER_STARTED."""
    done = bool(DONE_RE.search(user_log or ""))
    if exit_reason == "GAME_NEVER_STARTED":
        return "NEVER_STARTED"
    if exit_reason == "SELF":
        return "DONE_SELF" if done else "CRASH"
    if exit_reason == "KILLED_AFTER_DONE":
        return "KILLED_AFTER_DONE"
    if exit_reason == "KILLED_AT_TIMEOUT":
        return "KILLED_AFTER_DONE" if done else "HANG_KILLED"
    return "UNKNOWN"


class Watch:
    """Live watch of the harness user log while the game runs: when START is seen, each heartbeat line's arrival
    (wall clock), the largest gap between arrivals, and a hang flag (no new heartbeat for HANG_GAP seconds during a
    hold). The gates read the log's own t= and gap= values; this record adds the outside view."""

    def __init__(self, hang_gap: float = HANG_GAP):
        self.hang_gap = hang_gap
        self.start_s = None
        self.beats = 0
        self.first_hb_s = None
        self.last_hb_s = None
        self.max_gap_s = 0.0
        self.hang = False
        self.done_s = None

    def feed(self, text: str, elapsed: float) -> None:
        if self.start_s is None and START_RE.search(text):
            self.start_s = elapsed
        n = len(HB_RE.findall(text))
        if n > self.beats:
            if self.last_hb_s is not None:
                self.max_gap_s = max(self.max_gap_s, elapsed - self.last_hb_s)
            if self.first_hb_s is None:
                self.first_hb_s = elapsed
            self.last_hb_s = elapsed
            self.beats = n
        if self.done_s is None and DONE_RE.search(text):
            self.done_s = elapsed
        if self.last_hb_s is not None and self.done_s is None and elapsed - self.last_hb_s > self.hang_gap:
            self.hang = True

    def due_capture(self, elapsed: float, taken: int) -> bool:
        """Before START: a capture at each CAPTURE_AT mark (the load message, if one stops the load)."""
        if self.start_s is not None or taken >= len(CAPTURE_AT):
            return False
        return elapsed >= CAPTURE_AT[taken]

    def as_dict(self, live: bool) -> dict:
        return {"live": live, "start_seen_s": self.start_s, "beats_seen": self.beats, "first_hb_s": self.first_hb_s,
                "last_hb_s": self.last_hb_s, "max_gap_wall_s": round(self.max_gap_s, 1), "hang": self.hang,
                "hang_gap_s": self.hang_gap, "done_seen_s": self.done_s}


def redact(text: str) -> str:
    prof = os.environ.get("USERPROFILE")
    if prof and len(prof) > 3:
        text = re.sub(re.escape(prof.rstrip("\\/")), lambda m: "C:\\Users\\USER", text, flags=re.I)
    return text


def utc() -> str:
    return _dt.datetime.now(_dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def load_state(path: Path) -> dict:
    return json.loads(read_text(path)) if path.is_file() else {"format": "sktr-wp021-runs/1", "sessions": {}}


def save_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(path, json.dumps(data, indent=1, sort_keys=True) + "\n")


def profile_listing(profile_dir: Path) -> str:
    rows = []
    for name in sktr_mo2.PROFILE_FILES:
        p = profile_dir / name
        rows.append("%s\t%s" % (name, sha256_file(p) if p.is_file() else "MISSING"))
    return "# format: sktr-wp021-profile v1\n" + "\n".join(rows) + "\n"


# ------------------------------------------------------------------ bor steps

def scratch() -> Path:
    return dev_path("scratch", "WP021")


def mod_dir(name: str) -> Path:
    return dev_path("MO2", "mods", name)


def build_config(path: str) -> dict:
    p = Path(path) if path else dev_path("build.config.json")
    if not p.is_file():
        raise SystemExit("ERROR: no build config at %s (docs/parts/WP-004/bor-run.md C2 makes it)" % p)
    return json.loads(read_text(p))


def compile_one(cfg: dict, src_root: Path, rel: str, out: Path, imports: list, log: Path) -> dict:
    args = [rel, "-f=" + cfg["papyrusFlags"], "-i=" + ";".join(str(i) for i in imports), "-o=" + str(out)]
    out.mkdir(parents=True, exist_ok=True)
    r = subprocess.run([cfg["papyrusCompiler"]] + args, cwd=str(src_root), capture_output=True, text=True,
                       encoding="utf-8", errors="replace")
    pex = out / Path(rel).with_suffix(".pex")
    log.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(log, redact("COMMAND=PapyrusCompiler.exe %s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(args), r.returncode, r.stdout, r.stderr)))
    return {"script": rel.replace("\\", "/"), "exit": r.returncode, "imports": [redact(str(i)) for i in imports],
            "pex": sha256_file(pex) if pex.is_file() else "MISSING", "log": log.name}


def cmd_compile(a) -> int:
    cfg = build_config(a.config)
    vanilla = [Path(v) for v in cfg.get("vanillaSourceDirs", [])]
    if not vanilla:
        raise SystemExit("ERROR: build config has no vanillaSourceDirs (the harness needs SQ_PlayerShipScript)")
    base = guard_write(scratch() / "pex")
    if base.exists():
        shutil.rmtree(base)
    ev = EVIDENCE / "compile"
    harness = compile_one(cfg, HARNESS_DIR, HARNESS_PSC.name, base / "harness", [HARNESS_DIR] + vanilla, ev / "harness.txt")
    proto = compile_one(cfg, PROTO_DIR, PROTO_PSC.name, base / "proto", [PROTO_DIR, REPO / "scripts" / "Source"] + vanilla, ev / "proto.txt")
    rec = {"format": "sktr-wp021-compile/1", "recorded_utc": utc(), "release_flag": False,
           "vanilla_dirs": len(vanilla), "harness": harness, "proto": proto}
    save_json(EVIDENCE / "compile.json", rec)
    bad = [r for r in (harness, proto) if r["exit"] != 0 or r["pex"] == "MISSING"]
    for r in bad:
        print("FAILED %s see evidence\\compile\\%s" % (r["script"], r["log"]))
    print("COMPILE OK" if not bad else "COMPILE FAILED")
    return 0 if not bad else 1


def records_build(config: Path, specs, out: Path, log: Path) -> tuple:
    cmd = [sys.executable, str(REPO / "tools" / "records" / "sktr_records.py"), "--config", str(config), "build", "--frozen",
           "--out", str(out), "--data", "none"]
    if specs:
        cmd += ["--specs", str(specs)]
    r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
    log.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(log, redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
    return r.returncode, r.stdout


def cmd_build(a) -> int:
    ok = True
    # the stand-in plugin
    pdir = guard_write(scratch() / "proto")
    if pdir.exists():
        shutil.rmtree(pdir)
    code, _ = records_build(PROTO_CONFIG, None, pdir / "out", EVIDENCE / "builds" / "proto.txt")
    pesm = pdir / "out" / PROTO_PLUGIN
    proto = {"exit": code, "sha256": sha256_file(pesm) if pesm.is_file() else "MISSING"}
    if code != 0 or not pesm.is_file():
        ok = False
        print("proto     FAILED (see evidence\\builds\\proto.txt)")
    else:
        PROTO_RECORD.mkdir(parents=True, exist_ok=True)
        write_text_lf(PROTO_RECORD / (PROTO_PLUGIN + ".sha256"), "%s  %s\n" % (proto["sha256"], PROTO_PLUGIN))
        print("proto     OK %s" % proto["sha256"])
    # one harness variant per session
    template = read_text(HARNESS_SPEC)
    rows = []
    for s in SESSIONS:
        vdir = guard_write(scratch() / "variants" / s.id)
        if vdir.exists():
            shutil.rmtree(vdir)
        (vdir / "specs").mkdir(parents=True)
        write_text_lf(vdir / "specs" / "harness021.yaml", variant_spec(template, s, a.save_method))
        code, _ = records_build(HARNESS_CONFIG, vdir / "specs", vdir / "out", EVIDENCE / "builds" / ("harness-%s.txt" % s.id))
        esm = vdir / "out" / HARNESS_PLUGIN
        good = code == 0 and esm.is_file()
        ok = ok and good
        rows.append({"session": s.id, "mode": s.mode, "save": s.save, "hold": s.hold, "give_home_ship": s.give_ship,
                     "exit": code, "sha256": sha256_file(esm) if esm.is_file() else "MISSING"})
        print("%-9s %-10s %s" % (s.id, s.mode, "OK" if good else "FAILED (see evidence\\builds\\harness-%s.txt)" % s.id))
    save_json(EVIDENCE / "builds.json", {"format": "sktr-wp021-builds/1", "recorded_utc": utc(), "save_method": a.save_method,
                                         "proto": proto, "variants": rows})
    print("BUILDS OK" if ok else "BUILDS FAILED")
    return 0 if ok else 1


def summary_zip(summary: Path, zip_arg: str) -> tuple:
    data = json.loads(read_text(summary))
    if zip_arg:
        return Path(zip_arg), data
    return dev_path("dist", data["tag"], data["zip"]), data


def cmd_deploy(a, procs=None) -> int:
    sktr_mo2.require_closed(procs)
    summary = Path(a.summary)
    zpath, data = summary_zip(summary, a.zip)
    if not zpath.is_file():
        raise SystemExit("ERROR: no zip at %s (the stored tag zip of the v0 build, WP-007 bor-run B2)" % zpath)
    zsha = sha256_file(zpath)
    if zsha != data.get("zipSha256"):
        print("ERROR: %s hashes %s, the build summary says %s: not the stored v0 zip" % (zpath.name, zsha, data.get("zipSha256")), file=sys.stderr)
        return 4
    pex_h = scratch() / "pex" / "harness" / "SkTr_Harness021.pex"
    pex_p = scratch() / "pex" / "proto" / "SkTr_Proto021_Enc.pex"
    pesm = scratch() / "proto" / "out" / PROTO_PLUGIN
    for f in (pex_h, pex_p, pesm):
        if not f.is_file():
            raise SystemExit("ERROR: missing %s (run compile and build first)" % f)
    pdir = sktr_mo2.profile_dir(a.profile)
    keep = Path(tempfile.mkdtemp(prefix="wp021-lists-"))
    try:
        sktr_mo2.copy_profile(pdir, keep)
        rows = sktr_mo2.install_zip(zpath, MOD_V0, a.profile, replace=True, procs=procs)
    finally:
        sktr_mo2.copy_profile(keep, pdir)  # the profile as it was: every session sets its own lists
        shutil.rmtree(keep, ignore_errors=True)
    v0 = mod_dir(MOD_V0)
    loose = sorted(p.relative_to(v0).as_posix() for p in v0.rglob("*.pex"))
    proto_mod, harness_mod = guard_write(mod_dir(MOD_PROTO)), guard_write(mod_dir(MOD_HARNESS))
    for m in (proto_mod, harness_mod):
        if m.exists():
            shutil.rmtree(m)
        (m / "Scripts").mkdir(parents=True)
    shutil.copy2(pesm, proto_mod / PROTO_PLUGIN)
    shutil.copy2(pex_p, proto_mod / "Scripts" / pex_p.name)
    shutil.copy2(pex_h, harness_mod / "Scripts" / pex_h.name)
    esm = v0 / CORE_PLUGIN
    rec = {"format": "sktr-wp021-deploy/1", "recorded_utc": utc(), "profile": a.profile, "summary": summary.name,
           "tag": data.get("tag"), "commit": data.get("commit"), "zip": zpath.name, "zip_sha256": zsha,
           "summary_zip_sha256": data.get("zipSha256"), "v0_mod": MOD_V0, "v0_files": rows,
           "v0_esm_sha256": sha256_file(esm) if esm.is_file() else "MISSING", "v0_loose_pex": loose,
           "proto_mod": MOD_PROTO, "proto_esm_sha256": sha256_file(proto_mod / PROTO_PLUGIN),
           "proto_pex_sha256": sha256_file(proto_mod / "Scripts" / pex_p.name),
           "harness_mod": MOD_HARNESS, "harness_pex_sha256": sha256_file(harness_mod / "Scripts" / pex_h.name),
           "profile_after": profile_listing(pdir)}
    save_json(EVIDENCE / "deploy.json", rec)
    print("deployed %s (%s) as %s; %s; %s" % (zpath.name, zsha[:12], MOD_V0, MOD_PROTO, MOD_HARNESS))
    print("DEPLOY OK" if not loose else "DEPLOY WARNING: loose pex in %s: %s" % (MOD_V0, ", ".join(loose)))
    return 0


def user_log_path() -> Path:
    import sktr_game
    return sktr_game.mygames() / "Logs" / "Script" / "User" / ("%s.0.log" % USER_LOG)


def papyrus_log_path() -> Path:
    import sktr_game
    return sktr_game.mygames() / "Logs" / "Script" / "Papyrus.0.log"


def shoot(tag: str) -> str:
    r = subprocess.run([sys.executable, str(REPO / "tools" / "pc" / "sktr_shot.py"), "WP021", tag, "--epoch", "E1",
                        "--window", "Starfield.exe"], capture_output=True, text=True, encoding="utf-8", errors="replace")
    return "%s exit=%d %s" % (tag, r.returncode, (r.stdout + r.stderr).strip().replace("\n", " | "))


def win_events(since_utc: str) -> str:
    """Windows Application log entries about Starfield since the session began (plan/03 section 13), read only."""
    if not is_windows():
        return "not windows\n"
    ps = ("$t=[datetime]::Parse('%s').ToLocalTime(); Get-WinEvent -FilterHashtable @{LogName='Application'; StartTime=$t} "
          "-ErrorAction SilentlyContinue | Where-Object { $_.Message -match 'Starfield' } | "
          "ForEach-Object { '{0:u} | {1} | {2} | {3}' -f $_.TimeCreated, $_.ProviderName, $_.Id, ($_.Message -replace '\\s+',' ') }") % since_utc
    r = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", ps], capture_output=True, text=True,
                       encoding="utf-8", errors="replace", timeout=120)
    return (r.stdout.strip() or "no Starfield entries") + "\n"


def crash_dumps(since: float) -> str:
    """Names and sizes of Starfield crash dumps written since the session began (the LocalDumps folder of N15)."""
    root = Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "CrashDumps"
    if not root.is_dir():
        return "no CrashDumps folder\n"
    rows = ["%s %d" % (p.name, p.stat().st_size) for p in sorted(root.glob("Starfield*.dmp")) if p.stat().st_mtime >= since - 1]
    return ("\n".join(rows) if rows else "no new Starfield dump") + "\n"


def supervise(popen, s: Session, out: Path, clock=time.monotonic, sleep=time.sleep, shooter=shoot, poll: float = 2.0):
    """Watch the harness user log while the game runs; take the load-message captures; return (exit code, Watch)."""
    w, shots, after_start_shot = Watch(), [], False
    ul = user_log_path()
    t0 = clock()
    while popen.poll() is None:
        el = clock() - t0
        text = read_text(ul) if ul.is_file() else ""
        w.feed(text, el)
        if source_session(s) and w.due_capture(el, len(shots)):
            shots.append(shooter("%s-before-start-%02d" % (s.id, len(shots))))
        if w.start_s is not None and not after_start_shot and el - w.start_s >= 10.0:
            shots.append(shooter("%s-after-start" % s.id))
            after_start_shot = True
        sleep(poll)
    write_text_lf(out / "shots.txt", redact("\n".join(shots) + ("\n" if shots else "none\n")))
    return popen.wait(), w


def apply_lists(pdir: Path, removed: bool) -> dict:
    ml, pl, lo = session_lists(sktr_mo2.read_list(pdir / "modlist.txt"), sktr_mo2.read_list(pdir / "plugins.txt"),
                               sktr_mo2.read_list(pdir / "lockedorder.txt"), removed)
    sktr_mo2.write_list(pdir / "modlist.txt", ml)
    sktr_mo2.write_list(pdir / "plugins.txt", pl)
    if (pdir / "lockedorder.txt").is_file():
        sktr_mo2.write_list(pdir / "lockedorder.txt", lo)
    return {"active_mods": [m for m in active_mods(ml) if re.match(r"^(SkipTracer|SkTr)", m, re.I)],
            "active_plugins": sktr_mo2.active_plugins(pl),
            "lockedorder": lo}


def run_session(s: Session, state: dict, profile: str, runner=None, shooter=shoot, save_method: str = "byname") -> int:
    out = EVIDENCE / "sessions" / s.id
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    rec = {"mode": s.mode, "removed": s.removed, "hold": s.hold, "started_utc": utc()}
    try:
        bats = bat_lines(s, state)
    except LookupError as exc:
        rec.update({"skipped": str(exc), "exit": 10, "outcome": "SKIPPED", "finished_utc": utc()})
        state.setdefault("sessions", {})[s.id] = rec
        return 10
    variant = scratch() / "variants" / s.id / "out" / HARNESS_PLUGIN
    if not variant.is_file():
        raise SystemExit("ERROR: no harness variant for %s (run 'build')" % s.id)
    shutil.copy2(variant, guard_write(mod_dir(MOD_HARNESS) / HARNESS_PLUGIN))
    pdir = sktr_mo2.profile_dir(profile)
    keep = Path(tempfile.mkdtemp(prefix="wp021-lists-"))
    sktr_mo2.copy_profile(pdir, keep)
    since = time.time()
    rec.update({"variant_sha256": sha256_file(variant), "bat": bats, "give_home_ship": s.give_ship})
    try:
        lists = apply_lists(pdir, s.removed)
        rec["lists"] = lists
        write_text_lf(out / "lists-during.txt", "\n".join(["[active mods]"] + lists["active_mods"] + ["[active plugins]"]
                                                         + lists["active_plugins"] + ["[lockedorder]"] + lists["lockedorder"]) + "\n")
        cmd = [sys.executable, str(REPO / "tools" / "pc" / "sktr_game.py")] + game_args(s, out, profile, bats)
        if runner:
            code = runner(cmd, s, out)
            w = Watch()
            ul = out / ("%s.user.log" % USER_LOG)
            w.feed(read_text(ul) if ul.is_file() else "", 0.0)
            watch = w.as_dict(live=False)
            if not (out / "shots.txt").is_file():
                write_text_lf(out / "shots.txt", "none\n")
        else:
            ul = user_log_path()
            if ul.is_file():  # an old log would show an old START or DONE to the watch; kept, never deleted
                import sktr_common
                shutil.move(str(ul), str(sktr_common.unique_path(out / ("%s.before-run.log" % USER_LOG))))
            popen = subprocess.Popen(cmd, cwd=str(REPO))
            code, w = supervise(popen, s, out, shooter=shooter)
            watch = w.as_dict(live=True)
    finally:
        sktr_mo2.copy_profile(keep, pdir)
        shutil.rmtree(keep, ignore_errors=True)
        rec["lists_restored"] = True
    rec["exit"] = code
    save_json(out / "watch.json", watch)
    rec["watch"] = watch
    pap = papyrus_log_path()
    if pap.is_file() and not runner:
        write_text_lf(out / "papyrus.log", redact(read_text(pap)))
    rec["papyrus_copied"] = (out / "papyrus.log").is_file()
    ex = exit_kv(read_text(out / "exit.txt")) if (out / "exit.txt").is_file() else {}
    ul_text = read_text(out / ("%s.user.log" % USER_LOG)) if (out / ("%s.user.log" % USER_LOG)).is_file() else ""
    rec["exit_reason"] = ex.get("EXIT_REASON", "MISSING")
    rec["outcome"] = outcome(rec["exit_reason"], ul_text)
    if rec["outcome"] in ("CRASH", "HANG_KILLED", "NEVER_STARTED") or watch.get("hang"):
        write_text_lf(out / "winevents.txt", redact(win_events(rec["started_utc"])))
        write_text_lf(out / "crashdumps.txt", crash_dumps(since))
    if s.save:
        found = find_save(sktr_mo2.profile_dir(profile) / "saves", s.save, since, save_method)
        rec["save_stem"] = found.stem if found else None
        if not found and code == 0:
            code = rec["exit"] = 8
            rec["error"] = "no save written during the session"
    rec["finished_utc"] = utc()
    state.setdefault("sessions", {})[s.id] = rec
    return code


def cmd_run(a, runner=None, shooter=shoot) -> int:
    if not runner:
        sktr_mo2.require_closed()
    pdir = sktr_mo2.profile_dir(a.profile)
    state_path = EVIDENCE / "runs.json"
    state = load_state(state_path)
    ids = chain(a.only.split(",") if a.only else None, a.from_)
    EVIDENCE.mkdir(parents=True, exist_ok=True)
    write_text_lf(EVIDENCE / "profile-before.txt", profile_listing(pdir))
    first_bad = 0
    try:
        for sid in ids:
            s = BY_ID[sid]
            print("== session %s (%s, start %s%s)" % (s.id, s.mode, s.start, ", removed" if s.removed else ""))
            code = run_session(s, state, a.profile, runner, shooter, a.save_method)
            save_json(state_path, state)
            r = state["sessions"][sid]
            print("   exit=%d outcome=%s save=%s" % (code, r.get("outcome"), r.get("save_stem")))
            if code != 0 and not first_bad:
                first_bad = code
            if code != 0 and a.stop_on_fail:
                print("RUNS STOPPED at %s (exit %d)" % (sid, code))
                return code
    finally:
        write_text_lf(EVIDENCE / "profile-after.txt", profile_listing(pdir))
    print(("RUNS DONE " if not first_bad else "RUNS DONE WITH FAILURES ") + " ".join(ids))
    return first_bad


def cmd_status(a) -> int:
    state = load_state(EVIDENCE / "runs.json")
    for sid in DEFAULT_CHAIN:
        r = state.get("sessions", {}).get(sid)
        if r:
            print("%-9s exit=%s outcome=%s save=%s" % (sid, r.get("exit"), r.get("outcome"), r.get("save_stem")))
        else:
            print("%-9s not run" % sid)
    return 0


def main(argv=None, runner=None, shooter=shoot) -> int:
    ap = argparse.ArgumentParser(prog="wp021_runs.py", description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("compile")
    c.add_argument("--config", default="")
    b = sub.add_parser("build")
    b.add_argument("--save-method", choices=("byname", "request"), default="byname")
    d = sub.add_parser("deploy")
    d.add_argument("--profile", default="SkTr-dev")
    d.add_argument("--summary", default=str(DEFAULT_SUMMARY))
    d.add_argument("--zip", default="", help="default: <dev root>\\dist\\<tag>\\<zip> from the summary")
    r = sub.add_parser("run")
    r.add_argument("--profile", default="SkTr-dev")
    r.add_argument("--only")
    r.add_argument("--from", dest="from_")
    r.add_argument("--stop-on-fail", action="store_true")
    r.add_argument("--save-method", choices=("byname", "request"), default="byname",
                   help="as given to 'build' (request: the newest new save is the session's save)")
    sub.add_parser("status")
    a = ap.parse_args(argv)
    if a.cmd == "compile":
        return cmd_compile(a)
    if a.cmd == "build":
        return cmd_build(a)
    if a.cmd == "deploy":
        return cmd_deploy(a)
    if a.cmd == "run":
        return cmd_run(a, runner, shooter)
    return cmd_status(a)


if __name__ == "__main__":
    raise SystemExit(main())
