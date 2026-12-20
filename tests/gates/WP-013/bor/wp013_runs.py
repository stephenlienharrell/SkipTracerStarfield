"""wp013_runs.py: WP-013 (Gate G-12: crime gold and events) on bor, text only (leaf-wp-013.2;
docs/parts/WP-013/bor-run.md).

Run through the venv (never a bare python3):
    .venv\\Scripts\\python.exe tests\\gates\\WP-013\\bor\\wp013_runs.py <command> ...

Commands ("run" starts the game through tools\\pc\\sktr_game.py: "PC free" only; the rest are windowless):
  variants  one spec per session (Mode, SessionId, SaveName, GiveHomeShip, Place, Trials) into
            <scratch>\\variants\\<id>\\specs, each built with tools\\records (frozen lock, no game data) into
            <scratch>\\variants\\<id>\\out\\SkTr_Proto_WP013.esm; evidence\\variants.json lists their hashes. The api
            variant's hash goes to tests\\gates\\WP-013\\proto\\SkTr_Proto_WP013.esm.sha256 and its text dump (the
            generator's Mutagen read-back, dump-esm.json) to tests\\gates\\WP-013\\proto\\dump-esm.json.
  compile   PapyrusCompiler from <dev root>\\build.config.json, never -release: the probe and the driver, imports = the
            proto folder + the vanilla sources. evidence\\compile.json, evidence\\compile\\<script>.txt.
  deploy    (MO2 closed) the api variant and both .pex into the MO2 mod SkTr-Proto-WP013 (replaced whole);
            evidence\\deploy.json. The profile's lists are not touched (each run enables the mod for its session only).
  run       the session chain (default: api ft load01..load20 waitna waitslow; --only / --from pick a part; play runs
            only when named). Before each session its variant goes into SkTr-Proto-WP013. Each session is one
            sktr_game.py run (bat start coc or load, user log SkTr_Probe013, done line SKTR|DONE|P013|, self quit,
            restore); evidence\\sessions\\<id>\\ and evidence\\runs.json. Stops at the first failed session unless
            --keep-going.
  status    print runs.json as one line per session.

Sessions (the probe logs every event; the driver runs the Mode; tools/gates/wp-013/check-session.mjs decides):
  api       coc NewAtlantisSpaceport; give the Frontier as home ship; crime-gold round trip on CrimeFactionUC and
            CrimeFactionFreestar; kills of two spawned Crimson Fleet NPCs and a Spacer; the mute window (only the
            fallback timer may wake); save SkTr013_api                                           (about 5 min)
  ft        coc CityNewAtlantisLodgeInt; give the ship; 20 laps of Game.FastTravel to the landed ship and back to a
            marker in the Lodge                                                                    (about 20 min)
  load01-20 load SkTr013_api: one OnPlayerLoadGame each (20 launches)                              (about 30 min)
  waitna    coc CityNewAtlantisLodgeInt: Game.PassTime(1) from a timer event, then a 24-hour game timer across
            Game.PassTime(26)                                                                      (about 3 min)
  waitslow  the same at --slow-cell (default CityAkilaCityTheRock, the second wait place WP-008 measured)
  play      load SkTr013_api; computer use plays the trial sheet (bor-run.md Part C) and marks each trial with
            cgf "SkTr_Proto013_Driver.Mark" <code>; ends with cgf "SkTr_Proto013_Driver.EndPlay"    (3-5 h)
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
PROTO_DIR = HERE / "proto"
PROTO_CONFIG = PROTO_DIR / "records.config.json"
PROTO_SPEC = PROTO_DIR / "records" / "proto013.yaml"
SCRIPTS = ("SkTr_Proto013_Probe.psc", "SkTr_Proto013_Driver.psc")
WP_DIR = REPO / "tests" / "gates" / "WP-013"
EVIDENCE = WP_DIR / "evidence"
HASH_RECORD = WP_DIR / "proto" / "SkTr_Proto_WP013.esm.sha256"
DUMP_RECORD = WP_DIR / "proto" / "dump-esm.json"

PLUGIN = "SkTr_Proto_WP013.esm"
MOD = "SkTr-Proto-WP013"
USER_LOG = "SkTr_Probe013"
DONE_RE = r"SKTR\|DONE\|P013\|"
INI = ("Papyrus:bEnableLogging=1", "Papyrus:bEnableTrace=1", "Papyrus:bLoadDebugInformation=1",
       "General:bAlwaysActive=1", "General:bPauseOnAltTab=0")
NA_CELL = "NewAtlantisSpaceport"      # saving works there (WP-002, WP-005)
LODGE_CELL = "CityNewAtlantisLodgeInt"  # WP-008 W1 wait place (coc worked, runs W08-W1)
SLOW_CELL = "CityAkilaCityTheRock"      # WP-008 W2 wait place (coc worked, runs W08-W2)
API_SAVE = "SkTr013_api"
MODES = ("API", "FT", "LOAD", "WAIT", "PLAY")


class Session:
    def __init__(self, sid, mode, start, give=False, save="", place="na", timeout=900.0, manual=False, trials=20):
        assert mode in MODES, mode
        self.id, self.mode, self.start, self.give, self.save = sid, mode, start, give, save
        self.place, self.timeout, self.manual, self.trials = place, timeout, manual, trials


SESSIONS = ([Session("api", "API", "coc:" + NA_CELL, give=True, save=API_SAVE, timeout=900.0),
             Session("ft", "FT", "coc:" + LODGE_CELL, give=True, timeout=2700.0)]
            + [Session("load%02d" % i, "LOAD", "load:api", timeout=600.0) for i in range(1, 21)]
            + [Session("waitna", "WAIT", "coc:" + LODGE_CELL, place="na", timeout=600.0),
               Session("waitslow", "WAIT", "coc:SLOW", place="slow", timeout=600.0),
               Session("play", "PLAY", "load:api", timeout=6 * 3600.0 + 900.0, manual=True)])
BY_ID = {s.id: s for s in SESSIONS}
DEFAULT_CHAIN = [s.id for s in SESSIONS if not s.manual]


# ------------------------------------------------------------------ pure helpers (unit-tested in the cloud)

def variant_spec(template: str, s: Session) -> str:
    """The spec with this session's driver values. Every replaced property must be in the template exactly once."""
    values = {"Mode": s.mode, "SessionId": s.id, "SaveName": s.save, "GiveHomeShip": s.give, "Place": s.place,
              "Trials": s.trials, "QuitWhenDone": True}
    out = template
    for name, val in values.items():
        pat = re.compile(r"(\{name: %s, type: (\w+), value: )([^}]*)(\})" % re.escape(name))
        hits = pat.findall(out)
        if len(hits) != 1:
            raise ValueError("spec: property %s found %d times (want 1)" % (name, len(hits)))
        if isinstance(val, bool):
            lit = "true" if val else "false"
        elif isinstance(val, str):
            lit = json.dumps(val) if val else '""'
        else:
            lit = str(int(val))
        out = pat.sub(lambda m: m.group(1) + lit + m.group(4), out)
    return out


def bat_lines(s: Session, state: dict, slow_cell: str = SLOW_CELL) -> list:
    if s.start.startswith("coc:"):
        cell = s.start.split(":", 1)[1]
        return ["coc " + (slow_cell if cell == "SLOW" else cell)]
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
    args = ["run", "--id", "wp013-" + s.id, "--profile", profile, "--user-log", USER_LOG, "--done", DONE_RE,
            "--timeout", str(int(s.timeout)), "--out", str(out)]
    for b in bats:
        args += ["--bat-line", b]
    for kv in INI:
        args += ["--ini", kv]
    args += ["--mod", MOD, "--plugin", PLUGIN]
    return args


def compile_args(cfg: dict, script: str, out: Path, imports: list) -> list:
    """PapyrusCompiler arguments, one script per call, never -release (MASTER-PLAN 2.5)."""
    return [script, "-f=" + cfg["papyrusFlags"], "-i=" + ";".join(str(i) for i in imports), "-o=" + str(out)]


def find_save(saves_dir: Path, name: str, since: float):
    """The save this session made: a .sfs written at or after `since`; one whose stem contains `name` first."""
    if not saves_dir.is_dir():
        return None
    new = [p for p in saves_dir.glob("*.sfs") if p.stat().st_mtime >= since - 1]
    if not new:
        return None
    named = [p for p in new if name and name.lower() in p.stem.lower()]
    pool = named or new
    return max(pool, key=lambda p: p.stat().st_mtime)


def active_conflicts(plugins_lines: list) -> list:
    act = {p.lower() for p in sktr_mo2.active_plugins(plugins_lines)}
    return [p for p in (PLUGIN,) if p.lower() in act]


def redact(text: str) -> str:
    """The repo is public: any C:\\Users\\<name> becomes C:\\Users\\USER and the login name (3+ characters) USER."""
    text = re.sub(r"([A-Za-z]:(?:\\{1,2}|/)Users(?:\\{1,2}|/))([^\\/;:\s\"'<>|*?]+)",
                  lambda m: m.group(0) if m.group(2).upper() == "USER" else m.group(1) + "USER", text, flags=re.I)
    name = os.environ.get("USERNAME", "")
    if len(name) >= 3 and name.upper() != "USER":
        text = re.sub(r"(?<![A-Za-z0-9_])" + re.escape(name) + r"(?![A-Za-z0-9_])", "USER", text)
    return text


def utc() -> str:
    return _dt.datetime.now(_dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def load_state(path: Path) -> dict:
    return json.loads(read_text(path)) if path.is_file() else {"format": "sktr-wp013-runs/1", "sessions": {}}


def save_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(path, json.dumps(data, indent=1, sort_keys=True) + "\n")


# ------------------------------------------------------------------ bor steps

def scratch() -> Path:
    return dev_path("scratch", "WP013")


def mod_dir() -> Path:
    return dev_path("MO2", "mods", MOD)


def build_config(path: str) -> dict:
    p = Path(path) if path else dev_path("build.config.json")
    if not p.is_file():
        raise SystemExit("ERROR: no build config at %s (docs/parts/WP-004/bor-run.md C2 makes it)" % p)
    return json.loads(read_text(p))


def cmd_variants(a) -> int:
    template = read_text(PROTO_SPEC)
    rows, ok = [], True
    for s in SESSIONS:
        vdir = guard_write(scratch() / "variants" / s.id)
        if vdir.exists():
            shutil.rmtree(vdir)
        (vdir / "specs").mkdir(parents=True)
        write_text_lf(vdir / "specs" / "proto013.yaml", variant_spec(template, s))
        cmd = [sys.executable, str(REPO / "tools" / "records" / "sktr_records.py"), "--config", str(PROTO_CONFIG), "build",
               "--frozen", "--specs", str(vdir / "specs"), "--out", str(vdir / "out"), "--data", "none"]
        r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
        log = EVIDENCE / "variants" / ("build-%s.txt" % s.id)
        log.parent.mkdir(parents=True, exist_ok=True)
        write_text_lf(log, redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
        esm = vdir / "out" / PLUGIN
        good = r.returncode == 0 and esm.is_file()
        ok = ok and good
        rows.append({"session": s.id, "mode": s.mode, "exit": r.returncode, "sha256": sha256_file(esm) if esm.is_file() else "MISSING"})
        print("%-9s %-5s %s" % (s.id, s.mode, "OK" if good else "FAILED (see %s)" % log.name))
    save_json(EVIDENCE / "variants.json", {"format": "sktr-wp013-variants/1", "recorded_utc": utc(), "variants": rows})
    api = scratch() / "variants" / "api" / "out"
    if ok and (api / PLUGIN).is_file():
        HASH_RECORD.parent.mkdir(parents=True, exist_ok=True)
        write_text_lf(HASH_RECORD, "%s  %s\n" % (sha256_file(api / PLUGIN), PLUGIN))
        if (api / "dump-esm.json").is_file():
            write_text_lf(DUMP_RECORD, read_text(api / "dump-esm.json"))
    print("VARIANTS OK" if ok else "VARIANTS FAILED")
    return 0 if ok else 1


def cmd_compile(a) -> int:
    cfg = build_config(a.config)
    vanilla = [Path(v) for v in cfg.get("vanillaSourceDirs", [])]
    if not vanilla:
        raise SystemExit("ERROR: build config has no vanillaSourceDirs")
    out = guard_write(scratch() / "pex")
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    rows = []
    for script in SCRIPTS:
        args = compile_args(cfg, script, out, [PROTO_DIR] + vanilla)
        r = subprocess.run([cfg["papyrusCompiler"]] + args, cwd=str(PROTO_DIR), capture_output=True, text=True,
                           encoding="utf-8", errors="replace")
        pex = out / Path(script).with_suffix(".pex").name
        log = EVIDENCE / "compile" / (script + ".txt")
        log.parent.mkdir(parents=True, exist_ok=True)
        write_text_lf(log, redact("COMMAND=PapyrusCompiler.exe %s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(args), r.returncode, r.stdout, r.stderr)))
        rows.append({"script": script, "exit": r.returncode, "release_flag": False,
                     "pex": sha256_file(pex) if pex.is_file() else "MISSING"})
    save_json(EVIDENCE / "compile.json", {"format": "sktr-wp013-compile/1", "recorded_utc": utc(), "scripts": rows,
                                          "vanilla_dirs": len(vanilla)})
    bad = [r for r in rows if r["exit"] != 0 or r["pex"] == "MISSING"]
    for r in bad:
        print("FAILED %s (see tests\\gates\\WP-013\\evidence\\compile\\%s.txt)" % (r["script"], r["script"]))
    print("COMPILE OK scripts=%d" % len(rows) if not bad else "COMPILE FAILED")
    return 0 if not bad else 1


def cmd_deploy(a, procs=None) -> int:
    sktr_mo2.require_closed(procs)
    esm = scratch() / "variants" / "api" / "out" / PLUGIN
    pex = [scratch() / "pex" / Path(s).with_suffix(".pex").name for s in SCRIPTS]
    for f in [esm] + pex:
        if not f.is_file():
            raise SystemExit("ERROR: missing %s (run variants and compile first)" % f)
    recorded = read_text(HASH_RECORD).split()[0] if HASH_RECORD.is_file() else ""
    if sha256_file(esm) != recorded:
        raise SystemExit("ERROR: %s does not hash to the recorded build (%s): run variants again" % (esm, HASH_RECORD.name))
    mod = guard_write(mod_dir())
    if mod.exists():
        shutil.rmtree(mod)
    (mod / "Scripts").mkdir(parents=True)
    shutil.copy2(esm, mod / PLUGIN)
    files = {PLUGIN: sha256_file(mod / PLUGIN)}
    for p in pex:
        shutil.copy2(p, mod / "Scripts" / p.name)
        files["Scripts/" + p.name] = sha256_file(mod / "Scripts" / p.name)
    save_json(EVIDENCE / "deploy.json", {"format": "sktr-wp013-deploy/1", "recorded_utc": utc(), "mod": MOD, "files": files})
    print("DEPLOY OK %s files=%d" % (MOD, len(files)))
    return 0


def run_session(s: Session, state: dict, profile: str, slow_cell: str, runner=None) -> int:
    out = EVIDENCE / "sessions" / s.id
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    variant = scratch() / "variants" / s.id / "out" / PLUGIN
    if not variant.is_file():
        raise SystemExit("ERROR: no variant for %s (run 'variants')" % s.id)
    shutil.copy2(variant, guard_write(mod_dir() / PLUGIN))
    bats = bat_lines(s, state, slow_cell)
    rec = {"mode": s.mode, "started_utc": utc(), "variant_sha256": sha256_file(variant), "bat": bats, "place": s.place}
    since = time.time()
    cmd = [sys.executable, str(REPO / "tools" / "pc" / "sktr_game.py")] + game_args(s, out, profile, bats)
    if runner:
        code = runner(cmd, s, out)
    else:
        r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
        write_text_lf(out / "run-console.txt", redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
        code = r.returncode
    for p in out.rglob("*"):
        if p.is_file() and p.suffix.lower() in (".log", ".txt", ".md", ".json"):
            write_text_lf(p, redact(read_text(p)))
    rec["exit"] = code
    if s.save:
        found = find_save(sktr_mo2.profile_dir(profile) / "saves", s.save, since)
        rec["save_stem"] = found.stem if found else None
        if not found and code == 0:
            code = rec["exit"] = 8
            rec["error"] = "no save written during the session"
    rec["finished_utc"] = utc()
    state.setdefault("sessions", {})[s.id] = rec
    # the api variant goes back, so a stray launch runs the default variant
    api = scratch() / "variants" / "api" / "out" / PLUGIN
    if api.is_file():
        shutil.copy2(api, mod_dir() / PLUGIN)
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
        code = run_session(s, state, a.profile, a.slow_cell, runner)
        save_json(state_path, state)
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
    ap = argparse.ArgumentParser(prog="wp013_runs.py", description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("variants")
    c = sub.add_parser("compile")
    c.add_argument("--config", default="")
    sub.add_parser("deploy")
    r = sub.add_parser("run")
    r.add_argument("--profile", default="SkTr-dev")
    r.add_argument("--only")
    r.add_argument("--from", dest="from_")
    r.add_argument("--keep-going", action="store_true")
    r.add_argument("--slow-cell", default=SLOW_CELL)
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
