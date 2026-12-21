# WP-018 on bor: the run for leaf-wp-018.2

Written by leaf-wp-018.1 (cloud, 2026-12-20). Ledger: `tests/gates/WP-018/leaf-wp-018.2.md`. Every command runs in
**cmd.exe** (the shell WP-002 recorded) from `E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`.

| Part | What | Who | Windows | Time |
|---|---|---|---|---|
| A | .NET tests, build, byte checks, vanilla keys, compile, deploy | Claude | windowless (Stephen may use the PC) | about 15 min |
| B | session "sec" (G-25 bounty script, G-07 city security), quits by itself | Claude | the game window: **only after Stephen says "PC free"** | about 15 min |
| S | session "scan" (G-24 scanner): Stephen scans four test people and answers 5 Message boxes | **Stephen at the PC** | the game window | about 10 min |
| C | decide the three answers, gate check, commit | Claude | windowless | about 5 min |

Nothing here starts the Creation Kit or SF1Edit, and no step needs the screen or computer use. Parts B and S may run in
either order; Part C needs both (without Part S, G-24 stays pending and the gates B10-B12 stay unmet: see C1).

Rules: binaries never enter git (only hashes and the generator's text dump); `Starfield.esm` and `SFBGS003.esm` are only
read; MO2 must be closed for `deploy` and both runs; the throwaway plugin `SkTr_Proto_WP018.esm` lives only in the MO2
mod `SkTr-Proto-WP018` and is enabled only for each session (sktr_game.py turns it on and restores the lists); every
gate's evidence is under `tests\gates\WP-018\evidence\`. Gate-check output goes into the repo only through the
redacting wrapper (C3).

## What the cloud leaf did (leaf-wp-018.1)

- The records generator learned two things the test plugin needs: alias script properties (a quest plus an alias
  ID; the vanilla bounty script's `BountyTargetAlias`, `ArrestFurniture` and the others are `Const ReferenceAlias`
  properties) and the config list `vanillaScripts`, which lets a dev-only config attach a named vanilla script to our
  own quests (here only `SFBGS003_SQ_Bounty_QuestScript`; the real config lists none). C# writer and dumper changed,
  so the C# tests run here (A1), and the WP-141 .NET evidence becomes current again.
- The test plugin spec, the harness script, the runner, the checkers and their fixtures. What each session measures
  and how the answers are decided: `docs/parts/WP-018/gate-results.md`.

## Part A: windowless (start at once), about 15 min

### A0 Branch and ledger
```
git fetch origin
git checkout wp-018-security-scanner-bounty
git pull --ff-only
if not exist tests\gates\WP-018\evidence mkdir tests\gates\WP-018\evidence
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-018\leaf-wp-018.2.md
```
Must print `LEDGER LINT OK manual=0`. Gates: B0

### A1 The C# generator tests (.NET 10, no game files)
```
.venv\Scripts\python.exe tools\records\run_dotnet_tests.py
node tools\gates\wp-018\check-dotnet-aliasprop.mjs
node tools\gates\wp-018\check-dotnet-aliasprop.mjs --evidence tests\gates\WP-018\fixtures\dotnet-test-before-wp018.json --must-flag
node tools\gates\wp-141\records\check-dotnet-evidence.mjs --evidence tests\gates\WP-141\records\evidence\dotnet-test.json --root tools\records
```
The first writes `tests\gates\WP-141\records\evidence\dotnet-test.json` (bound to the C# source hash). Then
`DOTNET ALIASPROP TESTS PASSED facts=3`, `DOTNET ALIASPROP CONTROL FLAGGED findings=4`, `RECORDS DOTNET TESTS PASSED`
(33 tests; the cloud run passed the same 33: `tests\gates\WP-018\evidence\dotnet-cloud.json`). If a test fails, stop
and report the `testTail` of the JSON. Gates: B1, B1c, B13

### A2 Build the test plugin (frozen lock, no game data)
```
.venv\Scripts\python.exe tests\gates\WP-018\bor\wp018_runs.py build
node tools\gates\wp-018\check-bor-evidence.mjs --build
```
The first ends `BUILD OK SkTr_Proto_WP018.esm <sha256>` (plugin in `E:\SkipTracerDev\scratch\WP018\out\`, hash in
`tests\gates\WP-018\proto\SkTr_Proto_WP018.esm.sha256`, the generator's text dump in
`tests\gates\WP-018\proto\SkTr_Proto_WP018.dump.json`); the second prints `BUILD EVIDENCE OK`. If the generator
refuses the spec, stop and report `tests\gates\WP-018\evidence\build.txt`. Gates: B2

### A3 The built plugin's script properties, read from its bytes
```
node tools\gates\wp-018\check-plugin.mjs --plugin E:\SkipTracerDev\scratch\WP018\out\SkTr_Proto_WP018.esm --expect-sha256-file tests\gates\WP-018\proto\SkTr_Proto_WP018.esm.sha256 --out tests\gates\WP-018\evidence\plugin-vmad.txt
node tools\gates\wp-018\check-plugin.mjs --plugin E:\SkipTracerDev\scratch\WP018\out\SkTr_Proto_WP018.esm --control
```
`PLUGIN VMAD OK quests=4 props=97 alias=15` (the cloud build gave the same), then `PLUGIN CONTROL FLAGGED findings=3`.
Gates: B3, B3c

### A4 The vanilla keys in the game's files (read-only; reads only the groups of the wanted record types)
```
node tools\gates\wp-018\check-vanilla-keys.mjs --data "E:\SkipTracerDev\Stock Game\Data" --out tests\gates\WP-018\evidence\vanilla-keys-bor.txt
```
`VANILLA KEYS CONFIRMED keys=17 engine=1 refs_skipped=2` (b22 found that Aggression 0002BC has no record in
Starfield.esm: it is an engine value, used so by 213 vanilla records, and it resolved in the session; it is now on the
explicit list `tests\gates\WP-018\vanilla\engine-values.txt` with that source and is reported as an `ENGINE` line).
A key with another EditorID, or with no record and not on that list, is reported as found; do not change the lists or
the spec: report it (the session would then test a wrong form). After b22 only this step (and C2's gate check) needs
re-running for B4: it is windowless and reads nothing else. Gates: B4

### A5 Compile the harness (the build's compiler; flags and vanilla imports from E:\SkipTracerDev\build.config.json)
```
.venv\Scripts\python.exe tests\gates\WP-018\bor\wp018_runs.py compile
node tools\gates\wp-018\check-bor-evidence.mjs --compile
```
`COMPILE OK`, then `COMPILE EVIDENCE OK`. The harness casts to the vanilla `SFBGS003_SQ_Bounty_QuestScript`, so the
vanilla sources must be among the imports (`vanillaSourceDirs`). A compile error is reported with
`tests\gates\WP-018\evidence\compile.txt`, not fixed here. Gates: B5

### A6 Deploy (MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-018\bor\wp018_runs.py deploy
node tools\gates\wp-018\check-bor-evidence.mjs --deploy
```
`DEPLOY OK SkTr-Proto-WP018`, then `DEPLOY EVIDENCE OK`. Gates: B6

## Part B: PC free (only after Stephen says "PC free"), about 15 min

Before B1: MO2, the game, the CK and SF1Edit closed; MO2 `overwrite` empty.

### B1 Session "sec" (one launch, quits itself)
```
.venv\Scripts\python.exe tests\gates\WP-018\bor\wp018_runs.py run-sec
node tools\gates\wp-018\check-bor-evidence.mjs --session sec
```
The bat starts with `coc NewAtlantisSpaceport` (an exterior start: the harness's automated mode). The harness ghosts
the player, runs the three contract quests (about 2 min), then at the New Atlantis and the Akila City landing markers
five fight phases each (about 4 min per city with loading), restores every relation, logs
`SKTR|DONE|H018|mode=sec bounty=3 cities=2` and quits. The runner must print `RUN SEC EXIT 0`, then
`SESSION SEC EVIDENCE OK`. Exit 1 with a DONE line is still a result; exit 5 or 7 (never started, killed at the
25 min timeout) is reported, not retried more than once. The harness prints facts only. Gates: B7

## Part S: Stephen at the PC, about 10 min

What Stephen does (tell him before the launch): the game starts in a test cell and moves you to New Atlantis. Four
people named "Scan Test A" to "Scan Test D" stand in a row in front of you. A box explains the steps: open the hand
scanner (hold F), look at all four **before** scanning anyone and note which show as a red silhouette, then aim at each
until its scan finishes, close the scanner. Five boxes then ask: for A, B, C and D "was it red before you scanned?"
(Yes: red / No: not red / Not sure), and "did the scan show bounty details?". After the last answer the game quits by
itself. Nothing else is needed; "Not sure" is a fine answer.

### S1 Session "scan"
```
.venv\Scripts\python.exe tests\gates\WP-018\bor\wp018_runs.py run-scan
node tools\gates\wp-018\check-bor-evidence.mjs --session scan
```
`RUN SCAN EXIT 0`, then `SESSION SCAN EVIDENCE OK`. If no one answers within 20 min the run is stopped (exit 7):
report it. Gates: B10

## Part C: windowless, about 5 min

### C1 Decide and record the answers
```
node tools\gates\wp-018\check-session.mjs --part bounty --log tests\gates\WP-018\evidence\session-sec\SkTr_Harness018.user.log --out tests\gates\WP-018\evidence\bounty-result.txt
node tools\gates\wp-018\check-session.mjs --part security --log tests\gates\WP-018\evidence\session-sec\SkTr_Harness018.user.log --out tests\gates\WP-018\evidence\security-result.txt
node tools\gates\wp-018\check-session.mjs --part scan --log tests\gates\WP-018\evidence\session-scan\SkTr_Harness018.user.log --out tests\gates\WP-018\evidence\scan-result.txt
node tools\gates\wp-018\record-answer.mjs --doc
node tools\gates\wp-018\record-answer.mjs --check --doc
```
Each of the first three prints its `FINDING` lines (why not Yes) and `BOUNTY DECIDED answer=...`,
`SECURITY DECIDED answer=...`, `SCAN DECIDED answer=...`; the last writes `tests\gates\WP-018\evidence\answers.json`
and the answer block of `docs\parts\WP-018\gate-results.md` and prints `ANSWERS RECORDED G-07=... G-24=... G-25=...`; the fifth re-reads both against the logs and prints
the same line.
A No is a result, not a failure. A checker that exits 1 found the log incomplete (a missing line, a control that did
not behave as designed): report its lines, do not edit the evidence or the checker. If Part S has not run yet, record
the other two with `node tools\gates\wp-018\record-answer.mjs --doc --require G-07,G-25` (G-24 stays pending, and the
gates B10, B11 and B12 stay unmet until Part S and this step are run). Gates: B8, B9, B11, B12

### C2 Hygiene of the new evidence (the banned word, binaries, a Windows user folder)
```
node tools\gates\wp-018\check-hygiene.mjs
```
`HYGIENE OK files=<n>`. Gates: B14

### C3 Gate check (through the redacting wrapper: the repo is public)
```
node tools\gates\wp-200\redact-gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-018\leaf-wp-018.2.md --out tests\gates\WP-018\evidence\gate-check-leaf-wp-018.2.txt
```
Approve only after reading every CHECK of the ledger and the scripts it calls (`tools\gates\wp-018\*.mjs`,
`tools\gates\wp-141\records\check-dotnet-evidence.mjs`, `tools\gates\wp-004\lint-ledger.mjs`).

### C4 Commit and push the evidence (branch wp-018-security-scanner-bounty)
```
git add tests\gates\WP-018 tests\gates\WP-141\records\evidence\dotnet-test.json docs\parts\WP-018\gate-results.md
git commit -m "WP-018 leaf-wp-018.2 (bor): C# alias-property tests, built plugin bytes, vanilla keys, sessions sec and scan, answers"
git push origin wp-018-security-scanner-bounty
```
(with the commit trailer lines of the session). Never commit the .esm, the .pex or anything under
`E:\SkipTracerDev\scratch\`.
