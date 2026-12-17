#!/usr/bin/env node
// WP-044: the C# writer's leveled-list, outfit and template test ran and passed in the .NET evidence
// (tests/gates/WP-141/records/evidence/dotnet-test.json, written by tools/records/run_dotnet_tests.py; its binding to
// the current C# source is tools/gates/wp-141/records/check-dotnet-evidence.mjs). Passes when build and test exits are
// 0, the summary has no failed test, and the test tail lists LeveledTests.LeveledListsOutfitAndTemplateAreWrittenAsPlanned
// as Passed.
//   --evidence <file>  another evidence file; --must-flag: positive control (exit 0 + "DOTNET LEVELED CONTROL FLAGGED"
//                      only when the file fails, e.g. the evidence from before WP-044)
// Prints DOTNET LEVELED TESTS PASSED total=<n>.
import { readText, fromRoot, opt, has, finish } from "./lib.mjs";
import path from "node:path";

const TEST = "SkTrRecords.Tests.LeveledTests.LeveledListsOutfitAndTemplateAreWrittenAsPlanned";
const file = path.resolve(opt("--evidence", fromRoot("tests", "gates", "WP-141", "records", "evidence", "dotnet-test.json")));
const ev = JSON.parse(readText(file));
const f = [];
if (ev.buildExit !== 0 || ev.testExit !== 0) f.push(`buildExit=${ev.buildExit} testExit=${ev.testExit}`);
const s = ev.summary || {};
if (!(s.failed === 0)) f.push(`summary failed=${s.failed}`);
if (!new RegExp(`^\\s*Passed ${TEST.replace(/\./g, "\\.")} `, "m").test(ev.testTail || "")) f.push(`${TEST} is not listed as Passed`);
if (has("--must-flag")) finish(f.length ? [] : ["control: the evidence passes"], `DOTNET LEVELED CONTROL FLAGGED findings=${f.length}`);
else finish(f, `DOTNET LEVELED TESTS PASSED total=${s.total}`);
