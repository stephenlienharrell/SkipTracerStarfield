#!/usr/bin/env node
// Runs the repo's Python (tools/gates/common/python.mjs: SKTR_PYTHON, else the repo venv, never a bare python on
// Windows) with the given arguments, stdio passed through, and exits with its exit code. For ledger CHECK lines, which
// must not start a bare python/python3 (bor finds the Microsoft Store alias; WP-006 b21 fix 6):
//   node tools/gates/common/run-python.mjs tools/records/sktr_records.py plan --frozen ...
// Prints "run-python: <reason>" on stderr and exits 2 when no interpreter can be resolved or started.
import { spawnSync } from "node:child_process";
import { resolvePython } from "./python.mjs";

let py;
try { py = resolvePython(); } catch (e) { console.error("run-python: " + e.message); process.exit(2); }
const r = spawnSync(py.cmd, process.argv.slice(2), {
  stdio: "inherit", cwd: process.cwd(), windowsHide: true,
  env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1", PYTHONIOENCODING: "utf-8" },
});
if (r.error) { console.error("run-python: cannot start " + py.cmd + ": " + r.error.message); process.exit(2); }
process.exit(r.status === null ? 2 : r.status);
