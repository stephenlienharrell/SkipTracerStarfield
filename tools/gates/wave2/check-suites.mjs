#!/usr/bin/env node
// leaf-wave2-integrate.1 G3/G3c: the records suites pass on the merged tree, each with a count collected by a separate
// process.
//   Python (tools/records/tests): tools/gates/wp-006/run-py-tests.mjs (a separate unittest-loader process lists the ids;
//   "Ran N" must equal it; floors from WP-006 b21) -> records=<ran>/<collected>.
//   .NET (tools/records/SkTrRecords.Tests), in a temp copy of tools/records: `dotnet test --list-tests` counts the tests
//   (collected), `dotnet test -c Release` runs them (its summary: failed 0, total = collected); the committed WP-141
//   evidence (tests/gates/WP-141/records/evidence/dotnet-test.json) must hold the same total, 0 failed.
// Prints SUITES OK python-records=<ran>/<collected> dotnet=<passed>/<collected> evidence=<total>.
//   --control: the temp copy gains one failing [Fact] (E_DOTNET_FAILED with failed=1: only that test fails); prints
//   SUITES CONTROL FLAGGED E_DOTNET_FAILED
import fs from "node:fs";
import path from "node:path";
import { REPO, run, tmpDir, tailOf, exportTree } from "./lib.mjs";

const control = process.argv.includes("--control");
const DOTNET = process.env.SKTR_DOTNET || "dotnet";
const fails = [];
const work = tmpDir("sktr-wave2-suites-");
function dotnetSuite(extra) {
  // a copy of the whole tree (tracked files only): the tests read fixtures by repo-relative paths
  const tree = path.join(work, "tree" + (extra ? "-control" : ""));
  exportTree("WORKTREE", tree);
  const root = path.join(tree, "tools", "records");
  if (extra) fs.writeFileSync(path.join(root, "SkTrRecords.Tests", "Wave2ControlTests.cs"), extra);
  const proj = path.join(root, "SkTrRecords.Tests", "SkTrRecords.Tests.csproj");
  const b = run(DOTNET, ["build", proj, "-c", "Release"], { timeout: 900000 });
  if (b.code !== 0) return { problems: ["E_DOTNET_BUILD: " + tailOf(b.all)] };
  const l = run(DOTNET, ["test", proj, "-c", "Release", "--no-build", "--list-tests"], { timeout: 900000 });
  const listed = (l.out.split(/\r?\n/).filter((x) => /^\s{4}SkTrRecords\.Tests\.\S+$/.test(x))).length;
  const t = run(DOTNET, ["test", proj, "-c", "Release", "--no-build"], { timeout: 900000 });
  const m = /Failed:\s*(\d+),\s*Passed:\s*(\d+),\s*Skipped:\s*(\d+),\s*Total:\s*(\d+)/.exec(t.all);
  const problems = [];
  if (!m) problems.push("E_DOTNET_SUMMARY: " + tailOf(t.all));
  const [failed, passed, skipped, total] = m ? m.slice(1).map(Number) : [NaN, NaN, NaN, NaN];
  if (failed !== 0 || t.code !== 0) problems.push(`E_DOTNET_FAILED: failed=${failed} exit=${t.code}`);
  if (skipped !== 0) problems.push(`E_DOTNET_SKIPPED: ${skipped}`);
  if (!(listed > 0) || total !== listed) problems.push(`E_DOTNET_COUNT: ran ${total}, listed ${listed}`);
  return { problems, listed, passed, total };
}
try {
  if (control) {
    const r = dotnetSuite("namespace SkTrRecords.Tests;\npublic class Wave2ControlTests\n{\n    [Xunit.Fact]\n    public void FailsOnPurpose() => Xunit.Assert.Equal(1, 2);\n}\n");
    if (r.problems.some((p) => p.startsWith("E_DOTNET_FAILED: failed=1 "))) console.log("SUITES CONTROL FLAGGED E_DOTNET_FAILED");
    else { console.error("FAIL control not flagged: " + r.problems.join("; ")); process.exitCode = 1; }
  } else {
    const p = run(process.execPath, [path.join(REPO, "tools", "gates", "wp-006", "run-py-tests.mjs")], { cwd: REPO, timeout: 1800000 });
    const pm = /records=(\d+)\/(\d+)/.exec(p.out);
    if (p.code !== 0 || !pm || pm[1] !== pm[2] || !/^PY TESTS OK /m.test(p.out)) fails.push("E_PY: " + tailOf(p.all));
    const d = dotnetSuite(null);
    fails.push(...d.problems);
    const ev = JSON.parse(fs.readFileSync(path.join(REPO, "tests", "gates", "WP-141", "records", "evidence", "dotnet-test.json"), "utf8"));
    if (!ev.summary || ev.summary.failed !== 0 || ev.summary.total !== d.listed) fails.push(`E_EVIDENCE: committed evidence ${JSON.stringify(ev.summary)}, listed ${d.listed}`);
    if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exitCode = 1; }
    else console.log(`SUITES OK python-records=${pm[1]}/${pm[2]} dotnet=${d.passed}/${d.listed} evidence=${ev.summary.total}`);
  }
} catch (e) { console.error("FAIL " + e.message); process.exitCode = 1; } finally { fs.rmSync(work, { recursive: true, force: true }); }
