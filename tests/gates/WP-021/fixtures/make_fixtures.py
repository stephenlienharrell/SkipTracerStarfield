"""make_fixtures.py: the evidence fixtures of the WP-021 gate scripts (leaf-wp-021.1). Cloud only.

    python tests/gates/WP-021/fixtures/make_fixtures.py

Runs tests/gates/WP-021/bor/wp021_runs.py's whole session chain with the fake game (bor/fake_game.py) in a temp dev
root and copies what it writes into:
  good/evidence/              the full chain, every session as it should be (plus synthetic compile, builds and
                              deploy records and a proto dump, shaped as wp021_runs.py and split-dump.mjs write them)
  bad-<case>/evidence/        runs.json and only the session folder(s) a failure case touches:
     crash    removed-a: the game ends before DONE          hang     removed-b: heartbeats stop, killed at timeout
     present  removed-a: the plugin is still loaded          short    removed-a: the hold ends at half time
     cleanup  make-b: a stand-down step fails                nosave   make-a: no save written
     profile  the profile's lists differ after the chain     prep     compile/builds/deploy records that break the rules
     lists    removed-a ran with SkipTracer.esm still active  hbafter  make-b: a SkTr:Debug heartbeat after the stand-down
     gap      removed-a: four beats missing (a 150 s gap) and the live watch flagged a hang
     keep-respawn  keep-a: the stand-in's setup ran again on the load (a spawn line) and its beat counter restarted
     keep-empty    keep-a: an alias empty after the load (aliases-same vanilla_id=0, the stand-in's load line v=None)
     keep-drift    keep-a: a stand-in beat during the hold names another ref than the load line
     probe         make-a: the alias-probe line without its slot0 field
The gate scripts must accept good/ and raise the named finding on each bad case (positive controls).
"""

from __future__ import annotations

import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
BOR = HERE.parent / "bor"
REPO = HERE.parents[3]
sys.path.insert(0, str(BOR))
import wp021_runs as wp  # noqa: E402
import fake_game  # noqa: E402
from test_wp021_runs import make_dev_root  # noqa: E402

CASES = {"crash": ({"removed-a": "crash"}, ["removed-a"]),
         "hang": ({"removed-b": "hang"}, ["removed-b"]),
         "present": ({"removed-a": "present"}, ["removed-a"]),
         "short": ({"removed-a": "short"}, ["removed-a"]),
         "cleanup": ({"make-b": "cleanup-fail"}, ["make-b"]),
         "nosave": ({"make-a": "nosave"}, ["make-a"])}


def run_chain(flavours: dict) -> Path:
    tmp = Path(tempfile.mkdtemp(prefix="wp021-fx-"))
    os.environ["SKTR_DEV_ROOT"] = str(tmp / "dev")
    prof = make_dev_root(tmp / "dev")
    wp.EVIDENCE = tmp / "evidence"
    wp.main(["run"], runner=fake_game.make_runner(prof / "saves", flavours), shooter=lambda tag: tag)
    return tmp


def sha(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def prep_records(ev: Path, bad: bool = False) -> None:
    summary = json.loads((REPO / "tests" / "gates" / "WP-007" / "evidence" / "build-summary-tag.json").read_text(encoding="utf-8"))
    esm = (REPO / "plugin" / "SkipTracer.esm.sha256").read_text(encoding="utf-8").split()[0]
    proto_sha = sha(b"fixture proto plugin")
    vanilla = "E:\\SkipTracerDev\\Tools\\vanilla-scripts\\Source"
    h_imports = [str(Path("tests/gates/WP-021/bor/harness")), vanilla]
    if bad:
        h_imports.insert(1, "E:\\SkipTracerDev\\repo\\scripts\\Source")
    compile_rec = {"format": "sktr-wp021-compile/1", "recorded_utc": "2026-12-11T00:00:00Z", "release_flag": False, "vanilla_dirs": 1,
                   "harness": {"script": "SkTr_Harness021.psc", "exit": 0, "imports": h_imports, "pex": sha(b"h"), "log": "harness.txt"},
                   "proto": {"script": "SkTr_Proto021_Enc.psc", "exit": 0, "imports": ["tests/gates/WP-021/bor/proto", "E:\\SkipTracerDev\\repo\\scripts\\Source", vanilla],
                             "pex": sha(b"p"), "log": "proto.txt"}}
    variants = [{"session": s.id, "mode": s.mode, "save": s.save, "hold": s.hold, "give_home_ship": s.give_ship, "exit": 0,
                 "sha256": sha(("variant " + s.id).encode())} for s in wp.SESSIONS]
    builds = {"format": "sktr-wp021-builds/1", "recorded_utc": "2026-12-11T00:00:00Z", "save_method": "byname",
              "proto": {"exit": 0, "sha256": proto_sha}, "variants": variants}
    deploy = {"format": "sktr-wp021-deploy/1", "recorded_utc": "2026-12-11T00:00:00Z", "profile": "SkTr-dev",
              "summary": "build-summary-tag.json", "tag": summary["tag"], "commit": summary["commit"], "zip": summary["zip"],
              "zip_sha256": summary["zipSha256"] if not bad else sha(b"another zip"), "summary_zip_sha256": summary["zipSha256"],
              "v0_mod": "SkipTracer-v0", "v0_files": ["SkipTracer - Main.ba2  1234  " + sha(b"ba2"), "SkipTracer.esm  2000  " + esm,
                                                      "PLUGINS_ENABLED=SkipTracer.esm"],
              "v0_esm_sha256": esm, "v0_loose_pex": ["Scripts/SkTr/CoreQuest.pex"] if bad else [],
              "proto_mod": "SkTr-Proto-WP021", "proto_esm_sha256": proto_sha, "proto_pex_sha256": sha(b"p"),
              "harness_mod": "SkTr-Harness021", "harness_pex_sha256": sha(b"h"), "profile_after": "-"}
    for name, data in (("compile.json", compile_rec), ("builds.json", builds), ("deploy.json", deploy)):
        (ev / name).write_text(json.dumps(data, indent=1, sort_keys=True) + "\n", encoding="utf-8", newline="\n")


def proto_dump(root: Path, proto_sha: str) -> None:
    """tests/gates/WP-021/proto/ as the bor run leaves it: the hash file and the split SF1Edit dump."""
    lock = json.loads((BOR / "proto" / "formids.lock.json").read_text(encoding="utf-8"))["ids"]
    sig = {"Quest": "QUST", "Npc": "NPC_", "Faction": "FACT", "Global": "GLOB"}
    d = root / "dump" / "SkTr_Proto_WP021.esm"
    (d).mkdir(parents=True)
    (d / "_header.txt").write_text("@@FILE NAME=SkTr_Proto_WP021.esm MASTERS=Starfield.esm FLAGS=0x00000401\n", encoding="utf-8", newline="\n")
    for edid, v in sorted(lock.items()):
        (d / sig[v["kind"]]).mkdir(exist_ok=True)
        (d / sig[v["kind"]] / (edid + ".txt")).write_text("@@RECORD SIG=%s OBJ=%s OWN=1 EDID=%s\n" % (sig[v["kind"]], v["formId"], edid),
                                                         encoding="utf-8", newline="\n")
    (root / "SkTr_Proto_WP021.esm.sha256").write_text("%s  SkTr_Proto_WP021.esm\n" % proto_sha, encoding="utf-8", newline="\n")


SKELETON_AT = "0e07cd9"


def results_docs(good_ev: Path) -> None:
    """good/gate-results.md: the skeleton filled from good/evidence by check-results.mjs --fill, with the person-written
    cells (load message, answer lines) written as a bor session would. bad-results/gate-results.md plants a wrong
    answer, an edited measured row and an unwritten message cell (controls for --check and --answer)."""
    root = HERE.parent.parent.parent.parent
    doc = HERE / "good" / "gate-results.md"
    # the skeleton as the cloud leaf handed it to bor b12 (commit SKELETON_AT): the working doc holds bor results now
    skel = subprocess.run(["git", "show", SKELETON_AT + ":docs/parts/WP-021/gate-results.md"], cwd=root, check=True,
                          capture_output=True, text=True, encoding="utf-8").stdout
    doc.write_text(skel.replace("\r\n", "\n"), encoding="utf-8", newline="\n")
    subprocess.run(["node", str(root / "tools" / "gates" / "wp-021" / "check-results.mjs"), "--fill", "--doc", str(doc),
                    "--evidence", str(good_ev)], check=True, cwd=root)
    md = doc.read_text(encoding="utf-8")
    md = md.replace("| TO WRITE |", "| none seen (fixture) |")
    md = md.replace("G15-ANSWER: not recorded", "G15-ANSWER: Yes (fixture)")
    md = md.replace("G15-BRANCH: not recorded", "G15-BRANCH: documented uninstall path (fixture)")
    md = md.replace("G15-EVIDENCE: not recorded", "G15-EVIDENCE: fixtures/good/evidence sessions removed-a, removed-b (fixture)")
    doc.write_text(md, encoding="utf-8", newline="\n")
    bad = HERE / "bad-results"
    bad.mkdir(parents=True)
    click = md.replace("| removed-a | 0 | none seen (fixture) |",
                       "| removed-a | 0 | a box waited for a click; the person at the PC clicked the default (fixture) |", 1)
    (bad / "click-yes.md").write_text(click, encoding="utf-8", newline="\n")
    md = md.replace("G15-ANSWER: Yes (fixture)", "G15-ANSWER: No (fixture)")
    md = md.replace("| removed-a | REMOVED | yes | DONE_SELF |", "| removed-a | REMOVED | yes | CRASH |", 1)
    md = md.replace("| keep-a | 0 | none seen (fixture) |", "| keep-a | 0 | TO WRITE |", 1)
    (bad / "gate-results.md").write_text(md, encoding="utf-8", newline="\n")


KEEP_CASES = ["keep-respawn", "keep-empty", "keep-drift", "probe"]


def keep_controls(good: Path) -> None:
    """bad-keep-*/ and bad-probe/: the good make-a and keep-a with one planted fault each (controls of check-sessions.mjs
    aliases-persist and of the alias-probe field check; bor b12 finding: created refs are renumbered on load)."""
    def edit(f: Path, old: str, new: str, append: str = "") -> None:
        t = f.read_text(encoding="utf-8")
        if old and old not in t:
            raise SystemExit("keep_controls: %r not in %s" % (old, f))
        f.write_text(t.replace(old, new, 1) + append if old else t + append, encoding="utf-8", newline="\n")
    for case in KEEP_CASES:
        ev = HERE / ("bad-" + case) / "evidence"
        ev.mkdir(parents=True)
        shutil.copy2(good / "runs.json", ev / "runs.json")
        for sid in ("make-a", "keep-a"):
            shutil.copytree(good / "sessions" / sid, ev / "sessions" / sid)
        kp = ev / "sessions" / "keep-a" / "papyrus.log"
        if case == "keep-respawn":
            edit(kp, "SKTR|P021|load|n=1 beats=12 ", "SKTR|P021|load|n=1 beats=0 ",
                 "[23:59:58] SKTR|P021|spawn-0|PASS ref=[Actor < (FF000F93)>] id=-16773229 base=[ActorBase <Crowd_NA_Man_Coffee (0006631A)>] alias=0 reg=True\n")
        elif case == "keep-empty":
            edit(ev / "sessions" / "keep-a" / "SkTr_Harness021.user.log", "aliases-same|FAIL vanilla_id=-16773229 ", "aliases-same|FAIL vanilla_id=0 ")
            edit(kp, "SKTR|P021|load|n=1 beats=12 state=1 v=[ObjectReference < (FF000F93)>]", "SKTR|P021|load|n=1 beats=12 state=1 v=None")
        elif case == "keep-drift":
            edit(kp, "SKTR|P021|hb|n=20 state=1 v=[ObjectReference < (FF000F93)>]", "SKTR|P021|hb|n=20 state=1 v=[ObjectReference < (FF000FA0)>]")
        elif case == "probe":
            mp = ev / "sessions" / "make-a" / "papyrus.log"
            t = mp.read_text(encoding="utf-8")
            i = t.index(" slot0=", t.index("SKTR|P021|alias-probe|"))
            mp.write_text(t[:i] + t[t.index("\n", i):], encoding="utf-8", newline="\n")


def harness_bad() -> None:
    """harness-bad/: a copy of the harness and stand-in sources and specs with planted faults (control of
    check-harness.mjs): a SkTr: type in the harness, a Notification call, a wrong stand-in global ID and a spec
    property the script does not declare."""
    dst = HERE / "harness-bad"
    for sub in ("harness", "proto"):
        shutil.copytree(BOR / sub, dst / sub)
    psc = dst / "harness" / "SkTr_Harness021.psc"
    text = psc.read_text(encoding="utf-8")
    text = text.replace("Event OnQuestInit()", "Event OnQuestInit()\r\n    SkTr:CoreQuest planted = None\r\n    Debug.Notification(\"planted\")", 1)
    psc.write_text(text, encoding="utf-8", newline="")
    spec = dst / "harness" / "records" / "harness021.yaml"
    text = spec.read_text(encoding="utf-8").replace("{name: ProtoCmdId, type: int, value: 2050}", "{name: ProtoCmdId, type: int, value: 2049}", 1)
    text = text.replace("{name: ProtoPlugin,", "{name: ProtoPlanted, type: int, value: 1}\n          - {name: ProtoPlugin,", 1)
    spec.write_text(text, encoding="utf-8", newline="")


def runsheet_bad() -> None:
    """runsheet-bad/: the bor run sheet and ledger with planted drift (control of check-runsheet.mjs): an untagged gate,
    a gate in no Gates: line, a Gates: id the ledger lacks, a missing script, an unknown flag and gate-check called
    without the redacting wrapper."""
    root = HERE.parent.parent.parent.parent
    dst = HERE / "runsheet-bad"
    dst.mkdir(parents=True)
    sheet = (root / "docs" / "parts" / "WP-021" / "bor-run.md").read_text(encoding="utf-8")
    sheet = sheet.replace("Gates: B5, B6", "Gates: B6, B99", 1)
    sheet = sheet.replace("node tools\\gates\\wp-021\\check-gap.mjs", "node tools\\gates\\wp-021\\check-gap-missing.mjs", 1)
    sheet = sheet.replace("check-results.mjs --check", "check-results.mjs --check --planted-flag", 1)
    sheet = sheet.replace("node tools\\gates\\wp-021\\gate-check-redacted.mjs --out tests\\gates\\WP-021\\evidence\\gate-check-leaf-wp-021.2.txt -- ",
                          "node tools\\unlazy\\scripts\\gate-check.mjs ", 1)
    (dst / "bor-run.md").write_text(sheet, encoding="utf-8", newline="\n")
    ledger = (root / "tests" / "gates" / "WP-021" / "leaf-wp-021.2.md").read_text(encoding="utf-8")
    ledger = ledger.replace("- [ ] B1: (windowless) ", "- [ ] B1: ", 1)
    (dst / "ledger-bad.md").write_text(ledger, encoding="utf-8", newline="\n")


def main() -> int:
    for d in [HERE / "good"] + [HERE / ("bad-" + c) for c in list(CASES) + ["profile", "prep", "lists", "hbafter", "gap", "results"] + KEEP_CASES] + [HERE / "harness-bad", HERE / "runsheet-bad"]:
        if d.exists():
            shutil.rmtree(d)
    # the good chain's keep-a as bor b12 ran it: the aliases hold the saved actors under new runtime FormIDs
    tmp = run_chain({"keep-a": "renumber"})
    good = HERE / "good" / "evidence"
    shutil.copytree(tmp / "evidence", good)
    prep_records(good)
    results_docs(good)
    proto_dump(HERE / "good" / "proto", sha(b"fixture proto plugin"))
    shutil.rmtree(tmp)
    for case, (flavours, sids) in CASES.items():
        tmp = run_chain(flavours)
        ev = HERE / ("bad-" + case) / "evidence"
        ev.mkdir(parents=True)
        shutil.copy2(tmp / "evidence" / "runs.json", ev / "runs.json")
        for sid in sids:
            shutil.copytree(tmp / "evidence" / "sessions" / sid, ev / "sessions" / sid)
        shutil.rmtree(tmp)
    ev = HERE / "bad-profile" / "evidence"
    ev.mkdir(parents=True)
    shutil.copy2(good / "profile-before.txt", ev / "profile-before.txt")
    after = (good / "profile-after.txt").read_text(encoding="utf-8").replace("plugins.txt\t", "plugins.txt\t0", 1)
    (ev / "profile-after.txt").write_text(after, encoding="utf-8", newline="\n")
    ev = HERE / "bad-prep" / "evidence"
    ev.mkdir(parents=True)
    prep_records(ev, bad=True)
    proto_dump(HERE / "bad-prep" / "proto", sha(b"fixture proto plugin"))
    shutil.rmtree(HERE / "bad-prep" / "proto" / "dump" / "SkTr_Proto_WP021.esm" / "NPC_")
    ev = HERE / "bad-lists" / "evidence"
    ev.mkdir(parents=True)
    runs = json.loads((good / "runs.json").read_text(encoding="utf-8"))
    runs["sessions"]["removed-a"]["lists"]["active_plugins"].insert(0, "SkipTracer.esm")
    (ev / "runs.json").write_text(json.dumps(runs, indent=1, sort_keys=True) + "\n", encoding="utf-8", newline="\n")
    shutil.copytree(good / "sessions" / "removed-a", ev / "sessions" / "removed-a")
    ev = HERE / "bad-hbafter" / "evidence"
    ev.mkdir(parents=True)
    shutil.copy2(good / "runs.json", ev / "runs.json")
    shutil.copytree(good / "sessions" / "make-b", ev / "sessions" / "make-b")
    pap = ev / "sessions" / "make-b" / "papyrus.log"
    pap.write_text(pap.read_text(encoding="utf-8") + "[23:59:59] SKTR|HB|late_ms=5\n", encoding="utf-8", newline="\n")
    ev = HERE / "bad-gap" / "evidence"
    ev.mkdir(parents=True)
    shutil.copy2(good / "runs.json", ev / "runs.json")
    shutil.copytree(good / "sessions" / "removed-a", ev / "sessions" / "removed-a")
    ul = ev / "sessions" / "removed-a" / "SkTr_Harness021.user.log"
    out = []
    for line in ul.read_text(encoding="utf-8").splitlines():
        if any("|hb|n=%d " % n in line for n in (10, 11, 12, 13)):
            continue
        out.append(line.replace("|hb|n=14 t=420.000000 gap=30.000000", "|hb|n=14 t=420.000000 gap=150.000000"))
    ul.write_text("\n".join(out) + "\n", encoding="utf-8", newline="\n")
    w = json.loads((ev / "sessions" / "removed-a" / "watch.json").read_text(encoding="utf-8"))
    w.update({"live": True, "hang": True, "max_gap_wall_s": 151.0})
    (ev / "sessions" / "removed-a" / "watch.json").write_text(json.dumps(w, indent=1, sort_keys=True) + "\n", encoding="utf-8", newline="\n")
    keep_controls(good)
    harness_bad()
    runsheet_bad()
    print("FIXTURES WRITTEN good + bad: " + ", ".join(list(CASES) + ["profile", "prep", "lists", "hbafter", "gap", "results"] + KEEP_CASES) + " + harness-bad, runsheet-bad")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
