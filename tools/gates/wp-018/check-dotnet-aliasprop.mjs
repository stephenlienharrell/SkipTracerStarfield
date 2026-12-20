#!/usr/bin/env node
// WP-018: the .NET evidence of tools/records/run_dotnet_tests.py shows every [Fact] of
// tools/records/SkTrRecords.Tests/ScriptAliasPropertyTests.cs passed (the generator writes alias script properties
// with their alias ID and object properties with -1, and the dumper reads them back), for the current C# source; the
// source-hash rule and the whole-suite counts are tools/gates/wp-141/records/check-dotnet-evidence.mjs, run first.
//   [--evidence <json>]  default tests/gates/WP-141/records/evidence/dotnet-test.json (the bor run);
//                        the cloud run is tests/gates/WP-018/evidence/dotnet-cloud.json
// Prints DOTNET ALIASPROP TESTS PASSED facts=<n>. --must-flag (positive control, on the evidence of the source before
// WP-018: tests/gates/WP-018/fixtures/dotnet-test-before-wp018.json) prints DOTNET ALIASPROP CONTROL FLAGGED.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { REPO, args, repo } from "./lib.mjs";

const { opt, has } = args();
const ev = repo(opt("--evidence", "tests/gates/WP-141/records/evidence/dotnet-test.json"));
const fails = [];
const base = spawnSync(process.execPath, [path.join(REPO, "tools", "gates", "wp-141", "records", "check-dotnet-evidence.mjs"), "--evidence", ev, "--root", "tools/records"], { cwd: REPO, encoding: "utf8" });
if (base.status !== 0 || !/RECORDS DOTNET TESTS PASSED/.test(base.stdout)) fails.push("check-dotnet-evidence: " + (base.stdout + base.stderr).trim().split(/\r?\n/).slice(-2).join(" | "));
const src = fs.readFileSync(path.join(REPO, "tools", "records", "SkTrRecords.Tests", "ScriptAliasPropertyTests.cs"), "utf8");
const facts = [...src.matchAll(/\[Fact\]\s*public void (\w+)\(/g)].map((m) => m[1]);
if (facts.length < 3) fails.push(`only ${facts.length} [Fact] tests in ScriptAliasPropertyTests.cs`);
let tail = "";
try { tail = JSON.parse(fs.readFileSync(ev, "utf8")).testTail || ""; } catch (e) { fails.push("evidence unreadable: " + e.message); }
for (const f of facts) if (!new RegExp(`Passed SkTrRecords\\.Tests\\.ScriptAliasPropertyTests\\.${f}\\b`).test(tail)) fails.push(`no "Passed ...ScriptAliasPropertyTests.${f}" in the test output`);
if (has("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: the evidence passes"); process.exit(1); }
  for (const f of fails) console.log("flagged " + f);
  console.log(`DOTNET ALIASPROP CONTROL FLAGGED findings=${fails.length}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`DOTNET ALIASPROP TESTS PASSED facts=${facts.length}`);
