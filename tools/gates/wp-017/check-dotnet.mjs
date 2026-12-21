#!/usr/bin/env node
// WP-017: the C# writer's Copy tests ran and passed in the .NET evidence (tests/gates/WP-141/records/evidence/
// dotnet-test.json, written by tools/records/run_dotnet_tests.py; its binding to the current C# source is
// tools/gates/wp-141/records/check-dotnet-evidence.mjs). Passes when build and test exits are 0, the summary has no
// failed test, and the test tail lists every CopyTests test and ProtoBuildTests as Passed.
//   --evidence <file>  another evidence file; --must-flag: positive control (exit 0 + "DOTNET COPY CONTROL FLAGGED"
//                      only when the file fails, e.g. the evidence from before WP-017)
// Prints DOTNET COPY TESTS PASSED total=<n> copy=<n>. --min-total <n> (default 37, the suite size when WP-017 was built):
// the whole suite may grow (wave-2 integration: 54), never shrink below it; its exact size against the [Fact] count of
// the test source is check-dotnet-evidence.mjs's rule.
import path from "node:path";
import { readText, fromRoot, opt, has, finish } from "./lib.mjs";

const TESTS = ["CopyTests.CopiesAreNewRecordsWiredAsPlanned", "CopyTests.DumpReadsEveryCopyFieldBack", "CopyTests.CopyWithoutGameDataFailsClearly",
  "CopyTests.NodeWithoutAKeywordConditionRefusesEventKeyword", "CopyTests.MissingSourceAndMissingPropertyFailClearly",
  "CopyTests.ACopyThatKeepsAVanillaRecordIsRefusedAsAnOverride", "ProtoBuildTests.BothProtoPluginsBuildFromStandInGameData"];
const file = path.resolve(opt("--evidence", fromRoot("tests", "gates", "WP-141", "records", "evidence", "dotnet-test.json")));
const ev = JSON.parse(readText(file));
const f = [];
if (ev.buildExit !== 0 || ev.testExit !== 0) f.push(`buildExit=${ev.buildExit} testExit=${ev.testExit}`);
const s = ev.summary || {};
if (!(s.failed === 0)) f.push(`summary failed=${s.failed}`);
const minTotal = Number(opt("--min-total", "37"));
if (!(s.total >= minTotal)) f.push(`summary total=${s.total}, below the floor ${minTotal}`);
for (const t of TESTS) if (!new RegExp(`^\\s*Passed SkTrRecords\\.Tests\\.${t.replace(/\./g, "\\.")} `, "m").test(ev.testTail || "")) f.push(`${t} is not listed as Passed`);
if (has("--must-flag")) finish(f.length ? [] : ["control: the evidence passes"], `DOTNET COPY CONTROL FLAGGED findings=${f.length}`);
else finish(f, `DOTNET COPY TESTS PASSED total=${s.total} copy=${TESTS.length}`);
