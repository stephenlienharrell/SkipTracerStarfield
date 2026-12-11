# Gates: leaf-wp-006.1 WP-006 Test cell, holding cell, debug terminal (cloud: debug scripts, records as code, generator cells, harness, bor runbook)

OWNS: tests/gates/WP-006/**, tools/gates/wp-006/**, docs/parts/WP-006/**, scripts/Source/SkTr/Debug.psc, scripts/Source/SkTr/Log.psc, scripts/Source/SkTr/Test/**, scripts/Source/Fragments/Quests/QF_SkTr_DebugCmd_00000A1A.psc, plugin/records/wp006-debug.yaml, plugin/records/wp006-cells.json, plugin/records/core.yaml, plugin/records/formids.lock.json, tools/records/**, tools/pc/sktr_log.py, tools/pc/tests/test_sktr_log.py, tools/gates/wp-005/check-spec.mjs, tools/gates/wp-005/check-own-index.mjs, tools/gates/wp-005/check-runbook.mjs, docs/parts/WP-005/engine-calls.md, tests/scenarios/**, tests/gates/WP-141/records/fixtures/**

Scope: every WP-006 clause (block copied whole in tests/gates/WP-006/wp-006-block.md; plan/03 section 8.1 in plan03-8.1-snapshot.md; FormID block 000A00-000AFF in SkipTracer.esm, set in tools/records/records.config.json) that can be decided in the cloud, plus the bor ledger tests/gates/WP-006/leaf-wp-006.2.md and its runbook docs/parts/WP-006/bor-run.md. Clause map: Outputs "SkTr_TestCell, SkTr_HoldingCell (navmeshed)" G14, G15, G16, G17, G20 (cloud) and B5-B8, B14-B16 (bor); "debug terminal with placeholder actions" and acceptance "terminal pages open and each action logs" G7 (cloud), B34 (bor); "tests/ scenario stubs" G28; "SkTr:Debug.Run, SkTr_G_DbgArg*, stage table for the cheat sheet" G7, G18; acceptance "coc SkTr_TestCell works" B19; "holding cell unreachable without console" G14, B17, B20; "cgf SkTr:Debug.Run runs each verb ... same code path as the terminal" G7, B24, B35; "the fallback works" and "SkTr_DebugCmd ... repeat-stage setting" G18, B27, B36; "dbg mark" B25, G11; "dbg dump ... diff-state, malformed control" G8, G9, G10, B26; "debug mode 0 refuses; no player-reachable caller" G12, G13, B13, B22; "dbg seq ... 50 steps" B28, G11; "dbg audit, separate script" G18, B29; "dbg say" B33 (carried), "dbg dump-refs" B30; FH-9 "Run is not latent" G5, G6, B28. Records are code (MASTER-PLAN section 2.2): the generator now writes our interior cells, their placed refs, a terminal copied from a vanilla base and the navmesh a CK session adds (G20, G21; the C# side B1 on bor). No ref goes into a vanilla cell and the plugin overrides nothing (D26: planner, G14, B16). Console-safe UI: G4. Nothing here starts SF1Edit, the CK or the game. Manual gates: none.

- [x] G0: this ledger passes strict lint with no error and no warning
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-006/leaf-wp-006.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=d4f6560970f96b9df0dd88030993b0d345bed447b768e8be6be7dff87c28966d; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G1: the bor ledger leaf-wp-006.2 passes strict lint with no error and no warning except the manual-gate warning of B33 (dbg say, carried)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-006/leaf-wp-006.2.md --manual B33
  EXPECT: LEDGER LINT OK manual=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=4903be1c3b076c619efed4a352f736da62b4e1bb176692aec42b6452264a80d8; exit=0; EXPECT=matched; output-sha256=955236fc6942146a3d7021742c91b255e69ea67ba9964a04629acb9a7d59a7bd; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G2: the static Papyrus lint passes on every source WP-006 writes or changes (SkTr:Debug, SkTr:Log, SkTr:Test:*, the generated SkTr_DebugCmd fragment) and on the rest of scripts/Source
  CHECK: node tools/gates/wp-005/lint-papyrus.mjs scripts/Source/SkTr scripts/Source/Fragments
  EXPECT: PAPYRUS LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=cf08ffee74fd1e4d29d0802e94fbe684544ba78190770b724c47a5e93be64c81; exit=0; EXPECT=matched; output-sha256=f3dcc6953212b9a3b746636ba98a280dee399bdb40af07471743950558b45103; output-bytes=33; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G3: the same lint flags a fixture folder that breaks each rule once (positive control for G2)
  CHECK: node tools/gates/wp-005/lint-papyrus.mjs tests/gates/WP-005/fixtures/lint-bad --must-flag-all
  EXPECT: CONTROL FLAGGED ALL RULES
  EVIDENCE: automatic-evidence=v1; definition-sha256=31c72a4cf8ccf8d585a2cf863b28500875b4b3bd5a3cb71be48cb2c91bd163d9; exit=0; EXPECT=matched; output-sha256=b2df3d0fa4a3780a1430fee626c69cb3a402e67f03f55096b07978aeb4d61d78; output-bytes=277; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G4: console-safe UI: no script under scripts/Source calls Debug.Notification or Debug.MessageBox, counted over the 19 scripts that now exist (the WP-005 control in tests/gates/WP-005/fixtures/notify-bad proves the scan)
  CHECK: node tools/gates/wp-005/check-no-notify.mjs
  EXPECT: NO NOTIFICATION OR MESSAGEBOX files=19
  EVIDENCE: automatic-evidence=v1; definition-sha256=ce68d3af88c4b6e30be92fcd107a88faeb6159fb40fc29ed515bad60b88ed5bc; exit=0; EXPECT=matched; output-sha256=a7a19e75f97c12d68fb2d9ea7d28af6e122b649b6f78d3fe8a163c1e2c815e48; output-bytes=39; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G5: FH-9: no global function reachable from cgf (SkTr:Debug and SkTr:Test:*) calls Utility.Wait or another latent function, directly or through a call chain
  CHECK: node tools/gates/wp-006/check-fh9.mjs
  EXPECT: FH9 NO LATENT CALL IN CGF GLOBALS
  EVIDENCE: automatic-evidence=v1; definition-sha256=8879feccd509f7b9924304bf81cb543a55609cf04fe98719356939d2f02f1aa3; exit=0; EXPECT=matched; output-sha256=e62d95ffa2c162158bb9a3c56b1489a2cfa613169e0105132657f782c8080599; output-bytes=81; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G6: the FH-9 scan flags a fixture with two globals that wait, one directly and one through a helper (positive control for G5)
  CHECK: node tools/gates/wp-006/check-fh9.mjs tests/gates/WP-006/fixtures/fh9-bad --must-flag 2
  EXPECT: CONTROL FLAGGED 2
  EVIDENCE: automatic-evidence=v1; definition-sha256=eb4bd9871d346288f48ce2a99eef6fab1a8fc3ad842318a126c81a12ce296b7f; exit=0; EXPECT=matched; output-sha256=4ec05f9df340d42623a2bf0ea62b18cc3c02844a838adc6c9eba5210f066161f; output-bytes=429; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G7: every verb of plan/03 section 8.1 has a dispatch branch, a cheat-sheet row with its log line and a code; every code has one SkTr_DebugCmd stage whose generated fragment runs it and exactly one item on the four debug terminal pages, which are all reachable from the main page; the later codes (latent work, queued even from the terminal and the fallback) are the same in SkTr:Debug.RunsLater, the cheat sheet and the terminal items whose screen says "Queued: ... runs when you close the terminal", and every other item says "Sent: <verb>" (WP-006 b11)
  CHECK: node tools/gates/wp-006/check-verbs.mjs tests/gates/WP-006/plan03-8.1-snapshot.md tests/gates/WP-006/wp-006-block.md
  EXPECT: VERBS COVERED
  EVIDENCE: automatic-evidence=v1; definition-sha256=a1b265ce77a1541b2e019bcd82fac3a4ea2fad62bdafdf9b4b5e593431058476; exit=0; EXPECT=matched; output-sha256=d08ca15e397b63d34f54b1a2e1df07704ce816069d7a934f90b3f41ee7a7e69e; output-bytes=238; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G8: every SKTR line format SkTr:Log writes (TermItem and TimePassed included) parses with tools/pc/sktr_log.py as intended
  CHECK: node tools/gates/wp-006/check-sktr-formats.mjs
  EXPECT: SKTR FORMATS MATCH PARSER
  EVIDENCE: automatic-evidence=v1; definition-sha256=ec34c70e83429b6a0321d55e56737e9057e4fb4a9edd12a3c7aec2c046b79ab6; exit=0; EXPECT=matched; output-sha256=12577ea4e7c92350350e1cf8fa7d757be1eb24e6243994148015fbfccfbc2c35; output-bytes=927; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G9: a fixture with one malformed SKTR|STATE line is flagged by sktr_log.py diff-state (positive control for the dump clause)
  CHECK: node tools/gates/wp-006/check-sktr-formats.mjs --malformed-control
  EXPECT: MALFORMED STATE FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=b8faa7bc07fb4c1f0e19f1cd6976a38ba6e2d3e6f822a2979ad89401b2273c05; exit=0; EXPECT=matched; output-sha256=a9abdcb8e4775aa392549b77ccb89d1e8d24e7498f940700e3b3a83270cbbb0d; output-bytes=67; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G10: the dump writes every key group of plan/03 section 8.1 (tests/gates/WP-006/dump-key-groups.json against the snapshot)
  CHECK: node tools/gates/wp-006/check-dump-keys.mjs tests/gates/WP-006/plan03-8.1-snapshot.md
  EXPECT: DUMP KEY GROUPS COMPLETE
  EVIDENCE: automatic-evidence=v1; definition-sha256=c1eb87ee91185ac26b079478296cbcbd489a5df8c6ee8f9037672767dcbf9051; exit=0; EXPECT=matched; output-sha256=a3d944065c076bfe49a889a982513905263e776993b0b29c6d980883461d5e62; output-bytes=761; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G11: every mode of the bor log check passes on a good fixture log (in both timestamp forms and with Papyrus case folding) and fails on a bad one
  CHECK: node tools/gates/wp-006/prove-debug-log-check.mjs
  EXPECT: DEBUG LOG CHECK PROVEN
  EVIDENCE: automatic-evidence=v1; definition-sha256=298423bb78d87f12cc844d0730ac4e08ad58b3c6a7ad27bff5c7e0604c4ef3c5; exit=0; EXPECT=matched; output-sha256=89976d6d651cfe9a94bb4b7e3b16e0ed116d15d9b9432cc8106d2da397b9f381; output-bytes=1397; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G12: debug reach: every SkTr:Debug entry point checks debug mode first (Submit, RunNow and RunVerb open with the check; the cgf global Run reaches only Submit, FH-9; the terminal event and the stage fragment reach verbs only through Submit or RunNow), only the debug scripts and the SkTr_DebugCmd fragments call it, the debug terminal menus belong to the one terminal placed in SkTr_TestCell, and no dialogue topic hangs on the debug quests
  CHECK: node tools/gates/wp-006/check-reach.mjs
  EXPECT: DEBUG REACH OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3889c8fbf90e17cc92339be953a3aa6555e532c7d958c8d2d86527e2a1171a52; exit=0; EXPECT=matched; output-sha256=4d6e9075acfcb3805295852c05af4e02599293d1b0748bc5e3a89e14d0995ad9; output-bytes=62; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G13: the reach scan flags a fixture with an ungated entry point, a foreign caller, a terminal outside the test cell, a debug dialogue topic and a foreign Spriggit record naming a debug FormKey (positive control for G12 and B13)
  CHECK: node tools/gates/wp-006/check-reach.mjs --scripts tests/gates/WP-006/fixtures/reach-bad/scripts --specs tests/gates/WP-006/fixtures/reach-bad/specs --fixture --spriggit tests/gates/WP-006/fixtures/reach-bad/spriggit --must-flag E_CALLER,E_GATE,E_TERMINAL,E_DIALOGUE,E_SPRIGGIT
  EXPECT: CONTROL FLAGGED E_CALLER,E_GATE,E_TERMINAL,E_DIALOGUE,E_SPRIGGIT
  EVIDENCE: automatic-evidence=v1; definition-sha256=59d2f5709b11866f2b0091755595e30672979ca3881a8aaa012349f6a34e0313; exit=0; EXPECT=matched; output-sha256=ed2cb177926456df48c53c8ac0c82bc30e56f6eb358343968e736ba480124606; output-bytes=1195; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G14: the planned cells are exactly SkTr_TestCell and SkTr_HoldingCell, both ask for a navmesh, hold only their allowed refs (no door, map marker or way out of the holding cell), with a COC marker at the centre and every ref on the floor
  CHECK: node tools/gates/wp-006/check-cells.mjs
  EXPECT: CELLS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=6102e41af2155540065957127b08f600bbe24b477c2ef7322982b40de8b9e3d0; exit=0; EXPECT=matched; output-sha256=f0c69b45e410c5e41839d151f3e66a546e337242440271ce30a3614121db043a; output-bytes=94; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G15: the cell scan flags a fixture with a third cell, a cell without navmesh, a stray ref in the holding cell and a ref off the floor (positive control for G14)
  CHECK: node tools/gates/wp-006/check-cells.mjs --specs tests/gates/WP-006/fixtures/cells-bad --fixture --must-flag E_CELLS,E_LINK,E_PLACE
  EXPECT: CONTROL FLAGGED E_CELLS,E_LINK,E_PLACE
  EVIDENCE: automatic-evidence=v1; definition-sha256=f0077a471bc79832f623a8645cfe9d4664855fecfad338ba87dbb5a0bf8b0464; exit=0; EXPECT=matched; output-sha256=50678619c06000952a549cc735a453476b5ba0cb13dc952422070b1cc6f273be; output-bytes=1528; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G16: the final-picks check refuses the provisional picks (positive control for B5)
  CHECK: node tools/gates/wp-006/check-cells.mjs --final tests/gates/WP-006/fixtures/lookup/lookup-good.txt --must-flag E_FINAL
  EXPECT: CONTROL FLAGGED E_FINAL
  EVIDENCE: automatic-evidence=v1; definition-sha256=37b0526a747f2c17cfe58454b8f3ee7be3194b0b4127785233e61748247c9f9f; exit=0; EXPECT=matched; output-sha256=1b08529db551f158eb9589e79a6b4865a059e4ae8f6d0ce9111bd6efcc547357; output-bytes=208; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G17: plugin/records/wp006-cells.json is the render of the template and the committed picks
  CHECK: node tools/gates/wp-006/render-cells.mjs render --check
  EXPECT: CELLS RENDER CURRENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=b59e93cdcd215b8bb4f3f4536e1b1a2fc77f5097bd016ff9a962c1e3774f4437; exit=0; EXPECT=matched; output-sha256=ce7579f6081e3cb7dcc3f79361393efc3845d4d9db46ec5bde06306545f80360; output-bytes=89; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G18: the pick rules choose the expected bases (the NavMeshSeedMarker and the light included) from a good lookup fixture, pick --check flags an edited picks file, a cut or incomplete lookup (no floor, no race, no seed, no usable light) is refused, and the render of good picks passes the final cell scan (one seed ref at each cell's start, lights in the test cell) with every new record, the seed and light refs included, inside the WP-006 block
  CHECK: node tools/gates/wp-006/prove-render-cells.mjs
  EXPECT: RENDER CELLS PROVEN
  EVIDENCE: automatic-evidence=v1; definition-sha256=33caef4744958eea3360784d5662786158919ee1c5ace68393ce74935f5c2fc3; exit=0; EXPECT=matched; output-sha256=41f808607b684a374db0342c856b4e4b9c4edcb923c1a0a98d45c11f6742d0f0; output-bytes=703; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G19: the WP-006 specs match the scripts: every record is in the WP-006 block, SkTr_DebugCmd is not start-game-enabled, allows repeated stages and has one stage per code, the argument globals exist, every script property has one fill of the right type, and the audit probe carries SkTr_KW_Spawned
  CHECK: node tools/gates/wp-006/check-spec006.mjs
  EXPECT: WP-006 SPEC MATCHES SCRIPTS
  EVIDENCE: automatic-evidence=v1; definition-sha256=ee21a15c57740353698a30d560b429bb0d0667af707744552dbdfb00f71e33fe; exit=0; EXPECT=matched; output-sha256=95d52ebafc9d93af65eb0d56ab68547e0632b36211cbedb6c5434fa770e04fa6; output-bytes=221; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G20: the spec scan flags a fixture with a broken DebugCmd quest, a missing argument global, a missing fill and a probe without the keyword (positive control for G19)
  CHECK: node tools/gates/wp-006/check-spec006.mjs --specs tests/gates/WP-006/fixtures/spec006-bad --fixture --must-flag E_CMD,E_ARGS,E_FILL,E_PROBE
  EXPECT: CONTROL FLAGGED E_CMD,E_ARGS,E_FILL,E_PROBE
  EVIDENCE: automatic-evidence=v1; definition-sha256=e37886d72f12e672e95d32f40959986485e58730ff5a44d686c01da6bd669918; exit=0; EXPECT=matched; output-sha256=cddf8e485121cb2f925ffa5f3f94c4ec0140215a6d7572fd707be10c468de60b; output-bytes=654; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G21: the generator extension is complete: the fields table and enum table cover the new kinds, the WP-006 generator fixture plan is current, and CellTests holds its round-trip tests for bor
  CHECK: node tools/gates/wp-006/check-generator.mjs
  EXPECT: GENERATOR OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=bc2bbfd37bb80ab4a4118e3dbe23040fb5db4a328d8f447f9c4a3e82ac33015b; exit=0; EXPECT=matched; output-sha256=e873b0e1e3666de0bc2eb0b08975144995a9af7a5287ec63b4a2fcfac6c93433; output-bytes=58; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G22: the Python suites WP-006 touches pass: tools/records (cells, refs, copyFrom, navmesh carry-over, next-free, blocks), tools/pc (retail log form), the WP-005 and WP-006 run drivers (counts measured 2026-12-11 after the FID merge and the b10 fixes, which added the console-id tests)
  CHECK: node tools/gates/wp-006/run-py-tests.mjs
  EXPECT: PY TESTS OK records=140 pc=123 wp005=17 wp006=12
  EVIDENCE: automatic-evidence=v1; definition-sha256=c2302f013d4ac96946864d38000561613c0d7c1333875d00116ce599e2f9b105; exit=0; EXPECT=matched; output-sha256=f4e5618bf93d685bdcecd783e3affd6b5ce936835b36478f8f24d3dfec847d04; output-bytes=49; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G23: the dev harness for bor matches: its spec plans with the frozen harness lock, its properties name the right FormIDs of our lock (the placed debug terminal included) and the vanilla home-ship quest, and every session mode of wp006_runs.py exists in the script
  CHECK: node tools/gates/wp-006/check-harness006.mjs
  EXPECT: HARNESS006 MATCHES
  EVIDENCE: automatic-evidence=v1; definition-sha256=c03d04b5f2888e3e91d8c0d1e5d7ea4e58a3d3e420d282b4669ca4095f0ffb1f; exit=0; EXPECT=matched; output-sha256=edf9ef44a5fa797474e1cb6a46cd6951e4106c87f0c9aaa4c1518b6abbff9f4b; output-bytes=62; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G24: every bor check mode (compile, variants, deploy, navmesh, holding, harness) passes on a good fixture and fails on a bad one
  CHECK: node tools/gates/wp-006/prove-bor006.mjs
  EXPECT: BOR006 CHECKS PROVEN
  EVIDENCE: automatic-evidence=v1; definition-sha256=3d6d29996c0978a0226c463e3277d126fd5bbe56caf47f589d1e9d1f2e4c749f; exit=0; EXPECT=matched; output-sha256=f6a2abd364a0f6618b8d6bb176fc593e1d7f39a584b76f7d560ea82c5abc5721; output-bytes=496; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G25: the SF1Edit lookup script for bor passes the read-only rules sktr_xedit.py applies before it starts SF1Edit
  CHECK: node tools/gates/wp-006/check-lookup-pas.mjs
  EXPECT: LOOKUP SCRIPT READ-ONLY
  EVIDENCE: automatic-evidence=v1; definition-sha256=1f907c271799aa507498aa75dcb4b41d6bf744ebfb62d86e83f524391fa7df1c; exit=0; EXPECT=matched; output-sha256=c794cc2b279103835e051abd2acc42722f989bd2845515fd0c78abf90048bdfc; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G26: the read-only rules flag a copy of the lookup script that saves a plugin (positive control for G25)
  CHECK: node tools/gates/wp-006/check-lookup-pas.mjs --control
  EXPECT: CONTROL FLAGGED WRITE
  EVIDENCE: automatic-evidence=v1; definition-sha256=a4ef6f9d844c614cbe1646a876935d5ca870a99fccb1ea2f71bfe78afe71c7d8; exit=0; EXPECT=matched; output-sha256=923dccc9fa1e2bc19e1091829161a60792bb71a2d47f7e75a9980442f6048c4d; output-bytes=22; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G27: the bor runbook and the bor ledger agree: parts A and C windowless and B PC free with minutes, every gate labelled and named on a Gates line, no windowless gate in Part B
  CHECK: node tools/gates/wp-005/check-runbook.mjs --runbook docs/parts/WP-006/bor-run.md --ledger tests/gates/WP-006/leaf-wp-006.2.md
  EXPECT: RUNBOOK OK gates=39 windowless=6 pcfree=33 minutes=A20/B90/C10
  EVIDENCE: automatic-evidence=v1; definition-sha256=a1a56392c701c33eea5c1987b21dabdc204e46e096ed4beb53cb37a5e6f517e8; exit=0; EXPECT=matched; output-sha256=ff772d0bddaa750f129a32cca63e0082b45c45e07b1f69593d7bcbe0f02d4be3; output-bytes=63; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G28: the runbook check flags a runbook that leaves one gate off every Gates line (positive control for G27)
  CHECK: node tools/gates/wp-005/check-runbook.mjs --runbook tests/gates/WP-006/fixtures/runbook-bad/bor-run.md --ledger tests/gates/WP-006/leaf-wp-006.2.md --must-flag E_COVER
  EXPECT: CONTROL FLAGGED E_COVER
  EVIDENCE: automatic-evidence=v1; definition-sha256=2f04426e580d37d36f3d46ea4981126cc1edc10db38bf5fc30a281f587b24e79; exit=0; EXPECT=matched; output-sha256=46271d5642c2123e29144a041231ede33516f288340cc65a8d12fddd42c56a19; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G29: Output "tests/ scenario stubs": the eight scenario stubs exist, each with Setup, Steps, Expected log lines and Clean-up
  CHECK: node tools/gates/wp-006/check-scenarios.mjs
  EXPECT: SCENARIO STUBS OK n=8
  EVIDENCE: automatic-evidence=v1; definition-sha256=8542b7e241ed455288d70fbd0466a7e4ce303dde9ea56d7e72f1c2a2231c011b; exit=0; EXPECT=matched; output-sha256=57675c831a3fe2bef46d218714def9595de4ce10fe756fba4d4b415526ea26ac; output-bytes=110; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G30: no file WP-006 writes holds the banned word
  CHECK: node tools/gates/wp-005/check-banned-word.mjs --paths tests/gates/WP-006,tools/gates/wp-006,docs/parts/WP-006,scripts/Source,plugin/records,tools/records,tests/scenarios,tools/pc/sktr_log.py,tools/pc/tests/test_sktr_log.py
  EXPECT: BANNED WORD ABSENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=5d049c6efd0738996b633e333efb101f2df31730b22214630388ff79264759e9; exit=0; EXPECT=matched; output-sha256=9b5b470c078d477bdc6fa99a801cd914a648806b650ae4cdc922daddd357a1ee; output-bytes=38; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G31: the banned-word scan flags a temp file holding the word (positive control for G30)
  CHECK: node tools/gates/wp-005/check-banned-word.mjs --control
  EXPECT: CONTROL FLAGGED BANNED WORD
  EVIDENCE: automatic-evidence=v1; definition-sha256=f415c940f9409b533b067cc7eedcd8c01a2b0080e87a1f1ff8b6c334e0f46d89; exit=0; EXPECT=matched; output-sha256=92faa647c5ad225d7cca81a0cf8e2489185a2fe6ce0ff0716547765b737dde75; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G32: no file WP-006 writes holds a Windows user folder other than the redacted one, a Steam ID or an e-mail address
  CHECK: node tools/gates/wp-004/check-hygiene.mjs --paths tests/gates/WP-006,tools/gates/wp-006,docs/parts/WP-006,scripts/Source,plugin/records,tests/scenarios
  EXPECT: WP004 HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=c42c68821bdb19590b84efd08e15ce6bb686fb853a8f1c088a2f41abe58dfa86; exit=0; EXPECT=matched; output-sha256=5fcaa2d1b203d21aec98a6af22f7ef9db8f0051c9797f76a7cd38cb8f5decf79; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G33: the WP-005 spec check still passes with the WP-006 records in the spec folder (the extra debug quest is not start-game-enabled)
  CHECK: node tools/gates/wp-005/check-spec.mjs
  EXPECT: WP-005 SPEC MATCHES SCRIPTS
  EVIDENCE: automatic-evidence=v1; definition-sha256=c276d7c52680e87f0279a8b16b65c67554f331e39a8069d916e748f109509626; exit=0; EXPECT=matched; output-sha256=d39afc07743e9eb9bcf9b5998bbfc5dd8df723639f5e48d7a40832a799fde79a; output-bytes=225; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G34: the WP-005 own-index check still passes on its block with the WP-006 IDs in the lock
  CHECK: node tools/gates/wp-005/check-own-index.mjs
  EXPECT: OWN INDEX OK records=28
  EVIDENCE: automatic-evidence=v1; definition-sha256=a16af4a56fbc208b7815363e336ec6dbbce383f507939a64a1b0d4d2525ef4c3; exit=0; EXPECT=matched; output-sha256=5ca55ac3d74be52b7e4b164ec8a54c6196303c3d57fa0fe9498a88cd470cb316; output-bytes=395; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G35: every vanilla engine call the scripts make (OnTerminalMenuItemRun, PassTime and UnregisterForRemoteEvent added) has a citation row
  CHECK: node tools/gates/wp-005/check-engine-calls.mjs
  EXPECT: ENGINE CALLS CITED
  EVIDENCE: automatic-evidence=v1; definition-sha256=a5c5fc9a87720515113fe3f0369b32f3c8994dadc0b34068c38451d6104cc961; exit=0; EXPECT=matched; output-sha256=df9880186dc3e653094e2e24831febeb78c84105b29490426bb521c751a20b8b; output-bytes=48; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G36: every cited signature matches the pinned vanilla source mirror
  CHECK: node tools/gates/wp-005/check-engine-calls.mjs --network
  EXPECT: ENGINE SIGNATURES MATCH MIRROR
  EVIDENCE: automatic-evidence=v1; definition-sha256=aba7da3490d80edc6b931e0ef670dc167900a6b6ad2b1569426830827b0ba3d6; exit=0; EXPECT=matched; output-sha256=cecd3beed78d095bee835e26818c0112f0f79b642f66e72158c196b7a1f0244a; output-bytes=96; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G37: every file under the WP-006 test and gate folders, the scenario stubs and the generated fragment is in git (staged or committed)
  CHECK: node tools/gates/wp-005/check-tracked.mjs --paths tests/gates/WP-006,tools/gates/wp-006,tests/scenarios,scripts/Source/Fragments,docs/parts/WP-006
  EXPECT: TRACKED OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=26e1064782544bfe6d170bebc4c957a290a2bfde7d049743d773a32f9b931f85; exit=0; EXPECT=matched; output-sha256=d7103a80a9af2238c4982ff461359f8fcfab6c5b113435a29efce5a038b858f0; output-bytes=21; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G38: the bor scripts of WP-006 are Windows-portable (no POSIX-only calls, explicit text encodings)
  CHECK: node tools/gates/wp-037/check-windows-portable.mjs tests/gates/WP-006/bor
  EXPECT: WINDOWS PORTABLE
  EVIDENCE: automatic-evidence=v1; definition-sha256=26ddcd7f5def5daa1c3ea72aaa9dbbdf9ef607fc79f79925aded83a3efe22a45; exit=0; EXPECT=matched; output-sha256=65d930dfedb0f62ad9f5f850113f6681b8c224fe181c4d7a8b82a9c0e2bc367d; output-bytes=17; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G39: the final cell check flags a fixture whose cells lack the NavMeshSeedMarker ref and the test cell's light refs, with fixture picks that name both bases (positive control for the E_SEED and E_LIGHT rules of B5; WP-006 b10: the CK refuses navmesh generation without a seed marker, the unlit test cell drew as a white void)
  CHECK: node tools/gates/wp-006/check-cells.mjs --specs tests/gates/WP-006/fixtures/cells-bad --fixture --picks tests/gates/WP-006/fixtures/lookup/picks-good.json --final tests/gates/WP-006/fixtures/lookup/lookup-good.txt --must-flag E_SEED,E_LIGHT
  EXPECT: CONTROL FLAGGED E_SEED,E_LIGHT
  EVIDENCE: automatic-evidence=v1; definition-sha256=68888c3d5edf7c4c39c4830ec35ac7aa8fbef979d064fad7d6910f11cef83bb5; exit=0; EXPECT=matched; output-sha256=11be8b8a30fd0eab70cd74968b7c3386dfa7111decb7e563fdd170680742deb4; output-bytes=1674; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries

- [x] G40: the gate-check wrapper the bor run sheet uses for its gate-check output files (the repo is public) writes the file with every Windows user folder redacted to C:\Users\USER in the backslash, JSON and forward-slash spellings and the USERPROFILE value, and keeps the child's exit code (WP-006 b11 run-sheet fix; the check runs a child that prints all four)
  CHECK: node tools/gates/wp-006/gate-check-redacted.mjs --prove
  EXPECT: REDACT PROVEN
  EVIDENCE: automatic-evidence=v1; definition-sha256=0971d6c63a0bd943d17ce3e640cbd3128bcc20003f8e0792cd71a9fc0961a166; exit=0; EXPECT=matched; output-sha256=296275b0a1cc47f0743e19d54e1542bd2765dbbc6331b4bd74fc05b1b3fc8e56; output-bytes=168; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=9a33ce125ac4/19 entries
