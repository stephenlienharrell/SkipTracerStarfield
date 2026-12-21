#!/usr/bin/env node
// leaf-wp-006.1 G22 and leaf-fix-b21.1 G7/G7c: the Python suites WP-006 touches stay green: tools/records (cells, refs,
// terminal copyFrom, navmesh carry-over, next-free; WP-141 fixtures), tools/pc (sktr_log.py reads the retail
// "[hh:mm:ss]" log form), the WP-005 run driver (wp006_runs.py imports its helpers) and the WP-006 run driver.
// Python: tools/gates/common/python.mjs (SKTR_PYTHON, else the repo venv; never a bare python on Windows).
//
// Per suite, two independent measurements (WP-006 b21 fix 5: the gate pinned records=153, and every wave-2 branch that
// adds a test broke it):
//   collected  a separate Python process discovers the suite and lists its test ids (unittest loader, no run);
//   ran        "python -m unittest discover" runs it; "Ran <n> tests" and a final OK line.
// The suite passes when it ran OK, ran == collected (nothing dropped or added between discovery and run), collected has
// no unittest.loader._FailedTest entry (a module that fails to import), and ran >= its floor. The floors are the counts
// measured 2026-12-20 at the WP-006 integration (records 153, pc 123, wp005 17, wp006 12); a suite may grow, never shrink
// below them. Prints the measured counts, then
//   PY TESTS OK floors=records>=153,pc>=123,wp005>=17,wp006>=12 ran=collected
//   --control  G7c: a floor one above the measured records count (E_FLOOR), a temp suite with a module that fails to
//              import (E_SUITE) and an empty temp suite (E_EMPTY) must each be flagged; prints
//              PY TESTS CONTROL FLAGGED E_FLOOR,E_SUITE,E_EMPTY
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { pythonCmd, REPO_ROOT } from "../common/python.mjs";

const FLOORS = { records: 153, pc: 123, wp005: 17, wp006: 12 };
const fromRoot = (...p) => path.join(REPO_ROOT, ...p);
const SUITES = [["records", fromRoot("tools", "records", "tests")], ["pc", fromRoot("tools", "pc", "tests")],
  ["wp005", fromRoot("tests", "gates", "WP-005", "bor")], ["wp006", fromRoot("tests", "gates", "WP-006", "bor")]];

const COLLECT = "import sys, unittest\n" +
  "def walk(s):\n" +
  "    for t in s:\n" +
  "        yield from (walk(t) if isinstance(t, unittest.TestSuite) else [t])\n" +
  "d = sys.argv[1]\n" +
  "ids = [t.id() for t in walk(unittest.defaultTestLoader.discover(d, top_level_dir=d))]\n" +
  "print('COLLECTED %d' % len(ids))\n" +
  "for i in ids: print('ID ' + i)\n";

function py(args) {
  const r = spawnSync(pythonCmd(), ["-X", "utf8", ...args], {
    cwd: REPO_ROOT, encoding: "utf8", timeout: 600000, windowsHide: true, maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1", PYTHONIOENCODING: "utf-8" },
  });
  if (r.error) throw new Error("cannot run Python: " + r.error.message);
  return { code: r.status, out: r.stdout || "", err: r.stderr || "" };
}

// -> { name, ran, collected, problems: ["E_CODE: message"] }
export function measure(name, dir, floor) {
  const problems = [];
  const c = py(["-c", COLLECT, dir]);
  const cm = /^COLLECTED (\d+)$/m.exec(c.out);
  const collected = cm ? Number(cm[1]) : NaN;
  const failedImports = (c.out.match(/^ID unittest\.loader\._FailedTest\.(\S+)/gm) || []).map((l) => l.split(".").pop());
  if (c.code !== 0 || !cm) problems.push(`E_SUITE: ${name}: collection failed: ${(c.err || c.out).trim().split(/\r?\n/).slice(-2).join(" | ")}`);
  if (failedImports.length) problems.push(`E_SUITE: ${name}: module(s) failed to import: ${failedImports.join(", ")}`);
  const r = py(["-m", "unittest", "discover", "-s", dir, "-t", dir]);
  const rm = /^Ran (\d+) tests? in/m.exec(r.err);
  const ran = rm ? Number(rm[1]) : NaN;
  if (r.code !== 0 || !/^OK\b/m.test(r.err)) problems.push(`E_SUITE: ${name}: ${r.err.trim().split(/\r?\n/).slice(-3).join(" | ")}`);
  if (cm && rm && ran !== collected) problems.push(`E_COUNT: ${name}: ran ${ran} tests, collected ${collected}`);
  if (cm && collected === 0) problems.push(`E_EMPTY: ${name}: no tests collected`);
  if (rm && ran < floor) problems.push(`E_FLOOR: ${name}: ran ${ran} tests, floor ${floor}`);
  return { name, ran, collected, problems };
}

if (!process.argv.includes("--control")) {
  const problems = [], counts = [];
  for (const [name, dir] of SUITES) {
    const m = measure(name, dir, FLOORS[name]);
    counts.push(`${name}=${m.ran}/${m.collected}`);
    problems.push(...m.problems);
  }
  console.log("measured (ran/collected): " + counts.join(" "));
  if (problems.length) { for (const p of problems) console.error("FAIL: " + p); process.exit(1); }
  console.log("PY TESTS OK floors=" + Object.entries(FLOORS).map(([k, v]) => `${k}>=${v}`).join(",") + " ran=collected");
} else {
  const want = ["E_FLOOR", "E_SUITE", "E_EMPTY"], seen = new Set(), fails = [];
  const rec = measure("records", SUITES[0][1], FLOORS.records);
  if (rec.problems.length) fails.push("the real records suite fails before the control: " + rec.problems.join("; "));
  const over = measure("records", SUITES[0][1], rec.ran + 1);
  if (over.problems.some((p) => p.startsWith("E_FLOOR"))) seen.add("E_FLOOR");
  for (const [code, files] of [["E_SUITE", { "test_ok.py": "import unittest\nclass A(unittest.TestCase):\n    def test_a(self):\n        pass\n",
    "test_broken.py": "import unittest\nimport sktr_no_such_module\n" }], ["E_EMPTY", {}]]) {
    const T = mkdtempSync(path.join(os.tmpdir(), "sktr-pytests-"));
    try {
      for (const [f, text] of Object.entries(files)) writeFileSync(path.join(T, f), text);
      if (measure("fixture", T, 0).problems.some((p) => p.startsWith(code))) seen.add(code);
    } finally { rmSync(T, { recursive: true, force: true }); }
  }
  for (const w of want) if (!seen.has(w)) fails.push("control not flagged: " + w);
  if (fails.length) { for (const f of fails) console.error("FAIL: " + f); process.exit(1); }
  console.log("PY TESTS CONTROL FLAGGED " + want.join(","));
}
