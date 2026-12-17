# WP-206 leaf-wp-206.2, bor b13: stopped at A1

Run 2026-12-17 17:22Z on branch wp-206-aliases at a03fe95.

- A0: `LEDGER LINT OK manual=0` (exit 0).
- A1: `tools\records\run_dotnet_tests.py` exit 1: `DOTNET TESTS FAILED {"failed": 3, "passed": 17, "skipped": 0, "total": 20}`.
  Build OK (.NET 10.0.405). The JSON it wrote is kept here as `a1-dotnet-test-FAILED.json`; the WP-141 file
  `tests\gates\WP-141\records\evidence\dotnet-test.json` was put back to its committed version so WP-141 G10 is not
  replaced by a failing run.
- Failing tests: `AliasLayoutTests.VanillaLayoutIsWrittenForEveryAlias`, `LayoutReadsBackEqualToThePlan`,
  `ProbeLayoutsLackWhatTheyName`. All three throw the same exception before any bytes are written:
  `System.InvalidOperationException: A value of type 'System.Int32' cannot be converted to a 'System.Int64'` at
  `SkTrRecords.Plan.Int` (Plan.cs:18, `v.GetValue<long>()`), called from `RecordWriter.WriteQuest` (RecordWriter.cs:168,
  `priority`).
- Cause (READ from the source): `AliasLayoutTests.cs` builds its plan in code (line 89: `["priority"] = 50`), so the
  node holds a C# `int`; `JsonValue.GetValue<long>()` refuses an `int`-backed value (it only converts when the node
  came from parsed JSON text). Plans loaded from files with `Plan.Load` are not affected (INFERRED: they are
  JsonElement-backed). The fix is either in the test (`50L`, or build the plan by parsing text) or in `Plan.Int`
  (accept int: e.g. `v.TryGetValue<long>(out var l) ? l : v.GetValue<int>()`). Not changed on bor.
- As the runbook says ("If a test fails, stop"), A2-A6, Part B and Part C were not run.
