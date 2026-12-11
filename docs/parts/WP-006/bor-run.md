# WP-006 on bor: the run for leaf-wp-006.2

Written by leaf-wp-006.1 (cloud, 2026-12-10). Ledger: `tests/gates/WP-006/leaf-wp-006.2.md`. Every command runs in
**cmd.exe** from `E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe` (never a bare `python`).
Part A and Part C are windowless (they can run while Stephen uses the PC). Part B is one block that runs **only after
Stephen says "PC free"**: SF1Edit twice (scripts, no window input), the Creation Kit once (the navmesh: the one step in
this WP that needs a person or a computer-use session at the window), the game five times (four sessions quit by
themselves; the fifth holds the game for a short computer-use block at the debug terminal and the console). The
windowless steps between them (pick, render, builds, Spriggit, deploy) stay inside Part B because each needs the
output of the window step before it. Everything Part B opens is closed again before it ends.

Time: Part A about 20 min, Part B about 80 min (SF1Edit lookup 5, render and work build 5, CK navmesh 15, final build
and export 10, SF1Edit readback 5, four game sessions 25, the hold session with its computer-use block 15), Part C
about 10 min.

**Re-run after batch b10 (2026-12-11, b10 ended 34/39 on leaf-wp-006.2).** Run the whole sheet again, Part A, Part B
(X1 to X7) and Part C, end to end: the cloud fix changed the scripts (A2), the harness (A3), the lookup (X1: it now
also reports the NavMeshSeedMarker STAT and the LIGH bases), the picks and cells (X2: every cell gets one
NavMeshSeedMarker ref at its player start and light refs, so the lock gains new IDs in the WP-006 block), the CK step
(X3: no Object Window drag any more) and the hold block (X7: the player starts in front of the lit terminal; the console
takes SkTr_DebugCmd by its load-order FormID). What b10 found and what changed: X3 the CK refused navmesh generation
without a NavMeshSeedMarker ref (b10 dragged one in by hand); X7 the unlit test cell drew as a white void, so the
terminal (B34) was never found, and `setstage SkTr_DebugCmd 20` answered `Item 'SkTr_DebugCmd' not found` (B36);
X6 B27 logged `SKTR|CMD|ready` before the verb's lines (the script wrote ready when it queued the verb; now
SkTr_Debug writes it after the verb ran) and B31 `dbg wait 2` moved 1.5 game hours (Game.PassTime(2) alone; the verb now
tops up the shortfall through the GameHour global and logs the split in `SKTR|DBG|wait|ok|passtime_h=.. gamehour_h=..`).
The b10 evidence files are overwritten by this run; the b10 notes stay in `evidence\x3-ck-notes.md` and `x7-notes.md`.

Rules carried from WP-004 and WP-005: binaries never enter git (only hashes); MO2 must be closed for every
`sktr_mo2.ps1`, `sktr_xedit`, `sktr_game` and `wp006_runs.py deploy/run` call; the dev-only harness plugin
`SkTr_Harness006.esm` lives only in the MO2 mod `SkTr-Harness006` and is on only during each session (sktr_game.py
turns it on and restores the lists); MO2 `overwrite` is empty before and after every SF1Edit and CK step; the evidence
of every gate is under `tests\gates\WP-006\evidence\`. A failure is reported with its log, not worked around.

## Part A: windowless (start at once), about 20 min

### A0 Branch and folders
```
git fetch origin
git checkout wp-006-cells
git pull --ff-only
if not exist tests\gates\WP-006\evidence mkdir tests\gates\WP-006\evidence
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-006\leaf-wp-006.2.md --manual B33
```
Gates: B0

### A1 The C# generator tests (the cell writer is new: CellTests)
```
.venv\Scripts\python.exe tools\records\run_dotnet_tests.py --out tests\gates\WP-006\evidence\dotnet-test.json
copy /Y tests\gates\WP-006\evidence\dotnet-test.json tests\gates\WP-141\records\evidence\dotnet-test.json
node tools\gates\wp-141\records\check-dotnet-evidence.mjs --evidence tests\gates\WP-006\evidence\dotnet-test.json --root tools\records
```
Must end `RECORDS DOTNET TESTS PASSED`. The copy refreshes WP-141's leaf 141.3 G10 evidence, which the C# change of
this WP made stale (the same source hash binds both). A failing `CellTests` test stops the run: report the
`dotnet test` output in the evidence file; Part B needs a working cell writer.
Gates: B1

### A2 Compile (the build's compiler, flags and imports from E:\SkipTracerDev\build.config.json)
```
.venv\Scripts\python.exe tests\gates\WP-006\bor\wp006_runs.py compile
```
Every `.psc` under `scripts\Source` without `-release` (one call each: the SKTR lines are Debug.Trace, which `-release`
strips), including the generated `Fragments\Quests\QF_SkTr_DebugCmd_00000A1A.psc`, and the harness. Must end
`COMPILE OK`. A compile error is reported with its log under `evidence\compile\`, not fixed here.
Gates: B2

### A3 Harness plugin variants (one per session, same FormIDs)
```
.venv\Scripts\python.exe tests\gates\WP-006\bor\wp006_runs.py variants
```
Must end `VARIANTS OK` (five builds of `SkTr_Harness006.esm`: cell, holding, refuse, verbs, hold).
Gates: B3

## Part B: PC free (only after Stephen says "PC free"), about 80 min

Before X1: MO2, the game, the CK and SF1Edit closed; MO2 `overwrite` empty; the profile `SkTr-dev` without
`SkTr_Harness006.esm` active.

### X1 SF1Edit lookup of the vanilla bases (read-only script), about 5 min
```
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tests\gates\WP-006\bor\SkTr_Lookup006.pas -ProfileName SkTr-dev -Short -Out tests\gates\WP-006\evidence\lookup006.txt
```
The report's last line is `LOOKUP006 END marker=.. floor=.. terminal=.. lighting=.. race=.. npc=.. seed=.. light=..`.
If a count is 0 or the line is missing, stop and report the file: the picks are never guessed. `seed` counts the STAT
records whose EditorID holds `NavMeshSeed` (the CK's own seed marker base), `light` every LIGH (`LIT|` lines with the
DAT2 light type, radius, colour, flags, flicker amplitude and model as SF1Edit reads them).
Gates: none here (B4-B6 read this file; they are named in X2)

### X2 Pick, render, work build for the CK (no window), about 5 min
```
node tools\gates\wp-006\render-cells.mjs pick --lookup tests\gates\WP-006\evidence\lookup006.txt --out tools\gates\wp-006\cells\picks.json
node tools\gates\wp-006\render-cells.mjs render
node tools\gates\wp-006\check-cells.mjs --final tests\gates\WP-006\evidence\lookup006.txt
.venv\Scripts\python.exe tools\records\sktr_records.py plan --out tools\records\out\wp006-plan\plan.json
.venv\Scripts\python.exe tools\records\sktr_records.py next-free --block WP-006
.venv\Scripts\python.exe tools\records\sktr_records.py build --out tools\records\out\wp006-work --next-formid <the hex next-free printed> > tests\gates\WP-006\evidence\build-work.txt 2>&1
```
`pick` prints `PICKS OK coc=.. spawn=.. seed=.. light=.. floor=.. ...` (write the line into the run notes); `render`
rewrites `plugin\records\wp006-cells.json` from the real bases: each cell now holds `<cell>_NavSeed` (the picked
NavMeshSeedMarker, at the COC marker, the player start) and `<cell>_Light01..` (the picked light: five 4 m above the
test cell floor, one in the holding cell); `check-cells` must print `CELLS OK FINAL` (it fails with E_SEED / E_LIGHT
while a cell lacks them). The `plan` step runs before `next-free` on purpose: it writes the 8 new ref IDs (2 seeds, 6
lights) into `plugin\records\formids.lock.json` first (it prints `lockChanged=true` once; the planner gives them the
next IDs of the WP-006 block, after the b10 navmesh IDs 000A25 and 000A26, which stay reserved and unused), so the
`--next-formid` that `next-free` prints lies above them and the CK's new navmesh IDs cannot collide with a planned ref.
The work build must end `BUILD OK`.
Gates: B4, B5, B6

### X3 Creation Kit: generate the navmesh of both cells (a person or a computer-use session), about 15 min
The one GUI step of WP-006 (WP-205 P4: the CK's command-line switches never exit, so navmesh generation cannot be
scripted). Nothing else is edited in the CK. Each cell already holds its NavMeshSeedMarker ref from the generator
(`SkTr_TestCell_NavSeed`, `SkTr_HoldingCell_NavSeed`, at the player start; the Starfield CK's Recast generation
refuses a cell without one, b10), so no Object Window drag is needed. If the CK still answers `Missing
NavMeshSeedMarker`, stop and report its text (do not drag one in: the build carries only the NAVM records).
1. Copy `tools\records\out\wp006-work\SkipTracer.esp` into a new MO2 mod folder `SkTr-Navmesh006` (only this file),
   enable it in the profile `SkTr-ck`, and make sure `SkipTracer-work` (the `.esm`) is **off** in that profile.
2. Start the CK through MO2 (profile `SkTr-ck`). File > Data: tick Starfield.esm, SFBGS003.esm and SkipTracer.esp,
   Set Active File on SkipTracer.esp, OK. Dismiss the load warnings (write their text into the run notes).
3. Cell View, World Space "Interiors": open `SkTr_TestCell` (listed as `SkTrTestCell`). NavMesh > Generate Current
   Cell (Recast dialog, Default Settings, OK), then "Finalize current cell's navmeshes" (Ctrl-1); the status bar shows
   `Finalize Cell Complete`. Do the same for `SkTr_HoldingCell` (`SkTrHoldingCell`). Write each cell's NavMeshCount
   into the run notes.
4. File > Save. Close the CK. The saved `SkipTracer.esp` is in MO2 `overwrite` or back in `SkTr-Navmesh006`
   (MO2 writes an edited file back into the mod that holds it). Move it to
   `tools\records\out\wp006-ck\SkipTracer.esp`; `overwrite` must then be empty (list anything else that is there,
   delete nothing else). Turn `SkTr-Navmesh006` off again (it is never deployed).
If the CK refuses the work file or offers no navmesh for a cell, stop and report what it showed (B8 stays unmet).
Gates: none here (B8 reads the next build)

### X4 Final build with the navmesh, record, Spriggit export, deploy (no window), about 10 min
```
.venv\Scripts\python.exe tools\records\sktr_records.py build --out tools\records\out\wp006 --navmesh-from tools\records\out\wp006-ck\SkipTracer.esp --navmesh-block WP-006 > tests\gates\WP-006\evidence\build-navmesh-reserve.txt 2>&1
.venv\Scripts\python.exe tools\records\sktr_records.py build --frozen --out tools\records\out\wp006 --navmesh-from tools\records\out\wp006-ck\SkipTracer.esp --navmesh-block WP-006 > tests\gates\WP-006\evidence\build-wp006.txt 2>&1
node tools\gates\wp-004\record-esm.mjs --esm tools\records\out\wp006\SkipTracer.esm --record plugin\SkipTracer.esm.sha256 --manifest plugin\harvest-manifest.json
node tools\build\esm-check.mjs tools\records\out\wp006\SkipTracer.esm --masters Starfield.esm,SFBGS003.esm --reference "E:\SkipTracerDev\Stock Game\Data\SFBGS003.esm" > tests\gates\WP-006\evidence\esm-check-wp006.txt 2>&1
.venv\Scripts\python.exe tools\records\sktr_records.py spriggit --plugin tools\records\out\wp006\SkipTracer.esm --work tools\records\out\wp006\spriggit --compare plugin\SkipTracer --update > tests\gates\WP-006\evidence\spriggit-wp006.txt 2>&1
.venv\Scripts\python.exe tools\records\sktr_records.py spriggit --plugin tools\records\out\wp006\SkipTracer.esm --work tools\records\out\wp006\spriggit --compare plugin\SkipTracer > tests\gates\WP-006\evidence\spriggit-wp006-compare.txt 2>&1
.venv\Scripts\python.exe tests\gates\WP-006\bor\wp006_runs.py deploy --esm tools\records\out\wp006\SkipTracer.esm
```
The first build writes the carried navmesh IDs into the lock as `reserved` (its log shows `LOCK RESERVED navmesh
ids=...`); the second, frozen, is the evidence build: it must show one `NAVMESH SkTr_TestCell ...` and one
`NAVMESH SkTr_HoldingCell ...` line and end `BUILD OK`. `esm-check` must end `ESM HEADER OK`; the compare run must
print `"exportDiff": []`. The deploy copies the plugin and the dev `.pex` into `SkipTracer-work`, the harness `.pex`
into `SkTr-Harness006`.
Gates: B7, B8, B9, B10, B11, B12, B13, B18

### X5 SF1Edit readback: header gate, dump, split, ways into the holding cell, about 5 min
```
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_HeaderGate.pas -ProfileName SkTr-dev -Short -Out tests\gates\WP-006\evidence\wp006-headergate.txt
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_DumpRecords.pas -ProfileName SkTr-dev -Short -Out tests\gates\WP-006\evidence\wp006-dump.txt
node tools\xedit\split-dump.mjs tests\gates\WP-006\evidence\wp006-dump.txt plugin\dump --file SkipTracer.esm
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\pc\xedit\SkTr_ListHoldingCellLinks.pas -ProfileName SkTr-dev -Short -Out tests\gates\WP-006\evidence\holding-links.txt
```
The last report must end `HOLDINGCELL_LINKS=0 ALLOWED=0 CELL_FOUND=1`. If the header gate or the override check
counts an override (for example a navmesh info record the CK wrote into a vanilla record: the build carries only
the NAVM records of our two cells, so it should not), stop and report the dump lines.
Gates: B14, B15, B16, B17

### X6 The game sessions, about 25 min (four launches in a row, each quits itself)
```
.venv\Scripts\python.exe tests\gates\WP-006\bor\wp006_runs.py run > tests\gates\WP-006\evidence\runs-console.txt 2>&1
.venv\Scripts\python.exe tests\gates\WP-006\bor\wp006_runs.py status
```
The chain (wp006_runs.py docstring): cell (`coc SkTr_TestCell`), holding (`coc SkTr_HoldingCell`), refuse (debug mode
0, every verb refused), verbs (debug mode 1: every verb, mark, two dumps, audit control, seq selftest50, the
`SkTr_DebugCmd` stage set twice, wait 2, debug mode back to 0). Each is one `sktr_game.py` session (bat start, harness
log, self quit, restore); every session first gives the vanilla Frontier as home ship (coc start, WP-005 `GiveShip`).
It stops at the first failed session; `status` shows which; `run --from <session>` continues after a fix.
Gates: B19, B20, B21, B22, B23, B24, B25, B26, B27, B28, B29, B30, B31

### X7 The hold session and its computer-use block, about 15 min
Windowless first (MO2 closed): the console ID of `SkTr_DebugCmd` for this profile, derived from the load order
(`FD<medium slot>0A1A`; the console keeps no EditorIDs at runtime, b10):
```
.venv\Scripts\python.exe tests\gates\WP-006\bor\wp006_runs.py console-id --profile SkTr-dev
```
It prints `DERIVED setstage <ID> 20` (b10's run used FD080A1A). Then the session:
```
.venv\Scripts\python.exe tests\gates\WP-006\bor\wp006_runs.py run --only hold > tests\gates\WP-006\evidence\runs-hold.txt 2>&1
```
The harness sets debug mode 1 and `SkTr_G_DbgArg1` to 1, moves the player 1.5 m in front of the debug terminal (on the
line from the start point to the terminal, which stands 4 m ahead of the start at (0, 4), lit by five light refs) and
turns the player to face it, logs `SKTR|H006|NOTE terminal dist=.. heading=..` and `SKTR|H006|NOTE console setstage
<ID> 20 quest=..` (the ID the game itself gives the quest), then `hold-now`, and holds the game for 600 s; then it
quits the game itself. Once `hold-now` is in the harness user log, run `wp006_runs.py console-id --profile SkTr-dev`
again from a second shell (it reads the live user log): it prints `LOGGED setstage <ID> 20` and `MATCH`; on
`MISMATCH` type the LOGGED ID and write both into the run notes. In the hold time the person (or a computer-use
session) at the window, in this order:
1. The first screenshot shows the terminal straight ahead, about 1.5 m away (a desk-top computer whose screen floats about 0.7 to 1.1 m above the floor: the picked TERM has no desk of its own, its OBND box starts 0.73 m up). Press the activate key (E). If no
   activation prompt shows, the NOTE line's `heading` is the turn in degrees from the player's facing to the terminal
   (positive: to the right); turn by that, step forward until the prompt shows, then press E. Write what the first
   screenshot showed (lit room, terminal visible or not) into the run notes.
2. Open each page in turn (State, Ledger, Director, Tests) and run every item of the page once, top to bottom, waiting
   on its "Sent: ..." screen about 2 s (the verb runs in a Papyrus timer just after the item) and going back each
   time: State 1, 2, 3, 4, 25, 26; Ledger 5, 6, 7, 8, 9, 10, 11, 18; Director 12, 13, 14, 15, 16, 17, 21, 22; Tests 19,
   20, 23, 24, 27. (25 is `hb 1`, which starts a once-a-second heartbeat line; 27 waits one game hour.) Then "Exit".
3. The console (the first open in a session may show the "disable achievements" box: answer OK). Type one line per
   console open, and close the console after each line and wait about 3 s before opening it again (the verbs run in a
   Papyrus timer, which does not run while the console is open; b10 typed both setstage lines in one open, so the
   audit lines came only after the console closed and B36 failed):
   `cgf "SkTr:Debug.Run" "mark" "WP006-CON"`, then `setstage <ID> 20`, then `setstage <ID> 20` again, with `<ID>`
   the LOGGED one (else the DERIVED one). Never `setstage SkTr_DebugCmd 20`.
4. Leave the game alone; it quits by itself when the hold ends.
Write into the run notes what the terminal pages showed (any page that did not open, any item missing). If the
terminal menu also holds Papyrus timers (as the console does), every verb line comes only after "Exit" and B34 fails
with "no <verb> line after SKTR|TERM|item=<n>": report that with the log, it needs a script change, not a re-run.
Gates: B32, B34, B35, B36

### X8 dbg say (carried, not run now)
`dbg say <line ID>` needs a voiced INFO line of ours; WP-006 has none (the builder never invents story content). The
orchestrator carries B33 to the first WP that ships a voiced line with a `debug_say_id`.
Gates: B33

### Then
Tell Stephen the PC is his again (the game, MO2, the CK and SF1Edit closed; `overwrite` empty).

## Part C: windowless, after Part B, about 10 min

### C1 Hygiene of everything this run commits
```
node tools\gates\wp-004\check-hygiene.mjs --paths tests\gates\WP-006\evidence,plugin\SkipTracer,plugin\dump\SkipTracer.esm,plugin\SkipTracer.esm.sha256,plugin\harvest-manifest.json,plugin\records,tools\gates\wp-006\cells
```
A user folder other than `C:\Users\USER` in a log: replace it with `C:\Users\USER` in that evidence file first.
Gates: B37

### C2 Re-verify, commit, push
```
git add tests\gates\WP-006 tests\gates\WP-141\records\evidence\dotnet-test.json plugin\SkipTracer.esm.sha256 plugin\harvest-manifest.json plugin\records tools\gates\wp-006\cells
git add -f plugin\SkipTracer plugin\dump\SkipTracer.esm
node tools\gates\wp-005\check-tracked.mjs --paths plugin/SkipTracer,plugin/dump/SkipTracer.esm
node tools\unlazy\scripts\gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-006\leaf-wp-006.2.md > tests\gates\WP-006\evidence\gate-check-leaf-wp-006.2.txt 2>&1
node tools\unlazy\scripts\gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-006\leaf-wp-006.1.md > tests\gates\WP-006\evidence\gate-check-leaf-wp-006.1-bor.txt 2>&1
git add tests\gates\WP-006
git commit -m "WP-006 leaf-wp-006.2 (bor): cells with navmesh, export, SF1Edit readback, in-game debug runs"
git push origin wp-006-cells
```
`git add -f` because the repo's `*.esm` ignore rule also matches Spriggit's record folders and the split dump folder
(WP-005 handbook note). `check-tracked.mjs` must print `TRACKED OK`. The re-run of leaf-wp-006.1 on bor checks that
the cloud gates still hold after the real picks (G15 then reports `provisional=false`). Use the commit trailers of the
session brief. B33 is manual and carried; its EVIDENCE line is written in the WP that runs it.
Gates: B38
