"""wp019_runs.py: WP-019 (G-18 cruise exit, G-30 PCM overlays) on bor (leaf-wp-019.2; docs/parts/WP-019/bor-run.md).

Run through the venv (never a bare python3):
    .venv\\Scripts\\python.exe tests\\gates\\WP-019\\bor\\wp019_runs.py <command> ...

Commands ("run" starts the game through tools\\pc\\sktr_game.py and needs the pilot: a computer-use block or Stephen;
the rest are windowless):
  build        the harness plugin SkTr_Proto_WP019.esm from bor\\proto\\records (frozen lock, no game data) with the
               records generator into <dev root>\\scratch\\WP019\\out; log evidence\\build.txt; hash in
               tests\\gates\\WP-019\\proto\\SkTr_Proto_WP019.esm.sha256 and evidence\\build.json.
  compile      PapyrusCompiler from <dev root>\\build.config.json, never -release: the harness and the overlay probe,
               imports = their folder + the vanilla sources. Log evidence\\compile.txt, evidence\\compile.json.
  deploy       (MO2 closed) the plugin and the harness .pex into the MO2 mod SkTr-Proto-WP019 (replaced whole); the
               probe .pex and .psc into the MO2 mod SkTr-Proto-WP019-PCM (Scripts\\ and Scripts\\Source\\; a plugin
               already there is kept). evidence\\deploy.json. No profile list is touched.
  collect-pcm  (MO2 closed, after the CK block) moves SkTr_Proto_WP019_PCM.esm that the CK saved (MO2 overwrite, or
               already in the mod) into SkTr-Proto-WP019-PCM; records its hash in
               tests\\gates\\WP-019\\proto\\SkTr_Proto_WP019_PCM.esm.sha256 and evidence\\collect-pcm.json; lists
               anything else left in overwrite (never deletes it).
  run          one sktr_game.py session (MO2 closed): bat "load <save>", the mod SkTr-Proto-WP019 and its plugin
               (with --with-pcm also SkTr-Proto-WP019-PCM and its plugin) on for the session only, Papyrus logging on,
               user log SkTr_Harness019, done line SKTR|DONE|H019|; evidence\\session\\ (or session-<tag>\\).
  status       print the evidence JSON files.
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
from sktr_common import dev_path, guard_write, read_text, sha256_file, write_text_lf  # noqa: E402
import sktr_mo2  # noqa: E402

HERE = Path(__file__).resolve().parent
PROTO_DIR = HERE / "proto"
PROTO_CONFIG = PROTO_DIR / "records.config.json"
HARNESS_PSC = PROTO_DIR / "SkTr_Proto019_Harness.psc"
PROBE_PSC = PROTO_DIR / "SkTr_Proto019_OverlayProbe.psc"
SCRIPTS = (HARNESS_PSC, PROBE_PSC)
WP_DIR = REPO / "tests" / "gates" / "WP-019"
EVIDENCE = WP_DIR / "evidence"
HASH_RECORD = WP_DIR / "proto" / "SkTr_Proto_WP019.esm.sha256"
PCM_HASH_RECORD = WP_DIR / "proto" / "SkTr_Proto_WP019_PCM.esm.sha256"

PLUGIN = "SkTr_Proto_WP019.esm"
MOD = "SkTr-Proto-WP019"
PCM_PLUGIN = "SkTr_Proto_WP019_PCM.esm"
PCM_MOD = "SkTr-Proto-WP019-PCM"
USER_LOG = "SkTr_Harness019"
DONE_RE = r"SKTR\|DONE\|H019\|"
INI = ("Papyrus:bEnableLogging=1", "Papyrus:bEnableTrace=1", "Papyrus:bLoadDebugInformation=1",
       "General:bAlwaysActive=1", "General:bPauseOnAltTab=0")
# The harness waits up to 1200 s for cruise, 180 s for the re-entry and 1800 s for the landings (its defaults).
TIMEOUT = 3900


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
    return dev_path("scratch", "WP019")


def build_config(path: str) -> dict:
    p = Path(path) if path else dev_path("build.config.json")
    if not p.is_file():
        raise SystemExit("ERROR: no build config at %s (docs/parts/WP-004/bor-run.md C2 makes it)" % p)
    return json.loads(read_text(p))


def records_cmd(out: Path) -> list:
    return [sys.executable, str(REPO / "tools" / "records" / "sktr_records.py"), "--config", str(PROTO_CONFIG), "build",
            "--frozen", "--out", str(out), "--data", "none"]


def compile_args(cfg: dict, psc: Path, out: Path, imports: list) -> list:
    """PapyrusCompiler arguments, one script per call, never -release (MASTER-PLAN 2.5)."""
    return [psc.name, "-f=" + cfg["papyrusFlags"], "-i=" + ";".join(str(i) for i in imports), "-o=" + str(out)]


def session_dir(tag: str) -> Path:
    return EVIDENCE / ("session" if not tag else "session-" + tag)


def game_args(out: Path, profile: str, save: str, with_pcm: bool, tag: str = "") -> list:
    if not re.fullmatch(r"[A-Za-z0-9_.-]+", save or ""):
        raise SystemExit("ERROR: --save needs a save name of letters, digits, '.', '_' or '-' (got %r)" % save)
    args = ["run", "--id", "wp019-cruise" + ("-" + tag if tag else ""), "--profile", profile, "--user-log", USER_LOG,
            "--done", DONE_RE, "--timeout", str(TIMEOUT), "--out", str(out), "--bat-line", "load " + save,
            "--mod", MOD, "--plugin", PLUGIN]
    if with_pcm:
        args += ["--mod", PCM_MOD, "--plugin", PCM_PLUGIN]
    for kv in INI:
        args += ["--ini", kv]
    return args


def cmd_build(a) -> int:
    out = guard_write(scratch() / "out")
    if out.exists():
        shutil.rmtree(out)
    cmd = records_cmd(out)
    r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
    write_text_lf(EVIDENCE / "build.txt", redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
    esm = out / PLUGIN
    rec = {"format": "sktr-wp019-build/1", "recorded_utc": utc(), "exit": r.returncode,
           "sha256": sha256_file(esm) if esm.is_file() else "MISSING", "esm": PLUGIN}
    save_json(EVIDENCE / "build.json", rec)
    if r.returncode != 0 or not esm.is_file():
        print("BUILD FAILED (see tests\\gates\\WP-019\\evidence\\build.txt)")
        return 1
    HASH_RECORD.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(HASH_RECORD, "%s  %s\n" % (rec["sha256"], PLUGIN))
    print("BUILD OK %s %s" % (PLUGIN, rec["sha256"]))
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
    log, pex = [], {}
    ok = True
    for psc in SCRIPTS:
        args = compile_args(cfg, psc, out, [PROTO_DIR] + vanilla)
        r = subprocess.run([cfg["papyrusCompiler"]] + args, cwd=str(PROTO_DIR), capture_output=True, text=True,
                           encoding="utf-8", errors="replace")
        f = out / psc.with_suffix(".pex").name
        log.append("COMMAND=PapyrusCompiler.exe %s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(args), r.returncode, r.stdout, r.stderr))
        pex[psc.name] = sha256_file(f) if f.is_file() else "MISSING"
        ok = ok and r.returncode == 0 and f.is_file()
    write_text_lf(EVIDENCE / "compile.txt", redact("\n".join(log)))
    save_json(EVIDENCE / "compile.json", {"format": "sktr-wp019-compile/1", "recorded_utc": utc(), "release_flag": False,
                                          "exit": 0 if ok else 1, "pex": pex, "vanilla_dirs": len(vanilla)})
    print("COMPILE OK scripts=%d" % len(SCRIPTS) if ok else "COMPILE FAILED (see tests\\gates\\WP-019\\evidence\\compile.txt)")
    return 0 if ok else 1


def cmd_deploy(a, procs=None) -> int:
    sktr_mo2.require_closed(procs)
    esm = scratch() / "out" / PLUGIN
    pexes = {p.name: scratch() / "pex" / p.with_suffix(".pex").name for p in SCRIPTS}
    for f in [esm] + list(pexes.values()):
        if not f.is_file():
            raise SystemExit("ERROR: missing %s (run build and compile first)" % f)
    recorded = read_text(HASH_RECORD).split()[0] if HASH_RECORD.is_file() else ""
    if sha256_file(esm) != recorded:
        raise SystemExit("ERROR: %s does not hash to the recorded build (%s): run build again" % (esm, HASH_RECORD.name))
    mod = guard_write(dev_path("MO2", "mods", MOD))
    if mod.exists():
        shutil.rmtree(mod)
    (mod / "Scripts").mkdir(parents=True)
    shutil.copy2(esm, mod / PLUGIN)
    hp = pexes[HARNESS_PSC.name]
    shutil.copy2(hp, mod / "Scripts" / hp.name)
    pcm = guard_write(dev_path("MO2", "mods", PCM_MOD))
    (pcm / "Scripts" / "Source").mkdir(parents=True, exist_ok=True)
    pp = pexes[PROBE_PSC.name]
    shutil.copy2(pp, pcm / "Scripts" / pp.name)
    shutil.copy2(PROBE_PSC, pcm / "Scripts" / "Source" / PROBE_PSC.name)
    rec = {"format": "sktr-wp019-deploy/1", "recorded_utc": utc(), "mod": MOD, "pcm_mod": PCM_MOD,
           "files": {PLUGIN: sha256_file(mod / PLUGIN), "Scripts/" + hp.name: sha256_file(mod / "Scripts" / hp.name)},
           "pcm_files": {"Scripts/" + pp.name: sha256_file(pcm / "Scripts" / pp.name)}}
    save_json(EVIDENCE / "deploy.json", rec)
    print("DEPLOY OK %s %s" % (MOD, PCM_MOD))
    return 0


def find_pcm_plugin(overwrite: Path, mod: Path):
    """The plugin the CK saved: in MO2 overwrite (a new file) or back in the mod (MO2 writes an edited file back)."""
    for p in (overwrite / PCM_PLUGIN, mod / PCM_PLUGIN):
        if p.is_file():
            return p
    return None


def cmd_collect_pcm(a, procs=None) -> int:
    sktr_mo2.require_closed(procs)
    overwrite = dev_path("MO2", "overwrite")
    mod = guard_write(dev_path("MO2", "mods", PCM_MOD))
    src = find_pcm_plugin(overwrite, mod)
    if src is None:
        print("COLLECT FAILED: %s is neither in MO2 overwrite nor in %s (save it in the CK first)" % (PCM_PLUGIN, PCM_MOD))
        return 1
    mod.mkdir(parents=True, exist_ok=True)
    dst = mod / PCM_PLUGIN
    if src != dst:
        guard_write(src)
        shutil.move(str(src), str(dst))
    digest = sha256_file(dst)
    PCM_HASH_RECORD.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(PCM_HASH_RECORD, "%s  %s\n" % (digest, PCM_PLUGIN))
    left = sorted(str(p.relative_to(overwrite)) for p in overwrite.rglob("*") if p.is_file()) if overwrite.is_dir() else []
    save_json(EVIDENCE / "collect-pcm.json", {"format": "sktr-wp019-collect/1", "recorded_utc": utc(), "plugin": PCM_PLUGIN,
                                              "sha256": digest, "from": "overwrite" if src != dst else "mod",
                                              "overwrite_left": left})
    print("COLLECT OK %s %s" % (PCM_PLUGIN, digest))
    for f in left:
        print("OVERWRITE LEFT %s (not ours to delete here: report it, plan/03 6.4)" % f)
    return 0 if not left else 3


def cmd_run(a) -> int:
    out = session_dir(a.tag)
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    cmd = [sys.executable, str(REPO / "tools" / "pc" / "sktr_game.py")] + game_args(out, a.profile, a.save, a.with_pcm, a.tag)
    r = subprocess.run(cmd, cwd=str(REPO), capture_output=True, text=True, encoding="utf-8", errors="replace")
    console = EVIDENCE / ("run-console.txt" if not a.tag else "run-console-%s.txt" % a.tag)
    write_text_lf(console, redact("COMMAND=%s\nEXIT=%d\n%s%s" % (subprocess.list2cmdline(cmd), r.returncode, r.stdout, r.stderr)))
    for p in out.rglob("*"):
        if p.is_file() and p.suffix.lower() in (".log", ".txt", ".md", ".json"):
            write_text_lf(p, redact(read_text(p)))
    print("RUN EXIT %d (sktr_game.py; 0 = DONE seen, the game quit by itself, restore equal)" % r.returncode)
    return r.returncode


def cmd_status(a) -> int:
    for name in ("build.json", "compile.json", "deploy.json", "collect-pcm.json"):
        p = EVIDENCE / name
        print("%s: %s" % (name, read_text(p).strip() if p.is_file() else "missing"))
    ex = EVIDENCE / "session" / "exit.txt"
    print("session exit.txt: %s" % (read_text(ex).strip() if ex.is_file() else "missing"))
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("build")
    c = sub.add_parser("compile")
    c.add_argument("--config", help="build config (default <dev root>\\build.config.json)")
    sub.add_parser("deploy")
    sub.add_parser("collect-pcm")
    r = sub.add_parser("run")
    r.add_argument("--profile", default="SkTr-dev")
    r.add_argument("--save", required=True, help="library save to load (the player owns a ship, cruise unlocked)")
    r.add_argument("--with-pcm", action="store_true", help="also enable the CK-made PCM test plugin")
    r.add_argument("--tag", default="", help="evidence folder session-<tag> instead of session")
    sub.add_parser("status")
    a = ap.parse_args(argv)
    return {"build": cmd_build, "compile": cmd_compile, "deploy": cmd_deploy, "collect-pcm": cmd_collect_pcm,
            "run": cmd_run, "status": cmd_status}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
