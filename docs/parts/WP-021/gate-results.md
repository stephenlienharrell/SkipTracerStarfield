# WP-021 Gate G-15: plugin removal behaviour (early): results

Status: RESULT (bor batch b12, 2026-12-11: Part A, X1 and the seven-session chain on branch wp-021-removal at 0e07cd9,
evidence commit 975eb30; Part C finished in the cloud on 2026-12-11 from the committed evidence). The tables under
headings marked "measured" are written by `node tools/gates/wp-021/check-results.mjs --fill` from
`tests/gates/WP-021/evidence/` and re-checked against the evidence by gate B18, so they are never typed by hand; the
answer lines, the load message column and the notes are written by whoever reads the evidence. The orchestrator
merges this file into `docs/gate-results.md`. It feeds WP-030 (uninstall decision) and WP-137 (removal tests per item).

Earlier batch: bor batch b11 (2026-12-11, commit 4931c6f) gave no result: make-a and make-b could not fill the
stand-in's own-base alias slot (`spawn-1|FAIL ... alias=None`), so no save was made. Its results, ledger and evidence
are kept in `tests/gates/WP-021/runs/b11/`; the stand-in was changed for b12 (bor-run.md, "Batch b12").

Question (plan/01-technical-features.md, G-15 row): "Removing the plugin after cleanup leaves a stable save".
Branch if yes: "Documented uninstall path". Fallback: "Readme: revert to a pre-install save".

## Answer

G15-ANSWER: Yes (synthetic: stand-in encounter, coc-built saves, loads by the console `load` command of the startup bat; "pass (synthetic)" of plan/03 section 7.3 until WP-137 repeats it with the real encounter and Prepare to uninstall)
G15-BRANCH: documented uninstall path
G15-EVIDENCE: tests/gates/WP-021/evidence/sessions/ removed-a and removed-b (Stability rows: hold 1800 s, 60 beats, span 1826 s, max gap 30.6 s, DONE_SELF, stable=yes; harness 6/0 checks: core-absent, proto-absent, core-form-gone, proto-form-gone, hold-complete), reload-a and reload-b (the saves made after removal loaded: DONE_SELF, 6/0 checks, 4 beats over 120 s); Papyrus table (missing types are only the removed SkTr and stand-in scripts; 0 stack mismatches, 0 link failures); Load message table (no load waited for a click, from the START timing; captures opened by the orchestrator on 2026-12-17: no message on any, see Notes); rule of check-results.mjs --answer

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
| make-a | MAKE | no | DONE_SELF | 11/0 | SkTr021_A | 50 |
| keep-a | KEEP | no | DONE_SELF | 5/1 | - | 45.3 |
| removed-a | REMOVED | yes | DONE_SELF | 6/0 | SkTr021_A_after | 45.3 |
| reload-a | RELOAD | yes | DONE_SELF | 6/0 | - | 45.3 |
| make-b | MAKE_CLEAN | no | DONE_SELF | 15/0 | SkTr021_B | 50 |
| removed-b | REMOVED | yes | DONE_SELF | 6/0 | SkTr021_B_after | 45.3 |
| reload-b | RELOAD | yes | DONE_SELF | 6/0 | - | 45.3 |

## Load message

`captures` is measured (window captures taken by `wp021_runs.py` before the harness logged START and once after it;
the PNGs stay on bor, `shots.txt` lists them). `message` is written by the person who looked at them: the text of any
message the load showed, whether it waited for a click, and who clicked (or "none seen" with the capture names).

| session | captures | message |
|---|---|---|
| keep-a | 2 | none seen (keep-a-before-start-00, keep-a-after-start): the control; did not wait for a click (START 45.3 s after launch, unattended) Opened 2026-12-17 by the orchestrator (bor b13 copy, hashes equal): the 20 s capture is the title screen "PRESS ANY BUTTON TO START"; the after-start capture is the loaded game in New Atlantis with the HUD and no message box. |
| removed-a | 2 | none seen (removed-a-before-start-00, removed-a-after-start): did not wait for a click (START 45.3 s after launch, as the control keep-a, unattended); the 20 s capture is byte-identical to keep-a's Opened 2026-12-17 by the orchestrator (bor b13 copy, hashes equal): the 20 s capture is the title screen "PRESS ANY BUTTON TO START"; the after-start capture is the loaded game in New Atlantis with the HUD and no message box. |
| reload-a | 2 | none seen (reload-a-before-start-00, reload-a-after-start): did not wait for a click (START 45.3 s after launch, as the control keep-a, unattended); the 20 s capture is byte-identical to keep-a's Opened 2026-12-17 by the orchestrator (bor b13 copy, hashes equal): the 20 s capture is the title screen "PRESS ANY BUTTON TO START"; the after-start capture is the loaded game in New Atlantis with the HUD and no message box. |
| removed-b | 2 | none seen (removed-b-before-start-00, removed-b-after-start): did not wait for a click (START 45.3 s after launch, as the control keep-a, unattended); the 20 s capture is byte-identical to keep-a's Opened 2026-12-17 by the orchestrator (bor b13 copy, hashes equal): the 20 s capture is the title screen "PRESS ANY BUTTON TO START"; the after-start capture is the loaded game in New Atlantis with the HUD and no message box. |
| reload-b | 2 | none seen (reload-b-before-start-00, reload-b-after-start): did not wait for a click (START 45.3 s after launch, as the control keep-a, unattended); the 20 s capture is byte-identical to keep-a's Opened 2026-12-17 by the orchestrator (bor b13 copy, hashes equal): the 20 s capture is the title screen "PRESS ANY BUTTON TO START"; the after-start capture is the loaded game in New Atlantis with the HUD and no message box. |

## Papyrus log after removal

Measured from each session's full `papyrus.log`: engine lines that start `error:` or `warning:` (the harness's and
the stand-in's own lines are not counted); `missing types` = distinct script types the save named that could not be
loaded; `new vs control` = distinct messages (FormIDs and numbers masked) not in the control session keep-a.

| session | log lines | error lines | warning lines | missing types | SkTr types missing | bind failures | stack mismatches | link failures | new vs control |
|---|---|---|---|---|---|---|---|---|---|
| keep-a | 568 | 68 | 66 | 0 | none | 43 | 0 | 0 | control |
| removed-a | 495 | 113 | 107 | 15 | sktr:alertsquest, sktr:compat, sktr:core:managerquest, sktr:corequest, sktr:debug, sktr:devicequest, sktr:directorquest, sktr:ledgerquest, sktr:log, sktr:memoryquest, sktr:rosterquest, sktr:settings, sktr:sidesquest, sktr_proto021_enc, sktr_proto021_enc#encslot | 41 | 0 | 0 | 45 |
| reload-a | 226 | 69 | 69 | 0 | none | 44 | 0 | 0 | 1 |
| removed-b | 485 | 92 | 107 | 14 | sktr:alertsquest, sktr:compat, sktr:core:managerquest, sktr:corequest, sktr:debug, sktr:devicequest, sktr:directorquest, sktr:ledgerquest, sktr:log, sktr:memoryquest, sktr:rosterquest, sktr:settings, sktr:sidesquest, sktr_proto021_enc | 41 | 0 | 0 | 29 |
| reload-b | 223 | 66 | 69 | 0 | none | 41 | 0 | 0 | 1 |

## Stability

Measured from the harness heartbeat (every 30 s; `span s` = the last beat's real-time offset, `wall span s` = the
same from the log stamps) and the game's exit (`check-stability.mjs`). `stable` = the hold ran its length with no gap
over three beats, no hang, and the game quit by itself after DONE.

| session | hold s | beats | span s | wall span s | max gap s | outcome | stable |
|---|---|---|---|---|---|---|---|
| keep-a | 300 | 10 | 304.4 | 304 | 30.5 | DONE_SELF | yes |
| removed-a | 1800 | 60 | 1826.2 | 1826 | 30.6 | DONE_SELF | yes |
| reload-a | 120 | 4 | 121.6 | 121 | 30.4 | DONE_SELF | yes |
| removed-b | 1800 | 60 | 1826 | 1826 | 30.6 | DONE_SELF | yes |
| reload-b | 120 | 4 | 121.6 | 122 | 30.4 | DONE_SELF | yes |

## Spawned actors

Measured from the harness's `REC|actor` lines: what is left of the two spawned actors (`vanilla-base`: runtime
reference of a Starfield.esm NPC; `own-base`: its base is the stand-in's NPC record) at each point.

| session | tag | role | exists | deleted | disabled | loaded 3D | base |
|---|---|---|---|---|---|---|---|
| make-a | Live | vanilla-base | yes | false | false | true | [ActorBase < (0006631A)>] |
| make-a | Live | own-base | yes | false | false | true | [ActorBase < (FD090801)>] |
| keep-a | KEEP | vanilla-base | no | - | - | - | - |
| keep-a | KEEP | own-base | no | - | - | - | - |
| removed-a | load | vanilla-base | no | - | - | - | - |
| removed-a | load | own-base | no | - | - | - | - |
| removed-a | after-hold | vanilla-base | no | - | - | - | - |
| removed-a | after-hold | own-base | no | - | - | - | - |
| reload-a | load | vanilla-base | no | - | - | - | - |
| reload-a | load | own-base | no | - | - | - | - |
| make-b | Live | vanilla-base | yes | false | false | true | [ActorBase < (0006631A)>] |
| make-b | Live | own-base | yes | false | false | true | [ActorBase < (FD090801)>] |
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
| stand-in sd-merged-stop | PASS | core_ready=false |
| stand-in sd-timers | PASS | hb gt setup cancelled |
| stand-in sd-unregister | PASS | all remote events |
| stand-in sd-despawn-0 | PASS | id=-16645038 ref=[Actor < (FF020452)>] |
| stand-in sd-despawn-1 | PASS | id=-16645029 ref=[Actor < (FF02045B)>] |
| stand-in sd-slot-stopped | PASS | quest=[Quest <SkTr_Proto021_Slot (FD090805)>] waited=0.000000 |
| stand-in sd-debugmode-off | PASS | debugmode=[GlobalVariable <SkTr_G_DebugMode (FD08080B)>] |
| stand-in sd-sktr-quests-stopped | PASS | not_stopped=0 waited=0.000000 |
| stand-in stood-down | PASS | bad=0 |
| harness cleanup-done | PASS | state=2 waited=6.000000 |
| harness cleanup-proto-stopped | PASS | running=false slot_running=false |
| harness cleanup-sktr-quests-stopped | PASS | stopped=11 of=11 |
| harness cleanup-actors-gone | PASS | vanilla_id=-16645038 own_id=-16645029 |

## Notes

Written in the cloud on 2026-12-11 from the committed b12 evidence (the PNG captures stay on bor and were not opened
here). On 2026-12-17 bor b13 copied all 14 captures (hashes equal to the source) and the orchestrator opened them: every
20 s capture is the title screen ("PRESS ANY BUTTON TO START"), every after-start capture (including make-a and make-b
and their extra -after-start-2) is the loaded game in New Atlantis with the HUD; no message box on any (B17).

- **Load message, what the files show.** Each load session has two captures (`shots.txt`): `<id>-before-start-00`
  at the 20 s mark and `<id>-after-start` 10 s after the harness logged START. The five 20 s captures are the same
  file: SHA-256 `1cceaa2e4c4602076feeb3b45a39bd35174efb83db08556dee023ddd646e1b44`, nonblack 0.070, 1302x776, in keep-a
  (nothing removed) as in removed-a, reload-a, removed-b and reload-b, so at 20 s the removed loads showed exactly the
  control's screen. The after-start captures differ per session (in-game frames, nonblack 0.64-0.97). In every load
  session the harness logged START 45.3 s after launch (watch.json `start_seen_s` 45.27-45.33), the same as the
  control, and nobody was at the PC: a message box that waits for a click stops the load before START (run sheet,
  "A load waits on a message box"), so no load waited for a click. **Not shown by the files:** a message that
  appeared and went away by itself between the 20 s capture and START, or one that does not stop the load; and what
  a player sees when loading such a save from the Load menu: every load here was the console `load <save>` of the
  startup bat (`sStartingConsoleCommand=bat`), and whether the menu route shows a missing-content prompt is not
  tested. The bor session reported that it opened two of the load captures and saw no message box. Gate B17 (a
  person opens all ten captures) stays open until that is done on bor.
- **Created references are renumbered on load (keep-a).** make-a spawned the two actors as `FF020545` (vanilla base)
  and `FF02054E` (own base); after the load in keep-a the same aliases hold `FF016F93` and `FF016F95`, and the old IDs
  no longer resolve (`REC|Actor|tag=KEEP ... exists=0`). The actors are the saved ones: the stand-in's setup (the only
  code that fills these aliases, and the aliases have no fill conditions: proto-dump.txt lines 1802-1811 and
  1899-1903) did not run in keep-a (no `SKTR|P021|START` or `spawn-*` line), the stand-in's beat counter came back
  from the save (`load|n=1 beats=12`, make-a's beats 13 and 14 came after the save request, keep-a's first beat is 13)
  and all 60 stand-in beats of keep-a name the same two refs. The harness's `aliases-same` compares against the IDs
  it stored before the save, so its FAIL (and keep-a's 5/1 in the Sessions table) is that comparison, not a lost
  actor; check-sessions.mjs judges keep-a by `aliases-persist` instead (gate B8).
- **Spawned actors after a load: the rows say nothing.** For the same reason, every row of the Spawned actors table
  taken after a load (keep-a, removed-*, reload-*) looked up the pre-save FormID, so `exists no` there does not mean
  the actor is gone. Whether the vanilla-base actor of save A outlives the removal is not measured by b12. WP-137 (or
  a later harness) has to find it another way (for example by base object and position near the player).
- **alias-probe (b11 question).** The line has all four fields in make-a and make-b (papyrus.log line 783 and 799):
  `enc0=ProbeSecondAlias`, `enc1=None`, `enc2=None`, `slot0=StandInOwnBase`. So `GetAlias(0)` of the two-alias
  generated quest returns the alias the SF1Edit dump lists as ID 1 (`ProbeSecondAlias`), and `GetAlias(1)` returns
  None: the engine sees one alias where the plugin has two. The vanilla-base actor therefore sat in the alias named
  ProbeSecondAlias. A one-alias generated quest works (slot0). This needs a look at how the records generator writes
  a quest's alias list before WP-045/WP-048 build quests with several aliases (outside WP-021's files).
- **Papyrus after removal.** removed-a: 15 missing types (the 13 SkTr scripts and the two stand-in types, one a
  struct), removed-b: 14 (no struct type; probably because the stand-down sets the struct array to None before the save, not checked further); no stack or link
  failure in any session.
