# WP-006 proposed plan edits (for the orchestrator; plan/ is not edited by builders)

Written by leaf-wp-006.1 (cloud, 2026-12-10). Each proposal names the plan text, the finding and the change.

## P6-1 WP-006 block: the remaining CK work is the navmesh only

Finding: the generator now writes our interior cells, their placed references (vanilla bases or our terminal) and a
terminal copied from a vanilla base (`tools/records`, WP-006 commit 307fe00); the CK step is only "generate and
finalize the navmesh of both cells", carried into the build by `sktr_records.py build --navmesh-from`. Change: in the
WP-006 block, "The CK stays only for the holding-cell navmesh" -> "The CK stays only for the navmesh of both cells
(one GUI step in a PC-free block; the generator carries the NAVM records and reserves their FormIDs)". In MASTER-PLAN
section 2.2's gap list, move "CELL, REFR" from gaps to "written by the generator (interior cells of our own, refs
only inside them)".

## P6-2 F-block / D26 wording for refs inside our own cells

Finding: tools/records/README.md said "no cells or placed references (D26)". D26 forbids refs in vanilla cells and
overrides; refs inside our own interior cells are allowed and needed. Change: D26's gloss in MASTER-PLAN section 2.2
"placed references only inside our own interior cells; never in a vanilla cell, never an override; no door, map
marker or location that leads into the holding cell".

## P6-3 `dbg say` gate carried

Finding: the clause "dbg say <line ID> ... logs SKTR|SAY|<line ID>" needs one voiced INFO of ours with a
`debug_say_id`; none exists in WP-006 and a builder may not write story lines. leaf-wp-006.2 B33 is a manual gate that
stays pending. Change: carry it as "WP006-B33" to the first WP that ships a voiced line (the WP-088 / WP-125 SayTable
generation, or WP-023's voice playback test, whichever comes first).

## P6-4 New verb `wait` (code 27)

Finding: FH-12 (does `Game.PassTime` really pass game time from a script) needs a measurement, and later scenario
stubs need "let N hours pass" without the console `wait` menu. Change: add to plan/03 section 8.1's verb table
"`wait <hours>` (1..720): passes game hours from the debug quest's timer event and logs
`SKTR|WAIT|hours=<n> game_days_before=<d> game_days_after=<d>`; kept only if WP-008 confirms FH-12" (code 27, stage
270 of `SkTr_DebugCmd`, Tests page of the terminal).

## P6-5 Debug helpers sit on SkTr_DebugCmd

Finding: `SkTr:Test:Audit`, `Sequences` and `SayTable` need properties and their own quest; putting them on
`SkTr_Debug` (a section 2.10 quest that starts with the game) would run them in every game. Change: plan/03 section 8.1
"the `SkTr:Test:*` helpers are attached to `SkTr_DebugCmd` (not start-game-enabled), whose stage fragments also run
the codes; `SkTr:Debug` reaches them through its `SkTr_DebugCmd` property".

## P6-6 Shared files to update after merge (orchestrator-owned)

- `tests/console-cheatsheet.md`: merge `docs/parts/WP-006/console-cheatsheet.md`.
- `tests/regression.md`: add the leaf-wp-006.2 runtime gates B19-B36 as regression cases (`wp006_runs.py` sessions).
- `docs/runtime-changes.md`: `SkTr_Debug` gains the terminal registration, the queue timer (cgf) and the way now (terminal
  event and stage fragments run the verb at once, b11); `SkTr_DebugCmd` is new
  (not start-game-enabled).
- `CHANGELOG.md`: WP-006 entry.

## P6-7 Inherited gates that this WP moves (not edited here)

- WP-005 leaf-wp-005.1 G1 expects `NO NOTIFICATION OR MESSAGEBOX files=18`; the generated
  `Fragments/Quests/QF_SkTr_DebugCmd_00000A1A.psc` makes it 19 (still no hit). G15 expects
  `PY TESTS OK records=109 pc=118 wp005=17`; the WP-006 generator tests and the retail-log test make it
  `records=119 pc=119`. Update both EXPECT lines when the orchestrator re-verifies WP-005.
- WP-141 leaf-wp-141.3 G10 (dotnet evidence) is stale until bor runs `run_dotnet_tests.py` (leaf-wp-006.2 A1 refreshes
  it; the C# cell writer changed the source hash).
- leaf-prep-b1.1 G1 linted `docs/parts/WP-006/fragment-drafts`, which WP-006 removed (the generator writes the real
  fragment; the terminal needs none). That prep ledger is historical.
- WP-005's `check-spec.mjs` (extra quests allowed when not start-game-enabled; fill types for the new kinds) and
  `check-own-index.mjs` (counts only the WP-005 block) were changed minimally so they keep checking WP-005's own
  records with the WP-006 records in the same spec folder and lock.

## P6-8 Debug terminal and setstage fallback run the verb at once (bor b11)

Finding: the debug terminal menu holds Papyrus timers like the console, so the verbs queued for `SkTr_Debug`'s timer
ran only when the terminal closed; through the timer, a setstage run's lines came 11-20 s after its run line (B34, B36
unmet in b11). Change: plan/03 section 8.1 "every entry point queues the verb for the timer event" -> "the console's
`cgf` queues the verb for `SkTr_Debug`'s timer event (FH-9); the terminal event and the `SkTr_DebugCmd` stage fragments
run it at once on their own thread, except the latent-work codes (probe, say, seq, audit-control, wait), which are
queued and run when the menu or console closes (the terminal item says so)". Also: the WP-006 terminal clause is
checked by Stephen at the terminal (bor-run X9), because a script cannot drive the STARWARE menu.
