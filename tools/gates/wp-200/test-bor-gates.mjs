#!/usr/bin/env node
// leaf-wp-200.1 G14b: proves the leaf-wp-200.2 gate scripts in the cloud before bor runs them.
//   1. ck-run.mjs with the fake compiler behind a shell wrapper named PapyrusCompiler.exe (POSIX only) writes evidence that check-ck-evidence.mjs accepts;
//   2. positive controls: the same evidence with "-release" added to one log's command is rejected, and so is evidence
//      whose ck-results.csv row was edited away from what its log says (the row must be re-derived from the log);
//   3. record-answer.mjs writes Yes for the equal fixture list and No for the mismatch fixture, and its check mode
//      accepts the written file and rejects a file whose answer was edited.
// Prints BOR GATES OK.
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { REPO_ROOT, finish } from "./lib.mjs";

const fails = [];
const node = (script, args, env = {}) => spawnSync(process.execPath, [path.join(REPO_ROOT, "tools", "gates", "wp-200", script), ...args], { cwd: REPO_ROOT, encoding: "utf8", env: { ...process.env, ...env } });
const tmp = mkdtempSync(path.join(os.tmpdir(), "sktr-wp200-bor-"));
const fx = path.join(REPO_ROOT, "tests", "gates", "WP-200", "fixtures");
try {
  if (process.platform === "win32") {
    console.log("BOR GATES OK (part 1-2 need a POSIX shebang and run in the cloud only; part 3 below)");
  } else {
    const exe = path.join(tmp, "bin", "PapyrusCompiler.exe");
    mkdirSync(path.dirname(exe), { recursive: true });
    // a POSIX shell wrapper named like the real compiler that runs the fake with this Node
    writeFileSync(exe, `#!/bin/sh\nexec "${process.execPath}" "${path.join(fx, "fake-ck", "fake-papyrus-compiler.mjs")}" "$@"\n`);
    chmodSync(exe, 0o755);
    const ev = path.join(tmp, "evidence");
    mkdirSync(path.join(tmp, "vanilla"));
    const r = node("ck-run.mjs", ["--compiler", exe, "--flags", path.join(fx, "fake-ck", "fake.flg"), "--vanilla", path.join(tmp, "vanilla"),
      "--out", path.join(tmp, "pex"), "--results", path.join(ev, "ck-results.csv"), "--logs", path.join(ev, "ck-logs"), "--run", path.join(ev, "ck-run.json")]);
    if (r.status !== 0) fails.push(`ck-run: ${(r.stdout + r.stderr).trim().split("\n").slice(-2).join(" | ")}`);
    const ok = node("check-ck-evidence.mjs", ["--evidence", ev]);
    if (ok.status !== 0 || !/^CK EVIDENCE OK /m.test(ok.stdout)) fails.push(`check-ck-evidence on good evidence: ${(ok.stdout + ok.stderr).trim().split("\n").slice(-2).join(" | ")}`);
    const bad = path.join(tmp, "evidence-bad");
    cpSync(ev, bad, { recursive: true });
    const lf = path.join(bad, "ck-logs", readdirSync(path.join(bad, "ck-logs"))[0]);
    writeFileSync(lf, readFileSync(lf, "utf8").replace(/^(COMMAND=.*)$/m, "$1 -release"));
    const no = node("check-ck-evidence.mjs", ["--evidence", bad]);
    if (no.status === 0 || !/-release\/-final used/.test(no.stderr)) fails.push("check-ck-evidence accepted a -release command");
    const edited = path.join(tmp, "evidence-edited");
    cpSync(ev, edited, { recursive: true });
    const csvFile = path.join(edited, "ck-results.csv");
    const csvText = readFileSync(csvFile, "utf8");
    const flipped = csvText.replace(/^(tests\/gates\/WP-200\/samples\/planted\/[^,]+),FAIL,(\d+),/m, (m0, f, l) => `${f},FAIL,${Number(l) + 1},`);
    if (flipped === csvText) fails.push("positive control: no planted FAIL row to edit");
    writeFileSync(csvFile, flipped);
    const ed = node("check-ck-evidence.mjs", ["--evidence", edited]);
    if (ed.status === 0 || !/is not what its log says/.test(ed.stderr)) fails.push("check-ck-evidence accepted a hand-edited ck-results.csv row");
    const rederived = node("ck-run.mjs", ["--from-logs", path.join(edited, "ck-logs"), "--results", csvFile]);
    const again = node("check-ck-evidence.mjs", ["--evidence", edited]);
    if (rederived.status !== 0 || again.status !== 0) fails.push(`ck-run --from-logs did not restore the list: ${(rederived.stdout + rederived.stderr + again.stderr).trim().split("\n").slice(-2).join(" | ")}`);
  }
  const cloud = path.join("tests", "gates", "WP-200", "results", "cloud.csv");
  const yes = path.join(tmp, "yes.md"), noFile = path.join(tmp, "no.md");
  const a = node("record-answer.mjs", ["--cloud", cloud, "--ck", path.join(fx, "ck-equal.csv"), "--answer", yes, "--write"]);
  if (!/^ANSWER RECORDED Yes matches=20\/20$/m.test(a.stdout)) fails.push(`record-answer equal: ${a.stdout.trim()}`);
  const b = node("record-answer.mjs", ["--cloud", cloud, "--ck", path.join(fx, "ck-mismatch.csv"), "--answer", noFile, "--write"]);
  if (!/^ANSWER RECORDED No matches=18\/20$/m.test(b.stdout)) fails.push(`record-answer mismatch: ${b.stdout.trim()}`);
  const c = node("record-answer.mjs", ["--cloud", cloud, "--ck", path.join(fx, "ck-equal.csv"), "--answer", yes]);
  if (c.status !== 0) fails.push("record-answer check mode rejected its own file");
  writeFileSync(yes, readFileSync(yes, "utf8").replace("**Answer: Yes**", "**Answer: No**"));
  const d = node("record-answer.mjs", ["--cloud", cloud, "--ck", path.join(fx, "ck-equal.csv"), "--answer", yes]);
  if (d.status === 0) fails.push("record-answer check mode accepted an edited answer");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
if (process.platform !== "win32") finish(fails, "BOR GATES OK");
else if (fails.length) finish(fails, "");
