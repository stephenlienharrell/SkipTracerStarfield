# WP-006 b21 fixes: what changed and what bor runs again

Written 2026-12-21 by the WP-006 fix builder (cloud), branch `wp-006-fixes-b21` (base `claude/project-thread-ali0ob`
a68793d, WP-006 merged). Ledger: `tests/gates/WP-006/leaf-fix-b21.1.md`. Findings from the bor integration run of
2026-12-20 (`docs/parts/WP-006/integration-bor.md`, commit fc12f55, evidence `tests/gates/WP-006/evidence/integration/`).

## The six fixes

1. **E_REENCODE false positive on CK navmesh geometry.** `tools/records/recordslib/esp.py` `check_reencode` searched
   every record body at any offset for the full-style bytes of an own FormID; the frozen build with the CK navmesh
   stopped on `01000B00` inside NAVM 000A36's NVNM geometry (000B00 is a WP-044 keyword made after the navmesh; the
   same bytes were in the CK `.esp`). The scan now walks subrecords (XXXX sizes included) and scans each subrecord's
   data, except NAVM `NVNM`: there it checks only the fixed FormID places, the pathing-cell parent world (+8) and, when
   that is null, the parent cell (+12), after the version and the PathingCell magic `0xA5E9A03C`; an NVNM without that
   magic is scanned whole (fail closed). The NVNM edge and door links are not located (their offsets depend on the
   triangle size of the NVNM version); Mutagen parses NVNM and re-encodes them like any link, and the byte-pair check
   still proves every changed byte is an own-FormID run. `REENCODE OK {...}` now adds
   `"navmeshGeometry": {"parentChecked": <n>, "scannedWhole": <n>}` when the plugin has navmeshes (want 2 and 0).
   Tests: `tools/records/tests/test_navm_reencode.py` (a synthetic compressed NAVM whose geometry holds `00 0B 00 01`;
   the old scan flags it exactly as on bor; controls keep a true unre-encoded FormID flagged).
2. **build.ps1 without the navmesh.** New optional config keys `navmeshFrom` (the CK-saved work `.esp`, absolute or
   relative to the repo) and `navmeshBlock` (`WP-006`): a generator build then runs `sktr_records.py build --frozen
   --navmesh-from <file> --navmesh-block WP-006` and prints `NAVMESH carried from ...`. Without them, while the lock
   reserves navmesh FormIDs, it prints a `NAVMESH NOTE` naming them (the build then stops at the input hashes, as in
   b20). `navmeshFrom` with `esmFrom` folder, a missing file or no block stop the build (exit 2). The example config
   carries both keys; `node tools\build\config-update.mjs E:\SkipTracerDev\build.config.json` adds them to bor's config.
   The folder mode (`esmFrom` folder, `esmSource` `tools\records\out\integ006`) stays the fallback.
3. **gate-check rewrote committed ledgers on bor.** The three bor wrappers (`tools/gates/wp-006/gate-check-redacted.mjs`,
   `tools/gates/wp-200/redact-gate-check.mjs`, `tools/gates/wp-021/gate-check-redacted.mjs`) now run gate-check on a
   temp copy of every ledger argument (`tools/gates/common/ledger-shield.mjs`; `--cwd` is added from the ledger's
   folder when none is given). The wrapper never modifies the committed ledger of a cloud run (any ledger not named
   `leaf-*.2.md`, e.g. `leaf-wp-006.1.md`, `leaf-wp-044.1.md`): the original is compared byte for byte afterwards
   (`LEDGER UNCHANGED <file> sha256=...` at the end of the output; a change is put back and the wrapper exits 2), and
   the ticked copy stays under `%TEMP%\sktr-gate-check-ledgers\`. A bor ledger (`leaf-*.2.md`), whose bor ticks are
   what its run sheet commits, is replaced by the run's copy, redacted (`LEDGER UPDATED`), so the existing bor run
   sheets (WP-006, WP-021, WP-044, WP-200, WP-206) keep working unchanged. (wp-021's wrapper used to redact the ledger
   in place after gate-check had rewritten it.)
4. **Stale `SkipTracer - Main.ba2`.** `wp006_runs.py deploy` removes every `SkipTracer - *.ba2` (our plugin's archives,
   any case) from `SkipTracer-work` before it puts the plugin and the loose dev `.pex` there; other files stay.
   `deploy.json` lists them under `removed_archives` and the console prints `removed stale archive ...`.
5. **G22 pinned `records=153`.** `tools/gates/wp-006/run-py-tests.mjs` now collects each suite in a separate Python
   process (test ids), runs it, and requires ran == collected, no import failure, and ran >= the 2026-12-20 floors
   (records 153, pc 123, wp005 17, wp006 12). Token: `PY TESTS OK floors=records>=153,pc>=123,wp005>=17,wp006>=12
   ran=collected`; the measured counts are printed on the line before it.
6. **Bare python on bor.** The venv holds `python.exe` only, so `python3` in a CHECK found the Microsoft Store alias in
   `WindowsApps` (exit 9009) although `.venv\Scripts` was first on PATH. `tools/gates/common/python.mjs` resolves
   SKTR_PYTHON, else `.venv\Scripts\python.exe` (Windows) / `.venv/bin/python`, else on Windows an error (E_NO_VENV),
   never a bare python; `tools/gates/common/run-python.mjs` runs it for ledger CHECK lines. 044.1 G13 now reads
   `node tools/gates/common/run-python.mjs tools/records/sktr_records.py ...`; 044.1 G10's
   `tools/gates/wp-007/check-release-gate.mjs` and 006.1 G22's `run-py-tests.mjs` use the resolver.

## bor run sheet (all windowless; about 15 min; MO2, the game, the CK and SF1Edit closed for R3 and R4)

Every command runs in **cmd.exe** from `E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`.

### R0 Branch
```
git fetch origin
git checkout wp-006-fixes-b21
git pull --ff-only
if not exist tests\gates\WP-006\evidence\b21 mkdir tests\gates\WP-006\evidence\b21
```

### R1 The frozen build with the CK navmesh (fix 1)
```
.venv\Scripts\python.exe tools\records\sktr_records.py build --frozen --out tools\records\out\integ006 --navmesh-from tools\records\out\wp006-ck\SkipTracer.esp --navmesh-block WP-006 > tests\gates\WP-006\evidence\b21\build.txt 2>&1
node tools\build\esm-check.mjs tools\records\out\integ006\SkipTracer.esm --masters Starfield.esm,SFBGS003.esm --reference "E:\SkipTracerDev\Stock Game\Data\SFBGS003.esm"
```
`build.txt` must now end `BUILD OK` (no `E_REENCODE`), with `REENCODE OK {...}` holding
`"navmeshGeometry": {"parentChecked": 2, "scannedWhole": 0}`; esm-check `ESM HEADER OK records=83 own=83`. The plugin's
sha256 should equal `plugin\harvest-manifest.json` (it is the same build as integration A2); if not, report both.

### R2 Build config and build.ps1 with the navmesh (fix 2)
```
node tools\build\config-update.mjs E:\SkipTracerDev\build.config.json
node tools\gates\wp-007\check-build-config.mjs E:\SkipTracerDev\build.config.json tools\build.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1 -SkipXEdit > tests\gates\WP-006\evidence\b21\build-ps1.txt 2>&1
```
`config-update` prints `CONFIG UPDATED added=navmeshFrom,navmeshBlock` (or `CONFIG CURRENT`); the config check
`BUILD CONFIG OK` (esmFrom must be `generator`). `build-ps1.txt` must show `NAVMESH carried from ...SkipTracer.esp
block=WP-006`, `INPUTS OK files=1`, `ESM HEADER OK records=83 own=83` and end `BUILD OK dev-<sha7>...`. If the input
hash differs, report it and run the fallback with a scratch config copy (`esmFrom` folder, `esmSource`
`E:\SkipTracerDev\repo\tools\records\out\integ006`, `navmeshFrom` removed).

### R3 WP-006 deploy removes the stale archive (fix 4; MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-006\bor\wp006_runs.py deploy --esm tools\records\out\integ006\SkipTracer.esm
node tools\gates\wp-006\check-bor006.mjs deploy tests\gates\WP-006\evidence\deploy.json --esm tools\records\out\integ006\SkipTracer.esm
dir "E:\SkipTracerDev\MO2\mods\SkipTracer-work"
```
`deploy` prints `removed stale archive SkipTracer-work/SkipTracer - Main.ba2` (when B2 of the integration left one)
and `DEPLOY OK`; the check `DEPLOY OK pex=<n>`; the folder listing shows no `SkipTracer - *.ba2`. (A later
`wp044_runs.py deploy` puts the packaged archive back and removes the loose scripts, by design.)

### R4 The cloud ledgers on bor through the wrapper (fixes 3, 5, 6)
The wrapper never modifies the committed ledger: gate-check runs on a temp copy, and the output ends with
`LEDGER UNCHANGED <file> sha256=...`. 044.1 G0 lints its copy under `.unlazy`, so make that copy first.
```
if not exist .unlazy\m0\gates mkdir .unlazy\m0\gates
copy /Y tests\gates\WP-044\leaf-wp-044.1.md .unlazy\m0\gates\leaf-wp-044.1.md
node tools\gates\wp-006\gate-check-redacted.mjs --out tests\gates\WP-006\evidence\b21\gate-check-leaf-wp-006.1-bor.txt -- --root . --cwd . --reverify --approve --timeout 900 tests\gates\WP-006\leaf-wp-006.1.md
node tools\gates\wp-006\gate-check-redacted.mjs --out tests\gates\WP-006\evidence\b21\gate-check-leaf-wp-044.1-bor.txt -- --root . --cwd . --reverify --approve --timeout 900 tests\gates\WP-044\leaf-wp-044.1.md
git status --short tests\gates
```
Expected: 044.1 G10 and G13 now pass on bor (venv Python), G0 passes with the copy; G8 and G12 (the cloud Papyrus
checker, Linux only) stay unmet on bor by design. 006.1 G22 passes with any count at or above the floors. The last line
must list no `leaf-*.md` (only the two new evidence files).

### R5 Commit and push
```
git add tests\gates\WP-006\evidence\b21 tests\gates\WP-006\evidence\deploy.json
git commit -m "WP-006 b21 fixes (bor): navmesh build without E_REENCODE, build.ps1 navmesh config, deploy archive cleanup, ledgers re-run"
git push origin wp-006-fixes-b21
```
Use the commit trailers of the session brief. Report R1's `REENCODE OK` line and esm-check line, R2's `NAVMESH`,
`INPUTS OK` and `BUILD OK` lines (or the fallback), R3's removed-archive lines, and R4's two met/unmet summary lines.
