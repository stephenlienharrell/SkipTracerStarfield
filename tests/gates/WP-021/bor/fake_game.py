"""fake_game.py: a fake sktr_game.py session for the cloud tests of wp021_runs.py and for the evidence fixtures of the
WP-021 gate scripts (leaf-wp-021.1). Never used on bor.

It writes what tools/pc/sktr_game.py and the harness leave in a session folder: <USER_LOG>.user.log (the
SkTr_Harness021 lines of bor/harness/SkTr_Harness021.psc, with [hh:mm:ss] stamps), exit.txt, papyrus.log (with the
stand-in's SKTR|P021 lines and, after a removal, the kind of Papyrus warnings a removed plugin leaves; their wording is
the Fallout 4 / Skyrim form [REPORTED], used here only so the classifier has something to count), overwrite-after.txt,
and the save the harness asked for (in the profile's saves folder). `flavour` picks a failure for the controls:
  ok | crash (the game ends before DONE) | hang (heartbeats stop, killed at the timeout) | present (the plugin is
  still loaded in a removed session) | short (the hold ends early) | cleanup-fail (a stand-down step fails) | nosave
"""

from __future__ import annotations

import datetime as _dt
from pathlib import Path

REMOVED_PAPYRUS = [
    'warning: Unable to get type SkTr:CoreQuest referenced by the save game. Objects of this type will not be loaded.',
    'warning: Unable to get type SkTr:Debug referenced by the save game. Objects of this type will not be loaded.',
    'warning: Unable to get type SkTr_Proto021_Enc referenced by the save game. Objects of this type will not be loaded.',
    'warning: Could not find type SkTr:Log in the type table in save',
    'error: Cannot open store for class "SkTr:CoreQuest", missing file?',
    'error: Unable to bind script SkTr_Proto021_Enc to (FD020804) because their base types do not match',
]
BASE_PAPYRUS = [
    'warning: Property Foo on script VanillaThing attached to (0001A2B3) cannot be initialized because the script no longer contains that property',
]


class Clock:
    def __init__(self, start="20:00:00"):
        h, m, s = (int(x) for x in start.split(":"))
        self.t = _dt.datetime(2026, 12, 11, h, m, s)

    def tick(self, seconds: float) -> str:
        self.t += _dt.timedelta(seconds=seconds)
        return self.stamp()

    def stamp(self) -> str:
        return self.t.strftime("[%H:%M:%S]")


def user_log(sid: str, mode: str, made_by: str, save: str, hold: float, flavour: str = "ok", hb_every: float = 30.0):
    """(user log text, papyrus extra lines, exit reason, wrote_save)"""
    c = Clock()
    L = [c.stamp() + " SkTr_Harness021 log opened (PC-64)"]
    P = list(BASE_PAPYRUS)
    when = "start" if mode.startswith("MAKE") else "load"
    passes = fails = 0

    def line(s, dt=0.0):
        L.append(c.tick(dt) + " " + s)

    def check(item, ok, detail="", dt=0.0):
        nonlocal passes, fails
        if ok:
            passes += 1
        else:
            fails += 1
        line("SKTR|H021|%s|%s %s" % (item, "PASS" if ok else "FAIL", detail), dt)

    line("SKTR|H021|START session=%s mode=%s when=%s made_by=%s save=%s method=byname" % (sid, mode, when, made_by if when == "load" else "", save))
    check("3d", True, "waited=0.000000 cell=[Cell <NewAtlantisSpaceport (000125B6)>]", 1)
    wrote = False
    reason = "SELF"
    vid, oid = -16773100, -16773099  # FF001014, FF001015 as signed Int
    if mode.startswith("MAKE"):
        check("core-present", True, "skiptracer.esm")
        check("proto-present", True, "sktr_proto_wp021.esm")
        check("core-form", True, "id=2048")
        check("homeship-given", True, "ship=[SpaceshipReference <Frontier_ModularREF (0003F7E8)>]", 7)
        check("proto-forms", True, "quest=[SkTr_Proto021_Enc <SkTr_Proto021_Enc (FD020804)>] state=... cmd=...")
        check("proto-start", True, "started=True running=True")
        P += ["SKTR|P021|START quest=[SkTr_Proto021_Enc <SkTr_Proto021_Enc (FD020804)>]", "SKTR|P021|reg-load|PASS ",
              "SKTR|P021|core-ready|PASS waited=4.000000", "SKTR|P021|sktr-debug-hb|PASS debugmode=[GlobalVariable <SkTr_G_DebugMode (FD01080B)>]",
              "SKTR|DBG|hb|ok|on",
              "SKTR|P021|slot-start|PASS quest=[Quest <SkTr_Proto021_Slot (FD020805)>] started=True running=True",
              "SKTR|P021|alias-probe| enc0=[ReferenceAlias <alias StandInVanillaBase on quest SkTr_Proto021_Enc (FD020804)>]/[ReferenceAlias <alias StandInVanillaBase on quest SkTr_Proto021_Enc (FD020804)>] enc1=None/None enc2=None/None slot0=[ReferenceAlias <alias StandInOwnBase on quest SkTr_Proto021_Slot (FD020805)>]/[ReferenceAlias <alias StandInOwnBase on quest SkTr_Proto021_Slot (FD020805)>]",
              "SKTR|P021|spawn-0|PASS ref=[Actor < (FF001014)>] id=%d base=[ActorBase <Crowd_NA_Man_Coffee (0006631A)>] alias=0 reg=True" % vid,
              "SKTR|P021|spawn-1|PASS ref=[Actor < (FF001015)>] id=%d base=[ActorBase <SkTr_Proto021_Npc (FD020801)>] alias=0 reg=True" % oid,
              "SKTR|P021|live|PASS v=[Actor < (FF001014)>] o=[Actor < (FF001015)>] slots=2 hb=5.000000 gt_hours=0.250000"]
        P += ["SKTR|HB|late_ms=%d" % (3 + k % 4) for k in range(12)]
        P += ["SKTR|P021|hb|n=%d state=1 v=[Actor < (FF001014)>] o=[Actor < (FF001015)>]" % k for k in range(1, 13)]
        P += ["SKTR|P021|gt|n=1 gt=1.512000"]
        check("core-running", True, "quest=[Quest <SkTr_Core (FD010800)>]", 5)
        check("encounter-live", True, "state=1 waited=5.000000")
        check("aliases-filled", True, "vanilla_id=%d own_id=%d" % (vid, oid))
        line("SKTR|H021|REC|actor|tag=live role=vanilla-base id=%d known=1 exists=1 ref=[Actor < (FF001014)>] deleted=False disabled=False loaded3d=True dead=False cell=[Cell <NewAtlantisSpaceport (000125B6)>] base=[ActorBase <Crowd_NA_Man_Coffee (0006631A)>]" % vid)
        line("SKTR|H021|REC|actor|tag=live role=own-base id=%d known=1 exists=1 ref=[Actor < (FF001015)>] deleted=False disabled=False loaded3d=True dead=False cell=[Cell <NewAtlantisSpaceport (000125B6)>] base=[ActorBase <SkTr_Proto021_Npc (FD020801)>]" % oid)
        line("SKTR|H021|REC|pre-save|state=1 enc_running=True core_running=True held=%.6f" % hold, hold)
        if mode == "MAKE_CLEAN":
            bad = flavour == "cleanup-fail"
            P += ["SKTR|P021|standdown|BEGIN", "SKTR|P021|sd-merged-stop|PASS core_ready=False", "SKTR|P021|sd-timers|PASS hb gt setup cancelled",
                  "SKTR|P021|sd-unregister|PASS all remote events",
                  "SKTR|P021|sd-despawn-0|PASS id=%d ref=[Actor < (FF001014)>]" % vid,
                  "SKTR|P021|sd-despawn-1|%s id=%d ref=[Actor < (FF001015)>]" % ("FAIL" if bad else "PASS", oid),
                  "SKTR|P021|sd-slot-stopped|PASS quest=[Quest <SkTr_Proto021_Slot (FD020805)>] waited=0.500000",
                  "SKTR|P021|sd-debugmode-off|PASS debugmode=[GlobalVariable <SkTr_G_DebugMode (FD01080B)>]",
                  "SKTR|P021|sd-sktr-quests-stopped|PASS not_stopped=0 waited=1.000000",
                  "SKTR|P021|stood-down|%s bad=%d" % ("FAIL" if bad else "PASS", 1 if bad else 0)]
            check("cleanup-done", not bad, "state=%d waited=5.000000" % (-2 if bad else 2), 5)
            check("cleanup-proto-stopped", True, "running=False slot_running=False")
            check("cleanup-sktr-quests-stopped", True, "stopped=11 of=11")
            check("cleanup-actors-gone", not bad, "vanilla_id=%d own_id=%d" % (vid, oid))
            line("SKTR|H021|REC|actor|tag=after-cleanup role=vanilla-base id=%d known=1 exists=0" % vid)
            line("SKTR|H021|REC|actor|tag=after-cleanup role=own-base id=%d known=1 exists=%d" % (oid, 1 if bad else 0))
        if flavour != "nosave" and fails == 0:
            line("SKTR|H021|NOTE save requested name=%s method=byname" % save, 8)
            wrote = True
        line("SKTR|DONE|H021|mode=%s when=%s pass=%d fail=%d" % (mode, when, passes, fails), 0)
        return "\n".join(L) + "\n", P, reason, wrote
    # load sessions
    if mode == "KEEP":
        check("core-present", True, "skiptracer.esm")
        check("proto-present", True, "sktr_proto_wp021.esm")
        check("encounter-still-live", True, "running=True slot_running=True state=1")
        if flavour == "renumber":
            # as bor b12 showed: created (FF) refs get new runtime FormIDs when the save loads, so the harness's
            # aliases-same (pre-save IDs) fails while the aliases still hold the saved actors under their new IDs
            kv_, ko_ = -16773229, -16773227  # FF000F93, FF000F95 as signed Int
            check("aliases-same", False, "vanilla_id=%d own_id=%d made_by=%s" % (kv_, ko_, made_by))
            line("SKTR|H021|REC|actor|tag=KEEP role=vanilla-base id=%d known=1 exists=0" % vid)
            line("SKTR|H021|REC|actor|tag=KEEP role=own-base id=%d known=1 exists=0" % oid)
            P += ["SKTR|P021|load|n=1 beats=12 state=1 v=[ObjectReference < (FF000F93)>] o=[ObjectReference < (FF000F95)>]"]
            P += ["SKTR|P021|hb|n=%d state=1 v=[ObjectReference < (FF000F93)>] o=[ObjectReference < (FF000F95)>]" % k for k in range(13, 25)]
        else:
            check("aliases-same", True, "vanilla_id=%d own_id=%d made_by=%s" % (vid, oid, made_by))
            P += ["SKTR|P021|load|n=1 beats=12 state=1 v=[Actor < (FF001014)>] o=[Actor < (FF001015)>]"]
        P += ["SKTR|HB|late_ms=4"] * 20
    else:
        present = flavour == "present"
        check("core-absent", not present, "skiptracer.esm")
        check("proto-absent", not present, "sktr_proto_wp021.esm")
        check("core-form-gone", not present, "id=2048")
        check("proto-form-gone", not present, "id=2052")
        line("SKTR|H021|REC|save|made_by=%s vanilla_id=%d own_id=%d" % (made_by, vid, oid))
        cleaned = made_by == "make-b"
        if cleaned:
            line("SKTR|H021|REC|actor|tag=load role=vanilla-base id=%d known=1 exists=0" % vid)
        else:
            line("SKTR|H021|REC|actor|tag=load role=vanilla-base id=%d known=1 exists=1 ref=[Actor < (FF001014)>] deleted=False disabled=False loaded3d=True dead=False cell=[Cell <NewAtlantisSpaceport (000125B6)>] base=[ActorBase <Crowd_NA_Man_Coffee (0006631A)>]" % vid)
        line("SKTR|H021|REC|actor|tag=load role=own-base id=%d known=1 exists=0" % oid)
        if present:
            line("SKTR|H021|NOTE removal not in effect; no hold and no save")
            line("SKTR|DONE|H021|mode=%s when=load pass=%d fail=%d" % (mode, passes, fails), 1)
            return "\n".join(L) + "\n", P, reason, False
        P += REMOVED_PAPYRUS if mode == "REMOVED" else REMOVED_PAPYRUS[:2]
    line("SKTR|H021|hold|BEGIN seconds=%.6f every=%.6f" % (hold, hb_every))
    n, t = 0, 0.0
    target = hold if flavour != "short" else hold / 2
    while True:
        n += 1
        gap = hb_every
        t += gap
        if flavour in ("crash", "hang") and t > hold / 2:
            break
        line("SKTR|H021|hb|n=%d t=%.6f gap=%.6f gt=1.6%05d cell=[Cell <NewAtlantisSpaceport (000125B6)>]" % (n, t, gap, n), gap)
        if t >= target:
            break
    if flavour == "crash":
        return "\n".join(L) + "\n", P, "SELF", False
    if flavour == "hang":
        return "\n".join(L) + "\n", P, "KILLED_AT_TIMEOUT", False
    check("hold-complete", True, "beats=%d seconds=%.6f maxgap=%.6f" % (n, t, hb_every))
    if mode == "REMOVED":
        if made_by == "make-b":
            line("SKTR|H021|REC|actor|tag=after-hold role=vanilla-base id=%d known=1 exists=0" % vid)
        else:
            line("SKTR|H021|REC|actor|tag=after-hold role=vanilla-base id=%d known=1 exists=1 ref=[Actor < (FF001014)>] deleted=False disabled=False loaded3d=True dead=False cell=[Cell <NewAtlantisSpaceport (000125B6)>] base=[ActorBase <Crowd_NA_Man_Coffee (0006631A)>]" % vid)
        line("SKTR|H021|REC|actor|tag=after-hold role=own-base id=%d known=1 exists=0" % oid)
    if save and flavour != "nosave":
        line("SKTR|H021|NOTE save requested name=%s method=byname" % save, 8)
        wrote = True
    line("SKTR|DONE|H021|mode=%s when=load pass=%d fail=%d" % (mode, passes, fails), 0)
    return "\n".join(L) + "\n", P, reason, wrote


def papyrus_text(extra: list) -> str:
    c = Clock("19:59:30")
    rows = [c.stamp() + " Papyrus log opened (PC-64)", c.stamp() + " Update budget: 1.200000ms (Extra tasklet budget: 1.200000ms, Load screen budget: 500.000000ms)"]
    for i, e in enumerate(extra):
        rows.append(c.tick(1) + " " + e)
    return "\n".join(rows) + "\n"


def make_runner(saves_dir: Path, flavours: dict | None = None, made_by: dict | None = None):
    """A runner for wp021_runs.run_session(runner=...): writes the session's files and the save."""
    flavours = flavours or {}

    def runner(cmd, s, out: Path) -> int:
        fl = flavours.get(s.id, "ok")
        src = s.start.split(":", 1)[1] if s.start.startswith("load:") else ""
        # the harness keeps the id of the MAKE session that spawned the actors (sMadeBy) through later saves
        origin = (made_by or {}).get(src, ("make-" + src.split("-", 1)[1]) if src else "")
        ul, pap, reason, wrote = user_log(s.id, s.mode, origin, s.save, s.hold, fl)
        out.mkdir(parents=True, exist_ok=True)
        (out / "SkTr_Harness021.user.log").write_text(ul, encoding="utf-8", newline="\n")
        (out / "papyrus.log").write_text(papyrus_text(pap), encoding="utf-8", newline="\n")
        (out / "papyrus-sktr-lines.log").write_text("\n".join(pap) + "\n", encoding="utf-8", newline="\n")
        (out / "overwrite-after.txt").write_text("EMPTY\n", encoding="utf-8", newline="\n")
        done = "SKTR|DONE|" in ul
        (out / "exit.txt").write_text("bat=%s\nrestore_ok=yes\noverwrite_after=EMPTY\nlog_done=%d\nEXIT_REASON=%s\n"
                                      % (" | ".join(a for a in cmd if a.startswith(("coc ", "load "))), 1 if done else 0, reason),
                                      encoding="utf-8", newline="\n")
        if wrote:
            saves_dir.mkdir(parents=True, exist_ok=True)
            (saves_dir / ("%s.sfs" % s.save)).write_bytes(b"fake save " + s.id.encode())
        if reason != "SELF" or not done:
            return 7 if reason.startswith("KILLED") else 1
        return 1 if "|FAIL" in ul else 0
    return runner
