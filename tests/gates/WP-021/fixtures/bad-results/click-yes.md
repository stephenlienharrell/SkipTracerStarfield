# WP-021 Gate G-15: plugin removal behaviour (early): results

Status: SKELETON (cloud leaf-wp-021.1, 2026-12-11). Nothing here is a result yet: the bor run
(`docs/parts/WP-021/bor-run.md`, ledger `tests/gates/WP-021/leaf-wp-021.2.md`) fills it. The tables under headings
marked "measured" are written by `node tools/gates/wp-021/check-results.mjs --fill` from `tests/gates/WP-021/evidence/`
and re-checked against the evidence by the bor gates, so they are never typed by hand; the answer lines, the load
message column and the notes are written by whoever reads the evidence (the bor session, then the orchestrator).
The orchestrator merges this file into `docs/gate-results.md`. It feeds WP-030 (uninstall decision) and WP-137
(removal tests per item).

Earlier batch: bor batch b11 (2026-12-11, commit 4931c6f) gave no result: make-a and make-b could not fill the
stand-in's own-base alias slot (`spawn-1|FAIL ... alias=None`), so no save was made. Its results, ledger and evidence
are kept in `tests/gates/WP-021/runs/b11/`; the stand-in was changed for b12 (bor-run.md, "Batch b12").

Question (plan/01-technical-features.md, G-15 row): "Removing the plugin after cleanup leaves a stable save".
Branch if yes: "Documented uninstall path". Fallback: "Readme: revert to a pre-install save".

## Answer

G15-ANSWER: Yes (fixture)
G15-BRANCH: documented uninstall path (fixture)
G15-EVIDENCE: fixtures/good/evidence sessions removed-a, removed-b (fixture)

Rule the bor gate applies (`check-results.mjs --answer`): **Yes** when both removals (without and with the cleanup
routine run first) held 30 minutes stable and both saves made after removal loaded cleanly; **No** when the removal
after the cleanup routine was not stable; **Partial** otherwise (for example: stable only after the cleanup routine,
or a load that needed a click on a message). G15-BRANCH names "documented uninstall path" (Yes, or Partial with the
cleanup routine as the documented path) or "revert to a pre-install save" (No). G15-EVIDENCE names the session
folders and the lines read. Every result rests on the stand-in below and on a coc-built save: it is "pass
(synthetic)" in the sense of plan/03 section 7.3 until WP-137 repeats it with the real encounter and Prepare to
uninstall.

## What was tested, and what is a stand-in

- **The v0 build:** the stored tag zip of WP-007 (`tests/gates/WP-007/evidence/build-summary-tag.json`: tag
  `wp007-build-test-1`, commit 18bfb95), installed through MO2 as the mod `SkipTracer-v0` (plugin and BA2, no loose
  script). `tools/gates/wp-021/check-v0.mjs` shows its plugin hash equals `plugin/SkipTracer.esm.sha256` and that no
  file under `scripts/Source`, `plugin/records` or `packaging` changed since that commit, so it is the v0 build of
  this base.
- **The running test encounter is a stand-in** (`tests/gates/WP-021/bor/proto/`): SkipTracer.esm has no encounter
  yet (no encounter quest, alias slots or hunter records; WP-045 and WP-048 build them). So the dev-only plugin
  `SkTr_Proto_WP021.esm` (MASTER-PLAN section 1.1 rule 4) holds a quest that is running at save time with a
  real-time heartbeat timer, a game-time timer, remote-event registrations (the player's OnPlayerLoadGame, each
  actor's OnDeath), two reference alias slots each holding a spawned actor (one from the vanilla NPC
  Crowd_NA_Man_Coffee `06631A`, one from the stand-in's own NPC record), runtime membership in the stand-in's
  faction and a struct array. It is removed together with SkipTracer.esm, as a real encounter's records would be.
- **From the merged Skip Tracer code itself:** SkTr_Core initialised (its OnPlayerLoadGame registration), the eleven
  section 2.10 quests running, debug mode on and SkTr:Debug's heartbeat verb running (a SkTr quest with a live
  1-second timer) at save time.
- **Not covered by the stand-in:** captures, kidnaps, Open Season, story arcs, reward ships and crew, runtime
  faction relations with vanilla factions, placement-registry objects, ship spawns, the input lock. Those are
  WP-137's per-item removal tests once the systems exist.
- **The saves are coc-built:** every save starts from `coc NewAtlantisSpaceport` with the home ship given by the
  harness (WP-005's proven route), not from a played game.
- **The removal:** with MO2 closed, the mods `SkipTracer-v0` and `SkTr-Proto-WP021` are switched off in the dev
  profile's `modlist.txt`, their plugins switched off in `plugins.txt` and dropped from `lockedorder.txt` for the
  session (`wp021_runs.py session_lists`); the dev-only harness `SkTr_Harness021.esm` (vanilla script types only)
  stays on to log the heartbeat. The profile's files are put back after every session.

## Gaps

GAP: no Prepare to uninstall routine (F-72, WP-061) and no Go to ground (F-58) is merged, so "the cleanup routine"
of the acceptance is a stand-in: (1) the one merged shutdown path, `SkTr:CoreQuest.StopSystems()`, which calls every
manager's `Shutdown()` in reverse order (`SkTr:Core:ManagerQuest` says WP-061 reuses it), called with the
version-stop reason because no uninstall reason exists yet; then (2) stand-ins for the F-72 steps that are not built:
cancel the encounter's timers, unregister its events, despawn its actors (alias cleared, faction removed, disabled,
deleted), stop every SkTr quest and the encounter quest. `tools/gates/wp-021/check-gap.mjs` re-checks this gap
against `scripts/Source` on every run and fails once a real routine lands, so this section cannot go stale.

## Sessions

Measured (wp021_runs.py chain; `checks` = the harness's PASS/FAIL lines; `START after s` = seconds from launch until
the harness logged START, from the live watch).

| session | mode | removed | outcome | checks pass/fail | save | START after s |
|---|---|---|---|---|---|---|
| make-a | MAKE | no | DONE_SELF | 10/0 | SkTr021_A | 0 |
| keep-a | KEEP | no | DONE_SELF | 5/1 | - | 0 |
| removed-a | REMOVED | yes | DONE_SELF | 6/0 | SkTr021_A_after | 0 |
| reload-a | RELOAD | yes | DONE_SELF | 6/0 | - | 0 |
| make-b | MAKE_CLEAN | no | DONE_SELF | 14/0 | SkTr021_B | 0 |
| removed-b | REMOVED | yes | DONE_SELF | 6/0 | SkTr021_B_after | 0 |
| reload-b | RELOAD | yes | DONE_SELF | 6/0 | - | 0 |

## Load message

`captures` is measured (window captures taken by `wp021_runs.py` before the harness logged START and once after it;
the PNGs stay on bor, `shots.txt` lists them). `message` is written by the person who looked at them: the text of any
message the load showed, whether it waited for a click, and who clicked (or "none seen" with the capture names).

| session | captures | message |
|---|---|---|
| keep-a | 0 | none seen (fixture) |
| removed-a | 0 | a box waited for a click; the person at the PC clicked the default (fixture) |
| reload-a | 0 | none seen (fixture) |
| removed-b | 0 | none seen (fixture) |
| reload-b | 0 | none seen (fixture) |

## Papyrus log after removal

Measured from each session's full `papyrus.log`: engine lines that start `error:` or `warning:` (the harness's and
the stand-in's own lines are not counted); `missing types` = distinct script types the save named that could not be
loaded; `new vs control` = distinct messages (FormIDs and numbers masked) not in the control session keep-a.

| session | log lines | error lines | warning lines | missing types | SkTr types missing | bind failures | stack mismatches | link failures | new vs control |
|---|---|---|---|---|---|---|---|---|---|
| keep-a | 36 | 0 | 1 | 0 | none | 0 | 0 | 0 | control |
| removed-a | 9 | 2 | 5 | 4 | sktr:corequest, sktr:debug, sktr:log, sktr_proto021_enc | 1 | 0 | 0 | 6 |
| reload-a | 5 | 0 | 3 | 2 | sktr:corequest, sktr:debug | 0 | 0 | 0 | 2 |
| removed-b | 9 | 2 | 5 | 4 | sktr:corequest, sktr:debug, sktr:log, sktr_proto021_enc | 1 | 0 | 0 | 6 |
| reload-b | 5 | 0 | 3 | 2 | sktr:corequest, sktr:debug | 0 | 0 | 0 | 2 |

## Stability

Measured from the harness heartbeat (every 30 s; `span s` = the last beat's real-time offset, `wall span s` = the
same from the log stamps) and the game's exit (`check-stability.mjs`). `stable` = the hold ran its length with no gap
over three beats, no hang, and the game quit by itself after DONE.

| session | hold s | beats | span s | wall span s | max gap s | outcome | stable |
|---|---|---|---|---|---|---|---|
| keep-a | 300 | 10 | 300 | 300 | 30 | DONE_SELF | yes |
| removed-a | 1800 | 60 | 1800 | 1800 | 30 | DONE_SELF | yes |
| reload-a | 120 | 4 | 120 | 120 | 30 | DONE_SELF | yes |
| removed-b | 1800 | 60 | 1800 | 1800 | 30 | DONE_SELF | yes |
| reload-b | 120 | 4 | 120 | 120 | 30 | DONE_SELF | yes |

## Spawned actors

Measured from the harness's `REC|actor` lines: what is left of the two spawned actors (`vanilla-base`: runtime
reference of a Starfield.esm NPC; `own-base`: its base is the stand-in's NPC record) at each point.

| session | tag | role | exists | deleted | disabled | loaded 3D | base |
|---|---|---|---|---|---|---|---|
| make-a | live | vanilla-base | yes | false | false | true | [ActorBase <Crowd_NA_Man_Coffee (0006631A)>] |
| make-a | live | own-base | yes | false | false | true | [ActorBase <SkTr_Proto021_Npc (FD020801)>] |
| keep-a | KEEP | vanilla-base | no | - | - | - | - |
| keep-a | KEEP | own-base | no | - | - | - | - |
| removed-a | load | vanilla-base | yes | false | false | true | [ActorBase <Crowd_NA_Man_Coffee (0006631A)>] |
| removed-a | load | own-base | no | - | - | - | - |
| removed-a | after-hold | vanilla-base | yes | false | false | true | [ActorBase <Crowd_NA_Man_Coffee (0006631A)>] |
| removed-a | after-hold | own-base | no | - | - | - | - |
| reload-a | load | vanilla-base | yes | false | false | true | [ActorBase <Crowd_NA_Man_Coffee (0006631A)>] |
| reload-a | load | own-base | no | - | - | - | - |
| make-b | live | vanilla-base | yes | false | false | true | [ActorBase <Crowd_NA_Man_Coffee (0006631A)>] |
| make-b | live | own-base | yes | false | false | true | [ActorBase <SkTr_Proto021_Npc (FD020801)>] |
| make-b | after-cleanup | vanilla-base | no | - | - | - | - |
| make-b | after-cleanup | own-base | no | - | - | - | - |
| removed-b | load | vanilla-base | no | - | - | - | - |
| removed-b | load | own-base | no | - | - | - | - |
| removed-b | after-hold | vanilla-base | no | - | - | - | - |
| removed-b | after-hold | own-base | no | - | - | - | - |
| reload-b | load | vanilla-base | no | - | - | - | - |
| reload-b | load | own-base | no | - | - | - | - |

## Cleanup routine (make-b)

Measured from make-b's Papyrus log (the stand-in's `sd-*` and `stood-down` lines) and the harness's `cleanup-*` checks.

| step | result | detail |
|---|---|---|
| stand-in sd-merged-stop | PASS | core_ready=False |
| stand-in sd-timers | PASS | hb gt setup cancelled |
| stand-in sd-unregister | PASS | all remote events |
| stand-in sd-despawn-0 | PASS | id=-16773100 ref=[Actor < (FF001014)>] |
| stand-in sd-despawn-1 | PASS | id=-16773099 ref=[Actor < (FF001015)>] |
| stand-in sd-slot-stopped | PASS | quest=[Quest <SkTr_Proto021_Slot (FD020805)>] waited=0.500000 |
| stand-in sd-debugmode-off | PASS | debugmode=[GlobalVariable <SkTr_G_DebugMode (FD01080B)>] |
| stand-in sd-sktr-quests-stopped | PASS | not_stopped=0 waited=1.000000 |
| stand-in stood-down | PASS | bad=0 |
| harness cleanup-done | PASS | state=2 waited=5.000000 |
| harness cleanup-proto-stopped | PASS | running=False slot_running=False |
| harness cleanup-sktr-quests-stopped | PASS | stopped=11 of=11 |
| harness cleanup-actors-gone | PASS | vanilla_id=-16773100 own_id=-16773099 |

## Notes

(written after the bor run: anything the tables do not show, for example a message seen only on screen, a click
that was needed, or a Papyrus line worth quoting with its session and line number)
