# Gates: leaf-wp-200.2 CK compiler comparison on bor (PC shell only, windowless)

OWNS: tests/gates/WP-200/leaf-wp-200.2.md, tests/gates/WP-200/evidence/**, docs/parts/WP-200/answer.md

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo (the shell WP-002 recorded), run the Creation Kit's command-line compiler PapyrusCompiler.exe (a console program; no CK window, no MO2, no game) on the 20 WP-200 samples and the probes one by one through tools/gates/wp-200/ck-run.mjs, without -release or -final, with the flags file and vanilla sources from E:\SkipTracerDev\build.config.json; record the CK result list and logs; compare with the cloud result list committed by leaf-wp-200.1; record the WP-200 answer and branch. Run sheet: docs/parts/WP-200/bor-run.md. Re-verified in the cloud 2026-12-11 after the checker patch and the compare-rule change (lowest error line), against the committed bor evidence: C0-C2 and C4-C6 re-run in the cloud; C3 keeps its bor evidence (it reads E:\SkipTracerDev\build.config.json and the CK vanilla folder, which exist only on bor; its inputs did not change). Drafted by leaf-wp-200.1 (cloud) 2026-12-11; the orchestrator reviews it before the batch.

WP-200 acceptance -> gate: the checker's result on each of the 20 samples equals the CK compiler's (runnable on evidence files: both result lists) -> C5; the answer and branch are recorded with evidence (verify-package rule, MASTER-PLAN 1.1: a well-evidenced No meets it) -> C6; the branch in MASTER-PLAN 1.1 -> node (orchestrator, manual). Same headers on both sides -> C3; the run is the pinned CK compiler, no -release/-final, every sample compiled -> C4; the helpers and the compare work on Windows -> C1, C2.

- [x] C0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-200/leaf-wp-200.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=22f0bba1df9acc33375d1d0308ac13f3bfbaac88a32be42c775207f29e509217; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] C1: the checker's helpers (script names, namespace roots with Windows paths, CK and Caprica diagnostic parsing, result lists) pass their unit tests on bor
  CHECK: node tools/papyrus-check/test/run-tests.mjs
  EXPECT: PAPYRUS CHECK TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=67d3e26fe1e387b4a8b0b926717004e9235ba2bb8caee635e32c46394e7fec13; exit=0; EXPECT=matched; output-sha256=61e9a49ee95a6c3c0816ebbfba68348d423d0284d48f75a774cab94cef70e31d; output-bytes=32; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] C2: the compare flags the mismatch fixture on bor (positive control for C5: one verdict and one line differ)
  CHECK: node tools/gates/wp-200/compare.mjs --cloud tests/gates/WP-200/results/cloud.csv --ck tests/gates/WP-200/fixtures/ck-mismatch.csv --must-flag 2
  EXPECT: CONTROL FLAGGED MISMATCH
  EVIDENCE: automatic-evidence=v1; definition-sha256=466912f0fa3e4e59b979dec6f44e60521d052d5d00578f1a49a318e005f5dcd4; exit=0; EXPECT=matched; output-sha256=cfd5466d0d45f88016686f2eb8fa2fc8a682e22fefbc37b9d57cb727ebc591bc; output-bytes=2410; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] C3: the vanilla sources the CK compiles against on bor (vanillaSourceDirs[0] of the build config) equal the mirror the cloud uses, for every key script the samples import (normalised SHA-256)
  CHECK: node tools/gates/wp-200/vanilla-headers.mjs --config E:/SkipTracerDev/build.config.json
  EXPECT: VANILLA HEADERS MATCH
  EVIDENCE: automatic-evidence=v1; definition-sha256=ca8cbd976ea55af11fef6d6cccdd1e0262a2595d2229f6b4704e6d0804686575; exit=0; EXPECT=matched; output-sha256=c15614b0eb20a9704796907b19a99b03c48a9ed89e9ca2c2952b5c1da5d6d252; output-bytes=70; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] C4: the CK run's evidence is complete: compiler PapyrusCompiler.exe version 4.7.0.5 with its SHA-256, one log per sample and probe with its command line (script, -f=, -i=, never -release or -final), and a PASS or FAIL row for each in tests/gates/WP-200/evidence/ck-results.csv that is exactly what its log says (re-derived with ck-run.mjs --from-logs when the compare rule changed on 2026-12-11)
  CHECK: node tools/gates/wp-200/check-ck-evidence.mjs
  EXPECT: CK EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=eb7912d23db1a3531d8088c552bbae9c97457e2be7dd633f5e92e5b4e17d982b; exit=0; EXPECT=matched; output-sha256=d928544c97362823f3e96f9d2e912551e18ebd1f89c83e48eee9657f5b42d4dc; output-bytes=23; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] C5: WP-200 acceptance: the cloud checker's result on each of the 20 samples equals the CK compiler's (same verdict; for a failure the same lowest error line: both compilers print errors in pass order, not by line, see docs/parts/WP-200/toolchain.md "Compare rule")
  CHECK: node tools/gates/wp-200/compare.mjs --cloud tests/gates/WP-200/results/cloud.csv --ck tests/gates/WP-200/evidence/ck-results.csv
  EXPECT: RESULTS MATCH samples=20
  EVIDENCE: automatic-evidence=v1; definition-sha256=95fe0fa832d29422a3d11115617dc63e3b4b04671342acdc2569fc749802aa39; exit=0; EXPECT=matched; output-sha256=0740d0d63c39236c604bcb6288bb514f0a61de155a05ac0cc57bfcd32630b411; output-bytes=2485; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] C6: the WP-200 answer (Yes or No) and its branch are recorded in docs/parts/WP-200/answer.md from the two lists, with every per-sample line and the probe lines
  CHECK: node tools/gates/wp-200/record-answer.mjs --cloud tests/gates/WP-200/results/cloud.csv --ck tests/gates/WP-200/evidence/ck-results.csv
  EXPECT: ANSWER RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=6fea75b2e93144318df3a37b8be5fa46e7677ee3a7652f7bd668371b2a8aea95; exit=0; EXPECT=matched; output-sha256=b819bc6a74f5a22de0afca6306f32b27b13d9cbcfeb7ee18e5ad66e819c4797e; output-bytes=34; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries
