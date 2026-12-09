# Part of `tests/matrix.md` from WP-037 (skeleton; the orchestrator merges it)

The PC test matrix (F-69; D38, D88 amended, D205: PC only, no Xbox or PS5). One row per case that the
epochs run again and again. The plan/02 line IDs say where a case is first run; the case file
(`tests/pc/cases/<line ID>.txt`, `plan/03` §4.2) is what runs. "Last result" is filled by each epoch's
Claude-run pass as `pass | fail | not run | pass (synthetic)` with the build tag, e.g. `pass E1 b3`.
Saves are the library codes of `plan/03` §7.3 (copies only, restored with `sktr_save.py restore`).
Tools are called through `E:\SkipTracerDev\repo\.venv\Scripts\python.exe` (never a bare python3).

## Install, update and removal (save cases)

| ID | Case | Save | Profile | First run | Case file | Last result |
|---|---|---|---|---|---|---|
| M-S01 | New game from the main menu with the mod on (audit P-15) | none (new game) | SkTr-dev | E2-S03 | E2-S03.txt | - |
| M-S02 | Mid-playthrough install on a fresh character | `NEW` | SkTr-dev | E1-F02 | E1-F02.txt | - |
| M-S03 | Mid-playthrough install on the long-save stand-in | `LONG` | SkTr-dev | E1-F02b, E1-S01 | E1-F02b.txt | - |
| M-S04 | Crimson Fleet states: not started, in progress, Fleet ending, SysDef ending | `CF-NS`, `CF-IP`, `CF-FLEET`, `CF-SYSDEF` | SkTr-dev | E4 | - | - |
| M-S05 | NG+ after entering the Unity | `NGP` | SkTr-dev | E7 | - | - |
| M-S06 | Update over the previous epoch's build with a DataVersion bump | `E<n-1>-END` | SkTr-dev | E2 onward | - | - |
| M-S07 | The update matrix: each older tagged build to the current one (audit P-13) | `E<k>-END` for each earlier k | SkTr-dev | E3 onward | - | - |
| M-S08 | Update applied mid-strike (audit P-14) | an in-epoch save taken mid-strike | SkTr-dev | E3 | - | - |
| M-S09 | Save and load mid-encounter and mid-capture (audit P-14) | in-epoch saves | SkTr-dev | E2 | - | - |
| M-S10 | Removal: plugin removed from a save that had it (F-09) | a save with the plugin | SkTr-dev | E1-S02, E1-F10 | E1-S02.txt | - |
| M-S11 | Load-order shift: our medium slot moves; checks expect `FD` plus the slot SF1Edit reports (audit P-39b) | `NEW` | SkTr-dev | E3 | - | - |
| M-S12 | Packed-clean install of the tagged zip, first line of every pass (audit P-08, TP-04) | `NEW` | SkTr-fresh | E1-F05, then `E<n>-F00` | E1-F05.txt | - |
| M-S13 | Cross-build: a library save made on another build is marked, not mixed (audit TP-22) | any library save | SkTr-dev | every pass | - | - |

## Optional content and compatibility

| ID | Case | Save | Profile | First run | Case file | Last result |
|---|---|---|---|---|---|---|
| M-C01 | Paid Trackers Creations sfta01-06 owned and enabled (detection only, no master) | `SFTA-ALL` | SkTr-dev | E2-F23 | E2-F23.txt | - |
| M-C02 | sfta01-06 not present: the "without" half, set by `dbg` on a base save (audit TP-23) | `NEW-BASE` | SkTr-base | E4 | - | - |
| M-C03 | Shattered Space owned and started | `SS` | SkTr-dev | E4 | - | - |
| M-C04 | Shattered Space absent | `NEW-BASE` | SkTr-base | E4 | - | - |
| M-C05 | Terran Armada (SFBGS050.esm) present, if owned (§1.2 N13) | `NEW` | SkTr-compat | E8 | - | - |
| M-C06 | A ship mod that moves or adds the Mantis transponder (Ship Builder Configurator) | `NEW` | SkTr-compat | E8 | - | - |
| M-C07 | A Trackers Alliance HQ mod | `PRE-SFTA00` | SkTr-compat | E8 | - | - |
| M-C08 | The community patch, early smoke (TP-24) | `NEW` | SkTr-compat | E3-S06 | - | - |
| M-C09 | One bounty or crime mod and one ambush spawner (TP-24, M24-32) | `NEW` | SkTr-compat | E8 | - | - |

## Soak and performance

| ID | Case | Save | Profile | First run | Case file | Last result |
|---|---|---|---|---|---|---|
| M-P01 | 30 minutes of the travel loop with empty shells: no SkTr line above 1 per minute, no stack dump (`sktr_log.py rate`) | `LONG` | SkTr-dev | E1-P01 | E1-P01.txt | - |
| M-P02 | Save growth over 50 spawn, fight and cleanup cycles, dev minus vanilla (G-13; `sktr_save.py size`) | `NEW` | SkTr-dev and SkTr-vanilla | E1-P02 | E1-P02.txt | - |
| M-P03 | 3-hour soak with `dbg seq soak`: stack dumps and growth (G-28 budget from the heartbeat) | `LONG` | SkTr-dev | E3-P01, E3-P02 | - | - |
| M-P04 | Release-candidate soak | `LONG` | SkTr-dev | E8-P01 | - | - |

## Playtest bar (D38)

| ID | Case | Who | First run | Evidence | Last result |
|---|---|---|---|---|---|
| M-B01 | Testers can name a hunter and say who hunted them and why | 3-5 outside testers (approved by Stephen) | E3 tester round | tally sheet in the epoch pack | - |
| M-B02 | The same at the release candidate | 3-5 outside testers | E8 tester round | tally sheet in the epoch pack | - |
| M-B03 | Console-safety lint result in every release candidate's evidence pack (D205) | Claude | E1-F20, E8-F08 | `node tools/lint/console-safe.mjs` output | - |
