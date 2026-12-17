#!/usr/bin/env node
// WP-023 leaf-wp-023.1: the bor run sheet docs/parts/WP-023/bor-run.md is complete and runnable:
//   every gate of tests/gates/WP-023/leaf-wp-023.2.md is named on a "Gates:" line and no other;
//   every repo script a command names exists, and every wp023_voice.py subcommand and check-evidence step it uses exists;
//   the window steps are marked: the game sessions (wp023_voice.py run) only in Part G, which needs "PC free";
//   SF1Edit (sktr_xedit) only in Part W1; the CK only in Part W2; Parts A, C, D and E say windowless;
//   gate-check output only through tools\gates\wp-200\redact-gate-check.mjs, never gate-check.mjs directly;
//   no grep, tail, findstr or bare python (only .venv\Scripts\python.exe); no Wabbajack work folder; nothing downloaded.
//   [--sheet <file>]  check another sheet;  [--must-flag]  positive control: that sheet must have findings
// Prints RUNSHEET OK gates=<n> commands=<n> (or RUNSHEET CONTROL FLAGGED findings=<n>).
import fs from "node:fs";
import path from "node:path";
import { REPO_ROOT, parseArgs, finish } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--sheet"]);
const sheet = fs.readFileSync(flags["--sheet"] ? path.resolve(REPO_ROOT, flags["--sheet"]) : path.join(REPO_ROOT, "docs", "parts", "WP-023", "bor-run.md"), "utf8").replace(/\r\n/g, "\n");
const ledger = fs.readFileSync(path.join(REPO_ROOT, "tests", "gates", "WP-023", "leaf-wp-023.2.md"), "utf8");
const runner = fs.readFileSync(path.join(REPO_ROOT, "tests", "gates", "WP-023", "bor", "wp023_voice.py"), "utf8");
const evid = fs.readFileSync(path.join(REPO_ROOT, "tools", "gates", "wp-023", "check-evidence.mjs"), "utf8");
const fails = [];
const gates = [...ledger.matchAll(/^- \[[ x]\] (B\w+):/gm)].map((m) => m[1]);
const named = new Set([...sheet.matchAll(/Gates: (B\w+(?:, B\w+)*)/g)].flatMap((m) => m[1].split(/,\s*/).map((s) => s.trim())));
for (const g of gates) if (!named.has(g)) fails.push(`gate ${g} is not on a Gates: line`);
for (const g of named) if (!gates.includes(g)) fails.push(`Gates: line names ${g}, which the ledger does not have`);
const parts = {};
for (const m of sheet.split(/^## /m).slice(1)) parts[m.split(/[:\s]/)[1] === undefined ? m : m.split("\n")[0]] = m;
const part = (re) => Object.entries(parts).find(([h]) => re.test(h)) || [null, ""];
const cmdsOf = (txt) => [...txt.matchAll(/```\n([\s\S]*?)```/g)].flatMap((m) => m[1].split("\n").map((l) => l.trim()).filter(Boolean));
const cmds = cmdsOf(sheet);
for (const c of cmds) {
  for (const m of c.matchAll(/(?:^|\s)((?:tools|tests)\\[\w\\.-]+\.(?:mjs|py|pas|ps1))/g)) if (!fs.existsSync(path.join(REPO_ROOT, ...m[1].split("\\")))) fails.push(`missing script ${m[1]}`);
  const sub = /wp023_voice\.py (\w+)/.exec(c);
  if (sub && !new RegExp(`"${sub[1]}": cmd_${sub[1]}`).test(runner)) fails.push(`wp023_voice.py has no command ${sub[1]}`);
  const st = /check-evidence\.mjs --step (\w+)/.exec(c);
  if (st && !new RegExp(`case "${st[1]}"`).test(evid)) fails.push(`check-evidence.mjs has no step ${st[1]}`);
  if (/(^|\s)(grep|tail|findstr|python3?|curl|wget|Invoke-WebRequest)(\s|$)/.test(c)) fails.push(`command uses a shell tool, a download or a bare python: ${c}`);
  if (/(^|[\\/\s])gate-check\.mjs/.test(c)) fails.push(`command calls gate-check directly: ${c}`);
  if (/wabbajack/i.test(c)) fails.push(`command touches a Wabbajack folder: ${c}`);
}
if (!cmds.some((c) => /redact-gate-check\.mjs .*--reverify --approve tests\\gates\\WP-023\\leaf-wp-023\.2\.md --out /.test(c))) fails.push("no redacted gate-check of leaf-wp-023.2");
const [gh, g] = part(/^Part G\b/);
const [w1h, w1] = part(/^Part W1\b/);
const [w2h, w2] = part(/^Part W2\b/);
if (!gh || !/PC free/.test(gh) || !/opens a window|game sessions/.test(gh)) fails.push("no Part G for the game sessions marked PC free");
for (const [h, txt] of Object.entries(parts)) {
  const cs = cmdsOf(txt);
  if (h !== gh && cs.some((c) => /wp023_voice\.py run\b/.test(c))) fails.push(`a game session runs outside Part G (${h})`);
  if (h !== w1h && cs.some((c) => /sktr_xedit/.test(c))) fails.push(`SF1Edit runs outside Part W1 (${h})`);
  if (/^Part [ACDE]\b/.test(h) && !/windowless/.test(h)) fails.push(`${h.split(":")[0]} does not say windowless`);
}
if (!w1h || !/opens a window/.test(w1h)) fails.push("Part W1 (SF1Edit) is not marked as opening a window");
if (!w2h || !/GUI/.test(w2h) || !/Stephen block/.test(w2h)) fails.push("Part W2 (the CK lip run) is not marked GUI and a Stephen block");
if (/computer use/i.test(sheet) && !/No step needs\s+computer use/.test(sheet)) fails.push("the sheet asks for computer use");
if (flags["--must-flag"]) {
  if (!fails.length) finish(["control: the sheet passes"], "");
  else finish([], `RUNSHEET CONTROL FLAGGED findings=${fails.length}`, fails.map((f) => "flagged: " + f));
} else finish(fails, `RUNSHEET OK gates=${gates.length} commands=${cmds.length}`);
