#!/usr/bin/env node
// WP-201 leaf-wp-201.1 (adapted from tools/gates/wp-206/check-runsheet.mjs): the bor run sheet docs/parts/WP-201/bor-run.md is complete and runnable:
//   every gate of tests/gates/WP-201/leaf-wp-201.2.md is named on a "Gates:" line; every repo script a command names
//   (node tools\..., tests\...\*.py, tools\records\*.py) exists; every wp201_runs.py subcommand used exists in the
//   runner; the game session is under a "PC free" part and the other parts say windowless; gate-check output goes
//   through tools\gates\wp-200\redact-gate-check.mjs and no command calls gate-check.mjs directly; no command uses
//   grep, tail, findstr chains or a bare python (only .venv\Scripts\python.exe).
// Prints RUNSHEET OK gates=<n> commands=<n>. --sheet <file> checks another sheet; --must-flag (positive control)
// prints RUNSHEET CONTROL FLAGGED only when that sheet has findings.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const argv = process.argv.slice(2);
const si = argv.indexOf("--sheet");
const sheet = fs.readFileSync(si >= 0 ? path.resolve(REPO, argv[si + 1]) : path.join(REPO, "docs", "parts", "WP-201", "bor-run.md"), "utf8");
const ledger = fs.readFileSync(path.join(REPO, "tests", "gates", "WP-201", "leaf-wp-201.2.md"), "utf8");
const runner = fs.readFileSync(path.join(REPO, "tests", "gates", "WP-201", "bor", "wp201_runs.py"), "utf8");
const fails = [];
const gates = [...ledger.matchAll(/^- \[[ x]\] (B\w+):/gm)].map((m) => m[1]);
const named = new Set([...sheet.matchAll(/Gates: (B\w+(?:, B\w+)*)/g)].flatMap((m) => m[1].split(/,\s*/).map((s) => s.trim())));
for (const g of gates) if (!named.has(g)) fails.push(`gate ${g} is not on a Gates: line`);
for (const g of named) if (!gates.includes(g)) fails.push(`Gates: line names ${g}, which the ledger does not have`);
const blocks = [...sheet.matchAll(/```\n([\s\S]*?)```/g)].map((m) => m[1]);
const cmds = blocks.flatMap((b) => b.split("\n").map((l) => l.trim()).filter(Boolean));
for (const c of cmds) {
  for (const m of c.matchAll(/(?:^|\s)((?:tools|tests)\\[\w\\.-]+\.(?:mjs|py))/g)) if (!fs.existsSync(path.join(REPO, ...m[1].split("\\")))) fails.push(`missing script ${m[1]}`);
  const sub = /wp201_runs\.py (\w+)/.exec(c);
  if (sub && !new RegExp(`"${sub[1]}": cmd_${sub[1]}`).test(runner)) fails.push(`wp201_runs.py has no command ${sub[1]}`);
  if (/(^|\s)(grep|tail|findstr|python3?)\s/.test(c)) fails.push(`command uses a shell tool or bare python: ${c}`);
  if (/(^|[\\/\s])gate-check\.mjs/.test(c)) fails.push(`command calls gate-check directly: ${c}`);
}
if (!cmds.some((c) => /redact-gate-check\.mjs .*--reverify --approve tests\\gates\\WP-201\\leaf-wp-201\.2\.md --out /.test(c))) fails.push("no redacted gate-check of leaf-wp-201.2");
const partB = (sheet.split("## Part B")[1] || "").split("## Part C")[0];
if (!/PC free/.test(sheet.split("## Part B")[1] || "") || !/wp201_runs\.py run/.test(partB)) fails.push("the game session is not under a PC free Part B");
if (/wp201_runs\.py run/.test(sheet.replace(partB, ""))) fails.push("wp201_runs.py run appears outside Part B");
for (const part of ["## Part A", "## Part C"]) if (!new RegExp(part + "[^\\n]*windowless").test(sheet)) fails.push(`${part} does not say windowless`);
if (/computer use/.test(sheet) && !/no\s+step needs the screen or computer use/.test(sheet)) fails.push("the sheet asks for computer use");
if (argv.includes("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: the sheet passes"); process.exit(1); }
  console.log(`RUNSHEET CONTROL FLAGGED findings=${fails.length}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`RUNSHEET OK gates=${gates.length} commands=${cmds.length}`);
