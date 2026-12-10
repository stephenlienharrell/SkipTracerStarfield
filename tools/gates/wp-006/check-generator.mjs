#!/usr/bin/env node
// leaf-wp-006.1: the generator extension for WP-006 (interior cells, placed refs, terminal copyFrom, navmesh carry-over)
// is consistent in the cloud, before bor builds and tests it:
//  1. tools/gates/wp-141/records/check-parity.mjs: every plan field of schema/fields.json (now with Cell, PlacedObject
//     and Terminal.copyFrom) is read by the C# writer and written back by the C# dumper (RECORDS PARITY OK);
//  2. tests/gates/WP-006/fixtures/generator/plan.json is the planner's output for cells-spec.json (make_plan.py --check);
//  3. tools/records/SkTrRecords.Tests/CellTests.cs holds the six bor tests leaf-wp-006.2 counts on and reads that
//     fixture; the .NET run itself (python tools/records/run_dotnet_tests.py) is a bor gate.
// Prints GENERATOR OK <parity line> fixture=current cstests=<n>.
import { node, py, readText, fromRoot, finish } from "../wp-005/lib.mjs";

const problems = [];
let r = node([fromRoot("tools", "gates", "wp-141", "records", "check-parity.mjs")]);
const parity = (r.out.match(/fields=\d+ enums=\d+/) || ["?"])[0];
if (r.code !== 0 || !/RECORDS PARITY OK/.test(r.out)) problems.push("parity: " + r.all.trim());
r = py([fromRoot("tests", "gates", "WP-006", "fixtures", "generator", "make_plan.py"), "--check"]);
if (r.code !== 0 || !/GENERATOR FIXTURE CURRENT/.test(r.out)) problems.push("fixture: " + r.all.trim());
const cs = readText(fromRoot("tools", "records", "SkTrRecords.Tests", "CellTests.cs"));
const TESTS = ["ReflectedMembersExistInThisMutagenBuild", "CellsAndRefsRoundTrip", "InteriorCellsSitInTheirBlocks", "NextFormIdOptionIsKept",
  "NavmeshImportRefusesASourceWithoutTheCell", "NavmeshImportRefusesACellWithNoNavmesh"];
for (const t of TESTS) if (!new RegExp(`\\[Fact[^\\]]*\\]\\s*public\\s+void\\s+${t}\\s*\\(`).test(cs)) problems.push(`CellTests.cs lacks the test ${t}`);
if (!/WP-006[\\/"\s,]+fixtures[\\/"\s,]+generator|WP-006\/fixtures\/generator/.test(cs)) problems.push("CellTests.cs does not read tests/gates/WP-006/fixtures/generator");
finish(problems, `GENERATOR OK ${parity} fixture=current cstests=${TESTS.length}`);
