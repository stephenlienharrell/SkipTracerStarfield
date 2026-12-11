#!/usr/bin/env python3
"""Skip Tracer records as code (WP-141 leaf 141.3). Usage: python tools/records/sktr_records.py <command> ...

Commands (paths default to tools/records/records.config.json, relative to the repo root):
  plan       specs -> plan.json (+ lock file update; --frozen fails if the lock would change)
  fragments  plan.json -> Papyrus stage-fragment sources (.psc, CRLF)
  write      plan.json -> SkipTracer.esp work file (C# Mutagen writer; needs the .NET 10 SDK)
  dump       plugin -> dump.json in the plan's shape (C# Mutagen reader)
  verify     plan.json vs dump.json (the diff check)
  convert    record-less SkipTracer.esp -> SkipTracer.esm (Master + Medium flags only; refuses a file with records)
  esm        SkipTracer.esp -> SkipTracer.esm (mode B: C# Mutagen re-encodes every FormID in the medium style, own
             records FD01xxxx, then the byte-level re-encode check; docs/parts/FID)
  header     print and check a plugin header (masters only Starfield.esm / SFBGS003.esm)
  spriggit   Spriggit serialize/deserialize/serialize round trip and diff against a committed tree
  build      plan -> write -> dump -> verify -> esm -> dump -> verify -> header [-> fragments] [-> spriggit]
             --navmesh-from <CK-saved copy of the work .esp> --navmesh-block WP-NNN: carry the planned cells' navmeshes
             (WP-006) and reserve their FormIDs in the lock ("reserved"; --frozen then needs them already reserved)
  next-free  --block WP-NNN: the next FormID of a block that the lock does not hold (for write --next-formid before a
             CK session, so the records the CK adds start inside the block)
Exit 0 on success; errors print one line per finding as CODE: where: message and exit 1.
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
sys.path.insert(0, str(HERE))

from recordslib import esp, fragments, planner, spriggit, verify  # noqa: E402


def repo_path(p):
    p = Path(p)
    return p if p.is_absolute() else REPO / p


def fail(lines, code=1):
    for line in lines:
        print(line)
    sys.exit(code)


def cmd_plan(a, cfg):
    lock_path = repo_path(a.lock or cfg["lockFile"])
    try:
        plan, lock, changed = planner.make_plan(repo_path(a.specs or cfg["specDir"]), cfg, lock_path, a.frozen)
    except planner.PlanError as e:
        fail(e.errors)
    out = repo_path(a.out or Path(cfg["outDir"]) / "plan.json")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(planner.dumps(plan), encoding="utf-8", newline="\n")
    if changed and not a.frozen and not a.no_lock_write:
        lock_path.parent.mkdir(parents=True, exist_ok=True)
        lock_path.write_text(planner.dumps(lock), encoding="utf-8", newline="\n")
    kinds = {}
    for r in plan["records"]:
        kinds[r["kind"]] = kinds.get(r["kind"], 0) + 1
    print(f"PLAN OK records={len(plan['records'])} masters={','.join(plan['masters']) or '-'} lockChanged={str(changed).lower()} "
          + " ".join(f"{k}={v}" for k, v in sorted(kinds.items())))
    return plan


def dotnet_exe(cfg):
    if os.environ.get("SKTR_DOTNET"):
        return os.environ["SKTR_DOTNET"]
    root = Path(cfg["bor"]["dotnetRoot"])
    for name in ("dotnet.exe", "dotnet"):
        if (root / name).is_file():
            os.environ.setdefault("DOTNET_ROOT", str(root))
            return str(root / name)
    found = shutil.which("dotnet")
    if not found:
        fail(["E_NO_DOTNET: no .NET SDK found (set SKTR_DOTNET, or install the .NET 10 SDK; MASTER-PLAN section 1.2 N24)"], 2)
    return found


def run_cs(cfg, args, data=None):
    cmd = [dotnet_exe(cfg), "run", "--project", str(HERE / "SkTrRecords"), "-c", "Release", "--"] + args
    if data:
        cmd += ["--data", str(data)]
    r = subprocess.run(cmd, capture_output=True, text=True)
    sys.stdout.write(r.stdout)
    sys.stderr.write(r.stderr)
    if r.returncode != 0:
        fail([f"E_WRITER: {' '.join(args[:1])} exited {r.returncode}"], r.returncode)
    return r.stdout


def data_dir(a, cfg):
    if a.data == "none":
        return None
    d = a.data or os.environ.get("SKTR_GAME_DATA") or cfg["bor"]["gameData"]
    return d if Path(d).is_dir() else None


def block_range(cfg, name):
    b = (cfg.get("blocks") or {}).get(name)
    if not b:
        fail([f"E_BLOCK: config: no block {name}"])
    return b["first"], b["last"]


def cmd_write(a, cfg):
    args = ["write", "--plan", str(repo_path(a.plan)), "--out", str(repo_path(a.out))]
    if getattr(a, "navmesh_from", None):
        lo, hi = block_range(cfg, a.navmesh_block)
        args += ["--navmesh-from", str(repo_path(a.navmesh_from)), "--navmesh-range", f"{lo}-{hi}"]
    if getattr(a, "next_formid", None):
        args += ["--next-formid", a.next_formid]
    return run_cs(cfg, args, data_dir(a, cfg))


def navmesh_ids(out_text):
    """{FormID: cell} from the writer's NAVMESH lines."""
    ids = {}
    for line in out_text.splitlines():
        if line.startswith("NAVMESH "):
            parts = dict(x.split("=", 1) for x in line.split()[2:] if "=" in x)
            for i in parts.get("ids", "").split(","):
                if i:
                    ids[i] = "NavigationMesh of " + line.split()[1]
    return ids


def reserve_navmeshes(cfg, lock_path, ids, frozen):
    lock = planner.load_json(lock_path)
    reserved = dict(lock.get("reserved") or {})
    new = {k: v for k, v in ids.items() if reserved.get(k) != v}
    if not new:
        return
    if frozen:
        fail([f"E_LOCK_CHANGED: lock: navmesh {k} ({v}) is not reserved in the lock; run the build once without --frozen" for k, v in sorted(new.items())])
    reserved.update(new)
    lock["reserved"] = dict(sorted(reserved.items()))
    lock_path.write_text(planner.dumps(lock), encoding="utf-8", newline="\n")
    print(f"LOCK RESERVED navmesh ids={','.join(sorted(new))}")


def cmd_next_free(a, cfg):
    lock_path = repo_path(a.lock or cfg["lockFile"])
    lock = planner.load_json(lock_path) if lock_path.exists() else {}
    try:
        nxt, lo, hi = planner.Planner(cfg).next_free(lock, a.block)
    except planner.PlanError as e:
        fail(e.errors)
    print(f"NEXT FREE block={a.block} range={lo:06X}-{hi:06X} next={nxt:06X}")


def cmd_dump(a, cfg):
    run_cs(cfg, ["dump", "--plugin", str(repo_path(a.plugin)), "--out", str(repo_path(a.out)),
                 "--plan", str(repo_path(a.plan))], data_dir(a, cfg))


def cmd_verify(a, cfg):
    plan = planner.load_json(repo_path(a.plan))
    dump = planner.load_json(repo_path(a.dump))
    if dump.get("plugin") != plan.get("plugin") and dump.get("plugin") == plan.get("esm"):
        dump = verify.rekey(dump, plan["esm"], plan["plugin"])  # the shipped .esm read back: same records
    diffs = verify.verify(plan, dump)
    if diffs:
        fail([f"{c}: {p}: plan={json.dumps(w)} dump={json.dumps(g)}" for c, p, w, g in diffs])
    print(f"VERIFY OK records={len(plan['records'])}")


def cmd_convert(a, cfg):
    try:
        rep = esp.convert(repo_path(a.input), repo_path(a.out), list(cfg["allowedMasters"]),
                          exact=bool(cfg.get("mastersExact")))
    except esp.HeaderError as e:
        fail([str(e)])
    print("CONVERT OK " + json.dumps(rep))


def medium_masters(cfg):
    return [m for m, style in cfg["allowedMasters"].items() if style == "Medium"]


def cmd_esm(a, cfg):
    src, dst = repo_path(a.input), repo_path(a.out)
    run_cs(cfg, ["esm", "--plan", str(repo_path(a.plan)), "--in", str(src), "--out", str(dst)], data_dir(a, cfg))
    try:
        rep = esp.check_reencode(src.read_bytes(), dst.read_bytes(), medium_masters(cfg))
    except esp.HeaderError as e:
        fail([str(e)])
    print("REENCODE OK " + json.dumps(rep))


def cmd_header(a, cfg):
    p = repo_path(a.plugin)
    try:
        info = esp.read_header(p.read_bytes())
        esp.check_header(info, list(cfg["allowedMasters"]), expect_esm=p.suffix.lower() == ".esm",
                         exact=bool(cfg.get("mastersExact")))
    except esp.HeaderError as e:
        fail([str(e)])
    print("HEADER OK " + json.dumps(info))


def cmd_fragments(a, cfg):
    plan = planner.load_json(repo_path(a.plan))
    written = fragments.emit(plan, repo_path(a.out))
    print(f"FRAGMENTS OK files={len(written)}")


def spriggit_cli(a, cfg):
    if a.cli:
        return a.cli.split("|") if "|" in a.cli else [a.cli]
    return [os.environ.get("SKTR_SPRIGGIT") or cfg["bor"]["spriggitCli"]]


def cmd_spriggit(a, cfg):
    sp = cfg["spriggit"]
    if not a.cli and not os.environ.get("SKTR_SPRIGGIT"):
        # Spriggit.CLI installs its translation package with "dotnet tool install", using the dotnet it finds through
        # DOTNET_ROOT / PATH. Standalone (not after a build) neither pointed at the SDK, so it found the runtime-only
        # system dotnet ("No .NET SDKs were found", bor b10). Point both at the configured SDK.
        exe = Path(dotnet_exe(cfg))
        if exe.is_file():
            os.environ["DOTNET_ROOT"] = str(exe.parent)
            os.environ["PATH"] = str(exe.parent) + os.pathsep + os.environ.get("PATH", "")
    try:
        rep = spriggit.run(spriggit_cli(a, cfg), repo_path(a.plugin), repo_path(a.work), a.data or cfg["bor"]["gameData"],
                           sp["version"], sp["package"], compare=repo_path(a.compare) if a.compare else None, update=a.update,
                           medium_masters=medium_masters(cfg))
    except spriggit.SpriggitError as e:
        fail([str(e)])
    if rep["exportDiff"]:
        fail([f"E_EXPORT_DIFF: {x}" for x in rep["exportDiff"]] + ["(run with --update to accept the new export)"])
    print("SPRIGGIT OK " + json.dumps(rep))


def cmd_build(a, cfg):
    out = repo_path(a.out or cfg["outDir"])
    out.mkdir(parents=True, exist_ok=True)
    ns = argparse.Namespace(specs=a.specs, lock=a.lock, out=str(out / "plan.json"), frozen=a.frozen, no_lock_write=False)
    cmd_plan(ns, cfg)
    esp_path, esm_path = out / cfg["plugin"], out / cfg["esm"]
    if a.navmesh_from and not a.navmesh_block:
        fail(["E_REQUIRED: --navmesh-from needs --navmesh-block WP-NNN (the cells' FormID block)"], 2)
    written = cmd_write(argparse.Namespace(plan=str(out / "plan.json"), out=str(esp_path), data=a.data,
                                           navmesh_from=a.navmesh_from, navmesh_block=a.navmesh_block,
                                           next_formid=a.next_formid), cfg) or ""
    if a.navmesh_from:
        reserve_navmeshes(cfg, repo_path(a.lock or cfg["lockFile"]), navmesh_ids(written), a.frozen)
    cmd_dump(argparse.Namespace(plugin=str(esp_path), out=str(out / "dump.json"), plan=str(out / "plan.json"), data=a.data), cfg)
    cmd_verify(argparse.Namespace(plan=str(out / "plan.json"), dump=str(out / "dump.json")), cfg)
    cmd_esm(argparse.Namespace(plan=str(out / "plan.json"), input=str(esp_path), out=str(esm_path), data=a.data), cfg)
    cmd_dump(argparse.Namespace(plugin=str(esm_path), out=str(out / "dump-esm.json"), plan=str(out / "plan.json"), data=a.data), cfg)
    cmd_verify(argparse.Namespace(plan=str(out / "plan.json"), dump=str(out / "dump-esm.json")), cfg)
    cmd_header(argparse.Namespace(plugin=str(esm_path)), cfg)
    if a.fragments:
        cmd_fragments(argparse.Namespace(plan=str(out / "plan.json"), out=a.fragments), cfg)
    if a.spriggit:
        cmd_spriggit(argparse.Namespace(plugin=str(esm_path), work=str(out / "spriggit"), cli=a.spriggit_cli, data=None,
                                        compare=a.spriggit_compare, update=a.spriggit_update), cfg)
    print(f"BUILD OK {esm_path}")


def main(argv=None):
    ap = argparse.ArgumentParser(prog="sktr_records", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--config", help="config JSON (default tools/records/records.config.json)")
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("plan")
    p.add_argument("--specs"), p.add_argument("--lock"), p.add_argument("--out")
    p.add_argument("--frozen", action="store_true"), p.add_argument("--no-lock-write", action="store_true")
    p = sub.add_parser("fragments")
    p.add_argument("--plan", required=True), p.add_argument("--out", required=True)
    p = sub.add_parser("write")
    p.add_argument("--plan", required=True), p.add_argument("--out", required=True), p.add_argument("--data")
    p.add_argument("--navmesh-from"), p.add_argument("--navmesh-block"), p.add_argument("--next-formid")
    p = sub.add_parser("next-free")
    p.add_argument("--block", required=True), p.add_argument("--lock")
    p = sub.add_parser("dump")
    p.add_argument("--plugin", required=True), p.add_argument("--out", required=True), p.add_argument("--plan", required=True)
    p.add_argument("--data")
    p = sub.add_parser("verify")
    p.add_argument("--plan", required=True), p.add_argument("--dump", required=True)
    p = sub.add_parser("convert")
    p.add_argument("--in", dest="input", required=True), p.add_argument("--out", required=True)
    p = sub.add_parser("esm")
    p.add_argument("--plan", required=True), p.add_argument("--in", dest="input", required=True), p.add_argument("--out", required=True)
    p.add_argument("--data")
    p = sub.add_parser("header")
    p.add_argument("--plugin", required=True)
    p = sub.add_parser("spriggit")
    p.add_argument("--plugin", required=True), p.add_argument("--work", required=True)
    p.add_argument("--cli", help="Spriggit.CLI path; a|b|c gives a command prefix (tests)")
    p.add_argument("--data"), p.add_argument("--compare"), p.add_argument("--update", action="store_true")
    p = sub.add_parser("build")
    p.add_argument("--specs"), p.add_argument("--lock"), p.add_argument("--out"), p.add_argument("--frozen", action="store_true")
    p.add_argument("--data", help="game Data folder, or 'none' (default: SKTR_GAME_DATA or the config's bor path if it exists)")
    p.add_argument("--fragments", help="write stage-fragment .psc files under this folder (e.g. scripts/Source)")
    p.add_argument("--spriggit", action="store_true"), p.add_argument("--spriggit-cli")
    p.add_argument("--spriggit-compare"), p.add_argument("--spriggit-update", action="store_true")
    p.add_argument("--navmesh-from", help="CK-saved copy of the work .esp whose cell navmeshes the build carries (WP-006)")
    p.add_argument("--navmesh-block", help="the FormID block the carried navmeshes must lie in, e.g. WP-006")
    p.add_argument("--next-formid", help="header NextObjectID of the work .esp (hex), for a CK session")
    a = ap.parse_args(argv)
    cfg = planner.load_config(a.config)
    {"plan": cmd_plan, "fragments": cmd_fragments, "write": cmd_write, "dump": cmd_dump, "verify": cmd_verify,
     "convert": cmd_convert, "esm": cmd_esm, "header": cmd_header, "spriggit": cmd_spriggit, "build": cmd_build,
     "next-free": cmd_next_free}[a.cmd](a, cfg)


if __name__ == "__main__":
    main()
