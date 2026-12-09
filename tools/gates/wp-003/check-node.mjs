#!/usr/bin/env node
// leaf-wp-003.1:G7. Node 16 or newer runs the vendored checker: the running Node is >= 16, and
// `gate-check.mjs --status` parses the sample ledger (tests/gates/WP-003/sample/GATES.md) with the
// same Node, without executing any CHECK, and reports its gates. Prints NODE OK only after every
// assertion passes.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fromRoot, finish, run } from "./lib.mjs";

const CHECKER = fromRoot("tools", "unlazy", "scripts", "gate-check.mjs");
const SAMPLE = fromRoot("tests", "gates", "WP-003", "sample", "GATES.md");

run(() => {
  const failures = [];
  const major = Number(process.versions.node.split(".")[0]);
  console.log("node " + process.version + " on " + process.platform + " " + process.arch);
  if (!(major >= 16)) failures.push("Node " + process.version + " is older than 16");

  // --status never executes, approves or writes. Exit 0 = all met, 1 = unmet; 2 = parse/usage error.
  const r = spawnSync(process.execPath, [CHECKER, "--status", SAMPLE], { encoding: "utf8", windowsHide: true });
  const out = String(r.stdout) + String(r.stderr);
  if (r.error) failures.push("could not start the checker: " + r.error.message);
  if (r.status !== 0 && r.status !== 1) failures.push("gate-check --status exited " + r.status + " (parse or usage error)");
  // The gate ids are read from the sample itself, so the check follows the file, not this script.
  const ids = [...readFileSync(SAMPLE, "utf8").matchAll(/^- \[[ xX]\] ([A-Za-z0-9_.-]+):/gm)].map((m) => m[1]);
  if (!ids.length) failures.push("sample ledger has no gates");
  if (!new RegExp("GATES\\.md: " + ids.length + " gates").test(out)) failures.push("gate-check --status did not report " + ids.length + " gates");
  // Met gates are not listed by id, so check the counts: unmet + met must equal the gates in the file.
  const counts = /UNMET: (\d+) \(met: (\d+)\)/.exec(out);
  if (counts) {
    if (Number(counts[1]) + Number(counts[2]) !== ids.length) failures.push("gate-check --status counts " + counts[0] + " do not add up to " + ids.length);
  } else if (!/ALL MET/.test(out)) failures.push("gate-check --status printed neither an UNMET count nor ALL MET");
  finish(failures, "NODE OK");
});
