"""sktr_owned.py: which paid Trackers Creations (sfta01-06) and Shattered Space the profile has (plan/03 §4.1; WP-037).

Run through the venv path (never bare python3):
    ...\\.venv\\Scripts\\python.exe tools\\pc\\sktr_owned.py [--profile SkTr-dev] [--compare-dump --from ID]

Read-only. For each of sfta01.esm .. sfta06.esm and ShatteredSpace.esm it reports whether the plugin file is
present (in Stock Game\\Data, in an enabled MO2 mod, or in Documents\\My Games\\Starfield\\Data where bought
Creations live) and whether the profile's plugins.txt enables it (a leading *). Output keys match the
`dbg dump` compat flags (plan/02 E2-F23): compat_sfta01 .. compat_sfta06, compat_ss = 1 when present and
enabled, else 0. With --compare-dump the last complete `dbg dump` after the mark is read and every flag
must equal the file check (exit 1 on any difference).
"""

from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sktr_common import dev_path, read_lines  # noqa: E402
import sktr_log  # noqa: E402

CONTENT = [("compat_sfta%02d" % i, "sfta%02d.esm" % i) for i in range(1, 7)] + [("compat_ss", "ShatteredSpace.esm")]


def enabled_plugins(plugins_txt: Path) -> dict:
    """{lower name: enabled} from plugins.txt (CRLF or LF; '*' = enabled; '#' comments)."""
    out = {}
    if plugins_txt.is_file():
        for line in read_lines(plugins_txt):
            s = line.strip()
            if not s or s.startswith("#"):
                continue
            out[s.lstrip("*").lower()] = s.startswith("*")
    return out


def enabled_mods(modlist: Path) -> list[str]:
    """Enabled mod folder names from MO2's modlist.txt ('+name')."""
    if not modlist.is_file():
        return []
    return [l.strip()[1:] for l in read_lines(modlist) if l.strip().startswith("+")]


def search_dirs(args) -> list[Path]:
    dirs = [Path(args.data)]
    mods = Path(args.mods)
    dirs += [mods / m for m in enabled_mods(Path(args.profile_dir) / "modlist.txt")]
    docs = Path(args.creations) if args.creations else Path(os.environ.get("USERPROFILE") or Path.home()) / "Documents" / "My Games" / "Starfield" / "Data"
    dirs.append(docs)
    return dirs


def find_file(dirs: list[Path], name: str) -> Path | None:
    for d in dirs:
        if d.is_dir():
            for p in d.iterdir():
                if p.name.lower() == name.lower() and p.is_file():
                    return p
    return None


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="sktr_owned.py")
    ap.add_argument("--profile", default="SkTr-dev")
    ap.add_argument("--profile-dir"); ap.add_argument("--data"); ap.add_argument("--mods"); ap.add_argument("--creations")
    ap.add_argument("--compare-dump", action="store_true")
    ap.add_argument("--from", dest="from_id"); ap.add_argument("--log-dir"); ap.add_argument("--state-dir"); ap.add_argument("--log", action="append")
    args = ap.parse_args(argv)
    args.profile_dir = args.profile_dir or str(dev_path("MO2", "profiles", args.profile))
    args.data = args.data or str(dev_path("Stock Game", "Data"))
    args.mods = args.mods or str(dev_path("MO2", "mods"))
    plugins = enabled_plugins(Path(args.profile_dir) / "plugins.txt")
    dirs = search_dirs(args)
    flags = {}
    for key, name in CONTENT:
        f = find_file(dirs, name)
        on = plugins.get(name.lower(), False)
        flags[key] = "1" if (f and on) else "0"
        print("%-14s %-20s present=%s enabled=%s %s" % (key, name, "yes" if f else "no", "yes" if on else "no", f or ""))
    print("OWNED " + " ".join("%s=%s" % kv for kv in flags.items()))
    if not args.compare_dump:
        return 0
    dumps = [d for d in sktr_log.extract_dumps(sktr_log.load_from(args)) if d.complete]
    if not dumps:
        print("COMPARE no complete dump after the mark")
        return 1
    state = dumps[-1].as_dict()
    diff = [k for k in flags if state.get(k) != flags[k]]
    for k in diff:
        print("DIFF %s file=%s dump=%s" % (k, flags[k], state.get(k)))
    print("COMPARE %s" % ("MATCH" if not diff else "MISMATCH %d" % len(diff)))
    return 1 if diff else 0


if __name__ == "__main__":
    sys.exit(main())
