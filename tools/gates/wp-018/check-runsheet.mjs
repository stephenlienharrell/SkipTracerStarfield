#!/usr/bin/env node
// WP-018 leaf-wp-018.1: the bor run sheet docs/parts/WP-018/bor-run.md is complete and runnable:
//   every gate of tests/gates/WP-018/leaf-wp-018.2.md is named on a "Gates:" line and no other; every repo script a
//   command names (tools\...\*.mjs|py, tests\...\*.py) exists; every wp018_runs.py subcommand used is one the runner
//   dispatches; the "sec" session is only under Part B (PC free), the "scan" session only under Part S (Stephen at
//   the PC); Parts A and C say windowless; gate-check output goes through tools\gates\wp-200\redact-gate-check.mjs
//   and no command calls gate-check.mjs directly; no command uses grep, tail, findstr or a bare python; every CHECK of
//   the ledger also appears as a command of the sheet (backslashes for slashes), so the sheet produces what the
//   ledger reads; docs/parts/WP-018/gate-results.md has the answer block record-answer.mjs --doc fills, a question
//   row per gate (G-07, G-24, G-25) and the questions for Stephen.
// Prints RUNSHEET OK gates=<n> commands=<n>. --sheet <file> checks another sheet; --must-flag (positive control)
// prints RUNSHEET CONTROL FLAGGED only when that sheet has findings.
import fs from "node:fs";
import path from "node:path";
import { REPO, args, read, repo } from "./lib.mjs";

const { opt, has } = args();
const sheet = read(repo(opt("--sheet", "docs/parts/WP-018/bor-run.md"))).replace(/\r\n/g, "\n");
const ledger = read(repo("tests/gates/WP-018/leaf-wp-018.2.md"));
const runner = read(repo("tests/gates/WP-018/bor/wp018_runs.py"));
const fails = [];
const gates = [...ledger.matchAll(/^- \[[ x]\] (B\w+):/gm)].map((m) => m[1]);
const named = new Set([...sheet.matchAll(/Gates: (B\w+(?:, B\w+)*)/g)].flatMap((m) => m[1].split(/,\s*/).map((s) => s.trim())));
for (const g of gates) if (!named.has(g)) fails.push(`gate ${g} is not on a Gates: line`);
for (const g of named) if (!gates.includes(g)) fails.push(`Gates: line names ${g}, which the ledger does not have`);
const blocks = [...sheet.matchAll(/```\n([\s\S]*?)```/g)].map((m) => m[1]);
const cmds = blocks.flatMap((b) => b.split("\n").map((l) => l.trim()).filter(Boolean));
const subs = new Set([...runner.matchAll(/"([\w-]+)": cmd_\w+/g)].map((m) => m[1]));
for (const c of cmds) {
  for (const m of c.matchAll(/(?:^|\s)((?:tools|tests)\\[\w\\.-]+\.(?:mjs|py))/g)) if (!fs.existsSync(path.join(REPO, ...m[1].split("\\")))) fails.push(`missing script ${m[1]}`);
  const sub = /wp018_runs\.py ([\w-]+)/.exec(c);
  if (sub && !subs.has(sub[1])) fails.push(`wp018_runs.py has no command ${sub[1]}`);
  if (/(^|\s)(grep|tail|findstr|python3?)(\s|$)/.test(c)) fails.push(`command uses a shell tool or bare python: ${c}`);
  if (/(^|[\\/\s])gate-check\.mjs/.test(c)) fails.push(`command calls gate-check directly: ${c}`);
}
if (!cmds.some((c) => /redact-gate-check\.mjs .*--reverify --approve tests\\gates\\WP-018\\leaf-wp-018\.2\.md --out /.test(c))) fails.push("no redacted gate-check of leaf-wp-018.2");
const part = (h) => { const i = sheet.indexOf("\n## " + h); if (i < 0) return null; const j = sheet.indexOf("\n## ", i + 4); return sheet.slice(i, j < 0 ? undefined : j); };
const A = part("Part A"), B = part("Part B"), S = part("Part S"), C = part("Part C");
if (!A || !B || !S || !C) fails.push("the sheet lacks one of Part A, B, S, C");
else {
  if (!/^\n## Part B[^\n]*PC free/.test(B)) fails.push("Part B's heading does not say PC free");
  if (!/^\n## Part S[^\n]*Stephen/.test(S)) fails.push("Part S's heading does not say Stephen");
  for (const [n, p] of [["A", A], ["C", C]]) if (!new RegExp(`^\\n## Part ${n}[^\\n]*windowless`).test(p)) fails.push(`Part ${n} does not say windowless`);
  const runs = (p, k) => new RegExp(`wp018_runs\\.py run-${k}\\b`).test(p);
  if (!runs(B, "sec") || runs(sheet.replace(B, ""), "sec")) fails.push("run-sec is not (only) under Part B");
  if (!runs(S, "scan") || runs(sheet.replace(S, ""), "scan")) fails.push("run-scan is not (only) under Part S");
}
const norm = (s) => s.replace(/\//g, "\\").replace(/"/g, "");
const cmdSet = new Set(cmds.map(norm));
for (const m of ledger.matchAll(/^  CHECK: (.+)$/gm)) {
  const c = norm(m[1].trim());
  if (/lint-ledger|--must-flag|--control/.test(c)) continue;
  if (![...cmdSet].some((x) => x === c || x.startsWith(c + " "))) fails.push(`ledger CHECK not run by the sheet: ${m[1].trim()}`);
}
const doc = read(repo("docs/parts/WP-018/gate-results.md"));
if (!/<!-- answers:start[\s\S]*?<!-- answers:end -->/.test(doc)) fails.push("docs/parts/WP-018/gate-results.md has no answer block");
for (const g of ["G-07", "G-24", "G-25"]) if (!new RegExp(`^\\| ${g} \\| [^|]+\\?`, "m").test(doc)) fails.push(`gate-results.md has no question row for ${g}`);
if (!/^## Questions for Stephen/m.test(doc)) fails.push("gate-results.md has no Questions for Stephen section");
if (/computer use/.test(sheet) && !/no step needs the screen or computer use/.test(sheet)) fails.push("the sheet asks for computer use");
if (has("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: the sheet passes"); process.exit(1); }
  for (const f of fails) console.log("flagged " + f);
  console.log(`RUNSHEET CONTROL FLAGGED findings=${fails.length}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`RUNSHEET OK gates=${gates.length} commands=${cmds.length}`);
