#!/usr/bin/env node
// leaf-prep-b1-tooling:G13, G14 (WP-007 draft). Runs tools/lint/console-safe.mjs --scripts on fixture trees, both
// through its exported function and through its command line (exit code and summary line).
//   --clean <dir>     no finding at all, at least 5 scripts read, CLI exit 0 with "LINT OK"; prints LINT CLEAN OK
//   --controls <dir>  <dir>/expected.json maps each file to the exact set of rule ids it must get; every script rule
//                     the lint documents must be exercised by some control; CLI exit 1 with "LINT FAILED";
//                     prints CONTROL FLAGGED
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs, finish, fromRoot, readText, REPO_ROOT } from "./lib.mjs";
import { lintScripts } from "../../lint/console-safe.mjs";

const SCRIPT_RULES = ["debug-notification", "debug-messagebox", "import-debug", "debug-other", "log-string", "fragment-logic",
  "fragment-calls", "guard-latent", "guard-call", "guard-order", "guard-menu", "ref-array", "ref-struct-member", "encounter-ref",
  "setlinkedref-promote", "sfse-call", "native-decl"];

const { flags } = parseArgs(process.argv.slice(2), ["--clean", "--controls"]);
const failures = [];
const cli = (dir) => spawnSync(process.execPath, [fromRoot("tools/lint/console-safe.mjs"), "--scripts", dir], { encoding: "utf8", cwd: REPO_ROOT });
// every documented rule id must appear in the lint's header comment and code
const src = readText(fromRoot("tools/lint/console-safe.mjs"));
for (const r of SCRIPT_RULES) if ((src.match(new RegExp('"' + r + '"', "g")) || []).length < 1 || !src.includes("//   " + r)) failures.push("rule " + r + " is not both documented and emitted by console-safe.mjs");

if (flags["--clean"]) {
  const dir = fromRoot(flags["--clean"]);
  const r = lintScripts(dir);
  if (r.files < 5) failures.push("only " + r.files + " scripts in the clean fixture");
  for (const f of r.findings) failures.push("clean fixture flagged: " + f.rule + " " + f.file + ":" + f.line + " " + f.msg);
  const c = cli(dir);
  if (c.status !== 0 || !/^LINT OK scripts=\d+/m.test(c.stdout)) failures.push("CLI on the clean fixture: exit " + c.status + " " + c.stdout + c.stderr);
  finish(failures, "LINT CLEAN OK", ["scripts=" + r.files]);
} else if (flags["--controls"]) {
  const dir = fromRoot(flags["--controls"]);
  const expected = JSON.parse(readText(path.join(dir, "expected.json"))).files;
  const r = lintScripts(dir);
  const got = new Map();
  for (const f of r.findings) { if (!got.has(f.file)) got.set(f.file, new Set()); got.get(f.file).add(f.rule); }
  for (const [file, rules] of Object.entries(expected)) {
    const have = [...(got.get(file) || [])].sort().join(",");
    const want = [...new Set(rules)].sort().join(",");
    if (have !== want) failures.push(file + ": got [" + have + "], want [" + want + "]");
    else console.log("flagged " + file + ": " + want);
  }
  for (const file of got.keys()) if (!(file in expected)) failures.push(file + " flagged but not in expected.json");
  if (r.files !== Object.keys(expected).length) failures.push(r.files + " scripts but " + Object.keys(expected).length + " entries in expected.json");
  const covered = new Set(Object.values(expected).flat());
  for (const rule of SCRIPT_RULES) if (!covered.has(rule)) failures.push("no positive control for rule " + rule);
  const c = cli(dir);
  if (c.status !== 1 || !/^LINT FAILED findings=\d+/m.test(c.stdout)) failures.push("CLI on the bad fixture: exit " + c.status);
  finish(failures, "CONTROL FLAGGED");
} else {
  console.error("usage: --clean <dir> | --controls <dir>");
  process.exitCode = 2;
}
