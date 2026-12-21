#!/usr/bin/env node
// WP-011 leaf-wp-011.1: the bor run sheet docs/parts/WP-011/bor-run.md is complete and runnable:
//   every gate of tests/gates/WP-011/leaf-wp-011.2.md is named on a "Gates:" line and no Gates: line names another;
//   every repo script a command names exists; every wp011_runs.py subcommand used exists in the runner; session S1
//   (run-s1) is only under the "PC free" Part B and session D (run-d) only under Part D, which says it needs Stephen;
//   Parts A, C and E say windowless; gate-check output goes through tools\gates\wp-200\redact-gate-check.mjs and no
//   command calls gate-check.mjs directly; no command uses grep, tail, findstr or a bare python; every CHECK of the
//   ledger that names a repo script names one that exists.
// Prints RUNSHEET OK gates=<n> commands=<n>. --sheet <file> checks another sheet; --must-flag (positive control)
// prints RUNSHEET CONTROL FLAGGED only when that sheet has findings.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const argv = process.argv.slice(2);
const si = argv.indexOf("--sheet");
const sheet = fs.readFileSync(si >= 0 ? path.resolve(REPO, argv[si + 1]) : path.join(REPO, "docs", "parts", "WP-011", "bor-run.md"), "utf8");
const ledger = fs.readFileSync(path.join(REPO, "tests", "gates", "WP-011", "leaf-wp-011.2.md"), "utf8");
const runner = fs.readFileSync(path.join(REPO, "tests", "gates", "WP-011", "bor", "wp011_runs.py"), "utf8");
const fails = [];
const gates = [...ledger.matchAll(/^- \[[ x]\] (B\w+):/gm)].map((m) => m[1]);
const named = new Set([...sheet.matchAll(/Gates: (B\w+(?:, B\w+)*)/g)].flatMap((m) => m[1].split(/,\s*/).map((s) => s.trim())));
for (const g of gates) if (!named.has(g)) fails.push(`gate ${g} is not on a Gates: line`);
for (const g of named) if (!gates.includes(g)) fails.push(`Gates: line names ${g}, which the ledger does not have`);
for (const m of ledger.matchAll(/^\s+CHECK: (.*)$/gm)) for (const s of m[1].matchAll(/(?:^|\s)((?:tools|tests)\/[\w/.-]+\.(?:mjs|py))/g)) if (!fs.existsSync(path.join(REPO, s[1]))) fails.push(`ledger CHECK names missing ${s[1]}`);
const blocks = [...sheet.matchAll(/```\n([\s\S]*?)```/g)].map((m) => m[1]);
const cmds = blocks.flatMap((b) => b.split("\n").map((l) => l.trim()).filter(Boolean)).filter((c) => !c.startsWith("{"));
for (const c of cmds) {
  for (const m of c.matchAll(/(?:^|\s)((?:tools|tests)\\[\w\\.-]+\.(?:mjs|py))/g)) if (!fs.existsSync(path.join(REPO, ...m[1].split("\\")))) fails.push(`missing script ${m[1]}`);
  const sub = /wp011_runs\.py ([\w-]+)/.exec(c);
  if (sub && !runner.includes(`"${sub[1]}": cmd_${sub[1].replace(/-/g, "_")}`)) fails.push(`wp011_runs.py has no command ${sub[1]}`);
  if (/(^|\s)(grep|tail|findstr|python3?)\s/.test(c)) fails.push(`command uses a shell tool or bare python: ${c}`);
  if (/(^|[\\/\s])gate-check\.mjs/.test(c)) fails.push(`command calls gate-check directly: ${c}`);
}
if (!cmds.some((c) => /redact-gate-check\.mjs .*--reverify --approve tests\\gates\\WP-011\\leaf-wp-011\.2\.md --out /.test(c))) fails.push("no redacted gate-check of leaf-wp-011.2");
const part = (p) => { const i = sheet.indexOf(`## Part ${p}`); if (i < 0) return ""; const j = sheet.indexOf("\n## Part ", i + 5); return sheet.slice(i, j < 0 ? undefined : j); };
for (const p of ["A", "B", "C", "D", "E"]) if (!part(p)) fails.push(`no Part ${p}`);
if (!/^## Part B: PC free/m.test(sheet) || !/wp011_runs\.py run-s1/.test(part("B"))) fails.push("session S1 is not under a PC free Part B");
if (!/^## Part D: needs Stephen/m.test(sheet) || !/wp011_runs\.py run-d/.test(part("D"))) fails.push("session D is not under a Part D that needs Stephen");
for (const p of ["A", "C", "E"]) {
  if (!/^## Part \w: windowless/m.test(part(p))) fails.push(`Part ${p} does not say windowless`);
  if (/wp011_runs\.py run-/.test(part(p))) fails.push(`Part ${p} starts a game session`);
}
if (/wp011_runs\.py run-d/.test(part("B")) || /wp011_runs\.py run-s1/.test(part("D"))) fails.push("a session is in the wrong part");
if (argv.includes("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: the sheet passes"); process.exit(1); }
  console.log(`RUNSHEET CONTROL FLAGGED findings=${fails.length}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`RUNSHEET OK gates=${gates.length} commands=${cmds.length}`);
