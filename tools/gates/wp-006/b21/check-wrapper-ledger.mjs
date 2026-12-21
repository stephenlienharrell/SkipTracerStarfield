#!/usr/bin/env node
// leaf-fix-b21.1 G4/G4c (WP-006 b21 fix 3): the bor gate-check wrappers never modify the ledger they are given.
// Fixture: tests/gates/WP-006/fixtures/b21/leaf-fixture-b21.md (G1 passes, G2 fails, G3 is ticked with cloud evidence
// and fails here: the bor case of 2026-12-20, where --reverify un-ticked cloud-met gates and wrote E:\ paths into the
// committed ledgers). The fixture is copied to a temp folder first (the "committed" ledger of the test), approvals go to
// a temp UNLAZY_APPROVAL_DIR, and gate-check runs with --root <repo> --cwd <repo> --reverify --approve.
//   (no args)   each wrapper (wp-006/gate-check-redacted.mjs, wp-200/redact-gate-check.mjs, wp-021/gate-check-redacted.mjs):
//               the ledger is byte-identical afterwards, the wrapper exits 1 (gate-check's code: G2 and G3 unmet), its
//               output file shows "PASS leaf-fixture-b21:G1", "FAIL leaf-fixture-b21:G2", "FAIL leaf-fixture-b21:G3" and
//               the LEDGER UNCHANGED line; the same fixture named as a bor ledger (leaf-fixture-b21.2.md, which the bor
//               run sheets commit with its bor ticks) is replaced by the run's copy (G1 ticked, G3 un-ticked,
//               LEDGER UPDATED); then the five bor run sheets that call a wrapper still pass their own checks
//               (wp-200, wp-206, wp-021, wp-044 check-runsheet.mjs; wp-005 check-runbook.mjs on WP-006's bor-run.md);
//               prints WRAPPER LEDGER SAFE OK wrappers=3 runsheets=5
//   --control   gate-check.mjs run directly on the same temp ledger rewrites it (G1 ticked, G3 un-ticked, an EVIDENCE line
//               changed); prints DIRECT GATE-CHECK REWRITES LEDGER (CONTROL FLAGGED)
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, copyFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { REPO_ROOT } from "../../common/python.mjs";

const FIXTURE = path.join(REPO_ROOT, "tests", "gates", "WP-006", "fixtures", "b21", "leaf-fixture-b21.md");
const GATE_CHECK = path.join(REPO_ROOT, "tools", "unlazy", "scripts", "gate-check.mjs");
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");
const ID = "leaf-fixture-b21";

function setup(name = "leaf-fixture-b21.md") {
  const T = mkdtempSync(path.join(os.tmpdir(), "sktr-wrapper-ledger-"));
  const ledger = path.join(T, "ledger", name);
  mkdirSync(path.dirname(ledger), { recursive: true });
  copyFileSync(FIXTURE, ledger);
  const env = { ...process.env, UNLAZY_APPROVAL_DIR: path.join(T, "approved") };
  return { T, ledger, env, gc: ["--root", REPO_ROOT, "--cwd", REPO_ROOT, "--reverify", "--approve", "--timeout", "120", ledger] };
}

const failures = [];
if (!process.argv.includes("--control")) {
  const wrappers = [
    ["wp-006/gate-check-redacted.mjs", (out, gc) => ["--out", out, "--", ...gc]],
    ["wp-200/redact-gate-check.mjs", (out, gc) => [...gc, "--out", out]],
    ["wp-021/gate-check-redacted.mjs", (out, gc) => ["--out", out, "--", ...gc]],
  ];
  const runW = (rel, argv, W) => {
    const out = path.join(W.T, "out", "gate-check.txt");
    const r = spawnSync(process.execPath, [path.join(REPO_ROOT, "tools", "gates", ...rel.split("/")), ...argv(out, W.gc)],
      { cwd: REPO_ROOT, env: W.env, encoding: "utf8", timeout: 300000 });
    return { r, text: existsSync(out) ? readFileSync(out, "utf8") : "" };
  };
  for (const [rel, argv] of wrappers) {
    let W = setup();
    try {
      const before = sha(W.ledger);
      const { r, text } = runW(rel, argv, W);
      if (sha(W.ledger) !== before) failures.push(rel + ": the cloud ledger was modified:\n" + readFileSync(W.ledger, "utf8"));
      if (r.status !== 1) failures.push(rel + ": exit " + r.status + " (want gate-check's 1): " + (r.stdout + r.stderr).slice(-800));
      for (const want of ["PASS " + ID + ":G1", "FAIL " + ID + ":G2", "FAIL " + ID + ":G3", "LEDGER UNCHANGED leaf-fixture-b21.md "])
        if (!text.includes(want)) failures.push(rel + ": output file lacks '" + want + "'");
    } finally { rmSync(W.T, { recursive: true, force: true }); }
    W = setup("leaf-fixture-b21.2.md");
    try {
      const { r, text } = runW(rel, argv, W);
      const after = readFileSync(W.ledger, "utf8");
      if (r.status !== 1 || !/^- \[x\] G1:/m.test(after) || !/^- \[ \] G3:/m.test(after) || !text.includes("LEDGER UPDATED leaf-fixture-b21.2.md"))
        failures.push(rel + ": the bor ledger was not updated from the run's copy (exit " + r.status + "): " + text.slice(-600));
    } finally { rmSync(W.T, { recursive: true, force: true }); }
  }
  const sheets = [["tools/gates/wp-200/check-runsheet.mjs"], ["tools/gates/wp-206/check-runsheet.mjs"], ["tools/gates/wp-021/check-runsheet.mjs"],
    ["tools/gates/wp-044/check-runsheet.mjs"], ["tools/gates/wp-005/check-runbook.mjs", "--runbook", "docs/parts/WP-006/bor-run.md", "--ledger", "tests/gates/WP-006/leaf-wp-006.2.md"]];
  for (const [script, ...args] of sheets) {
    const r = spawnSync(process.execPath, [path.join(REPO_ROOT, ...script.split("/")), ...args], { cwd: REPO_ROOT, encoding: "utf8" });
    if (r.status !== 0) failures.push(script + " " + args.join(" ") + ": exit " + r.status + " " + (r.stdout + r.stderr).trim().split(/\r?\n/).slice(-2).join(" | "));
  }
  if (failures.length) { for (const f of failures) console.error("FAIL: " + f); process.exit(1); }
  console.log("WRAPPER LEDGER SAFE OK wrappers=" + wrappers.length + " runsheets=" + sheets.length);
} else {
  const W = setup();
  try {
    const before = readFileSync(W.ledger, "utf8");
    const r = spawnSync(process.execPath, [GATE_CHECK, ...W.gc], { cwd: REPO_ROOT, env: W.env, encoding: "utf8", timeout: 300000 });
    const after = readFileSync(W.ledger, "utf8");
    const g1 = /^- \[x\] G1:/m.test(after), g3 = /^- \[ \] G3:/m.test(after);
    const evChanged = after.split("\n").filter((l) => /^\s+EVIDENCE:/.test(l)).join("\n") !== before.split("\n").filter((l) => /^\s+EVIDENCE:/.test(l)).join("\n");
    if (r.status !== 1 || !g1 || !g3 || !evChanged) {
      console.error(`FAIL: direct gate-check did not rewrite the ledger as expected (exit ${r.status}, G1 ticked ${g1}, G3 un-ticked ${g3}, evidence changed ${evChanged})`);
      process.exit(1);
    }
  } finally { rmSync(W.T, { recursive: true, force: true }); }
  console.log("DIRECT GATE-CHECK REWRITES LEDGER (CONTROL FLAGGED)");
}
