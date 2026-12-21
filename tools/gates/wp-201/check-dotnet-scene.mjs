#!/usr/bin/env node
// WP-201: the .NET evidence of tools/records/run_dotnet_tests.py shows every [Fact] of
// tools/records/SkTrRecords.Tests/SceneTests.cs passed, for the current C# source (cloud .NET 10 in leaf-wp-201.1,
// bor in leaf-wp-201.2 B1; the source-hash rule and the whole-suite counts are
// tools/gates/wp-141/records/check-dotnet-evidence.mjs; this script runs it first).
//   [--evidence tests/gates/WP-141/records/evidence/dotnet-test.json] [--host <prefix>] (bor: --host Windows, the
//   evidence must have been recorded on Stephen's PC)
// Prints DOTNET SCENE TESTS PASSED facts=<n>. On the evidence of the source before WP-201 (no SceneTests, another
// source hash) it fails: that is the positive control (--must-flag prints DOTNET SCENE CONTROL FLAGGED).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const argv = process.argv.slice(2);
const i = argv.indexOf("--evidence");
const ev = path.resolve(REPO, i >= 0 ? argv[i + 1] : "tests/gates/WP-141/records/evidence/dotnet-test.json");
const fails = [];
const base = spawnSync(process.execPath, [path.join(REPO, "tools", "gates", "wp-141", "records", "check-dotnet-evidence.mjs"), "--evidence", ev, "--root", "tools/records"], { cwd: REPO, encoding: "utf8" });
if (base.status !== 0 || !/RECORDS DOTNET TESTS PASSED/.test(base.stdout)) fails.push("check-dotnet-evidence: " + (base.stdout + base.stderr).trim().split(/\r?\n/).slice(-2).join(" | "));
const src = fs.readFileSync(path.join(REPO, "tools", "records", "SkTrRecords.Tests", "SceneTests.cs"), "utf8");
const facts = [...src.matchAll(/\[Fact\]\s*public void (\w+)\(/g)].map((m) => m[1]);
if (facts.length < 3) fails.push(`only ${facts.length} [Fact] tests in SceneTests.cs`);
let tail = "", host = "";
try { const j = JSON.parse(fs.readFileSync(ev, "utf8")); tail = j.testTail || ""; host = j.host || ""; } catch (e) { fails.push("evidence unreadable: " + e.message); }
const hi = argv.indexOf("--host");
if (hi >= 0 && !host.startsWith(argv[hi + 1])) fails.push(`the evidence was recorded on "${host}", not on ${argv[hi + 1]} (run tools/records/run_dotnet_tests.py there)`);
for (const f of facts) if (!new RegExp(`Passed SkTrRecords\\.Tests\\.SceneTests\\.${f}\\b`).test(tail)) fails.push(`no "Passed ...SceneTests.${f}" in the test output`);
if (argv.includes("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: the evidence passes"); process.exit(1); }
  console.log(`DOTNET SCENE CONTROL FLAGGED findings=${fails.length}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`DOTNET SCENE TESTS PASSED facts=${facts.length}`);
