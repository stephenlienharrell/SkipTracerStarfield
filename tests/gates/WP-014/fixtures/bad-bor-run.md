<!-- positive control for check-runsheet.mjs --must-flag: a game session in windowless Part A, gate B13 unnamed -->
# WP-014 on bor: the run for leaf-wp-014.2 (player capture transport G-19, hunter survival G-59)

Written by leaf-wp-014.1 (cloud, 2026-12-20). Ledger: `tests/gates/WP-014/leaf-wp-014.2.md`. Design, log lines and
open questions: `docs/parts/WP-014/capture-design.md`. Every command runs in **cmd.exe** (the shell WP-002 recorded)
from `E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`.

- **Part A** (windowless, Stephen may use the PC): about 10 min.
- **Part B** (PC free: 11 game sessions, all started and ended by script, each quitting itself): about 1 h 45 min in
  total. Nothing here starts the Creation Kit or SF1Edit, and no step uses the screen or computer use. B5 waits on C1.
- **Part C** (windowless): about 5 min.
- **Part D** (later, not in this run): the save-bound rows. It needs prepared saves from the save library (WP-009a/b)
  and, for two rows, one key press by Stephen or a computer-use step. Listed for the orchestrator and Stephen.

Prerequisite: a `tools\build.ps1` package of the merged plugin (`docs\parts\WP-006\integration-bor.md` B2) under
`<workDir>\dev-*\package`. A5's `deploy` picks the newest one and records its name; if it stops with `no ...
dev-*\package`, run integration-bor.md A2, B1 and B2 first.

Rules: binaries never enter git (only hashes); `Starfield.esm` is only read; MO2, the game, the CK and SF1Edit must be
closed for `deploy` and `run`; the dev-only prototype plugin `SkTr_Proto_WP014.esm` lives only in the MO2 mod
`SkTr-Proto014` and is on only during a session (sktr_game.py turns it and `SkipTracer-work` on and restores the lists);
every gate's evidence is under `tests\gates\WP-014\evidence\`; gate-check output goes into the repo only through the
redacting wrapper (C4). The sessions make two named saves in the SkTr-dev profile (`SkTr_WP014_stale`,
`SkTr_WP014_fade`); log them in `E:\SkipTracerDev\CHANGELOG-bor.md` (plan/03 section 2 rule 10). No library save is
loaded or written.

## What is tested (plan/03 section 8.5: no `tgm`, no `kill` of the player, no AI toggles in any defeat line)

One dev-only plugin, built once per session plan (only the values of `Plan`, `Method`, `Trials`, `RowTag` differ):
a lock owner quest (stands in for `SkTr_Core`: the one input layer, released on load when no capture is live and first
by the shutdown routine), a driver quest with seven aliases (`PlayerEssential` and `Hunter` flagged Essential), a dev
greeting said only during a yield trial, and a brig cell with a marker and a gear chest. Every session starts with
`coc NewAtlantisSpaceport` (or `coc SkTr_TestCell`, or `load <save>`), runs its trials and quits.

- **method-a / method-b** (G-19 comparison, audit P-24): Method A takes the defeat from the player's bleedout while
  `PlayerEssential` holds the player; Method B from the engine's health-threshold event
  (`RegisterForActorValueLessThanEvent`, 25 %), with `PlayerEssential` filled only as a safety net (a bleedout first is
  logged `detect=net`, a B miss). Four threats, five times each: three hostiles, three frag-grenade explosions at full
  health, a 120 m fall, a one-shot. Every caught defeat runs the full capture.
- **capture-planet / capture-cell** (G-19 transport): 20 captures at New Atlantis, 5 in our interior test cell.
- **rows**: quest item kept (5), defeat by an actor in no hunter faction (5), a teammate present (5), the shutdown
  routine (1).
- **survival** (G-59): 20 defeats of an alias-Essential hunter stand-in by two D64 foes, 5 by explosives, 5 with a
  teammate landing the last hit; it must escape (fade out) every time and never die.
- **yield** (F-31, VO-18): 5 times a hunter yields while two hostiles stay alive, then the player activates it.
- **save-stale / load-stale, save-fade / load-fade**: the lock across a save and load.

## Part A: windowless, about 10 min

### A0 Branch and folder
```
git fetch origin
git checkout wp-014-capture
git pull --ff-only
if not exist tests\gates\WP-014\evidence mkdir tests\gates\WP-014\evidence
```

### A1 The prototype plugin, one copy per plan (frozen lock, no game data)
```
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py build --method A
node tools\gates\wp-014\check-bor-evidence.mjs --build
```
```
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan method-a
```
`build` must print `BUILD OK SkTr_Proto_WP014.esm plans=18 method=A` (11 plans plus 7 row copies; about 20 s each);
the check `BUILD EVIDENCE OK plans=18`. Gates: B1.

### A2 Compile the two prototype scripts (never -release)
```
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py compile
node tools\gates\wp-014\check-bor-evidence.mjs --compile
```
`compile` must print `COMPILE OK scripts=2`; the check `COMPILE EVIDENCE OK scripts=2`. If the compile fails, report
`tests\gates\WP-014\evidence\compile.txt`. Gates: B2.

## Part B: PC free only (after Stephen says "PC free"), about 1 h 45 min

Before B1: MO2, the game, the CK and SF1Edit closed; MO2 `overwrite` empty.

### B1 Deploy (MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py deploy
node tools\gates\wp-014\check-bor-evidence.mjs --deploy
```
Copies `SkipTracer.esm` and every `SkipTracer - *.ba2` of the newest package into `SkipTracer-work` (its loose
`Scripts\` removed) and the two `.pex` into `SkTr-Proto014`. The check must print `DEPLOY EVIDENCE OK`. Gates: B3.

### B2 Method A session (about 10 min)
```
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan method-a
```
Must print `RUN session-method-a EXIT 0`. If the player died (Method A's Essential flag did not hold), the session can
end in a timeout: that is a result, not a reason to stop; go on with B3.

### B3 Method B session (about 10 min)
```
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan method-b
```

### B4 Decide the method (windowless; this is C1, run it here)
```
node tools\gates\wp-014\check-session.mjs --part methods
```
Prints `METHODS OK chosen=<A|B> ...`. If it chose **B**, rebuild the plan copies with B before going on (A1 again
with `--method B`, then `node tools\gates\wp-014\check-bor-evidence.mjs --build --method B`). If it printed `FAIL`
lines, stop Part B, run Part C and report them: the G-19 fallback (a player-chosen surrender prompt at low health)
then applies, and the remaining sessions wait for the orchestrator.

### B5 The chosen method's sessions (about 1 h 15 min, each quits itself)
```
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan capture-planet
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan capture-cell
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan rows
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan survival
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan yield
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan save-stale
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan load-stale
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan save-fade
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan load-fade
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py saves
node tools\gates\wp-014\check-bor-evidence.mjs --sessions
```
Each `run` prints `RUN session-<plan> EXIT <n>`; a non-zero exit is a result (the check and C1 say which), go on with
the next line. `load-stale` and `load-fade` start with `load SkTr_WP014_<kind>` in the startup bat (the console `load`
command is unverified in Starfield, plan/03 section 8.3): if their log shows `load|kind=none`, the load did not happen;
report it. `saves` must list both saves. The check must print `SESSIONS EVIDENCE OK sessions=11 method=<A|B>` (every session quit by
itself, restored its lists, left `overwrite` empty, and ran the plan copy that `build` recorded). Gates: B4.

## Part C: windowless, about 5 min

### C1 Decide every session (one part per gate)
```
node tools\gates\wp-014\check-session.mjs --part methods
node tools\gates\wp-014\check-session.mjs --part capture
node tools\gates\wp-014\check-session.mjs --part rows
node tools\gates\wp-014\check-session.mjs --part survival
node tools\gates\wp-014\check-session.mjs --part yield
node tools\gates\wp-014\check-session.mjs --part lock
```
Each prints its OK line (yield: `YIELD ANSWERED answer=<yes|no|partial>`) or `FAIL` lines naming what the log shows.
A FAIL is a finding to report, not a reason to edit anything. Gates: B5-B10.

### C2 Write the results page
```
node tools\gates\wp-014\write-results.mjs
```
Rewrites `docs\parts\WP-014\gate-results.md` from the evidence (every part's line, the chosen method, the yield
answer, the facts the where/space lines show). Must print `RESULTS WRITTEN parts=7`. Gates: B11.

### C3 Hygiene of the evidence (public repo)
```
node tools\gates\wp-014\check-hygiene.mjs --paths tests\gates\WP-014\evidence,docs\parts\WP-014\gate-results.md
```
Must print `HYGIENE OK`. Gates: B12.

### C4 Gate check (redacted) and commit
```
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-014\leaf-wp-014.2.md
node tools\gates\wp-200\redact-gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-014\leaf-wp-014.2.md --out tests\gates\WP-014\evidence\gate-check.txt
git add tests\gates\WP-014 docs\parts\WP-014\gate-results.md
git commit -m "WP-014 leaf-wp-014.2 (bor): capture and survival sessions"
git push
```
Gates: B0. Report the met/unmet line of `gate-check.txt`, the `METHODS OK` and `YIELD ANSWERED` lines, and for any
unmet gate its FAIL lines.

## Part D: save-bound rows (later; needs saves and, for two rows, a person)

The audit's rows that a fresh `coc` start cannot reach (G-19, final audit P-24): the pilot seat on the ground and in
space (hull at zero), mid-dialogue, a menu open, zero-g, with a companion and 3 crew, a ship interior. Each runs 5
sessions of one capture (the plan copy `row-<tag>`; each session loads the save, so every capture starts from the
prepared state). Needed first, from the save library (WP-009a/b, `tests/save-library.md`): one save per row, made with
SkipTracer.esm active and the prototype plugin **not** active (it then starts on the load), in the state the row names:
`pilot-ground` (seated in the home ship's pilot seat, landed), `pilot-space` (seated, in space), `zerog` (in a zero-g
area), `companion-crew` (a companion following and 3 crew aboard), `ship-interior` (standing in the home ship), and any
save for `dialogue` and `menu`. For `dialogue` and `menu` the harness waits up to 180 s for the state: Stephen (or a
computer-use step) starts a conversation with any NPC, or opens the inventory, during that wait.
```
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan row --row pilot-ground --save <save name>
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan row --row pilot-space --save <save name>
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan row --row zerog --save <save name>
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan row --row companion-crew --save <save name>
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan row --row ship-interior --save <save name>
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan row --row dialogue --save <save name>
.venv\Scripts\python.exe tests\gates\WP-014\bor\wp014_runs.py run --plan row --row menu --save <save name>
node tools\gates\wp-014\check-session.mjs --part rowsave
```
The last must print `ROWS SAVE OK ...` with `space_bleed` and `space_nobleed` (whether the home ship's Essential
bleedout fires at hull zero: the space-defeat branch F-40 asks WP-014 to decide). 
