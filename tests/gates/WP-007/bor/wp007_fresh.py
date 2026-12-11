"""wp007_fresh.py: the packed-clean install of the tagged zip on bor (leaf-wp-007.2; plan/03 section 6.6;
docs/parts/WP-007/bor-run.md).

Run through the venv (never a bare python3):
    E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe tests\\gates\\WP-007\\bor\\wp007_fresh.py <command> ...

Commands:
  profile --zip <zip>   (windowless; MO2 closed) recreate the profile SkTr-fresh from its template profile
                        (default SkTr-vanilla): the profile folder is emptied and gets the template's lists and
                        settings.ini, a StarfieldCustom.ini holding only the three [Papyrus] lines (plan/03 section 3.3);
                        refuses (exit 4) when the template enables a dev mod (SkipTracer-work, SkTr-*) or a SkipTracer
                        plugin, and (exit 3) when MO2\\overwrite is not empty; then installs the zip with
                        tools\\pc\\sktr_mo2.py install_zip into the mod SkipTracer (replaced), which enables the mod and
                        the zip's top-level plugins. Writes <evidence>\\profile.json (with the zip's entry list) and
                        copies build-summary.json from beside the zip (the build's stored zip name and SHA-256).
  run                   ("PC free": the game window opens) one session in SkTr-fresh through tools\\pc\\sktr_game.py:
                        coc start, the WP-005 harness (mod SkTr-Harness005, its "scratch" variant: FIRST mode, gives
                        the home ship, waits for core-ready, logs DONE, quits the game). The harness mod and plugin are
                        on for the run only (sktr_game restores the lists). The packed scripts come from the BA2 only:
                        the run refuses when the installed mod holds a loose Scripts folder. Writes
                        <evidence>\\session\\ (sktr_game evidence, papyrus.log) and <evidence>\\run.json.
Evidence default: tests\\gates\\WP-007\\evidence\\fresh (--evidence). The checks: tools\\gates\\wp-007\\check-fresh.mjs.
The WP-005 harness must be deployed first (wp005_runs.py variants, compile, deploy: the variant plugin and the harness
pex); this tool copies the scratch variant plugin into SkTr-Harness005 as wp005_runs.py run does.
Exit codes: 0 ok, 2 usage, 3 overwrite not empty, 4 refused (template or profile name), 5 harness missing,
6 MO2 or the game running, other: sktr_game.py's exit code.
"""

from __future__ import annotations

import argparse
import datetime as _dt
import json
import re
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[3]
sys.path.insert(0, str(REPO / "tools" / "pc"))
sys.path.insert(0, str(REPO / "tests" / "gates" / "WP-005" / "bor"))
from sktr_common import dev_path, guard_write, read_text, sha256_file, write_text_crlf, write_text_lf  # noqa: E402
import sktr_mo2  # noqa: E402
import wp005_runs as wp5  # noqa: E402

EVIDENCE = REPO / "tests" / "gates" / "WP-007" / "evidence" / "fresh"
PROFILE = "SkTr-fresh"
TEMPLATE = "SkTr-vanilla"
MOD = "SkipTracer"
CORE_PLUGIN = "SkipTracer.esm"
PAPYRUS_LINES = ("bEnableLogging=1", "bEnableTrace=1", "bLoadDebugInformation=1")
EXTRA_PROFILE_FILES = ("settings.ini",)
DEV_MOD_RE = re.compile(r"^(SkipTracer-work|SkTr-.*)$", re.I)
DEV_PLUGIN_RE = re.compile(r"^(SkipTracer\.esm|SkTr_.*\.esm)$", re.I)
SESSION_ID = "wp007-fresh"


def utc() -> str:
    return _dt.datetime.now(_dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def custom_ini() -> str:
    return "[Papyrus]\n" + "\n".join(PAPYRUS_LINES) + "\n"


def enabled_mods(lines: list) -> list:
    return [l[1:].strip() for l in lines if l.startswith("+")]


def template_problems(modlist: list, plugins: list) -> list:
    """Dev mods or SkipTracer plugins switched on in the template: the fresh profile must start without them."""
    bad = ["mod " + m for m in enabled_mods(modlist) if DEV_MOD_RE.match(m)]
    bad += ["plugin " + p for p in sktr_mo2.active_plugins(plugins) if DEV_PLUGIN_RE.match(p)]
    return bad


def overwrite_files() -> list:
    ow = dev_path("MO2", "overwrite")
    return sorted(p.relative_to(ow).as_posix() for p in ow.rglob("*") if p.is_file()) if ow.is_dir() else []


def recreate_profile(template: str, profile: str) -> list:
    if not profile.startswith(PROFILE):
        raise SystemExit(4)
    src, dst = sktr_mo2.profile_dir(template), guard_write(sktr_mo2.profile_dir(profile))
    if not src.is_dir():
        print("ERROR: no template profile %s" % src, file=sys.stderr)
        raise SystemExit(4)
    if dst.exists():
        shutil.rmtree(dst)
    copied = sktr_mo2.copy_profile(src, dst)
    for n in EXTRA_PROFILE_FILES:
        if (src / n).is_file():
            shutil.copy2(src / n, dst / n)
            copied.append(n)
    write_text_crlf(dst / "StarfieldCustom.ini", custom_ini())
    return copied


def cmd_profile(a, procs=None) -> int:
    sktr_mo2.require_closed(procs)
    zip_path = Path(a.zip)
    if not zip_path.is_file():
        print("ERROR: no zip %s" % zip_path, file=sys.stderr)
        return 2
    tdir = sktr_mo2.profile_dir(a.template)
    bad = template_problems(sktr_mo2.read_list(tdir / "modlist.txt"), sktr_mo2.read_list(tdir / "plugins.txt"))
    if bad:
        print("ERROR: template %s enables %s; fix the template, the fresh profile starts clean" % (a.template, ", ".join(bad)), file=sys.stderr)
        return 4
    ow = overwrite_files()
    if ow:
        print("ERROR: MO2 overwrite holds %d file(s), first %s; empty it first (plan/03 section 6.6)" % (len(ow), ow[0]), file=sys.stderr)
        return 3
    if a.profile == a.template:
        return 4
    summary = zip_path.parent / "build-summary.json"
    if not summary.is_file():
        print("ERROR: no build-summary.json beside %s (install the stored tagged zip from its dist folder)" % zip_path, file=sys.stderr)
        return 2
    with zipfile.ZipFile(zip_path) as zf:
        entries = sorted(i.filename for i in zf.infolist() if not i.is_dir())
    copied = recreate_profile(a.template, a.profile)
    rows = sktr_mo2.install_zip(zip_path, MOD, a.profile, replace=True, procs=procs)
    pdir = sktr_mo2.profile_dir(a.profile)
    modlist, plugins = sktr_mo2.read_list(pdir / "modlist.txt"), sktr_mo2.read_list(pdir / "plugins.txt")
    active = sktr_mo2.active_plugins(plugins)
    installed = [r for r in rows if not r.startswith("PLUGINS_ENABLED=")]
    rec = {
        "format": "sktr-wp007-fresh-profile/1", "recorded_utc": utc(), "profile": a.profile, "template": a.template,
        "template_files": copied, "zip": zip_path.name, "zip_sha256": sha256_file(zip_path), "zip_entries": entries, "mod": MOD,
        "custom_ini": read_text(pdir / "StarfieldCustom.ini").replace("\r\n", "\n"),
        "mods_enabled": enabled_mods(modlist), "plugins_active": active,
        "load_order": sktr_mo2.effective_order(active), "installed": installed,
        "overwrite_files": len(overwrite_files()),
    }
    EVIDENCE_DIR(a).mkdir(parents=True, exist_ok=True)
    write_text_lf(EVIDENCE_DIR(a) / "profile.json", json.dumps(rec, indent=1) + "\n")
    shutil.copy2(summary, EVIDENCE_DIR(a) / "build-summary.json")
    print("profile %s from %s; installed %s (%d files); plugins active %d" % (a.profile, a.template, zip_path.name, len(installed), len(active)))
    print("FRESH PROFILE OK")
    return 0


def EVIDENCE_DIR(a) -> Path:  # noqa: N802
    return Path(a.evidence) if getattr(a, "evidence", None) else EVIDENCE


def game_args(profile: str, out: Path, timeout: int) -> list:
    return ["run", "--id", SESSION_ID, "--profile", profile, "--user-log", wp5.USER_LOG, "--timeout", str(timeout),
            "--out", str(out), "--bat-line", "coc " + wp5.COC_CELL,
            "--mod", wp5.HARNESS_MOD, "--plugin", wp5.HARNESS_PLUGIN]


HARNESS_BA2 = "SkTr_Harness005 - Main.ba2"


def archive2_exe() -> Path:
    cfg = json.loads(read_text(dev_path("build.config.json")))
    return Path(cfg["archive2"])


def pack_harness_ba2(hmod: Path, hpex: Path) -> Path:
    """SkTr-fresh has only the three [Papyrus] INI lines (no [Archive] bInvalidateOlderFiles/sResourceDataDirsFinal),
    so the game ignores loose .pex there: the harness script must come from a BA2 named after its plugin
    (bor 2026-12-11: the first fresh run logged 'Cannot open store for class "SkTr_Harness005"' and timed out).
    Packs <hmod>\\Scripts\\SkTr_Harness005.pex into <hmod>\\SkTr_Harness005 - Main.ba2 with Archive2 (PC only, D205);
    in SkTr-dev the loose copy still wins (bInvalidateOlderFiles=1)."""
    stage = dev_path("scratch", "WP007", "harness-ba2")
    if stage.exists():
        shutil.rmtree(stage)
    (stage / "Scripts").mkdir(parents=True)
    shutil.copy2(hpex, stage / "Scripts" / hpex.name)
    ba2 = guard_write(hmod / HARNESS_BA2)
    cmd = [str(archive2_exe()), str(stage), "-create=" + str(ba2), "-root=" + str(stage), "-format=General",
           "-compression=Default"]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0 or not ba2.is_file():
        raise SystemExit("ERROR: Archive2 failed (%d): %s" % (r.returncode, (r.stdout + r.stderr).strip()[-400:]))
    return ba2


def cmd_run(a, runner=None, procs=None) -> int:
    if not runner:
        sktr_mo2.require_closed(procs)
    mod = dev_path("MO2", "mods", MOD)
    if (mod / "Scripts").exists():
        print("ERROR: %s holds a loose Scripts folder; the packed run reads scripts from the BA2 only" % mod, file=sys.stderr)
        return 4
    variant = wp5.scratch() / "variants" / "scratch" / "out" / wp5.HARNESS_PLUGIN
    hmod = dev_path("MO2", "mods", wp5.HARNESS_MOD)
    hpex = hmod / "Scripts" / "SkTr_Harness005.pex"
    if not variant.is_file() or not hpex.is_file():
        print("ERROR: WP-005 harness missing (%s, %s): run wp005_runs.py variants, compile, deploy" % (variant, hpex), file=sys.stderr)
        return 5
    shutil.copy2(variant, guard_write(hmod / wp5.HARNESS_PLUGIN))
    ba2 = None if runner else pack_harness_ba2(hmod, hpex)  # tests pass a runner and have no Archive2
    ev = EVIDENCE_DIR(a)
    out = ev / "session"
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    pdir = sktr_mo2.profile_dir(a.profile)
    before = {n: sktr_mo2.read_list(pdir / n) for n in ("modlist.txt", "plugins.txt")}
    cmd = [sys.executable, str(REPO / "tools" / "pc" / "sktr_game.py")] + game_args(a.profile, out, a.timeout)
    rec = {"format": "sktr-wp007-fresh-run/1", "started_utc": utc(), "profile": a.profile,
           "variant_sha256": sha256_file(variant), "harness_pex_sha256": sha256_file(hpex),
           "harness_ba2_sha256": sha256_file(ba2) if ba2 else None, "cmd": cmd[1:]}
    code = runner(cmd, out) if runner else subprocess.run(cmd, cwd=str(REPO)).returncode
    rec["exit"] = code
    after = {n: sktr_mo2.read_list(pdir / n) for n in ("modlist.txt", "plugins.txt")}
    rec["lists_restored"] = after == before
    pap = wp5.papyrus_log_path()
    if pap.is_file():
        write_text_lf(out / "papyrus.log", wp5.redact(read_text(pap)))
    rec["papyrus_copied"] = pap.is_file()
    rec["finished_utc"] = utc()
    write_text_lf(ev / "run.json", json.dumps(rec, indent=1) + "\n")
    print("session %s exit=%d lists_restored=%s papyrus=%s" % (SESSION_ID, code, rec["lists_restored"], rec["papyrus_copied"]))
    print("FRESH RUN DONE" if code == 0 else "FRESH RUN FAILED")
    return code


def main(argv=None, runner=None, procs=None) -> int:
    ap = argparse.ArgumentParser(prog="wp007_fresh.py", description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("profile")
    p.add_argument("--zip", required=True)
    p.add_argument("--template", default=TEMPLATE)
    p.add_argument("--profile", default=PROFILE)
    p.add_argument("--evidence")
    r = sub.add_parser("run")
    r.add_argument("--profile", default=PROFILE)
    r.add_argument("--timeout", type=int, default=900)
    r.add_argument("--evidence")
    a = ap.parse_args(argv)
    if a.cmd == "profile":
        return cmd_profile(a, procs)
    return cmd_run(a, runner, procs)


if __name__ == "__main__":
    raise SystemExit(main())
