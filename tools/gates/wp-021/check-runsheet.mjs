#!/usr/bin/env node
// leaf-wp-021.1 (cloud): the bor run sheet and the bor ledger agree, and every command of the sheet can run.
//   E_TAG       every gate of the bor ledger says where it runs: its description starts "(windowless" or "(PC free".
//   E_UNMAPPED  every gate of the bor ledger is named in a "Gates:" line of the run sheet; E_UNKNOWN the other way.
//   E_PATH      every repo script the sheet's command blocks or the ledger's CHECK lines call exists
//               (tools\..., tests\gates\WP-021\bor\..., with \ or /).
//   E_FLAG      every --flag the sheet or a CHECK passes to a tools/gates/wp-021 script appears in that script.
//   E_RAW_GATECHECK  no command calls tools/unlazy/scripts/gate-check.mjs directly: it goes through
//               gate-check-redacted.mjs, which writes C:\Users\USER for the user folder (the repo is public).
//   E_SESSION   every session of the chain (lib.mjs SESSIONS, the same ids as wp021_runs.py) is named in the sheet.
// Options: --runsheet FILE, --ledger FILE, --must-flag CODE,... (control). Token RUNSHEET OK gates=<n> commands=<n>.
import path from "node:path";
import { existsSync } from "node:fs";
import { parseArgs, finish, finishControl, readText, RUNSHEET, WP_DIR, REPO_ROOT, SESSIONS, rel } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--runsheet", "--ledger", "--must-flag"]);
const sheetFile = flags["--runsheet"] ? path.resolve(REPO_ROOT, flags["--runsheet"]) : RUNSHEET;
const ledgerFile = flags["--ledger"] ? path.resolve(REPO_ROOT, flags["--ledger"]) : path.join(WP_DIR, "leaf-wp-021.2.md");
const findings = [];
const add = (code, msg) => findings.push({ code, msg });
const sheet = readText(sheetFile), ledger = readText(ledgerFile);

const gates = new Map();
for (const m of ledger.matchAll(/^- \[[ x]\] (B\d+): (.*)$/gm)) gates.set(m[1], m[2]);
for (const [id, desc] of gates) if (!/^\((windowless|PC free)/.test(desc)) add("E_TAG", `${id} does not start with (windowless or (PC free`);
const named = new Set();
for (const m of sheet.matchAll(/^Gates: (.*)$/gm)) for (const id of m[1].match(/\bB\d+\b/g) || []) named.add(id);
for (const id of gates.keys()) if (!named.has(id)) add("E_UNMAPPED", `${id} is in no Gates: line of ${rel(sheetFile)}`);
for (const id of named) if (!gates.has(id)) add("E_UNKNOWN", `Gates: names ${id}, which the ledger does not hold`);

const commands = [];
let inBlock = false;
for (const line of sheet.split(/\r?\n/)) {
  if (line.startsWith("```")) { inBlock = !inBlock; continue; }
  if (inBlock && line.trim()) commands.push(line.trim());
}
for (const m of ledger.matchAll(/^\s+CHECK: (.*)$/gm)) commands.push(m[1].trim());
for (const cmd of commands) {
  for (const m of cmd.matchAll(/(?:^|\s)((?:tools|tests[\\/]gates[\\/]WP-021[\\/]bor)[\\/][\w.\\/-]+\.(?:mjs|py|pas|ps1))\b/g)) {
    const p = path.join(REPO_ROOT, ...m[1].split(/[\\/]/));
    if (!existsSync(p)) add("E_PATH", `${m[1]} (in: ${cmd})`);
  }
  const own = /tools[\\/]gates[\\/]wp-021[\\/]([\w-]+\.mjs)(.*)$/.exec(cmd);
  if (own) {
    const p = path.join(REPO_ROOT, "tools", "gates", "wp-021", own[1]);
    if (existsSync(p)) {
      const src = readText(p);
      // after a bare " -- " the arguments belong to the wrapped script (gate-check-redacted.mjs -- <gate-check args>)
      for (const f of own[2].split(/\s--(?=\s|$)/)[0].match(/--[\w-]+/g) || []) if (!src.includes(`"${f}"`)) add("E_FLAG", `${own[1]} has no ${f} (in: ${cmd})`);
    }
  }
}
// gate-check prints the approval store under the Windows user folder: the sheet must run it through the redacting wrapper
for (const cmd of commands) if (/tools[\\/]unlazy[\\/]scripts[\\/]gate-check\.mjs/.test(cmd) && !/gate-check-redacted\.mjs/.test(cmd))
  add("E_RAW_GATECHECK", `gate-check without tools/gates/wp-021/gate-check-redacted.mjs (in: ${cmd})`);
for (const sid of SESSIONS) if (!new RegExp("\\b" + sid + "\\b").test(sheet)) add("E_SESSION", `session ${sid} not in the sheet`);

if (flags["--must-flag"]) finishControl(new Set(findings.map((f) => f.code)), flags["--must-flag"]);
else finish(findings.map((f) => `${f.code} ${f.msg}`), `RUNSHEET OK gates=${gates.size} commands=${commands.length}`);
