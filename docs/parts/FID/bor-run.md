# FID on bor: the run for leaf-fid.2 (medium FormID encoding)

Written by leaf-fid.1 (cloud, 2026-12-11). Ledger: `tests/gates/FID/leaf-fid.2.md`. Why: docs/parts/FID/research.md.
Every command runs in **cmd.exe** from `E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`.

- **Part W is windowless** (Stephen may keep using the PC): about 20 min, most of it the first .NET restore and build.
- **Part P is "PC free"**: SF1Edit opens once and the game starts two or three times, all by script with no window
  input; each closes itself. About 20 min (P1 5, P2 7, P3 5; P4 is optional, 7 more). Start Part P only after
  Stephen says "PC free". Nothing here starts the Creation Kit.
- Then Part C (windowless, 2 min): the gate check and the commit.

Binaries never enter git (only hashes). MO2, the game, the CK and SF1Edit must be closed for every `wp005_runs.py`,
`sktr_xedit` and `sktr_game` call. Evidence goes to `tests\gates\FID\evidence\`.

## Part W: windowless, about 20 min

### W0 Branch and folder
```
git fetch origin
git checkout fid-medium-encoding
git pull --ff-only
if not exist tests\gates\FID\evidence mkdir tests\gates\FID\evidence
```

### W1 C# build and tests (xunit; includes MediumEncodingTests)
```
.venv\Scripts\python.exe tools\records\run_dotnet_tests.py > tests\gates\FID\evidence\dotnet-test.txt 2>&1
node tools\gates\wp-141\records\check-dotnet-evidence.mjs
```
The first must end `DOTNET TESTS PASSED` (it rewrites `tests\gates\WP-141\records\evidence\dotnet-test.json`, bound to
the new C# source hash). The second must print `RECORDS DOTNET TESTS PASSED`. If a test fails, stop and report
`dotnet-test.txt`: in particular `MutagenStillHasTheMediumListField` failing means the Mutagen field moved
(E_MUTAGEN_MEDIUM) and nothing below can work. Gates: B1.

### W2 Rebuild SkipTracer.esm (frozen lock)
```
.venv\Scripts\python.exe tools\records\sktr_records.py build --frozen --out tools\records\out\fid > tests\gates\FID\evidence\build.txt 2>&1
```
`build.txt` must hold, in order: `WRITE OK`, `DUMP OK`, `VERIFY OK`, `ESM OK ... ownPrefix=FD01`,
`REENCODE OK {... "ownPrefix": "FD01xxxx" ...}`, a second `DUMP OK` and `VERIFY OK` (the .esm read back equals the
plan), `HEADER OK`, `BUILD OK`. An `E_REENCODE` line means Mutagen changed something besides the flags and own
FormIDs, or left an own FormID as 01xxxxxx: stop and report it. Gates: B2.

### W3 Independent header check, with the old file as the positive control
```
node tools\build\esm-check.mjs tools\records\out\fid\SkipTracer.esm --masters Starfield.esm,SFBGS003.esm --reference "E:\SkipTracerDev\Stock Game\Data\SFBGS003.esm" > tests\gates\FID\evidence\esm-check.txt 2>&1
node tools\build\esm-check.mjs tools\records\out\wp005\SkipTracer.esm --masters Starfield.esm,SFBGS003.esm > tests\gates\FID\evidence\esm-check-old01.txt 2>&1
```
The first must end `ESM HEADER OK records=<n> own=<n>` with n the number of records of `plugin\records\formids.lock.json`
ids (28 at the time of writing). The second reads the plugin WP-005 built with the old flag-only convert (if
`tools\records\out\wp005` is gone, skip it and say so): it must exit 1 with one `HITME: full index 01` line per
record. Gates: B3, B4.

### W4 Record the new hash; Spriggit export (FormKeys, so no tree change is expected)
```
node tools\gates\wp-004\record-esm.mjs --esm tools\records\out\fid\SkipTracer.esm --record plugin\SkipTracer.esm.sha256 --manifest plugin\harvest-manifest.json
.venv\Scripts\python.exe tools\records\sktr_records.py spriggit --plugin tools\records\out\fid\SkipTracer.esm --work tools\records\out\fid\spriggit --compare plugin\SkipTracer > tests\gates\FID\evidence\spriggit.txt 2>&1
```
The second must print `SPRIGGIT OK` with `"exportDiff": []` and `"sameFormIdEncoding": false` (Spriggit's own Mutagen
rebuilds own records as 01xxxxxx; the step compares them as owner and object ID). Gates: B5.

### W5 Deploy into the work mod (MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-005\bor\wp005_runs.py deploy --esm tools\records\out\fid\SkipTracer.esm
```
Copies the new plugin and the dev `.pex` into `SkipTracer-work`. If it reports missing `.pex`, run
`.venv\Scripts\python.exe tests\gates\WP-005\bor\wp005_runs.py compile` first (windowless) and deploy again.
`deploy`, `compile` and the runs below write WP-005's evidence folder; Part C puts it back.

## Part P: PC free (only after Stephen says "PC free"), about 20 min

Before P1: MO2, the game, the CK and SF1Edit closed; MO2 `overwrite` empty; `SkTr_Harness005.esm` not active in
`SkTr-dev`.

### P1 SF1Edit: report gate and header gate, about 5 min (opens SF1Edit twice; each closes itself)
```
.venv\Scripts\python.exe tools\pc\sktr_xedit.py run SkTr_Report.pas --profile SkTr-dev --timeout 900 --launch mo2 --short --gate --out tests\gates\FID\evidence\sktr-report.txt
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_HeaderGate.pas -ProfileName SkTr-dev -Short -Out tests\gates\FID\evidence\headergate.txt
node tools\gates\wp-004\check-header.mjs tests\gates\FID\evidence\headergate.txt
```
The report line for SkipTracer.esm must read `MEDIUM=1 LOCALIZED=0 OVERRIDES=0 ITM=0 DELETED=0 HITME=0 ERRORS=0 ...
OUTOFRANGE=0` (ERRORS was the count of "internal file FormID is a HITME" warnings before). The scripts now count HITME
with `FixedFormID`, first used on bor here: if SF1Edit says it does not know `FixedFormID`, stop and report the log.
Gates: B6, B7.

### P2 In game: the real plugin, fresh start (the WP-005 scratch session), about 7 min
```
.venv\Scripts\python.exe tests\gates\WP-005\bor\wp005_runs.py run --only scratch
```
One `sktr_game.py` session (coc start, SkipTracer.esm on, the harness gives the home ship). The WP-005 harness reaches
SkTr_Core and SkTr_G_DebugMode through `Game.GetFormFromFile(<lock id>, "SkipTracer.esm")`, and `core-ready` needs
SkTr_Core's script properties (all own FD01 forms) to resolve. Pass: exit 0 and, in the harness log,
`SKTR|DONE|H005|` with fail=0 (checked in Part C). Gates: B8.

### P3 In game: a save made with the old 01 file loads with the FD01 file, about 5 min
```
.venv\Scripts\python.exe tests\gates\WP-005\bor\wp005_runs.py run --only reload1
```
Loads `SkTr005_mid` (saved by WP-005 with the 01-encoded plugin). Saves hold load-order FormIDs (FD<slot>xxxx), not
file FormIDs, so Core's state must carry over [INFERRED, research.md F5/F6]: pass is exit 0 and DONE with fail=0 (the
CHECK mode compares the init count with the save's). If the save is gone (`ERROR: no save` / `load:midsave` has no
save_stem), skip P3 and say so. Gates: B9.

### P4 (optional) The 141.5 H5 harness: 18 GetFormFromFile lookups and 7 VMAD properties, about 7 min
Only if P2 fails in a way that points at FormIDs, or the orchestrator asks. Rebuild the examples plugin with the new
convert (examples have only Starfield.esm as master, so their own records become FD00xxxx), put it in the dev mod
`SkTr-WP141-Records`, turn `SkipTracer-work` off for the run, and run the H5 case:
```
.venv\Scripts\python.exe tools\records\sktr_records.py build --specs tools\records\examples --lock E:\SkipTracerDev\scratch\FID\examples.lock.json --out E:\SkipTracerDev\scratch\FID\examples --data "E:\SkipTracerDev\Stock Game\Data" > tests\gates\FID\evidence\h5-build.txt 2>&1
copy /Y E:\SkipTracerDev\scratch\FID\examples\SkipTracer.esm E:\SkipTracerDev\MO2\mods\SkTr-WP141-Records\SkipTracer.esm
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_mo2.ps1 -Action disable -Target SkipTracer-work
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_game.ps1 -Id FID-H5 -BatLine "load SkTr_G31_devsession" -Mod SkTr-WP141-Records -Plugin "SkTr_HarnessRecords.esm,SkipTracer.esm" -Out tests\gates\FID\evidence\h5
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_mo2.ps1 -Action enable -Target SkipTracer-work
```
(bor 2026-12-11: the examples copy a vanilla NPC, so the build needs `--data` = the game Data folder, not `none`; and
it ends `E_MASTERS_EXACT` exit 1 because the examples have only Starfield.esm as master. The `.esm` is already
written after `ESM OK`, `REENCODE OK ... FD00xxxx` and the second `VERIFY OK`, which is all H5 needs. `-Plugin` takes
a comma list: a bare `-- --plugin` is refused by `powershell -File`.)
(The examples lock must give the H2 IDs 000800-000811: a fresh lock does, the specs are planned in path order; if
`h5-build.txt` shows other IDs, stop.) Pass: the harness user log has 18 `SKTR|Records|<id>|PASS` lines,
`stage10|PASS` and `fragment10|PASS` (all VMAD properties arrived), as in 141.5. Gates: B10 (optional; mark it
not run otherwise).

## Part C: windowless, about 2 min

Copy the session evidence out of WP-005's folder, put WP-005's committed evidence back, check, commit:
```
xcopy /E /I /Y tests\gates\WP-005\evidence\sessions\scratch tests\gates\FID\evidence\sessions\scratch
xcopy /E /I /Y tests\gates\WP-005\evidence\sessions\reload1 tests\gates\FID\evidence\sessions\reload1
copy /Y tests\gates\WP-005\evidence\runs.json tests\gates\FID\evidence\runs.json
git checkout -- tests\gates\WP-005\evidence
git status --short tests\gates\WP-005
node tools\gates\wp-005\check-sessions.mjs --evidence tests\gates\FID\evidence --sessions scratch,reload1 --mode scratch:FIRST --mode reload1:CHECK
node tools\gates\wp-004\lint-ledger.mjs tests\gates\FID\leaf-fid.2.md --manual B10
node tools\unlazy\scripts\gate-check.mjs --root . --cwd . --reverify --approve tests\gates\FID\leaf-fid.2.md > tests\gates\FID\evidence\gate-check.txt 2>&1
git add tests\gates\FID tests\gates\WP-141\records\evidence\dotnet-test.json plugin\SkipTracer.esm.sha256 plugin\harvest-manifest.json
git commit -m "FID bor run: medium FormID encoding proven (leaf-fid.2)"
git push
```
`git status --short tests\gates\WP-005` must print nothing (an untracked file there is a session leftover: report
it, do not delete it). If P3 was skipped, drop `reload1` from the xcopy and check-sessions lines. Report every B gate
with its evidence line. Gates: B0 (the lint line; gate-check then re-runs B0-B9).
