# WP-201 Verify: quest lifecycle (stop, start and reset of repeatable quests)

MASTER-PLAN WP-201 (final audit P-20, RT-05, RT-21; F-15, F-30, F-39, F-72; D54, D80). Feeds WP-026 and every
repeatable quest (encounter, wave, capture, escape, kidnap, story dialogue: plan/01 E-04).

**Question (yes/no):** does a repeatable quest that holds an alias, a timer, a remote registration and a scene survive
50 stop and start cycles with a start routine that never fails? What does `Stop()` leave behind (script variables,
timers, registrations), and is a `Start()` right after a stop refused?

**Status:** cloud part done (leaf-wp-201.1, 2026-12-20): test plugin spec, scripts, generator support for the scene,
checkers with positive controls, bor run sheet. The behaviour table and the answer below are written by
`tools/gates/wp-201/record-answer.mjs` from the bor session log (leaf-wp-201.2, `docs/parts/WP-201/bor-run.md`); until
that run they say "pending".

## Answer

<!-- WP201-ANSWER-BEGIN -->
Pending the bor session (leaf-wp-201.2 B12).
<!-- WP201-ANSWER-END -->

## Behaviour table

What a plain `Stop()` leaves behind (raw quest: set up in `OnQuestInit`, no startup or shutdown stage, no guard), what
the next `Start()` finds, the same items under the start routine, and whether `Start()` right after `Stop()` is
refused. Counts are cycles out of the cycles observed; "pings the control saw" means only pings that reached the
harness's own listener count (a ping that reached nobody says nothing).

<!-- WP201-TABLE-BEGIN -->
Pending the bor session (leaf-wp-201.2 B8, written by B12).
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

The records generator did not write scenes (E_UNSUPPORTED). WP-201 adds timer-only scenes behind the config flag
`allowSceneProbe` (only `tests/gates/WP-201/bor/proto/records.config.json` sets it): one phase, one timer action, the
quest link, written as Mutagen 0.54.4 writes them. The bor run compares the bytes with the vanilla timer-only scenes of
Starfield.esm (`tools/gates/wp-201/scene-layout.mjs`) and the session shows whether the scene plays. If it never plays,
the answer is at most Partial, and the scene finding is the generator's, not the lifecycle's.
