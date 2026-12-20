#!/usr/bin/env node
// WP-019 leaf-wp-019.1 / .2: decides G-18 (cruise exit) or G-30 (PCM overlay) from the harness user log of a bor
// session (tests/gates/WP-019/evidence/session/SkTr_Harness019.user.log), by the rules in tools/gates/wp-019/lib.mjs.
//   --log <file>        the user log (default the session's)
//   --g18 | --g30       which gate to decide
//   --expect <answer>   (fixtures) the answer must be this one
//   --must-flag         positive control: the log must not give a valid answer (prints SESSION CONTROL FLAGGED)
//   --out <file>        also write the result lines there
// Prints G18 ANSWER <Yes|Partial|No> method=<m> ... or G30 ANSWER <Yes|Partial|No> landings=<n> overlays=<n>.
import fs from "node:fs";
import path from "node:path";
import { args, decideG18, decideG30, EV, fromRepo, parseLog, readText } from "./lib.mjs";

const { flags } = args();
const logPath = flags["--log"] ? fromRepo(flags["--log"]) : path.join(EV, "session", "SkTr_Harness019.user.log");
const gate = flags["--g30"] ? "G30" : flags["--g18"] ? "G18" : "";
if (!gate) { console.error("FAIL usage: --g18 | --g30 [--log file] [--expect answer] [--must-flag] [--out file]"); process.exit(2); }
if (!fs.existsSync(logPath)) { console.error(`FAIL missing ${logPath}`); process.exit(1); }
const ev = parseLog(readText(logPath));
const d = gate === "G18" ? decideG18(ev) : decideG30(ev);
const lines = [];
if (!d.valid) lines.push(...d.why.map((w) => `NO ANSWER ${w}`));
else if (gate === "G18") {
  for (const e of ev.exits) lines.push(`EXIT method=${e.method} exited=${e.exited} after=${e.after} controls=${e.controls}`);
  lines.push(`G18 ANSWER ${d.answer} method=${d.method} after=${d.after} controls=${d.controls} reentry=${d.reentry} arrival=${d.arrival}`);
  lines.push(`BRANCH ${d.branch}`);
} else {
  for (const o of ev.overlays) lines.push(`OVERLAY ref=${o.ref} loc=${o.loc} overlay_kw=${o.overlay_kw} test_kw=${o.test_kw} planet=${o.planet}`);
  lines.push(`G30 ANSWER ${d.answer} landings=${d.landings} overlays=${d.overlays}`);
  lines.push(`BRANCH ${d.branch}`);
}
if (flags["--out"]) fs.writeFileSync(fromRepo(flags["--out"]), lines.join("\n") + "\n");
if (flags["--must-flag"]) {
  if (d.valid) { console.error(`FAIL control: the log gives ${gate} ${d.answer}`); process.exit(1); }
  console.log(lines.join("\n"));
  console.log("SESSION CONTROL FLAGGED");
  process.exit(0);
}
console.log(lines.join("\n"));
if (!d.valid) process.exit(1);
if (flags["--expect"] && flags["--expect"] !== d.answer) { console.error(`FAIL expected ${flags["--expect"]}, got ${d.answer}`); process.exit(1); }
process.exit(0);
