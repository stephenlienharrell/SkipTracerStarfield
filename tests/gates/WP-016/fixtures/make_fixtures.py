"""Writes the synthetic WP-016 session logs (cloud fixtures for tools/gates/wp-016). Run from this folder:
    python3 make_fixtures.py
good: every answer Yes (game word case true/false, as the game prints Bools; WP-206 b13);
no:   module AV 0 on the module ship, OnHomeShipSet never fires (poll still sees the change), take-off does not move;
bad:  incomplete (cModAV never spawns, no DONE) and the plain copy kept the marker (controls fail);
cap:  the good log with True/False capitalised (the parser must ignore case)."""

REF = {"vRazor": "[SpaceshipReference <SkTr_Proto016 (FF000D01)>]", "vCamulus": "[SpaceshipReference < (FF000D02)>]",
       "cPlain": "[SpaceshipReference < (FF000D03)>]", "cModAV": "[SpaceshipReference < (FF000D04)>]",
       "cModMantis": "[SpaceshipReference < (FF000D05)>]"}
TAGS = list(REF)


def f(x):
    return "%.6f" % x


def log(kind):
    T, F = ("true", "false")
    L = []
    ts = "[12/20/2026 - 09:00:%02dPM] "
    add = lambda s: L.append(ts % (len(L) % 60) + s)
    add("SKTR|H016|START when=start")
    add("SKTR|H016|ready|p3d=%s waited=%s" % (T, f(2.5)))
    add("SKTR|H016|forms|resolved=10 of=10 missing=")
    add("SKTR|H016|home0|ship=None owned=0")
    prev = "None"
    events = 0
    for i, t in enumerate(TAGS):
        if kind == "bad" and t == "cModAV":
            add("SKTR|H016|spawn|tag=%s ok=%s base_same=%s p3d=%s waited=%s" % (t, F, F, F, f(0)))
            continue
        add("SKTR|H016|spawn|tag=%s ok=%s base_same=%s p3d=%s waited=%s" % (t, T, T, T, f(3.5)))
        mantis = 1.0 if t in ("vRazor", "cModMantis") else 0.0
        if kind == "bad" and t == "cPlain":
            mantis = 1.0
        modav = 1.0 if (t == "cModAV" and kind != "no") else 0.0
        engines = 4
        read = lambda via: add("SKTR|H016|read|tag=%s via=%s mantis=%s modav=%s reg=%s maxspeed=%s weapons=3 engines=%d shields=1 grav=1 reactors=1 razor_base=%s" % (
            t, via, f(mantis), f(modav), f(0), f(150), engines, T if t == "vRazor" else F))
        read("ref")
        fired = kind != "no"
        if fired:
            events += 1
            add("SKTR|H016|event|n=%d ship=%s prev=%s" % (events, REF[t], prev))
        add("SKTR|H016|home|tag=%s owned=%s try=%s is_home=%s event=%s ev_ship=%s ev_prev=%s prev_none=%s poll_changed=%s waited=%s" % (
            t, T, T, T, T if fired else F, T if fired else F, T if fired else F, T if prev == "None" else F, T, f(0.5 if fired else 20)))
        read("home")
        c = mantis >= 1
        add("SKTR|H016|cndf|tag=%s none=%s player=%s" % (t, T if c else F, T if c else F))
        add("SKTR|H016|reg|tag=%s before=%s after=%s restored=%s" % (t, f(0), f(1), f(0)))
        if t == "vRazor":
            add("SKTR|H016|power|tag=vRazor engines=4 p=2,2,1,1, set0=0 restored=2")
            add("SKTR|H016|speed|tag=vRazor phase=landed samples=12 max=%s mean=%s moved=%s landed_after=%s paused=%s" % (f(0), f(0), f(0), T, F))
        if i > 0 and prev != "None":
            add("SKTR|H016|cleanup|tag=%s removed=%s disabled=%s" % (TAGS[i - 1] if not (kind == "bad" and TAGS[i - 1] == "cModAV") else TAGS[i - 2], T, T))
        prev = REF[t]
    add("SKTR|H016|spawn|tag=fly ok=%s base_same=%s p3d=%s waited=%s" % (T, T, T, f(3)))
    add("SKTR|H016|speed|tag=fly phase=landed samples=12 max=%s mean=%s moved=%s landed_after=%s paused=%s" % (f(0.01), f(0.002), f(0.01), T, F))
    tk = 0.2 if kind == "no" else 14.5
    add("SKTR|H016|speed|tag=fly phase=takeoff samples=24 max=%s mean=%s moved=%s landed_after=%s paused=%s" % (f(tk), f(tk / 2), f(tk * 6), T if kind == "no" else F, F))
    add("SKTR|H016|power|tag=fly engines=4 p=2,2,1,1, set0=0 restored=2")
    add("SKTR|H016|cleanup|tag=fly removed=%s disabled=%s" % (T, T))
    add("SKTR|H016|restore|home0=none try=%s is_home=%s kept=cModMantis" % (F, F))
    if kind != "bad":
        add("SKTR|DONE|H016|ships=5 events=%d menus=0" % events)
    text = "\n".join(L) + "\n"
    return text


for kind in ("good", "no", "bad"):
    open("session-%s.user.log" % kind, "w", newline="\n").write(log(kind))
cap = log("good").replace("=true", "=True").replace("=false", "=False")
open("session-good-cap.user.log", "w", newline="\n").write(cap)
print("fixtures written")
