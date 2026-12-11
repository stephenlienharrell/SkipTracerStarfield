# WP-010 on bor: the run for leaf 010.2

Written by leaf-wp-010.1 (cloud, 2026-12-11). Ledger: `tests/gates/WP-010/leaf-wp-010.2.md` (draft, marked for the PC run). Every command runs in **cmd.exe** from `E:\SkipTracerDev\repo`. Python runs only through `.venv\Scripts\python.exe`; Node is the one WP-002 installed. Each command writes an evidence file under `tests\gates\WP-010\evidence\`, and a gate reads it. Part C commits them all.

Part A is windowless. Part B opens SF1Edit through MO2, so it runs **only after Stephen says "PC free"**. Close every program it opens at the end. Nothing here starts the game or the Creation Kit, and nothing writes to a plugin: the three scripts are read-only (checked in A1 and again by `sktr_xedit.py` before each run), and the runner refuses to start when MO2 `overwrite` is not empty.

The work and its cloud answers: `tools\xedit\wp010-lookups.csv` (118 items) and `tests\gates\WP-010\cloud-answers.csv`. API evidence to confirm: `docs\parts\WP-010\xedit-api.md`, "What bor confirms".

## Part A: windowless

### A0 Branch and folders
```
git fetch origin
git checkout wp-010-lookups
git pull --ff-only
if not exist tests\gates\WP-010\evidence mkdir tests\gates\WP-010\evidence
```

### A1 Static checks of the three scripts and the result path
```
node tools\gates\wp-010\check-pas.mjs > tests\gates\WP-010\evidence\check-pas.txt 2>&1
node tools\gates\wp-010\check-pipeline.mjs > tests\gates\WP-010\evidence\check-pipeline.txt 2>&1
.venv\Scripts\python.exe tools\pc\sktr_xedit.py check-script tools\xedit\SkTr_WP010Records.pas > tests\gates\WP-010\evidence\check-script.txt 2>&1
.venv\Scripts\python.exe tools\pc\sktr_xedit.py check-script tools\xedit\SkTr_WP010Refs.pas >> tests\gates\WP-010\evidence\check-script.txt 2>&1
.venv\Scripts\python.exe tools\pc\sktr_xedit.py check-script tools\xedit\SkTr_WP010RefBy.pas >> tests\gates\WP-010\evidence\check-script.txt 2>&1
```
`check-pas.txt` must end `WP010 PAS OK`, `check-pipeline.txt` must end `PIPELINE OK`, and `check-script.txt` must say `READ-ONLY` three times. If any of them fails, stop and report: do not run Part B.

## Part B: needs PC free (SF1Edit windows)

Before B1, close MO2, the game, the CK and SF1Edit, and check that the MO2 `overwrite` folder is empty.

### B1 Before snapshots (the first-pass method: overwrite, profiles, mods, game Data)
```
node tools\gates\wp-002\list-tree.mjs --root "E:\SkipTracerDev\MO2\overwrite" --out tests\gates\WP-010\evidence\before-overwrite.txt --hash
node tools\gates\wp-002\list-tree.mjs --root "E:\SkipTracerDev\MO2\profiles" --out tests\gates\WP-010\evidence\before-profiles.txt --hash
node tools\gates\wp-002\list-tree.mjs --root "E:\SkipTracerDev\MO2\mods" --out tests\gates\WP-010\evidence\before-mods.txt --hash
node tools\gates\wp-002\list-tree.mjs --root "E:\SkipTracerDev\Stock Game\Data" --out tests\gates\WP-010\evidence\before-data.txt
```
`Data` is listed without hashes: it is too large to hash, so size and time are compared. The other three are hashed, so content is compared there, and MO2 may touch file times without failing the check.

### B2 The three SF1Edit runs
Load: the short list (Starfield.esm, SFBGS003.esm, SkipTracer.esm) plus the DLC plugins the lookups name. The scripts skip SkipTracer.esm and every `SkTr*` file. SF1Edit adds any missing masters itself [Unverified on 4.1.5s; if it refuses, add the master it names with another `--extra`].
```
.venv\Scripts\python.exe tools\pc\sktr_xedit.py run tools\xedit\SkTr_WP010Records.pas --short --extra BlueprintShips-Starfield.esm --extra ShatteredSpace.esm --extra SFBGS00D.esm --extra sfta01.esm --extra sfta02.esm --extra sfta03.esm --extra sfta04.esm --extra sfta05.esm --extra sfta06.esm --timeout 3600 --out tests\gates\WP-010\evidence\SkTr_WP010Records.txt > tests\gates\WP-010\evidence\run-records.txt 2>&1
.venv\Scripts\python.exe tools\pc\sktr_xedit.py run tools\xedit\SkTr_WP010Refs.pas --short --extra BlueprintShips-Starfield.esm --extra ShatteredSpace.esm --extra SFBGS00D.esm --extra sfta01.esm --extra sfta02.esm --extra sfta03.esm --extra sfta04.esm --extra sfta05.esm --extra sfta06.esm --timeout 5400 --out tests\gates\WP-010\evidence\SkTr_WP010Refs.txt > tests\gates\WP-010\evidence\run-refs.txt 2>&1
.venv\Scripts\python.exe tools\pc\sktr_xedit.py run tools\xedit\SkTr_WP010RefBy.pas --short --extra BlueprintShips-Starfield.esm --extra ShatteredSpace.esm --extra SFBGS00D.esm --extra sfta01.esm --extra sfta02.esm --extra sfta03.esm --extra sfta04.esm --extra sfta05.esm --extra sfta06.esm --build-refs --timeout 5400 --out tests\gates\WP-010\evidence\SkTr_WP010RefBy.txt > tests\gates\WP-010\evidence\run-refby.txt 2>&1
```
Each run must exit 0. Exit codes from `sktr_xedit.py`: 3 means overwrite was not empty after the run (stop and report: something was written), 4 not empty before, 5 no report, 6 read-only rule broken, 7 timeout, 9 safety refusal. On a 7, raise `--timeout` once and run that script again. The first pass took 18 minutes for a smaller list; the reference build for RefBy adds more.

### B3 After snapshots, then close everything
```
node tools\gates\wp-002\list-tree.mjs --root "E:\SkipTracerDev\MO2\overwrite" --out tests\gates\WP-010\evidence\after-overwrite.txt --hash
node tools\gates\wp-002\list-tree.mjs --root "E:\SkipTracerDev\MO2\profiles" --out tests\gates\WP-010\evidence\after-profiles.txt --hash
node tools\gates\wp-002\list-tree.mjs --root "E:\SkipTracerDev\MO2\mods" --out tests\gates\WP-010\evidence\after-mods.txt --hash
node tools\gates\wp-002\list-tree.mjs --root "E:\SkipTracerDev\Stock Game\Data" --out tests\gates\WP-010\evidence\after-data.txt
```
Check that MO2 and SF1Edit are closed (the runner closes SF1Edit with `-autoexit`; close MO2 by hand if it stays open).

## Part C: windowless

### C1 Results, completeness, unchanged files
```
node tools\gates\wp-010\parse-report.mjs --records tests\gates\WP-010\evidence\SkTr_WP010Records.txt --refs tests\gates\WP-010\evidence\SkTr_WP010Refs.txt --refby tests\gates\WP-010\evidence\SkTr_WP010RefBy.txt --cloud tests\gates\WP-010\cloud-answers.csv --out tests\gates\WP-010\evidence\7_second_pass.csv --stages-out tests\gates\WP-010\evidence\7_second_pass_stages.csv > tests\gates\WP-010\evidence\parse.txt 2>&1
node tools\gates\wp-010\check-results.mjs tests\gates\WP-010\evidence\7_second_pass.csv --complete > tests\gates\WP-010\evidence\check-results.txt 2>&1
node tools\gates\wp-010\check-unchanged.mjs --before tests\gates\WP-010\evidence\before-overwrite.txt --after tests\gates\WP-010\evidence\after-overwrite.txt --before tests\gates\WP-010\evidence\before-profiles.txt --after tests\gates\WP-010\evidence\after-profiles.txt --before tests\gates\WP-010\evidence\before-mods.txt --after tests\gates\WP-010\evidence\after-mods.txt --before tests\gates\WP-010\evidence\before-data.txt --after tests\gates\WP-010\evidence\after-data.txt > tests\gates\WP-010\evidence\check-unchanged.txt 2>&1
```
`parse.txt` must end `PARSED`, `check-results.txt` must end `RESULTS COMPLETE` and `check-unchanged.txt` must end `SNAPSHOTS UNCHANGED`. `parse-report` refuses a report without its `SKTR_WP010_END` line, which happens when a run was cut short.

### C2 API rows
Read `docs\parts\WP-010\xedit-api.md`, "What bor confirms", against the reports. Then write `tests\gates\WP-010\evidence\api-confirm.md`: one line per [Unverified] row, saying "held" or "failed" and naming the report line that shows it.

### C3 Gate check, commit, push
```
node tools\unlazy\scripts\gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-010\leaf-wp-010.2.md > tests\gates\WP-010\evidence\gate-check-leaf-wp-010.2.txt 2>&1
git add tests\gates\WP-010\evidence tests\gates\WP-010\leaf-wp-010.2.md
git commit -m "WP-010 leaf 010.2: SF1Edit second-pass lookups on bor"
git push -u origin wp-010-lookups
```
The project-files research folder cannot be reached from bor. The orchestrator copies `7_second_pass.csv` and `7_second_pass_stages.csv` into `research/xedit-lookups/` and updates the README section 7 and the INDEX.md row.

## Part D: SCEN probe and re-run of the Records script

Added in the cloud on 2026-12-11, after the first bor run. It closes **leaf-wp-010.2 B7**, with the new gate B11 for its snapshots. B2, B3 and B5 are run again on the new Records report.

Why: the first run found 0 SCEN for HAIL-SCENES (`DONE HAIL-SCENES 0 0`) while QUST `SE_Player_KT_Trait_Wanted` 000EA112 exists. The xEdit 4.1.5 source (READ) shows that a Starfield quest's child group is the next element of the QUST top group, so the old walk should have reached it. The cloud dialogue export names the scenes `SE_Player_Trait_Wanted_HailStart` / `HailCombat`, with no `KT_`, so the `prefix` search could not match them. The fixes:
- HAIL-SCENES is now kind `childof`: the SCEN records in `ChildGroup` of the quest whose whole EditorID is `SE_Player_KT_Trait_Wanted`, whatever their names (`tools\xedit\wp010-lookups.csv`, `make-wp010-lookups.mjs`, regenerated `SkTr_WP010Records.pas`).
- The hand-written read-only probe `tools\xedit\SkTr_WP010ProbeScen.pas` lists every version of that quest with:
  - its child group and the element after it in the top group;
  - every element under the group (groups included), and `ChildrenOf` of the group;
  - for four placed references from the Refs report, the `Cell` element next to the `ChildrenOf(GetContainer(r))` fallback.

  This marks the `ChildrenOf` row, which the first run never exercised.

Only Records is run again: Refs and RefBy did not change. Part B's rules apply: windowless steps first, SF1Edit only after Stephen says "PC free", MO2 `overwrite` empty before, and close everything at the end.

### D0 Branch
```
git fetch origin
git checkout wp-010-lookups
git pull --ff-only
if not exist tests\gates\WP-010\evidence\try3 mkdir tests\gates\WP-010\evidence\try3
```

### D1 Static checks (windowless)
```
node tools\gates\wp-010\check-pas.mjs > tests\gates\WP-010\evidence\check-pas.txt 2>&1
.venv\Scripts\python.exe tools\pc\sktr_xedit.py check-script tools\xedit\SkTr_WP010ProbeScen.pas > tests\gates\WP-010\evidence\check-script-probe.txt 2>&1
.venv\Scripts\python.exe tools\pc\sktr_xedit.py check-script tools\xedit\SkTr_WP010Records.pas >> tests\gates\WP-010\evidence\check-script-probe.txt 2>&1
```
`check-pas.txt` must end `WP010 PAS OK`, and it must list four scripts including `SkTr_WP010ProbeScen.pas`. `check-script-probe.txt` must say `READ-ONLY` twice. If not, stop and report.

### D2 Keep the first run's Records files (windowless)
```
copy /y tests\gates\WP-010\evidence\SkTr_WP010Records.txt tests\gates\WP-010\evidence\try3\SkTr_WP010Records.txt
copy /y tests\gates\WP-010\evidence\run-records.txt tests\gates\WP-010\evidence\try3\run-records.txt
copy /y tests\gates\WP-010\evidence\api-confirm.md tests\gates\WP-010\evidence\try3\api-confirm.md
```

### D3 Before snapshots (needs PC free from here to D5)
```
node tools\gates\wp-002\list-tree.mjs --root "E:\SkipTracerDev\MO2\overwrite" --out tests\gates\WP-010\evidence\before-overwrite-d.txt --hash
node tools\gates\wp-002\list-tree.mjs --root "E:\SkipTracerDev\MO2\profiles" --out tests\gates\WP-010\evidence\before-profiles-d.txt --hash
node tools\gates\wp-002\list-tree.mjs --root "E:\SkipTracerDev\MO2\mods" --out tests\gates\WP-010\evidence\before-mods-d.txt --hash
node tools\gates\wp-002\list-tree.mjs --root "E:\SkipTracerDev\Stock Game\Data" --out tests\gates\WP-010\evidence\before-data-d.txt
```

### D4 The probe, then the Records script again
```
.venv\Scripts\python.exe tools\pc\sktr_xedit.py run tools\xedit\SkTr_WP010ProbeScen.pas --short --extra BlueprintShips-Starfield.esm --extra ShatteredSpace.esm --extra SFBGS00D.esm --extra sfta01.esm --extra sfta02.esm --extra sfta03.esm --extra sfta04.esm --extra sfta05.esm --extra sfta06.esm --timeout 1800 --out tests\gates\WP-010\evidence\SkTr_WP010ProbeScen.txt > tests\gates\WP-010\evidence\run-probe.txt 2>&1
.venv\Scripts\python.exe tools\pc\sktr_xedit.py run tools\xedit\SkTr_WP010Records.pas --short --extra BlueprintShips-Starfield.esm --extra ShatteredSpace.esm --extra SFBGS00D.esm --extra sfta01.esm --extra sfta02.esm --extra sfta03.esm --extra sfta04.esm --extra sfta05.esm --extra sfta06.esm --timeout 3600 --out tests\gates\WP-010\evidence\SkTr_WP010Records.txt > tests\gates\WP-010\evidence\run-records.txt 2>&1
```
Each run must exit 0. The exit codes are as in B2. If the probe exits 5 (no report), read `run-probe.txt` for the SF1Edit script error, then stop and report it. Do not edit the probe on bor.

### D5 After snapshots, then close everything
```
node tools\gates\wp-002\list-tree.mjs --root "E:\SkipTracerDev\MO2\overwrite" --out tests\gates\WP-010\evidence\after-overwrite-d.txt --hash
node tools\gates\wp-002\list-tree.mjs --root "E:\SkipTracerDev\MO2\profiles" --out tests\gates\WP-010\evidence\after-profiles-d.txt --hash
node tools\gates\wp-002\list-tree.mjs --root "E:\SkipTracerDev\MO2\mods" --out tests\gates\WP-010\evidence\after-mods-d.txt --hash
node tools\gates\wp-002\list-tree.mjs --root "E:\SkipTracerDev\Stock Game\Data" --out tests\gates\WP-010\evidence\after-data-d.txt
```

### D6 Results, unchanged files (windowless)
```
node tools\gates\wp-010\parse-report.mjs --records tests\gates\WP-010\evidence\SkTr_WP010Records.txt --refs tests\gates\WP-010\evidence\SkTr_WP010Refs.txt --refby tests\gates\WP-010\evidence\SkTr_WP010RefBy.txt --cloud tests\gates\WP-010\cloud-answers.csv --out tests\gates\WP-010\evidence\7_second_pass.csv --stages-out tests\gates\WP-010\evidence\7_second_pass_stages.csv > tests\gates\WP-010\evidence\parse.txt 2>&1
node tools\gates\wp-010\check-results.mjs tests\gates\WP-010\evidence\7_second_pass.csv --complete > tests\gates\WP-010\evidence\check-results.txt 2>&1
node tools\gates\wp-010\check-unchanged.mjs --before tests\gates\WP-010\evidence\before-overwrite-d.txt --after tests\gates\WP-010\evidence\after-overwrite-d.txt --before tests\gates\WP-010\evidence\before-profiles-d.txt --after tests\gates\WP-010\evidence\after-profiles-d.txt --before tests\gates\WP-010\evidence\before-mods-d.txt --after tests\gates\WP-010\evidence\after-mods-d.txt --before tests\gates\WP-010\evidence\before-data-d.txt --after tests\gates\WP-010\evidence\after-data-d.txt > tests\gates\WP-010\evidence\check-unchanged-d.txt 2>&1
```
`parse.txt` must end `PARSED`, `check-results.txt` must end `RESULTS COMPLETE`, and `check-unchanged-d.txt` must end `SNAPSHOTS UNCHANGED`.

### D7 api-confirm (read the reports; windowless)
Open `tests\gates\WP-010\evidence\SkTr_WP010ProbeScen.txt` and the new `SkTr_WP010Records.txt` in a text editor, or search them with `findstr /n`. Rewrite `tests\gates\WP-010\evidence\api-confirm.md` from the copy in `try3\`. Keep one table row per [Unverified] row. The result column must start with `held`, `failed` or `not exercised`. Cite each line as `<file>:<line>` followed by the line's text in backticks; TABs may be written as spaces and ` ... ` may stand for a gap. B7's checker reads each cited line, so the numbers must be the new ones.
- **`Insert`** (and `Delete`): cite a `DONE` line of the new Records report with a count above 1.
- **Data-shape assumption 1**:
  - `held` if the probe has a `QUEST ... 000EA112` line with child group `1` and `CHILD` lines under it. Cite the `QUEST` line, one `CHILD` line and, if there are any, a `HIT HAIL-SCENES SCEN` line of the new Records report.
  - If the probe's `CHILD` lines include `REC SCEN` records but `DONE HAIL-SCENES` is still `0`, mark it `failed` and stop: the `childof` walk is wrong, and that needs a cloud fix.
  - If the child group has no SCEN at all, HAIL-SCENES stays a correct not-found. Mark `held` (the walk reached the group) and say so.
- **`ChildrenOf`**:
  - `held` if the probe's `PARENT` line gives `000EA112 SE_Player_KT_Trait_Wanted`, and every found `CELLOF` line has same `1`. Cite the `PARENT` line and the `CELLOF` lines.
  - Any `CELLOF` with same `0`, or an empty fallback FormID, is `failed`. Cite it and stop. The cloud fix is to drop the fallback from `CellOf`. It was never used in the 172 REF lines.
- Rows that held in the first run keep their result. Bring their line numbers up to date only if they cite `SkTr_WP010Records.txt`.

```
node tools\gates\wp-010\check-api-confirm.mjs > tests\gates\WP-010\evidence\check-api-confirm.txt 2>&1
```
`check-api-confirm.txt` must end `API ROWS CONFIRMED`. If it does not, its `[E_...]` lines say which row or citation is wrong. Fix the citation, not the checker.

### D8 Gate check, commit, push
```
node tools\unlazy\scripts\gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-010\leaf-wp-010.2.md > tests\gates\WP-010\evidence\gate-check-leaf-wp-010.2.txt 2>&1
git add tests\gates\WP-010\evidence tests\gates\WP-010\leaf-wp-010.2.md
git commit -m "WP-010 leaf 010.2 Part D: SCEN probe and Records re-run on bor"
git push origin wp-010-lookups
```
B8 reads the project files, which bor cannot reach, so B8 fails in the bor gate check; B10 reads a repo fixture and passes anywhere. After the push, the orchestrator copies the new `7_second_pass.csv` and `7_second_pass_stages.csv` into `research/xedit-lookups/` again. It updates the HAIL-SCENES line of README section 7 and runs `node tools/gates/wp-010/check-research.mjs --pc` (B8) in the cloud.
