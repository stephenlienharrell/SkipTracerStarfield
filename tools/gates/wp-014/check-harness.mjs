#!/usr/bin/env node
// WP-014 leaf-wp-014.1: static rules of the prototype scripts (SkTr_Proto014.psc driver, SkTr_Proto014Core.psc lock
// owner), read from the code with comments and doc comments masked (tools/gates/wp-005/lib.mjs papyrusLines).
//   (default)   -> "HARNESS STATIC OK rules=<n> reads=<n>"
//   --controls  every committed edit of fixtures/harness-controls.json is flagged with its code; a comment edit passes
//               -> "HARNESS CONTROLS OK clean=pass flagged=<n>/<n>"
// Rules (codes):
//   H_LOCK_OWNER     InputEnableLayer.Create() once, only in the lock owner's LockControls, only when no layer is held;
//                    the driver never names InputEnableLayer (F-40: one input layer owned by the core)
//   H_LOCK_LOAD      the owner registers OnPlayerLoadGame in OnQuestInit, and its load handler releases the lock when
//                    no capture is live (and only then) before it hands over to the driver
//   H_LOCK_SHUTDOWN  the shutdown routine's first action is the release of the lock (F-72)
//   H_IMMUNE         the player's bleedout and threshold handlers set the player ghost before they mark the defeat, and
//                    never wait (the immune window starts in the event itself)
//   H_ALIAS_A        the player is forced into PlayerEssential only when a trial is armed, and the alias is cleared by
//                    the capture and by a trial with no defeat (Essential only during a live strike, method A)
//   H_B_EVENT        method B is the engine threshold event: registered only for method B, unregistered on disarm;
//                    no timer anywhere in the driver (no polling of health)
//   H_TRANSPORT      the capture's order: fade out staying faded; hostiles removed, gear to the chest and health reset
//                    before the MoveTo the brig marker; the alias cleared before the fade in; immunity off after the fade
//                    in; the lock released after immunity is off
//   H_HUNTER         the hunter's bleedout handler sets it ghost and stops its combat; it leaves by Disable(True); no
//                    SetEssential call on actors in the driver (the alias flag is the mechanism under test)
//   H_NO_KILL        no Kill, KillEssential or god-mode call (plan/03 section 8.5: a defeat line uses none)
//   H_TEXT           no Debug.Notification or MessageBox, no failing-word literal, the DONE line as the runner expects
//   H_READS          every line kind and field the session checker reads is printed by one of the scripts
//   H_IDS            GetFormFromFile only with properties or the named XMarkerHeading constant (no literal FormIDs)
//   H_ACTOR_VARS     no script-level Actor variable in either script (actors live in aliases)
//   H_LOG            Line() writes the user log and the Papyrus log
//   H_DOC            each doc comment is at most 4096 characters (the cloud checker's compiler fails above that)
//   H_DESIGN         every line kind a script prints is listed in docs/parts/WP-014/capture-design.md "Log lines"
//                    (the driver's doc comment points there for the line list)
import path from "node:path";
import { fromRoot, readText, papyrusLines, has, finish, loadJson, FIXTURES, DRIVER_PSC, CORE_PSC } from "./lib.mjs";
import { READS } from "./check-session.mjs";

const DESIGN = readText(fromRoot("docs", "parts", "WP-014", "capture-design.md")).replace(/\r\n/g, "\n");
const LOG_LINES = (DESIGN.split("\n## Log lines")[1] || "").split("\n## ")[0];

const RULES = ["H_LOCK_OWNER", "H_LOCK_LOAD", "H_LOCK_SHUTDOWN", "H_IMMUNE", "H_ALIAS_A", "H_B_EVENT", "H_TRANSPORT", "H_HUNTER", "H_NO_KILL", "H_TEXT", "H_READS", "H_IDS", "H_ACTOR_VARS", "H_LOG", "H_DOC", "H_DESIGN"];

// The code lines of one Function/Event block, comments masked. name: "Function X" / "Event X" prefix match.
function block(text, head) {
  const lines = papyrusLines(text);
  const i = lines.findIndex((l) => new RegExp("^\\s*(\\w+\\s+)?" + head.replace(/[.()]/g, "\\$&") + "\\b", "i").test(l.code));
  if (i < 0) return null;
  const out = [];
  for (let j = i; j < lines.length; j++) { out.push(lines[j].code); if (/^\s*End(Function|Event)\b/i.test(lines[j].code)) break; }
  return out;
}
const idx = (b, re) => (b ? b.findIndex((l) => re.test(l)) : -1);
const code = (text) => papyrusLines(text).map((l) => l.code).join("\n");
const docs = (text) => [...text.matchAll(/\{([^}]*)\}/g)].map((m) => m[1]);

export function judgeScripts(driver, core) {
  const f = [];
  const flag = (c, t) => f.push([c, t]);
  const dc = code(driver), cc = code(core);
  // H_LOCK_OWNER
  const creates = (dc.match(/InputEnableLayer\.Create\(\)/g) || []).length + (cc.match(/InputEnableLayer\.Create\(\)/g) || []).length;
  const lock = block(core, "Function LockControls");
  if (creates !== 1 || !lock || idx(lock, /InputEnableLayer\.Create\(\)/) < 0) flag("H_LOCK_OWNER", `InputEnableLayer.Create() ${creates} time(s), want once in the owner's LockControls`);
  else if (idx(lock, /If\s+CaptureLayer\s*==\s*None/i) < 0 || idx(lock, /If\s+CaptureLayer\s*==\s*None/i) > idx(lock, /InputEnableLayer\.Create/)) flag("H_LOCK_OWNER", "LockControls creates a layer without checking that none is held");
  if (/InputEnableLayer/.test(dc)) flag("H_LOCK_OWNER", "the driver names InputEnableLayer (only the owner holds the layer)");
  // H_LOCK_LOAD
  const init = block(core, "Event OnQuestInit");
  if (!init || idx(init, /RegisterForRemoteEvent\(\s*Game\.GetPlayer\(\)\s*,\s*"OnPlayerLoadGame"\s*\)/) < 0) flag("H_LOCK_LOAD", "OnQuestInit does not register the player's OnPlayerLoadGame");
  const load = block(core, "Event Actor.OnPlayerLoadGame");
  if (!load) flag("H_LOCK_LOAD", "no OnPlayerLoadGame handler");
  else {
    const iIf = idx(load, /^\s*If\s+!bCaptureLive\s*$/i), iUn = idx(load, /UnlockControls\("load"\)/), iH = idx(load, /AfterLoad\(/);
    if (iIf < 0 || iUn !== iIf + 1) flag("H_LOCK_LOAD", "the load handler does not release the lock exactly when no capture is live");
    if (iH >= 0 && iUn > iH) flag("H_LOCK_LOAD", "the load handler hands over before it releases a stale lock");
  }
  // H_LOCK_SHUTDOWN
  const sd = block(core, "Function Shutdown");
  if (!sd) flag("H_LOCK_SHUTDOWN", "no Shutdown routine");
  else {
    const acts = sd.slice(1).filter((l) => /\S/.test(l) && !/^\s*Line\(/.test(l) && !/^\s*End/i.test(l));
    if (!acts.length || !/UnlockControls\("shutdown"\)/.test(acts[0])) flag("H_LOCK_SHUTDOWN", `the shutdown routine's first action is "${acts[0] ? acts[0].trim() : "none"}", not the lock release`);
  }
  // H_IMMUNE
  const bl = block(driver, "Event Actor.OnEnterBleedout");
  const th = block(driver, "Event OnActorValueLessThan");
  for (const [name, b, defeatRe] of [["OnEnterBleedout", bl, /bDefeat\s*=\s*True/], ["OnActorValueLessThan", th, /bDefeat\s*=\s*True/]]) {
    if (!b) { flag("H_IMMUNE", `no ${name} handler`); continue; }
    const g = idx(b, /\.SetGhost\(True\)/), d = idx(b, defeatRe);
    if (g < 0 || d < 0 || g > d) flag("H_IMMUNE", `${name} does not set the player ghost before it marks the defeat`);
    if (idx(b, /Utility\.Wait/) >= 0) flag("H_IMMUNE", `${name} waits`);
  }
  // H_ALIAS_A
  const arm = block(driver, "Function Arm"), fin = block(driver, "Function FinishCapture"), tr = block(driver, "Function Trial");
  if (!arm || idx(arm, /Slot\(ALIAS_PLAYER\)\.ForceRefTo\(p\)/) < 0) flag("H_ALIAS_A", "Arm does not fill PlayerEssential");
  const forces = (dc.match(/Slot\(ALIAS_PLAYER\)\.ForceRefTo\(/g) || []).length;
  const allowedForces = (block(driver, "Function RunRows") || []).concat(block(driver, "Function RunYield") || []).concat(arm || []).join("\n").match(/Slot\(ALIAS_PLAYER\)\.ForceRefTo\(/g) || [];
  if (forces !== allowedForces.length) flag("H_ALIAS_A", "PlayerEssential is filled outside Arm and the yield/shutdown setups");
  if (!fin || idx(fin, /Slot\(ALIAS_PLAYER\)\.Clear\(\)/) < 0) flag("H_ALIAS_A", "the capture does not clear PlayerEssential");
  if (!tr || tr.filter((l) => /Slot\(ALIAS_PLAYER\)\.Clear\(\)/.test(l)).length < 1) flag("H_ALIAS_A", "a trial with no defeat does not clear PlayerEssential");
  // H_B_EVENT
  if (!arm || idx(arm, /If\s+asMethod\s*==\s*"B"/) < 0 || idx(arm, /RegisterForActorValueLessThanEvent\(/) < idx(arm, /If\s+asMethod\s*==\s*"B"/)) flag("H_B_EVENT", "the threshold event is not registered only for method B");
  const dis = block(driver, "Function Disarm");
  if (!dis || idx(dis, /UnregisterForActorValueLessThanEvent\(/) < 0) flag("H_B_EVENT", "Disarm does not unregister the threshold event");
  if (/\bStartTimer\b|\bEvent\s+OnTimer\b/i.test(dc)) flag("H_B_EVENT", "the driver uses a timer (polling)");
  // H_TRANSPORT
  const sc = block(driver, "Function StartCapture");
  if (!sc || idx(sc, /Game\.FadeOutGame\(True,\s*True,\s*[^,]+,\s*FadeSeconds,\s*True\)/) < 0) flag("H_TRANSPORT", "StartCapture does not fade out and stay faded");
  if (!fin) flag("H_TRANSPORT", "no FinishCapture");
  else {
    const iClean = idx(fin, /CleanHostiles\(\)/), iGear = idx(fin, /RemoveAllItems\(GearChest/), iHp = idx(fin, /ResetHealthAndLimbs\(\)/), iMove = idx(fin, /\.MoveTo\(BrigMarker\)/);
    const iClear = idx(fin, /Slot\(ALIAS_PLAYER\)\.Clear\(\)/), iIn = idx(fin, /Game\.FadeOutGame\(False/), iGhost = idx(fin, /\.SetGhost\(False\)/), iUn = idx(fin, /UnlockControls\(/);
    const order = [["hostiles removed", iClean], ["gear moved", iGear], ["health reset", iHp]];
    for (const [w, i] of order) if (i < 0 || i > iMove) flag("H_TRANSPORT", `${w} not before the MoveTo the brig marker`);
    if (iMove < 0) flag("H_TRANSPORT", "no MoveTo the brig marker");
    if (iClear < 0 || iIn < 0 || iClear > iIn) flag("H_TRANSPORT", "the alias is not cleared before the fade in");
    if (iGhost < 0 || iGhost < iIn) flag("H_TRANSPORT", "immunity ends before the fade in");
    if (iUn < 0 || iUn < iGhost) flag("H_TRANSPORT", "the lock is released before immunity ends");
  }
  // H_HUNTER
  if (!bl) flag("H_HUNTER", "no bleedout handler");
  else {
    const iH = idx(bl, /ElseIf\s+akSender\s*==\s*SlotActor\(ALIAS_HUNTER\)/);
    const tail = iH >= 0 ? bl.slice(iH) : [];
    if (iH < 0 || idx(tail, /SetGhost\(True\)/) < 0 || idx(tail, /StopCombat\(\)/) < 0) flag("H_HUNTER", "the hunter's bleedout handler does not set it ghost and stop its combat");
  }
  const ht = block(driver, "Function HunterTrial");
  if (!ht || idx(ht, /\bh\.Disable\(True\)/) < 0) flag("H_HUNTER", "the hunter does not leave by a fade (Disable(True))");
  if (/\.SetEssential\(/.test(dc.replace(/ship\.SetEssential\(/g, ""))) flag("H_HUNTER", "the driver calls SetEssential on an actor");
  // H_NO_KILL
  if (/\.Kill\(|KillEssential|SetGodMode|ToggleGodMode/i.test(dc + cc)) flag("H_NO_KILL", "a kill or god-mode call");
  // H_TEXT
  if (/Debug\.Notification|Debug\.MessageBox|\.Show\(/.test(dc + cc)) flag("H_TEXT", "player text outside the logs");
  if (/\bFAIL\b/.test(driver + core)) flag("H_TEXT", "the failing word is in a script");
  if (!/"SKTR\|DONE\|H014\|plan="/.test(driver)) flag("H_TEXT", "the DONE line changed");
  // H_READS: per kind, the fields must be printed by a Line(...) statement of that kind
  const stmts = (driver + "\n" + core).split(/\r?\n/).filter((l) => /\bLine\(\s*"SKTR\|/.test(l));
  let reads = 0;
  for (const [kind, fields] of Object.entries(READS)) {
    const kre = kind === "DONE" ? /"SKTR\|DONE\|H014\|/ : kind === "START" ? /"SKTR\|H014\|START / : new RegExp('"SKTR\\|H014\\|' + kind + "\\|");
    const mine = stmts.filter((l) => kre.test(l)).map((l) => (l.match(/"[^"\n]*"/g) || []).join(" "));
    if (!mine.length) { flag("H_READS", `no script prints SKTR|H014|${kind}`); continue; }
    for (const fld of fields) { reads += 1; if (!mine.some((t) => new RegExp(`["| ]${fld}=`).test(t))) flag("H_READS", `no ${kind} line prints the field ${fld}=`); }
  }
  // H_IDS
  for (const m of (dc + "\n" + cc).matchAll(/GetFormFromFile\(\s*([^,]+),/g)) if (/^\s*(0x[0-9a-f]+|\d+)\s*$/i.test(m[1])) flag("H_IDS", `GetFormFromFile with a literal FormID ${m[1].trim()}`);
  // H_ACTOR_VARS
  for (const [name, t] of [["driver", driver], ["core", core]]) {
    let depth = 0;
    for (const l of papyrusLines(t)) {
      if (/^\s*((\w+(\[\])?\s+)?Function|Event)\b/i.test(l.code) && !/\bNative\b/i.test(l.code)) depth = 1;
      else if (/^\s*End(Function|Event)\b/i.test(l.code)) depth = 0;
      else if (depth === 0 && /^\s*Actor(\[\])?\s+\w+\s*(=.*)?$/i.test(l.code)) flag("H_ACTOR_VARS", `${name} holds a script-level Actor variable: ${l.code.trim()}`);
    }
  }
  // H_LOG
  for (const [name, t] of [["driver", driver], ["core", core]]) {
    const lb = block(t, "Function Line");
    if (!lb || idx(lb, /Debug\.TraceUser\(LogName/) < 0 || idx(lb, /Debug\.Trace\(/) < 0) flag("H_LOG", `${name} Line() does not write both logs`);
  }
  // H_DOC
  for (const [name, t] of [["driver", driver], ["core", core]]) for (const d of docs(t)) if (d.length > 4096) flag("H_DOC", `${name} has a doc comment of ${d.length} characters`);
  // H_DESIGN
  if (!LOG_LINES) flag("H_DESIGN", "capture-design.md has no Log lines section");
  for (const l of stmts) {
    const m = l.match(/"SKTR\|(?:DONE\|H014\||H014\|(START)\b|H014\|(\w+)\|)/);
    if (!m) continue;
    const kind = m[1] || m[2] || "DONE";
    const shown = kind === "START" || kind === "DONE" ? "`" + kind + "`" : "`" + kind + "|`";
    if (!LOG_LINES.includes(shown)) flag("H_DESIGN", `the line kind ${kind} is not in capture-design.md "Log lines"`);
  }
  return { findings: f, reads };
}

function main() {
  // .psc is checked out CRLF (.gitattributes); the control finds are written with LF (wave-2 integration: they failed in
  // every fresh checkout), so judge the LF form.
  const lf = (t) => t.replace(/\r\n/g, "\n");
  const driver = lf(readText(fromRoot(...DRIVER_PSC.split("/")))), core = lf(readText(fromRoot(...CORE_PSC.split("/"))));
  if (has("--controls")) {
    const muts = loadJson(path.join(FIXTURES, "harness-controls.json")).controls;
    const fails = [], out = [];
    for (const m of [{ id: "comment-only", file: "driver", find: "; Trial state, written by the event handlers.", replace: "; Trial state (edited comment).", code: null }, ...muts]) {
      const src = m.file === "core" ? core : driver;
      if (!src.includes(m.find)) { fails.push(`control ${m.id}: text not found: ${m.find}`); continue; }
      const edited = m.all ? src.split(m.find).join(m.replace) : src.replace(m.find, m.replace);
      const r = m.file === "core" ? judgeScripts(driver, edited) : judgeScripts(edited, core);
      const codes = r.findings.map((x) => x[0]);
      if (m.code === null) { if (codes.length) fails.push(`comment-only edit flagged: ${codes}`); else out.push("clean=pass"); }
      else if (!codes.includes(m.code)) fails.push(`control ${m.id}: got [${codes}], want ${m.code}`);
      else out.push(`${m.id}=${m.code}`);
    }
    console.log(out.join("\n"));
    finish(fails, `HARNESS CONTROLS OK clean=pass flagged=${out.length - 1}/${muts.length}`);
    return;
  }
  const r = judgeScripts(driver, core);
  finish(r.findings.map(([c, t]) => `${c} ${t}`), `HARNESS STATIC OK rules=${RULES.length} reads=${r.reads}`);
}
main();
