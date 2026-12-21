#!/usr/bin/env node
// WP-011: decide one fact of gate G-10 from a session's user log (and the SkTr lines of its Papyrus log).
// usage: node check-session.mjs --log <user log> --check <name> [--papyrus <papyrus lines>] [--out <file>] [--must-flag]
// checks (each prints its token only when every assertion holds; --must-flag inverts: the log must fail it, the
// positive control):
//   s1          the S1 session ran: START, ready with the device quest found, the DONE line   -> S1 SESSION OK
//   scenarios   in each scripted scenario (city on foot, combat, zero-g, captured) an item opened the terminal in
//               that state (not in an interior / in combat / gravity < 0.05 / controls off) and a script closed it
//                                                                   -> ITEM OPENS IN EVERY SCRIPTED SCENARIO
//   unloaded    every open started with the terminal ref in an unloaded cell other than the player's
//                                                                   -> TERMINAL OPENED FROM AN UNLOADED CELL
//   entries     before every open the device built 40 entries, pages of 20 + 20 and 4 dynamic body texts
//                                                                   -> DYNAMIC CONTENT BUILT entries=40
//   cycles      50 open/close cycles (S1 scripted, or session D by a person), no Papyrus error about the test scripts
//                                                                   -> OPEN CLOSE CYCLES OK
//   d           session D: an item opened the terminal by a person in the pilot seat on the ground and in space and
//               aboard a ship that is not the player's home ship; the paged list (both pages) and the dossier were
//               entered; every such open started from the unloaded cell; the session ended from the terminal
//                                                                   -> PERSON SESSION OK
import fs from "node:fs";
import path from "node:path";
import { SCRIPTED, bool, cycleVerdict, dFacts, entriesVerdict, papyrusErrors, parse, readLog, s1Facts, scenarioVerdict, unloadedVerdict } from "./session-lib.mjs";

const a = process.argv.slice(2);
const opt = (k, d) => { const i = a.indexOf(k); return i >= 0 && i + 1 < a.length ? a[i + 1] : d; };
const logFile = opt("--log");
const check = opt("--check");
const mustFlag = a.includes("--must-flag");
if (!logFile || !check) { console.error("usage: check-session.mjs --log <file> --check s1|scenarios|unloaded|entries|cycles|d"); process.exit(2); }
if (!fs.existsSync(logFile)) { console.error(`E_NO_LOG: ${logFile}`); process.exit(1); }
const lines = parse(readLog(logFile));
const f = s1Facts(lines);
const papyrus = opt("--papyrus");
const out = [];
const problems = [];
let token = "";

if (check === "s1") {
  token = "S1 SESSION OK";
  if (!lines.some((l) => l.kind === "START")) problems.push("E_NO_START: no SKTR|H011|START line");
  if (!f.ready || !bool(f.ready.kv.device)) problems.push("E_NO_DEVICE: the ready line does not show the device quest found");
  if (!f.done) problems.push("E_NO_DONE: no SKTR|DONE|H011| line");
  out.push(`done=${f.done ? f.done.raw : "none"}`, `best=${f.best ? f.best.raw : "none"}`, `noclose=${f.noclose.length}`);
} else if (check === "scenarios") {
  token = "ITEM OPENS IN EVERY SCRIPTED SCENARIO";
  for (const s of SCRIPTED) {
    const v = scenarioVerdict(f, s);
    out.push(`SCENARIO ${s} tried=${v.tried} opened=${v.opened} closed=${v.closed} inContext=${v.inContext} routes=${v.routes.join(",") || "-"}`);
    if (!v.ok) problems.push(`E_SCENARIO: ${s}: no item open in that state that a script closed`);
  }
} else if (check === "unloaded") {
  token = "TERMINAL OPENED FROM AN UNLOADED CELL";
  const v = unloadedVerdict(f);
  out.push(`opens=${v.opens} fromLoadedOrSameCell=${v.bad}`);
  if (!v.ok) problems.push(`E_LOADED: ${v.opens} opens, ${v.bad} with the terminal's cell loaded or the player's own`);
} else if (check === "entries") {
  token = `DYNAMIC CONTENT BUILT entries=40`;
  const v = entriesVerdict(f);
  out.push(`built=${v.built} short=${v.bad}`);
  if (!v.ok) problems.push(`E_ENTRIES: ${v.built} builds, ${v.bad} not 40 entries / 20+20 / 4 bodies`);
} else if (check === "cycles") {
  token = "OPEN CLOSE CYCLES OK";
  const v = cycleVerdict(lines);
  out.push(`scripted=${v.scripted}/${v.scriptedTried} person=${v.person} source=${v.source}`);
  if (!v.ok) problems.push(`E_CYCLES: ${v.scripted} scripted and ${v.person} person open/close cycles, 50 needed`);
  if (!papyrus) problems.push("E_NO_PAPYRUS: give --papyrus <the session's SkTr Papyrus lines> to count errors");
  else {
    const errs = papyrusErrors(fs.existsSync(papyrus) ? fs.readFileSync(papyrus, "utf8") : null);
    if (!fs.existsSync(papyrus)) problems.push(`E_NO_PAPYRUS: ${papyrus}`);
    out.push(`papyrusErrors=${errs.length}`);
    if (errs.length) problems.push(`E_PAPYRUS_ERRORS: ${errs.length} error lines about the test scripts, first: ${errs[0].slice(0, 160)}`);
  }
} else if (check === "d") {
  token = "PERSON SESSION OK";
  const d = dFacts(lines);
  out.push(`opens=${d.opens} pilotGround=${d.pilotGround} pilotSpace=${d.pilotSpace} otherShip=${d.otherShip} weapon=${d.weapon} aid=${d.aid} page1=${d.page1} page2=${d.page2} dossier=${d.dossier} unloadedBad=${d.unloaded.bad}`);
  if (!d.done) problems.push("E_NO_DONE: no SKTR|DONE|H011D| line (End test session)");
  if (!d.pilotGround) problems.push("E_PILOT_GROUND: no item open in the pilot seat on the ground");
  if (!d.pilotSpace) problems.push("E_PILOT_SPACE: no item open in the pilot seat in space");
  if (!d.otherShip) problems.push("E_OTHER_SHIP: no item open aboard a ship that is not the player's home ship");
  if (!d.page1 || !d.page2 || !d.dossier) problems.push("E_PAGES: the paged list (both pages) and the dossier were not all entered");
  if (d.unloaded.bad) problems.push(`E_LOADED: ${d.unloaded.bad} person opens started with the terminal's cell loaded`);
} else { console.error(`unknown --check ${check}`); process.exit(2); }

const report = [...out, ...problems].join("\n") + "\n";
const o = opt("--out");
if (o) { fs.mkdirSync(path.dirname(o), { recursive: true }); fs.writeFileSync(o, report); }
process.stdout.write(report);
if (mustFlag) {
  if (problems.length) { console.log(`SESSION CONTROL FLAGGED ${check} ${problems[0].split(":")[0]}`); process.exit(0); }
  console.error(`FAIL control: the ${check} check passed a log it must refuse`);
  process.exit(1);
}
if (problems.length) process.exit(1);
console.log(token);
