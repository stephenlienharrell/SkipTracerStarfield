# Gates: leaf-fix-b21.1 WP-006 fixes from the bor run of 2026-12-20 (re-encode check, navmesh-aware build, ledger-safe gate-check wrappers, stale archives, test-count floors, venv Python)

OWNS: tools/records/recordslib/esp.py, tools/records/tests/test_navm_reencode.py, tools/build.ps1, tools/build.config.example.json, tools/gates/wp-007/run-build-fake.mjs, tools/gates/wp-007/fake/fake-generator.mjs, tools/gates/wp-007/check-release-gate.mjs, tools/gates/common/**, tools/gates/wp-006/b21/**, tools/gates/wp-006/gate-check-redacted.mjs, tools/gates/wp-006/run-py-tests.mjs, tools/gates/wp-200/redact-gate-check.mjs, tools/gates/wp-021/gate-check-redacted.mjs, tests/gates/WP-006/bor/wp006_runs.py, tests/gates/WP-006/bor/test_wp006_runs.py, tests/gates/WP-006/leaf-wp-006.1.md, tests/gates/WP-044/leaf-wp-044.1.md, tests/gates/WP-006/leaf-fix-b21.1.md, tests/gates/WP-006/fixtures/b21/**, tests/gates/WP-006/evidence/b21/**, docs/parts/WP-006/**, docs/parts/WP-200/bor-run.md, docs/parts/WP-206/bor-run.md, docs/parts/WP-044/bor-run.md, docs/parts/WP-021/bor-run.md

Scope: fix the six findings of the bor integration run (docs/parts/WP-006/integration-bor.md, commit fc12f55; evidence tests/gates/WP-006/evidence/integration/): (1) the E_REENCODE false positive on CK navmesh geometry, (2) build.ps1 rebuilding the plugin without the CK navmesh, (3) gate-check --approve on bor rewriting committed ledgers, (4) a stale "SkipTracer - Main.ba2" left by wp006_runs.py deploy, (5) WP-006 G22 pinning the Python test count, (6) gates calling a bare python on bor; then re-run the 006.1 and 044.1 cloud ledgers (ALL MET).

Finding -> gate: (1) -> G1 (synthetic NAVM blob passes; the fixture reproduces the bor bytes), G1c (true unre-encoded FormIDs still flagged: NVNM parent cell and world, an unknown NVNM layout, a non-NAVM field, an XXXX-sized NVNM); (2) -> G2 (build.ps1 passes navmeshFrom/navmeshBlock to the generator, the note when the lock reserves navmeshes and none is given), G2c (missing navmesh file, missing block, navmesh with folder mode are refused), G3 (the example config with the new keys passes the WP-007 config check); (3) -> G4 (all three bor wrappers leave the committed ledger byte-identical and still report met/unmet), G4c (gate-check run directly on the same fixture rewrites it: the fixture catches the bug), G5/G5c (run sheets say so; checked with a bad-sheet control); (4) -> G6 (deploy removes only our plugin's archives), G6c (the deploy as committed at a68793d leaves the stale archive: the test catches it); (5) -> G7 (floors and an independent collection count), G7c (a floor above the count, a broken suite and an empty suite are flagged); (6) -> G8 (resolver: venv first, never a bare python on Windows), G8c (fixture: a PATH whose python3 is a Store-alias stand-in is not used), G9 (no bare python in the 006.1/044.1 CHECKs or the release-gate script), G9c (control fixtures flagged); re-runs -> G10 (006.1 and 044.1 cloud gate-check output ALL MET, gate counts from the ledgers), G10c (an UNMET output is flagged); hygiene -> G11, G11c, G12.

- [x] G0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-fix-b21.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=e802db47202e50eb9db18beb8f00baff2a43c538d1207f1fedf29bc2a64d3488; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G1: check_reencode passes a synthetic medium-master pair whose compressed NAVM carries NVNM geometry holding the full-style bytes of an own FormID (01000B00, own KYWD 000B00) at a non-FormID offset, with the pathing-cell parent re-encoded; the fixture is shown to reproduce the bor case (the old any-offset scan flags it); NVNM inside XXXX and a cell parent in a world are handled; the existing re-encode tests (test_fid) still pass
  CHECK: node tools/gates/wp-006/b21/check-navm-reencode.mjs --part pass
  EXPECT: NAVM REENCODE PASS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=a9c507963660d7350a3c6c1c45ed8cbaede46a71d8e28a301733cf95fd606bd3; exit=0; EXPECT=matched; output-sha256=a47565523e813d2abb0ff07560b79d39f45b26887e61d92b51621a305f63e55d; output-bytes=35; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G1c: positive controls: the same checker still raises E_REENCODE for a true unre-encoded FormID: the NVNM parent cell left at 01xxxxxx, the NVNM parent world left at 01xxxxxx, an NVNM without the PathingCell magic (scanned whole, fail closed), a QUST field left at 01xxxxxx next to the NAVM, and a parent left full inside an XXXX-sized NVNM
  CHECK: node tools/gates/wp-006/b21/check-navm-reencode.mjs --part controls
  EXPECT: NAVM REENCODE CONTROLS FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=27f070b9bf9c31fc5bbe2d812784dce80e10220e00eb2753bc89eaf82caa907c; exit=0; EXPECT=matched; output-sha256=acb06d5ea505816d16b0ee0b0a86b986cddc96b500e7b28e20e87b1980701125; output-bytes=43; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G2: build.ps1 (real script, PowerShell 7, fake tools, scratch clone) with esmFrom generator and navmeshFrom/navmeshBlock set passes "--navmesh-from <absolute path> --navmesh-block WP-006" to the records generator, resolves a repo-relative navmeshFrom against the repo, prints the NAVMESH line and builds; without navmeshFrom, while the lock reserves navmesh FormIDs, it prints the NAVMESH NOTE naming the reserved IDs
  CHECK: node tools/gates/wp-007/run-build-fake.mjs --navmesh
  EXPECT: BUILD FAKE NAVMESH OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=7dd7d5c4d16c7d08f3574904712536adab714a910ef15dd68c22f4e4510523a7; exit=0; EXPECT=matched; output-sha256=0776e8e703f626f41591195317ffd25466667eadcb9ca2eb7a063399af4aeef8; output-bytes=80; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G2c: positive controls: navmeshFrom naming a missing file (exit 2), navmeshFrom without navmeshBlock (exit 2) and navmeshFrom with esmFrom folder (exit 2) each stop the build before the generator runs
  CHECK: node tools/gates/wp-007/run-build-fake.mjs --navmesh-controls
  EXPECT: BUILD FAKE NAVMESH CONTROLS FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=d29e12cb3bc88b343b5191aca0d84183052167ed4a2b24bee6d8c3b08f7a072d; exit=0; EXPECT=matched; output-sha256=68f3740a27ebf7f21b0216d0130f2a2bd2d3500ec2ca3424f63161970c9e43b8; output-bytes=170; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G3: the example build config (with navmeshFrom and navmeshBlock) passes the WP-007 config check against build.ps1 (every key read, none unknown, paths under the dev root) and names the navmesh keys
  CHECK: node tools/gates/wp-007/check-build-config.mjs tools/build.config.example.json tools/build.ps1 && node tools/gates/wp-006/b21/check-config-keys.mjs
  EXPECT: CONFIG NAVMESH KEYS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=42b837f2d5d7afb27a03f9fafc11cea0d975e7d8e06388d8fb1f5d6408937d0f; exit=0; EXPECT=matched; output-sha256=8e831bc1e181a2b1bd8c246edf01b5ec6ea83b9935347bdf14bbe8747ccfe6e0; output-bytes=87; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G4: each bor-side redacting wrapper (wp-006/gate-check-redacted.mjs, wp-200/redact-gate-check.mjs, wp-021/gate-check-redacted.mjs) runs gate-check --reverify --approve on a fixture ledger (one passing gate, one failing gate, one cloud-met gate) and leaves the ledger file byte-identical (sha256 before = after), writes a redacted output file that shows the PASS and FAIL lines and the LEDGER UNCHANGED line and keeps gate-check's exit code; the same fixture named as a bor ledger (leaf-*.2.md, which the bor run sheets commit with its bor ticks) is replaced by the run's copy (LEDGER UPDATED), so the existing bor run sheets keep working; the five bor run sheets that use a wrapper still pass their own run-sheet checks
  CHECK: node tools/gates/wp-006/b21/check-wrapper-ledger.mjs
  EXPECT: WRAPPER LEDGER SAFE OK wrappers=3 runsheets=5
  EVIDENCE: automatic-evidence=v1; definition-sha256=fe73f0df4af3a06a5f694fdba06e78514a326e111d0e38800de280ddccb65dab; exit=0; EXPECT=matched; output-sha256=c18d68d1a2c24eb6485fafe7b2c71021a2c3f30639b09a0694f1174b4c1eea1c; output-bytes=46; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G4c: positive control: gate-check run directly (no wrapper) on a copy of the same fixture ledger rewrites it (the cloud-met gate un-ticked, an EVIDENCE line changed), so G4's fixture would catch the bor bug
  CHECK: node tools/gates/wp-006/b21/check-wrapper-ledger.mjs --control
  EXPECT: DIRECT GATE-CHECK REWRITES LEDGER (CONTROL FLAGGED)
  EVIDENCE: automatic-evidence=v1; definition-sha256=175404f96521e023dc93665844565fa3a12b391f796c7b055f0553f03691ee96; exit=0; EXPECT=matched; output-sha256=407325ea567bb5b8da27eab286fa1e0a8aca73bb90355804214b458083d2665c; output-bytes=52; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G5: the bor run sheets of this fix (docs/parts/WP-006/b21-fixes.md and the updated docs/parts/WP-006/integration-bor.md) run every Python through .venv\Scripts\python.exe, every gate-check through a redacting wrapper, state that the wrapper never modifies the committed ledger, and give the navmesh-aware build.ps1 config (navmeshFrom) before the build step
  CHECK: node tools/gates/wp-006/b21/check-runsheet.mjs
  EXPECT: B21 RUNSHEET OK sheets=2
  EVIDENCE: automatic-evidence=v1; definition-sha256=b6b57a50a44ff79217872f9cfa984c06be4c80fb9bb41e57119189b558e647a3; exit=0; EXPECT=matched; output-sha256=b66b4f26070c88de3d4894a4c11a2c8053ab2fc61a22f5e009e93a4c721f5647; output-bytes=25; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G5c: positive control: a bad sheet (bare python, a direct gate-check.mjs line, no ledger-safety sentence, build.ps1 with no navmesh config step) is flagged on each rule
  CHECK: node tools/gates/wp-006/b21/check-runsheet.mjs --sheet tests/gates/WP-006/fixtures/b21/bad-run-sheet.md --must-flag E_PYTHON,E_GATECHECK,E_LEDGER_SAFE,E_NAVMESH
  EXPECT: B21 RUNSHEET CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=f4bbfe726ea9e0794e03da4109ceeddbab6de090d9c2312265bd3813c01eebb0; exit=0; EXPECT=matched; output-sha256=7c46f9e45f7e7f5d34a8d9ade0f7975b6d1de82f1ecda921a718ee8185c56d86; output-bytes=644; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G6: wp006_runs.py deploy removes every "SkipTracer - *.ba2" of our own plugin from SkipTracer-work (case-insensitive), keeps other mods' archives and unrelated files, lists the removed archives in deploy.json, and the WP-006 runner tests pass
  CHECK: node tools/gates/wp-006/b21/check-deploy-archives.mjs
  EXPECT: DEPLOY ARCHIVES OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=d226efa27a0ace3b5a9ecb9f023bb2e199fdeab296473be8f12ce7a1afd444b1; exit=0; EXPECT=matched; output-sha256=52cbe5f3ecf5c5f342fc97a5318d22d342cc40fa80c6f9058604056b38cc17d3; output-bytes=32; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G6c: positive control: the same deploy test run against wp006_runs.py as merged at a68793d fails (the stale archive is left)
  CHECK: node tools/gates/wp-006/b21/check-deploy-archives.mjs --control
  EXPECT: DEPLOY ARCHIVES CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=2067d65deb6a9d87306be3a4446d9f022ee010f7c5feff7dfb93a11237fac324; exit=0; EXPECT=matched; output-sha256=7f95cbe6ec308e392dd088550767042306d1620d243237ebe6df556103736b35; output-bytes=32; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G7: the WP-006 Python suites pass with the number of tests run equal to an independently collected count (a separate discovery process listing test ids) and at least the floors measured 2026-12-20 (records 153, pc 123, wp005 17, wp006 12), so a wave-2 branch that adds tests keeps the gate met
  CHECK: node tools/gates/wp-006/run-py-tests.mjs
  EXPECT: PY TESTS OK floors=records>=153,pc>=123,wp005>=17,wp006>=12 ran=collected
  EVIDENCE: automatic-evidence=v1; definition-sha256=ea87e1e31ff5c9754402ff58c175226e7ee653fa18d461e05fe600d963eb3066; exit=0; EXPECT=matched; output-sha256=76fa6bd91a2941afaedaf6a4c2575f682b43edc9b566aff5aaf61b9a2d92c519; output-bytes=151; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G7c: positive controls: a floor one above the measured records count, a suite with a module that fails to import and an empty suite are each flagged
  CHECK: node tools/gates/wp-006/run-py-tests.mjs --control
  EXPECT: PY TESTS CONTROL FLAGGED E_FLOOR,E_SUITE,E_EMPTY
  EVIDENCE: automatic-evidence=v1; definition-sha256=f6b0bcd553c4a5e61da1e85f737cd0b508c291f1fd51314a5c6c001b7e47eecd; exit=0; EXPECT=matched; output-sha256=afda5ad0934fc0b751dc38a400787bbdfe9a067b5b53c72ad3447b7bc0659bab; output-bytes=49; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G8: the Python resolver (tools/gates/common/python.mjs) picks SKTR_PYTHON, else the repo venv (.venv\Scripts\python.exe on Windows, .venv/bin/python elsewhere), and on Windows never a bare python (E_NO_VENV); run-python.mjs in a scratch repo with a venv runs the venv interpreter even when PATH starts with a folder whose python3 is a Store-alias stand-in
  CHECK: node tools/gates/common/check-python-resolver.mjs
  EXPECT: PYTHON RESOLVER OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=a85e2afdfb09a09fabc9933a0579b7e423ac6baf559414b552ded58eaf1f387d; exit=0; EXPECT=matched; output-sha256=9ee9588914515f2f757a71c9937185de35425b6ccf4620f60b1a7e71e7146401; output-bytes=19; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G8c: positive control: the same scratch repo without a venv falls through to the PATH python3 stand-in of the Store alias (non-zero exit, "Python was not found"), which the fixture detects; a Windows resolve with no venv throws E_NO_VENV instead of returning python
  CHECK: node tools/gates/common/check-python-resolver.mjs --control
  EXPECT: PYTHON RESOLVER CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=830500bc0f0d0c72a3e4908f986baa323265091c41afb8807b552de92f75cf28; exit=0; EXPECT=matched; output-sha256=f7440789089db4321cc5daaa31edc22562fcfd2e2f9c7cb61681ce67389cc5d4; output-bytes=32; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G9: no CHECK of leaf-wp-006.1, leaf-wp-044.1 or this ledger starts a bare python/python3/py, and the gate scripts those CHECKs run for Python (check-release-gate.mjs, run-py-tests.mjs, the b21 checkers) use the resolver
  CHECK: node tools/gates/wp-006/b21/check-bare-python.mjs
  EXPECT: NO BARE PYTHON ledgers=3
  EVIDENCE: automatic-evidence=v1; definition-sha256=155600d5bcc33a0c99eb8a4d2878f38063303aa46a67c22d10a520cd29861095; exit=0; EXPECT=matched; output-sha256=108a6973a9a61f894ea7e66c3b3488c01173ad14f3f4836a2332c824810f7e5b; output-bytes=25; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G9c: positive control: a fixture ledger whose CHECK starts with python3 and a fixture script that spawns "python3" are flagged
  CHECK: node tools/gates/wp-006/b21/check-bare-python.mjs --ledgers tests/gates/WP-006/fixtures/b21/bare-python-ledger.md --scripts tests/gates/WP-006/fixtures/b21/bare-python-script.mjs.txt --must-flag E_LEDGER,E_SCRIPT
  EXPECT: BARE PYTHON CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=5387b7e274aa88ce81221b4dfd0b90751f6281ae69e9511212eaa7cbf2de320f; exit=0; EXPECT=matched; output-sha256=c99fa68862787ccc6807d32b631bcc100162325eff61e5c6482637643ed4c5cb; output-bytes=373; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G10: the 006.1 and 044.1 cloud ledgers re-run after these fixes (gate-check --reverify --approve, output through the redacting wrapper into tests/gates/WP-006/evidence/b21/) end ALL MET with the gate count of each committed ledger, and every gate in the committed copies is ticked with automatic evidence
  CHECK: node tools/gates/wp-006/b21/check-rerun.mjs
  EXPECT: RERUN ALL MET ledgers=2
  EVIDENCE: automatic-evidence=v1; definition-sha256=e2895df1d32b6847d88502d84649ed35af80aab0f9a0f40c4dca8cd2785bfa64; exit=0; EXPECT=matched; output-sha256=f011d4436daab65bf6daaa0aff9ae37613eb4265f028e573b28c050049da2060; output-bytes=24; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G10c: positive control: a fixture gate-check output ending UNMET and one whose met count differs from the ledger's gate count are flagged
  CHECK: node tools/gates/wp-006/b21/check-rerun.mjs --control
  EXPECT: RERUN CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=c0a1dee74bb928ea71cdb927b2ec472cf85282da2b4bce7a62af9c44fc915231; exit=0; EXPECT=matched; output-sha256=2d5e16997551d183700461a068f781d656267db6b813f2b1f7f6715556f9bbdb; output-bytes=22; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G11: public-repo hygiene on every file this leaf writes: no banned word, no binaries, no Windows user folder or e-mail address
  CHECK: node tools/gates/wp-005/check-banned-word.mjs --paths tools/gates/wp-006/b21,tools/gates/common,tests/gates/WP-006/fixtures/b21,tests/gates/WP-006/evidence/b21,docs/parts/WP-006,tools/records/recordslib/esp.py,tools/records/tests/test_navm_reencode.py,tools/build.ps1,tools/build.config.example.json,tests/gates/WP-006/leaf-fix-b21.1.md && node tools/gates/wp-004/check-hygiene.mjs --paths tools/gates/wp-006/b21,tools/gates/common,tests/gates/WP-006/fixtures/b21,tests/gates/WP-006/evidence/b21,docs/parts/WP-006,tests/gates/WP-006/leaf-fix-b21.1.md
  EXPECT: WP004 HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=deedb905958e6d529228227c113171052e163dcad30dc4d5d31077eedb27f212; exit=0; EXPECT=matched; output-sha256=596069b6dfa704dd14a7a92a84e25c1b4ec8706cba169892ce31e8ae14d1f8ae; output-bytes=63; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G11c: positive control: the banned-word checker flags its control fixture
  CHECK: node tools/gates/wp-005/check-banned-word.mjs --control
  EXPECT: CONTROL FLAGGED BANNED WORD
  EVIDENCE: automatic-evidence=v1; definition-sha256=f415c940f9409b533b067cc7eedcd8c01a2b0080e87a1f1ff8b6c334e0f46d89; exit=0; EXPECT=matched; output-sha256=92faa647c5ad225d7cca81a0cf8e2489185a2fe6ce0ff0716547765b737dde75; output-bytes=28; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G12: the new and changed bor-side scripts are Windows-portable (no POSIX-only calls, explicit text encodings) and tracked in git
  CHECK: node tools/gates/wp-037/check-windows-portable.mjs tests/gates/WP-006/bor && node tools/gates/wp-005/check-tracked.mjs --paths tools/gates/wp-006/b21,tools/gates/common,tests/gates/WP-006/fixtures/b21,tools/records/tests/test_navm_reencode.py
  EXPECT: TRACKED OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=85b2b6638fa965ae6a42837231643f3b2a6088b196e644da924616e8dc187b5d; exit=0; EXPECT=matched; output-sha256=ba20b816b35945c51bcbb5f60aad92c1210bef768f734e726541513caf4b667d; output-bytes=37; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries
