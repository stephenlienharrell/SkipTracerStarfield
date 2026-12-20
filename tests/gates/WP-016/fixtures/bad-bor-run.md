# WP-016 on bor: the run for leaf-wp-016.2

Written by leaf-wp-016.1 (cloud, 2026-12-20). Ledger: `tests/gates/WP-016/leaf-wp-016.2.md`. Every command runs in
**cmd.exe** (the shell WP-002 recorded) from `E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`.
Part A and Part C are windowless (Stephen may use the PC). Part B is **one** game session of about 10 minutes that
quits itself; it runs **only after Stephen says "PC free"**. Nothing here starts the Creation Kit or SF1Edit, and no
step needs the screen or computer use. Time: Part A about 10 min (the first .NET restore of the ship tool may take
longer), Part B about 10 min, Part C about 5 min.

Rules: binaries never enter git (only hashes); `Starfield.esm` and `BlueprintShips-Starfield.esm` are only read; MO2
must be closed for `deploy` and `run`; the dev-only test plugin `SkTr_Proto_WP016.esm` (FormID block 001200-0012FF)
lives only in the MO2 mod `SkTr-Proto-WP016` and is enabled only for the session (sktr_game.py turns it on and
restores the lists); every gate's evidence is under `tests\gates\WP-016\evidence\` or `tests\gates\WP-016\proto\`.
Gate-check output goes into the repo only through the redacting wrapper (C3).

## What the run answers

G-03 (Mantis marker AV on the home ship), G-05 (engine power and speed), G-21 (home-ship change and unregistered
ship), G-22 (a module's AV read on the home ship). The questions, the decision rules and the fallbacks are in
`docs/parts/WP-016/gate-results.md`; the answers block at its end is written by C1 from the session log, never by
hand.

How the plugin is made: the records generator builds the harness quest (`SkTr_Proto016_Harness`, start-game
enabled); the dev-only ship tool `tests\gates\WP-016\bor\shiptool` (Mutagen 0.54.4, the generator's own medium-plugin
encoding) then adds our AV, two module copies and three copies of the Razorleaf (`bor\proto\ships.json`) to that
file. The generator does not write ships or AVs, and SF1Edit scripts are read-only by policy, so this tool is the
only writer; it stays under tests\ and never touches `SkipTracer.esm`.

## Part A: windowless (start at once), about 10 min

### A0 Branch and ledger
```
git fetch origin
git checkout wp-016-ship-reads
git pull --ff-only
if not exist tests\gates\WP-016\evidence mkdir tests\gates\WP-016\evidence
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-016\leaf-wp-016.2.md
```
Must print `LEDGER LINT OK manual=0`. Gates: B0

### A1 The ship tool's tests (.NET 10, synthetic masters, no game files)
```
.venv\Scripts\python.exe tests\gates\WP-016\bor\wp016_runs.py shiptests
node tools\gates\wp-016\check-bor-evidence.mjs --shiptests
```
The first builds the harness plugin with the generator (scratch only) and runs `dotnet test` with it; it ends
`SHIPTESTS OK {"failed": 0, "passed": 8, ...}` (8 tests passed in the cloud). The second prints
`SHIPTOOL EVIDENCE OK passed=8`. If a test fails, stop and report `tests\gates\WP-016\evidence\shiptool-test.txt`.
Gates: B1

### A2 Build the test plugin (frozen lock; the ship tool reads the game's masters, read-only)
```
.venv\Scripts\python.exe tests\gates\WP-016\bor\wp016_runs.py build
node tools\gates\wp-016\check-bor-evidence.mjs --build
node tools\gates\wp-016\check-bor-evidence.mjs --facts
```
The first ends `BUILD OK SkTr_Proto_WP016.esm <sha256>` (plugin in `E:\SkipTracerDev\scratch\WP016\out\`, hash in
`tests\gates\WP-016\proto\SkTr_Proto_WP016.esm.sha256`); `ships.txt` ends `SHIPS OK records=7 added=6
masters=Starfield.esm`. Then `BUILD EVIDENCE OK` and `GAME FACTS OK rows=7` (every FormID and EditorID the test relies
on, read from the real Starfield.esm and BlueprintShips-Starfield.esm). If the ship tool stops with `E_FACT`, the
game's records differ from the research dumps: stop and report `tests\gates\WP-016\evidence\ships.txt`, do not edit
ships.json. Gates: B2

### A3 Compile the harness (the build's compiler; flags and vanilla imports from E:\SkipTracerDev\build.config.json)
```
.venv\Scripts\python.exe tests\gates\WP-016\bor\wp016_runs.py compile
node tools\gates\wp-016\check-bor-evidence.mjs --compile
```
`COMPILE OK`, then `COMPILE EVIDENCE OK`. A compile error is reported with `tests\gates\WP-016\evidence\compile.txt`,
not fixed here (the cloud checker passed it: `node tools\papyrus-check\check.mjs`). Gates: B3

### A4 Deploy (MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-016\bor\wp016_runs.py deploy
.venv\Scripts\python.exe tests\gates\WP-016\bor\wp016_runs.py run
python tests\gates\WP-016\bor\wp016_runs.py fly
node tools\unlazy\scripts\gate-check.mjs --root . tests\gates\WP-016\leaf-wp-016.2.md
node tools\gates\wp-016\no-such-check.mjs
node tools\gates\wp-016\check-bor-evidence.mjs --deploy
```
`DEPLOY OK SkTr-Proto-WP016`, then `DEPLOY EVIDENCE OK`. Gates: B4

## Part B: PC free (only after Stephen says "PC free"), about 10 min

Before B1: MO2, the game, the CK and SF1Edit closed; MO2 `overwrite` empty. No other change to the profile: the run
turns the mod `SkTr-Proto-WP016` and its plugin on for this session only and puts the lists back.

### B1 The session (one launch, quits itself)
```
.venv\Scripts\python.exe tests\gates\WP-016\bor\wp016_runs.py run
```
The bat starts with `coc NewAtlantisSpaceport`; the harness quest waits for the player's 3D and 10 s more, then
spawns five ships one after another about 150 m in front of the player, reads them, makes each the home ship, reads
it again through `Game.GetPlayerHomeSpaceShip()`, measures engine power and position samples, makes one copy take off
and samples it, puts things back, logs `SKTR|DONE|H016|ships=5 events=<n> menus=<n>` and calls `Debug.QuitGame`
(about 6 minutes after the load). It must end `RUN EXIT 0`. Evidence in `tests\gates\WP-016\evidence\session\` (the
user log `SkTr_Harness016.user.log`, Papyrus SkTr lines, exit.txt, the LOCALAPPDATA records) and
`tests\gates\WP-016\evidence\run-console.txt`. A vanilla tutorial message box may appear after the first home-ship
change; the harness waits with `Utility.WaitMenuPause` and logs it, so nobody has to press anything; `menus=` counts
them. Exit 1 with a DONE line is still a result (the harness ran); exit 5 or 7 (never started, killed) is reported,
not retried more than once. The harness prints measured values only, never a verdict. Gates: B5

## Part C: windowless, about 5 min

### C1 Decide and record the answers
```
node tools\gates\wp-016\check-session.mjs --part valid
node tools\gates\wp-016\check-session.mjs --part controls
node tools\gates\wp-016\record-answer.mjs --write --update-doc
node tools\gates\wp-016\record-answer.mjs --check --doc-check
node tools\gates\wp-016\check-hygiene.mjs --paths tests/gates/WP-016/evidence,tests/gates/WP-016/proto,docs/parts/WP-016 --min 15
```
The first prints `SESSION COMPLETE ships=5 events=<n> menus=<n>`, the second `SESSION CONTROLS OK`; the third writes
`tests\gates\WP-016\evidence\answer.json`, rewrites the answers block of `docs\parts\WP-016\gate-results.md` and prints
one line per gate and `ANSWER WRITTEN <G-03>/<G-05>/<G-21>/<G-22>` (each Yes, Partial or No); the fourth
`ANSWER RECORDED ...`; the last `HYGIENE OK files=<n>`. Any of them may fail: that is the result; do not edit the
evidence or the checkers. If a line format surprises a checker, report the line. Gates: B6, B7, B8, B9, B10, B11, B12, B13

### C2 What to report besides the answers
The `ANSWER WRITTEN` line, the `menus=` count, and every `FAIL` line printed in C1. A No is a valid result (MASTER-PLAN
§1.1): the fallback in gate-results.md is then the question for the review, not a decision made here.

### C3 Gate check (through the redacting wrapper: the repo is public)
```
node tools\gates\wp-200\redact-gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-016\leaf-wp-016.2.md --out tests\gates\WP-016\evidence\gate-check-leaf-wp-016.2.txt
```
Approve only after reading every CHECK of the ledger and the scripts it calls (`tools\gates\wp-016\*.mjs`,
`tools\gates\wp-004\lint-ledger.mjs`).

### C4 Commit and push the evidence (branch wp-016-ship-reads)
```
git add tests\gates\WP-016 docs\parts\WP-016\gate-results.md
git commit -m "WP-016 leaf-wp-016.2 (bor): ship tool tests, test plugin, one harness session, answers G-03 G-05 G-21 G-22"
git push origin wp-016-ship-reads
```
(with the commit trailer lines of the session). Never commit the .esm, the .pex or anything under
`E:\SkipTracerDev\scratch\`.
