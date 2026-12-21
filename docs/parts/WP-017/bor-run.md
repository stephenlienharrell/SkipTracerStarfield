# WP-017 on bor: the run for leaf-wp-017.2 (boards, poster script, runtime placement)

Written by leaf-wp-017.1 (cloud, 2026-12-20). Ledger: `tests/gates/WP-017/leaf-wp-017.2.md`. Every command runs in
**cmd.exe** from `E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`. Part A and Part C are
windowless (Stephen may use the PC). Part B opens SF1Edit once and starts the game three times, all by script, each
closing itself; it runs **only after Stephen says "PC free"**. Nothing here starts the Creation Kit, and no step needs
the screen or computer use (the four window captures are PrintWindow of the game window, no input). Time: Part A
about 10 min (the first .NET restore may take longer), Part B about 40 min (SF1Edit about 3 min; S1 about 12 min,
S2 about 10 min, S3 about 12 min), Part C about 5 min.

What is tested and why: `docs/parts/WP-017/prototype.md`. Rules: the two prototype plugins and the compiled harness
never enter git (only hashes and the Mutagen read-back JSON); `Starfield.esm` and `SFBGS003.esm` are only read; MO2,
the game, the CK and SF1Edit must be closed for `deploy`, `xedit` and `run`; the plugins live only in the MO2 mod
`SkTr-Proto017` and are switched on only for each session (sktr_game.py adds them to `plugins.txt` in the session's
order and restores the file) and for the one SF1Edit run (`xedit` switches the mod on in `modlist.txt` and writes the
file back byte for byte). Gate-check output goes into the repo only through the redacting wrapper (C3).

Left on the PC afterwards (expected): the save `SkTr_WP017_S1.sfs` in `Documents\My Games\Starfield\Saves` (S3
overwrites it; Stephen may delete it), the MO2 mod `SkTr-Proto017` (disabled), the window captures under
`E:\SkipTracerDev\evidence\E1\` (hashes in `shots.txt`).

## Part A: windowless, about 10 min

### A0 Branch and folder
```
git fetch origin
git checkout wp-017-boards
git pull --ff-only
if not exist tests\gates\WP-017\evidence mkdir tests\gates\WP-017\evidence
```

### A1 The vanilla sources the G-35 summary read, on this game
```
.venv\Scripts\python.exe tests\gates\WP-017\bor\wp017_runs.py sources
node tools\gates\wp-017\check-bor-evidence.mjs --sources
```
`sources` must print `SOURCES HASHED files=7 missing=0`; the check `SOURCES MATCH files=7`. A different hash means the
installed game's scripts differ from the pinned mirror (another game version): stop and report
`tests\gates\WP-017\evidence\sources.json`. Gates: B1.

### A2 Build both prototype plugins (records generator, game Data folder)
```
.venv\Scripts\python.exe tests\gates\WP-017\bor\wp017_runs.py build
node tools\gates\wp-017\check-bor-evidence.mjs --build
```
`build` reads the Data folder from `tests\gates\WP-017\bor\proto\records.config.json` (`E:\SkipTracerDev\Stock
Game\Data`; `--data <folder>` overrides). It must print `BUILD OK SkTr_Proto_WP017.esm <sha256>` and `BUILD OK
SkTr_Proto_WP017b.esm <sha256>`; `build-a.txt` shows `ESM OK ... records=17 own=17`, `build-b.txt` `records=6 own=6`.
The check must print `BUILD EVIDENCE OK A=17 B=6 readback=clean`. If a build stops with `E_NO_SOURCE`, report the
line: a vanilla FormID of the spec is not in this game's data. b23: the game's SFBGS003.esm names its master
`starfield.esm` in lower case; the generator now compares master names without case and writes the config's spelling
`Starfield.esm` into our headers, so an `E_MASTERS_DIFF`, `E_MASTER_NOT_ALLOWED` or an `E_VALUE_DIFF` that differs
only in the case of a plugin name no longer happens: report it if it does. Gates: B2.

### A3 Compile the harness (never -release)
```
.venv\Scripts\python.exe tests\gates\WP-017\bor\wp017_runs.py compile
node tools\gates\wp-017\check-bor-evidence.mjs --compile
```
`compile` must print `COMPILE OK`; the check `COMPILE EVIDENCE OK`. If the compile fails, report
`tests\gates\WP-017\evidence\compile.txt`. Gates: B3.

### A4 Deploy (MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-017\bor\wp017_runs.py deploy
node tools\gates\wp-017\check-bor-evidence.mjs --deploy
```
Replaces the MO2 mod `SkTr-Proto017` with the two plugins and `Scripts\SkTr_Proto017.pex`. It refuses when a
prototype plugin is already listed in `SkTr-dev`'s `plugins.txt`. The check must print `DEPLOY EVIDENCE OK files=3`.
Gates: B4.

## Part B: PC free only (after Stephen says "PC free"), about 40 min

Before B1: MO2, the game, the CK and SF1Edit closed; MO2 `overwrite` empty.

### B1 SF1Edit header gate on both prototype plugins (opens SF1Edit once; it closes itself)
```
.venv\Scripts\python.exe tests\gates\WP-017\bor\wp017_runs.py xedit
node tools\gates\wp-017\check-bor-evidence.mjs --xedit
```
`xedit` must print `XEDIT EXIT 0 modlist_restored=True`; the check `XEDIT EVIDENCE OK overrides=0 smqn=4,2`.
Gates: B5.

### B2 Session S1: fresh start at Trackers Alliance HQ, plugins A then B (about 12 min, quits itself)
```
.venv\Scripts\python.exe tests\gates\WP-017\bor\wp017_runs.py run --session s1
node tools\gates\wp-017\check-bor-evidence.mjs --session s1
```
Bat `coc SFBGS003TrackersAllianceHQ`; the harness tests the poster, 20 Trackers board refreshes, placement at HQ,
moves to The Key (placement, buttons, cycling, anchor test, 20 Key board refreshes), saves `SkTr_WP017_S1` and quits.
`run` must print `RUN s1 EXIT 0`; the check `SESSION EVIDENCE OK s1 exit=SELF restore=yes shots=4 save=yes`. If the
run times out, report `tests\gates\WP-017\evidence\run-console-s1.txt` and the last 20 lines of
`tests\gates\WP-017\evidence\session-s1\SkTr_Proto017.user.log`, and do not run B3. Gates: B6.

### B3 Session S2: the S1 save loaded (about 10 min, quits itself)
```
.venv\Scripts\python.exe tests\gates\WP-017\bor\wp017_runs.py run --session s2
node tools\gates\wp-017\check-bor-evidence.mjs --session s2
```
Bat `load SkTr_WP017_S1`, plugins in S1's order. The harness reads the board registration right after the load,
checks every placed object, link and poster, runs 5 refreshes per board, then sends game time 31 days forward away
from each cell in turn and checks everything again. `run` must print `RUN s2 EXIT 0`; the check `SESSION EVIDENCE OK
s2 exit=SELF restore=yes`. Gates: B12.

### B4 Session S3: fresh start, plugins B then A (about 12 min, quits itself)
```
.venv\Scripts\python.exe tests\gates\WP-017\bor\wp017_runs.py run --session s3
node tools\gates\wp-017\check-bor-evidence.mjs --session s3
```
The other load order (its save overwrites S1's, so it runs after B3). `run` must print `RUN s3 EXIT 0`; the check
`SESSION EVIDENCE OK s3 exit=SELF restore=yes`. Gates: B19.

## Part C: windowless, about 5 min

### C1 Decide the sessions from the harness logs (one part per gate)
```
node tools\gates\wp-017\check-session.mjs --session s1 --part fresh
node tools\gates\wp-017\check-session.mjs --session s1 --part poster
node tools\gates\wp-017\check-session.mjs --session s1 --part board-ta
node tools\gates\wp-017\check-session.mjs --session s1 --part board-key
node tools\gates\wp-017\check-session.mjs --session s1 --part place
node tools\gates\wp-017\check-session.mjs --session s2 --part loaded
node tools\gates\wp-017\check-session.mjs --session s2 --part persist
node tools\gates\wp-017\check-session.mjs --session s2 --part registration
node tools\gates\wp-017\check-session.mjs --session s2 --part board-ta
node tools\gates\wp-017\check-session.mjs --session s2 --part board-key
node tools\gates\wp-017\check-session.mjs --session s2 --part reset
node tools\gates\wp-017\check-session.mjs --session s3 --part fresh
node tools\gates\wp-017\check-session.mjs --session s3 --part board-ta
node tools\gates\wp-017\check-session.mjs --session s3 --part board-key
```
Expected tokens, one per command above (`<n>` = a measured count; the gate passes on the text before it):

| Command | Must print |
|---|---|
| s1 fresh | `SESSION S1 FRESH DONE` |
| s1 poster | `POSTER OK pre=0 post=<n> route=complete` (post at least 1; route may be setstage2000) |
| s1 board-ta | `BOARD TA OK s1 refreshes=20 vanilla_every=yes own=<n> b=<n> shared=<n>` (own and b at least 1; shared is a fact: how often the shared-keyword job started) |
| s1 board-key | `BOARD KEY OK s1 refreshes=20 vanilla_every=yes own=<n> b=<n> shared=<n>` |
| s1 place | `PLACEMENT OK once=hq,key kept=2 anchor_off=nothing buttons=linked cycles=2` |
| s2 loaded | `SESSION S2 LOADED DONE` |
| s2 persist | `PERSIST OK slots=4 links=2 cycling=yes poster=yes` |
| s2 registration | `REGISTRATION AFTER LOAD ta=<kept or lost> key=<kept or lost>` (both answers pass: it is the G-02 fact; `lost` is expected, `g35-poster-scripts.md` Q6) |
| s2 board-ta | `BOARD TA OK s2 refreshes=5 vanilla_every=yes ...` |
| s2 board-key | `BOARD KEY OK s2 refreshes=5 vanilla_every=yes ...` |
| s2 reset | `RESET OK probes=gone slots=kept cycling=yes hqposter=<n>` |
| s3 fresh | `SESSION S3 FRESH DONE` |
| s3 board-ta | `BOARD TA OK s3 refreshes=20 vanilla_every=yes ...` |
| s3 board-key | `BOARD KEY OK s3 refreshes=20 vanilla_every=yes ...` |

Report every token line and every FAIL line. Gates: B7, B8, B9, B10, B11, B13,
B14, B15, B16, B17, B18, B20, B21, B22.

### C2 Evidence hygiene
```
node tools\gates\wp-017\check-hygiene.mjs --paths tests/gates/WP-017/evidence
```
Must print `HYGIENE OK files=<n>` (a Windows user folder or e-mail in the evidence must be redacted before the
commit). Gates: B23.

### C3 Gate check (redacted) and commit
```
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-017\leaf-wp-017.2.md
node tools\gates\wp-200\redact-gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-017\leaf-wp-017.2.md --out tests\gates\WP-017\evidence\gate-check.txt
git add tests\gates\WP-017
git commit -m "WP-017 leaf-wp-017.2 (bor): prototype plugins built, SF1Edit gate, sessions S1-S3"
git push
```
The lint must print `LEDGER LINT OK manual=0`. Gates: B0. Report the met/unmet line of `gate-check.txt` and, for any unmet gate, its FAIL lines.

## What the run answers (copied into `docs/parts/WP-017/gate-results.md` afterwards)

- G-01 Yes/No/Partial: does a quest of ours with the vanilla `SFBGS003_WantedPosterQuestScript` put our poster on the
  Trackers Alliance HQ display only after SFTA00 is done, with zero overrides? Yes = B5, B8 met; Partial = B8 met but
  Stephen's look at `poster_front` does not show it; No = B8 unmet.
- G-02 Yes/No/Partial: do our quest nodes appended as last children of `MissionBranch_TA` and `MissionBranch` give
  jobs on both boards, beside vanilla jobs at every refresh and beside a second plugin's in both load orders? Yes =
  B9, B10, B16, B17, B21, B22 met; the B15 token says whether a runtime registration is needed after every load.
- G-29 Yes/No/Partial: do PlaceAtMe objects at HQ and The Key survive save/load and a cell reset, the routine placing
  once and nothing with the anchor disabled, the Key display copy's buttons linked and cycling? Yes = B11, B14, B18
  met; Partial = B14 met but B18's probe never vanished (no reset shown).
- G-35: answered in the cloud (`g35-poster-scripts.md`); B1 confirms the installed game's sources are the same.

## For Stephen afterwards (not gates; a look, about 5 min, no game needed)

1. The four window captures (`shots.txt` names the PNG files under `E:\SkipTracerDev\evidence\E1\`):
   `poster_front`/`poster_back` should show our test poster ("Bounty: SkTr Test Poster") on the HQ display;
   `key_before`/`key_after` the display copy with its two buttons at The Key, the shown poster changed by cycling.
   Yes/No: is our poster visible on the HQ display? Is the Key display copy placed sensibly (not inside a wall)?
2. Optional, in a normal play session later: open the Trackers board at HQ and the Key board: is a job named
   "SkTr Test Job (Trackers)" / "SkTr Test Job (The Key)" listed? (Only with the prototype mod switched on; no
   session opens the board UI.)
