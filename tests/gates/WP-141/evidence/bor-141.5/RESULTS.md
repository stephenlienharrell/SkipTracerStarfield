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
