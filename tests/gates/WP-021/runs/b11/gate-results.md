# WP-021 Gate G-15: plugin removal behaviour (early): results

Status: NO RESULT (bor run 2026-12-11 batch b11, commit 4931c6f): the test setup did not come up. In make-a and
make-b the stand-in could not place its own actor (`SKTR|P021|spawn-1|FAIL base=[ActorBase < (FD090801)>]
alias=None`, Papyrus log of tests/gates/WP-021/evidence/sessions/make-a, 03:41:19), so `encounter-live` and
`aliases-filled` failed, no save was made and the five load sessions were skipped. Per the run sheet this is reported,
not worked around; G-15 is not answered.

Status (cloud): SKELETON (cloud leaf-wp-021.1, 2026-12-11). Nothing here is a result yet: the bor run
(`docs/parts/WP-021/bor-run.md`, ledger `tests/gates/WP-021/leaf-wp-021.2.md`) fills it. The tables under headings
marked "measured" are written by `node tools/gates/wp-021/check-results.mjs --fill` from `tests/gates/WP-021/evidence/`
and re-checked against the evidence by the bor gates, so they are never typed by hand; the answer lines, the load
message column and the notes are written by whoever reads the evidence (the bor session, then the orchestrator).
The orchestrator merges this file into `docs/gate-results.md`. It feeds WP-030 (uninstall decision) and WP-137
(removal tests per item).

Question (plan/01-technical-features.md, G-15 row): "Removing the plugin after cleanup leaves a stable save".
Branch if yes: "Documented uninstall path". Fallback: "Readme: revert to a pre-install save".

## Answer

G15-ANSWER: not recorded
G15-BRANCH: not recorded
G15-EVIDENCE: not recorded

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
| make-a | MAKE | no | DONE_SELF | 9/2 | - | 50 |
| keep-a | KEEP | no | SKIPPED | - | - | - |
| removed-a | REMOVED | yes | SKIPPED | - | - | - |
| reload-a | RELOAD | yes | SKIPPED | - | - | - |
| make-b | MAKE_CLEAN | no | DONE_SELF | 9/6 | - | 50 |
| removed-b | REMOVED | yes | SKIPPED | - | - | - |
| reload-b | RELOAD | yes | SKIPPED | - | - | - |

## Load message

`captures` is measured (window captures taken by `wp021_runs.py` before the harness logged START and once after it;
the PNGs stay on bor, `shots.txt` lists them). `message` is written by the person who looked at them: the text of any
message the load showed, whether it waited for a click, and who clicked (or "none seen" with the capture names).

| session | captures | message |
|---|---|---|
| keep-a | 0 | TO WRITE |
| removed-a | 0 | TO WRITE |
| reload-a | 0 | TO WRITE |
| removed-b | 0 | TO WRITE |
| reload-b | 0 | TO WRITE |

## Papyrus log after removal

Measured from each session's full `papyrus.log`: engine lines that start `error:` or `warning:` (the harness's and
the stand-in's own lines are not counted); `missing types` = distinct script types the save named that could not be
loaded; `new vs control` = distinct messages (FormIDs and numbers masked) not in the control session keep-a.

| session | log lines | error lines | warning lines | missing types | SkTr types missing | bind failures | stack mismatches | link failures | new vs control |
|---|---|---|---|---|---|---|---|---|---|
| keep-a | not run | - | - | - | - | - | - | - | - |
| removed-a | not run | - | - | - | - | - | - | - | - |
| reload-a | not run | - | - | - | - | - | - | - | - |
| removed-b | not run | - | - | - | - | - | - | - | - |
| reload-b | not run | - | - | - | - | - | - | - | - |

## Stability

Measured from the harness heartbeat (every 30 s; `span s` = the last beat's real-time offset, `wall span s` = the
same from the log stamps) and the game's exit (`check-stability.mjs`). `stable` = the hold ran its length with no gap
over three beats, no hang, and the game quit by itself after DONE.

| session | hold s | beats | span s | wall span s | max gap s | outcome | stable |
|---|---|---|---|---|---|---|---|
| keep-a | SKIPPED | - | - | - | - | - | - |
| removed-a | SKIPPED | - | - | - | - | - | - |
| reload-a | SKIPPED | - | - | - | - | - | - |
| removed-b | SKIPPED | - | - | - | - | - | - |
| reload-b | SKIPPED | - | - | - | - | - | - |

## Spawned actors

Measured from the harness's `REC|actor` lines: what is left of the two spawned actors (`vanilla-base`: runtime
reference of a Starfield.esm NPC; `own-base`: its base is the stand-in's NPC record) at each point.

| session | tag | role | exists | deleted | disabled | loaded 3D | base |
|---|---|---|---|---|---|---|---|
| make-a | Live | vanilla-base | yes | false | false | true | [ActorBase < (0006631A)>] |
| make-a | Live | own-base | unknown | - | - | - | - |
| make-b | Live | vanilla-base | yes | false | false | true | [ActorBase < (0006631A)>] |
| make-b | Live | own-base | unknown | - | - | - | - |
| make-b | after-cleanup | vanilla-base | yes | false | false | true | [ActorBase < (0006631A)>] |
| make-b | after-cleanup | own-base | unknown | - | - | - | - |

## Cleanup routine (make-b)

Measured from make-b's Papyrus log (the stand-in's `sd-*` and `stood-down` lines) and the harness's `cleanup-*` checks.

| step | result | detail |
|---|---|---|
| harness cleanup-done | FAIL | state=-1 waited=0.000000 |
| harness cleanup-proto-stopped | FAIL | running=true |
| harness cleanup-sktr-quests-stopped | FAIL | stopped=0 of=11 |
| harness cleanup-actors-gone | FAIL | vanilla_id=-16644403 own_id=0 |

## Notes

(written after the bor run: anything the tables do not show, for example a message seen only on screen, a click
that was needed, or a Papyrus line worth quoting with its session and line number)
