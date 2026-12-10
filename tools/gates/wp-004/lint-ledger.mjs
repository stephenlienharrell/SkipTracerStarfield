#!/usr/bin/env node
// leaf-wp-004.1/.2 G0/B0: the vendored unlazy gate-lint in strict mode on a ledger, where the only findings allowed are
// [manual-gate] warnings for the gates named with --manual (MASTER-PLAN section 1.1: manual gates only where no command
// can decide; BUILDER-COMMON: manual-gate warnings are acceptable, zero errors). Any other warning or any error fails.
//   <ledger.md> [--manual G20,B17]
// Prints LEDGER LINT OK manual=<n>.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { parseArgs, finish, REPO_ROOT, fromRoot } from "./lib.mjs";

const { pos, flags } = parseArgs(process.argv.slice(2), ["--manual"]);
const allowed = new Set((flags["--manual"] || "").split(",").filter(Boolean));
const r = spawnSync(process.execPath, [path.join(REPO_ROOT, "tools", "unlazy", "scripts", "gate-lint.mjs"), "--strict", fromRoot(pos[0])], { cwd: REPO_ROOT, encoding: "utf8" });
const out = ((r.stdout || "") + (r.stderr || "")).split(/\r?\n/);
const fails = [];
let manual = 0;
for (const line of out) {
  const m = /^\s+(ERROR|WARN)\s+(\S+?):\s.*\[([\w-]+)\]\s*$/.exec(line);
  if (!m) continue;
  if (m[1] === "WARN" && m[3] === "manual-gate" && allowed.has(m[2])) { manual++; continue; }
  fails.push(line.trim());
}
if (r.status !== 0 && !out.some((l) => /^LINT FINDINGS: 0 error\(s\)/.test(l)) && !out.some((l) => /^LINT OK/.test(l))) fails.push(`gate-lint exited ${r.status}: ${out.filter(Boolean).slice(-1)[0]}`);
if (manual !== allowed.size) fails.push(`expected ${allowed.size} manual-gate warning(s) (${[...allowed].join(",")}), saw ${manual}`);
finish(fails, `LEDGER LINT OK manual=${manual}`);
