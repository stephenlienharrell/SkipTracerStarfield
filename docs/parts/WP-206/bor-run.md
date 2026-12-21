# WP-206 on bor: the run for leaf-wp-206.2

Written by leaf-wp-206.1 (cloud, 2026-12-11). Ledger: `tests/gates/WP-206/leaf-wp-206.2.md`. Every command runs in
**cmd.exe** (the shell WP-002 recorded) from `E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`.
Part A and Part C are windowless (Stephen may use the PC). Part B is **one** game session of about 5 minutes that
quits itself; it runs **only after Stephen says "PC free"**. Nothing here starts the Creation Kit or SF1Edit, and no
step needs the screen or computer use. Time: Part A about 15 min (the first .NET restore may take longer), Part B
about 5 min, Part C about 5 min.

Rules: binaries never enter git (only hashes); `Starfield.esm` is only read; MO2 must be closed for `deploy` and
`run`; the dev-only test plugin `SkTr_Proto_WP206.esm` lives only in the MO2 mod `SkTr-Proto-WP206` and is enabled
only for the session (sktr_game.py turns it on and restores the lists); every gate's evidence is under
`tests\gates\WP-206\evidence\`. Gate-check output goes into the repo only through the redacting wrapper (C2).

## Background: what the cloud leaf found (leaf-wp-206.1)

The symptom (WP-021 b12, `tests\gates\WP-206\b12\b12-evidence.txt`): on `SkTr_Proto021_Enc` (two reference aliases,
ALST 0 and 1) `GetAlias(0)` returned the alias with ALST 1 and `GetAlias(1)` returned None; a one-alias quest worked.

The comparison (`node tools\gates\wp-206\compare-dumps.mjs`, output `tests\gates\WP-206\evidence\compare-dumps.txt`)
of the vanilla SF1Edit trees of MS04, SE_ZW08, SE_ZW14, SE_ZW15 and SFBGS003_SQ_WantedPosters (64 reference and 5
location aliases, `tests\gates\WP-206\vanilla\xedit-alias-sections.txt`) with the b12 dump:

| Subrecord | vanilla reference aliases | b12 reference aliases |
|---|---|---|
| ALST, ALID, FNAM, ALED | 64/64 | 3/3 |
| **ALFG** (Orbit Altitude Mult, 0.0 everywhere) | **64/64** | **0/3** |
| **VTCK** (Voice Types, NULL unless voices are forced) | **64/64** | **0/3** |
| ANAM (next alias ID) above every alias ID | 5/5 quests | 2/2 quests |

**Named difference:** the generated aliases lack **ALFG** (right after FNAM) and **VTCK** (just before ALED), which
every vanilla alias carries; xEdit's `wbDefinitionsSF1.pas` marks VTCK required. Not a difference: ANAM is present,
before the aliases and above the largest ID; ALID is the name and ALST the ID; every alias ends with ALED; IDs need not
be in order. Why (READ, `tools\gates\wp-206\check-sources.mjs` re-checks it): Mutagen.Bethesda.Starfield 0.54.4
models ALFG as `UInt32?` and VTCK (`VoiceTypes`) as a nullable form link and writes neither unless set; its alias
writer itself (ANAM = max ID + 1, an empty ALED after each alias) matches vanilla.

How that gives the symptom (INFERRED, Part B tests it): one alias was left, with ID 0 and the second alias's name;
that is what a reference-alias loader does if it does not stop at ALED but reads on until VTCK: the first alias
absorbs the second's ALID and FNAM, and the second ALST never starts an alias. The session therefore also runs a quest
with no VTCK and one with no ALFG, to show which of the two the game needs.

The fix (cloud, on branch wp-206-aliases): the generator writes `ALFG = 0` in every alias and `VTCK = NULL` in every
reference alias (`tools\records\SkTrRecords\RecordWriter.cs`, `AliasLayout.cs`); the dump reads the layout back, so
the plan/dump diff catches a regression; the spec field `layoutProbe` rebuilds a broken layout only in a config with
`allowAliasLayoutProbe` (the test plugin's). If Part B shows the fixed layout does not resolve, the fallback is
MASTER-PLAN WP-206's: quests with several aliases are authored in the CK and harvested (WP-205 route).

## Part A: windowless (start at once), about 15 min

### A0 Branch and ledger
```
git fetch origin
git checkout wp-206-aliases
git pull --ff-only
if not exist tests\gates\WP-206\evidence mkdir tests\gates\WP-206\evidence
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-206\leaf-wp-206.2.md
```
Must print `LEDGER LINT OK manual=0`. Gates: B0

### A1 The C# generator tests (.NET 10, no game files)
```
.venv\Scripts\python.exe tools\records\run_dotnet_tests.py
node tools\gates\wp-206\check-dotnet-alias.mjs
node tools\gates\wp-206\check-dotnet-alias.mjs --evidence tests\gates\WP-206\fixtures\dotnet-test-before-wp206.json --must-flag
node tools\gates\wp-141\records\check-dotnet-evidence.mjs --evidence tests\gates\WP-141\records\evidence\dotnet-test.json --root tools\records
```
The first writes `tests\gates\WP-141\records\evidence\dotnet-test.json` (bound to the C# source hash; it makes WP-141's
G10 current again). The second must print `DOTNET ALIAS TESTS PASSED facts=3`, the third `DOTNET ALIAS CONTROL
FLAGGED`, the last `RECORDS DOTNET TESTS PASSED`. If a test fails, stop: report the `testTail` of the JSON (the
likely one is `VanillaLayoutIsWrittenForEveryAlias`: it reads the bytes Mutagen wrote, so it names the subrecord
order it found). Gates: B1, B1c, B11

### A2 Build the test plugin (frozen lock, no game data)
```
.venv\Scripts\python.exe tests\gates\WP-206\bor\wp206_runs.py build
node tools\gates\wp-206\check-bor-evidence.mjs --build
```
The first ends `BUILD OK SkTr_Proto_WP206.esm <sha256>` (plugin in `E:\SkipTracerDev\scratch\WP206\out\`, hash in
`tests\gates\WP-206\proto\SkTr_Proto_WP206.esm.sha256`); the second prints `BUILD EVIDENCE OK`. If the generator refuses
the spec, stop and report `tests\gates\WP-206\evidence\build.txt`. Gates: B2

### A3 The built plugin's alias bytes
```
node tools\gates\wp-206\qust-alias-layout.mjs --plugin E:\SkipTracerDev\scratch\WP206\out\SkTr_Proto_WP206.esm --out tests\gates\WP-206\evidence\proto-layout.txt
node tools\gates\wp-206\qust-alias-layout.mjs --plugin E:\SkipTracerDev\scratch\WP206\out\SkTr_Proto_WP206.esm --expect-sha256-file tests\gates\WP-206\proto\SkTr_Proto_WP206.esm.sha256 --quest SkTr_Proto206_Fixed,SkTr_Proto206_Order,SkTr_Proto206_Mixed --min-aliases 4 --check
node tools\gates\wp-206\qust-alias-layout.mjs --plugin E:\SkipTracerDev\scratch\WP206\out\SkTr_Proto_WP206.esm --expect-sha256-file tests\gates\WP-206\proto\SkTr_Proto_WP206.esm.sha256 --quest SkTr_Proto206_NoVtck,SkTr_Proto206_B12 --must-flag E_NO_VTCK
node tools\gates\wp-206\qust-alias-layout.mjs --plugin E:\SkipTracerDev\scratch\WP206\out\SkTr_Proto_WP206.esm --expect-sha256-file tests\gates\WP-206\proto\SkTr_Proto_WP206.esm.sha256 --quest SkTr_Proto206_NoAlfg,SkTr_Proto206_B12 --must-flag E_NO_ALFG
```
The first lists every alias of the six test quests (evidence); then `QUST ALIAS LAYOUT OK quests=3 aliases=12`,
`LAYOUT CONTROL FLAGGED E_NO_VTCK ...`, `LAYOUT CONTROL FLAGGED E_NO_ALFG ...`. Gates: B3, B3v, B3a

### A4 Vanilla bytes (Starfield.esm, read-only; reads only its QUST group)
```
node tools\gates\wp-206\qust-alias-layout.mjs --plugin "E:\SkipTracerDev\Stock Game\Data\Starfield.esm" --quest MS04,SE_ZW08,SE_ZW14,SE_ZW15 --min-aliases 2 --out tests\gates\WP-206\evidence\vanilla-layout.txt
node tools\gates\wp-206\qust-alias-layout.mjs --plugin "E:\SkipTracerDev\Stock Game\Data\Starfield.esm" --quest MS04,SE_ZW08,SE_ZW14,SE_ZW15 --min-aliases 2 --check
node tools\gates\wp-206\qust-alias-layout.mjs --plugin "E:\SkipTracerDev\Stock Game\Data\Starfield.esm" --stats --out tests\gates\WP-206\evidence\vanilla-stats.txt
node tools\gates\wp-206\check-bor-evidence.mjs --stats
```
The second must print `QUST ALIAS LAYOUT OK quests=4 ...`; if it prints findings instead, do not change anything:
the vanilla byte order differs from the SF1Edit view and the finding is the result (report `vanilla-layout.txt`). The
last prints `VANILLA STATS RECORDED ...` (the counts over every vanilla quest with aliases; deviations are listed as
`ODD` lines in the stats file). Gates: B4, B4s

### A5 Compile the harness (the build's compiler; flags and vanilla imports from E:\SkipTracerDev\build.config.json)
```
.venv\Scripts\python.exe tests\gates\WP-206\bor\wp206_runs.py compile
node tools\gates\wp-206\check-bor-evidence.mjs --compile
```
`COMPILE OK`, then `COMPILE EVIDENCE OK`. A compile error is reported with `tests\gates\WP-206\evidence\compile.txt`,
not fixed here (the cloud checker passed it: `node tools\papyrus-check\check.mjs`). Gates: B5

### A6 Deploy (MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-206\bor\wp206_runs.py deploy
node tools\gates\wp-206\check-bor-evidence.mjs --deploy
```
`DEPLOY OK SkTr-Proto-WP206`, then `DEPLOY EVIDENCE OK`. Gates: B6

## Part B: PC free (only after Stephen says "PC free"), about 5 min

Before B1: MO2, the game, the CK and SF1Edit closed; MO2 `overwrite` empty. No other change to the profile: the run
turns the mod `SkTr-Proto-WP206` and its plugin on for this session only and puts the lists back.

### B1 The session (one launch, quits itself)
```
.venv\Scripts\python.exe tests\gates\WP-206\bor\wp206_runs.py run
```
The bat starts with `coc NewAtlantisSpaceport`; the harness quest (start-game enabled) waits for the player's 3D and
10 s more, tests the six quests in a few seconds, logs `SKTR|DONE|H206|quests=6 aliascount=4` and calls
`Debug.QuitGame`. It must end `RUN EXIT 0`. Evidence in `tests\gates\WP-206\evidence\session\` (the user log
`SkTr_Harness206.user.log`, Papyrus SkTr lines, exit.txt, the LOCALAPPDATA records) and
`tests\gates\WP-206\evidence\run-console.txt`. Exit 1 with a DONE line is still a result (the harness ran); exit 5
or 7 (never started, killed) is reported, not retried more than once. The harness prints facts only, never the
word of a failing check, because the control quests are expected to misbehave. Gates: B7

## Part C: windowless, about 5 min

### C1 Decide and record the answer
```
node tools\gates\wp-206\check-session.mjs --log tests\gates\WP-206\evidence\session\SkTr_Harness206.user.log --out tests\gates\WP-206\evidence\session-result.txt
node tools\gates\wp-206\check-session.mjs --log tests\gates\WP-206\evidence\session\SkTr_Harness206.user.log --controls --out tests\gates\WP-206\evidence\session-controls.txt
node tools\gates\wp-206\record-answer.mjs
```
The first prints one `QUEST` line per test quest and `ALIASES RESOLVE OK ...` when every generator-layout quest
resolves; the second one `PROBE` line per broken layout and `B12 CONTROL REPRODUCED ...` when the b12 layout fails in
game; the third writes `tests\gates\WP-206\evidence\answer.json` and prints `ANSWER RECORDED <Yes|Partial|No> noVtck=...
noAlfg=... b12=...`. Any of them may fail: that is the result; do not edit the evidence. If a line format surprises the
checker (for example the cast of a LocationAlias prints differently), report the line, do not change the checker.
Gates: B8, B9, B10

### C2 Gate check (through the redacting wrapper: the repo is public)
```
node tools\gates\wp-200\redact-gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-206\leaf-wp-206.2.md --out tests\gates\WP-206\evidence\gate-check-leaf-wp-206.2.txt
```
Since the WP-006 b21 fix the wrapper runs gate-check on a temp copy of the ledger, so it never modifies a committed cloud ledger (any ledger not named `leaf-*.2.md`; the output ends with `LEDGER UNCHANGED`); a bor ledger (`leaf-*.2.md`, whose bor ticks are the point of the run) is then replaced by the run's copy, redacted (`LEDGER UPDATED`) (`docs/parts/WP-006/b21-fixes.md`).
Approve only after reading every CHECK of the ledger and the scripts it calls (`tools\gates\wp-206\*.mjs`,
`tools\gates\wp-141\records\check-dotnet-evidence.mjs`, `tools\gates\wp-004\lint-ledger.mjs`).

### C3 Commit and push the evidence (branch wp-206-aliases)
```
git add tests\gates\WP-206 tests\gates\WP-141\records\evidence\dotnet-test.json
git commit -m "WP-206 leaf-wp-206.2 (bor): C# alias tests, built plugin and Starfield.esm alias bytes, one harness session, answer"
git push origin wp-206-aliases
```
(with the commit trailer lines of the session). Never commit the .esm, the .pex or anything under
`E:\SkipTracerDev\scratch\`.
