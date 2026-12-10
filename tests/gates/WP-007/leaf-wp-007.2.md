# Gates: leaf-wp-007.2 WP-007 build and packaging pipeline v0 (bor: real build, override build, SF1Edit, tag zip, packed-clean install, VO-26 export)

OWNS: tests/gates/WP-007/leaf-wp-007.2.md, tests/gates/WP-007/evidence/**, docs/parts/WP-007/bor-results.md

Scope: on bor (E:\SkipTracerDev\repo, cmd.exe as WP-002 recorded, Node from PATH, Python only through .venv\Scripts\python.exe), the run of docs/parts/WP-007/bor-run.md: the real tools/build.ps1 with PapyrusCompiler, Archive2 and SF1Edit from bor's E:\SkipTracerDev\build.config.json (updated once with tools/build/config-update.mjs), two dev builds from the same commit, the refusal and the deliberate override build, the SF1Edit report on the override plugin, a local test tag built once into E:\SkipTracerDev\dist (the tag is never pushed; release tags are the orchestrator's), the packed-clean install of that stored zip into a recreated SkTr-fresh with one game session (tests/gates/WP-007/bor/wp007_fresh.py; the WP-005 harness gives the home ship and quits the game), and the VO-26 SF1Edit INFO export with the voice listing of the game's voice archives. Captured outputs come from tools/gates/wp-007/capture.mjs (last line EXIT=<code>). Each gate's description starts with its window class: "(windowless)" runs from a shell while Stephen uses the PC; "(PC free)" needs evidence from a session that opens SF1Edit or the game, which runs only after Stephen says "PC free" (the CHECK itself only reads evidence files). The WP-007 block and the clause-to-gate map are in .unlazy/m0/gates/leaf-wp-007.1.md and tests/gates/WP-007/wp-007-block.md. No manual gates.

- [ ] B0: (windowless) this ledger passes strict lint with no error and no warning
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-007/leaf-wp-007.2.md
  EXPECT: LEDGER LINT OK manual=0

- [ ] B1: (windowless) bor's build config E:\SkipTracerDev\build.config.json holds every key tools/build.ps1 reads (python, esmFrom and harvestManifest added by config-update.mjs), no -release or -final argument, every path under E:\SkipTracerDev (bor-run A1)
  CHECK: node tools/gates/wp-007/check-build-config.mjs E:\SkipTracerDev\build.config.json tools/build.ps1
  EXPECT: BUILD CONFIG OK

- [ ] B2: (windowless) the Node BA2 reader the read-back and the package lint use reads every SFBGS003*.ba2 of the game (known version, GNRL or DX10, a name table), the bor confirmation of tools/build/ba2.mjs's format assumption (bor-run A2)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs vanilla-ba2 --data "E:\SkipTracerDev\Stock Game\Data"
  EXPECT: VANILLA BA2 OK archives=[1-9]

- [ ] B3: (windowless) build.ps1 -Release on bor stops with exit 3 before anything is compiled (P-01; bor-run A3)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs exit tests/gates/WP-007/evidence/build-refusal.txt --code 3 --expect refused
  EXPECT: EXIT OK code=3

- [ ] B4: (windowless) a dev build from a clean checkout with the real PapyrusCompiler and Archive2 (-SkipXEdit) runs every step and ends BUILD OK: generator ESM, input hashes, compile without -release or -final, Node header check, lint, closure, debug records gate, staging lint, asset closures, Archive2 with read-back, package lint and manifest (bor-run A4)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs build-log tests/gates/WP-007/evidence/build-dev1.txt
  EXPECT: BUILD LOG OK version=dev-[0-9a-f]{7}

- [ ] B5: (windowless) the generator is deterministic on bor: a second dev build of the same commit gives the same SkipTracer.esm SHA-256 as the first, equal to plugin/SkipTracer.esm.sha256 (bor-run A4, A5)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs determinism tests/gates/WP-007/evidence/build-summary-dev1.json tests/gates/WP-007/evidence/build-summary-dev2.json --record plugin/SkipTracer.esm.sha256
  EXPECT: GENERATOR DETERMINISTIC sha256=

- [ ] B6: (windowless) acceptance "the build fails on purpose when a test record overrides a vanilla record": a build of SkipTracer.esm with one copied Starfield.esm GLOB record (prepare-override.mjs; esmFrom folder, its own harvest manifest) stops with exit 6 at the Node header check, which names the override (bor-run A6)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs override-build tests/gates/WP-007/evidence/build-override.txt
  EXPECT: OVERRIDE BUILD STOPPED code=6

- [ ] B7: (PC free) the SF1Edit report gate also fails on that override: sktr_xedit.py --gate on SkTr_Proto_WP007.esm (the same bytes, in the MO2 mod SkTr-Proto-WP007, on for this run only) exits 8 and the report counts OVERRIDES of 1 or more (bor-run B1)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs xedit-override tests/gates/WP-007/evidence/xedit-override-run.txt tests/gates/WP-007/evidence/xedit-override-report.txt --file SkTr_Proto_WP007.esm
  EXPECT: XEDIT OVERRIDE SEEN overrides=[1-9]

- [ ] B8: (PC free) acceptance "from a clean checkout one command produces the zip": build.ps1 -Tag wp007-build-test-1 (a git worktree of the tag) runs every step including the SF1Edit report gate (REPORT LINE OK) and writes the zip into E:\SkipTracerDev\dist\wp007-build-test-1 (bor-run B2)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs build-log tests/gates/WP-007/evidence/build-tag.txt --tag wp007-build-test-1 --xedit
  EXPECT: BUILD LOG OK version=wp007-build-test-1

- [ ] B9: (windowless) every Archive2 call of the tag build was PC only: -create= a .ba2, -root=, -format=General or DDS, -compression=Default or None (D205; bor-run B3)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs archive2-commands tests/gates/WP-007/evidence/archive2-commands.txt
  EXPECT: ARCHIVE2 COMMANDS OK lines=[1-9]

- [ ] B10: (windowless) the stored zip in the dist folder has the name and SHA-256 its build-summary.json records and holds only the plugin and its BA2s (TP-13; bor-run B3)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs zip E:\SkipTracerDev\dist\wp007-build-test-1\SkipTracer-wp007-build-test-1.zip --summary tests/gates/WP-007/evidence/build-summary-tag.json
  EXPECT: STORED ZIP OK entries=[2-9]

- [ ] B11: (windowless) a second build of the same tag stops with exit 9 before any step and leaves the stored zip as it was (tag-once rule, TP-13; bor-run B3)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs tag-once tests/gates/WP-007/evidence/build-tag-again.txt --tag wp007-build-test-1
  EXPECT: TAG ONCE OK

- [ ] B12: (windowless) SkTr-fresh is recreated from SkTr-vanilla with no dev mod, an empty overwrite and a StarfieldCustom.ini of only the three [Papyrus] lines, and the stored tagged zip (hash equal to its build-summary.json) is installed through tools/pc/sktr_mo2.py with every plugin of the zip active (plan/03 section 6.6; bor-run B4)
  CHECK: node tools/gates/wp-007/check-fresh.mjs tests/gates/WP-007/evidence/fresh --only profile
  EXPECT: FRESH PROFILE OK

- [ ] B13: (PC free) acceptance "the zip installed through MO2 loads with no errors": one game session in SkTr-fresh (coc start, WP-005 harness for the home ship) quits by itself after DONE with core-ready PASS and no FAIL, one [Core] init line per section 2.10 quest from the packed scripts, no missing-master, archive or SkTr script error, lists restored and overwrite empty (bor-run B5)
  CHECK: node tools/gates/wp-007/check-fresh.mjs tests/gates/WP-007/evidence/fresh
  EXPECT: FRESH INSTALL OK

- [ ] B14: (windowless) the console-safety lint passes the real scripts/Source on bor (Windows paths; bor-run A7)
  CHECK: node tools/gates/wp-007/check-lint.mjs --real scripts/Source
  EXPECT: LINT REAL OK

- [ ] B15: (PC free) VO-26: the read-only SF1Edit export of the reused vanilla INFOs (tools/xedit/SkTr_InfoExport.pas) and the voice listing of the game's voice archives pass the voice reference-integrity check for every WHOLE and PLAYER row of docs/dialogue-index.csv; the first run writes the baseline hashes the patch-watch row PW-VO26 compares against (bor-run B6)
  CHECK: node tools/build/voice-integrity.mjs --export tests/gates/WP-007/evidence/SkTr_InfoExport.txt --voices tests/gates/WP-007/evidence/voices-used.txt --baseline tests/gates/WP-007/evidence/vo26-baseline.json
  EXPECT: VOICE INTEGRITY OK rows=392

- [ ] B16: (windowless) after every run: MO2 overwrite is empty and no profile enables the mod SkTr-Proto-WP007 or the plugin SkTr_Proto_WP007.esm (bor-run B7)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs hygiene --dev-root E:\SkipTracerDev
  EXPECT: HYGIENE OK profiles=[1-9]

- [ ] B17: (windowless) the Python suites WP-007 touches pass on bor through the venv: tools/records, tools/pc, the WP-005 run driver, the WP-007 fresh-install runner and the PE-6 tests (bor-run A6)
  CHECK: node tools/gates/wp-007/run-py-tests.mjs
  EXPECT: PY TESTS OK records=[0-9]+ pc=[0-9]+ wp005=[0-9]+ wp007=[0-9]+ pe6=[0-9]+

- [ ] B18: (windowless) PE-6 on bor: sktr_records.py header through the venv refuses a one-master and a no-master plugin with E_MASTERS_EXACT and accepts the exact pair (bor-run A6)
  CHECK: node tools/gates/wp-007/check-records-header.mjs
  EXPECT: RECORDS HEADER EXACT OK
