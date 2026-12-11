# WP-007 bor run (leaf-wp-007.2)

Runbook for the bor half of WP-007: the real `tools\build.ps1` (PapyrusCompiler, Archive2, SF1Edit), the deliberate
override build, a test tag built once, the packed-clean install of that stored zip into `SkTr-fresh` with one game
session, and the VO-26 SF1Edit INFO export. Ledger: `tests\gates\WP-007\leaf-wp-007.2.md` (B0-B18). Cloud half and the
clause-to-gate map: `.unlazy\m0\gates\leaf-wp-007.1.md` (copied to `tests\gates\WP-007\leaf-wp-007.1.md`).

Rules: run from `E:\SkipTracerDev\repo` in cmd.exe (the shell WP-002 recorded); Node from PATH; Python only as
`.venv\Scripts\python.exe`; MO2 closed for every `sktr_mo2.py`, `sktr_xedit.py`, `sktr_game.py` and `wp007_fresh.py`
call; binaries never enter git (the override plugin, the zip and the voice archives stay outside the repo; only hashes
and text evidence are committed). Every captured output goes through `node tools\gates\wp-007\capture.mjs <file> --
<command>`, which keeps stdout, stderr and a last line `EXIT=<code>` (cmd.exe cannot tee and keep the exit code). The
test tag `wp007-build-test-1` stays local: never push it (release tags are the orchestrator's). Evidence goes to
`tests\gates\WP-007\evidence\`.

Order: Part A (windowless, Stephen may use the PC), then Part B (PC free: SF1Edit and the game open windows), then
Part C (windowless: gate check and commit). Times are estimates from the WP-004/WP-005 runs on bor [Inferred].

## Part A: windowless, about 35 min

### A0 Branch, folders, ledger lint (1 min)
```
git fetch origin
git checkout wp-007-build
git pull --ff-only
if not exist tests\gates\WP-007\evidence mkdir tests\gates\WP-007\evidence
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-007\leaf-wp-007.2.md
```
Gates: B0

### A1 Build config (2 min)
WP-007 added the keys `python`, `esmFrom` and `harvestManifest`. Add them to bor's config (keeps a copy as
`build.config.json.before-wp007`, changes no existing value), then check it:
```
node tools\build\config-update.mjs E:\SkipTracerDev\build.config.json
node tools\gates\wp-007\check-build-config.mjs E:\SkipTracerDev\build.config.json tools\build.ps1
```
Must print `BUILD CONFIG OK` (notes about the obsolete keys `archives` and `voiceArchive` are expected). Make sure
`sf1editCheck` is `true` (Part B's tag build runs the SF1Edit report).
Gates: B1

### A2 The BA2 reader on the game's own archives (1 min)
```
node tools\gates\wp-007\check-bor-evidence.mjs vanilla-ba2 --data "E:\SkipTracerDev\Stock Game\Data"
```
Must end `VANILLA BA2 OK archives=<n> types=...`. A `bad name-table offset` or unknown version stops the run: report it
(the read-back and the package lint rely on this reader).
Gates: B2

### A3 Refusal (1 min)
```
node tools\gates\wp-007\capture.mjs tests\gates\WP-007\evidence\build-refusal.txt -- powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1 -Release
```
Must print `CAPTURED exit=3`.
Gates: B3

### A4 Two dev builds from a clean checkout (about 20 min: two builds)
The build makes its own worktree only for a tag; for a dev build the checkout itself must be clean (`git status` shows
nothing but untracked evidence; a tracked change makes the version `dev-<sha>-dirty`). Each build writes `build-summary.json` into its work folder
`E:\SkipTracerDev\build\dev-<sha>\out\` (the line `work folder (kept for evidence): ...` names it).
```
node tools\gates\wp-007\capture.mjs tests\gates\WP-007\evidence\build-dev1.txt -- powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1 -SkipXEdit
```
Copy `<work folder>\out\build-summary.json` to `tests\gates\WP-007\evidence\build-summary-dev1.json`, then rename the
work folder by adding `-1` to its name (a second build of the same commit resets a folder of the same name) and build
again:
```
node tools\gates\wp-007\capture.mjs tests\gates\WP-007\evidence\build-dev2.txt -- powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1 -SkipXEdit
```
Copy its `build-summary.json` to `tests\gates\WP-007\evidence\build-summary-dev2.json`. Both captures must end
`EXIT=0` with `BUILD OK dev-<sha>`. If a step stops the build, the line `BUILD STOPPED: ...` names it; report it with
the build log `<work folder>\logs\build.log`.
Gates: B4, B5

### A5 The deliberate override build (5 min)
`prepare-override.mjs` copies one GLOB record of the game's `Starfield.esm` into a copy of the plugin the dev build
made, and writes a config with `esmFrom folder` and a harvest manifest of that copy (so the input-hash step passes and
the Node header check is what stops the build). It also puts the same bytes as `SkTr_Proto_WP007.esm` into the MO2
mod `SkTr-Proto-WP007` for Part B (the mod is not enabled anywhere yet).
```
node tools\gates\wp-007\prepare-override.mjs --config E:\SkipTracerDev\build.config.json --plugin <renamed work folder of A4>\package\SkipTracer.esm --dir E:\SkipTracerDev\scratch\WP007\override --proto-mod E:\SkipTracerDev\MO2\mods\SkTr-Proto-WP007
node tools\gates\wp-007\capture.mjs tests\gates\WP-007\evidence\build-override.txt -- powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1 -SkipXEdit -Config E:\SkipTracerDev\scratch\WP007\override\build.override.json
```
The second must print `CAPTURED exit=6`; the capture holds `ESM: override of Starfield.esm record GLOB ...`.
Gates: B6

### A6 Lint and Python suites (3 min)
```
node tools\gates\wp-007\check-lint.mjs --real scripts\Source
node tools\gates\wp-007\run-py-tests.mjs
node tools\gates\wp-007\check-records-header.mjs
```
Expect `LINT REAL OK`, `PY TESTS OK records=... pc=... wp005=... wp007=... pe6=...` and `RECORDS HEADER EXACT OK`.
Gates: B14, B17, B18

### A7 Test tag (1 min)
```
git tag wp007-build-test-1
```
(local only; Part B builds it).

## Part B: PC free, about 50 min (SF1Edit and the game open windows)

### B1 SF1Edit report on the override plugin (5 min)
```
.venv\Scripts\python.exe tools\pc\sktr_mo2.py enable SkTr-Proto-WP007 --profile SkTr-dev
node tools\gates\wp-007\capture.mjs tests\gates\WP-007\evidence\xedit-override-run.txt -- .venv\Scripts\python.exe tools\pc\sktr_xedit.py run tools\pc\xedit\SkTr_Report.pas --profile SkTr-dev --short --extra SkTr_Proto_WP007.esm --gate --file SkTr_Proto_WP007.esm --out tests\gates\WP-007\evidence\xedit-override-report.txt
.venv\Scripts\python.exe tools\pc\sktr_mo2.py disable SkTr-Proto-WP007 --profile SkTr-dev
```
The capture must end `EXIT=8` (the header gate fails on `OVERRIDES=1`). Always run the third command, also after a
failure.
Gates: B7

### B2 Tag build with SF1Edit (about 15 min)
```
node tools\gates\wp-007\capture.mjs tests\gates\WP-007\evidence\build-tag.txt -- powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1 -Tag wp007-build-test-1
```
Must end `EXIT=0` with `REPORT LINE OK` and `BUILD OK wp007-build-test-1 zip=E:\SkipTracerDev\dist\wp007-build-test-1\SkipTracer-wp007-build-test-1.zip`.
Gates: B8

### B3 Stored zip, Archive2 lines, tag once (windowless, 2 min; listed here because it follows B2)
```
copy /Y E:\SkipTracerDev\dist\wp007-build-test-1\build-summary.json tests\gates\WP-007\evidence\build-summary-tag.json
copy /Y E:\SkipTracerDev\build\wp007-build-test-1\logs\archive2-commands.txt tests\gates\WP-007\evidence\archive2-commands.txt
node tools\gates\wp-007\capture.mjs tests\gates\WP-007\evidence\build-tag-again.txt -- powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1 -Tag wp007-build-test-1
```
The last must print `CAPTURED exit=9` ("a tag is built once"). If the work folder of the tag build has another name,
the capture's `work folder (kept for evidence): ...` line names it.
Gates: B9, B10, B11

### B4 Recreate SkTr-fresh and install the stored zip (windowless, 2 min)
The WP-005 harness must be deployed (it is, from WP-005's run: `SkTr-Harness005` with the pex, and the variant plugins
under `E:\SkipTracerDev\scratch\WP005\variants\`). Then:
```
.venv\Scripts\python.exe tests\gates\WP-007\bor\wp007_fresh.py profile --zip E:\SkipTracerDev\dist\wp007-build-test-1\SkipTracer-wp007-build-test-1.zip
node tools\gates\wp-007\check-fresh.mjs tests\gates\WP-007\evidence\fresh --only profile
```
Must print `FRESH PROFILE OK`. Exit 4 means the template `SkTr-vanilla` enables a dev mod or a SkipTracer plugin;
exit 3 means MO2 overwrite is not empty: report either, do not edit the template.
Gates: B12

### B5 One game session in SkTr-fresh (about 5 min)
```
.venv\Scripts\python.exe tests\gates\WP-007\bor\wp007_fresh.py run
node tools\gates\wp-007\check-fresh.mjs tests\gates\WP-007\evidence\fresh
```
The game starts through MO2 with a coc start, the harness gives the home ship, waits for core-ready, logs DONE and
quits the game; sktr_game.py restores the lists. Must print `FRESH RUN DONE`, then `FRESH INSTALL OK`.
Gates: B13

### B6 VO-26: INFO export and voice listing (about 20 min: SF1Edit walks all of Starfield.esm)
```
node tools\gates\wp-007\capture.mjs tests\gates\WP-007\evidence\xedit-infoexport-run.txt -- .venv\Scripts\python.exe tools\pc\sktr_xedit.py run tools\xedit\SkTr_InfoExport.pas --profile SkTr-ck --short --timeout 3600 --out tests\gates\WP-007\evidence\SkTr_InfoExport.txt
node tools\build\ba2-list.mjs --voices-in "E:\SkipTracerDev\Stock Game\Data" --out E:\SkipTracerDev\evidence\WP007-voices.txt --prefix sound/voice/
node tools\build\voice-integrity.mjs --export tests\gates\WP-007\evidence\SkTr_InfoExport.txt --voices E:\SkipTracerDev\evidence\WP007-voices.txt --write-baseline tests\gates\WP-007\evidence\vo26-baseline.json --write-used tests\gates\WP-007\evidence\voices-used.txt
node tools\build\voice-integrity.mjs --export tests\gates\WP-007\evidence\SkTr_InfoExport.txt --voices tests\gates\WP-007\evidence\voices-used.txt --baseline tests\gates\WP-007\evidence\vo26-baseline.json
```
The full listing stays outside the repo; `voices-used.txt` (only the files the rows use) is committed. The last command
must print `VOICE INTEGRITY OK rows=392 ...`. If it reports `INFO missing` for every FD row, the SFBGS003 key rule
(`tools\build\dialogue-rows.mjs`) is wrong; if it reports `no WEM File number` or zero responses everywhere, the element
names `NAM1 - Response Text` or `WEM File` differ in SF1Edit 4.1.5s: in both cases keep the export, report a few of its
lines and stop (the cloud fixes the reader). A few rows with `text changed` are real findings for WP-033's index:
report them with their line keys.
Gates: B15

## Part C: windowless, about 5 min

### C1 Hygiene, gate check, commit
```
node tools\gates\wp-007\check-bor-evidence.mjs hygiene --dev-root E:\SkipTracerDev
node tools\unlazy\scripts\gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-007\leaf-wp-007.2.md > tests\gates\WP-007\evidence\gate-check-leaf-wp-007.2.txt 2>&1
git add tests\gates\WP-007
git commit -m "WP-007 bor run: leaf-wp-007.2 evidence"
git push origin wp-007-build
```
`HYGIENE OK` first (overwrite empty, `SkTr-Proto-WP007` and `SkTr_Proto_WP007.esm` off everywhere). The gate check must
print `ALL MET`; if a gate is not met, commit the evidence anyway and report which.
Gates: B16

## What each part proves

| Gate | Part | Window |
|---|---|---|
| B0 | A0 | windowless |
| B1 | A1 | windowless |
| B2 | A2 | windowless |
| B3 | A3 | windowless |
| B4, B5 | A4 | windowless |
| B6 | A5 | windowless |
| B14, B17, B18 | A6 | windowless |
| B7 | B1 | PC free |
| B8 | B2 | PC free |
| B9, B10, B11 | B3 | windowless (after B2) |
| B12 | B4 | windowless (after B2) |
| B13 | B5 | PC free |
| B15 | B6 | PC free |
| B16 | C1 | windowless |
