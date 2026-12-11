# Gates: leaf-wp-200.2 CK compiler comparison on bor (PC shell only, windowless)

OWNS: tests/gates/WP-200/leaf-wp-200.2.md, tests/gates/WP-200/evidence/**, docs/parts/WP-200/answer.md

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo (the shell WP-002 recorded), run the Creation Kit's command-line compiler PapyrusCompiler.exe (a console program; no CK window, no MO2, no game) on the 20 WP-200 samples and the probes one by one through tools/gates/wp-200/ck-run.mjs, without -release or -final, with the flags file and vanilla sources from E:\SkipTracerDev\build.config.json; record the CK result list and logs; compare with the cloud result list committed by leaf-wp-200.1; record the WP-200 answer and branch. Run sheet: docs/parts/WP-200/bor-run.md. Drafted by leaf-wp-200.1 (cloud) 2026-12-11; the orchestrator reviews it before the batch.

WP-200 acceptance -> gate: the checker's result on each of the 20 samples equals the CK compiler's (runnable on evidence files: both result lists) -> C5; the answer and branch are recorded with evidence (verify-package rule, MASTER-PLAN 1.1: a well-evidenced No meets it) -> C6; the branch in MASTER-PLAN 1.1 -> node (orchestrator, manual). Same headers on both sides -> C3; the run is the pinned CK compiler, no -release/-final, every sample compiled -> C4; the helpers and the compare work on Windows -> C1, C2.

- [ ] C0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-200/leaf-wp-200.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: pending

- [ ] C1: the checker's helpers (script names, namespace roots with Windows paths, CK and Caprica diagnostic parsing, result lists) pass their unit tests on bor
  CHECK: node tools/papyrus-check/test/run-tests.mjs
  EXPECT: PAPYRUS CHECK TESTS OK
  EVIDENCE: pending

- [ ] C2: the compare flags the mismatch fixture on bor (positive control for C5: one verdict and one line differ)
  CHECK: node tools/gates/wp-200/compare.mjs --cloud tests/gates/WP-200/results/cloud.csv --ck tests/gates/WP-200/fixtures/ck-mismatch.csv --must-flag 2
  EXPECT: CONTROL FLAGGED MISMATCH
  EVIDENCE: pending

- [ ] C3: the vanilla sources the CK compiles against on bor (vanillaSourceDirs[0] of the build config) equal the mirror the cloud uses, for every key script the samples import (normalised SHA-256)
  CHECK: node tools/gates/wp-200/vanilla-headers.mjs --config E:/SkipTracerDev/build.config.json
  EXPECT: VANILLA HEADERS MATCH
  EVIDENCE: pending

- [ ] C4: the CK run's evidence is complete: compiler PapyrusCompiler.exe version 4.7.0.5 with its SHA-256, one log per sample and probe with its command line (script, -f=, -i=, never -release or -final), and a PASS or FAIL row for each in tests/gates/WP-200/evidence/ck-results.csv
  CHECK: node tools/gates/wp-200/check-ck-evidence.mjs
  EXPECT: CK EVIDENCE OK
  EVIDENCE: pending

- [ ] C5: WP-200 acceptance: the cloud checker's result on each of the 20 samples equals the CK compiler's (same verdict; for a failure the same first error line)
  CHECK: node tools/gates/wp-200/compare.mjs --cloud tests/gates/WP-200/results/cloud.csv --ck tests/gates/WP-200/evidence/ck-results.csv
  EXPECT: RESULTS MATCH samples=20
  EVIDENCE: pending

- [ ] C6: the WP-200 answer (Yes or No) and its branch are recorded in docs/parts/WP-200/answer.md from the two lists, with every per-sample line and the probe lines
  CHECK: node tools/gates/wp-200/record-answer.mjs --cloud tests/gates/WP-200/results/cloud.csv --ck tests/gates/WP-200/evidence/ck-results.csv
  EXPECT: ANSWER RECORDED
  EVIDENCE: pending
