#!/usr/bin/env node
// leaf-fix-b21.1 G5/G5c: the bor run sheets of the WP-006 b21 fixes.
//   [--sheet <file>]... (default docs/parts/WP-006/b21-fixes.md and docs/parts/WP-006/integration-bor.md)
//   [--must-flag CODE,...]   control mode: each named code must be raised on the given sheet(s)
// Rules, on the lines inside ``` blocks (the commands bor runs in cmd.exe) and on the prose:
//   E_PYTHON       a command runs a bare python / python3 / py (only .venv\Scripts\python.exe; WP-006 b21 fix 6)
//   E_GATECHECK    a command runs tools\unlazy\scripts\gate-check.mjs directly (only through a redacting wrapper)
//   E_LEDGER_SAFE  a sheet that runs a gate-check wrapper does not say that the wrapper never modifies the committed
//                  ledger (b21 fix 3)
//   E_NAVMESH      a sheet runs tools\build.ps1 with no navmesh config before it (a config-update.mjs line or the
//                  navmeshFrom key named above the build.ps1 line; b21 fix 2)
// Prints B21 RUNSHEET OK sheets=<n>, or in control mode B21 RUNSHEET CONTROL FLAGGED.
import path from "node:path";
import { readFileSync } from "node:fs";
import { REPO_ROOT } from "../../common/python.mjs";

const argv = process.argv.slice(2);
const sheets = [], must = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--sheet") sheets.push(argv[++i]);
  else if (argv[i] === "--must-flag") must.push(...argv[++i].split(",").filter(Boolean));
}
if (!sheets.length) sheets.push("docs/parts/WP-006/b21-fixes.md", "docs/parts/WP-006/integration-bor.md");

export function check(text, name) {
  const found = [];
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  let inCode = false, navCfg = false, wrapper = false;
  lines.forEach((l, i) => {
    const at = `${name}:${i + 1}`;
    if (/^\s*```/.test(l)) { inCode = !inCode; return; }
    if (/navmeshFrom/.test(l) || (inCode && /config-update\.mjs/.test(l))) navCfg = true;
    if (!inCode) return;
    const bare = l.replace(/\.venv[\\/]Scripts[\\/]python\.exe/gi, "VENVPY");
    if (/(^|[\s&|(;])(python3?|py)(\.exe)?(\s|$)/i.test(bare)) found.push(["E_PYTHON", at + ": " + l.trim()]);
    if (/unlazy[\\/]scripts[\\/]gate-check\.mjs/i.test(l)) found.push(["E_GATECHECK", at + ": " + l.trim()]);
    if (/(gate-check-redacted|redact-gate-check)\.mjs/i.test(l)) wrapper = true;
    if (/tools[\\/]build\.ps1/i.test(l) && !navCfg) found.push(["E_NAVMESH", at + ": build.ps1 with no navmesh config step before it"]);
  });
  if (wrapper && !/never modifies the committed ledger/i.test(text)) found.push(["E_LEDGER_SAFE", name + ": runs a gate-check wrapper but does not say it never modifies the committed ledger"]);
  return found;
}

const all = [];
for (const s of sheets) all.push(...check(readFileSync(path.resolve(REPO_ROOT, s), "utf8"), s));
if (must.length) {
  const codes = new Set(all.map((f) => f[0]));
  const missing = must.filter((c) => !codes.has(c));
  for (const f of all) console.log("flagged " + f[0] + " " + f[1]);
  if (missing.length) { console.error("FAIL: control not flagged: " + missing.join(",")); process.exit(1); }
  console.log("B21 RUNSHEET CONTROL FLAGGED");
} else {
  if (all.length) { for (const f of all) console.error("FAIL: " + f[0] + " " + f[1]); process.exit(1); }
  console.log("B21 RUNSHEET OK sheets=" + sheets.length);
}
