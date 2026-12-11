"""sktr_mo2.py: Mod Organizer 2 by files and command line, with MO2 closed (WP-141 leaf 141.2; WP-205 P10).

Called by tools\\pc\\sktr_mo2.ps1, or directly through the venv path:
    E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe tools\\pc\\sktr_mo2.py <command> [--profile SkTr-dev] ...

Commands (every profile edit refuses while ModOrganizer.exe runs: plan/03 §2 rule 5):
    enable <mod>            "+<mod>" in modlist.txt (added under the header comment = highest priority, or a
                            "-<mod>" line switched on in place)
    disable <mod>           "-<mod>" in place
    enable-plugin <file>    "*<file>" in plugins.txt (appended, or the star added in place)
    disable-plugin <file>   the star removed in place
    install-zip <zip> --name <mod> [--replace] [--plugin <file>]...
                            the packed-clean install of plan/03 §6.6 without the GUI (P10): unzip into
                            MO2\\mods\\<mod>\\ (no path may leave that folder), enable the mod, enable every plugin
                            at the zip's top level (or the --plugin files), print the installed file list with
                            sizes and SHA-256
    order [--plugins-file F]   the load order the engine uses for the active plugins of plugins.txt (or F):
                            core masters first whether listed or not, then the rest in list order, then
                            BlueprintShips-Starfield.esm and the other BlueprintShips-* plugins (P10, bor)
    run (--exe-title T | --exe PATH) [--args A] [--wait]
                            ModOrganizer.exe -p <profile> run -e "<title>"  or  run "<exe>" -a "<args>"
                            (P10, P2; MO2 must be closed so the command does not go to a running instance)
    backup <dir> / restore <dir>
                            copy the profile's lists and INIs (modlist.txt, plugins.txt, loadorder.txt,
                            lockedorder.txt, StarfieldCustom.ini, StarfieldPrefs.ini) to <dir> and back

Text files are written CRLF (plan/03 §2 rule 5). Exit codes: 0 ok, 2 usage, 3 not found, 4 refused (zip path
outside the mod folder, mod folder exists without --replace), 6 MO2 running, 9 safety refusal (modlist tree).
Paths: SKTR_DEV_ROOT (default E:\\SkipTracerDev); MO2 is <dev root>\\MO2. Test hooks: SKTR_FAKE_PROCS (a JSON list
of running processes, see sktr_game.Procs) and an --mo2 path ending in .py (run with this interpreter).
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path, PurePosixPath

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sktr_common import (SafetyError, dev_path, die, guard_exec, guard_write, read_text,  # noqa: E402
                         sha256_file, write_text_crlf)

PROFILE_FILES = ("modlist.txt", "plugins.txt", "loadorder.txt", "lockedorder.txt", "StarfieldCustom.ini", "StarfieldPrefs.ini")
# Loaded first, in this order, whether plugins.txt lists them or not; BlueprintShips-* load last (bor, WP-205 P10).
CORE_MASTERS = ("Starfield.esm", "ShatteredSpace.esm", "SFBGS003.esm", "SFBGS004.esm", "SFBGS006.esm", "SFBGS007.esm",
                "SFBGS008.esm", "SFBGS00D.esm", "SFBGS047.esm", "SFBGS050.esm")
CORE_BLUEPRINT = "BlueprintShips-Starfield.esm"
PLUGIN_EXT = (".esm", ".esp", ".esl")
BUSY = ("ModOrganizer.exe",)


def mo2_dir() -> Path:
    return dev_path("MO2")


def profile_dir(name: str) -> Path:
    if not name or any(c in name for c in "\\/:*?\"<>|") or name in (".", ".."):
        die("bad profile name %r" % name)
    return mo2_dir() / "profiles" / name


def require_closed(procs=None) -> None:
    if procs is None:
        from sktr_game import Procs
        procs = Procs()
    # Only the dev MO2 counts: Stephen's own modlist MO2 is another portable instance with its own profiles.
    running = procs.running(BUSY, {"ModOrganizer.exe": [str(mo2_dir() / "ModOrganizer.exe")]})
    if running:
        print("ERROR: the dev ModOrganizer.exe is running (%s, pid %s); profile files are edited only while it is "
              "closed (plan/03 §2 rule 5)" % (mo2_dir() / "ModOrganizer.exe", ", ".join(str(p) for _, p in running)),
              file=sys.stderr)
        raise SystemExit(6)


def read_list(path: Path) -> list[str]:
    return read_text(path).splitlines() if path.is_file() else []


def write_list(path: Path, lines: list[str]) -> None:
    write_text_crlf(path, "\n".join(lines) + "\n")


def _header_len(lines: list[str]) -> int:
    n = 0
    while n < len(lines) and lines[n].startswith("#"):
        n += 1
    return n


def set_mod(lines: list[str], mod: str, on: bool) -> list[str]:
    """modlist.txt: '+mod' on, '-mod' off; a new mod goes right under the header (MO2's top = highest priority)."""
    out = list(lines)
    for i, line in enumerate(out):
        if line[1:] == mod and line[:1] in "+-*":
            if line[:1] != "*":  # '*' marks MO2's unmanaged entries; never touched
                out[i] = ("+" if on else "-") + mod
            return out
    if on:
        h = _header_len(out)
        out.insert(h, "+" + mod)
    return out


def set_plugin(lines: list[str], plugin: str, on: bool) -> list[str]:
    """plugins.txt: '*Plugin.esm' active, 'Plugin.esm' listed but off; case-insensitive match, case kept."""
    out = list(lines)
    key = plugin.lower()
    for i, line in enumerate(out):
        if line.startswith("#"):
            continue
        if line.lstrip("*").lower() == key:
            out[i] = ("*" if on else "") + line.lstrip("*")
            return out
    if on:
        out.append("*" + plugin)
    return out


def active_plugins(lines: list[str]) -> list[str]:
    return [l[1:].strip() for l in lines if l.startswith("*") and l[1:].strip()]


def effective_order(wanted: list[str], core: tuple = CORE_MASTERS) -> list[str]:
    """The order the engine loads the active plugins in (P10): core masters first in their fixed order, then the
    other plugins in list order, then BlueprintShips-Starfield.esm and the other BlueprintShips-* in list order."""
    core_keys = {c.lower() for c in core}
    bp = lambda p: p.lower().startswith("blueprintships-")  # noqa: E731
    rest = [p for p in wanted if p.lower() not in core_keys and not bp(p)]
    blue = [p for p in wanted if bp(p) and p.lower() != CORE_BLUEPRINT.lower()]
    return list(core) + rest + [CORE_BLUEPRINT] + blue


def safe_members(zf: zipfile.ZipFile) -> list[zipfile.ZipInfo]:
    """Every member must stay inside the target folder (no absolute path, drive or '..')."""
    out = []
    for info in zf.infolist():
        name = info.filename.replace("\\", "/")
        p = PurePosixPath(name)
        if name.startswith("/") or (len(name) > 1 and name[1] == ":") or ".." in p.parts:
            raise ValueError("zip member %r would leave the mod folder" % info.filename)
        out.append(info)
    return out


def install_zip(zip_path: Path, name: str, profile: str, replace: bool = False, plugins=None, procs=None) -> list[str]:
    guard_exec(zip_path)
    require_closed(procs)
    if not zip_path.is_file():
        die("no zip %s" % zip_path, 3)
    if not name or any(c in name for c in "\\/:*?\"<>|"):
        die("bad mod name %r" % name)
    target = guard_write(mo2_dir() / "mods" / name)
    if target.exists():
        if not replace:
            print("ERROR: %s exists; pass --replace to install over it" % target, file=sys.stderr)
            raise SystemExit(4)
        shutil.rmtree(target)
    with zipfile.ZipFile(zip_path) as zf:
        try:
            members = safe_members(zf)
        except ValueError as exc:
            print("ERROR: %s" % exc, file=sys.stderr)
            raise SystemExit(4)
        target.mkdir(parents=True)
        for info in members:
            zf.extract(info, target)
    top = sorted(p.name for p in target.iterdir() if p.is_file() and p.suffix.lower() in PLUGIN_EXT)
    use = list(plugins) if plugins else top
    pdir = profile_dir(profile)
    write_list(pdir / "modlist.txt", set_mod(read_list(pdir / "modlist.txt"), name, True))
    pl = read_list(pdir / "plugins.txt")
    for p in use:
        pl = set_plugin(pl, p, True)
    write_list(pdir / "plugins.txt", pl)
    rows = []
    for f in sorted(target.rglob("*")):
        if f.is_file():
            rows.append("%s  %d  %s" % (f.relative_to(target).as_posix(), f.stat().st_size, sha256_file(f)))
    return rows + ["PLUGINS_ENABLED=%s" % ",".join(use)]


def run_command(mo2: Path, profile: str, exe_title=None, exe=None, args=None) -> list[str]:
    if bool(exe_title) == bool(exe):
        die("give exactly one of --exe-title or --exe")
    cmd = ([sys.executable, str(mo2)] if str(mo2).lower().endswith(".py") else [str(mo2)]) + ["-p", profile, "run"]
    if exe_title:
        cmd += ["-e", exe_title]
    else:
        cmd += [str(exe)]
        if args:
            cmd += ["-a", args]
    return cmd


def copy_profile(src: Path, dst: Path) -> list[str]:
    guard_write(dst)
    dst.mkdir(parents=True, exist_ok=True)
    done = []
    for n in PROFILE_FILES:
        if (src / n).is_file():
            shutil.copy2(src / n, dst / n)
            done.append(n)
    return done


def main(argv=None, procs=None) -> int:
    ap = argparse.ArgumentParser(prog="sktr_mo2.py")
    ap.add_argument("command", choices=["enable", "disable", "enable-plugin", "disable-plugin", "install-zip", "order",
                                        "run", "backup", "restore"])
    ap.add_argument("target", nargs="?", help="mod, plugin, zip or folder")
    ap.add_argument("--profile", default="SkTr-dev")
    ap.add_argument("--name", help="install-zip: the mod folder name")
    ap.add_argument("--replace", action="store_true")
    ap.add_argument("--plugin", action="append", default=[])
    ap.add_argument("--plugins-file")
    ap.add_argument("--exe-title")
    ap.add_argument("--exe")
    ap.add_argument("--args")
    ap.add_argument("--wait", action="store_true")
    ap.add_argument("--mo2", help="ModOrganizer.exe (default <dev root>\\MO2\\ModOrganizer.exe)")
    a = ap.parse_args(argv)
    pdir = profile_dir(a.profile)
    if a.command == "order":
        src = Path(a.plugins_file) if a.plugins_file else pdir / "plugins.txt"
        lines = read_list(src)
        wanted = active_plugins(lines) if any(l.startswith("*") for l in lines) else [l.strip() for l in lines if l.strip() and not l.startswith("#")]
        for p in effective_order(wanted):
            print(p)
        return 0
    if a.command == "run":
        mo2 = guard_exec(Path(a.mo2) if a.mo2 else mo2_dir() / "ModOrganizer.exe")
        require_closed(procs)
        cmd = run_command(mo2, a.profile, a.exe_title, a.exe, a.args)
        print("RUN " + subprocess.list2cmdline(cmd))
        p = subprocess.Popen(cmd)
        return p.wait() if a.wait else 0
    if not a.target:
        die("%s needs a target" % a.command)
    if a.command in ("backup", "restore"):
        require_closed(procs)
        d = Path(a.target)
        done = copy_profile(pdir, d) if a.command == "backup" else copy_profile(d, pdir)
        print("%s %s: %s" % (a.command.upper(), a.profile, ", ".join(done) or "nothing"))
        return 0
    if a.command == "install-zip":
        if not a.name:
            die("install-zip needs --name")
        for row in install_zip(Path(a.target), a.name, a.profile, a.replace, a.plugin, procs):
            print(row)
        return 0
    require_closed(procs)
    if a.command in ("enable", "disable"):
        f = pdir / "modlist.txt"
        write_list(f, set_mod(read_list(f), a.target, a.command == "enable"))
    else:
        f = pdir / "plugins.txt"
        write_list(f, set_plugin(read_list(f), a.target, a.command == "enable-plugin"))
    print("%s %s in %s" % (a.command.upper(), a.target, f))
    return 0


def entry(argv=None) -> int:
    try:
        return main(argv)
    except SafetyError as exc:
        print(str(exc), file=sys.stderr)
        return 9


if __name__ == "__main__":
    sys.exit(entry())
