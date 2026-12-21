#!/usr/bin/env node
// WP-016: decides the harness session log (tests/gates/WP-016/evidence/session/SkTr_Harness016.user.log by default).
//   --part valid     every line the answers read is there: START, player 3D, 10/10 forms, the five test ships and
//                    the take-off ship spawned from the requested base, a ref read, home line and registration line
//                    per ship, the power line, both take-off speed lines, DONE   -> SESSION COMPLETE ships=<n> events=<n> menus=<n>
//   --part controls  in-game controls: SetValue(SpaceshipRegistration, 1) reads back 1 on a ship (GetValue sees values),
//                    every AV read is a value (not -1), the vanilla Camulus reads 0 for the Mantis AV and our plain copy
//                    0 for both AVs (the copy dropped the marker and has no part of ours)   -> SESSION CONTROLS OK
//   --must-flag      positive control: the log must fail the part; prints SESSION CONTROL FLAGGED <part>
// Every failing finding is printed as a FAIL line naming what the log shows.
import { argv, parseLog, validity, controls, read, REPO } from "./lib.mjs";
import path from "node:path";

const a = argv();
const log = path.resolve(REPO, a.opt("--log", "tests/gates/WP-016/evidence/session/SkTr_Harness016.user.log"));
const part = a.opt("--part", "valid");
const ev = parseLog(read(log));
let notes, token;
if (part === "valid") { notes = validity(ev); token = `SESSION COMPLETE ships=${ev.done ? ev.done.ships : "?"} events=${ev.events} menus=${ev.menus}`; }
else if (part === "controls") { notes = controls(ev); token = "SESSION CONTROLS OK"; }
else { console.error("FAIL: --part valid | controls"); process.exit(2); }
if (a.has("--must-flag")) {
  if (!notes.length) { console.error(`FAIL control: the log passes --part ${part}`); process.exit(1); }
  for (const n of notes) console.log("flagged: " + n);
  console.log(`SESSION CONTROL FLAGGED ${part}`);
  process.exit(0);
}
if (notes.length) { for (const n of notes) console.error("FAIL " + n); process.exit(1); }
console.log(token);
