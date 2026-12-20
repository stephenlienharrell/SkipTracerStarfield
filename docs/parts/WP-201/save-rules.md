# WP-201 part for docs/save-rules.md: the lifecycle of repeatable quests

Written by leaf-wp-201.1 (cloud, 2026-12-20) for the orchestrator to merge into `docs/save-rules.md` (a new section
"Repeatable quests", or under §3 "Start-up and events"). Source: F-30 lifecycle rules (plan/01, audit P-20, RT-05,
RT-21; E-04), MASTER-PLAN WP-201. Evidence: [Rule] the plan's rule, coded and checked in the test plugin; [Test] what
the WP-201 bor session decides (leaf-wp-201.2; until it runs these rules are the plan's, not measured). Code that
follows every rule: `tests/gates/WP-201/bor/proto/SkTr_Proto201_Life.psc` and `SkTr_Proto201_Harness.psc`
(`StartRoutine`). The behaviour table and the answer are in `docs/parts/WP-201/gate-results.md` once B12 has run;
merge this part only after that, with the table's numbers in L8.

## Repeatable quests (encounter, wave, capture, escape, kidnap, story dialogue)

- **L1. Start by script, check the result.** The director calls `Start()` (no Story Manager) and treats a start as
  done only when `Start()` returned true **and** the quest reported its setup for this run's token within a time
  limit (5 s in the test). A failed or unreported start is logged and the director skips or retries later. [Rule,
  Test B9]
- **L2. Never start a quest that is still stopping.** Before `Start()` the director waits until `IsStopped()` (10 s at
  most in the test; then it gives up and logs). Whether the engine refuses `Start()` during `IsStopping()` is measured
  by the quick block (B8 table, "Start right after Stop"). [Rule, Test B8]
- **L3. `ResetState()` first.** The startup stage (stage 0, Run On Start) calls `ResetState()` before anything else; it
  sets every script variable of the run (token, stamp, ready flag, counters, result, refs). Script variables survive
  `Stop()` (B8 shows which), so nothing may rely on their defaults. [Rule, Test B8/B9]
- **L4. Check before placing (RT-21).** Every precondition (hunter not None and not held by another running encounter,
  a navmesh point found, ship form not None) is checked before anything is placed, forced or registered. A failed
  check records the reason, tells the director "not started" and asks for the cleanup stage: a clean skip leaves the
  quest stopped, nothing placed, nothing registered. [Rule, Test B10]
- **L5. One run token per start.** The director writes a new run token with each request and the startup stage takes it; the timer ID is the token. Every
  `OnTimer` returns at once unless the quest is running, set up and `aiTimerID` equals the token; every remote event
  handler returns at once unless the quest is running and set up. [Rule, Test B9]
- **L6. The watchdog only asks for the cleanup stage.** Nothing outside the quest calls `Stop()`; the watchdog sets the
  cleanup stage (900), which clears the ready flag and calls `Stop()`. [Rule; checked statically by
  `tools/gates/wp-201/check-harness.mjs`]
- **L7. The shutdown stage cleans everything.** Stage 1000 (Run On Stop) cancels every timer ID the run started,
  `UnregisterForRemoteEvent` for each registration and `UnregisterForAllEvents`, stops the quest's scenes, clears
  every alias and deletes what the run placed. [Rule, Test B9]
- **L8. What `Stop()` leaves behind** (the raw block, 50 plain Stop/Start cycles without L3-L7): [Test B8] the numbers
  come from `tests/gates/WP-201/evidence/behaviour-table.md`; this rule is filled in when the session has run.
- **L9. Fallback.** If L1-L7 do not hold 50 of 50 cycles, repeatable encounters use two identical quests in turn (the
  next one starts while the last is still cleaning up); the pair block records whether that holds. [Test B11]
- **L10. Scenes.** A scene on a repeatable quest is stopped in the shutdown stage. Generated scenes (records generator,
  `allowSceneProbe`) are test-only until the session shows they play; if they do not, scenes of repeatable quests
  come from the CK. [Test B9 scene reasons, B4c]
