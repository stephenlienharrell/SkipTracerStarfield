# WP-201 on bor: the run for leaf-wp-201.2

Written by leaf-wp-201.1 (cloud, 2026-12-20), revised 2026-12-21 after b22. Ledger: `tests/gates/WP-201/leaf-wp-201.2.md`. Every command runs in
**cmd.exe** from `E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`.
Part A and Part C are windowless (Stephen may use the PC). Part B is **one** game session of about 15-20 minutes that
quits itself; it runs **only after Stephen says "PC free"**. Nothing here starts the Creation Kit or SF1Edit, and no
step needs the screen or computer use. Time: Part A about 15 min (the first .NET restore may take longer), Part B
about 15-20 min (the runner's timeout is 45 min), Part C about 5 min.

Rules: binaries never enter git (only hashes); `Starfield.esm` is only read; MO2 must be closed for `deploy` and
`run`; the dev-only test plugin `SkTr_Proto_WP201.esm` lives only in the MO2 mod `SkTr-Proto-WP201` and is enabled
only for the session (sktr_game.py turns it on and restores the lists); every gate's evidence is under
`tests\gates\WP-201\evidence\`. Gate-check output goes into the repo only through the redacting wrapper (C2).

## b23: what to re-run after b22 (2026-12-21)

b22 (commit 9905111) answered Partial: the generated timer-only scene never played (0/50), everything else was clean.
The cloud then changed the generator's scene writer (an actor bound to a quest alias, ALID + FNAM on the timer action,
WNAM on the phase: the vanilla shape b22 measured), the test plugin spec (alias 2 = the player in each test quest,
bound as the scene's actor) and the session checks (words compared without case; a Start() before the quest had
stopped is flagged). The scripts did not change. Re-run, in this order:

- **Part A in full** (A0-A5, windowless): A1 because the C# source changed (B1 needs Windows evidence of the new
  source), A2 because the plugin changes (new hash), A3 because B3/B4/B4c changed (B4c is now a real gate: missing and
  extra must both be none), A4 and A5 because the deploy must hold the new plugin (A4 recompiles the same six scripts;
  it is quick and keeps compile.json beside the new build).
- **Part B** (one session, PC free).
- **Part C** in full (C1-C3).

Expected changes from b22: B1 `facts=4`; B3 `SCENES VANILLA-SHAPED count=5`; B4 `SCENE STATS RECORDED scenes=7613
timerScenes=<n> timerActions=<k>` (b22 counted 856 timer actions); B4c `SCENE LAYOUT MATCHED scenes=5 ... missing=none
extra=none`; B8 `... quick=20`; the quick row of the table now reads (b22's log, re-read: accepted 20/20, 5 not set up).
If B4c prints `FAIL SCENE LAYOUT DIFFERS`, keep going (the session still answers whether the scene plays) and report
the `missing=` and `extra=` lists and the `VALUE` lines of `scene-compare.txt`.

## What the session tests

The question (MASTER-PLAN WP-201): does a repeatable quest holding an alias, a timer, a remote registration and a
scene survive 50 stop/start cycles with a start routine that never fails? What does `Stop()` leave behind, and is a
`Start()` right after a stop refused? The answer is Yes, Partial (only the generated scene failed) or No (fallback:
two identical encounter quests used in turn); `docs\parts\WP-201\gate-results.md` explains each.

The test plugin (`tests\gates\WP-201\bor\proto\records\`, FormIDs 001600-00160B of the WP-201 block) holds:
`SkTr_Proto201_Raw` (set up in OnQuestInit, plain Stop/Start, no stages: what Stop leaves behind),
`SkTr_Proto201_Routine` (the start routine), `SkTr_Proto201_Quick` (Start right after Stop), `SkTr_Proto201_EncA` and
`SkTr_Proto201_EncB` (the fallback pair and the busy-hunter case), each with its aliases (Hold, the routine quests also
Spot, and since b23 alias 2 = the player as the scene's actor), a timer, a remote `OnStageSet` registration on the
beacon quest and a scene (one actor, one phase, one 3600 s timer action bound to the actor); the beacon quest `SkTr_Proto201_Beacon` (stages
1-400, the harness sets one per ping) and the harness quest `SkTr_Proto201_Harness` (start-game enabled). The scenes
are the first the records generator writes (`allowSceneProbe`, test config only); B3/B4/B4c look at their bytes.
b22 showed the first, timer-only shape never plays and no vanilla scene has it; b23 tests the vanilla shape.

Expected numbers when all is well: B8 `cycles=50 complete=50`, B9 `cycles=50 failed=0`, B10 `cases=3 after=ok`,
B11 `cycles=20 passed=20`, B12 `ANSWER RECORDED Yes routine=50/50 forced=clean pair=20/20`. B9 or B10 may fail: that
is an engine finding (the answer becomes Partial or No); report it, do not change scripts or checkers.

## Part A: windowless (start at once), about 15 min

### A0 Branch and ledger
```
git fetch origin
git checkout wp-201-quest-lifecycle
git pull --ff-only
if not exist tests\gates\WP-201\evidence mkdir tests\gates\WP-201\evidence
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-201\leaf-wp-201.2.md
```
Must print `LEDGER LINT OK manual=0`. Gates: B0

### A1 The C# generator tests (.NET 10, no game files)
```
.venv\Scripts\python.exe tools\records\run_dotnet_tests.py
node tools\gates\wp-201\check-dotnet-scene.mjs --host Windows
node tools\gates\wp-201\check-dotnet-scene.mjs --evidence tests\gates\WP-201\fixtures\dotnet-test-before-wp201.json --must-flag
node tools\gates\wp-141\records\check-dotnet-evidence.mjs --evidence tests\gates\WP-141\records\evidence\dotnet-test.json --root tools\records
```
The first rewrites `tests\gates\WP-141\records\evidence\dotnet-test.json` on this PC (the cloud copy says Linux, so B1
fails until this runs). Then `DOTNET SCENE TESTS PASSED facts=4`, `DOTNET SCENE CONTROL FLAGGED ...`,
`RECORDS DOTNET TESTS PASSED`. If a test fails, stop and report the `testTail` of the JSON (most likely
`TimerSceneIsWrittenInItsQuestsChildGroup`, which names the subrecord order Mutagen wrote; the cloud run of 2026-12-21
wrote `EDID FNAM HNAM NAM0 NEXT NEXT WNAM HNAM ALID LNAM DNAM ANAM NAM0 ALID INAM FNAM SNAM ENAM SNAM TNAM ANAM PNAM
INAM`). Gates: B1, B1c, B13

### A2 Build the test plugin (frozen lock, no game data)
```
.venv\Scripts\python.exe tests\gates\WP-201\bor\wp201_runs.py build
node tools\gates\wp-201\check-bor-evidence.mjs --build
```
The first ends `BUILD OK SkTr_Proto_WP201.esm <sha256>` (plugin in `E:\SkipTracerDev\scratch\WP201\out\`, hash in
`tests\gates\WP-201\proto\SkTr_Proto_WP201.esm.sha256`); the second prints `BUILD EVIDENCE OK`. The cloud build of the
same spec printed `BUILD OK` with 12 records. If the generator refuses the spec, stop and report
`tests\gates\WP-201\evidence\build.txt`. Gates: B2

### A3 Scene bytes: ours, then vanilla (Starfield.esm read-only)
```
node tools\gates\wp-201\scene-layout.mjs --plugin E:\SkipTracerDev\scratch\WP201\out\SkTr_Proto_WP201.esm --expect-sha256-file tests\gates\WP-201\proto\SkTr_Proto_WP201.esm.sha256 --min-scenes 5 --vanilla-shaped --out tests\gates\WP-201\evidence\proto-scenes.txt
node tools\gates\wp-201\scene-layout.mjs --plugin "E:\SkipTracerDev\Stock Game\Data\Starfield.esm" --stats --out tests\gates\WP-201\evidence\vanilla-scene-stats.json
node tools\gates\wp-201\scene-layout.mjs --plugin E:\SkipTracerDev\scratch\WP201\out\SkTr_Proto_WP201.esm --compare tests\gates\WP-201\evidence\vanilla-scene-stats.json --out tests\gates\WP-201\evidence\scene-compare.txt
```
Expect `SCENES VANILLA-SHAPED count=5`, `SCENE STATS RECORDED scenes=<n> timerScenes=<k> timerActions=<m>` (k at
least 1; the stats now cover every vanilla scene that holds a timer action, not only timer-only ones, of which there
are none) and `SCENE LAYOUT MATCHED scenes=5 vanillaTimerScenes=<k> missing=none extra=none`. A `FAIL SCENE LAYOUT
DIFFERS` line is reported with its lists and the `VALUE` lines (our value beside vanilla's most common ones), not a
stop: the session still runs. Gates: B3, B4, B4c

### A4 Compile the six scripts (flags and vanilla imports from E:\SkipTracerDev\build.config.json)
```
.venv\Scripts\python.exe tests\gates\WP-201\bor\wp201_runs.py compile
node tools\gates\wp-201\check-bor-evidence.mjs --compile
```
`COMPILE OK scripts=6`, then `COMPILE EVIDENCE OK scripts=6`. A compile error is reported with
`tests\gates\WP-201\evidence\compile.txt`, not fixed here (the cloud checker passed all six:
`node tools\papyrus-check\check.mjs`). Gates: B5

### A5 Deploy (MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-201\bor\wp201_runs.py deploy
node tools\gates\wp-201\check-bor-evidence.mjs --deploy
```
`DEPLOY OK SkTr-Proto-WP201 files=7`, then `DEPLOY EVIDENCE OK files=7`. Gates: B6

## Part B: PC free (only after Stephen says "PC free"), about 15-20 min

Before B1: MO2, the game, the CK and SF1Edit closed; MO2 `overwrite` empty. No other change to the profile: the run
turns the mod `SkTr-Proto-WP201` and its plugin on for this session only and puts the lists back.

### B1 The session (one launch, quits itself)
```
.venv\Scripts\python.exe tests\gates\WP-201\bor\wp201_runs.py run
```
The bat starts with `coc NewAtlantisSpaceport`; the harness quest waits for the player's 3D and 10 s more, then runs
the raw block (50), the routine block (50), the quick block (20), the pair block (20) and the forced cases, logs
`SKTR|DONE|H201|raw=50 routine=50 quick=20 pair=20 ...` and calls `Debug.QuitGame`. It must end `RUN EXIT 0`.
Evidence in `tests\gates\WP-201\evidence\session\` (the user log `SkTr_Harness201.user.log`, Papyrus SkTr lines,
exit.txt, the LOCALAPPDATA records) and `tests\gates\WP-201\evidence\run-console.txt`. Exit 1 with a DONE line is
still a result (the harness ran); exit 5 or 7 (never started, killed at the 45-minute timeout) is reported, not
retried more than once. Do not touch the PC while it runs: script timers pause in menus. Gates: B7

## Part C: windowless, about 5 min

### C1 Decide and record the answer
```
node tools\gates\wp-201\check-session.mjs --log tests\gates\WP-201\evidence\session\SkTr_Harness201.user.log --table --out tests\gates\WP-201\evidence\behaviour-table.md
node tools\gates\wp-201\check-session.mjs --log tests\gates\WP-201\evidence\session\SkTr_Harness201.user.log --routine --out tests\gates\WP-201\evidence\routine-result.txt
node tools\gates\wp-201\check-session.mjs --log tests\gates\WP-201\evidence\session\SkTr_Harness201.user.log --forced --out tests\gates\WP-201\evidence\forced-result.txt
node tools\gates\wp-201\check-session.mjs --log tests\gates\WP-201\evidence\session\SkTr_Harness201.user.log --pair --out tests\gates\WP-201\evidence\pair-result.txt
node tools\gates\wp-201\record-answer.mjs
```
Then the case control (the game folds equal string literals to one case, b22: QUICK and Quick):
```
node tools\gates\wp-201\check-session.mjs --log tests\gates\WP-201\evidence\session\SkTr_Harness201.user.log --table --mutate fold-case --same-unmutated
node tools\gates\wp-201\check-session.mjs --log tests\gates\WP-201\evidence\session\SkTr_Harness201.user.log --pair --mutate fold-case --same-unmutated
```
Expect `BEHAVIOUR TABLE RECORDED cycles=50 complete=50 quick=20`, `START ROUTINE OK cycles=50 failed=0`,
`FORCED FAILURES CLEAN cases=3 after=ok`, `PAIR RECORDED cycles=20 passed=<k>` and
`ANSWER RECORDED <Yes|Partial|No> routine=<k>/50 forced=<clean|not clean> pair=<k>/20`. The routine and forced
checks may fail (one line per failed cycle): that is the result, keep going to `record-answer.mjs`, which writes
`tests\gates\WP-201\evidence\answer.json` and the answer and table into `docs\parts\WP-201\gate-results.md`. Do not
edit the evidence. If a log line format surprises a checker (a cast printing differently), report the line, do not
change the checker. The two case commands print `TABLE SAME UNDER fold-case ...` and `PAIR SAME UNDER fold-case ...`.
Gates: B8, B8c, B9, B9c, B9d, B10, B10c, B11, B12

### C2 Gate check (through the redacting wrapper: the repo is public)
```
node tools\gates\wp-200\redact-gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-201\leaf-wp-201.2.md --out tests\gates\WP-201\evidence\gate-check-leaf-wp-201.2.txt
```
Approve only after reading every CHECK of the ledger and the scripts it calls (`tools\gates\wp-201\*.mjs`,
`tools\gates\wp-141\records\check-dotnet-evidence.mjs`, `tools\gates\wp-004\lint-ledger.mjs`). Expected: all MET when
the answer is Yes; B9 or B10 unmet when the engine says otherwise (report the ids).

### C3 Commit and push the evidence (branch wp-201-quest-lifecycle)
```
git add tests\gates\WP-201 tests\gates\WP-141\records\evidence\dotnet-test.json docs\parts\WP-201\gate-results.md
git commit -m "WP-201 leaf-wp-201.2 (bor): C# scene tests, built plugin and scene bytes, one lifecycle session, answer"
git push origin wp-201-quest-lifecycle
```
(with the commit trailer lines of the session). Never commit the .esm, the .pex or anything under
`E:\SkipTracerDev\scratch\`.

## What needs Stephen

Only the words "PC free" before Part B (one game session, about 15-20 minutes, no input during it). Parts A and C run
while he uses the PC. No Creation Kit step.

## If the answer is not Yes (decisions for the orchestrator, as questions)

- B9 fails only on the scene (`scene:` reasons) and the scene never played: keep generated quests scene-free and put
  repeatable-quest scenes in the CK (WP-205 harvest route)? (answer Partial)
- B9 fails on timers, registrations or aliases left behind: use the fallback, two identical encounter quests used in
  turn (B11 shows whether it holds), or add a settle wait after `IsStopped()` before `Start()`?
- `Start()` right after `Stop()` is accepted while the quest is still stopping (b22: accepted 20/20, 5 of 20 not set
  up for the new request): recorded as save rule L11 in `docs/parts/WP-201/save-rules.md` (wait for `IsStopped()`
  first; the routine and the pair path do, and the routine check now flags a start made before the stop).
- The vanilla-shaped scene still never plays (b23): put repeatable-quest scenes in the CK (WP-205 harvest route)?
- B10 fails (a forced skip leaves the quest running or something placed): may the skip path call `Stop()` directly
  instead of asking for the cleanup stage?
