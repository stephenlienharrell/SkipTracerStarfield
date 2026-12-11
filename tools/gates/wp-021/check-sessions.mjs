#!/usr/bin/env node
// leaf-wp-021.2 (bor, evidence files): each WP-021 game session did what its mode needs, read only from the evidence
// wp021_runs.py wrote (tests/gates/WP-021/evidence/ by default). Rules per mode (bor/harness/SkTr_Harness021.psc):
//   every session  in runs.json and not skipped; the harness logged START for this session id and mode, and DONE;
//                  no FAIL line; the game quit by itself after DONE (outcome DONE_SELF); ContentCatalog restored
//                  (exit.txt restore_ok=yes); MO2 overwrite empty; the full Papyrus log copied; the profile lists of
//                  the session match its kind (removed: SkipTracer.esm and SkTr_Proto_WP021.esm not active, their mods
//                  SkipTracer-v0 and SkTr-Proto-WP021 off; present: both active, both mods on; the harness active)
//   MAKE           core-present, proto-present, homeship-given, proto-start, core-running, encounter-live,
//                  aliases-filled PASS; the stand-in logged slot-start, live, spawn-0 and spawn-1 PASS, its alias-probe
//                  facts line and at least two of its heartbeats; SkTr:Debug's heartbeat (a merged SkTr timer) logged; the save was found
//   MAKE_CLEAN     MAKE, plus cleanup-done, cleanup-proto-stopped, cleanup-sktr-quests-stopped, cleanup-actors-gone
//                  PASS, the stand-in's stood-down PASS, and no SkTr:Debug heartbeat line later than 2 s after it
//   KEEP           core-present, proto-present, encounter-still-live, aliases-same, hold-complete PASS; the stand-in's
//                  OnPlayerLoadGame registration fired on the load (SKTR|P021|load)
//   REMOVED        core-absent, proto-absent, core-form-gone, proto-form-gone, hold-complete PASS; both spawned
//                  actors recorded on the load; the save after removal was found
//   RELOAD         as REMOVED without the save
//   --measured     for REMOVED and RELOAD sessions only: the session is a valid measurement, whatever its result.
//                  The removal was real (lists; the harness's core-absent, proto-absent, core-form-gone and
//                  proto-form-gone PASS whenever it logged START), the logs were kept, and the game ended in a
//                  classified way: DONE_SELF (then every rule above applies), CRASH, HANG_KILLED or KILLED_AFTER_DONE
//                  (a crash on the load, before START, counts). A RELOAD session skipped because its removed session
//                  left no save is "unreachable", not missing. A crash or hang is G-15's answer, not a broken run.
//   --profile      instead of sessions: profile-before.txt equals profile-after.txt (the lists and INIs put back)
// Usage: check-sessions.mjs [--evidence DIR] (--session a,b [--measured] | --profile) [--must-flag CODE,...]
// Prints SESSIONS OK <ids> | SESSIONS MEASURED <ids> | PROFILE RESTORED | CONTROL FLAGGED <codes>.
import path from "node:path";
import { existsSync } from "node:fs";
import { parseArgs, finish, finishControl, readText, EVIDENCE, REPO_ROOT } from "./lib.mjs";
import { loadSession, checkOk, stamped } from "./evidence-lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--evidence", "--session", "--must-flag"]);
const SOURCE = { "reload-a": "removed-a", "reload-b": "removed-b", "removed-a": "make-a", "removed-b": "make-b" };
const ENDED = ["DONE_SELF", "CRASH", "HANG_KILLED", "KILLED_AFTER_DONE"];
const evidence = flags["--evidence"] ? path.resolve(REPO_ROOT, flags["--evidence"]) : EVIDENCE;
const findings = [], notes = [];
const add = (code, msg) => findings.push({ code, msg });

const REQUIRED = {
  MAKE: ["core-present", "proto-present", "homeship-given", "proto-start", "core-running", "encounter-live", "aliases-filled"],
  MAKE_CLEAN: ["core-present", "proto-present", "homeship-given", "proto-start", "core-running", "encounter-live", "aliases-filled",
    "cleanup-done", "cleanup-proto-stopped", "cleanup-sktr-quests-stopped", "cleanup-actors-gone"],
  KEEP: ["core-present", "proto-present", "encounter-still-live", "aliases-same", "hold-complete"],
  REMOVED: ["core-absent", "proto-absent", "core-form-gone", "proto-form-gone", "hold-complete"],
  RELOAD: ["core-absent", "proto-absent", "core-form-gone", "proto-form-gone", "hold-complete"],
};

function papyrusLines(s) { return stamped(s.papyrus || "").filter((x) => x.text); }

function checkSession(sid) {
  const s = loadSession(evidence, sid);
  if (!s) return add("E_NOT_RUN", `${sid}: no entry in runs.json`);
  if (s.rec.skipped) return add("E_NOT_RUN", `${sid}: skipped (${s.rec.skipped})`);
  const mode = s.rec.mode;
  const L = s.log;
  if (!L.start || L.start.session !== sid || (L.start.mode || "").toUpperCase() !== mode) add("E_START", `${sid}: no START line for this session in mode ${mode}`);
  if (!L.done) add("E_DONE", `${sid}: no DONE line`);
  const fails = L.checks.filter((c) => !c.ok);
  if (fails.length) add("E_FAILCHECK", `${sid}: FAIL ${fails.map((c) => c.item).join(",")}`);
  if (s.outcome !== "DONE_SELF") add("E_EXIT", `${sid}: outcome ${s.outcome} (exit reason ${s.exit.EXIT_REASON || "missing"})`);
  if (s.exit.restore_ok !== "yes") add("E_RESTORE", `${sid}: ContentCatalog restore_ok=${s.exit.restore_ok}`);
  if (s.overwrite !== "EMPTY") add("E_OVERWRITE", `${sid}: MO2 overwrite after the session: ${s.overwrite || "missing"}`);
  if (!s.papyrus) add("E_PAPYRUS", `${sid}: no papyrus.log copied`);
  const lists = s.rec.lists || {};
  const act = (lists.active_plugins || []).map((p) => p.toLowerCase());
  const mods = (lists.active_mods || []).map((m) => m.toLowerCase());
  const removed = !!s.rec.removed;
  const want = removed ? ["REMOVED", "RELOAD"].includes(mode) : !["REMOVED", "RELOAD"].includes(mode);
  if (!want) add("E_LISTS", `${sid}: mode ${mode} with removed=${removed}`);
  for (const [p, m] of [["skiptracer.esm", "skiptracer-v0"], ["sktr_proto_wp021.esm", "sktr-proto-wp021"]]) {
    if (removed && (act.includes(p) || mods.includes(m))) add("E_LISTS", `${sid}: ${p} or ${m} still on in a removed session`);
    if (!removed && (!act.includes(p) || !mods.includes(m))) add("E_LISTS", `${sid}: ${p} or ${m} not on`);
  }
  if (!act.includes("sktr_harness021.esm")) add("E_LISTS", `${sid}: the harness plugin is not active`);
  if (mods.includes("skiptracer-work")) add("E_LISTS", `${sid}: SkipTracer-work on`);
  for (const item of REQUIRED[mode] || []) if (!checkOk(L, item)) add("E_REQUIRED", `${sid}: ${item} not PASS`);
  const P = papyrusLines(s);
  const pHas = (re) => P.some((x) => re.test(x.text));
  if (mode === "MAKE" || mode === "MAKE_CLEAN") {
    for (const it of ["slot-start", "live", "spawn-0", "spawn-1"]) if (!pHas(new RegExp("^SKTR\\|P021\\|" + it + "\\|PASS\\b", "i"))) add("E_STANDIN", `${sid}: stand-in ${it} not PASS in the Papyrus log`);
    if (!pHas(/^SKTR\|P021\|alias-probe\|/i)) add("E_STANDIN", `${sid}: no stand-in alias-probe line (GetAlias facts, b11 finding)`);
    if (P.filter((x) => /^SKTR\|P021\|hb\|/i.test(x.text)).length < 2) add("E_STANDIN", `${sid}: fewer than two stand-in heartbeats`);
    if (!pHas(/^SKTR\|HB\|/i)) add("E_SKTR_TIMER", `${sid}: no SkTr:Debug heartbeat line (the merged SkTr timer)`);
    if (!s.rec.save_stem) add("E_SAVE", `${sid}: no save found`);
  }
  if (mode === "MAKE_CLEAN") {
    const sd = P.find((x) => /^SKTR\|P021\|stood-down\|PASS\b/i.test(x.text));
    if (!sd) add("E_CLEANUP", `${sid}: the stand-in's stood-down is not PASS`);
    else {
      const late = P.filter((x) => /^SKTR\|HB\|/i.test(x.text) && x.s !== null && x.s > sd.s + 2);
      if (late.length) add("E_HB_AFTER_STOP", `${sid}: ${late.length} SkTr:Debug heartbeat line(s) after the stand-down`);
    }
  }
  if (mode === "KEEP" && !pHas(/^SKTR\|P021\|load\|/i)) add("E_REG_LOAD", `${sid}: the stand-in's load registration did not fire`);
  if (mode === "REMOVED" || mode === "RELOAD") {
    const roles = new Set(L.recs.filter((r) => r.what === "actor" && /(^|\s)tag=load(\s|$)/i.test(r.detail)).map((r) => (/role=([\w-]+)/i.exec(r.detail) || [])[1]));
    if (!roles.has("vanilla-base") || !roles.has("own-base")) add("E_REC", `${sid}: the spawned actors were not both recorded on the load`);
  }
  if (mode === "REMOVED" && !s.rec.save_stem) add("E_SAVE", `${sid}: no save after removal found`);
}

// --measured: a REMOVED or RELOAD session as a measurement (see the header).
function measureSession(sid) {
  const s = loadSession(evidence, sid);
  if (!s) return add("E_NOT_RUN", `${sid}: no entry in runs.json`);
  if (!["REMOVED", "RELOAD"].includes(s.rec.mode)) return add("E_USAGE", `${sid}: --measured is for REMOVED and RELOAD sessions, not ${s.rec.mode}`);
  if (s.rec.skipped) {
    const src = loadSession(evidence, SOURCE[sid]);
    if (s.rec.mode === "RELOAD" && src && !src.rec.skipped && ENDED.includes(src.outcome) && (src.outcome !== "DONE_SELF" || !src.rec.save_stem)) {
      notes.push(`MEASURED ${sid} unreachable: ${SOURCE[sid]} ended ${src.outcome} with no save`);
      return;
    }
    return add("E_NOT_RUN", `${sid}: skipped (${s.rec.skipped})`);
  }
  if (s.outcome === "DONE_SELF") { checkSession(sid); notes.push(`MEASURED ${sid} outcome=DONE_SELF`); return; }
  if (!ENDED.includes(s.outcome)) add("E_EXIT", `${sid}: outcome ${s.outcome} is no measurement`);
  const L = s.log;
  if (L.start && (L.start.session !== sid || (L.start.mode || "").toUpperCase() !== s.rec.mode)) add("E_START", `${sid}: START line of another session or mode`);
  if (L.start) for (const item of ["core-absent", "proto-absent", "core-form-gone", "proto-form-gone"]) if (!checkOk(L, item)) add("E_REQUIRED", `${sid}: ${item} not PASS`);
  if (s.exit.restore_ok !== "yes") add("E_RESTORE", `${sid}: ContentCatalog restore_ok=${s.exit.restore_ok}`);
  if (!s.papyrus) add("E_PAPYRUS", `${sid}: no papyrus.log copied`);
  const act = ((s.rec.lists || {}).active_plugins || []).map((p) => p.toLowerCase());
  const mods = ((s.rec.lists || {}).active_mods || []).map((m) => m.toLowerCase());
  if (!s.rec.removed) add("E_LISTS", `${sid}: not a removed session`);
  for (const [p, m] of [["skiptracer.esm", "skiptracer-v0"], ["sktr_proto_wp021.esm", "sktr-proto-wp021"]])
    if (act.includes(p) || mods.includes(m)) add("E_LISTS", `${sid}: ${p} or ${m} still on in a removed session`);
  if (!act.includes("sktr_harness021.esm")) add("E_LISTS", `${sid}: the harness plugin is not active`);
  notes.push(`MEASURED ${sid} outcome=${s.outcome} start=${L.start ? "yes" : "no"} beats=${L.hbs.length}`);
}

if (flags["--profile"]) {
  const a = path.join(evidence, "profile-before.txt"), b = path.join(evidence, "profile-after.txt");
  if (!existsSync(a) || !existsSync(b)) add("E_PROFILE", "profile-before.txt or profile-after.txt missing");
  else if (readText(a) !== readText(b)) add("E_PROFILE", "the profile's lists or INIs differ after the chain");
} else {
  const ids = (flags["--session"] || "").split(",").filter(Boolean);
  if (!ids.length) add("E_USAGE", "give --session a,b or --profile");
  for (const sid of ids) (flags["--measured"] ? measureSession : checkSession)(sid);
}

if (flags["--must-flag"]) finishControl(new Set(findings.map((f) => f.code)), flags["--must-flag"]);
else finish(findings.map((f) => `${f.code} ${f.msg}`), flags["--profile"] ? "PROFILE RESTORED"
  : `SESSIONS ${flags["--measured"] ? "MEASURED" : "OK"} ${(flags["--session"] || "").split(",").filter(Boolean).join(",")}`, notes);
