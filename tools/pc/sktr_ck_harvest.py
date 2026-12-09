"""sktr_ck_harvest.py: after every Creation Kit session, empty MO2 overwrite into the work mod and the repo
(plan/03 §6.5; MASTER-PLAN §2.2; audit P-02, P-03, P-04, P-06; WP-037).

Called by tools\\pc\\sktr_ck_harvest.ps1, or directly through the venv path, with MO2 and the CK closed:
    E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe tools\\pc\\sktr_ck_harvest.py [--commit]

Steps
 1. Lists MO2 overwrite, and the files in SkipTracer-work whose hash changed since the last harvest
    (MO2 writes an edited file back into the mod that holds it and sends only new files to overwrite).
 2. Classifies every overwrite path. Known paths (case-insensitive, relative to overwrite):
      SkipTracer.esm                                   -> SkipTracer-work\\
      SkTr_Proto_WPNNN.esm                             -> mods\\SkTr-Proto-WPNNN\\ (throwaway gate plugins)
      Scripts\\**\\*.pex under SkTr\\ or Fragments\\ with SkTr_ in the name -> SkipTracer-work\\ (same path)
      Scripts\\Source\\[User\\]SkTr\\**\\*.psc          -> SkipTracer-work\\ and repo scripts/Source/SkTr/
      Scripts\\Source\\[User\\]Fragments\\**\\*SkTr_*.psc -> SkipTracer-work\\ and repo scripts/Source/Fragments/
      Meshes\\** or Textures\\** inside a SkipTracer.esm folder (FaceGen) -> SkipTracer-work\\
      Sound\\Voice\\SkipTracer.esm\\**                   -> SkipTracer-work\\
 3. Any other path stops the harvest before anything is moved: it is listed, nothing is deleted (exit 5).
 4. Header gate on the saved plugin (sktr_xedit.py run SkTr_Report.pas on SkTr-ck, or --header-report):
    masters exactly Starfield.esm and SFBGS003.esm, medium flag, LOCALIZED=0, own IDs in the medium range,
    record count per signature against the last harvest (a drop needs --allow-decrease) (exit 8).
 5. Exports text: the SF1Edit dump (tools/pc/xedit/SkTr_DumpPlugin.pas, written by WP-004) into
    plugin/dump/, and Spriggit one-way into plugin/SkipTracer/ when --spriggit is given (exit 7 on failure;
    --skip-dump only while WP-004 has not written the dump script, and it is printed).
 6. Records the SHA-256 of every harvested file in the manifest, commits the repo text files with
    --commit (binaries stay on bor), and checks that overwrite is empty (exit 3 if not).
Exit codes: 0 ok, 2 usage, 3 overwrite not empty at the end, 5 unknown path (nothing moved), 6 MO2 or the
CK still running, 7 text export missing or failed, 8 header gate failed, 9 safety refusal.
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path, PurePath

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sktr_common import (REPO_ROOT, SafetyError, dev_path, guard_exec, guard_write, is_windows,  # noqa: E402
                         read_text, sha256_file, timestamp, write_text_lf)
import sktr_xedit  # noqa: E402

HERE = Path(__file__).resolve().parent
PLUGIN = "SkipTracer.esm"


def norm(rel: str) -> str:
    return rel.replace("/", "\\").lower()


def classify(rel: str):
    """(kind, destination relative to the mods folder, repo path or None) for a known path, else None."""
    r = norm(rel)
    parts = r.split("\\")
    name = parts[-1]
    m = re.match(r"^sktr_proto_wp(\d{3}[a-z]?)\.esm$", r)
    if m:
        return "proto-plugin", "SkTr-Proto-WP%s\\%s" % (m.group(1).upper(), PurePath(rel.replace("\\", "/")).name), None
    if r == PLUGIN.lower():
        return "plugin", "SkipTracer-work\\" + PLUGIN, None
    if parts[0] == "scripts" and name.endswith(".pex"):
        if "sktr" in parts[1:-1] or name.startswith("sktr") or ("fragments" in parts and "sktr_" in name):
            return "pex", "SkipTracer-work\\" + rel.replace("/", "\\"), None
        return None
    if parts[:2] == ["scripts", "source"] and name.endswith(".psc"):
        rest = parts[2:]
        orig = rel.replace("/", "\\").split("\\")[2:]
        if rest and rest[0] == "user":
            rest, orig = rest[1:], orig[1:]
        if len(rest) >= 2 and rest[0] == "sktr":
            return "source", "SkipTracer-work\\" + rel.replace("/", "\\"), "scripts/Source/SkTr/" + "/".join(orig[1:])
        if len(rest) >= 2 and rest[0] == "fragments" and "sktr_" in name:
            return "fragment", "SkipTracer-work\\" + rel.replace("/", "\\"), "scripts/Source/Fragments/" + "/".join(orig[1:])
        return None
    if parts[0] in ("meshes", "textures") and PLUGIN.lower() in parts[:-1]:
        return "facegen", "SkipTracer-work\\" + rel.replace("/", "\\"), None
    if parts[:3] == ["sound", "voice", PLUGIN.lower()] and len(parts) > 3:
        return "voice", "SkipTracer-work\\" + rel.replace("/", "\\"), None
    return None


def list_tree(root: Path) -> list[str]:
    if not root.is_dir():
        return []
    return sorted(str(p.relative_to(root)) for p in root.rglob("*") if p.is_file())


def running(image: str) -> bool:
    if not is_windows():
        return False
    res = subprocess.run(["tasklist", "/FI", "IMAGENAME eq %s" % image, "/NH"], capture_output=True, text=True, encoding="utf-8", errors="replace")
    return image.lower() in res.stdout.lower()


def to_os(base: Path, rel_backslash: str) -> Path:
    return base.joinpath(*rel_backslash.split("\\"))


def load_manifest(path: Path) -> dict:
    if path.is_file():
        return json.loads(read_text(path))
    return {"files": {}, "sigcounts": {}}


def run_xedit(args, script: str, out: Path, gate: bool) -> int:
    cmd = [sys.executable, str(HERE / "sktr_xedit.py"), "run", script, "--profile", args.ck_profile, "--short",
           "--out", str(out)]
    if gate:
        cmd.append("--gate")
    if args.sf1edit:
        cmd += ["--sf1edit", args.sf1edit]
    return subprocess.run(cmd).returncode


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="sktr_ck_harvest.py")
    ap.add_argument("--overwrite", default=str(dev_path("MO2", "overwrite")))
    ap.add_argument("--mods", default=str(dev_path("MO2", "mods")))
    ap.add_argument("--repo", default=str(REPO_ROOT))
    ap.add_argument("--manifest", help="default <repo>/plugin/harvest-manifest.json")
    ap.add_argument("--ck-profile", default="SkTr-ck")
    ap.add_argument("--sf1edit")
    ap.add_argument("--header-report", help="use this SkTr_Report output instead of running SF1Edit")
    ap.add_argument("--allow-decrease", action="store_true")
    ap.add_argument("--skip-dump", action="store_true", help="no SF1Edit text dump (only until WP-004 writes SkTr_DumpPlugin.pas)")
    ap.add_argument("--spriggit", help="Spriggit CLI exe: also export plugin/SkipTracer/ one way")
    ap.add_argument("--xedit-dir", default=str(HERE / "xedit"), help="where SkTr_DumpPlugin.pas is looked for")
    ap.add_argument("--commit", action="store_true")
    ap.add_argument("--dry-run", action="store_true", help="classify only")
    args = ap.parse_args(argv)
    try:
        return harvest(args)
    except SafetyError as exc:
        print(str(exc), file=sys.stderr)
        return 9


def harvest(args) -> int:
    overwrite, mods, repo = Path(args.overwrite), Path(args.mods), Path(args.repo)
    manifest_path = Path(args.manifest) if args.manifest else repo / "plugin" / "harvest-manifest.json"
    for p in (overwrite, mods, repo, manifest_path):
        guard_write(p)
    for image in ("ModOrganizer.exe", "CreationKit.exe"):
        if running(image):
            print("STOP: %s is running; harvest only with MO2 and the CK closed (plan/03 §2 rule 5)" % image, file=sys.stderr)
            return 6

    manifest = load_manifest(manifest_path)
    work = mods / "SkipTracer-work"
    changed_in_place = [rel for rel in list_tree(work)
                        if manifest["files"].get(rel.replace("/", "\\")) not in (None, sha256_file(work / rel))]
    files = list_tree(overwrite)
    plan, unknown = [], []
    for rel in files:
        c = classify(rel)
        (plan.append((rel, c)) if c else unknown.append(rel))
    print("HARVEST overwrite=%d known=%d unknown=%d changed_in_work=%d" % (len(files), len(plan), len(unknown), len(changed_in_place)))
    for rel, c in plan:
        print("  %-11s %s -> %s%s" % (c[0], rel, c[1], " + repo " + c[2] if c[2] else ""))
    for rel in changed_in_place:
        print("  changed     SkipTracer-work\\%s" % rel)
    if unknown:
        for rel in unknown:
            print("UNKNOWN %s" % rel, file=sys.stderr)
        print("STOP: %d unknown path(s) in overwrite; nothing was moved or deleted (plan/03 §6.5 step 3)" % len(unknown), file=sys.stderr)
        return 5
    if args.dry_run:
        return 0

    harvested, repo_written = [], []
    for rel, (kind, dest_rel, repo_rel) in plan:
        src = overwrite / rel
        dest = to_os(mods, dest_rel)
        guard_write(dest)
        if repo_rel:
            target = repo.joinpath(*repo_rel.split("/"))
            guard_write(target)
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, target)
            repo_written.append(repo_rel)
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(src), str(dest))
        harvested.append(dest_rel)
    for rel in changed_in_place:  # an edited source written back into the work mod also reaches the repo
        c = classify(rel)
        if c and c[2]:
            target = repo.joinpath(*c[2].split("/"))
            guard_write(target)
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(work / rel, target)
            repo_written.append(c[2])
        harvested.append("SkipTracer-work\\" + rel.replace("/", "\\"))
    # remove the empty folders the moves left behind (folders only; files were all moved above)
    for d in sorted((p for p in overwrite.rglob("*") if p.is_dir()), key=lambda p: -len(p.parts)):
        if not any(d.iterdir()):
            d.rmdir()

    plugin_touched = any(h.lower() == ("SkipTracer-work\\" + PLUGIN).lower() for h in harvested)
    sigcounts = manifest.get("sigcounts", {})
    if plugin_touched:
        if args.header_report:
            text = read_text(args.header_report)
        else:
            out = dev_path("evidence", "harvest", "SkTr_Report-%s.txt" % timestamp())
            if run_xedit(args, "SkTr_Report.pas", out, gate=False) != 0:
                print("STOP: SF1Edit report run failed; CK work on the plugin stops (S1)", file=sys.stderr)
                return 8
            text = read_text(out)
        problems = sktr_xedit.header_gate(text)
        new_counts = sktr_xedit.sig_counts(text)
        drops = {s: (n, new_counts.get(s, 0)) for s, n in sigcounts.items() if new_counts.get(s, 0) < n}
        for s, (a, b) in sorted(drops.items()):
            msg = "record count %s fell %d -> %d since the last harvest" % (s, a, b)
            (print("NOTE: " + msg) if args.allow_decrease else problems.append(msg))
        for p in problems:
            print("HEADER GATE: " + p, file=sys.stderr)
        if problems:
            print("STOP: header gate failed; files were moved out of overwrite but nothing is committed (file S1)", file=sys.stderr)
            return 8
        print("HEADER GATE OK slot=%s" % next((r.get("SLOT") for r in sktr_xedit.parse_report(text)
                                               if r.get("FILE", "").lower() == PLUGIN.lower()), "?"))
        sigcounts = new_counts

        dump_script = Path(args.xedit_dir) / "SkTr_DumpPlugin.pas"
        if args.skip_dump:
            print("NOTE: text dump skipped (--skip-dump)")
        elif not dump_script.is_file():
            print("STOP: no %s yet (WP-004); rerun with --skip-dump to harvest without the text export" % dump_script.name, file=sys.stderr)
            return 7
        else:
            out = repo / "plugin" / "dump" / "SkipTracer.dump.txt"
            guard_write(out)
            if run_xedit(args, str(dump_script), out, gate=False) != 0:
                return 7
            repo_written.append("plugin/dump/SkipTracer.dump.txt")
        if args.spriggit:
            exe = guard_exec(args.spriggit)
            target = repo / "plugin" / "SkipTracer"
            guard_write(target)
            res = subprocess.run([str(exe), "serialize", "--InputPath", str(work / PLUGIN), "--OutputPath", str(target),
                                  "--GameRelease", "Starfield", "--PackageName", "Spriggit.Yaml"])
            if res.returncode != 0:
                return 7
            repo_written.append("plugin/SkipTracer")

    files_hash = dict(manifest["files"])
    for h in harvested:
        if h.lower().startswith("skiptracer-work\\"):
            files_hash[h[len("SkipTracer-work\\"):]] = sha256_file(to_os(mods, h))
    record = {"time": timestamp(), "files": dict(sorted(files_hash.items())), "sigcounts": sigcounts,
              "last": sorted(harvested)}
    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    write_text_lf(manifest_path, json.dumps(record, indent=2) + "\n")

    left = list_tree(overwrite)
    if left:
        print("OVERWRITE NOT EMPTY after harvest: %s" % ", ".join(left), file=sys.stderr)
        return 3
    if args.commit and (repo_written or harvested):
        rel_manifest = str(manifest_path.relative_to(repo)).replace("\\", "/") if str(manifest_path).startswith(str(repo)) else None
        paths = sorted(set(repo_written + ([rel_manifest] if rel_manifest else [])))
        subprocess.run(["git", "-C", str(repo), "add", "--"] + paths, check=True)
        subprocess.run(["git", "-C", str(repo), "commit", "-m", "CK harvest %s: %d file(s)" % (record["time"], len(harvested))], check=True)
    print("HARVEST OK moved=%d repo_files=%d overwrite=empty manifest=%s" % (len(harvested), len(repo_written), manifest_path))
    return 0


if __name__ == "__main__":
    sys.exit(main())
