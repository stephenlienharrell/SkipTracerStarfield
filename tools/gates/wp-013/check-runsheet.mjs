#!/usr/bin/env node
// WP-013 leaf-wp-013.1: the bor run sheet docs/parts/WP-013/bor-run.md is complete and runnable:
//   every gate of tests/gates/WP-013/leaf-wp-013.2.md is named on a "Gates:" line and every named gate exists; every
//   repo script a command names (node tools\..., tests\...\*.py) exists; every wp013_runs.py subcommand used has a
//   cmd_<name> in the runner and every check-session.mjs --part used is a part the checker knows; game sessions
//   ("wp013_runs.py run") appear only in Part B and Part D, both marked PC free, and computer use only in Part D; Parts
//   A, C and E say windowless; gate-check output goes through tools\gates\wp-200\redact-gate-check.mjs and no command
//   calls gate-check.mjs directly; no command uses grep, tail, findstr or a bare python (only .venv\Scripts\python.exe);
//   the expected numbers the sheet quotes for the plugin hash match the committed hash.
// Prints RUNSHEET OK gates=<n> commands=<n>. --sheet <file> checks another sheet; --must-flag (positive control)
// prints RUNSHEET CONTROL FLAGGED only when that sheet has findings.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const argv = process.argv.slice(2);
if (argv.includes("--control")) {
  // positive control on a temp copy of the real sheet: a findstr pipe, a direct gate-check and a game session in Part C
  const { spawnSync } = await import("node:child_process");
  const os = await import("node:os");
  let t = fs.readFileSync(path.join(REPO, "docs", "parts", "WP-013", "bor-run.md"), "utf8").replace(/\r\n/g, "\n");
  const edits = [["node tools\\gates\\wp-013\\check-session.mjs --part api\n", "node tools\\gates\\wp-013\\check-session.mjs --part api | findstr OK\n.venv\\Scripts\\python.exe tests\\gates\\WP-013\\bor\\wp013_runs.py run --only waitna\n"],
    ["node tools\\gates\\wp-200\\redact-gate-check.mjs --root", "node tools\\unlazy\\scripts\\gate-check.mjs --root"]];
  for (const [a, b] of edits) { if (t.split(a).length !== 2) { console.error("FAIL control edit does not apply once: " + a); process.exit(1); } t = t.replace(a, b); }
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "wp013-sheet-")), "bor-run.md");
  fs.writeFileSync(tmp, t);
  const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "--sheet", tmp, "--must-flag"], { encoding: "utf8" });
  fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  const want = [/shell tool or bare python/, /calls gate-check directly/, /a game session in Part C/, /no redacted gate-check/];
  const miss = want.filter((re) => !re.test(r.stdout));
  if (r.status !== 0 || miss.length) { console.error("FAIL control: " + r.stdout + r.stderr + " missed " + miss.map(String)); process.exit(1); }
  console.log("RUNSHEET CONTROL FLAGGED findstr gate-check session-in-C");
  process.exit(0);
}
const si = argv.indexOf("--sheet");
const sheet = fs.readFileSync(si >= 0 ? path.resolve(REPO, argv[si + 1]) : path.join(REPO, "docs", "parts", "WP-013", "bor-run.md"), "utf8").replace(/\r\n/g, "\n");
const ledger = fs.readFileSync(path.join(REPO, "tests", "gates", "WP-013", "leaf-wp-013.2.md"), "utf8");
const runner = fs.readFileSync(path.join(REPO, "tests", "gates", "WP-013", "bor", "wp013_runs.py"), "utf8");
const checker = fs.readFileSync(path.join(HERE, "check-session.mjs"), "utf8");
const hash = fs.readFileSync(path.join(REPO, "tests", "gates", "WP-013", "proto", "SkTr_Proto_WP013.esm.sha256"), "utf8").slice(0, 12);
const fails = [];
const gates = [...ledger.matchAll(/^- \[[ x]\] (B\w+):/gm)].map((m) => m[1]);
const named = new Set([...sheet.matchAll(/Gates: (B\w+(?:, B\w+)*)/g)].flatMap((m) => m[1].split(/,\s*/).map((s) => s.trim())));
for (const g of gates) if (!named.has(g)) fails.push(`gate ${g} is not on a Gates: line`);
for (const g of named) if (!gates.includes(g)) fails.push(`Gates: line names ${g}, which the ledger does not have`);
const parts = {};
for (const chunk of sheet.split(/\n(?=## )/)) { const m = /^## Part ([A-Z])/.exec(chunk); if (m) parts[m[1]] = chunk; }
const cmdsOf = (t) => [...t.matchAll(/```\n([\s\S]*?)```/g)].flatMap((m) => m[1].split("\n").map((l) => l.trim()).filter(Boolean));
const cmds = cmdsOf(sheet);
const knownParts = [...checker.matchAll(/case "([\w-]+)":/g)].map((m) => m[1]).concat(["report"]);
for (const c of cmds) {
  for (const m of c.matchAll(/(?:^|\s)((?:tools|tests)\\[\w\\.-]+\.(?:mjs|py))/g)) if (!fs.existsSync(path.join(REPO, ...m[1].split("\\")))) fails.push(`missing script ${m[1]}`);
  const sub = /wp013_runs\.py (\w+)/.exec(c);
  if (sub && !new RegExp(`def cmd_${sub[1]}\\(`).test(runner)) fails.push(`wp013_runs.py has no command ${sub[1]}`);
  const part = /check-session\.mjs .*--part ([\w-]+)/.exec(c);
  if (part && !knownParts.includes(part[1])) fails.push(`check-session.mjs has no part ${part[1]}`);
  if (/(^|\s)(grep|tail|findstr|python3?)\s/.test(c)) fails.push(`command uses a shell tool or bare python: ${c}`);
  if (/(^|[\\/\s])gate-check\.mjs/.test(c)) fails.push(`command calls gate-check directly: ${c}`);
}
if (!cmds.some((c) => /redact-gate-check\.mjs .*--reverify --approve tests\\gates\\WP-013\\leaf-wp-013\.2\.md --out /.test(c))) fails.push("no redacted gate-check of leaf-wp-013.2");
for (const p of ["A", "B", "C", "D", "E"]) if (!parts[p]) fails.push(`no Part ${p}`);
for (const p of ["B", "D"]) if (parts[p] && !/^## Part [BD]:[^\n]*PC free/.test(parts[p])) fails.push(`Part ${p} is not marked PC free`);
for (const p of ["A", "C", "E"]) if (parts[p] && !/^## Part [ACE]:[^\n]*windowless/.test(parts[p])) fails.push(`Part ${p} does not say windowless`);
for (const [p, t] of Object.entries(parts)) {
  const runs = cmdsOf(t).filter((c) => /wp013_runs\.py run\b/.test(c));
  if (runs.length && !["B", "D"].includes(p)) fails.push(`a game session in Part ${p}`);
}
if (parts.B && !cmdsOf(parts.B).some((c) => /wp013_runs\.py run$/.test(c))) fails.push("Part B does not run the scripted chain");
if (parts.D && !cmdsOf(parts.D).some((c) => /wp013_runs\.py run --only play$/.test(c))) fails.push("Part D does not run the play session");
for (const p of ["A", "B", "C", "E"]) if (parts[p] && /computer use/i.test(parts[p].replace(/no computer use/gi, ""))) fails.push(`Part ${p} asks for computer use`);
if (!sheet.includes(hash)) fails.push(`the sheet does not quote the recorded plugin hash ${hash}`);
if (!/## What needs Stephen/.test(sheet)) fails.push("no 'What needs Stephen' section");
if (argv.includes("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: the sheet passes"); process.exit(1); }
  for (const f of fails) console.log("flagged " + f);
  console.log(`RUNSHEET CONTROL FLAGGED findings=${fails.length}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`RUNSHEET OK gates=${gates.length} commands=${cmds.length}`);
