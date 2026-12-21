"""wp012_runs.py: WP-012 (persistence, names, text) on bor (leaf-wp-012.2; docs/parts/WP-012/bor-run.md).

Run through the venv (never a bare python3):
    .venv\\Scripts\\python.exe tests\\gates\\WP-012\\bor\\wp012_runs.py <command> ...

Commands ("run" starts the game through tools\\pc\\sktr_game.py: "PC free" only; the rest are windowless):
  picks    read the SF1Edit lookup report (tests\\gates\\WP-012\\evidence\\lookup012.txt, made by
           tests\\gates\\WP-012\\bor\\SkTr_Lookup012.pas) and write evidence\\picks.json: the head part
           (HDPT) the harness gives hunter A (the stand-in named in bor\\headpart012.json: Starfield has no scar HDPT), and the vanilla IDs the spec uses, re-read from the game data.
  render   write one spec copy per session (bor\\proto\\records\\proto012.tmpl.yaml with the session's Mode,
           SessionId, SaveName, HoldSeconds, the 40 struct rows and the head-part pick; the v2 variant adds an alias).
           --cloud: into bor\\proto\\rendered\\cloud with the fixture picks (plan only, never built).
  build    render, then build every variant with the records generator against the same frozen lock (the copied
           actor value, slate and terminal read the game data) into <dev root>\\scratch\\WP012\\variants\\<id>\\out;
           evidence\\build.txt, evidence\\build.json (one hash per variant).
  compile  PapyrusCompiler from <dev root>\\build.config.json, never -release: the harness with imports = its folder
           + the vanilla sources. evidence\\compile.txt, evidence\\compile.json.
  deploy   (MO2 closed) the harness .pex into the MO2 mod SkTr-Proto-WP012 (the plugin is copied per session).
  run      the sessions in order (MO2 closed), each one sktr_game.py run with its own plugin variant: apply (coc,
           saves SkTr012_apply), reload (loads it, passes 31 days, saves SkTr012_aged), aged (loads that),
           aliasv2 (loads the apply save with the v2 plugin), eyes (loads the apply save; ends with the operator
           part: --only eyes, computer use or Stephen). A "shot" line in the harness log makes this runner capture
           the game window (tools\\pc\\sktr_shot.py --window Starfield.exe); during the operator part it captures
           every 30 s. evidence\\sessions\\<id>\\, evidence\\runs.json.
  eyes     record what the operator saw: --item <name>=yes|no|unclear (repeatable) [--note text];
           evidence\\eyes.json (the items are EYES_ITEMS below).
  status   print the evidence state.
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

HERE = Path(__file__).resolve().parent
PROTO_DIR = HERE / "proto"
PROTO_CONFIG = PROTO_DIR / "records.config.json"
TEMPLATE = PROTO_DIR / "records" / "proto012.tmpl.yaml"
CLOUD_RENDER = PROTO_DIR / "rendered" / "cloud"
HARNESS_PSC = PROTO_DIR / "SkTr_Harness012.psc"
WP_DIR = REPO / "tests" / "gates" / "WP-012"
EVIDENCE = WP_DIR / "evidence"
CLOUD_PICKS = WP_DIR / "fixtures" / "picks-cloud.json"
HEADPART_CONFIG = HERE / "headpart012.json"

PLUGIN = "SkTr_Proto_WP012.esm"
MOD = "SkTr-Proto-WP012"
USER_LOG = "SkTr_Harness012"
COC_CELL = "NewAtlantisSpaceport"  # saving and loading work there (WP-002, WP-005, WP-021)
INI = ("Papyrus:bEnableLogging=1", "Papyrus:bEnableTrace=1", "Papyrus:bLoadDebugInformation=1",
       "General:bAlwaysActive=1", "General:bPauseOnAltTab=0")
ROW_COUNT = 40  # the roster limit (MASTER-PLAN WP-012: any array cap >= 64 passes; roster limit 40)
SHOT_RE = re.compile(r"SKTR\|H012\|shot\|name=([A-Za-z0-9_.-]+)")
OP_READY_RE = re.compile(r"SKTR\|H012\|operator\|ready")
OP_END_RE = re.compile(r"SKTR\|H012\|operator\|end")
DONE_RE = re.compile(r"SKTR\|DONE\|H012\|")
OPERATOR_SHOT_EVERY = 30.0
EYES_ITEMS = ("hud-token", "hud-plain", "scanner-token", "dialogue-token", "terminal-alias", "terminal-token",
              "slate-alias", "slate-token-number", "notice-alias-number", "subtitle-alias",
              "outfit-suit", "appearance-copied", "scar-visible")


class Session:
    def __init__(self, sid, mode, start, save="", hold=0.0, variant="v1", operator=False):
        self.id, self.mode, self.start, self.save = sid, mode, start, save
        self.hold, self.variant, self.operator = float(hold), variant, operator
        self.timeout = 900.0 + self.hold


SESSIONS = [
    Session("apply", "APPLY", "coc", save="SkTr012_apply"),
    Session("reload", "RELOAD", "load:apply", save="SkTr012_aged"),
    Session("aged", "AGED", "load:reload"),
    Session("aliasv2", "ALIASV2", "load:apply", variant="v2"),
    Session("eyes", "EYES", "load:apply", hold=480.0, operator=True),
]
BY_ID = {s.id: s for s in SESSIONS}
DEFAULT_CHAIN = [s.id for s in SESSIONS if not s.operator]


# ------------------------------------------------------------------ pure helpers (unit-tested in the cloud)

def rows_yaml(n: int = ROW_COUNT) -> str:
    """The struct-array property value: n rows Index/Label/Weight/Flag/Who (Who alternates actor A and the keyword)."""
    out = []
    for i in range(n):
        who = "SkTr_P012_ActA" if i % 2 == 0 else "SkTr_P012_KW_Mark"
        out.append("              - [{name: Index, type: int, value: %d}, {name: Label, type: string, value: row%d}, "
                   "{name: Weight, type: float, value: %s}, {name: Flag, type: bool, value: %s}, "
                   "{name: Who, type: object, value: %s}]" % (i, i, repr(i * 0.5), "true" if i % 2 == 0 else "false", who))
    return "\n".join(out)


def render(template: str, s: Session, picks: dict) -> str:
    """The spec for one session variant. Every token must be in the template exactly once."""
    values = {"@MODE@": s.mode, "@SESSION_ID@": json.dumps(s.id), "@SAVE_NAME@": json.dumps(s.save),
              "@HOLD_SECONDS@": repr(s.hold), "@SCAR_HDPT@": picks["headpart_hdpt"], "@ROWS@": rows_yaml()}
    out = template
    for tok, val in values.items():
        n = out.count(tok)
        if n != 1:
            raise ValueError("template: %s found %d times (want 1)" % (tok, n))
        out = out.replace(tok, val)
    if not re.match(r"^[0-9A-F]{6}:Starfield\.esm$", picks["headpart_hdpt"]):
        raise ValueError("picks: headpart_hdpt %r is not a Starfield.esm FormKey" % picks["headpart_hdpt"])
    v2 = [l for l in out.splitlines() if l.startswith("#V2#")]
    if len(v2) != 1:
        raise ValueError("template: %d #V2# lines (want 1)" % len(v2))
    if s.variant == "v2":
        out = "\n".join(l[4:] if l.startswith("#V2#") else l for l in out.splitlines()) + "\n"
    return out


def parse_lookup(text: str, config: dict | None = None) -> dict:
    """picks.json from the SF1Edit report: the head part named in headpart012.json (its "use" entry; the report must
    list it as an HDPT with that EditorID, a PNAM type and a model, i.e. a visible part), the checked vanilla IDs, and
    the counts. Raises ValueError when the report is incomplete. Starfield.esm has no scar HDPT (bor, WP-012)."""
    cfg = config if config is not None else json.loads(HEADPART_CONFIG.read_text(encoding="utf-8"))
    want = cfg[cfg["use"]]
    end = re.search(r"LOOKUP012 END hdpt=(\d+) book=(\d+) csty=(\d+) glob=(\d+)", text)
    if not end:
        raise ValueError("lookup report has no LOOKUP012 END line")
    recs = [l.split("|") for l in text.splitlines() if l.startswith("REC|")]
    hdpt = [r for r in recs if r[1] == "hdpt" and len(r) >= 7 and r[2].upper() == want["form_id"].upper()]
    if not hdpt or hdpt[0][3].lower() != want["editor_id"].lower():
        raise ValueError("lookup report lists no HDPT %s %s" % (want["form_id"], want["editor_id"]))
    if not hdpt[0][4].strip() or not hdpt[0][6].strip():
        raise ValueError("HDPT %s has no PNAM type or no model (not a visible part)" % want["form_id"])
    csty = {r[2].upper(): r[3] for r in recs if r[1] == "csty" and len(r) >= 4}
    glob = {r[2].upper(): r[3] for r in recs if r[1] == "glob" and len(r) >= 4}
    book = {r[2].upper(): r[3] for r in recs if r[1] == "book" and len(r) >= 4}
    checks = {"csty_178CA4": csty.get("178CA4", ""), "glob_000039": glob.get("000039", ""), "book_1CCFB0": book.get("1CCFB0", "")}
    missing = [k for k, v in checks.items() if not v]
    if missing:
        raise ValueError("lookup report does not confirm " + ", ".join(missing))
    return {"format": "sktr-wp012-picks/1", "headpart_hdpt": hdpt[0][2].upper() + ":Starfield.esm",
            "headpart_editor_id": hdpt[0][3], "headpart_type": hdpt[0][4], "headpart_model": hdpt[0][6], "confirmed": checks,
            "counts": {"hdpt": int(end.group(1)), "book": int(end.group(2)), "csty": int(end.group(3)), "glob": int(end.group(4))}}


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


def bat_lines(s: Session, state: dict) -> list:
    if s.start == "coc":
        return ["coc " + COC_CELL]
    src = s.start.split(":", 1)[1]
    stem = (state.get("sessions", {}).get(src) or {}).get("save_stem")
    if not stem:
        raise LookupError("session %s loads the save of %s, which has no recorded save" % (s.id, src))
    return ["load " + stem]


def game_args(s: Session, out: Path, profile: str, bats: list) -> list:
    args = ["run", "--id", "wp012-" + s.id, "--profile", profile, "--user-log", USER_LOG,
            "--done", DONE_RE.pattern, "--timeout", str(int(s.timeout)), "--out", str(out), "--mod", MOD, "--plugin", PLUGIN]
    for b in bats:
        args += ["--bat-line", b]
    for kv in INI:
        args += ["--ini", kv]
    return args


class ShotWatch:
    """Which captures are due from the harness log: one per new shot line (named <session>-<name>), and during the
    operator part one every OPERATOR_SHOT_EVERY seconds."""

    def __init__(self, sid: str):
        self.sid, self.seen, self.op_start, self.op_shots, self.op_end = sid, 0, None, 0, False

    def due(self, text: str, elapsed: float) -> list:
        names = SHOT_RE.findall(text)
        out = ["%s-%s" % (self.sid, n) for n in names[self.seen:]]
        self.seen = len(names)
        if self.op_start is None and OP_READY_RE.search(text):
            self.op_start = elapsed
        if OP_END_RE.search(text) or DONE_RE.search(text):
            self.op_end = True
        if self.op_start is not None and not self.op_end and elapsed - self.op_start >= OPERATOR_SHOT_EVERY * (self.op_shots + 1):
            self.op_shots += 1
            out.append("%s-operator-%02d" % (self.sid, self.op_shots))
        return out


def outcome(exit_reason: str, user_log: str) -> str:
    done = bool(DONE_RE.search(user_log or ""))
    if exit_reason == "GAME_NEVER_STARTED":
        return "NEVER_STARTED"
    if exit_reason == "SELF":
        return "DONE_SELF" if done else "CRASH"
    if exit_reason in ("KILLED_AFTER_DONE", "KILLED_AT_TIMEOUT"):
        return "KILLED_AFTER_DONE" if done else "HANG_KILLED"
    return "UNKNOWN"


def parse_eyes_items(items: list) -> dict:
    out = {}
    for it in items:
        m = re.match(r"^([a-z0-9-]+)=(yes|no|unclear)$", it)
        if not m or m.group(1) not in EYES_ITEMS:
            raise ValueError("bad --item %r (name one of %s, =yes|no|unclear)" % (it, ", ".join(EYES_ITEMS)))
        out[m.group(1)] = m.group(2)
    return out


def redact(text: str) -> str:
    """The repo is public: C:\\Users\\<name> becomes C:\\Users\\USER and the login name becomes USER."""
    text = re.sub(r"([A-Za-z]:(?:\\{1,2}|/)Users(?:\\{1,2}|/))([^\\/;:\s\"'<>|*?]+)",
                  lambda m: m.group(0) if m.group(2).upper() == "USER" else m.group(1) + "USER", text, flags=re.I)
    name = os.environ.get("USERNAME", "")
    if len(name) >= 3 and name.upper() != "USER":
        text = re.sub(r"(?<![A-Za-z0-9_])" + re.escape(name) + r"(?![A-Za-z0-9_])", "USER", text)
    return text


def utc() -> str:
    return _dt.datetime.now(_dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def save_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(json.dumps(data, indent=1, sort_keys=True) + "\n")


def load_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else {}


def write_render(dest: Path, s: Session, picks: dict) -> Path:
    dest.mkdir(parents=True, exist_ok=True)
    f = dest / "proto012.yaml"
    with open(f, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(render(TEMPLATE.read_text(encoding="utf-8"), s, picks))
    return f


# ------------------------------------------------------------------ commands that touch bor

def bor():
    from sktr_common import dev_path, guard_write, read_text, sha256_file, write_text_lf  # noqa: E402
    import sktr_mo2  # noqa: E402
    return dev_path, guard_write, read_text, sha256_file, write_text_lf, sktr_mo2


def scratch() -> Path:
    return bor()[0]("scratch", "WP012")


def cmd_picks(a) -> int:
    rep = Path(a.report)
    picks = parse_lookup(rep.read_text(encoding="utf-8", errors="replace"))
    save_json(EVIDENCE / "picks.json", picks)
    print("PICKS OK headpart=%s (%s, %s)" % (picks["headpart_hdpt"], picks["headpart_editor_id"], picks["headpart_type"]))
    return 0


def cmd_render(a) -> int:
    if a.cloud:
        picks = load_json(CLOUD_PICKS)
        f = write_render(CLOUD_RENDER, BY_ID["apply"], picks)
        print("RENDER OK cloud %s" % f.relative_to(REPO).as_posix())
        return 0
    picks = load_json(EVIDENCE / "picks.json")
    if not picks:
        raise SystemExit("ERROR: no evidence\\picks.json (run the SF1Edit lookup and 'picks' first)")
    for s in SESSIONS:
        write_render(scratch() / "variants" / s.id / "spec", s, picks)
    print("RENDER OK %d variants" % len(SESSIONS))
    return 0


def cmd_build(a) -> int:
    dev_path, guard_write, read_text, sha256_file, write_text_lf, _ = bor()
    cmd_render(argparse.Namespace(cloud=False))
    logs, rec = [], {"format": "sktr-wp012-build/1", "recorded_utc": utc(), "variants": {}}
    bad = 0
    for s in SESSIONS:
        base = guard_write(scratch() / "variants" / s.id)
        out = base / "out"
        if out.exists():
            shutil.rmtree(out)
        cmd = [sys.executable, str(REPO / "tools" / "records" / "sktr_records.py"), "--config", str(PROTO_CONFIG), "build",
               "--frozen", "--specs", str(base / "spec"), "--out", str(out)]
        if a.data:
            cmd += ["--data", a.data]
        r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
        logs.append("== %s\nCOMMAND=%s\nEXIT=%d\n%s%s" % (s.id, subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr))
        esm = out / PLUGIN
        rec["variants"][s.id] = {"exit": r.returncode, "variant": s.variant, "mode": s.mode,
                                 "sha256": sha256_file(esm) if esm.is_file() else "MISSING"}
        if r.returncode != 0 or not esm.is_file():
            bad += 1
    write_text_lf(EVIDENCE / "build.txt", redact("\n".join(logs)))
    save_json(EVIDENCE / "build.json", rec)
    print("BUILD OK %d variants" % len(SESSIONS) if not bad else "BUILD FAILED %d (see tests\\gates\\WP-012\\evidence\\build.txt)" % bad)
    return 0 if not bad else 1


def cmd_compile(a) -> int:
    dev_path, guard_write, read_text, sha256_file, write_text_lf, _ = bor()
    cfgp = Path(a.config) if a.config else dev_path("build.config.json")
    cfg = json.loads(read_text(cfgp))
    vanilla = [Path(v) for v in cfg.get("vanillaSourceDirs", [])]
    if not vanilla:
        raise SystemExit("ERROR: build config has no vanillaSourceDirs")
    out = guard_write(scratch() / "pex")
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    args = [HARNESS_PSC.name, "-f=" + cfg["papyrusFlags"], "-i=" + ";".join(str(i) for i in [PROTO_DIR] + vanilla), "-o=" + str(out)]
    r = subprocess.run([cfg["papyrusCompiler"]] + args, cwd=str(PROTO_DIR), capture_output=True, text=True,
                       encoding="utf-8", errors="replace")
    pex = out / HARNESS_PSC.with_suffix(".pex").name
    write_text_lf(EVIDENCE / "compile.txt", redact("COMMAND=PapyrusCompiler.exe %s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(args), r.returncode, r.stdout, r.stderr)))
    save_json(EVIDENCE / "compile.json", {"format": "sktr-wp012-compile/1", "recorded_utc": utc(), "release_flag": False,
                                          "exit": r.returncode, "script": HARNESS_PSC.name,
                                          "pex": sha256_file(pex) if pex.is_file() else "MISSING"})
    ok = r.returncode == 0 and pex.is_file()
    print("COMPILE OK" if ok else "COMPILE FAILED (see tests\\gates\\WP-012\\evidence\\compile.txt)")
    return 0 if ok else 1


def cmd_deploy(a) -> int:
    dev_path, guard_write, read_text, sha256_file, write_text_lf, sktr_mo2 = bor()
    sktr_mo2.require_closed()
    pex = scratch() / "pex" / HARNESS_PSC.with_suffix(".pex").name
    if not pex.is_file():
        raise SystemExit("ERROR: missing %s (run compile first)" % pex)
    mod = guard_write(dev_path("MO2", "mods", MOD))
    if mod.exists():
        shutil.rmtree(mod)
    (mod / "Scripts").mkdir(parents=True)
    shutil.copy2(pex, mod / "Scripts" / pex.name)
    save_json(EVIDENCE / "deploy.json", {"format": "sktr-wp012-deploy/1", "recorded_utc": utc(), "mod": MOD,
                                         "files": {"Scripts/" + pex.name: sha256_file(mod / "Scripts" / pex.name)}})
    print("DEPLOY OK %s" % MOD)
    return 0


def shoot(tag: str) -> str:
    r = subprocess.run([sys.executable, str(REPO / "tools" / "pc" / "sktr_shot.py"), "WP012", tag, "--epoch", "E1",
                        "--window", "Starfield.exe"], capture_output=True, text=True, encoding="utf-8", errors="replace")
    return "%s exit=%d %s" % (tag, r.returncode, (r.stdout + r.stderr).strip().replace("\n", " | "))


def user_log_path() -> Path:
    import sktr_game
    return sktr_game.mygames() / "Logs" / "Script" / "User" / ("%s.0.log" % USER_LOG)


def papyrus_log_path() -> Path:
    import sktr_game
    return sktr_game.mygames() / "Logs" / "Script" / "Papyrus.0.log"


def supervise(popen, s: Session, clock=time.monotonic, sleep=time.sleep, shooter=shoot, poll: float = 2.0) -> tuple:
    read_text = bor()[2]
    w, shots, ul, t0 = ShotWatch(s.id), [], user_log_path(), clock()
    while popen.poll() is None:
        text = read_text(ul) if ul.is_file() else ""
        for tag in w.due(text, clock() - t0):
            shots.append(shooter(tag))
        sleep(poll)
    return popen.wait(), shots


def find_save(saves_dir: Path, name: str, since: float):
    if not saves_dir.is_dir():
        return None
    new = [p for p in saves_dir.glob("*.sfs") if p.stat().st_mtime >= since - 1 and p.stem.lower() == name.lower()]
    return max(new, key=lambda p: p.stat().st_mtime) if new else None


def run_session(s: Session, state: dict, profile: str, shooter=shoot) -> int:
    dev_path, guard_write, read_text, sha256_file, write_text_lf, sktr_mo2 = bor()
    out = EVIDENCE / "sessions" / s.id
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    rec = {"mode": s.mode, "variant": s.variant, "started_utc": utc()}
    try:
        bats = bat_lines(s, state)
    except LookupError as exc:
        rec.update({"skipped": str(exc), "exit": 10, "outcome": "SKIPPED", "finished_utc": utc()})
        state.setdefault("sessions", {})[s.id] = rec
        return 10
    variant = scratch() / "variants" / s.id / "out" / PLUGIN
    built = load_json(EVIDENCE / "build.json").get("variants", {}).get(s.id, {})
    if not variant.is_file() or sha256_file(variant) != built.get("sha256"):
        raise SystemExit("ERROR: the %s variant is missing or differs from evidence\\build.json (run 'build')" % s.id)
    shutil.copy2(variant, guard_write(dev_path("MO2", "mods", MOD)) / PLUGIN)
    rec.update({"variant_sha256": built["sha256"], "bat": bats})
    ul = user_log_path()
    if ul.is_file():  # an old log would show an old shot or DONE line to the watch; kept, never deleted
        import sktr_common
        shutil.move(str(ul), str(sktr_common.unique_path(out / ("%s.before-run.log" % USER_LOG))))
    since = time.time()
    cmd = [sys.executable, str(REPO / "tools" / "pc" / "sktr_game.py")] + game_args(s, out, profile, bats)
    popen = subprocess.Popen(cmd, cwd=str(REPO))
    code, shots = supervise(popen, s, shooter=shooter)
    write_text_lf(out / "shots.txt", redact("\n".join(shots) + "\n") if shots else "none\n")
    pap = papyrus_log_path()
    if pap.is_file():
        write_text_lf(out / "papyrus.log", redact(read_text(pap)))
    for p in out.rglob("*"):
        if p.is_file() and p.suffix.lower() in (".log", ".txt", ".md", ".json"):
            write_text_lf(p, redact(read_text(p)))
    ex = {}
    if (out / "exit.txt").is_file():
        for line in read_text(out / "exit.txt").splitlines():
            if "=" in line:
                k, v = line.split("=", 1)
                ex[k.strip()] = v.strip()
    ulc = out / ("%s.user.log" % USER_LOG)
    rec.update({"exit": code, "exit_reason": ex.get("EXIT_REASON", "MISSING"), "shots": len(shots)})
    rec["outcome"] = outcome(rec["exit_reason"], read_text(ulc) if ulc.is_file() else "")
    if s.save:
        found = find_save(sktr_mo2.profile_dir(profile) / "saves", s.save, since)
        rec["save_stem"] = found.stem if found else None
        if not found and code == 0:
            code = rec["exit"] = 8
            rec["error"] = "no save written during the session"
    rec["finished_utc"] = utc()
    state.setdefault("sessions", {})[s.id] = rec
    return code


def cmd_run(a, shooter=shoot) -> int:
    sktr_mo2 = bor()[5]
    sktr_mo2.require_closed()
    state_path = EVIDENCE / "runs.json"
    state = load_json(state_path)
    ids = chain(a.only.split(",") if a.only else None, a.from_)
    first_bad = 0
    for sid in ids:
        s = BY_ID[sid]
        print("== session %s (%s, start %s, %s)" % (s.id, s.mode, s.start, s.variant))
        if s.operator:
            print("   operator part: the harness logs 'operator|ready', then waits %d s for the checks of bor-run.md part D" % s.hold)
        code = run_session(s, state, a.profile, shooter)
        save_json(state_path, state)
        r = state["sessions"][sid]
        print("   exit=%d outcome=%s save=%s shots=%s" % (code, r.get("outcome"), r.get("save_stem"), r.get("shots")))
        if code != 0:
            first_bad = first_bad or code
            print("RUNS STOPPED at %s (exit %d)" % (sid, code))
            return code
    print("RUNS DONE " + " ".join(ids))
    return first_bad


def cmd_eyes(a) -> int:
    items = parse_eyes_items(a.item or [])
    data = load_json(EVIDENCE / "eyes.json") or {"format": "sktr-wp012-eyes/1", "items": {}}
    data["items"].update(items)
    data["recorded_utc"] = utc()
    if a.note:
        data.setdefault("notes", []).append(a.note)
    if a.by:
        data["by"] = a.by
    save_json(EVIDENCE / "eyes.json", data)
    missing = [i for i in EYES_ITEMS if i not in data["items"]]
    print("EYES RECORDED %d/%d%s" % (len(data["items"]), len(EYES_ITEMS), (" missing: " + ", ".join(missing)) if missing else ""))
    return 0


def cmd_status(a) -> int:
    for name in ("picks.json", "build.json", "compile.json", "deploy.json", "eyes.json"):
        print("%s: %s" % (name, "present" if (EVIDENCE / name).is_file() else "missing"))
    state = load_json(EVIDENCE / "runs.json")
    for s in SESSIONS:
        r = state.get("sessions", {}).get(s.id)
        print("%-8s %s" % (s.id, ("exit=%s outcome=%s save=%s" % (r.get("exit"), r.get("outcome"), r.get("save_stem"))) if r else "not run"))
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("picks")
    p.add_argument("--report", default=str(EVIDENCE / "lookup012.txt"))
    r = sub.add_parser("render")
    r.add_argument("--cloud", action="store_true")
    b = sub.add_parser("build")
    b.add_argument("--data", help="game Data folder (default: the config's bor path)")
    c = sub.add_parser("compile")
    c.add_argument("--config", help="build config (default <dev root>\\build.config.json)")
    sub.add_parser("deploy")
    rn = sub.add_parser("run")
    rn.add_argument("--profile", default="SkTr-dev")
    rn.add_argument("--only", help="comma-separated session ids (eyes runs only when named)")
    rn.add_argument("--from", dest="from_")
    e = sub.add_parser("eyes")
    e.add_argument("--item", action="append")
    e.add_argument("--note")
    e.add_argument("--by", help="who looked: stephen or computer-use")
    sub.add_parser("status")
    a = ap.parse_args(argv)
    return {"picks": cmd_picks, "render": cmd_render, "build": cmd_build, "compile": cmd_compile, "deploy": cmd_deploy,
            "run": cmd_run, "eyes": cmd_eyes, "status": cmd_status}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
