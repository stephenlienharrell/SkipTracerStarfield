<!-- Positive control for tools/gates/wp-007/check-patch-watch.mjs --must-flag (leaf-wp-007.1:G22): tests/patch-watch.md without the PW-G18 row and with the PW-G24 CHECK emptied. Not a real list. -->
# Patch-watch list v0

What to re-run when Bethesda patches the game or the Creation Kit, before any new PC work on the new build (MASTER-PLAN §2.11 "Game-update freeze policy", "Re-pin"; WP-007, pre-build review M8; final audit VO-26). v0 is drafted by leaf-prep-b1-tooling and finished by WP-007 (leaf-wp-007.1: PW-VO26 runnable with the SF1Edit INFO export and `tools/build/voice-integrity.mjs`); WP-140 makes the final version. The orchestrator re-pins only between milestones (§1.2 N9, D220), never inside a milestone or a batch.

## Order on a re-pin

1. Update the Steam copy and the CK, copy both again into `E:\SkipTracerDev\Stock Game\` (or the §1.2 N6 fallback), keep the old copy until step 4 passes.
2. Run every row below in table order, on bor, in the shell WP-002 recorded, through the dev MO2 instance (never `E:\Wabbajack\My Starfield List\`).
3. Load every library save once on the new build and save it under a new name with both builds in its `meta.json`; rebuild any that fails (final audit P-53, TP-32; `tests/save-library.md`).
4. Only when every row is green: record the new pins in §2.11 and `docs/toolchain.md` (orchestrator), and add a change-log line. A red row stops the re-pin; the old pin stays and the failure goes to the orchestrator as a verify package (WP-2xx).

## Rows

Each row: what it guards, its CHECK (run from the repo root on bor), the WP that owns the check, and from when it can run. `tools/gates/wp-007/patch-watch-run.mjs <row ID>` re-verifies, with `gate-check.mjs --reverify`, every committed ledger under `tests/gates/<owner>/` that names the row's gate; before the owner WP is Done it prints `NOT YET RUNNABLE` and exits 3, which counts as red on a re-pin.

| Row | After a game or CK update, check | CHECK | Owner | Runnable from |
|---|---|---|---|---|
| PW-VERSION | every installed tool still matches §2.11 or is re-pinned on purpose: game exe, `CreationKit.exe`, PapyrusCompiler, Archive2, CKPE (its `AllowSaveESM` patch for authoring mode A), SF1Edit 4.1.5s still loads the new `Starfield.esm` | `node tools/gates/wp-007/patch-watch-run.mjs PW-VERSION` | WP-002 | WP-002 Done |
| PW-OVERRIDE | a zero-override build: the plugin still loads with masters exactly Starfield.esm and SFBGS003.esm, medium, not localized, no override and no ITM (SF1Edit report line and the independent Node header check), every script compiles without `-release`/`-final`, the lint and the script closure pass | `powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1` | WP-007 | WP-007 Done |
| PW-HEADER | the header gate of §2.2 on the CK-saved plugin, against the last committed report | `powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_HeaderGate.pas -ProfileName SkTr-ck -Short -Out E:\SkipTracerDev\evidence\xedit\SkTr_HeaderGate.txt`, then `node tools/gates/wp-004/check-header.mjs E:\SkipTracerDev\evidence\xedit\SkTr_HeaderGate.txt --previous plugin/header/SkTr_HeaderGate.txt` (the last committed report; docs/parts/WP-004/harvest-integration.md) | WP-004 | WP-004 Done |
| PW-SMOKE | the smoke test of `plan/03` §6.2 on the new build: main menu, load, `help SkTr_Core 4 QUST` gives `FD` plus the SF1Edit slot, one `[Core]` init line per core quest, `coc SkTr_TestCell` and one debug-terminal action, quit and reload | `E:\SkipTracerDev\repo\.venv\Scripts\python.exe tools\pc\sktr_log.py check E1-F00` | WP-037 (case file from leaf-wp-037.2) | WP-006 Done |
| PW-G01 | G-01: the Wanted Poster Display additive hook still takes our quest on the real Trackers HQ board (`SFBGS003_WantedPosterQuestScript`) | `node tools/gates/wp-007/patch-watch-run.mjs PW-G01` | WP-017 | WP-017 Done |
| PW-G02 | G-02: our Story Manager nodes under the vanilla board branches (MissionNodeBounty_TA, MissionNodeBountySpace_TA) still fire, with no parent override and no starvation | `node tools/gates/wp-007/patch-watch-run.mjs PW-G02` | WP-017 | WP-017 Done |
| PW-G04 | G-04: the copied legendary ship (GBFM) still spawns with `PlaceShipAtMe` | `node tools/gates/wp-007/patch-watch-run.mjs PW-G04` | WP-015 | WP-015 Done |
| PW-G24 | G-24: the vanilla bounty-scanner tag still shows on our actors | - | WP-018 | WP-018 Done |
| PW-VO26 | voice reference integrity (VO-26): every WHOLE and PLAYER row of `docs/dialogue-index.csv` still exists in the pinned masters with one response, the same text hash and a voice file for its voice type | `powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_InfoExport.pas -ProfileName SkTr-ck -Short -Out E:\SkipTracerDev\evidence\xedit\SkTr_InfoExport.txt`, then `node tools/build/ba2-list.mjs --voices-in "E:\SkipTracerDev\Stock Game\Data" --out E:\SkipTracerDev\evidence\xedit\voices.txt --prefix sound/voice/`, then `node tools/build/voice-integrity.mjs --export E:\SkipTracerDev\evidence\xedit\SkTr_InfoExport.txt --voices E:\SkipTracerDev\evidence\xedit\voices.txt --baseline tests/gates/WP-007/evidence/vo26-baseline.json` (docs/parts/WP-007/bor-run.md) | WP-007 (check and SF1Edit export), WP-033 (index) | WP-007 Done (first baseline from leaf-wp-007.2) |

## Gates most likely to break, and why

- G-01, G-02: both hook into vanilla SFBGS003 records (the poster quest script, the Story Manager branches); a patch that edits those records or the script changes our entry point without touching our plugin.
- G-04: legendary GBFMs win from `BlueprintShips-Starfield.esm`; a ship-builder patch can change the copy path.
- G-18, G-24: engine behaviour (cruise, scanner) with no record of ours in between; only a game run shows a change.
- VO-26: a patch can rewrite or re-record vanilla lines our WHOLE rows reuse.
