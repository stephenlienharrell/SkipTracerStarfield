#!/usr/bin/env node
// WP-012 leaf-wp-012.1: the session checks (check-session.mjs) on the committed fixture logs
// (tests/gates/WP-012/fixtures/sessions: invented values in the harness's exact line format, not a bor result).
//   default     every gate passes on the good logs: prints SESSION CHECKS OK gates=8
//   --controls  every mutation of check-session.mjs MUTATIONS is flagged by its gate: prints SESSION CONTROLS FLAGGED n=11
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const GATES = ["run", "arrays", "fill", "kill", "persist", "hold", "reset", "eyes-run"];
const CONTROLS = [["no-done", "run"], ["struct-short", "arrays"], ["fill-miss", "fill"], ["v2-miss", "fill"], ["guard-lost", "kill"],
  ["stack-dump", "kill"], ["av-lost", "persist"], ["days-short", "hold"], ["dead-revived", "hold"], ["reset-missing", "reset"], ["shot-missing", "eyes-run"]];
const run = (args) => spawnSync(process.execPath, [path.join(HERE, "check-session.mjs"), "--fixture", ...args], { cwd: REPO, encoding: "utf8" });
const fails = [];
if (process.argv.includes("--controls")) {
  for (const [m, g] of CONTROLS) { const r = run(["--gate", g, "--mutate", m, "--must-flag"]); if (r.status !== 0 || !/CONTROL FLAGGED/.test(r.stdout)) fails.push(`${m}: not flagged by ${g}: ${(r.stdout + r.stderr).trim()}`); else console.log(r.stdout.trim()); }
  if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
  console.log(`SESSION CONTROLS FLAGGED n=${CONTROLS.length}`);
} else {
  for (const g of GATES) { const r = run(["--gate", g]); if (r.status !== 0) fails.push(`${g}: ${(r.stdout + r.stderr).trim()}`); else console.log(r.stdout.trim()); }
  if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
  console.log(`SESSION CHECKS OK gates=${GATES.length}`);
}
