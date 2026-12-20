#!/usr/bin/env node
// WP-012 leaf-wp-012.1: the cloud unit tests of the bor runner (tests/gates/WP-012/bor/test_wp012_runs.py: render,
// lookup parsing, session chain, shot timing, eyes items, the committed cloud render current). --min <n> tests.
// Prints WP012 RUNNER TESTS OK tests=<n>.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const PY = process.env.PYTHON || (process.platform === "win32" ? path.join(REPO, ".venv", "Scripts", "python.exe") : "python3");
const argv = process.argv.slice(2);
const min = Number(argv.includes("--min") ? argv[argv.indexOf("--min") + 1] : 1);
const r = spawnSync(PY, ["-m", "unittest", "discover", "-s", "tests/gates/WP-012/bor", "-p", "test_*.py"], { cwd: REPO, encoding: "utf8" });
const t = (r.stdout || "") + (r.stderr || "");
const m = t.match(/Ran (\d+) tests?/);
const n = m ? Number(m[1]) : 0;
if (r.status !== 0 || !/\nOK\b/.test(t) || n < min) { console.error(t.split(/\r?\n/).filter((l) => /^(FAIL|ERROR|Ran|OK)/.test(l)).join("\n") || t.slice(-500)); console.error(`FAIL tests=${n} min=${min}`); process.exit(1); }
console.log(`WP012 RUNNER TESTS OK tests=${n}`);
