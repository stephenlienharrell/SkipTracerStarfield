#!/usr/bin/env node
// WP-015 leaf-wp-015.1: the bor run sheet docs/parts/WP-015/bor-run.md is complete and runnable:
//   every gate of leaf-wp-015.2 and leaf-wp-015.3 is named on a "Gates:" line and every named gate exists; every repo
//   script a command names exists; every wp015_runs.py subcommand used is one the runner has; the game command
//   (wp015_runs.py run) appears only in the PC-free Parts B and E and the attended Part C, which say so; Parts A and D
//   say windowless; both ledgers are gate-checked only through tools\gates\wp-200\redact-gate-check.mjs and nothing
//   calls gate-check.mjs directly; no command uses grep, tail, findstr or a bare python; the questions for Stephen
//   are there.
// Prints RUNSHEET OK gates=<n> commands=<n>. --sheet <file> checks another sheet; --must-flag (positive control)
// prints RUNSHEET CONTROL FLAGGED only when that sheet has findings.
import fs from "node:fs";
import path from "node:path";
import { REPO, WP, opt } from "./lib.mjs";

const argv = process.argv.slice(2);
const sheetPath = path.resolve(REPO, opt(argv, "--sheet", "docs/parts/WP-015/bor-run.md"));
const sheet = fs.readFileSync(sheetPath, "utf8").replace(/\r\n/g, "\n");
const runner = fs.readFileSync(path.join(WP, "bor", "wp015_runs.py"), "utf8");
const fails = [];
const gates = ["leaf-wp-015.2.md", "leaf-wp-015.3.md"].flatMap((l) => [...fs.readFileSync(path.join(WP, l), "utf8").matchAll(/^- \[[ x]\] ([BC]\w+):/gm)].map((m) => m[1]));
const named = new Set([...sheet.matchAll(/Gates: ([BC]\w+(?:, [BC]\w+)*)/g)].flatMap((m) => m[1].split(/,\s*/)));
for (const g of gates) if (!named.has(g)) fails.push(`gate ${g} is not on a Gates: line`);
for (const g of named) if (!gates.includes(g)) fails.push(`Gates: line names ${g}, which no ledger has`);
const parts = Object.fromEntries([...sheet.matchAll(/^## Part ([A-E])[^\n]*\n([\s\S]*?)(?=^## |$(?![\s\S]))/gm)].map((m) => [m[1], { head: m[0].split("\n")[0], body: m[2] }]));
for (const p of ["A", "B", "C", "D", "E"]) if (!parts[p]) fails.push(`no Part ${p}`);
const cmdsOf = (t) => [...t.matchAll(/```\n([\s\S]*?)```/g)].flatMap((m) => m[1].split("\n").map((l) => l.trim()).filter(Boolean));
const cmds = cmdsOf(sheet);
const subs = new Set([...runner.matchAll(/^def cmd_(\w+)\(/gm)].map((m) => m[1].replace(/_/g, "-")));
for (const c of cmds) {
  for (const m of c.matchAll(/(?:^|\s)((?:tools|tests)\\[\w\\.-]+\.(?:mjs|py))/g)) if (!fs.existsSync(path.join(REPO, ...m[1].split("\\")))) fails.push(`missing script ${m[1]}`);
  const sub = /wp015_runs\.py ([\w-]+)/.exec(c);
  if (sub && !subs.has(sub[1])) fails.push(`wp015_runs.py has no command ${sub[1]}`);
  if (/(^|\s)(grep|tail|findstr|python3?)\s/.test(c)) fails.push(`command uses a shell tool or bare python: ${c}`);
  if (/(^|[\\/\s])gate-check\.mjs/.test(c)) fails.push(`command calls gate-check directly: ${c}`);
}
for (const l of ["leaf-wp-015.2", "leaf-wp-015.3"])
  if (!cmds.some((c) => new RegExp(`redact-gate-check\\.mjs .*--reverify --approve tests\\\\gates\\\\WP-015\\\\${l.replace(/\./g, "\\.")}\\.md --out `).test(c))) fails.push(`no redacted gate-check of ${l}`);
for (const [p, word] of [["A", "windowless"], ["D", "windowless"], ["B", "PC free"], ["E", "PC free"], ["C", "attended"]])
  if (parts[p] && !parts[p].head.includes(word)) fails.push(`Part ${p} heading does not say ${word}`);
for (const [p, v] of Object.entries(parts)) if (["A", "D"].includes(p) && cmdsOf(v.body).some((c) => /wp015_runs\.py run\b/.test(c))) fails.push(`the game runs in windowless Part ${p}`);
if (!/^## Questions for Stephen/m.test(sheet)) fails.push("no Questions for Stephen section");
if (argv.includes("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: the sheet passes"); process.exit(1); }
  for (const f of fails) console.log("FLAGGED " + f);
  console.log(`RUNSHEET CONTROL FLAGGED findings=${fails.length}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`RUNSHEET OK gates=${gates.length} commands=${cmds.length}`);
