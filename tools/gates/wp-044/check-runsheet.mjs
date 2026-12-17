#!/usr/bin/env node
// WP-044 leaf-wp-044.1: the bor run sheet docs/parts/WP-044/bor-run.md is complete and runnable:
//   every gate of tests/gates/WP-044/leaf-wp-044.2.md is named on a "Gates:" line and every name there is a gate;
//   every repo script a command names (node tools\..., tests\...\*.py, tools\records\*.py, tools\*.ps1) exists; every
//   wp044_runs.py subcommand used exists in the runner; every check-bor-evidence.mjs mode and check-session.mjs part
//   used exists; the chain is complete (generator build, esm-check, record-esm, build.ps1 without -Release/-Final,
//   harness build/compile/deploy, SF1Edit report + header gate, the session); the SF1Edit steps and the game session
//   are under a "PC free" Part B and Parts A and C say windowless; gate-check output goes through
//   tools\gates\wp-200\redact-gate-check.mjs and no command calls gate-check.mjs directly; no command uses grep, tail,
//   findstr or a bare python (only .venv\Scripts\python.exe); no command line holds -release or -final.
// Prints RUNSHEET OK gates=<n> commands=<n>. --sheet <file> checks another sheet; --must-flag (positive control)
// prints RUNSHEET CONTROL FLAGGED only when that sheet has findings.
import fs from "node:fs";
import path from "node:path";
import { REPO_ROOT, opt, has } from "./lib.mjs";

const R = (...p) => path.join(REPO_ROOT, ...p);
const sheet = fs.readFileSync(opt("--sheet") ? path.resolve(REPO_ROOT, opt("--sheet")) : R("docs", "parts", "WP-044", "bor-run.md"), "utf8").replace(/\r\n/g, "\n");
const ledger = fs.readFileSync(R("tests", "gates", "WP-044", "leaf-wp-044.2.md"), "utf8");
const runner = fs.readFileSync(R("tests", "gates", "WP-044", "bor", "wp044_runs.py"), "utf8");
const evid = fs.readFileSync(R("tools", "gates", "wp-044", "check-bor-evidence.mjs"), "utf8");
const sess = fs.readFileSync(R("tools", "gates", "wp-044", "check-session.mjs"), "utf8");
const fails = [];
const gates = [...ledger.matchAll(/^- \[[ x]\] (B\w+):/gm)].map((m) => m[1]);
const named = new Set([...sheet.matchAll(/Gates: (B\w+(?:, B\w+)*)/g)].flatMap((m) => m[1].split(/,\s*/).map((s) => s.trim())));
for (const g of gates) if (!named.has(g)) fails.push(`gate ${g} is not on a Gates: line`);
for (const g of named) if (!gates.includes(g)) fails.push(`Gates: line names ${g}, which the ledger does not have`);
const blocks = [...sheet.matchAll(/```\n([\s\S]*?)```/g)].map((m) => m[1]);
const cmds = blocks.flatMap((b) => b.split("\n").map((l) => l.trim()).filter(Boolean));
for (const c of cmds) {
  for (const m of c.matchAll(/(?:^|\s)((?:tools|tests)\\[\w\\.-]+\.(?:mjs|py|ps1|pas))/g)) if (!fs.existsSync(R(...m[1].split("\\")))) fails.push(`missing script ${m[1]}`);
  const sub = /wp044_runs\.py (\w+)/.exec(c);
  if (sub && !new RegExp(`"${sub[1]}": cmd_${sub[1]}`).test(runner)) fails.push(`wp044_runs.py has no command ${sub[1]}`);
  const mode = /check-bor-evidence\.mjs --(\w+)/.exec(c);
  if (mode && !new RegExp(`mode === "${mode[1]}"`).test(evid)) fails.push(`check-bor-evidence.mjs has no mode ${mode[1]}`);
  const part = /check-session\.mjs --part (\w+)/.exec(c);
  if (part && !new RegExp(`part === "${part[1]}"`).test(sess)) fails.push(`check-session.mjs has no part ${part[1]}`);
  if (/(^|\s)(grep|tail|findstr|python3?)(\s|$)/.test(c)) fails.push(`command uses a shell tool or bare python: ${c}`);
  if (/(^|[\\/\s])gate-check\.mjs/.test(c)) fails.push(`command calls gate-check directly: ${c}`);
  if (/(^|\s)-(release|final)\b|-Release\b|-Final\b/i.test(c)) fails.push(`command uses an optimising flag: ${c}`);
}
const need = [
  [/sktr_records\.py build --frozen --out tools\\records\\out\\wp044/, "the generator build of SkipTracer.esm"],
  [/tools\\build\\esm-check\.mjs tools\\records\\out\\wp044\\SkipTracer\.esm --masters Starfield\.esm,SFBGS003\.esm/, "the Node header check"],
  [/record-esm\.mjs --esm tools\\records\\out\\wp044\\SkipTracer\.esm .*--manifest plugin\\harvest-manifest\.json/, "the hash record"],
  [/tools\\build\.ps1 -SkipXEdit/, "tools\\build.ps1 (PapyrusCompiler + Archive2)"],
  [/wp044_runs\.py build$/, "the harness build"], [/wp044_runs\.py compile$/, "the harness compile"], [/wp044_runs\.py deploy$/, "the deploy"],
  [/sktr_xedit\.py run SkTr_Report\.pas .*--gate/, "the SF1Edit report gate"], [/SkTr_HeaderGate\.pas/, "the SF1Edit header gate"],
  [/wp044_runs\.py run$/, "the game session"],
  [/redact-gate-check\.mjs .*--reverify --approve tests\\gates\\WP-044\\leaf-wp-044\.2\.md --out /, "the redacted gate-check of leaf-wp-044.2"],
];
for (const [re, what] of need) if (!cmds.some((c) => re.test(c))) fails.push(`no command for ${what}`);
const partB = (sheet.split("## Part B")[1] || "").split("## Part C")[0];
if (!/PC free/.test((sheet.split("## Part B")[1] || "").split("\n")[0])) fails.push("Part B's heading does not say PC free");
const outsideB = sheet.replace(partB, "");
for (const re of [/wp044_runs\.py run/, /sktr_xedit/]) {
  if (!re.test(partB)) fails.push(`${re.source} is not under Part B`);
  const outCmds = [...outsideB.matchAll(/```\n([\s\S]*?)```/g)].map((m) => m[1]).join("\n");
  if (re.test(outCmds)) fails.push(`${re.source} appears outside Part B`);
}
for (const part of ["## Part A", "## Part C"]) if (!new RegExp(part + "[^\\n]*windowless").test(sheet)) fails.push(`${part} does not say windowless`);
if (has("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: the sheet passes"); process.exit(1); }
  console.log(`RUNSHEET CONTROL FLAGGED findings=${fails.length}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`RUNSHEET OK gates=${gates.length} commands=${cmds.length}`);
