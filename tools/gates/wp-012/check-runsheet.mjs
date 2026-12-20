#!/usr/bin/env node
// WP-012 leaf-wp-012.1: the bor run sheet docs/parts/WP-012/bor-run.md is complete and runnable:
//   every gate of tests/gates/WP-012/leaf-wp-012.2.md is named on a "Gates:" line (and no other); every repo script a
//   command names exists; every wp012_runs.py subcommand used exists in the runner; the game sessions
//   (wp012_runs.py run) are only in Parts D and E and the SF1Edit lookup only in Part B, all three marked PC free;
//   Parts A, C, F say windowless; computer use appears only in Part E; gate-check output goes through
//   tools\gates\wp-200\redact-gate-check.mjs; no command uses grep, tail, findstr or a bare python.
// Prints RUNSHEET OK gates=<n> commands=<n>. --sheet <file> checks another sheet; --must-flag (positive control)
// prints RUNSHEET CONTROL FLAGGED only when that sheet has findings.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const argv = process.argv.slice(2);
const si = argv.indexOf("--sheet");
const sheet = fs.readFileSync(si >= 0 ? path.resolve(REPO, argv[si + 1]) : path.join(REPO, "docs", "parts", "WP-012", "bor-run.md"), "utf8").replace(/\r\n/g, "\n");
const ledger = fs.readFileSync(path.join(REPO, "tests", "gates", "WP-012", "leaf-wp-012.2.md"), "utf8");
const runner = fs.readFileSync(path.join(REPO, "tests", "gates", "WP-012", "bor", "wp012_runs.py"), "utf8");
const fails = [];
const gates = [...ledger.matchAll(/^- \[[ x]\] (B\w+):/gm)].map((m) => m[1]);
const named = new Set([...sheet.matchAll(/Gates: (B\w+(?:,\s*B\w+)*)/g)].flatMap((m) => m[1].split(/,\s*/).map((s) => s.trim())));
for (const g of gates) if (!named.has(g)) fails.push(`gate ${g} is not on a Gates: line`);
for (const g of named) if (!gates.includes(g)) fails.push(`Gates: line names ${g}, which the ledger does not have`);
const parts = {};
for (const chunk of sheet.split(/\n(?=## Part )/).slice(1)) parts[chunk.match(/^## Part (\w)/)[1]] = chunk;
const cmdsOf = (t) => [...t.matchAll(/```\n([\s\S]*?)```/g)].flatMap((m) => m[1].split("\n").map((l) => l.trim()).filter(Boolean));
const cmds = cmdsOf(sheet);
for (const c of cmds) {
  for (const m of c.matchAll(/(?:^|\s)((?:tools|tests)\\[\w\\.-]+\.(?:mjs|py|pas|ps1))/g)) if (!fs.existsSync(path.join(REPO, ...m[1].split("\\")))) fails.push(`missing script ${m[1]}`);
  const sub = /wp012_runs\.py (\w+)/.exec(c);
  if (sub && !new RegExp(`"${sub[1]}": cmd_${sub[1]}`).test(runner)) fails.push(`wp012_runs.py has no command ${sub[1]}`);
  if (/(^|\s)(grep|tail|findstr|python3?)\s/.test(c)) fails.push(`command uses a shell tool or bare python: ${c}`);
  if (/(^|[\\/\s])gate-check\.mjs/.test(c)) fails.push(`command calls gate-check directly: ${c}`);
}
if (!cmds.some((c) => /redact-gate-check\.mjs .*--reverify --approve tests\\gates\\WP-012\\leaf-wp-012\.2\.md --out /.test(c))) fails.push("no redacted gate-check of leaf-wp-012.2");
for (const p of ["A", "B", "C", "D", "E", "F"]) if (!parts[p]) fails.push(`no Part ${p}`);
for (const p of ["A", "C", "F"]) if (parts[p] && !/^## Part \w[^\n]*windowless/.test(parts[p])) fails.push(`Part ${p} does not say windowless`);
for (const p of ["B", "D", "E"]) if (parts[p] && !/^## Part \w[^\n]*PC free/.test(parts[p])) fails.push(`Part ${p} does not say PC free`);
for (const [p, t] of Object.entries(parts)) {
  const c = cmdsOf(t);
  if (c.some((x) => /wp012_runs\.py run\b/.test(x)) && !["D", "E"].includes(p)) fails.push(`a game session in Part ${p}`);
  if (c.some((x) => /sktr_xedit\.ps1/.test(x)) && p !== "B") fails.push(`SF1Edit in Part ${p}`);
  if (/computer use/i.test(t) && p !== "E") fails.push(`computer use in Part ${p}`);
}
if (!(parts.D && cmdsOf(parts.D).some((x) => /wp012_runs\.py run$/.test(x)))) fails.push("Part D does not run the four sessions");
if (!(parts.E && cmdsOf(parts.E).some((x) => /wp012_runs\.py run --only eyes$/.test(x)))) fails.push("Part E does not run the eyes session");
if (argv.includes("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: the sheet passes"); process.exit(1); }
  console.log(`RUNSHEET CONTROL FLAGGED findings=${fails.length} first=${fails[0]}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`RUNSHEET OK gates=${gates.length} commands=${cmds.length}`);
