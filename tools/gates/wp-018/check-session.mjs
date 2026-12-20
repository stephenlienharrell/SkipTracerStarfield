#!/usr/bin/env node
// WP-018: decides one gate from a harness user log (tests/gates/WP-018/evidence/session-*/SkTr_Harness018.user.log on
// bor; the synthetic logs in tests/gates/WP-018/fixtures/ in the cloud). The rules are lib.mjs decide*().
//   --part bounty    G-25 (sec log): the vanilla SFBGS003_SQ_Bounty_QuestScript on our contract quests
//   --part security  G-07 (sec log): New Atlantis (UCSecurityFaction) and Akila City (FreestarSecurityFaction)
//   --part scan      G-24 (scan log): which setups showed red in the hand scanner; OnScanned on each actor
//   --log <file> (required)   --out <file> (writes the decision lines)   --expect <Yes|Partial|No>
// Prints one line per finding and "<PART> DECIDED answer=<A> ..." when the log is complete (a well-evidenced No
// decides the gate-check question too). An incomplete log exits 1. --must-flag (positive control) prints
// "SESSION CONTROL FLAGGED" only when the log is incomplete.
import fs from "node:fs";
import { args, decideBounty, decideScan, decideSecurity, parseLog, read, repo, reporter } from "./lib.mjs";

const { opt, has } = args();
const part = opt("--part");
const logPath = opt("--log");
if (!["bounty", "security", "scan"].includes(part) || !logPath) {
  console.error("usage: check-session.mjs --part bounty|security|scan --log <file> [--out f] [--expect A] [--must-flag]");
  process.exit(2);
}
const r = reporter("", "SESSION CONTROL FLAGGED", has("--must-flag"));
let text = "";
try { text = read(repo(logPath)); } catch (e) { r.flag("E_LOG", `${logPath}: ${e.message}`); r.finish(); }
const ev = parseLog(text);
if (!ev.start) r.flag("E_LOG", "no START line: not a WP-018 harness log");
const d = part === "bounty" ? decideBounty(ev) : part === "security" ? decideSecurity(ev) : decideScan(ev);
for (const x of d.incomplete) r.flag("E_INCOMPLETE", x);
const out = [];
for (const x of d.findings) out.push(`FINDING ${x}`);
let extra = "";
if (part === "bounty") extra = `kneels=${d.facts.kneels} sitstate=${d.facts.sitstate}`;
if (part === "security") extra = `na=${d.na.answer}(ally=${d.na.sides.ally || "-"},enemy=${d.na.sides.enemy || "-"}) akila=${d.akila.answer}(ally=${d.akila.sides.ally || "-"},enemy=${d.akila.sides.enemy || "-"})`;
if (part === "scan") extra = `red=${d.facts.red.join(",") || "none"} scanned=${d.facts.scanned.length} detail=${d.facts.detail} sfta00done=${d.facts.sfta00done}`;
const token = `${part.toUpperCase()} DECIDED answer=${d.answer} ${extra}`;
const exp = opt("--expect");
if (exp && exp !== d.answer && !d.incomplete.length) r.flag("E_EXPECT", `answer ${d.answer}, expected ${exp}`);
if (!r.errors.length || has("--must-flag")) {
  for (const l of out) console.log(l);
  if (opt("--out") && !r.errors.length) fs.writeFileSync(repo(opt("--out")), [...out, token].join("\n") + "\n");
}
if (r.errors.length || has("--must-flag")) r.finish();
console.log(token);
