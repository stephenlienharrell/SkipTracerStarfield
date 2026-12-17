# WP-044 merge notes (for the orchestrator)

1. **`SkTr_KW_Spawned` stand-in.** WP-006 owns `SkTr_KW_Spawned` (`plugin/records/wp006-debug.yaml` on `wp-006-cells`,
   lock 000A14). This branch carries `plugin/records/wp006-kw-spawned.yaml` with the same EditorID, kind and FormID,
   and copies of WP-006's lock entry and config block, unchanged. When `wp-006-cells` merges first: delete
   `plugin/records/wp006-kw-spawned.yaml` (otherwise the planner stops with E_DUPLICATE); the lock entry and the
   WP-006 block are identical on both sides, so their merge is a no-op. When WP-044 merges first: WP-006's merge
   deletes the stand-in the same way.
2. **FormID block.** `tools/records/records.config.json` gains `WP-044` = 000B00-000BFF ("proposed by the WP-044
   builder"). Confirm it, or move it before any bor hand-off save: moving renumbers 18 lock entries
   (`plugin/records/formids.lock.json`, `SkTr_KW_GruntTier1` .. `SkTr_Test_GruntSlots`) and the harness ints in
   `tests/gates/WP-044/bor/harness/records/harness044.yaml` (`tools/gates/wp-044/check-harness.mjs` names any drift).
3. **Generator.** `tools/records` now writes LeveledNpc (LVLN) and Outfit (OTFT) records and lets an NPC template be a
   leveled list; `schema/unsupported.json` keeps the `leveled-npcs` item for the parts still unsupported (entry
   conditions, global use, filter keyword chances, override names, models, scripts). The WP-141 fixtures and the .NET
   evidence were regenerated (`tests/gates/WP-141/records/fixtures/**`, `.../evidence/dotnet-test.json`); a branch that
   also regenerates them must regenerate again after the merge (`tools/records/tests/make_fixtures.py`,
   `tools/records/run_dotnet_tests.py`).
4. **Pre-existing failures seen on the base (not caused here):** WP-004 leaf-wp-004.1 G17 (`check-pas` undocumented
   identifiers in `SkTr_WP010Refs.pas`) and G20 (the lock-count pin); WP-005 leaf-wp-005.1 G15 pins the Python test
   counts (`records=130`), already stale on the base (136) and now 143 with this WP's tests.
5. **`tools/records/tests/test_blocks.py`** is taken unchanged from `wp-006-cells` (its test of the real specs now
   accepts every allocated block instead of only WP-005's), because the stand-in keyword sits in WP-006's block and the
   grunt records in WP-044's. Same text on both branches, so the merge is a no-op.
