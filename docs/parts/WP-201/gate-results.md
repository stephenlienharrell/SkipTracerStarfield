# WP-201 Verify: quest lifecycle (stop, start and reset of repeatable quests)

MASTER-PLAN WP-201 (final audit P-20, RT-05, RT-21; F-15, F-30, F-39, F-72; D54, D80). Feeds WP-026 and every
repeatable quest (encounter, wave, capture, escape, kidnap, story dialogue: plan/01 E-04).

**Question (yes/no):** does a repeatable quest that holds an alias, a timer, a remote registration and a scene survive
50 stop and start cycles with a start routine that never fails? What does `Stop()` leave behind (script variables,
timers, registrations), and is a `Start()` right after a stop refused?

**Status:** cloud part done (leaf-wp-201.1, 2026-12-20): test plugin spec, scripts, generator support for the scene,
checkers with positive controls, bor run sheet. The behaviour table and the answer below are written by
`tools/gates/wp-201/record-answer.mjs` from the bor session log (leaf-wp-201.2, `docs/parts/WP-201/bor-run.md`).
b22 (2026-12-20, commit 9905111): Partial, the generated timer-only scene never played, everything else clean. Cloud
fix 2026-12-21: the scene is now written in the vanilla shape (see "The scene"), the session checks compare words
without case (the game logged the tag Quick as QUICK on 138 lines, so the b22 table first showed the quick block as 0
cycles; re-read from the same log it is 20: Start() accepted 20/20, 5 not set up for the new request, save rule L11),
and the answer and table below are that re-reading of the b22 log until the b23 session replaces them.

## Answer

<!-- WP201-ANSWER-BEGIN -->
**Answer: Partial.** The routine holds for the alias, the timer and the registration; the generated timer scene never played, so scenes of repeatable quests come from the CK (WP-205 route) until a generated scene is shown to play. Routine 0/50 cycles passed; forced failures all clean; pair 0/20; Start() right after Stop(): refused 0/20. (Recorded by tools/gates/wp-201/record-answer.mjs from tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log.)
<!-- WP201-ANSWER-END -->

## Behaviour table

What a plain `Stop()` leaves behind (raw quest: set up in `OnQuestInit`, no startup or shutdown stage, no guard), what
the next `Start()` finds, the same items under the start routine, and whether `Start()` right after `Stop()` is
refused. Counts are cycles out of the cycles observed; "pings the control saw" means only pings that reached the
harness's own listener count (a ping that reached nobody says nothing).

<!-- WP201-TABLE-BEGIN -->
| Item | After a plain Stop() (raw, 50 cycles) | At the next Start() (raw, 49 restarts) | With the start routine (50 cycles, 0 passed) |
|---|---|---|---|
| Quest state | right after Stop(): stopping 0, stopped 50, still running 0; stopped within 10 s: 50/50 (longest 0.0 s) | Start() true: 50/50; OnQuestInit ran: 50/50; running: 50/50 | not stopped in time: 0; no shutdown stage: 0 |
| Script variables | (not read until the next start) | previous run's values seen in OnQuestInit: kept 0/49, wiped 49/49, other 0 | ResetState first: missing or late 0; token mismatches 0 |
| Timer (StartTimer, re-armed in OnTimer) | still ticking after the stop: 1/50 | ticking after the start: 50/50 | ticked after the stop: 0; did not tick: 0; stale events during a run: 0 |
| Remote registration (Beacon.OnStageSet) | a ping is still handled after the stop: 0/50 (pings the control saw) | handled per ping after the restart: once 50, twice or more 0, never 0 (of 50) | handled after the cleanup request or the stop: 0; not once per ping: 0 |
| Reference alias | still filled after the stop: 0/50 | still filled when OnQuestInit ran: 0/49 | filled after the stop: 0; wrong or empty in a run: 0 |
| Scene (one actor, one timer action, 3600 s) | still playing after the stop: 0/50 | playing after the start: 0/50 | not playing in a run: 50; playing after the stop: 0 |
| Start() right after Stop() (quick, 20 cycles) | IsStopping right after Stop(): 20/20; already stopped: 0/20 | refused (false): 0; accepted and set up: 15; accepted but not set up for the new request: 5 | the routine waits for IsStopped() before Start() |
<!-- WP201-TABLE-END -->

## The start routine (what passed 50 times, or what failed)

Code: `tests/gates/WP-201/bor/proto/SkTr_Proto201_Life.psc` (quest side) and `SkTr_Proto201_Harness.psc`
(`StartRoutine`, the director side; the watchdog's `SetStage(900)`). Records: `tests/gates/WP-201/bor/proto/records/`.

1. **Director:** writes the request (run token, hunter, ship form, spawn anchor), waits until `IsStopped()` (at most
   10 s), calls `Start()` and checks its result, then waits until the quest reports its setup for *this* run token
   (at most 5 s). A start counts only when `Start()` was true and the quest reported `ok` for the token.
2. **Startup stage** (stage 0, `RunOnStart`): `ResetState()` is the first call and sets every run variable (token,
   stamp, ready flag, counters, result, spawn marker); then `Setup()` reads the request.
3. **Setup checks before anything is placed or armed** (RT-21): hunter None; hunter already held by the other
   encounter quest while it runs ("busy"); no spawn anchor ("navmesh": the director found no navmesh point); ship form
   None ("ship"). A failed check records the reason, tells the director and asks for the cleanup stage itself: a clean
   skip, nothing placed, nothing registered.
4. **Setup:** force the hunter into alias 0, place the spawn marker at the anchor and `MoveToNearestNavmeshLocation()`,
   force it into alias 1, `RegisterForRemoteEvent`, `StartTimer(interval, <run token>)`, start the scene, set ready.
5. **Handlers:** `OnTimer` returns at once unless the quest is running, set up, and the timer ID equals the run token;
   the remote `OnStageSet` returns at once unless the quest is running and set up.
6. **Watchdog:** only `SetStage(900)` (cleanup); never `Stop()`. Stage 900 clears the ready flag and calls `Stop()`.
7. **Shutdown stage** (stage 1000, `RunOnStop`): cancel every timer ID this run started, `UnregisterForRemoteEvent`
   and `UnregisterForAllEvents`, stop the scene, clear both aliases, delete the spawn marker.

A cycle passes only when: `Start()` true, setup reported for the token, `ResetState` logged before the setup, running
and set up with the hunter and the marker in the aliases, the timer ticking, no stale event, the scene playing, one
ping handled exactly once; after the cleanup request a ping is not handled; the quest stops within 10 s, the shutdown
stage ran, both aliases are empty and the scene has stopped; after the stop the timer does not tick and a ping (seen by
the control) is not handled. (`tools/gates/wp-201/session-lib.mjs`, `judgeRoutineCycle`.)

## Forced failures (RT-21)

Each must end in a clean skip with no orphan quest: busy hunter (EncA holds the hunter, EncB is asked for it), no
navmesh point (anchor None), ship form None; then a normal start of the same quest must work. Judged by
`check-session.mjs --forced`.

## Fallback (MASTER-PLAN WP-201)

Two identical encounter quests used in turn. The session runs it as the "pair" block (EncA and EncB, the next started
while the last is still asked to clean up, 20 cycles), so its evidence exists whatever the answer is.

## The scene

The records generator did not write scenes (E_UNSUPPORTED). WP-201 adds scenes behind the config flag
`allowSceneProbe` (only `tests/gates/WP-201/bor/proto/records.config.json` sets it). b22 tested a timer-only scene (one
phase, one timer action, the quest link, no actor): it never played (0/50 routine cycles, 0/20 pair cycles), and
Starfield.esm has no scene of that shape (0 of 7613); all 856 vanilla timer actions hold ALID and FNAM and vanilla
phases hold WNAM, ours held none. Since 2026-12-21 the generator writes the vanilla shape: one actor bound to a quest
alias (alias 2 = the player, forced reference 000014; ALID LNAM DNAM), the phase with WNAM (350), the timer action
with ALID (that actor) and FNAM (0). The bor run checks our bytes for that shape (B3), compares them with every vanilla
scene that holds a timer action (B4, B4c: no subrecord missing or extra) and the session shows whether the scene
plays. If it still never plays, the answer stays Partial, and the scene finding is the generator's, not the
lifecycle's.
