# WP-141 leaf 141.5 on bor: windowless live runs, 2026-12-10 (17:36-18:30Z)

Branch `bor-141-5` = `origin/wp-002-205-close` (68706a8) + `origin/wp-141-tools` (d742124) + `origin/wp-141-records`
(56bea8b). Rule for this pass: Stephen was using the PC, so nothing that opens a window ran (no game, CK, MO2 GUI,
SF1Edit, OBS). The leaf-wp-141.5 ledger itself is not written yet (orchestrator); this file records each item of
`tests/gates/WP-141/bor/live-141.5.txt` and of the H1-H8 handoff in `docs/parts/WP-141/records-generator.md`.

| Item | Result | Evidence (this folder unless named) |
|---|---|---|
| live 1a: `unittest discover tools\pc\tests` | PASS, 117 tests OK | 01-unittest-pc.txt |
| live 1b: `run-ps1-fixtures.ps1` (checks 1-8) | PASS (`PS1 FIXTURES OK`) after 2 fixes, see below; stderr holds the expected negative-case lines | 01-ps1-fixtures-stdout.txt, 01-ps1-fixtures-stderr.txt |
| live 2: pip install `tools\pc\requirements-uia.txt` | PASS: pins confirmed by pip freeze (pywinauto 0.6.9, six 1.17.0, comtypes 1.5.0, pywin32 312, psutil 7.2.2); `import pywinauto, win32api, comtypes, psutil` OK | 02-pip-install-uia.txt, 02-pip-freeze.txt |
| live 2: `sktr_uia.py dump ModOrganizer` | QUEUED (needs MO2 open: a window) | - |
| live 3: harness compile (PapyrusCompiler, no -release) | PASS: SkTr_HarnessCase, SkTr_HarnessSmoke exit 0 | ../compile/result.json, ../compile/compile-*.txt; runner `tests/gates/WP-141/bor/run-141.5-compile.ps1` |
| live 3: dev-only SkTr_Harness.esm from the generator | BUILT: spec `tests/gates/WP-141/bor/harness-records/smoke.yaml` (one start-game-enabled quest, script SkTr_HarnessSmoke, CaseId SMOKE); BUILD OK, no masters, flags 0x401, sha256 b4c17322...; packed with the two .pex into the dev-only MO2 mod `SkTr-Harness` (not enabled in any profile) | ../../bor/harness-records/formids.lock.json |
| live 4: smoke session (`sktr_game.ps1 -Id SMOKE`) | QUEUED (starts the game) | - |
| live 5: `sktr_mo2.ps1 -Action order` on SkTr-dev | RAN, exit 0 (engine order printed); the SF1Edit comparison is QUEUED (SF1Edit is a window) | 05-mo2-order-SkTr-dev.txt |
| live 5: `sktr_wwise.ps1 -Action convert`, 3 WAVs | PASS: `WWISE OK converted=3 format=0xFFFF/1 ch/44100 Hz` (real WwiseConsole 2021.1.10.7883, WP-205 P7 project copy) | 05-wwise-convert-3.txt |
| live 5: `sktr_shot.py --window Starfield.exe` | QUEUED (needs the game) | - |
| live 6: release listing after a real `tools\build.ps1` | NOT RUNNABLE YET: build.ps1 step 1 needs the CK-saved SkipTracer.esm + harvest manifest, which do not exist. `check-harness.mjs` without a listing: `HARNESS DEV-ONLY OK` | - |
| H1 / leaf-wp-141.3 G10: `run_dotnet_tests.py` | PASS after 2 fixes: build 0 errors, 8/8 tests passed, .NET SDK 10.0.405; `check-dotnet-evidence.mjs`: RECORDS DOTNET TESTS PASSED | tests/gates/WP-141/records/evidence/dotnet-test.json |
| tools/records Python tests | PASS, 92 tests OK | - |
| H2: generator build of tools/records/examples | PASS: PLAN OK 18 records, WRITE OK, DUMP OK, VERIFY OK (copyFrom NPC included, game data found), CONVERT OK 0x0->0x401, HEADER OK masters Starfield.esm only, FRAGMENTS OK 1, BUILD OK | H2-build.txt, H2-plan.json, H2-dump.json |
| H3: SF1Edit readback | QUEUED (SF1Edit opens its window even with -autoexit) | - |
| H4: Spriggit round trip on the generated esm | FAIL by its pass rule (E_ROUNDTRIP_BYTES), content equal: see finding F3 | H4-spriggit-result.txt, H4-spriggit-log.txt |
| H5, H7, H8 (in game) | QUEUED (game) | - |
| H6: PapyrusCompiler on the emitted fragment | PASS: QF_SkTr_Example_Quest_0000080D exit 0 with a stub SkTr:Example:ExampleQuest (OnStage10, OnDone) | ../compile/result.json |

## Window session 2026-12-10 18:09-18:40Z (Stephen's "PC free", 18:09Z)

Branch `bor-141-5` fast-forwarded to `66edc63` (cloud fix F3: the Spriggit pass rule compares records, not bytes).
Every program I opened was closed at the end; each game session backed up and restored ContentCatalog.txt.

| Item | Result | Evidence (this folder) |
|---|---|---|
| tools/records Python tests at 66edc63 | PASS, 94 tests OK | R2-records-tests-66edc63.txt |
| H4 re-run (rule of 66edc63) | **PASS**: `SPRIGGIT OK` files=20, exportDiff null, byteIdentical false (as F3 expected) | H4-spriggit-result-2.txt, H4-spriggit-log-2.txt |
| live 1a re-run (after F7) | PASS, 117 tests OK (5 harvest tests fail while MO2 runs: their busy guard, not a defect) | 01-unittest-pc-2.txt |
| live 2: `sktr_uia.py dump ModOrganizer` | **PASS**: 219 elements in 1.2 s, MO2 opened by `ModOrganizer.exe -p SkTr-dev`, closed after; `find --auto-id MainWindow.centralWidget.categoriesSplitter.splitter.layoutWidget_2.startGroup.startButton` MATCHES=1 (the id in live-141.5.txt's short form; MO2 2.5.2 nests it under categoriesSplitter) | 02-uia-mo2.txt, 02-uia-find-*.txt |
| live 4: smoke session `sktr_game.ps1 -Id SMOKE -BatLine "load SkTr_G31_devsession" -Mod SkTr-Harness -Plugin SkTr_Harness.esm` | **PASS**: exit 0, EXIT_REASON=SELF, DONE pass=2 fail=0 (formid/core/testcell/dt NOTRUN: no core quests yet), restore_ok, overwrite EMPTY; `check-contentcatalog.mjs` on the session records: CONTENTCATALOG BACKED UP AND RESTORED. Papyrus writes the case id as `Smoke` (string table case folding), not `SMOKE` | 04-SMOKE/ |
| live 5: `sktr_shot.py --window Starfield.exe` during the hold | **PASS**: PrintWindow 1302x776, nonblack 0.931 (second smoke run; the first missed the hold because my watcher could not read the open log, fixed) | 04-SMOKE/capture.sha256 |
| live 5: MO2 order vs SF1Edit order | **PASS**: LOADORDER_EQUAL, the same 20 plugins in the same order (SF1Edit 4.1.5 via `ModOrganizer.exe -p SkTr-dev run <SF1Edit64.exe>`, P10 script; SkTr-dev lists restored after) | 05-order-*.txt |
| H3: SF1Edit readback | **PASS**: exit 0 in 16 s, plugin unchanged, header 0x401, master Starfield.esm, all 18 planned records with EditorID and FormID (FD000800-FD000811); the 18 Check() lines are all the known 4.1.5 medium-master HITME warning | H3-run.txt, H3-readback.txt, H3-sf1edit-R.log; script tests/gates/WP-141/bor/xedit/SkTr_H3Check.pas |
| H5: FormID lookup in game | **PASS**: 18/18 `SKTR|Records|<id>|PASS` (kinds checked by cast where Papyrus has the type); quest running at stage 0, SetStage(10) ran the generated fragment, which called the stub's OnStage10: all 7 VMAD properties arrived (msg, tuning, count=3, scale=1.5, debug=false, tag=example, race=HumanCrowdRace) and the global went 0.25 -> 42 | 04-RECORDS/SkTr_Harness.user.log, H5-compile.txt, H5-harness-build.txt |
| H7: templated NPC | **PASS**: PlaceActorAtMe FD080800, 3D loaded, base = the record, race HumanCrowdRace, in SkTr_Example_HunterFaction at rank 1; the capture shows "EXAMPLE HUNTER" with a crowd look | 04-RECORDS/SkTr_Harness.user.log, 04-RECORDS/capture.sha256 |
| H8: voiced INFO | **PARTIAL**: Say(SkTr_Example_Topic_Line) on the NPC: subtitle "Example Hunter: An example line, voiced from our own voice folder by WEM File number." in the capture; the line ended ~6 s later (setStageOnEnd -> stage 100, OnDone logged), matching the 6.009 s WEM at sound\voice\SkipTracer.esm\genericcrowdmale04\0031bbe8.wem. **Not met: audio peak.** `sktr_audio.py level` read -240 dBFS for baseline and line alike (no game sound at all, ambient included), likely because the windowed game had no focus [Inferred, not tested]. | 04-RECORDS/h8-level.txt |

Dev-only material on bor (not committed): MO2 mod `SkTr-WP141-Records` (example SkipTracer.esm from H2, SkTr_HarnessRecords.esm,
the 4 .pex, the WEM), captures under `E:\SkipTracerDev\scratch\WP141\live\`. First tries kept beside them:
`RECORDS-try1-commaplugin` (my wrapper passed both plugins as one string: harness never started, killed at the 600 s timeout,
catalog restored) and `RECORDS-try2` (audio meter started from the wrong folder).

- **F7 `tools/pc/sktr_game.py`**: the harness log folder came from `%USERPROFILE%\Documents`, but bor's Documents is
  redirected to OneDrive, so `sktr_game.py` would never see DONE. `mygames()` now asks the shell for the Documents folder
  (SHGetFolderPathW CSIDL_PERSONAL), falling back to the old path; SKTR_MYGAMES still wins.
- **F8 `docs/parts/WP-002/pc-followup-2.md`**: its `$now` wrote whole seconds, while list-tree.mjs writes ms, so
  `check-contentcatalog.mjs` gave E_ORDER on a correct run (backup listing 18:12:50.403Z > started 18:12:50Z). `$now`
  now writes ms; run 2 passed. Run 1's files are kept on bor in `scratch\WP141\wp002-cc1-run1\`.
- **F9 `tools/gates/wp-141/records/check-spriggit.mjs`**: after 66edc63, leaf-wp-141.3 G8/G8c failed on bor
  (`E_ROUNDTRIP_BYTES ... unreadable: bad GRUP size at 24`): the check's fixture plugin was TES4 + "GRUP" + 60 filler bytes,
  which the new record parser rejects. The fixture is now one well-formed KYWD group of two records, as
  `tests/test_spriggit.py` builds it; EXPECT lines unchanged. Then G8 `RECORDS SPRIGGIT STEP OK`, G8c `CONTROL FLAGGED
  E_ROUNDTRIP_DIFF`. Output before the fix: `E:\SkipTracerDev\scratch\WP141\gate-leaf-wp-141.3-before-F9.txt` (bor only).

Ledgers re-verified after this session (gate-check --reverify --approve, one fresh cmd shell per ledger):

| Ledger | Result | Output |
|---|---|---|
| leaf-wp-002.2 | 40 met, G41 open (manual: the orchestrator reviews the Pipeline.cache record), as pc-followup-2.md expects | E:\SkipTracerDev\evidence\gate-check-wp002-6.txt (bor) |
| leaf-wp-205.1 | ALL MET 34/34 (G18 read both transcripts) | E:\SkipTracerDev\evidence\gate-check-wp205-4.txt (bor) |
| leaf-wp-141.1 | 19 met, G4 open (reads /mnt/project-files, cloud only), as before | gate-check-wp141-1-2.txt |
| leaf-wp-141.2 | ALL MET 19/19 | gate-check-wp141-2-2.txt |
| leaf-wp-141.3 | ALL MET 22/22 after F9 (G8, G8c failed before it) | gate-check-wp141-3-2.txt |

## Fixes made on bor (in this branch)

- **F1 `tests/gates/WP-037/bor/run-ps1-fixtures.ps1`** (first run ever on bor): `Invoke-Xedit` / `Invoke-Harvest`
  returned the wrapper's printed lines together with `$LASTEXITCODE` (PS 5.1 returns all pipeline output from a
  function), so `Check` got an array. The wrapper calls now go to `Out-Host`; `layout.py`'s JSON lines are joined
  before `ConvertFrom-Json`.
- **F2 `tools/pc/sktr_game.ps1`, `sktr_ck_harvest.ps1`, `sktr_mo2.ps1`, `sktr_wwise.ps1`**: `[CmdletBinding()]` made every
  named parameter positional too, so the documented `... -- --flag value` pass-through bound `--flag` values to the
  first free parameter (`-ProfileName`, `-Spriggit`, `-Timeout`). Now `[CmdletBinding(PositionalBinding = $false)]`:
  everything after `--` lands in `$Rest`. (`sktr_xedit.ps1` already worked.)
- **F4 `tools/records/SkTrRecords/RecordWriter.cs` / `RecordDumper.cs`**: Mutagen.Bethesda.Starfield 0.54.4 leaves
  `TerminalMenu.BodyTexts` and `MenuItems` null on a new record; 7 of 8 tests threw NullReferenceException at
  RecordWriter.cs:357 (the build had warned CS8602 there). Lists are now created on first use; the dumper reads
  null as empty.
- **F5 `tools/records/run_dotnet_tests.py`**: SDK 10.0.405 prints `Total tests: 8 / Passed: 8` lines, not
  `Failed: 0, Passed: 8, ...`, so the summary was null and G10 flagged E_TESTS even with all tests green. The runner
  now reads both formats.

- **F6 `tools/gates/wp-141/check-game-session.mjs`** (leaf-wp-141.2 G2/G3 failed on bor with E_NO_BACKUP):
  sktr_game.py redacts %USERPROFILE% to `C:\Users\USER` in the session record, and on bor the fake layout's temp
  folder is under %USERPROFILE%, so the record's backup_dir never matched the unredacted backup root. The check
  now redacts the root the same way before comparing (the tool and its records are unchanged).

## Ledgers re-verified on bor (gate-check --reverify --approve, fresh cmd shell, one call each)

| Ledger | Result | Output |
|---|---|---|
| leaf-wp-141.1 | 19 met, 1 unmet: G4 (its CHECK reads `/mnt/project-files`, the cloud project mount; not on bor) | gate-check-wp141-1.txt |
| leaf-wp-141.2 | ALL MET 19/19 (after F6) | gate-check-wp141-2.txt |
| leaf-wp-141.3 | ALL MET 22/22 (G10 met by the dotnet run, after F4/F5) | gate-check-wp141-3.txt |

## Finding F3 (for the orchestrator): Spriggit 0.41.0 normalises order

Round trip of the generator's SkipTracer.esm (4066 bytes): the YAML trees A and B are identical, the rebuilt file
has the same size, the same 19 records (incl. TES4) and the same record bytes except QUST 0100080D. The differences:

1. records inside a top group come back sorted by EditorID (ordinal), i.e. by the YAML file name: KYWD Emotion (808)
   before Hunter (807); NPC_ Copy (801) before Templated (800); MESG Hud (80C) before Notice (80B). The generator
   writes them in FormID order.
2. the quest's VMAD script properties come back sorted by name (SkTr_Count, SkTr_Debug, SkTr_Msg, SkTr_PlayerRace,
   SkTr_Scale, SkTr_Tag, SkTr_Tuning); the generator writes them in spec order.

Either the writer emits Spriggit's order (records by EditorID within each group, VMAD properties by name), after
which the byte rule should hold, or the H4 pass rule compares record sets instead of bytes. I did not change the
generator's order: the stability gates of leaf-wp-141.3 depend on it, so that is the cloud's call. (FH-4 saw the same
kind of reorder on a CK-made plugin.)
