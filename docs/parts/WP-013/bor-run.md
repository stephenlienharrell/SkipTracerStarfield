# WP-013 on bor: the run for leaf-wp-013.2

Written by leaf-wp-013.1 (cloud, 2026-12-20). Ledger: `tests/gates/WP-013/leaf-wp-013.2.md`. Every command runs in
**cmd.exe** from `E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`. Nothing here starts the
Creation Kit or SF1Edit (the "PC-CK" of the WP block is not needed: no Story Manager node is used, see
`docs/parts/WP-013/gate-results.md`).

| Part | What | Who / screen | Time |
|---|---|---|---|
| A | build the 25 plugin variants, compile, deploy | windowless (Stephen may use the PC) | about 10 min |
| B | 24 scripted game sessions, no input | **PC free** (the game window opens; no computer use) | about 65 min |
| C | decide the scripted parts | windowless | about 2 min |
| D | one played session: the trial sheet | **PC free** and computer use (one grant, plan/03 §5) | 3 to 5 h |
| E | decide the rest, answer, gate-check, commit | windowless | about 5 min |

Rules: binaries never enter git (only hashes); `Starfield.esm` is only read; MO2 must be closed for `deploy` and
`run`; the dev-only test plugin `SkTr_Proto_WP013.esm` lives only in the MO2 mod `SkTr-Proto-WP013` and is enabled only
per session (sktr_game.py turns it on and restores the lists); every gate's evidence is under
`tests\gates\WP-013\evidence\`. Gate-check output goes into the repo only through the redacting wrapper (E3).

## What the sessions measure

`SkTr_Proto013_Probe` stands in for the director's single wake entry (F-15, audit P-16): every trigger F-15 names is
registered from the quest script and logged (`SKTR|EV|...`) with real and game time; events fold into one debounced
`SKTR|WAKE|... reasons=...` line; ship events come only from the home ship (alias 0, re-pointed on `OnHomeShipSet`
and on every load and wake); a 30 s fallback timer wakes alone when `SkTr_Proto013_Mute` is 1. The driver
`SkTr_Proto013_Driver` runs one Mode per session (a Const property: each session has its own plugin variant) and logs
the trial marks. `tools\gates\wp-013\check-session.mjs` reads the logs; it never edits them.

## Part A: windowless (start at once), about 10 min

### A0 Branch and ledger
```
git fetch origin
git checkout wp-013-crime-events
git pull --ff-only
if not exist tests\gates\WP-013\evidence mkdir tests\gates\WP-013\evidence
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-013\leaf-wp-013.2.md
```
Must print `LEDGER LINT OK manual=0`. Gates: B0

### A1 The plugin variants (frozen lock, no game data) and the cloud build check
```
.venv\Scripts\python.exe tests\gates\WP-013\bor\wp013_runs.py variants
node tools\gates\wp-013\check-bor-evidence.mjs --variants
node tools\gates\wp-013\check-proto-build.mjs
```
The first prints one line per session and `VARIANTS OK` (25 variants under `E:\SkipTracerDev\scratch\WP013\variants\`);
the second `VARIANTS EVIDENCE OK n=25` (the api variant hashes to the cloud build,
`30c3141d5e61...` in `tests\gates\WP-013\proto\SkTr_Proto_WP013.esm.sha256`); the third rebuilds the plugin with bor's
.NET and prints `PROTO BUILD OK sha256=30c3141d5e61 records=4 overrides=0` (masters Starfield.esm only, every record
new, the home-ship alias in the vanilla layout). If a hash differs, stop and report `evidence\variants\build-api.txt`.
Gates: B1, B2

### A2 Compile the probe and the driver (the build's compiler; never -release)
```
.venv\Scripts\python.exe tests\gates\WP-013\bor\wp013_runs.py compile
node tools\gates\wp-013\check-bor-evidence.mjs --compile
```
`COMPILE OK scripts=2`, then `COMPILE EVIDENCE OK scripts=2`. A compile error is reported with
`tests\gates\WP-013\evidence\compile\<script>.txt`, not fixed here (the cloud checker passed both). Gates: B3

### A3 Deploy (MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-013\bor\wp013_runs.py deploy
node tools\gates\wp-013\check-bor-evidence.mjs --deploy
```
`DEPLOY OK SkTr-Proto-WP013 files=3`, then `DEPLOY EVIDENCE OK files=3`. Gates: B4

## Part B: PC free (only after Stephen says "PC free"), about 65 min, no input

Before B1: MO2, the game, the CK and SF1Edit closed; MO2 `overwrite` empty. The game window opens and closes 24
times; nothing types or clicks.

### B1 The scripted sessions (each quits itself)
```
.venv\Scripts\python.exe tests\gates\WP-013\bor\wp013_runs.py run
node tools\gates\wp-013\check-bor-evidence.mjs --runs
```
Sessions, in order (`wp013_runs.py` docstring has the detail): `api` (coc NewAtlantisSpaceport: the Frontier as home
ship, the crime-gold round trip on two crime factions, three kills, the 75 s mute window, the save `SkTr013_api`;
about 5 min), `ft` (coc CityNewAtlantisLodgeInt: 20 laps of fast travel to the landed ship and back; about 20 min),
`load01`..`load20` (each loads `SkTr013_api` once; about 1.5 min each), `waitna` and `waitslow` (Game.PassTime(1)
from a timer event, then a 24-hour game timer across Game.PassTime(26); `waitslow` uses `--slow-cell`, default
`CityAkilaCityTheRock`). It must end `RUNS DONE ...` and then `RUNS EVIDENCE OK sessions=24`. A session that exits
non-zero stops the chain: rerun from it with `--from <id>` once; a second failure is reported, not retried. Gates: B5

## Part C: windowless, about 2 min

### C1 Decide the scripted parts
```
node tools\gates\wp-013\check-session.mjs --part api
node tools\gates\wp-013\check-session.mjs --part load
node tools\gates\wp-013\check-session.mjs --part ft
node tools\gates\wp-013\check-session.mjs --part wait
node tools\gates\wp-013\check-session.mjs --part timer24
```
Expected: `API FACTS OK crime=2 kills=4 priceAdds=2 mute=timer-only ...` (ModCrimeGold(250) and ModCrimeGold(150,
violent) move the two parts by exactly that much, SetCrimeGold(0) + SetCrimeGoldViolent(0) clear both, the original
is put back; each Crimson Fleet kill adds the price once, the Spacer kills none; while muted only the timer wakes, the
first time within 37 s), `LOAD TRIALS RECORDED n=20 miss=<m> dup=<d>`, `FT TRIALS RECORDED n=20+20 ...`,
`WAIT RECORDED na=<u>h/<l>local slow=...` and `TIMER24 ONCE places=2`. Any of them may fail: that is the result; do
not edit the evidence. `crimeEvents=` in the API line says whether ModCrimeGold raised OnPlayerCrimeGold (a fact, not
a gate). Gates: B6, B7, B8, B9, B10

## Part D: PC free and computer use (one grant), 3 to 5 h: the trial sheet

This is the one part that needs the screen: grav jumps, landings, docking and the walks are player actions with no
script or console route (the probe only listens). Ask for the computer-use grant once, up front, with the broadest
scope (plan/03 §5). Windowed game, as sktr_game.py sets it.

### D1 Start the played session (in the background) and play the sheet
```
.venv\Scripts\python.exe tests\gates\WP-013\bor\wp013_runs.py run --only play
```
It loads `SkTr013_api` (New Atlantis spaceport, the Frontier landed) and waits up to 6 hours for the end call.
**Before each trial** open the console (`~`), type `cgf "SkTr_Proto013_Driver.Mark" <code>`, Enter, close the console
(`~`), then do the action; wait about 10 s after it ends before the next mark (the debounce is 2 s). Mark after
boarding and sitting down, before the action, so a newly piloted ship is heard. Helpers (same console):
`cgf "SkTr_Proto013_Driver.Credits"` (400,000 credits for the purchase), `cgf "SkTr_Proto013_Driver.DockTarget"`
(a ship 150 m beside yours to dock with), `cgf "SkTr_Proto013_Driver.TakeShip"` (the capture case),
`cgf "SkTr_Proto013_Driver.SwitchBack"` (the fallback of the technician switch). `tgm` (god mode) is allowed for the
fleet kill. Never `qqq`: end with `cgf "SkTr_Proto013_Driver.EndPlay"` (the driver logs DONE and quits).

| Code | Kind | Action after the mark | Target |
|---|---|---|---|
| 1 | gravjump | starmap: jump to another system (one full jump) | 20 |
| 2 | ft-ship | map: fast travel to the landed home ship from somewhere else on that planet | 20 |
| 3 | landing | starmap: land at a named landing site | 20 |
| 4 | takeoff | pilot seat: take off to orbit | 20 |
| 5 | dock-station | dock with a station (Jemison orbit: The Eye) | 20 |
| 6 | undock-station | undock from that station | 20 |
| 7 | dock-ship | dock with a ship (DockTarget's, or any friendly ship) | 20 |
| 8 | undock-ship | undock from that ship | 20 |
| 9 | loaddoor | walk through a load door (the ship ramp hatch, a shop door) | 20 |
| 10 | cydonia | Cydonia: walk from the interior out to the landing-pad exterior | 20 |
| 11 | lift | New Atlantis: one tram ride, or the MAST lift | 20 |
| 12 | buy | buy a ship at a Ship Services Technician and make it home (Credits first) | 1 |
| 13 | capture | in space: TakeShip, dock with it, sit in its pilot seat | 1 |
| 14 | switchback | at a Ship Services Technician: make the Frontier home again (fallback: SwitchBack) | 1 |
| 15 | fleetkill | destroy one Crimson Fleet ship in space (Kryx system; tgm allowed) | 1 |
| 16 | wait | open the wait menu and wait 1 hour (optional; FH-12 saw the menu not open) | 0-1 |
| 17 | crime | commit one small crime in New Atlantis (take an owned item in view) | 1 |

A lap that covers 1-11 once each: New Atlantis spaceport, board the ship (9), take off (4), dock with The Eye (5),
undock (6), DockTarget then dock (7) and undock (8), jump to Sol (1), land at Cydonia (3), walk out of Cydonia (10),
fast travel back to the ship (2), take off, jump to Alpha Centauri, land at New Atlantis, ride the tram (11). Twenty
laps; the kinds a lap does twice count twice. After **each** of 12, 13 and 14 do one grav jump, one landing and one
station dock **with the new home ship** (P-27, RT-18). After the first lap, check that the marks and events are logged
(windowless, while the game runs):
```
node tools\gates\wp-013\check-session.mjs --dir tests\gates\WP-013\evidence\sessions --part report --out tests\gates\WP-013\evidence\lap1-report.md
```
(it reads only finished session folders; if `play` has no log yet, open
`%USERPROFILE%\OneDrive\Documents\My Games\Starfield\Logs\Script\User\SkTr_Probe013.0.log` read-only instead). Stop
rule: a kind that cannot be done after three tries is skipped and written in the report; the session still ends with
EndPlay. Then:
```
node tools\gates\wp-013\check-bor-evidence.mjs --runs --with-play
```
`RUNS EVIDENCE OK sessions=25`. Gates: B11

## Part E: windowless, about 5 min

### E1 Decide the played parts
```
node tools\gates\wp-013\check-session.mjs --part fired
node tools\gates\wp-013\check-session.mjs --part crime-event
node tools\gates\wp-013\check-session.mjs --part counts
node tools\gates\wp-013\check-session.mjs --part gravstates
node tools\gates\wp-013\check-session.mjs --part sources
node tools\gates\wp-013\check-session.mjs --part cases
node tools\gates\wp-013\check-session.mjs --part fleetkill
node tools\gates\wp-013\check-session.mjs --part report
```
Expected: `EVENTS FIRED gravjump=<n> landing=<n> dock=<n> loc=<n> load=20 kill=<n>`, `CRIME EVENT FIRED n=<n>`,
`TRIAL COUNTS OK kinds=17 min=20`, `GRAVJUMP STATES OK ...` (states 0, 1 and 2 once per arrival), `NO SINGLE SOURCE
kinds=12` (no travel kind is woken by one trigger type alone), `HOME SHIP CASES OK buy capture switchback`, `FLEET
KILL PRICED ONCE via=<events>` and `REPORT WRITTEN ...` (`tests\gates\WP-013\evidence\session-report.md`: per kind
n, misses, duplicates, wake reasons). Failures are results (for example Cydonia missing its location change, the
reported bug). Gates: B12, B13, B14, B15, B16, B17, B18, B19

### E2 The answer
```
node tools\gates\wp-013\record-answer.mjs
```
Writes `tests\gates\WP-013\evidence\answer.json` and prints `ANSWER RECORDED <Yes|Partial|No> failed=<parts>`. Yes:
every part holds. No: an acceptance event never fired or the API facts are wrong (the plan's fallback: timer polling
of crime gold, kill tracking by an SM Kill Actor node). Partial: the rest; the orchestrator (WP-026 review) picks the
branch per failed part. Gates: B20

### E3 Gate check (through the redacting wrapper: the repo is public)
```
node tools\gates\wp-200\redact-gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-013\leaf-wp-013.2.md --out tests\gates\WP-013\evidence\gate-check-leaf-wp-013.2.txt
```
Approve only after reading every CHECK of the ledger and the scripts it calls (`tools\gates\wp-013\*.mjs`,
`tools\gates\wp-004\lint-ledger.mjs`, `tools\build\esm-check.mjs`, `tools\gates\wp-206\qust-alias-layout.mjs`).

### E4 Commit and push the evidence (branch wp-013-crime-events)
```
git add tests\gates\WP-013
git commit -m "WP-013 leaf-wp-013.2 (bor): variants, compile, 24 scripted sessions, played trial sheet, answer"
git push origin wp-013-crime-events
```
(with the commit trailer lines of the session). Never commit the .esm, the .pex, a save or anything under
`E:\SkipTracerDev\scratch\`.

## What needs Stephen

- "PC free" for Part B (about 65 min, no input) and for Part D (3 to 5 h, computer use), and the one computer-use
  grant for Part D. Nothing else: no CK, no SF1Edit, no sign-in.
