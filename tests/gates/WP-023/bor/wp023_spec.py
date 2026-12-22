"""wp023_spec.py: everything the throwaway plugin needs, generated from tests/gates/WP-023/testset/cutspec.json.

  python tests/gates/WP-023/bor/wp023_spec.py records     -> proto/records/proto023.yaml (records generator spec)
  python tests/gates/WP-023/bor/wp023_spec.py derived     -> proto/patches.json, proto/SkTr_Proto023_Harness.psc,
                                                             proto/voice-files.csv (needs the lock: run the generator's
                                                             plan first; tools/gates/wp-023/check-proto.mjs does both)
  python tests/gates/WP-023/bor/wp023_spec.py check       exit 1 if any committed file differs from what it writes

One INFO per (line, variant) in its own topic (Scene / CustomScene, as the WP-141 H8 INFO that played), all in the
start-game-enabled harness quest SkTr_P023_Harness, each with setStageOnEnd = its own stage, so the harness can show
that a line ran to its end. One templated speaker NPC per voice type (crowd body of the voice's sex); the harness
also calls SetOverrideVoiceType with the line's voice type on the placed actor.

bor b17 (re-run 2) PROVED that a template's Traits carry the template's voice type: with 'Traits' in the NPC's template
flags the CK's FaceFX compiler looked for every response under GenericCrowdMale04 / GenericCrowdFemale04 (the voice
types of the two crowd templates, SF_NPC_Export.tsv), never the NPC's own VTCK; and in game no NPC line was audible
(docs/parts/WP-023/b17-analysis.md: even vanilla files referenced by TROI stayed silent while the player's byte copy
played), consistent with the game also looking in the template's voice folder [Inferred]. So the speaker NPCs no
longer use the template's Traits: their own voice type (VTCK), their sex (the Female flag) and, because Traits also
carries height, a height of 1.0 written by the byte patch (patches.json 'height', NAM6 Height Min / NAM4 Height Max:
the generator writes 0.0 and has no height field) [Inferred: xEdit wbDefinitionsSF1 names NAM6/NAM4].
FormIDs of our records come from the lock (proto/formids.lock.json), vanilla ones from the cut spec (VTYP export).

Every NPC INFO (and the lip control) names its speaker NPC in the INFO's Speaker field (ANAM), so the Creation Kit can
resolve the response's voice type for the FaceFX compiler (bor b16: with no speaker the CK's 'Run FaceFX Compiler'
looked only under GenericMaleEvenToned / GenericFemaleEvenToned) [Inferred until the W2 re-run shows the speaker
folder in the compiler log]. The Global SkTr_P023_G_Mode is written by `wp023_voice.py run` into the deployed plugin's
copy for the session (bor b16: a 'set' after 'coc' in the startup bat never reached the harness).
"""

from __future__ import annotations

import csv
import io
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
WP = HERE.parent
PROTO = HERE / "proto"
CUTSPEC = WP / "testset" / "cutspec.json"
REWRITES = WP / "delivery" / "rewrite-options.json"  # Stephen's wording picks: "chosen" per line (apply_picks)
RECORDS = PROTO / "records" / "proto023.yaml"
LOCK = PROTO / "formids.lock.json"
PATCHES = PROTO / "patches.json"
HARNESS = PROTO / "SkTr_Proto023_Harness.psc"
VOICE_FILES = PROTO / "voice-files.csv"
PLUGIN = "SkTr_Proto_WP023.esm"
MARKER = "00003B:Starfield.esm"  # XMarker STAT, as WP-206 (research/xedit-lookups/2_ms04_full_dump.txt)
RACE = "2BBC09:Starfield.esm"    # HumanCrowdRace (WP-205 P5 evidence; tools/records/examples)
# no "Traits": Traits carry the template's voice type (bor b17), sex and height; the NPC gives its own (see the docstring)
TEMPLATE_ACTORS = ["Stats", "AiData", "AiPackages", "ModelOrAnimation", "Inventory", "DefPackList", "AttackData"]
NPC_HEIGHT = 1.0
GAP_S = 1.5
LABEL_S = 2.0  # b20: the on-screen clip label shows this long before its line
# seconds of game ambience the harness leaves after 'ready' before the first line: measure reads its ambience positive
# control and the detector's null scores from that window (bor b16: 'ready' came 1 s before the first line)
AMBIENCE_S = 8.0
# the sex of each speaker's voice: the FaceFX fallback lip (GenericMale/FemaleEvenToned) must match it
GENERIC_LIP_VT = {"M": "GenericMaleEvenToned", "F": "GenericFemaleEvenToned"}
# Positive control for the CK lip run (acceptance: "a failed file found from the log"): one INFO never played, whose
# staged WAV holds no samples. bor b16 PROVED the FaceFX compiler does not reject it (it compiled a 2.2 KB lip), so the
# control's criterion is now the flat lip: the lip made from silence is the size floor every real lip must clear by
# far (wp023_voice.py lipharvest, check-evidence --step lips), which is how a failed (flat) lip is found.
LIPFAIL = {"line_key": "LIPFAIL_control", "variant": "lipfail", "voice_type": "crimsonfleetmale01", "wem_file": "00239901",
           "text": "Lip generation control line."}


def chosen_option(line: dict):
    """The rewrite option Stephen picked for a line of rewrite-options.json, or None."""
    c = line.get("chosen")
    if not c:
        return None
    o = next((x for x in line["options"] if x["option"] == c), None)
    if o is None:
        raise SystemExit("ERROR: %s: chosen option %r is not among its options" % (line["line_key"], c))
    return o


def apply_picks(s: dict, rewrites: dict | None = None) -> dict:
    """The cut spec with Stephen's picked wordings as the lines' text. testset/cutspec.json stays as the cloud generated
    it; 'fragments' stay the b20 cut, 'text_b20' keeps the old wording, 'picked' the option letter."""
    if rewrites is None:
        rewrites = json.loads(REWRITES.read_text(encoding="utf-8")) if REWRITES.is_file() else {"lines": []}
    by_key = {ln["line_key"]: ln for ln in s["lines"]}
    for line in rewrites["lines"]:
        o = chosen_option(line)
        if o is not None:
            ln = by_key[line["line_key"]]
            ln.update(text_b20=ln["text"], text=o["text"], picked=o["option"], picked_classes=list(o["classes"]))
    return s


def spec() -> dict:
    return apply_picks(json.loads(CUTSPEC.read_text(encoding="utf-8")))


def voice_sex(s: dict) -> dict:
    """voice type -> 'M' or 'F' (the cut spec's speaker sex; the lip control speaks as crimsonfleetmale01)."""
    out = {ln["voice_type"]: ln["sex"] for ln in s["lines"] if ln["kind"] != "PLAYER" and ln.get("sex") in ("M", "F")}
    out.setdefault(LIPFAIL["voice_type"], "M")
    return out


def tag(v: str) -> str:
    return "".join(p.capitalize() for p in re.split(r"[^A-Za-z0-9]+", v) if p)


def npc_edid(vt: str) -> str:
    return "SkTr_P023_Npc_" + tag(vt)


def info_edid(n: int, v: str) -> str:
    return "SkTr_P023_I%02d_%s" % (n, tag(v))


def topic_edid(n: int, v: str) -> str:
    return "SkTr_P023_T%02d_%s" % (n, tag(v))


def stored_fid(ref: str) -> str:
    """'0024EB0F:Starfield.esm' or 'FD00E2DB:SFBGS003.esm' (the export's load-order FormID, Starfield first and
    SFBGS003 in medium slot 00) -> the FormID as our plugin stores it (FID research: 00xxxxxx and FD00xxxx)."""
    fid, plugin = ref.split(":")
    v = int(fid, 16)
    if plugin.lower() == "starfield.esm" and v >> 24 == 0:
        return "%08X" % v
    if plugin.lower() == "sfbgs003.esm" and v >> 16 == 0xFD00:
        return "%08X" % v
    raise ValueError("FormID %s is not a Starfield.esm or SFBGS003.esm form as the export writes it" % ref)


def key_stored(form_key: str) -> str:
    """A Mutagen FormKey of the records spec ('010B2C:Starfield.esm', '0E92:SFBGS003.esm') -> the FormID our plugin
    stores (Starfield.esm 00xxxxxx; SFBGS003.esm, a medium master, FD00xxxx: as the generator wrote VTCK on bor b17)."""
    fid, plugin = form_key.split(":")
    v = int(fid, 16)
    if plugin.lower() == "starfield.esm" and v >> 24 == 0:
        return "%08X" % v
    if plugin.lower() == "sfbgs003.esm" and v <= 0xFFFF:
        return "FD00%04X" % v
    raise ValueError("FormKey %s is not a Starfield.esm or SFBGS003.esm form" % form_key)


def entries(s: dict) -> list:
    """Every (line, variant) INFO in play order: G-26a primaries first (section L), then the reference and player
    variants (section R), then the speaker-model calls (section S) reuse INFOs from L and R."""
    out = []
    for ln in s["lines"]:
        for k, v in enumerate(ln["variants"]):
            out.append({"line": ln, "v": v, "primary": k == 0})
    return out


def yq(v: str) -> str:
    return json.dumps(v, ensure_ascii=False)


def speakers(s: dict) -> list:
    """The first line of each NPC voice type, in cut-spec order: one speaker NPC each."""
    vts = []
    for ln in s["lines"]:
        if ln["kind"] != "PLAYER" and ln["voice_type"] not in [x["voice_type"] for x in vts]:
            vts.append(ln)
    return vts


def records_yaml(s: dict) -> str:
    vts = speakers(s)
    out = [
        "# GENERATED by tests/gates/WP-023/bor/wp023_spec.py records from testset/cutspec.json; never edit by hand.",
        "# Dev-only record spec for SkTr_Proto_WP023.esm (WP-023; MASTER-PLAN section 1.1 rule 4: a throwaway test plugin,",
        "# built only by the records generator with tests/gates/WP-023/bor/proto/records.config.json, deployed only in the",
        "# MO2 mod SkTr-Proto-WP023 for the WP-023 sessions, never committed, never shipped).",
        "# Vanilla FormIDs (never from memory): voice types from research/vanilla-voices/transcripts/raw/SF_VTYP_Export.tsv,",
        "# crowd templates from SF_NPC_Export.tsv (cut spec 'templates'), HumanCrowdRace %s and XMarker %s as WP-205/WP-206." % (RACE, MARKER),
        "masters: [Starfield.esm, SFBGS003.esm]",
        "records:",
        "  - kind: Global",
        "    editorId: SkTr_P023_G_Mode",
        "    value: 7",
        "    notes: harness sections to run, a bit mask (1 lines, 2 references and player, 4 speaker model, 8 ask Continue / Repeat / Stop after each clip); wp023_voice.py run writes the session's mode into the deployed copy",
    ]
    out += [
        "  - kind: Message",
        "    editorId: SkTr_P023_MSG_Next",
        "    name: Voice test",
        "    text: %s" % yq("Clip %.0f has played."),
        "    flags: [MessageBox]",
        "    buttons: [Continue, Repeat, Stop]",
        "    notes: shown after each clip when the mode has bit 8 (a person paces the session); test harness only",
    ]
    for ln in vts:
        t = s["templates"][ln["sex"]]
        out += [
            "  - kind: Npc",
            "    editorId: %s" % npc_edid(ln["voice_type"]),
            "    name: %s" % yq(ln["speaker"]),
            "    race: %s" % yq(RACE),
            "    template: %s" % yq(t["formKey"]),
            "    useTemplateActors: [%s]" % ", ".join(TEMPLATE_ACTORS),
        ] + (["    flags: [Female]"] if ln["sex"] == "F" else []) + [
            "    voice: %s" % yq(ln["vtyp"]["formKey"]),
            "    notes: %s" % yq("speaker for %s (%s); template %s (%s)" % (ln["voice_type"], ln["vtyp"]["cite"], t["edid"], t["cite"])),
        ]
    es = entries(s)
    out += [
        "  - kind: Quest",
        "    editorId: SkTr_P023_Harness",
        "    name: SkTr WP-023 voice harness (dev only)",
        "    flags: [StartGameEnabled]",
        "    priority: 50",
        "    scripts:",
        "      - name: SkTr_Proto023_Harness",
        "        properties:",
        "          - {name: LogName, type: string, value: SkTr_Harness023}",
        "          - {name: Marker, type: object, value: %s}" % yq(MARKER),
        "          - {name: Mode, type: object, value: SkTr_P023_G_Mode}",
        "          - {name: NextMsg, type: object, value: SkTr_P023_MSG_Next}",
        "          - {name: QuitWhenDone, type: bool, value: true}",
        "          - {name: ReadyTimeout, type: float, value: 300.0}",
        "          - {name: SettleSeconds, type: float, value: 10.0}",
        "          - {name: AmbienceSeconds, type: float, value: %.1f}" % AMBIENCE_S,
        "    stages:",
        "      - {index: 0, log: Started}",
    ]
    for k, e in enumerate(es):
        out.append("      - {index: %d, log: %s}" % (10 * (k + 1), yq("%s %s ended" % (e["line"]["line_key"], e["v"]["v"]))))
    out.append("    topics:")
    for k, e in enumerate(es):
        ln, v = e["line"], e["v"]
        wem = int(v["wem_file"], 16)
        speaker = [] if ln["kind"] == "PLAYER" else ["            speaker: %s" % npc_edid(ln["voice_type"])]
        out += [
            "      - editorId: %s" % topic_edid(ln["n"], v["v"]),
            "        category: Scene",
            "        subtype: CustomScene",
            "        subtypeName: CustomScene",
            "        responses:",
            "          - editorId: %s" % info_edid(ln["n"], v["v"]),
        ] + speaker + [
            "            lines:",
            "              - text: %s" % yq(ln["text"] if v["v"] not in ("ref-dnam", "player-ref-dnam") else "[reference] " + ln["text"]),
            "                wemFile: 0x%08X" % wem,
            "            setStageOnEnd: %d" % (10 * (k + 1)),
        ]
    out += [
        "      - editorId: SkTr_P023_T99_LipFail",
        "        category: Scene",
        "        subtype: CustomScene",
        "        subtypeName: CustomScene",
        "        responses:",
        "          - editorId: SkTr_P023_I99_LipFail",
        "            speaker: %s" % npc_edid(LIPFAIL["voice_type"]),
        "            lines:",
        "              - text: %s" % yq(LIPFAIL["text"]),
        "                wemFile: 0x%s" % LIPFAIL["wem_file"].upper(),
    ]
    return "\n".join(out) + "\n"


def load_lock() -> dict:
    if not LOCK.is_file():
        raise SystemExit("ERROR: no %s; run the generator's plan first (tools/gates/wp-023/check-proto.mjs)" % LOCK)
    lock = json.loads(LOCK.read_text(encoding="utf-8"))
    ids = lock.get("ids") or lock.get("formIds") or lock
    out = {}
    for k, v in ids.items():
        if isinstance(v, dict):
            out[k] = int(str(v.get("id") or v.get("formId")), 16)
        elif isinstance(v, str):
            out[k] = int(v, 16)
    return out


def patches(s: dict) -> dict:
    ps = []
    for e in entries(s):
        ln, v = e["line"], e["v"]
        edid = info_edid(ln["n"], v["v"])
        if v.get("dnam"):
            ps.append({"info": edid, "op": "dnam", "target": stored_fid(v["dnam"])})
            if v.get("stripResponses"):
                ps.append({"info": edid, "op": "strip"})
        if v.get("troi"):
            ps.append({"info": edid, "op": "troi", "response": 1, "target": stored_fid(v["troi"])})
    for ln in speakers(s):
        ps.append({"npc": npc_edid(ln["voice_type"]), "op": "height", "value": NPC_HEIGHT,
                   "voice": key_stored(ln["vtyp"]["formKey"]), "female": ln["sex"] == "F"})
    return {"format": "sktr-wp023-patches/2",
            "note": "GENERATED by wp023_spec.py derived. Applied by wp023_voice.py patch (wp023_esm.py) to the generator's "
                    "SkTr_Proto_WP023.esm. 'height' ops set each speaker NPC's NAM6/NAM4 (the generator writes 0.0; the NPC no "
                    "longer takes Traits from its template, bor b17) and verify checks its VTCK, Female flag and template flags. After the SF1Edit read of vanilla shared INFOs (bor step B1), the orchestrator may "
                    "change how a reference variant is written here (for example keep the response with DNAM) before the session.",
            "patches": ps}


def voice_files(s: dict) -> str:
    """One row per voice file the plugin needs: where it comes from and where it goes (loose layout)."""
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerow(["n", "line_key", "variant", "voice_type", "wem_file", "source", "lip", "note"])
    for e in entries(s):
        ln, v = e["line"], e["v"]
        vts = ["playervoicefemale01", "playervoicemale01"] if ln["kind"] == "PLAYER" else [ln["voice_type"]]
        for vt in vts:
            if v.get("dnam") or v.get("troi") or v.get("control"):
                src, lip, note = "none", "none", "reference variant: no file of ours (the vanilla file must play)"
                if v.get("control"):
                    note = "control: " + v["control"]
            elif v.get("encode"):
                src = "master:%s%s" % (ln["line_key"], ("." + v["filter"]) if v.get("filter") else "")
                lip = "vanilla-renamed" if v.get("copyLip") else "ck"
                note = "WAV master -> WwiseConsole" + ("; filter " + v["filter"] if v.get("filter") else "")
            else:
                frag = next((f for f in ln["fragments"] if f["voice_type"] == vt), ln["fragments"][0])
                src, lip, note = "bytecopy:%s" % frag["path"], "vanilla-renamed", "vanilla .wem and .ffxanim copied under our number, no re-encode"
            w.writerow([ln["n"], ln["line_key"], v["v"], vt, v["wem_file"], src, lip, note])
    w.writerow([99, LIPFAIL["line_key"], LIPFAIL["variant"], LIPFAIL["voice_type"], LIPFAIL["wem_file"], "lipfail-wav",
                "ck-fail-expected", "lip-run positive control: an empty WAV; its lip must be flat (the size floor of a failed lip); never played, never converted"])
    return buf.getvalue()


def max_secs(ln: dict, v: dict) -> float:
    d = 0.0
    for f in ln["fragments"]:
        if f.get("end_s") is not None:
            d += f["end_s"] - (f.get("start_s") or 0.0)
        elif f.get("duration_s"):
            d += f["duration_s"]
        else:
            d += 8.0
    if ln["kind"] == "PLAYER":
        d = d / 2.0
    return round(min(30.0, d + 6.0 + (0.5 if v.get("filter") == "PA" else 0.0)), 1)


# what each clip tests, by variant and by speaker-model way (b20: the on-screen labels of the listening session)
TESTS = {"splice": "joined cut", "trim": "trimmed cut", "bytecopy": "vanilla copy", "filtered": "comms effect",
         "ref-dnam": "link test A", "ref-troi": "link test B", "ctl-nopath": "control",
         "player-bytecopy": "your own line", "player-ref-dnam": "your own line, link test A"}
HOWS = (("near", "from behind you"), ("inhead", "in your head"), ("disabled", "in your head, hunter gone"),
        ("pa", "loudspeaker, no actor"), ("selfdisabled", "speaker removed"))
# what to expect: meant silent by design; silent in the last full session (bor b18 measure-lines.json); else voiced
MEANT_SILENT = {"ctl-nopath", "selfdisabled"}
SILENT_B18 = {("Delgado_d10", "ref-troi"), ("Delgado_d10", "ref-dnam"), ("Harrow_p2", "ref-troi"), ("PLAYER_Harrow_p6", "player-ref-dnam"),
              ("Inevitable_i1", "ref-dnam"), ("Inevitable_i1", "ref-troi")}
SILENT_B18_HOWS = {"inhead", "disabled"}


def expect(c: dict) -> str:
    if c["v"] in MEANT_SILENT or c["how"] in MEANT_SILENT:
        return "meant silent"
    if (c["line"]["line_key"], c["v"]) in SILENT_B18 or c["how"] in SILENT_B18_HOWS:
        return "silent last time"
    return "voiced"


def clips(s: dict) -> list:
    """Every clip of a mode 7 session in play order: section, line, variant, way (S only), what it tests."""
    es = entries(s)
    sm = s.get("speakerModel", {})
    out = {"L": [], "R": [], "S": []}
    for e in es:
        ln, v = e["line"], e["v"]
        what = TESTS[v["v"]]
        if v["v"] == "splice" and v.get("filter"):
            what += ", %s effect" % v["filter"]
        row = {"line": ln, "v": v["v"], "how": None, "what": what}
        out["R" if ln["kind"] == "PLAYER" or not e["primary"] else "L"].append(row)
        if ln["kind"] != "PLAYER" and ((ln["line_key"] == sm.get("whole") and v["v"] in sm.get("wholeVariants", ["ref-dnam"])) or
                                       (ln["line_key"] == sm.get("splice") and e["primary"])):
            out["S"] += [dict(row, how=h, what="%s, %s" % ({"splice": "joined cut"}.get(v["v"], TESTS[v["v"]]), w)) for h, w in HOWS]
    return [dict(c, sec=k) for k in "LRS" for c in out[k]]


def clip_label(n: int, total: int, c: dict) -> str:
    who = "You" if c["line"]["kind"] == "PLAYER" else c["line"]["speaker"]
    return "Clip %d/%d: %s - %s (%s)" % (n, total, who, c["what"], expect(c))


def clip_functions(s: dict) -> str:
    cs = clips(s)
    body = ["    If n == %d\n        Return \"%s\"\n    EndIf" % (k + 1, clip_label(k + 1, len(cs), c)) for k, c in enumerate(cs)]
    return "String Function ClipText(Int n)\n" + "\n".join(body) + "\n    Return \"Clip \" + n\nEndFunction\n"


def harness_psc(s: dict, ids: dict) -> str:
    vt_of = {}
    for ln in s["lines"]:
        if ln["kind"] != "PLAYER":
            fk = ln["vtyp"]["formKey"]
            vt_of[ln["voice_type"]] = (int(fk.split(":")[0], 16), fk.split(":")[1])
    es = entries(s)
    calls = {"L": [], "R": [], "S": []}
    sm_whole, sm_splice = s.get("speakerModel", {}).get("whole"), s.get("speakerModel", {}).get("splice")
    for k, e in enumerate(es):
        ln, v = e["line"], e["v"]
        t, i = ids[topic_edid(ln["n"], v["v"])], ids[info_edid(ln["n"], v["v"])]
        stage = 10 * (k + 1)
        if ln["kind"] == "PLAYER":
            args = '0x%X, 0x%X, %d, "%s", "%s", "%s", 0, "", 0, %.1f' % (t, i, stage, ln["line_key"], v["v"], v["wem_file"], max_secs(ln, v))
            calls["R"].append("    PlayerLine(%s)" % args)
            continue
        vid, vplug = vt_of[ln["voice_type"]]
        npc = ids[npc_edid(ln["voice_type"])]
        args = '0x%X, 0x%X, %d, "%s", "%s", "%s", 0x%X, "%s", 0x%X, %.1f' % (t, i, stage, ln["line_key"], v["v"], v["wem_file"], vid, vplug, npc, max_secs(ln, v))
        calls["L" if e["primary"] else "R"].append("    NpcLine(%s)" % args)
        whole_vs = s.get("speakerModel", {}).get("wholeVariants", ["ref-dnam"])
        sm = (ln["line_key"] == sm_whole and v["v"] in whole_vs) or (ln["line_key"] == sm_splice and e["primary"])
        if sm:
            calls["S"].append("    SpeakerModel(%s)" % args)
    sub = lambda name, key: "\n".join(["Function %s()" % name] + (calls[key] or ["    ; none"]) + ["EndFunction", ""])
    head = HARNESS_HEAD.replace("@PLUGIN@", PLUGIN).replace("@GAP@", "%.1f" % GAP_S).replace("@LABEL@", "%.1f" % LABEL_S)
    first = {k: [c["sec"] for c in clips(s)].index(k) for k in "LRS"}
    for k in "LRS":
        head = head.replace("@FIRST_%s@" % k, str(first[k]))
    return head + "\n" + clip_functions(s) + "\n" + sub("RunLines", "L") + "\n" + sub("RunRefs", "R") + "\n" + sub("RunSpeaker", "S")


HARNESS_HEAD = r'''ScriptName SkTr_Proto023_Harness extends Quest
{GENERATED by tests/gates/WP-023/bor/wp023_spec.py derived from testset/cutspec.json and proto/formids.lock.json;
never edit by hand. Dev-only test driver for WP-023 (G-26a/b/c, G-38). Never shipped: it lives in
tests/gates/WP-023/bor/proto/, not scripts/Source/, so tools/build.ps1 never compiles or packs it; its quest is in the
throwaway plugin SkTr_Proto_WP023.esm that only the WP-023 sessions enable. Vanilla script types only.

On the first load of a session it waits for the player's 3D and SettleSeconds more, logs 'ready', waits AmbienceSeconds
with nothing said (the shell's ambience window: its positive control and the detector's null scores), logs 'ambience',
then runs the sections the global Mode selects (written into the session's plugin copy by wp023_voice.py run) (bit 1 lines: every test line's first variant in order, G-26a; bit 2 references and player lines, G-26b,
G-26c; bit 4 speaker model, G-38; bit 8 a person paces it: a message box with Continue, Repeat and Stop after each clip). Each line: a speaker actor of the line's voice type is placed 2 m in front of the
player (one per voice type, reused), SetOverrideVoiceType sets the line's voice type, the actor Says the line's topic
to the player, and the harness waits until IsTalking goes true and back to false (or the line's limit). It logs facts
only (the shell measures sound and takes captures from these lines; tools/gates/wp-023/check-evidence.mjs decides):
  SKTR|P023|START mode=<n>
  SKTR|P023|ready|p3d=<bool> waited=<s> mode=<n>
  SKTR|P023|ambience|secs=<s>
  SKTR|P023|line|sec=<L|R|S> key=<line key> v=<variant> wem=<hex> stage=<n> speaker=<ref> vt=<voice type> how=<call> [sex=<0|1> dist=<units> for an NPC line]
  SKTR|P023|said|sec=<..> key=<..> v=<..> talked=<bool> secs=<s> said=<HasBeenSaid> ended=<GetStageDone>
  SKTR|DONE|P023|lines=<n>
then, with QuitWhenDone, Debug.QuitGame (WP-205 P2). Times come from the user log's own [hh:mm:ss] stamps.}

String Property LogName = "SkTr_Harness023" Auto Const
Form Property Marker Auto Const
{vanilla XMarker STAT 00003B:Starfield.esm: the 'PA with no actor' source and the far-away anchor}
GlobalVariable Property Mode Auto Const
Message Property NextMsg Auto Const
{Continue (0), Repeat (1), Stop (2)}
Bool Property QuitWhenDone = True Auto Const
Float Property ReadyTimeout = 300.0 Auto Const
Float Property SettleSeconds = 10.0 Auto Const
Float Property AmbienceSeconds = 8.0 Auto Const

String Property PluginName = "@PLUGIN@" AutoReadOnly
Float Property GapSeconds = @GAP@ AutoReadOnly
Float Property LabelSeconds = @LABEL@ AutoReadOnly

Actor[] speakers
Int[] speakerIds
Int lineCount = 0
Int clip = 0
Bool ask = false
Bool stopped = false
String section = "L"

Function Log(String s)
    Debug.TraceUser(LogName, s)
    Debug.Trace("SkTr_Harness023 " + s)
EndFunction

; the clip's number and what it tests, on screen before the clip (test harness only)
Function Announce()
    Debug.Notification(ClipText(clip))
    Utility.Wait(LabelSeconds)
EndFunction

; after a clip: true = play it again. Without mode bit 8 nobody is asked and the session runs on by itself
Bool Function Again()
    If !ask
        Return false
    EndIf
    Int b = NextMsg.Show(clip as Float)
    Log("SKTR|P023|choice|clip=" + clip + " button=" + b)
    If b < 0
        ; the box did not open: keep a pause so that clips stay apart
        Utility.Wait(6.0)
    EndIf
    stopped = (b == 2)
    Return b == 1
EndFunction

Actor Function Speaker(Int aiNpcId)
    Int k = speakerIds.Find(aiNpcId)
    If k >= 0 && speakers[k] != None && !speakers[k].IsDisabled()
        Return speakers[k]
    EndIf
    ActorBase npc = Game.GetFormFromFile(aiNpcId, PluginName) as ActorBase
    If npc == None
        Return None
    EndIf
    Actor p = Game.GetPlayer()
    Actor a = p.PlaceActorAtMe(npc)
    Float w = 0.0
    While a != None && !a.Is3DLoaded() && w < 30.0
        Utility.Wait(0.5)
        w += 0.5
    EndWhile
    If k >= 0
        speakers[k] = a
    Else
        speakers.Add(a)
        speakerIds.Add(aiNpcId)
    EndIf
    Return a
EndFunction

Function Face(Actor a, Float afDist)
    Actor p = Game.GetPlayer()
    Float ang = p.GetAngleZ()
    a.MoveTo(p, Math.Sin(ang) * afDist, Math.Cos(ang) * afDist, 0.0, false)
    a.SetAngle(0.0, 0.0, ang + 180.0)
EndFunction

Function WaitTalk(ObjectReference akTalker, Float afMax, String asKey, String asVariant, Int aiInfoId, Int aiStage)
    Float t = 0.0
    Bool talked = false
    Actor at = akTalker as Actor
    If at == None
        ; a marker cannot report talking: wait the line's whole limit (the shell measures the sound)
        Utility.Wait(afMax)
        t = afMax
    Else
        While t < 2.0 && !at.IsTalking()
            Utility.Wait(0.1)
            t += 0.1
        EndWhile
        If at.IsTalking()
            talked = true
        EndIf
        While t < afMax && at.IsTalking()
            Utility.Wait(0.1)
            t += 0.1
        EndWhile
    EndIf
    TopicInfo inf = Game.GetFormFromFile(aiInfoId, PluginName) as TopicInfo
    Bool said = false
    If inf
        said = inf.HasBeenSaid()
    EndIf
    Log("SKTR|P023|said|sec=" + section + " key=" + asKey + " v=" + asVariant + " talked=" + talked + " secs=" + t + " said=" + said + " ended=" + GetStageDone(aiStage))
    lineCount += 1
    Utility.Wait(GapSeconds)
EndFunction

Function NpcLine(Int aiTopicId, Int aiInfoId, Int aiStage, String asKey, String asVariant, String asWem, Int aiVtId, String asVtPlugin, Int aiNpcId, Float afMax)
    If stopped
        Return
    EndIf
    clip += 1
    Topic tp = Game.GetFormFromFile(aiTopicId, PluginName) as Topic
    VoiceType vt = Game.GetFormFromFile(aiVtId, asVtPlugin) as VoiceType
    Actor a = Speaker(aiNpcId)
    If tp == None || a == None || vt == None
        Log("SKTR|P023|line|sec=" + section + " key=" + asKey + " v=" + asVariant + " wem=" + asWem + " stage=" + aiStage + " speaker=" + a + " vt=" + vt + " how=missing topic=" + tp)
        Return
    EndIf
    a.SetOverrideVoiceType(vt)
    Face(a, 2.0)
    Bool more = true
    While more
        Announce()
        Log("SKTR|P023|line|sec=" + section + " key=" + asKey + " v=" + asVariant + " wem=" + asWem + " stage=" + aiStage + " speaker=" + a + " vt=" + a.GetVoiceType() + " how=say sex=" + a.GetLeveledActorBase().GetSex() + " dist=" + a.GetDistance(Game.GetPlayer()))
        a.Say(tp, None, false, Game.GetPlayer())
        WaitTalk(a, afMax, asKey, asVariant, aiInfoId, aiStage)
        more = Again()
    EndWhile
    ; one speaker at a time: nobody else is left standing in front of the player to talk over the next clip (b20)
    a.Disable()
    a.Delete()
EndFunction

Function PlayerLine(Int aiTopicId, Int aiInfoId, Int aiStage, String asKey, String asVariant, String asWem, Int aiVtId, String asVtPlugin, Int aiNpcId, Float afMax)
    If stopped
        Return
    EndIf
    clip += 1
    Topic tp = Game.GetFormFromFile(aiTopicId, PluginName) as Topic
    Actor p = Game.GetPlayer()
    Bool more = true
    While more
        Announce()
        Log("SKTR|P023|line|sec=" + section + " key=" + asKey + " v=" + asVariant + " wem=" + asWem + " stage=" + aiStage + " speaker=" + p + " vt=" + p.GetVoiceType() + " how=playersay sex=" + p.GetLeveledActorBase().GetSex())
        If tp
            p.Say(tp, None, false, None)
        EndIf
        WaitTalk(p, afMax, asKey, asVariant, aiInfoId, aiStage)
        more = Again()
    EndWhile
EndFunction

; G-38: the same line through each remote source. near = speaker 3 m behind the player; inhead = the speaker 150 m
; away, Say with abSpeakInPlayersHead; disabled = the speaker disabled, then a fresh speaker far away says it in the
; player's head (after-escape); pa = an XMarker at the player says it as the far speaker (no actor at the source);
; selfdisabled = control: the disabled actor itself is asked to say it (expected silent).
Function SpeakerModel(Int aiTopicId, Int aiInfoId, Int aiStage, String asKey, String asVariant, String asWem, Int aiVtId, String asVtPlugin, Int aiNpcId, Float afMax)
    Topic tp = Game.GetFormFromFile(aiTopicId, PluginName) as Topic
    VoiceType vt = Game.GetFormFromFile(aiVtId, asVtPlugin) as VoiceType
    ActorBase npc = Game.GetFormFromFile(aiNpcId, PluginName) as ActorBase
    Actor p = Game.GetPlayer()
    If tp == None || vt == None || npc == None
        Log("SKTR|P023|line|sec=S key=" + asKey + " v=" + asVariant + " wem=" + asWem + " stage=" + aiStage + " speaker=None vt=" + vt + " how=missing")
        Return
    EndIf
    String[] hows = new String[5]
    hows[0] = "near"
    hows[1] = "inhead"
    hows[2] = "disabled"
    hows[3] = "pa"
    hows[4] = "selfdisabled"
    Int k = 0
    While k < hows.Length && !stopped
        clip += 1
        Actor a = p.PlaceActorAtMe(npc)
        Float w = 0.0
        While !a.Is3DLoaded() && w < 30.0
            Utility.Wait(0.5)
            w += 0.5
        EndWhile
        a.SetOverrideVoiceType(vt)
        ObjectReference talker = a
        Actor speakAs = None
        Bool inHead = false
        If hows[k] == "near"
            Face(a, -3.0)
        ElseIf hows[k] == "inhead"
            Face(a, 150.0)
            inHead = true
        ElseIf hows[k] == "disabled"
            Actor hunter = p.PlaceActorAtMe(npc)
            hunter.Disable()
            Face(a, 150.0)
            inHead = true
            Log("SKTR|P023|disabled|hunter=" + hunter + " isdisabled=" + hunter.IsDisabled())
        ElseIf hows[k] == "pa"
            Face(a, 150.0)
            talker = p.PlaceAtMe(Marker)
            speakAs = a
        ElseIf hows[k] == "selfdisabled"
            a.Disable()
        EndIf
        Bool more = true
        While more
            Announce()
            Log("SKTR|P023|line|sec=S key=" + asKey + " v=" + asVariant + " wem=" + asWem + " stage=" + aiStage + " speaker=" + a + " vt=" + a.GetVoiceType() + " how=" + hows[k] + " talker=" + talker + " dist=" + a.GetDistance(p))
            talker.Say(tp, speakAs, inHead, p)
            WaitTalk(talker, afMax, asKey, asVariant + "/" + hows[k], aiInfoId, aiStage)
            more = Again()
        EndWhile
        If talker != a
            talker.Delete()
        EndIf
        a.Disable()
        a.Delete()
        k += 1
    EndWhile
EndFunction

Event OnQuestInit()
    speakers = new Actor[0]
    speakerIds = new Int[0]
    Debug.OpenUserLog(LogName)
    Int m = Mode.GetValueInt()
    Log("SKTR|P023|START mode=" + m)
    Actor p = Game.GetPlayer()
    Float waited = 0.0
    While !p.Is3DLoaded() && waited < ReadyTimeout
        Utility.Wait(0.5)
        waited += 0.5
    EndWhile
    Utility.Wait(SettleSeconds)
    m = Mode.GetValueInt()
    ask = (m / 8) % 2 == 1
    Log("SKTR|P023|ready|p3d=" + p.Is3DLoaded() + " waited=" + waited + " mode=" + m)
    Utility.Wait(AmbienceSeconds)
    Log("SKTR|P023|ambience|secs=" + AmbienceSeconds)
    If m % 2 == 1
        section = "L"
        clip = @FIRST_L@
        RunLines()
    EndIf
    If (m / 2) % 2 == 1
        section = "R"
        clip = @FIRST_R@
        RunRefs()
    EndIf
    If (m / 4) % 2 == 1
        section = "S"
        clip = @FIRST_S@
        RunSpeaker()
    EndIf
    Log("SKTR|DONE|P023|lines=" + lineCount)
    If QuitWhenDone
        Utility.Wait(5.0)
        Debug.QuitGame()
    EndIf
EndEvent
'''


def write_or_check(path: Path, text: str, check: bool, stale: list) -> None:
    if check:
        if not path.is_file() or path.read_text(encoding="utf-8").replace("\r\n", "\n") != text:
            stale.append(str(path.relative_to(WP)))
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8", newline="\n")


def main(argv=None) -> int:
    argv = sys.argv[1:] if argv is None else argv
    cmd = argv[0] if argv else ""
    s = spec()
    stale: list = []
    if cmd in ("records", "check"):
        write_or_check(RECORDS, records_yaml(s), cmd == "check", stale)
    if cmd in ("derived", "check"):
        ids = load_lock()
        write_or_check(PATCHES, json.dumps(patches(s), indent=1) + "\n", cmd == "check", stale)
        write_or_check(HARNESS, harness_psc(s, ids), cmd == "check", stale)
        write_or_check(VOICE_FILES, voice_files(s), cmd == "check", stale)
    if cmd not in ("records", "derived", "check"):
        print(__doc__)
        return 2
    if stale:
        for f in stale:
            print("STALE %s (run wp023_spec.py records and derived)" % f)
        return 1
    print("SPEC %s OK" % cmd.upper())
    return 0


if __name__ == "__main__":
    sys.exit(main())
