#!/usr/bin/env node
// WP-019 leaf-wp-019.1: the bor run sheet docs/parts/WP-019/bor-run.md is complete and runnable:
//   every gate of tests/gates/WP-019/leaf-wp-019.2.md is named on a "Gates:" line and no other; every repo script a
//   command names (node tools\..., tests\...\*.py, tools\...\*.ps1, *.pas) exists; every wp019_runs.py subcommand used
//   exists in the runner; the game session (wp019_runs.py run) appears only under "### B3" and that heading says
//   PC free; Parts A and C and step B2 say windowless, and the table marks B1 and B3 (and only those) as needing the
//   screen; gate-check output goes through tools\gates\wp-200\redact-gate-check.mjs and no command calls
//   gate-check.mjs directly; no command uses grep, tail, findstr or a bare python (only .venv\Scripts\python.exe);
//   the sheet has a "What needs Stephen" section.
// Prints RUNSHEET OK gates=<n> commands=<n>. --sheet <file> checks another sheet; --must-flag (positive control)
// prints RUNSHEET CONTROL FLAGGED only when that sheet has findings.
import fs from "node:fs";
import path from "node:path";
import { args, fromRepo, REPO } from "./lib.mjs";

const { flags } = args();
const sheet = fs.readFileSync(flags["--sheet"] ? fromRepo(flags["--sheet"]) : path.join(REPO, "docs", "parts", "WP-019", "bor-run.md"), "utf8").replace(/\r\n/g, "\n");
const ledger = fs.readFileSync(path.join(REPO, "tests", "gates", "WP-019", "leaf-wp-019.2.md"), "utf8");
const runner = fs.readFileSync(path.join(REPO, "tests", "gates", "WP-019", "bor", "wp019_runs.py"), "utf8");
const fails = [];
const gates = [...ledger.matchAll(/^- \[[ x]\] (B\w+):/gm)].map((m) => m[1]);
const named = new Set([...sheet.matchAll(/Gates: (B\w+(?:, B\w+)*)/g)].flatMap((m) => m[1].split(/,\s*/).map((s) => s.trim())));
for (const g of gates) if (!named.has(g)) fails.push(`gate ${g} is not on a Gates: line`);
for (const g of named) if (!gates.includes(g)) fails.push(`Gates: line names ${g}, which the ledger does not have`);
const sections = sheet.split(/^(?=##+ )/m);
const cmdsOf = (t) => [...t.matchAll(/```\n([\s\S]*?)```/g)].flatMap((m) => m[1].split("\n").map((l) => l.trim()).filter(Boolean));
const cmds = cmdsOf(sheet);
for (const c of cmds) {
  for (const m of c.matchAll(/(?:^|\s)((?:tools|tests)\\[\w\\.-]+\.(?:mjs|py|ps1|pas))/g)) if (!fs.existsSync(path.join(REPO, ...m[1].split("\\")))) fails.push(`missing script ${m[1]}`);
  const sub = /wp019_runs\.py ([\w-]+)/.exec(c);
  if (sub && !runner.includes(`"${sub[1]}": cmd_${sub[1].replace(/-/g, "_")}`)) fails.push(`wp019_runs.py has no command ${sub[1]}`);
  if (/(^|\s)(grep|tail|findstr|python3?)\s/.test(c)) fails.push(`command uses a shell tool or bare python: ${c}`);
  if (/(^|[\\/\s])gate-check\.mjs/.test(c)) fails.push(`command calls gate-check directly: ${c}`);
}
if (!cmds.some((c) => /redact-gate-check\.mjs .*--reverify --approve tests\\gates\\WP-019\\leaf-wp-019\.2\.md --out /.test(c))) fails.push("no redacted gate-check of leaf-wp-019.2");
const b3 = sections.filter((s) => /^### B3\b/.test(s));
if (b3.length !== 1 || !/^### B3[^\n]*PC free/.test(b3[0]) || !/wp019_runs\.py run /.test(b3[0])) fails.push("the game session is not under one ### B3 heading that says PC free");
for (const s of sections) if (!/^### B3\b/.test(s) && cmdsOf(s).some((c) => /wp019_runs\.py run\b/.test(c))) fails.push(`wp019_runs.py run outside B3: ${s.split("\n")[0]}`);
for (const h of [/^## Part A[^\n]*windowless/m, /^### B2[^\n]*windowless/m, /^## Part C[^\n]*windowless/m]) if (!h.test(sheet)) fails.push(`heading ${h.source} missing or not windowless`);
const rows = [...sheet.matchAll(/^\| (A|B1|B2|B3|C) \|[^|]*\| ([^|]*)\|/gm)].map((m) => [m[1], m[2]]);
for (const [part, win] of rows) {
  const screen = /needs the screen/.test(win);
  if ((part === "B1" || part === "B3") !== screen) fails.push(`table row ${part}: ${screen ? "needs the screen but should not" : "does not say it needs the screen"}`);
}
if (rows.length !== 5) fails.push(`the part table has ${rows.length} rows (expected A, B1, B2, B3, C)`);
if (!/^## What needs Stephen/m.test(sheet)) fails.push("no What needs Stephen section");
if (flags["--must-flag"]) {
  if (!fails.length) { console.error("FAIL control: the sheet passes"); process.exit(1); }
  for (const f of fails) console.log("FLAG " + f);
  console.log(`RUNSHEET CONTROL FLAGGED findings=${fails.length}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`RUNSHEET OK gates=${gates.length} commands=${cmds.length}`);
