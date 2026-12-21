# WP-006 integration with WP-044 on bor: rebuild the bor-produced files

Written 2026-12-20 by the WP-006 integration builder (cloud), branch `wp-006-integrate` (base
`claude/project-thread-ali0ob` with WP-044, WP-206, WP-021 and WP-079, merged with `wp-006-cells` 7f03128).
Every command runs in **cmd.exe** from `E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`.
Part A and Part C are windowless (Stephen may use the PC). Part B opens SF1Edit four times and starts the game once,
all by script, each closing itself; it runs **only after Stephen says "PC free"**. Nothing here opens the Creation Kit
and no step needs the screen. Time: Part A about 25 min, Part B about 20 min, Part C about 10 min.

## Why this run

The merge combined the two record sets (WP-006 cells, debug terminal, debug quests; WP-044 factions, LVLN lists,
grunt templates, outfits, slot quest). No FormID changed: the lock is the union of both sides (81 planned records
plus WP-006's reserved navmesh IDs 000A25, 000A26, 000A35, 000A36), and WP-044's grunts now name WP-006's real
`SkTr_KW_Spawned` (000A14; the stand-in spec was deleted). The cloud can plan and build everything except two
things that need bor: the debug terminal copies a vanilla terminal (`copyFrom 19F266:Starfield.esm`, needs game
data) and the two cells carry the CK navmesh from `tools\records\out\wp006-ck\SkipTracer.esp` (made on bor in WP-006
b11). So these committed files are **stale placeholders** (the WP-006 side was kept) until this run rewrites them:

- `plugin\SkipTracer.esm.sha256` and `plugin\harvest-manifest.json` (the hash of the real merged plugin);
- `plugin\dump\SkipTracer.esm\*` (the SF1Edit dump; `_header.txt` and `QUST\SkTr_Debug.txt` came from WP-006,
  the other files are the union of both sides);
- `plugin\SkipTracer\**` (the Spriggit tree, auto-merged as the union of both sides);
- `tests\gates\WP-141\records\evidence\dotnet-test.json` (regenerated in the cloud, Linux host, 30/30 passed; A1
  rewrites it on Windows).

Expected numbers (measured in the cloud from a build without the terminal copy and the navmesh): plan
`records=81`; the bor build adds the two NAVM records, so `esm-check` should end `ESM HEADER OK records=83 own=83`
with `sigs=CELL:2;FACT:5;GLOB:19;KYWD:3;LVLN:4;MESG:2;NAVM:2;NPC_:5;OTFT:2;QUST:13;REFR:20;TERM:1;TMLM:5` and
`maxobj=B11`. A different count is a finding to report, not to fix here.

Rules carried from WP-004, WP-006 and WP-044: binaries never enter git (only hashes); MO2, the game, the CK and
SF1Edit must be closed for `sktr_xedit`, `deploy` and `run`; MO2 `overwrite` is empty before and after every SF1Edit
step; the dev-only harness plugins stay in their own MO2 mods and are on only during a session; gate-check output
goes into the repo only through a redacting wrapper (the repo is public).

## Part A: windowless, about 25 min

### A0 Branch and folders
```
git fetch origin
git checkout wp-006-integrate
git pull --ff-only
if not exist tests\gates\WP-006\evidence\integration mkdir tests\gates\WP-006\evidence\integration
if not exist tools\records\out\wp006-ck\SkipTracer.esp echo MISSING CK NAVMESH COPY
```
If the last line prints `MISSING CK NAVMESH COPY`, stop: the CK copy from WP-006 b11 is gone and WP-006 X2 and X3
(`docs\parts\WP-006\bor-run.md`, X3 is a CK GUI step) must run again first; report it.

### A1 C# generator tests (cells and leveled lists together)
```
.venv\Scripts\python.exe tools\records\run_dotnet_tests.py > tests\gates\WP-006\evidence\integration\dotnet-test.txt 2>&1
node tools\gates\wp-141\records\check-dotnet-evidence.mjs --evidence tests\gates\WP-141\records\evidence\dotnet-test.json --root tools\records
copy /Y tests\gates\WP-141\records\evidence\dotnet-test.json tests\gates\WP-006\evidence\dotnet-test.json
node tools\gates\wp-044\check-dotnet-leveled.mjs
```
The first must end `DOTNET TESTS PASSED` (30 tests in the cloud), the second `RECORDS DOTNET TESTS PASSED`, the last
`DOTNET LEVELED TESTS PASSED`.

### A2 Plan (frozen) and the real build with the navmesh (frozen: the navmesh IDs are already reserved)
```
.venv\Scripts\python.exe tools\records\sktr_records.py plan --frozen --out tools\records\out\integ006-plan\plan.json
.venv\Scripts\python.exe tools\records\sktr_records.py build --frozen --out tools\records\out\integ006 --navmesh-from tools\records\out\wp006-ck\SkipTracer.esp --navmesh-block WP-006 > tests\gates\WP-006\evidence\integration\build.txt 2>&1
node tools\build\esm-check.mjs tools\records\out\integ006\SkipTracer.esm --masters Starfield.esm,SFBGS003.esm --reference "E:\SkipTracerDev\Stock Game\Data\SFBGS003.esm" > tests\gates\WP-006\evidence\integration\esm-check.txt 2>&1
node tools\gates\wp-206\qust-alias-layout.mjs --plugin tools\records\out\integ006\SkipTracer.esm --quest SkTr_Test_GruntSlots --min-aliases 4 --check
node tools\gates\wp-004\record-esm.mjs --esm tools\records\out\integ006\SkipTracer.esm --record plugin\SkipTracer.esm.sha256 --manifest plugin\harvest-manifest.json
```
`plan` must print `PLAN OK records=81 ... lockChanged=false`. `build.txt` must show `NAVMESH SkTr_TestCell count=1
ids=000A36` and `NAVMESH SkTr_HoldingCell count=1 ids=000A35`, two `VERIFY OK`, `HEADER OK` and end `BUILD OK`.
`esm-check.txt` must end `ESM HEADER OK records=83 own=83` (the expected `sigs=` line is above). The alias check must
print `QUST ALIAS LAYOUT OK`. If the frozen build stops with `E_LOCK_CHANGED`, report the line; do not run an
unfrozen build (no FormID may change).

### A3 Spriggit export of the merged plugin, then the compare
```
.venv\Scripts\python.exe tools\records\sktr_records.py spriggit --plugin tools\records\out\integ006\SkipTracer.esm --work tools\records\out\integ006\spriggit --compare plugin\SkipTracer --update > tests\gates\WP-006\evidence\integration\spriggit-update.txt 2>&1
.venv\Scripts\python.exe tools\records\sktr_records.py spriggit --plugin tools\records\out\integ006\SkipTracer.esm --work tools\records\out\integ006\spriggit --compare plugin\SkipTracer > tests\gates\WP-006\evidence\integration\spriggit-compare.txt 2>&1
```
The compare run must print `"exportDiff": []`.

### A4 Compile and the two dev harnesses
```
.venv\Scripts\python.exe tests\gates\WP-006\bor\wp006_runs.py compile
.venv\Scripts\python.exe tests\gates\WP-006\bor\wp006_runs.py variants
.venv\Scripts\python.exe tests\gates\WP-044\bor\wp044_runs.py build
.venv\Scripts\python.exe tests\gates\WP-044\bor\wp044_runs.py compile
copy /Y tools\records\out\integ006\SkipTracer.esm E:\SkipTracerDev\MO2\mods\SkipTracer-work\SkipTracer.esm
```
Must print `COMPILE OK` (every script, `GruntSlots.psc` and the debug scripts included), `VARIANTS OK`,
`BUILD OK SkTr_Harness044.esm <sha256>` and `COMPILE OK`. The copy (MO2 closed) puts the merged plugin where SF1Edit
and `tools\build.ps1` read it.

## Part B: PC free only (after Stephen says "PC free"), about 20 min

Before B1: MO2, the game, the CK and SF1Edit closed; MO2 `overwrite` empty; neither `SkTr_Harness006.esm` nor
`SkTr_Harness044.esm` active in `SkTr-dev`.

### B1 SF1Edit: report line, header gate, record dump, ways into the holding cell (four SF1Edit runs, each closes itself)
```
.venv\Scripts\python.exe tools\pc\sktr_xedit.py run SkTr_Report.pas --profile SkTr-dev --timeout 900 --launch mo2 --short --gate --out tests\gates\WP-006\evidence\integration\sktr-report.txt
node tools\build\report-line.mjs tests\gates\WP-006\evidence\integration\sktr-report.txt --file SkipTracer.esm --masters Starfield.esm,SFBGS003.esm
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_HeaderGate.pas -ProfileName SkTr-dev -Short -Out tests\gates\WP-006\evidence\integration\headergate.txt
node tools\gates\wp-004\check-header.mjs tests\gates\WP-006\evidence\integration\headergate.txt
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_DumpRecords.pas -ProfileName SkTr-dev -Short -Out tests\gates\WP-006\evidence\integration\dump.txt
node tools\xedit\split-dump.mjs tests\gates\WP-006\evidence\integration\dump.txt plugin\dump --file SkipTracer.esm
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\pc\xedit\SkTr_ListHoldingCellLinks.pas -ProfileName SkTr-dev -Short -Out tests\gates\WP-006\evidence\integration\holding-links.txt
```
`report-line.mjs` must print `REPORT LINE OK files=1` (OVERRIDES=0 ITM=0 DELETED=0 ERRORS=0); `check-header.mjs`
`HEADER GATE OK`; the holding-links report must end `HOLDINGCELL_LINKS=0 ALLOWED=0 CELL_FOUND=1`. The split rewrites
`plugin\dump\SkipTracer.esm\` (its `_header.txt` should read `RECORDS=83` and Next Object ID `$00000B12`; check that
`QUST\SkTr_Debug.txt`, `QUST\SkTr_DebugCmd.txt`, `QUST\SkTr_Test_GruntSlots.txt` and the `LVLN`, `NAVM`, `CELL`
folders are there). `git status plugin\dump` must show no file left from the old dump that the new one lacks
(split-dump writes every record of the new dump; delete a leftover only if its record is not in `dump.txt`, and list
it in the report).

### B2 Package and deploy (windowless, but it needs B1's dump: run it right after B1)
Navmesh-aware build (b21 fix, 2026-12-21; `docs\parts\WP-006\b21-fixes.md`): a generator build without the CK navmesh
has 81 records and stops at the input hashes (b20: `build-ps1-generator-try1.txt`). The build config therefore names
the CK copy: `navmeshFrom` = `tools\records\out\wp006-ck\SkipTracer.esp` and `navmeshBlock` = `WP-006` (the first
line below adds the two keys from `tools\build.config.example.json` if the config lacks them; build.ps1 then passes
`--navmesh-from`/`--navmesh-block` to the generator and prints `NAVMESH carried from ...`). The fallback is a config
copy with `esmFrom` = `folder`, `esmSource` = `tools\records\out\integ006` and no `navmeshFrom` (what bor used on
2026-12-20).
```
node tools\build\config-update.mjs E:\SkipTracerDev\build.config.json
node tools\gates\wp-007\check-build-config.mjs E:\SkipTracerDev\build.config.json tools\build.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1 -SkipXEdit > tests\gates\WP-006\evidence\integration\build-ps1.txt 2>&1
.venv\Scripts\python.exe tests\gates\WP-044\bor\wp044_runs.py deploy
node tools\gates\wp-044\check-bor-evidence.mjs --deploy
```
`build-ps1.txt` must end `BUILD OK dev-<sha7>...` (may end `-dirty`: A2 changed the hash files) with `plugin
SkipTracer.esm sha256=<the A2 hash>`, `CLOSURE OK`, `RELEASE GATE OK` and the Archive2 read-back; the deploy check
`DEPLOY EVIDENCE OK` (it puts the merged plugin and the new archive into `SkipTracer-work` and removes that mod's loose
`Scripts\`; a later WP-006 session must run `wp006_runs.py deploy --esm tools\records\out\integ006\SkipTracer.esm`
first, which puts its loose dev `.pex` back).

### B3 Smoke session: WP-044's grunt session on the merged plugin (one start, about 6 min, quits itself)
```
.venv\Scripts\python.exe tests\gates\WP-044\bor\wp044_runs.py run
node tools\gates\wp-044\check-bor-evidence.mjs --session
```
`run` must print `RUN EXIT 0`, the check `SESSION EVIDENCE OK`. This one session covers the join of the two WPs: the
grunts (WP-044) are spawned from templates that carry WP-006's `SkTr_KW_Spawned` (000A14, no longer a stand-in), and
the audit counts them by that keyword before, during and after cleanup; the debug quests of WP-006 are in the same
plugin and must not disturb the session. The WP-006 debug sessions (WP-006 bor-run X6, 25 min) are not needed for
this merge: no WP-006 record, script or FormID changed; run them only if B3 or a gate below fails on a WP-006 record.

Then tell Stephen the PC is his again (the game, MO2 and SF1Edit closed; `overwrite` empty).

## Part C: windowless, about 10 min

### C1 Decide the session (one part per WP-044 gate)
```
node tools\gates\wp-044\check-session.mjs --part spawns
node tools\gates\wp-044\check-session.mjs --part suits
node tools\gates\wp-044\check-session.mjs --part audit
node tools\gates\wp-044\check-session.mjs --part refill
node tools\gates\wp-044\check-session.mjs --part cleanup
node tools\gates\wp-044\check-session.mjs --part after
```
Each must print its OK line (`audit` proves the merged keyword: every grunt is found by `SkTr_KW_Spawned`).

### C2 Hygiene, record rules on bor's planner, and the cloud ledgers re-run on bor
```
node tools\gates\wp-004\check-hygiene.mjs --paths tests\gates\WP-006\evidence\integration,tests\gates\WP-044\evidence,plugin\SkipTracer,plugin\dump\SkipTracer.esm,plugin\SkipTracer.esm.sha256,plugin\harvest-manifest.json,plugin\records
node tools\gates\wp-044\check-spec.mjs
node tools\gates\wp-006\check-cells.mjs
node tools\gates\wp-006\gate-check-redacted.mjs --out tests\gates\WP-006\evidence\integration\gate-check-leaf-wp-006.1-bor.txt -- --root . --cwd . --reverify --approve --timeout 900 tests\gates\WP-006\leaf-wp-006.1.md
node tools\gates\wp-006\gate-check-redacted.mjs --out tests\gates\WP-006\evidence\integration\gate-check-leaf-wp-044.1-bor.txt -- --root . --cwd . --reverify --approve --timeout 900 tests\gates\WP-044\leaf-wp-044.1.md
```
The wrapper never modifies the committed ledger (b21 fix 3): gate-check runs on a temp copy of the ledger (the
committed file is checked byte for byte afterwards and the output ends with a `LEDGER UNCHANGED` line), so gates met
in the cloud stay ticked in git and no `E:\` path is written into a ledger; `git status tests\gates` shows no ledger
change after these two lines.
`WP004 HYGIENE OK` (redact a Windows user folder to `C:\Users\USER` first if it is flagged), `GRUNT SPEC OK records=81
npcs=5 spawned_kw=5/5 ...`, `CELLS OK`. The two gate-check files: report their met/unmet lines (in the cloud,
2026-12-20, 006.1 was 41/41 and 044.1 30/30).

### C3 Commit and push
```
git add tests\gates\WP-006\evidence tests\gates\WP-044\evidence tests\gates\WP-141\records\evidence\dotnet-test.json plugin\SkipTracer.esm.sha256 plugin\harvest-manifest.json
git add -f plugin\SkipTracer plugin\dump\SkipTracer.esm
node tools\gates\wp-005\check-tracked.mjs --paths plugin/SkipTracer,plugin/dump/SkipTracer.esm
git commit -m "WP-006 integration (bor): merged plugin rebuilt with the navmesh, hash, Spriggit, SF1Edit dump, grunt smoke session"
git push origin wp-006-integrate
```
`git add -f` because the repo's `*.esm` ignore rule also matches the Spriggit and dump folders. `check-tracked.mjs`
must print `TRACKED OK`. Use the commit trailers of the session brief. Report: the A2 `esm-check` line, B1's four
result lines, B3's `RUN EXIT 0`, C1's six lines, and C2's two gate-check met/unmet lines.
