#!/usr/bin/env node
// leaf-fix-b21.1 G9/G9c (WP-006 b21 fix 6): no gate starts a bare Python. On bor a bare python3 (or python) is the
// Microsoft Store alias in WindowsApps even with the venv's Scripts folder first on PATH (the venv has python.exe only).
//   [--ledgers a.md,b.md] [--scripts x.mjs,y.mjs] [--must-flag E_LEDGER,E_SCRIPT]
//   E_LEDGER  a CHECK line of a ledger whose command, or any part after && / || / ;, starts with python, python3 or py
//   E_SCRIPT  a gate script spawns a literal "python"/"python3"/"py" (also behind "process.env.X ||"), or spawns Python
//             without the resolver of tools/gates/common/python.mjs
// Defaults: the ledgers leaf-wp-006.1, leaf-wp-044.1 and leaf-fix-b21.1; the scripts their CHECKs run for Python
// (tools/gates/wp-007/check-release-gate.mjs, tools/gates/wp-006/run-py-tests.mjs, tools/gates/common/run-python.mjs and
// the b21 checkers that run Python). Prints NO BARE PYTHON ledgers=<n>, or in control mode BARE PYTHON CONTROL FLAGGED.
import path from "node:path";
import { readFileSync } from "node:fs";
import { REPO_ROOT } from "../../common/python.mjs";

const opt = (n) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1].split(",").filter(Boolean) : null; };
const ledgers = opt("--ledgers") || ["tests/gates/WP-006/leaf-wp-006.1.md", "tests/gates/WP-044/leaf-wp-044.1.md", "tests/gates/WP-006/leaf-fix-b21.1.md"];
const scripts = opt("--scripts") || ["tools/gates/wp-007/check-release-gate.mjs", "tools/gates/wp-006/run-py-tests.mjs", "tools/gates/common/run-python.mjs",
  "tools/gates/wp-006/b21/check-navm-reencode.mjs", "tools/gates/wp-006/b21/check-deploy-archives.mjs"];
const must = opt("--must-flag") || [];
const read = (f) => readFileSync(path.resolve(REPO_ROOT, f), "utf8").replace(/\r\n?/g, "\n");
const found = [];
const BARE = /^(python3?|py)(\.exe)?(\s|$)/i;

for (const f of ledgers) {
  read(f).split("\n").forEach((l, i) => {
    const m = /^\s+CHECK:\s*(.*)$/.exec(l);
    if (!m) return;
    if (m[1].split(/&&|\|\||;/).some((part) => BARE.test(part.trim()))) found.push(["E_LEDGER", `${f}:${i + 1}: ${m[1]}`]);
  });
}
for (const f of scripts) {
  const t = read(f);
  if (/spawn(?:Sync)?\(\s*(?:process\.env\.\w+\s*\|\|\s*)?["'`](?:python3?|py)(?:\.exe)?["'`]/.test(t)) found.push(["E_SCRIPT", `${f}: spawns a bare python`]);
  else if (!/from "(?:\.\.\/)+(?:common\/)?python\.mjs"|from "\.\/python\.mjs"/.test(t)) found.push(["E_SCRIPT", `${f}: does not use tools/gates/common/python.mjs`]);
}
if (must.length) {
  const codes = new Set(found.map((x) => x[0]));
  for (const x of found) console.log("flagged " + x[0] + " " + x[1]);
  const missing = must.filter((c) => !codes.has(c));
  if (missing.length) { console.error("FAIL: control not flagged: " + missing.join(",")); process.exit(1); }
  console.log("BARE PYTHON CONTROL FLAGGED");
} else {
  if (found.length) { for (const x of found) console.error("FAIL: " + x[0] + " " + x[1]); process.exit(1); }
  console.log("NO BARE PYTHON ledgers=" + ledgers.length);
}
