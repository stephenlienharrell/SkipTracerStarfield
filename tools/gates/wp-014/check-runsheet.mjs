#!/usr/bin/env node
// WP-014 leaf-wp-014.1: the bor run sheet docs/parts/WP-014/bor-run.md is complete and runnable:
//   every gate of tests/gates/WP-014/leaf-wp-014.2.md is named on a "Gates:" line and every name there is a gate;
//   every repo script a command names exists; every wp014_runs.py subcommand and --plan used exists in the runner;
//   every check-bor-evidence.mjs mode and check-session.mjs part used exists; the chain is complete (build, compile,
//   deploy, the two method sessions, the decision, the nine chosen-method sessions, saves, the six parts, the results
//   page, hygiene, the redacted gate-check); every game session (wp014_runs.py run) is under Part B (PC free) or
//   Part D (later, save-bound); Parts A and C say windowless; gate-check runs only through
//   tools\gates\wp-200\redact-gate-check.mjs; no command uses grep, tail, findstr or a bare python; no -release/-final.
// Prints RUNSHEET OK gates=<n> commands=<n> sessions=<n>. --sheet <file> checks another sheet; --must-flag (positive
// control) prints RUNSHEET CONTROL FLAGGED only when that sheet has findings.
import fs from "node:fs";
import path from "node:path";
import { REPO_ROOT, opt, has } from "./lib.mjs";
import { PARTS } from "./check-session.mjs";

const R = (...p) => path.join(REPO_ROOT, ...p);
const sheet = fs.readFileSync(opt("--sheet") ? path.resolve(REPO_ROOT, opt("--sheet")) : R("docs", "parts", "WP-014", "bor-run.md"), "utf8").replace(/\r\n/g, "\n");
const ledger = fs.readFileSync(R("tests", "gates", "WP-014", "leaf-wp-014.2.md"), "utf8");
const runner = fs.readFileSync(R("tests", "gates", "WP-014", "bor", "wp014_runs.py"), "utf8");
const evid = fs.readFileSync(R("tools", "gates", "wp-014", "check-bor-evidence.mjs"), "utf8");
const fails = [];
const gates = [...ledger.matchAll(/^- \[[ x]\] (B\w+):/gm)].map((m) => m[1]);
const named = new Set([...sheet.matchAll(/Gates: (B\w+(?:(?:, |-)B\w+)*)/g)].flatMap((m) => {
  const out = [];
  for (const part of m[1].split(/,\s*/)) {
    const r = part.match(/^B(\d+)-B(\d+)$/);
    if (r) for (let i = Number(r[1]); i <= Number(r[2]); i++) out.push("B" + i); else out.push(part.trim());
  }
  return out;
}));
for (const g of gates) if (!named.has(g)) fails.push(`gate ${g} is not on a Gates: line`);
for (const g of named) if (!gates.includes(g)) fails.push(`Gates: line names ${g}, which the ledger does not have`);
const cmdsOf = (text) => [...text.matchAll(/```\n([\s\S]*?)```/g)].map((m) => m[1]).flatMap((b) => b.split("\n").map((l) => l.trim()).filter(Boolean));
const cmds = cmdsOf(sheet);
const plansInRunner = new Set([...runner.matchAll(/^\s+"([a-z-]+)": \(\{"Plan"/gm)].map((m) => m[1]));
for (const c of cmds) {
  for (const m of c.matchAll(/(?:^|\s)((?:tools|tests)\\[\w\\.-]+\.(?:mjs|py|ps1|pas))/g)) if (!fs.existsSync(R(...m[1].split("\\")))) fails.push(`missing script ${m[1]}`);
  const sub = /wp014_runs\.py (\w+)/.exec(c);
  if (sub && !new RegExp(`"${sub[1]}": cmd_${sub[1]}`).test(runner)) fails.push(`wp014_runs.py has no command ${sub[1]}`);
  const plan = /wp014_runs\.py run --plan ([\w-]+)/.exec(c);
  if (plan && !plansInRunner.has(plan[1])) fails.push(`wp014_runs.py has no plan ${plan[1]}`);
  const mode = /check-bor-evidence\.mjs --(\w+)/.exec(c);
  if (mode && !new RegExp(`has\\("--${mode[1]}"\\)`).test(evid)) fails.push(`check-bor-evidence.mjs has no mode ${mode[1]}`);
  const part = /check-session\.mjs --part (\w+)/.exec(c);
  if (part && !PARTS[part[1]]) fails.push(`check-session.mjs has no part ${part[1]}`);
  if (/(^|\s)(grep|tail|findstr|python3?)(\s|$)/.test(c)) fails.push(`command uses a shell tool or bare python: ${c}`);
  if (/(^|[\\/\s])gate-check\.mjs/.test(c)) fails.push(`command calls gate-check directly: ${c}`);
  if (/(^|\s)-(release|final)\b|-Release\b|-Final\b/i.test(c)) fails.push(`command uses an optimising flag: ${c}`);
}
const B_PLANS = ["method-a", "method-b", "capture-planet", "capture-cell", "rows", "survival", "yield", "save-stale", "load-stale", "save-fade", "load-fade"];
const need = [
  [/wp014_runs\.py build --method A$/, "the plan copies"], [/wp014_runs\.py compile$/, "the compile"], [/wp014_runs\.py deploy$/, "the deploy"],
  ...B_PLANS.map((p) => [new RegExp(`wp014_runs\\.py run --plan ${p}$`), `the ${p} session`]),
  [/wp014_runs\.py saves$/, "the saves listing"], [/check-bor-evidence\.mjs --sessions$/, "the sessions evidence check"],
  ...["methods", "capture", "rows", "survival", "yield", "lock"].map((p) => [new RegExp(`check-session\\.mjs --part ${p}$`), `the ${p} part`]),
  [/write-results\.mjs$/, "the results page"], [/check-hygiene\.mjs --paths /, "the evidence hygiene"],
  [/redact-gate-check\.mjs .*--reverify --approve tests\\gates\\WP-014\\leaf-wp-014\.2\.md --out /, "the redacted gate-check of leaf-wp-014.2"],
];
for (const [re, what] of need) if (!cmds.some((c) => re.test(c))) fails.push(`no command for ${what}`);
const section = (name) => { const s = sheet.split("## " + name)[1]; return s === undefined ? null : s.split(/\n## Part /)[0]; };
const partB = section("Part B"), partD = section("Part D");
if (!partB || !/PC free/.test(partB.split("\n")[0])) fails.push("Part B's heading does not say PC free");
if (!partD || !/later/.test(partD.split("\n")[0])) fails.push("Part D's heading does not say later (save-bound)");
const gameCmds = (t) => cmdsOf(t || "").filter((c) => /wp014_runs\.py (run|deploy)\b/.test(c));
const allGame = gameCmds(sheet).length, inBD = gameCmds(partB).length + gameCmds(partD).length;
if (allGame !== inBD) fails.push(`${allGame - inBD} game or deploy command(s) outside Part B and Part D`);
if (gameCmds(partD).some((c) => !/--plan row /.test(c))) fails.push("Part D runs a plan other than the save-bound row");
for (const p of ["## Part A", "## Part C"]) if (!new RegExp(p + "[^\\n]*windowless").test(sheet)) fails.push(`${p} does not say windowless`);
if (has("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: the sheet passes"); process.exit(1); }
  console.log(`RUNSHEET CONTROL FLAGGED findings=${fails.length}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`RUNSHEET OK gates=${gates.length} commands=${cmds.length} sessions=${allGame}`);
