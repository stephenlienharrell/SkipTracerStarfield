#!/usr/bin/env node
// leaf-wp-200.1 G11b (cloud): stronger than the 20-sample compare (which looks at one line per script): for every
// sample and probe, the SET of lines on which the cloud checker reports an error equals the set of lines on which the
// CK compiler reported one in its committed logs (tests/gates/WP-200/evidence/ck-logs, leaf-wp-200.2 on bor).
// Errors are this script's own (diagnostics for other files are ignored on both sides); a line counts once however
// many errors it has (the CK printed some twice).
//   [--ck-logs <dir>]   default tests/gates/WP-200/evidence/ck-logs
//   --control           positive control: the same comparison against a copy of the logs where one sample's log
//                       gains an extra CK error line; exactly that sample must differ
// Cloud only (runs the checker). Prints one SAMESET/DIFFSET line per script, then ERROR SETS MATCH scripts=<n>, or
// CONTROL FLAGGED ERROR SET with --control.
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { REPO_ROOT, loadSamples, fromRoot, finish } from "./lib.mjs";
import { parseCkOutput, diagIsFile } from "../../papyrus-check/lib.mjs";
import { logNameOf } from "./ck-run.mjs";

const argv = process.argv.slice(2);
const control = argv.includes("--control");
let logs = path.resolve(REPO_ROOT, argv.includes("--ck-logs") ? argv[argv.indexOf("--ck-logs") + 1] : path.join("tests", "gates", "WP-200", "evidence", "ck-logs"));
const manifest = loadSamples();
const entries = [...manifest.samples, ...(manifest.probes || [])];
const tmp = mkdtempSync(path.join(os.tmpdir(), "sktr-wp200-allerr-"));
const fails = [];
try {
  let planted = null;
  if (control) {
    const copy = path.join(tmp, "ck-logs");
    cpSync(logs, copy, { recursive: true });
    planted = manifest.samples.find((s) => s.kind === "clean");
    const lf = path.join(copy, logNameOf(planted));
    // an absolute Windows path, as the CK prints them
    writeFileSync(lf, readFileSync(lf, "utf8") + `\nE:\\Control\\repo\\${planted.file.split("/").join("\\")}(999,0): (control) extra error\n`);
    logs = copy;
  }
  const allFile = path.join(tmp, "all-errors.json");
  const r = spawnSync(process.execPath, [path.join(REPO_ROOT, "tools", "papyrus-check", "check.mjs"), "--quiet", "--all-errors", allFile,
    ...entries.map((e) => fromRoot(e.file))], { cwd: REPO_ROOT, encoding: "utf8" });
  if (r.status !== 0 && r.status !== 1) fails.push(`checker exited ${r.status}: ${(r.stderr || r.stdout || "").trim().split("\n").slice(-3).join(" | ")}`);
  else {
    const cloudAll = JSON.parse(readFileSync(allFile, "utf8"));
    const diffs = [];
    for (const e of entries) {
      const cloud = [...new Set((cloudAll[e.file] || []).map((x) => x.line))].sort((a, b) => a - b);
      const t = readFileSync(path.join(logs, logNameOf(e)), "utf8");
      const cwd = ((/^CWD=(.*)$/m.exec(t) || [])[1] || "").replace(/\r$/, "");
      const ck = [...new Set(parseCkOutput(t).errors.filter((x) => diagIsFile(x.file, cwd, e.file)).map((x) => x.line))].sort((a, b) => a - b);
      const same = JSON.stringify(cloud) === JSON.stringify(ck);
      if (!same) diffs.push(e.id);
      console.log(`${same ? "SAMESET" : "DIFFSET"} ${e.id} cloud=${JSON.stringify(cloud)} ck=${JSON.stringify(ck)} ${e.file}`);
    }
    if (control) {
      if (diffs.length === 1 && diffs[0] === planted.id) console.log("CONTROL FLAGGED ERROR SET");
      else fails.push(`control expected only ${planted.id} to differ, saw ${JSON.stringify(diffs)}`);
    } else if (diffs.length) fails.push(`error-line sets differ for ${diffs.join(", ")}`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
if (!control) finish(fails, `ERROR SETS MATCH scripts=${entries.length}`);
else if (fails.length) finish(fails, "");
