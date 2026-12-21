# WP-012 on bor: the run for leaf-wp-012.2

Written by leaf-wp-012.1 (cloud, 2026-12-20). Ledger: `tests\gates\WP-012\leaf-wp-012.2.md`. Every command runs in
**cmd.exe** from `E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`. Part A, Part C and Part F
are windowless (Stephen may use the PC). Part B (SF1Edit, about 3 min), Part D (four game sessions that quit
themselves, about 25 min) and Part E (one game session with an operator, about 12 min) run **only after Stephen says
"PC free"**. Part E is the only step that needs the screen: computer use (or Stephen at the keyboard) looks at names
and text in the game and presses F, E and the inventory keys. Nothing starts the Creation Kit. Time in all: about
1 h 15 min, of which about 40 min PC free.

Rules: binaries never enter git (only hashes); `Starfield.esm` is only read; MO2 must be closed for `deploy` and
`run`; the dev-only test plugin `SkTr_Proto_WP012.esm` (FormID block 000D00-000DFF) lives only in the MO2 mod
`SkTr-Proto-WP012`, one variant per session, enabled only for that session (sktr_game.py turns it on and restores the
lists); screenshots stay under `E:\SkipTracerDev\evidence\E1\` (hashes only in the repo); every gate's evidence is
under `tests\gates\WP-012\evidence\`. Gate-check output goes into the repo only through the redacting wrapper (F3).
The two saves `SkTr012_apply` and `SkTr012_aged` are test saves in the SkTr-dev profile; nothing else is saved.

## What the sessions answer (the Yes/No/Partial questions of WP-012)

| Question | Session, gate | Yes | Fallback if not Yes (a question for Stephen) |
|---|---|---|---|
| G-11: runtime changes (new AV, copied AV, keyword, outfit on default and space slot, CopyAppearance, head part (stand-in 1F7EF3, no scar HDPT exists), combat style, items) survive save, quit, load on a parked hunter | apply + reload, B11; eyes E, B15 | read-backs kept and suit, appearance, head part seen | alternate pre-built actors per stage |
| G-06: SetOverrideName with an alias token shows on HUD, scanner, dialogue, terminal after a reload | eyes, B14s, B15 | all seen | fixed names |
| G-27: notice and slate show alias names and numbers (also terminal, subtitle) | eyes, B14s, B15 | all seen | pre-authored text variants |
| Alias fill on parked hunters (start-game quest, dead actor, flags off, alias added by plugin v2) | apply + aliasv2, B9 | flagged aliases hold their actors | (recorded; F-19 flags stay required) |
| 20 deaths in one burst x5: guarded counter exact, no stack dump | apply, B10 | 20 x5 | (recorded) |
| Holding cell keeps changed and dead hunters over 31 game days | reload + aged, B12 | kept, dead stays dead | re-run with the cell flagged no-reset: the generator does not write that flag yet, so this needs a decision |
| Arrays: struct-array property filled by the plugin, `new Int[n]` cap, Add past 128, AddSpell | apply, B8 | 40 rows read back; the cap is a recorded fact (64 or more passes) | (recorded) |
| Reset() on AVs, keywords, outfit, inventory, position, dead state (P-23) | apply, B13 | recorded either way | - |

Combat style has no Papyrus read-back and no visible sign in a short session: the answer records it as applied, not
observed. A quest-variable condition exists as `GetVMQuestVariable` in xEdit's Starfield definitions (leaf-wp-012.1
G13, record only, RT-34).

## Part A: windowless (start at once), about 15 min

### A0 Branch and ledger
```
git fetch origin
git checkout wp-012-persist-names
git pull --ff-only
if not exist tests\gates\WP-012\evidence mkdir tests\gates\WP-012\evidence
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-012\leaf-wp-012.2.md
```
Must print `LEDGER LINT OK manual=0`. Gates: B0

### A1 The C# generator tests (.NET 10, no game files) and the generator fixture
```
.venv\Scripts\python.exe tools\records\run_dotnet_tests.py
node tools\gates\wp-012\check-dotnet-wp012.mjs
node tools\gates\wp-012\check-dotnet-wp012.mjs --evidence tests\gates\WP-012\fixtures\dotnet-test-before-wp012.json --must-flag
node tools\gates\wp-012\check-generator.mjs
```
The first writes `tests\gates\WP-141\records\evidence\dotnet-test.json` (bound to the C# source hash; it keeps WP-141
G10 and WP-044 G4 current) and ends `DOTNET TESTS PASSED {"failed": 0, "passed": 36, ...}`. Then `DOTNET WP012 TESTS
PASSED facts=6`, `DOTNET WP012 CONTROL FLAGGED findings=...`, `GENERATOR FIXTURE OK records=8`. If a test fails,
stop and report the `testTail` of the JSON. Gates: B1, B1c, B2

## Part B: PC free (only after Stephen says "PC free"), about 3 min

### B1 SF1Edit lookup (read-only; opens an SF1Edit window, closes it itself)
```
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tests\gates\WP-012\bor\SkTr_Lookup012.pas -ProfileName SkTr-dev -Short -Out tests\gates\WP-012\evidence\lookup012.txt
```
The report ends `LOOKUP012 END hdpt=<n> book=<n> csty=<n> glob=<n>` (expected roughly: dozens of head parts, a few
slates, about 100 combat styles, glob=1). The script only reads (`python tools\pc\sktr_xedit.py check-script` says
READ-ONLY). Gates: B3 (with C1)

## Part C: windowless, about 10 min

### C1 Picks, build, compile, deploy (MO2 closed for deploy)
```
.venv\Scripts\python.exe tests\gates\WP-012\bor\wp012_runs.py picks
node tools\gates\wp-012\check-bor-evidence.mjs --picks
.venv\Scripts\python.exe tests\gates\WP-012\bor\wp012_runs.py build
node tools\gates\wp-012\check-bor-evidence.mjs --build
.venv\Scripts\python.exe tests\gates\WP-012\bor\wp012_runs.py compile
node tools\gates\wp-012\check-bor-evidence.mjs --compile
.venv\Scripts\python.exe tests\gates\WP-012\bor\wp012_runs.py deploy
node tools\gates\wp-012\check-bor-evidence.mjs --deploy
```
Expected: `PICKS OK headpart=1F7EF3:Starfield.esm (Human_Female_Jewelry_Bridge_01_F, <PNAM type>)`, `PICKS EVIDENCE OK`; `BUILD OK 5
variants`, `BUILD EVIDENCE OK` (the build reads `E:\SkipTracerDev\Stock Game\Data` for the copied actor value 1F3C3A,
slate 1CCFB0 and terminal 19F266); `COMPILE OK`, `COMPILE EVIDENCE OK`; `DEPLOY OK SkTr-Proto-WP012`, `DEPLOY
EVIDENCE OK`. If `picks` refuses (the stand-in of `tests\gates\WP-012\bor\headpart012.json` not listed with
its EditorID, PNAM type and model, or an ID not confirmed), stop and report `lookup012.txt`: a different part or ID is
a decision, not a guess (headpart012.json: Starfield.esm has no scar HDPT, so a visible jewelry part stands in). If the generator refuses the spec, report
`tests\gates\WP-012\evidence\build.txt`. A compile error is reported with `compile.txt`, not fixed here (the cloud
checker passed it). Gates: B3, B4, B5, B6

## Part D: PC free (only after Stephen says "PC free"), about 25 min

Before D1: MO2, the game, the CK and SF1Edit closed; MO2 `overwrite` empty.

### D1 Four sessions, each quits itself
```
.venv\Scripts\python.exe tests\gates\WP-012\bor\wp012_runs.py run
```
In order: `apply` (bat `coc NewAtlantisSpaceport`; arrays, fills, 5 bursts of 20 deaths about 1 min, hunters A and B
in front of the player, the Reset() probe, a visit to the holding cell, save `SkTr012_apply`), `reload` (bat `load
SkTr012_apply`; read-backs, A brought in, `Game.PassTime(744)`, save `SkTr012_aged`), `aged` (bat `load
SkTr012_aged`; holding-cell visit, A and B brought in), `aliasv2` (bat `load SkTr012_apply` with the v2 plugin). Each
prints `exit=0 outcome=DONE_SELF`; the last line is `RUNS DONE apply reload aged aliasv2`. On a stop
(`RUNS STOPPED at <id>`) run `.venv\Scripts\python.exe tests\gates\WP-012\bor\wp012_runs.py status` and report; one
retry of that session with `--from <id>` is allowed. The runner captures the game window at each `shot` line
(`apply-front-A`, `apply-in-hold`, `reload-front-A`, `aged-in-hold`, `aged-front-AB`). Gates: B7, B7s

## Part E: PC free, with an operator (computer use or Stephen), about 12 min

### E1 The eyes session (loads the apply save; 8 minutes of operator time)
```
.venv\Scripts\python.exe tests\gates\WP-012\bor\wp012_runs.py run --only eyes
```
Automatic first (about 1 min, hands off): hunters A (token name), P (plain override), C (no override) and Kestrel
(the alias source) appear one by one in front of the crosshair, then the notice and the spoken line; the runner
captures each. When the log shows `SKTR|H012|operator|ready`, hunter A stands in front of the player, the terminal to
the left and the slate on the right; the runner then captures every 30 s. The operator, within 8 minutes:
1. looks at hunter A: the HUD name should read `Kestrel Override` (not `P012 Base Name`);
2. presses F (scanner), aims at hunter A, reads the name; F again to close;
3. presses E on hunter A: the dialogue header should name `Kestrel Override`; Esc;
4. activates the terminal: body text should name hunter A's shown name, `Owed: 1234`, `Band: 3`; Esc;
5. picks up the slate (E), opens the inventory, reads the slate: hunter A's name, `1234`, `3`; closes the menus;
6. leaves the game alone: the harness quits it after the hold.

Then record what was seen (each item `yes`, `no` or `unclear`; screenshots of the operator's own are allowed and
stay on bor):
```
.venv\Scripts\python.exe tests\gates\WP-012\bor\wp012_runs.py eyes --by computer-use --item hud-token=yes --item hud-plain=yes --item scanner-token=yes --item dialogue-token=yes --item terminal-alias=yes --item terminal-token=yes
.venv\Scripts\python.exe tests\gates\WP-012\bor\wp012_runs.py eyes --item slate-alias=yes --item slate-token-number=yes --item notice-alias-number=yes --item subtitle-alias=yes --item outfit-suit=yes --item appearance-copied=yes --item scar-visible=yes
```
(the values above are placeholders: write what was seen; `--by stephen` when Stephen looked; `--note "..."` for
anything odd). `notice-alias-number` and `subtitle-alias` come from the captures `eyes-notice` and
`eyes-say-subtitle` (subtitles must be on in the game settings; if they are off, `unclear`); `outfit-suit`,
`appearance-copied` (hunter A looks like the female crowd actor) and `scar-visible` (the item keeps its name: the nose-bridge jewelry stand-in is on hunter A's face) from `eyes-hud-A-token` and the
reload captures. The last line printed is `EYES RECORDED 13/13`. Gates: B14, B14s

## Part F: windowless, about 5 min

### F1 The checks (a failing check is a result: do not edit the evidence or the checker)
```
node tools\gates\wp-012\check-bor-evidence.mjs --runs
node tools\gates\wp-012\check-session.mjs --gate run
node tools\gates\wp-012\check-session.mjs --gate arrays
node tools\gates\wp-012\check-session.mjs --gate fill
node tools\gates\wp-012\check-session.mjs --gate kill
node tools\gates\wp-012\check-session.mjs --gate persist
node tools\gates\wp-012\check-session.mjs --gate hold
node tools\gates\wp-012\check-session.mjs --gate reset
node tools\gates\wp-012\check-bor-evidence.mjs --runs --runs-of eyes
node tools\gates\wp-012\check-session.mjs --gate eyes-run
```
Expected when all goes well: `RUNS EVIDENCE OK`, `SESSIONS RAN`, `ARRAYS RECORDED struct_rows=40 ... cap=...`,
`ALIAS FILL OK ...`, `KILL COUNTER EXACT rounds=5 ...`, `PERSISTENCE OK reload_front_A=intact`, `HOLDING CELL KEPT
days_passed=31`, `RESET RECORDED av=... dead=...`, `RUNS EVIDENCE OK`, `EYES SESSION OK shots=6`. Gates: B7, B7s, B8,
B9, B10, B11, B12, B13, B14, B14s

### F2 Record the answers
```
node tools\gates\wp-012\record-answer.mjs
node tools\gates\wp-012\record-answer.mjs --check
```
Writes `tests\gates\WP-012\evidence\answer.json` and prints `ANSWER RECORDED G-11=<..> G-06=<..> G-27=<..> fill=<..>
kill=<..> hold=<..> struct=<..> cap=<..>`. Every answer that is not Yes carries its fallback as a question for
Stephen in `branches`; nothing here decides it. Gates: B15

### F3 Gate check (through the redacting wrapper: the repo is public)
```
node tools\gates\wp-200\redact-gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-012\leaf-wp-012.2.md --out tests\gates\WP-012\evidence\gate-check-leaf-wp-012.2.txt
```
Approve only after reading every CHECK of the ledger and the scripts it calls (`tools\gates\wp-012\*.mjs`,
`tools\gates\wp-141\records\check-dotnet-evidence.mjs`, `tools\gates\wp-004\lint-ledger.mjs`).

### F4 Commit and push the evidence (branch wp-012-persist-names)
```
git add tests\gates\WP-012 tests\gates\WP-141\records\evidence\dotnet-test.json
git commit -m "WP-012 leaf-wp-012.2 (bor): C# tests, lookup, five plugin variants, five sessions, eyes, answers"
git push origin wp-012-persist-names
```
(with the commit trailer lines of the session). Never commit the .esm, the .pex, the PNGs or anything under
`E:\SkipTracerDev\scratch\`.
