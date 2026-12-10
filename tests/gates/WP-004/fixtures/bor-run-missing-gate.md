<!-- CONTROL FIXTURE (check-docs.mjs --must-flag E_GATE_NOT_LISTED): bor-run.md with gate B20 left off its Gates line. -->
# WP-004 on bor: the run for leaf-wp-004.2

Written by leaf-wp-004.1 (cloud, 2026-12-10). Ledger: `tests/gates/WP-004/leaf-wp-004.2.md`. Every command runs in
**cmd.exe** (the shell WP-002 recorded) from `E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`.
Part A and Part C are windowless (they can run while Stephen uses the PC; PC work first, AGENTS.md). Part B opens
SF1Edit windows through MO2, so it runs **only after Stephen says "PC free"**, and every program it opens is closed
at the end. Nothing here starts the game or the Creation Kit. Each command's output file is evidence that a gate reads;
commit them all (Part C, C4). Steps are A1-A7, X1-X4 and C1-C4; gate ids are B0-B20.

Rules carried from the plan: binaries never enter git (only hashes); the throwaway plugin `SkTr_Proto_WP004.esm`
lives only in the MO2 mod `SkTr-Proto-WP004`, enabled in `SkTr-dev` only during X3-X4 and disabled after
(MASTER-PLAN section 1.1 rule 4); MO2 must be closed for every `sktr_mo2.ps1` call.

## Part A: windowless (start at once)

### A0 Branch and folders
```
git fetch origin
git checkout wp-004-plugin
git pull --ff-only
if not exist tests\gates\WP-004\evidence mkdir tests\gates\WP-004\evidence
```

### A1 Generator .NET tests (the spec-declared masters change; re-meets leaf-wp-141.3 G10)
```
.venv\Scripts\python.exe tools\records\run_dotnet_tests.py
```
Writes `tests\gates\WP-141\records\evidence\dotnet-test.json` (9 tests expected, incl. `DeclaredMastersAreWrittenWithNoRecords`). If a
test fails, stop Part A after A2 and report the failure: B4-B6 need a working writer.
Gates: B3

### A2 First PC use of unlazy (acceptance) and the WP-003 sample lint
```
node tools\unlazy\scripts\gate-lint.mjs --strict tests\gates\WP-003\sample\GATES.md
node tools\unlazy\scripts\gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-004\bor\first-use.md > tests\gates\WP-004\evidence\first-use-gate-check.txt 2>&1
```
The first must print `LINT OK`; the second must end `ALL MET`.
Gates: B1, B2

### A3 Build the empty SkipTracer.esm, record its hash, independent header check
```
.venv\Scripts\python.exe tools\records\sktr_records.py build --frozen --out tools\records\out\wp004 > tests\gates\WP-004\evidence\build-empty.txt 2>&1
node tools\gates\wp-004\record-esm.mjs --esm tools\records\out\wp004\SkipTracer.esm --record plugin\SkipTracer.esm.sha256 --manifest plugin\harvest-manifest.json
node tools\build\esm-check.mjs tools\records\out\wp004\SkipTracer.esm --masters Starfield.esm,SFBGS003.esm --reference "E:\SkipTracerDev\Stock Game\Data\SFBGS003.esm" > tests\gates\WP-004\evidence\esm-check-empty.txt 2>&1
```
`build-empty.txt` must end `BUILD OK ...SkipTracer.esm` with `PLAN OK records=0 masters=Starfield.esm,SFBGS003.esm`.
`--reference` also proves the medium bit 0x400 on the game's own SFBGS003.esm.
Gates: B4, B5, B6

### A4 Spriggit round trip of the empty plugin, export committed under plugin\SkipTracer
```
.venv\Scripts\python.exe tools\records\sktr_records.py spriggit --plugin tools\records\out\wp004\SkipTracer.esm --work tools\records\out\wp004\spriggit --compare plugin\SkipTracer --update > tests\gates\WP-004\evidence\spriggit-empty.txt 2>&1
.venv\Scripts\python.exe tools\records\sktr_records.py spriggit --plugin tools\records\out\wp004\SkipTracer.esm --work tools\records\out\wp004\spriggit --compare plugin\SkipTracer > tests\gates\WP-004\evidence\spriggit-empty-compare.txt 2>&1
copy /Y tools\records\out\wp004\spriggit\spriggit-log.txt tests\gates\WP-004\evidence\spriggit-empty-log.txt
```
The first writes `plugin\SkipTracer\`; the second must print `"exportDiff": []`. The rebuilt plugin stays at
`tools\records\out\wp004\spriggit\rt\SkipTracer.esm` for X2.
Gates: B9, B10

### A5 Build the throwaway SkTr_Proto_WP004.esm and record its hash
```
.venv\Scripts\python.exe tools\records\sktr_records.py --config tests\gates\WP-004\proto\records.config.json build --frozen --fragments tools\records\out\proto-wp004\Source > tests\gates\WP-004\evidence\build-proto.txt 2>&1
node tools\gates\wp-004\record-esm.mjs --esm tools\records\out\proto-wp004\SkTr_Proto_WP004.esm --record tests\gates\WP-004\proto\SkTr_Proto_WP004.esm.sha256
```
Gates: B12

### A6 Spriggit round trip of the throwaway plugin
```
.venv\Scripts\python.exe tools\records\sktr_records.py --config tests\gates\WP-004\proto\records.config.json spriggit --plugin tools\records\out\proto-wp004\SkTr_Proto_WP004.esm --work tools\records\out\proto-wp004\spriggit > tests\gates\WP-004\evidence\spriggit-proto.txt 2>&1
copy /Y tools\records\out\proto-wp004\spriggit\spriggit-log.txt tests\gates\WP-004\evidence\spriggit-proto-log.txt
```
Gates: B13

### A7 Put both plugins into MO2 (files only; MO2 closed)
```
if not exist "E:\SkipTracerDev\MO2\mods\SkipTracer-work" mkdir "E:\SkipTracerDev\MO2\mods\SkipTracer-work"
copy /Y tools\records\out\wp004\SkipTracer.esm "E:\SkipTracerDev\MO2\mods\SkipTracer-work\SkipTracer.esm"
if not exist "E:\SkipTracerDev\MO2\mods\SkTr-Proto-WP004" mkdir "E:\SkipTracerDev\MO2\mods\SkTr-Proto-WP004"
copy /Y tools\records\out\proto-wp004\SkTr_Proto_WP004.esm "E:\SkipTracerDev\MO2\mods\SkTr-Proto-WP004\SkTr_Proto_WP004.esm"
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_mo2.ps1 -Action enable -Target SkipTracer-work -ProfileName SkTr-dev
```
(The proto mod is enabled only at the start of Part B, X3.) Then re-verify what can be met now and commit:
```
node tools\unlazy\scripts\gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-004\leaf-wp-004.2.md > tests\gates\WP-004\evidence\gate-check-leaf-wp-004.2-partA.txt 2>&1
```
Gates: none (setup for Part B)

## Part B: needs PC free (SF1Edit windows; only after Stephen says "PC free")

Before X1: MO2, the game, the CK and SF1Edit closed; MO2 `overwrite` empty (sktr_xedit refuses otherwise).

### X1 SF1Edit readback of SkipTracer.esm (header gate, dump, review copy)
```
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_HeaderGate.pas -ProfileName SkTr-dev -Short -Out tests\gates\WP-004\evidence\empty-headergate.txt
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_DumpRecords.pas -ProfileName SkTr-dev -Short -Out tests\gates\WP-004\evidence\empty-dump.txt
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 SkTr_Report.pas -ProfileName SkTr-dev -Short -Gate -Out tests\gates\WP-004\evidence\empty-report.txt
node tools\xedit\split-dump.mjs tests\gates\WP-004\evidence\empty-dump.txt plugin\dump --file SkipTracer.esm
```
`SkTr_Report.pas` (WP-037) is the second, independent read: its MASTERS, FLAGS and OVERRIDES must agree with
the HeaderGate report (docs/parts/WP-004/xedit-api.md "What bor confirms"; mark each [Unverified] row held or not).
Gates: B7, B8

### X2 SF1Edit header gate of the Spriggit-rebuilt SkipTracer.esm (Mutagen issue 756)
```
copy /Y tools\records\out\wp004\spriggit\rt\SkipTracer.esm "E:\SkipTracerDev\MO2\mods\SkipTracer-work\SkipTracer.esm"
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_HeaderGate.pas -ProfileName SkTr-dev -Short -Out tests\gates\WP-004\evidence\empty-rt-headergate.txt
copy /Y tools\records\out\wp004\SkipTracer.esm "E:\SkipTracerDev\MO2\mods\SkipTracer-work\SkipTracer.esm"
```
The last line puts the generator-built plugin back (its hash is the committed one).
Gates: B11

### X3 SF1Edit readback of the throwaway plugin
```
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_mo2.ps1 -Action enable -Target SkTr-Proto-WP004 -ProfileName SkTr-dev
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_HeaderGate.pas -ProfileName SkTr-dev -Short -Extra SkTr_Proto_WP004.esm -Out tests\gates\WP-004\evidence\proto-headergate.txt
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_DumpRecords.pas -ProfileName SkTr-dev -Short -Extra SkTr_Proto_WP004.esm -Out tests\gates\WP-004\evidence\proto-dump.txt
```
Gates: B14, B15, B16

### X4 SF1Edit readback of the Spriggit-rebuilt throwaway plugin, then put everything back
```
copy /Y tools\records\out\proto-wp004\spriggit\rt\SkTr_Proto_WP004.esm "E:\SkipTracerDev\MO2\mods\SkTr-Proto-WP004\SkTr_Proto_WP004.esm"
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_HeaderGate.pas -ProfileName SkTr-dev -Short -Extra SkTr_Proto_WP004.esm -Out tests\gates\WP-004\evidence\proto-rt-headergate.txt
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_DumpRecords.pas -ProfileName SkTr-dev -Short -Extra SkTr_Proto_WP004.esm -Out tests\gates\WP-004\evidence\proto-rt-dump.txt
copy /Y tools\records\out\proto-wp004\SkTr_Proto_WP004.esm "E:\SkipTracerDev\MO2\mods\SkTr-Proto-WP004\SkTr_Proto_WP004.esm"
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_mo2.ps1 -Action disable -Target SkTr-Proto-WP004 -ProfileName SkTr-dev
```
Then tell Stephen the PC is his again (SF1Edit and MO2 closed; nothing else was opened).
Gates: B14, B17

## Part C: windowless, after Part B

### C1 Round-trip report of the throwaway plugin (the orchestrator reads it for B17)
```
node tools\gates\wp-004\roundtrip.mjs --original tests\gates\WP-004\evidence\proto-dump.txt --imported tests\gates\WP-004\evidence\proto-rt-dump.txt --file SkTr_Proto_WP004.esm --header tests\gates\WP-004\evidence\proto-rt-headergate.txt --report tests\gates\WP-004\evidence\proto-roundtrip.md
```
TMLM rows say "not compared" (SF1Edit 4.1.5s gap); the generator's own readback (`VERIFY OK` in build-proto.txt) and
the Spriggit YAML cover them. If any row says FAIL, keep the report: a failure is a recorded result (WP-004 block),
B14 stays unmet and the orchestrator decides B17.
Gates: none (a report for the orchestrator; the gates it informs take their evidence from Part B)

### C2 Carried live-141.5 step 6: a real dev build and its release listing
`tools\build.ps1` reads `E:\SkipTracerDev\build.config.json` (outside the repo). If it does not exist, copy
`tools\build.config.example.json` there and fill every path from `docs\toolchain.md` (WP-002's pins); `esmSource` stays
`E:\SkipTracerDev\MO2\mods\SkipTracer-work` (A7 put the generator-built plugin there, and `plugin\harvest-manifest.json`
holds its hash). `-SkipXEdit` because the SF1Edit header gate already ran in X1 (it would open a window).
```
for /f %i in ('git rev-parse --short HEAD') do set SKTR_SHA=%i
powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1 -SkipXEdit > tests\gates\WP-004\evidence\release-build.txt 2>&1
node tools\gates\wp-002\list-tree.mjs --root E:\SkipTracerDev\build\dev-%SKTR_SHA%\package --out tests\gates\WP-004\evidence\release-listing.txt
```
(In a .cmd file write `%%i`.) The package folder is the `package=` path on the `BUILD OK` line. A compile failure of
the WP-005 scripts is reported, not fixed here.
Gates: B18, B19

### C3 Hygiene of everything this run commits
```
node tools\gates\wp-004\check-hygiene.mjs --paths tests\gates\WP-004\evidence,plugin\SkipTracer,plugin\dump\SkipTracer.esm,plugin\SkipTracer.esm.sha256,plugin\harvest-manifest.json,tests\gates\WP-004\proto
```
A user folder other than `C:\Users\USER` in a log: replace it with `C:\Users\USER` in that evidence file before the commit.
Gates: none

### C4 Re-verify, commit, push
```
node tools\unlazy\scripts\gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-004\leaf-wp-004.2.md > tests\gates\WP-004\evidence\gate-check-leaf-wp-004.2.txt 2>&1
node tools\unlazy\scripts\gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-141\leaf-wp-141.3.md > tests\gates\WP-004\evidence\gate-check-leaf-wp-141.3.txt 2>&1
git add tests\gates\WP-004 tests\gates\WP-141\leaf-wp-141.3.md tests\gates\WP-141\records\evidence\dotnet-test.json plugin\SkipTracer plugin\dump\SkipTracer.esm plugin\SkipTracer.esm.sha256 plugin\harvest-manifest.json
git commit -m "WP-004 leaf-wp-004.2 (bor): build, SF1Edit readback, Spriggit round trips, release listing"
git push origin wp-004-plugin
```
Use the commit trailers of the session brief. B5 and B6 read `tools\records\out\wp004\SkipTracer.esm`, which exists
only on bor: they re-verify on bor, not in the cloud. B17 stays open for the orchestrator.
Gates: B0
