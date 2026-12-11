#!/usr/bin/env node
// leaf-wp-200.1 G15: docs/parts/WP-200/bor-run.md is a windowless shell run sheet for leaf-wp-200.2:
//   - it says cmd.exe and windowless, and names PapyrusCompiler.exe as the compiler;
//   - every command line in its code blocks: starts no Creation Kit, MO2, game or screen tool; never passes -release or
//     -final; and every repo script it runs (node tools\...) exists;
//   - the CK compile goes through ck-run.mjs with the build config, the compare through compare.mjs on cloud.csv and
//     the CK list, the answer through record-answer.mjs --write, and the gate check with --reverify --approve through
//     redact-gate-check.mjs into the evidence file (the Windows user folder redacted; the repo is public), never
//     gate-check.mjs run directly;
//   - every gate id of tests/gates/WP-200/leaf-wp-200.2.md is named on a "Gates:" line, and every script a CHECK of that
//     ledger calls is run somewhere in the sheet.
// Prints RUNSHEET OK steps=<n> commands=<m>.
import { existsSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT, readText, finish } from "./lib.mjs";

const sheet = readText(path.join(REPO_ROOT, "docs", "parts", "WP-200", "bor-run.md"));
const ledger = readText(path.join(REPO_ROOT, "tests", "gates", "WP-200", "leaf-wp-200.2.md"));
const fails = [];
if (!/cmd\.exe/.test(sheet)) fails.push("does not say cmd.exe");
if (!/windowless/i.test(sheet)) fails.push("does not say windowless");
if (!/PapyrusCompiler\.exe/.test(sheet)) fails.push("does not name PapyrusCompiler.exe");
const cmds = [];
const blocks = sheet.split("```");
for (let i = 1; i < blocks.length; i += 2) for (const l of blocks[i].split(/\r?\n/)) if (l.trim()) cmds.push(l.trim());
for (const c of cmds) {
  if (/creationkit|modorganizer|starfield\.exe|sktr_shot|sktr_uia|pywinauto|\bstart\s/i.test(c)) fails.push(`starts a window program: ${c}`);
  if (/(^|\s)-(release|final)(\s|$)/i.test(c)) fails.push(`passes -release/-final: ${c}`);
  for (const m of c.matchAll(/node\s+(tools\\[^\s]+\.mjs)/g)) {
    if (!existsSync(path.join(REPO_ROOT, ...m[1].split("\\")))) fails.push(`runs a missing script ${m[1]}`);
  }
}
const has = (re, what) => { if (!cmds.some((c) => re.test(c))) fails.push(`no command ${what}`); };
has(/node tools\\gates\\wp-200\\ck-run\.mjs --config E:\\SkipTracerDev\\build\.config\.json .*--results tests\\gates\\WP-200\\evidence\\ck-results\.csv/, "running ck-run.mjs with the build config into the evidence folder");
has(/node tools\\gates\\wp-200\\compare\.mjs --cloud tests\\gates\\WP-200\\results\\cloud\.csv --ck tests\\gates\\WP-200\\evidence\\ck-results\.csv/, "comparing the cloud list with the CK list");
has(/node tools\\gates\\wp-200\\record-answer\.mjs .*--write/, "recording the answer");
has(/gate-check\.mjs --root \. --cwd \. --reverify --approve tests\\gates\\WP-200\\leaf-wp-200\.2\.md/, "running the gate check");
has(/^node tools\\gates\\wp-200\\redact-gate-check\.mjs --root \. --cwd \. --reverify --approve tests\\gates\\WP-200\\leaf-wp-200\.2\.md --out tests\\gates\\WP-200\\evidence\\gate-check-leaf-wp-200\.2\.txt$/, "running the gate check through the redacting wrapper into the evidence file");
for (const c of cmds) {
  if (/unlazy\\scripts\\gate-check\.mjs/i.test(c)) fails.push(`runs gate-check.mjs directly (its output names the Windows user folder; use redact-gate-check.mjs): ${c}`);
}
const ids = [...ledger.matchAll(/^- \[[ x]\] (C\d+):/gm)].map((m) => m[1]);
if (!ids.length) fails.push("no gates in leaf-wp-200.2.md");
const named = new Set();
for (const m of sheet.matchAll(/^Gates: (.*)$/gm)) for (const g of m[1].split(/[,\s]+/)) if (g) named.add(g);
for (const id of ids) if (!named.has(id) && !named.has("all")) fails.push(`gate ${id} is on no Gates: line`);
for (const id of ids) if (!named.has(id)) fails.push(`gate ${id} not named explicitly`);
for (const m of ledger.matchAll(/^\s+CHECK: node (\S+\.mjs)/gm)) {
  const win = m[1].split("/").join("\\");
  if (!cmds.some((c) => c.includes(win))) fails.push(`the sheet never runs ${m[1]}`);
}
const steps = (sheet.match(/^### S\d+ /gm) || []).length;
finish(fails, `RUNSHEET OK steps=${steps} commands=${cmds.length}`);
