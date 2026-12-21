"""wp017_runs.py: WP-017 (boards, poster script, runtime placement; gates G-01, G-02, G-29, G-35) on bor, text only
(leaf-wp-017.2; docs/parts/WP-017/bor-run.md).

Run through the venv (never a bare python3):
    .venv\\Scripts\\python.exe tests\\gates\\WP-017\\bor\\wp017_runs.py <command> ...

Commands (Part A, windowless; Part B, PC free):
  sources  (A) SHA-256 (LF line ends) of the vanilla sources the G-35 summary read, looked up in the CK's extracted
           sources (build.config.json vanillaSourceDirs); evidence\\sources.json. No game, no window.
  build    (A) the two throwaway prototype plugins with the records generator and the game Data folder (their Copy
           records duplicate vanilla records): SkTr_Proto_WP017.esm (A) and SkTr_Proto_WP017b.esm (B), frozen locks,
           into <dev root>\\scratch\\WP017\\out-a / out-b. evidence\\build-a.txt/.json, build-b.*, and the Mutagen read-back
           of each (readback-a.json, readback-b.json: our records as JSON, no binary).
  compile  (A) PapyrusCompiler from build.config.json, never -release/-final: the harness SkTr_Proto017.psc, imports
           its folder + the vanilla sources. evidence\\compile.txt/.json.
  deploy   (A, MO2 closed) both plugins and the .pex into the MO2 mod SkTr-Proto017 (replaced whole); refuses when a
           prototype plugin is already listed in the profile's plugins.txt (the sessions add them, in order, for the
           session only). evidence\\deploy.json.
  xedit    (B, opens SF1Edit once, closes itself) SF1Edit header gate report on Starfield.esm, SFBGS003.esm and both
           prototype plugins (short plugin list): masters, overrides, signatures. The mod SkTr-Proto017 is switched on
           in modlist.txt for this run only and the file is restored byte for byte. evidence\\headergate.txt.
  run --session s1|s2|s3  (B, one self-quitting game session each, about 8-15 min) through tools\\pc\\sktr_game.py:
           s1  bat "coc SFBGS003TrackersAllianceHQ", plugins A then B; the harness saves SkTr_WP017_S1 and quits;
           s2  bat "load SkTr_WP017_S1" (needs s1's save), plugins A then B;
           s3  bat "coc SFBGS003TrackersAllianceHQ", plugins B then A (the other load order; it saves over the S1
               save, so it runs after s2).
           While the game runs, each SKTR|SHOT|<name> line of the harness gets one window capture (sktr_shot.py
           --window Starfield.exe, PrintWindow, no input); the PNGs stay on bor, paths and hashes in shots.txt.
           evidence\\session-<s>\\ (user log, Papyrus SkTr lines, exit.txt, shots.txt), run-console-<s>.txt.
  status   print the evidence JSON files and each session's exit.txt.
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

HERE = Path(__file__).resolve().parent
PROTO = {"a": HERE / "proto" / "records.config.json", "b": HERE / "protob" / "records.config.json"}
PLUGINS = {"a": "SkTr_Proto_WP017.esm", "b": "SkTr_Proto_WP017b.esm"}
HARNESS_PSC = HERE / "proto" / "SkTr_Proto017.psc"
WP_DIR = REPO / "tests" / "gates" / "WP-017"
EVIDENCE = WP_DIR / "evidence"
G35_DOC = REPO / "docs" / "parts" / "WP-017" / "g35-poster-scripts.md"
MOD = "SkTr-Proto017"
USER_LOG = "SkTr_Proto017"
SAVE_NAME = "SkTr_WP017_S1"
COC_CELL = "SFBGS003TrackersAllianceHQ"  # RECORDS: CELL FD000A2B of the HQ display REFR FD00F9CE
DONE_RE = r"SKTR\|DONE\|P017\|"
SHOT_RE = re.compile(r"SKTR\|SHOT\|(\w+)")
SHOTS = ("poster_front", "poster_back", "key_before", "key_after")
SESSIONS = {
    "s1": {"bat": "coc " + COC_CELL, "order": ("a", "b"), "timeout": 1500},
    "s2": {"bat": "load " + SAVE_NAME, "order": ("a", "b"), "timeout": 1500},
    "s3": {"bat": "coc " + COC_CELL, "order": ("b", "a"), "timeout": 1500},
}
INI = ("Papyrus:bEnableLogging=1", "Papyrus:bEnableTrace=1", "Papyrus:bLoadDebugInformation=1",
       "General:bAlwaysActive=1", "General:bPauseOnAltTab=0")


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
    return _common().dev_path("scratch", "WP017")


def build_config(path: str) -> dict:
    p = Path(path) if path else _common().dev_path("build.config.json")
    if not p.is_file():
        raise SystemExit("ERROR: no build config at %s (docs/parts/WP-004/bor-run.md C2 makes it)" % p)
    return json.loads(p.read_text(encoding="utf-8-sig"))


# ------------------------------------------------------------------ pure helpers (unit-tested in the cloud)

def g35_table(text: str) -> list:
    """The hash table of the G-35 summary: [(relative path, sha256)]."""
    return re.findall(r"^\| `([^`]+\.psc)` \| `([0-9a-f]{64})` \|$", text, flags=re.M)


def find_source(dirs: list, rel: str):
    """A vanilla source by its path under Scripts/Source, else by its file name (one hit only)."""
    for d in dirs:
        p = Path(d).joinpath(*rel.split("/"))
        if p.is_file():
            return p
    hits = [p for d in dirs if Path(d).is_dir() for p in Path(d).rglob(Path(rel).name)]
    return hits[0] if len(hits) == 1 else None


def sha256_lf(path: Path) -> str:
    import hashlib
    text = path.read_bytes().decode("utf-8-sig").replace("\r\n", "\n")
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def records_cmd(which: str, out: Path, data=None) -> list:
    cmd = [sys.executable, str(REPO / "tools" / "records" / "sktr_records.py"), "--config", str(PROTO[which]), "build",
           "--frozen", "--out", str(out)]
    if data:
        cmd += ["--data", str(data)]
    return cmd


def compile_args(cfg: dict, out: Path, imports: list) -> list:
    """PapyrusCompiler arguments, one script per call, never -release or -final (MASTER-PLAN 2.5, P-01)."""
    return [HARNESS_PSC.name, "-f=" + cfg["papyrusFlags"], "-i=" + ";".join(str(i) for i in imports), "-o=" + str(out)]


def game_args(session: str, out: Path, profile: str) -> list:
    s = SESSIONS[session]
    args = ["run", "--id", "wp017-" + session, "--profile", profile, "--user-log", USER_LOG, "--done", DONE_RE,
            "--timeout", str(s["timeout"]), "--out", str(out), "--bat-line", s["bat"], "--mod", MOD]
    for w in s["order"]:
        args += ["--plugin", PLUGINS[w]]
    for kv in INI:
        args += ["--ini", kv]
    return args


def listed_protos(plugins_txt_lines: list) -> list:
    """Prototype plugins already listed in a plugins.txt (enabled or not): deploy refuses them, because the sessions
    must add them in their own order and the restore must leave them out."""
    names = {p.lower() for p in PLUGINS.values()}
    return [l.strip().lstrip("*") for l in plugins_txt_lines if l.strip().lstrip("*").lower() in names]


def new_shots(text: str, taken: set) -> list:
    """SHOT names in the user log text that were not captured yet, in log order (each once)."""
    out = []
    for m in SHOT_RE.finditer(text):
        n = m.group(1)
        if n not in taken and n not in out:
            out.append(n)
    return out


# ------------------------------------------------------------------ commands (bor)

def cmd_sources(a) -> int:
    cfg = build_config(a.config)
    dirs = [str(d) for d in cfg.get("vanillaSourceDirs", [])]
    if not dirs:
        raise SystemExit("ERROR: build config has no vanillaSourceDirs")
    files = {}
    for rel, _ in g35_table(G35_DOC.read_text(encoding="utf-8")):
        p = find_source(dirs, rel)
        files[rel] = sha256_lf(p) if p else "MISSING"
    save_json(EVIDENCE / "sources.json", {"format": "sktr-wp017-sources/1", "recorded_utc": utc(), "dirs": len(dirs), "files": files})
    missing = [k for k, v in files.items() if v == "MISSING"]
    print("SOURCES HASHED files=%d missing=%d" % (len(files), len(missing)))
    return 1 if missing else 0


def cmd_build(a) -> int:
    c = _common()
    code = 0
    for w in ("a", "b"):
        out = c.guard_write(scratch() / ("out-" + w))
        if out.exists():
            shutil.rmtree(out)
        cmd = records_cmd(w, out, a.data)
        r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
        write_lf(EVIDENCE / ("build-%s.txt" % w), redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
        esm = out / PLUGINS[w]
        dump = out / "dump-esm.json"
        if dump.is_file():
            write_lf(EVIDENCE / ("readback-%s.json" % w), dump.read_text(encoding="utf-8"))
        rec = {"format": "sktr-wp017-build/1", "recorded_utc": utc(), "exit": r.returncode, "esm": PLUGINS[w],
               "sha256": c.sha256_file(esm) if esm.is_file() else "MISSING"}
        save_json(EVIDENCE / ("build-%s.json" % w), rec)
        ok = r.returncode == 0 and esm.is_file()
        print(("BUILD OK %s %s" % (PLUGINS[w], rec["sha256"])) if ok else ("BUILD FAILED %s (see tests\\gates\\WP-017\\evidence\\build-%s.txt)" % (PLUGINS[w], w)))
        code = code or (0 if ok else 1)
    return code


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
    args = compile_args(cfg, out, [HARNESS_PSC.parent] + vanilla)
    r = subprocess.run([cfg["papyrusCompiler"]] + args, cwd=str(HARNESS_PSC.parent), capture_output=True, text=True,
                       encoding="utf-8", errors="replace")
    pex = out / HARNESS_PSC.with_suffix(".pex").name
    write_lf(EVIDENCE / "compile.txt", redact("COMMAND=PapyrusCompiler.exe %s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(args), r.returncode, r.stdout, r.stderr)))
    rec = {"format": "sktr-wp017-compile/1", "recorded_utc": utc(), "release_flag": False, "exit": r.returncode,
           "script": HARNESS_PSC.name, "pex": c.sha256_file(pex) if pex.is_file() else "MISSING", "vanilla_dirs": len(vanilla)}
    save_json(EVIDENCE / "compile.json", rec)
    ok = r.returncode == 0 and pex.is_file()
    print("COMPILE OK" if ok else "COMPILE FAILED (see tests\\gates\\WP-017\\evidence\\compile.txt)")
    return 0 if ok else 1


def cmd_deploy(a, procs=None) -> int:
    c = _common()
    import sktr_mo2
    sktr_mo2.require_closed(procs)
    listed = listed_protos(sktr_mo2.read_list(sktr_mo2.profile_dir(a.profile) / "plugins.txt"))
    if listed:
        raise SystemExit("ERROR: %s already listed in the %s plugins.txt; remove them (the sessions add them for the run only)" % (", ".join(listed), a.profile))
    files = {PLUGINS["a"]: scratch() / "out-a" / PLUGINS["a"], PLUGINS["b"]: scratch() / "out-b" / PLUGINS["b"],
             "Scripts/SkTr_Proto017.pex": scratch() / "pex" / "SkTr_Proto017.pex"}
    for f in files.values():
        if not f.is_file():
            raise SystemExit("ERROR: missing %s (run build and compile first)" % f)
    mod = c.guard_write(c.dev_path("MO2", "mods", MOD))
    if mod.exists():
        shutil.rmtree(mod)
    (mod / "Scripts").mkdir(parents=True)
    hashes = {}
    for rel, src in files.items():
        dst = mod.joinpath(*rel.split("/"))
        shutil.copy2(src, dst)
        hashes[MOD + "/" + rel] = c.sha256_file(dst)
    save_json(EVIDENCE / "deploy.json", {"format": "sktr-wp017-deploy/1", "recorded_utc": utc(), "files": hashes,
                                         "plugins_listed_before": listed})
    print("DEPLOY OK %s (%s)" % (MOD, ", ".join(files)))
    return 0


def cmd_xedit(a, procs=None) -> int:
    c = _common()
    import sktr_mo2
    sktr_mo2.require_closed(procs)
    ml_path = sktr_mo2.profile_dir(a.profile) / "modlist.txt"
    before = ml_path.read_bytes()
    out = EVIDENCE / "headergate.txt"
    cmd = [sys.executable, str(REPO / "tools" / "pc" / "sktr_xedit.py"), "run", str(REPO / "tools" / "xedit" / "SkTr_HeaderGate.pas"),
           "--profile", a.profile, "--timeout", "900", "--launch", "mo2", "--short",
           "--extra", PLUGINS["a"], "--extra", PLUGINS["b"], "--out", str(out)]
    try:
        sktr_mo2.write_list(ml_path, sktr_mo2.set_mod(sktr_mo2.read_list(ml_path), MOD, True))
        r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
    finally:
        ml_path.write_bytes(before)
    restored = ml_path.read_bytes() == before
    write_lf(EVIDENCE / "xedit-console.txt", redact("COMMAND=%s\nEXIT=%d\nMODLIST_RESTORED=%s\n%s%s" % (
        subprocess.list2cmdline(cmd), r.returncode, restored, r.stdout, r.stderr)))
    if out.is_file():
        write_lf(out, redact(out.read_text(encoding="utf-8", errors="replace")))
    print("XEDIT EXIT %d modlist_restored=%s (report tests\\gates\\WP-017\\evidence\\headergate.txt)" % (r.returncode, restored))
    return r.returncode if restored else 9


def user_log_path() -> Path:
    import sktr_game
    return sktr_game.mygames() / "Logs" / "Script" / "User" / ("%s.0.log" % USER_LOG)


def save_path(profile: str) -> Path:
    # b23 (bor): MO2 keeps the dev profile's saves in the profile folder, not in Documents
    import sktr_mo2
    return sktr_mo2.profile_dir(profile) / "saves" / (SAVE_NAME + ".sfs")


def shots_during(popen, session: str, out: Path, poll: float = 1.0) -> list:
    """Only a user log written after this session started counts (sktr_game.py moves an older one away first)."""
    taken, rows, ul, t0 = set(), [], user_log_path(), time.time()
    while popen.poll() is None:
        fresh = ul.is_file() and ul.stat().st_mtime > t0
        text = ul.read_text(encoding="utf-8", errors="replace") if fresh else ""
        for name in new_shots(text, taken):
            r = subprocess.run([sys.executable, str(REPO / "tools" / "pc" / "sktr_shot.py"), "WP017" + session.upper(), name,
                                "--epoch", "E1", "--window", "Starfield.exe"], capture_output=True, text=True,
                               encoding="utf-8", errors="replace")
            taken.add(name)
            rows.append("SHOT %s exit=%d %s" % (name, r.returncode, (r.stdout + r.stderr).strip().replace("\n", " | ")))
        time.sleep(poll)
    write_lf(out / "shots.txt", redact("\n".join(rows) + "\n"))
    return rows


def cmd_run(a) -> int:
    s = a.session
    if s == "s2" and not save_path(a.profile).is_file():
        raise SystemExit("ERROR: no %s save (run --session s1 first)" % SAVE_NAME)
    out = EVIDENCE / ("session-" + s)
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    save_before = save_path(a.profile).stat().st_mtime if save_path(a.profile).is_file() else None
    cmd = [sys.executable, str(REPO / "tools" / "pc" / "sktr_game.py")] + game_args(s, out, a.profile)
    popen = subprocess.Popen(cmd, cwd=str(REPO), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
                             encoding="utf-8", errors="replace")
    import threading
    console = []
    t = threading.Thread(target=lambda: console.extend(popen.stdout), daemon=True)
    t.start()
    rows = shots_during(popen, s, out)
    code = popen.wait()
    t.join(10)
    for p in out.rglob("*"):
        if p.is_file() and p.suffix.lower() in (".log", ".txt", ".md", ".json"):
            write_lf(p, redact(p.read_text(encoding="utf-8", errors="replace")))
    sp = save_path(a.profile)
    save_json(out / "run.json", {"format": "sktr-wp017-run/1", "session": s, "recorded_utc": utc(), "exit": code,
                                 "order": [PLUGINS[w] for w in SESSIONS[s]["order"]], "bat": SESSIONS[s]["bat"],
                                 "shots": len(rows), "shots_ok": sum(1 for r in rows if " exit=0 " in r + " "),
                                 "save_written": bool(sp.is_file() and sp.stat().st_mtime != save_before)})
    write_lf(EVIDENCE / ("run-console-%s.txt" % s), redact("COMMAND=%s\nEXIT=%d\n%s" % (subprocess.list2cmdline(cmd), code, "".join(console))))
    print("RUN %s EXIT %d (sktr_game.py; 0 = DONE seen, the game quit by itself, restore equal)" % (s, code))
    return code


def cmd_status(a) -> int:
    for name in ("sources.json", "build-a.json", "build-b.json", "compile.json", "deploy.json"):
        p = EVIDENCE / name
        print("%s: %s" % (name, p.read_text(encoding="utf-8").strip() if p.is_file() else "missing"))
    for s in SESSIONS:
        ex = EVIDENCE / ("session-" + s) / "exit.txt"
        print("session-%s exit.txt: %s" % (s, ex.read_text(encoding="utf-8").strip() if ex.is_file() else "missing"))
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    for n in ("sources", "compile"):
        p = sub.add_parser(n)
        p.add_argument("--config", help="build config (default <dev root>\\build.config.json)")
    b = sub.add_parser("build")
    b.add_argument("--data", help="game Data folder (default: SKTR_GAME_DATA or the records config's bor path)")
    for n in ("deploy", "xedit"):
        p = sub.add_parser(n)
        p.add_argument("--profile", default="SkTr-dev")
    r = sub.add_parser("run")
    r.add_argument("--session", required=True, choices=sorted(SESSIONS))
    r.add_argument("--profile", default="SkTr-dev")
    sub.add_parser("status")
    a = ap.parse_args(argv)
    return {"sources": cmd_sources, "build": cmd_build, "compile": cmd_compile, "deploy": cmd_deploy, "xedit": cmd_xedit,
            "run": cmd_run, "status": cmd_status}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
