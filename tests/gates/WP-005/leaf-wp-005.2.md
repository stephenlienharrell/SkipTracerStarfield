# Gates: leaf-wp-005.2 WP-005 Core shells (bor: build, record export, SF1Edit readback, compile, in-game init runs)

OWNS: tests/gates/WP-005/leaf-wp-005.2.md, tests/gates/WP-005/evidence/**, plugin/SkipTracer/**, plugin/dump/SkipTracer.esm/**, plugin/SkipTracer.esm.sha256, plugin/harvest-manifest.json, docs/parts/WP-005/compile-flags.md

Scope: on bor (E:\SkipTracerDev\repo, cmd.exe as WP-002 recorded, Python only through .venv\Scripts\python.exe), the run of docs/parts/WP-005/bor-run.md: build SkipTracer.esm from plugin/records (eleven section 2.10 quests, the SkTr_G_* globals, two Messages; FormIDs in the WP-005 block 000800-0009FF), record its hash, export it with Spriggit (committed under plugin/SkipTracer/), read it back with SF1Edit, compile every script without -release and SkTr/Log.psc again with -release, and run the in-game init-count sessions text only through tests/gates/WP-005/bor/wp005_runs.py (tools/pc/sktr_game.py: startup bat, dev-only harness SkTr_Harness005 writes SKTR| lines and quits the game itself). Each gate's description starts with its window class: "windowless" runs from a shell while Stephen uses the PC; "PC free" needs evidence from a session that opens SF1Edit or the game, which runs only after Stephen says "PC free" (the CHECK itself only reads evidence files). A scratch start is a coc start from the main menu, not a new game; the coc cell is NewAtlantisSpaceport, because SkTr_TestCell is WP-006's and not built yet. Every in-game case is a fresh launch: "five reloads" are five launches that each load the same save. The "new game started from the menu" case is Stephen's (MASTER-PLAN section 1.2 N25): it stays "not run" until he does it; a coc start never stands in for it. The WP-005 block and the clause-to-gate map are in tests/gates/WP-005/leaf-wp-005.1.md. Manual gates: B19, B21, B22.

- [x] B0: (windowless) this ledger passes strict lint with no error and no warning except the manual-gate warnings of B19, B21 and B22
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-005/leaf-wp-005.2.md --manual B19,B21,B22
  EXPECT: LEDGER LINT OK manual=3
  EVIDENCE: automatic-evidence=v1; definition-sha256=ac543ff85f1ec88f93e7cec1e7ae965356121a38662927832e8764fa003cd141; exit=0; EXPECT=matched; output-sha256=5c86757ce2df5368f05836780235c2b2d9741cd8a592fdc7185169f46a8b7c72; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B1: (windowless) the generator build of plugin/records with the frozen lock planned, wrote, read back and verified every record, converted to a medium master and passed the header check with masters exactly Starfield.esm, SFBGS003.esm and a record count equal to the lock (bor-run A1)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs build-log tests/gates/WP-005/evidence/build-core.txt --lock plugin/records/formids.lock.json --esm SkipTracer.esm
  EXPECT: BUILD LOG OK records=28
  EVIDENCE: automatic-evidence=v1; definition-sha256=0b66e8087a9b354211f2ef838dd788f746e738af2229d25937bb14156dbedcad; exit=0; EXPECT=matched; output-sha256=6fa89758b5030c42ad9e5de4acd48f0085a8f4f5332effc594596d56ecf5c80f; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B2: (windowless) the built SkipTracer.esm hashes as plugin/SkipTracer.esm.sha256 and the harvest manifest record, which tools/build.ps1 step 1 checks (bor-run A2)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs esm-record tools/records/out/wp005/SkipTracer.esm --record plugin/SkipTracer.esm.sha256 --manifest plugin/harvest-manifest.json
  EXPECT: ESM RECORD OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=582ce2a05d40241a0a2af7f4943d040dcaa01cadc8b5fe114b45c8de4d3fa2cf; exit=0; EXPECT=matched; output-sha256=75b870e4ce83e8b8a229bb7279e300554b3f39f4f0997dab7ea141ea7b0f3315; output-bytes=86; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B3: (windowless) the independent Node header check reads the built plugin as a medium master with masters exactly Starfield.esm, SFBGS003.esm (bor-run A2)
  CHECK: node tools/build/esm-check.mjs tools/records/out/wp005/SkipTracer.esm --masters Starfield.esm,SFBGS003.esm
  EXPECT: ESM HEADER OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=a5237af9d1bf2d5e2078eb8fb04460878039d47b387a297feb941b38700695af; exit=0; EXPECT=matched; output-sha256=60b0d93409db35d0d46ea7101a61d17f013ad2a87912869767ca77d6efa99fc3; output-bytes=213; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B4: (windowless) Outputs "the Spriggit files of the section 2.10 quests and SkTr_G_* globals": the Spriggit round trip of the built plugin passed and the committed export plugin/SkipTracer holds exactly the files it wrote (bor-run A3)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs spriggit tests/gates/WP-005/evidence/spriggit-core.txt --record plugin/SkipTracer.esm.sha256 --export plugin/SkipTracer
  EXPECT: SPRIGGIT RESULT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=34b0248667b3f2156de5a9afda2b1c49022c811f7d91d775ba855b3100ec6bbe; exit=0; EXPECT=matched; output-sha256=df8e5738d2ea01a9280714018fceec60367df5a0dd8cf4539a434ff84d5cfce5; output-bytes=48; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B5: (windowless) a fresh Spriggit export of the built plugin equals the committed plugin/SkipTracer tree (no diff) (bor-run A3)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs spriggit tests/gates/WP-005/evidence/spriggit-core-compare.txt --record plugin/SkipTracer.esm.sha256 --expect-no-diff
  EXPECT: SPRIGGIT RESULT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=00e537cdeca654833124a8467422da9b5f35cf635553d1add61b54c76b6bffa9; exit=0; EXPECT=matched; output-sha256=df8e5738d2ea01a9280714018fceec60367df5a0dd8cf4539a434ff84d5cfce5; output-bytes=48; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B6: (windowless) acceptance "SkTr_Memory has no aliases (runnable: a Node scan of the record export)": the committed Spriggit export of SkTr_Memory has no alias (bor-run A3; the scan's positive control is leaf-wp-005.1)
  CHECK: node tools/gates/wp-005/check-memory-aliases.mjs --spriggit plugin/SkipTracer
  EXPECT: MEMORY HAS NO ALIASES source=spriggit
  EVIDENCE: automatic-evidence=v1; definition-sha256=1f37f769f4a870af495ce3f66e928e99335c3f7070917922672071b5515f9f44; exit=0; EXPECT=matched; output-sha256=cab1fedf2685bfd333c6dc8f75988984d23f69fbf792dad0345afe5bcb43db55; output-bytes=38; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B7: (windowless) acceptance "compiles clean": every .psc under scripts/Source compiled without -release or -final (exit 0, a .pex each, the same set as the repo holds now), the harness compiled, and the runs use the recorded plugin and one .pex per script (bor-run A4-A6)
  CHECK: node tools/gates/wp-005/check-dev-build.mjs
  EXPECT: DEV BUILD OK scripts=17
  EVIDENCE: automatic-evidence=v1; definition-sha256=ba80cbea7202583e1a06bf6f3ade1d2db0f28432b4307fc62968c4e231e244bf; exit=0; EXPECT=matched; output-sha256=18e88f7986dbbbb59d78d107bdd6899dbd22b04ba8cdbd013f00aec829dc5c8a; output-bytes=31; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B8: (PC free) SF1Edit's header gate on the built SkipTracer.esm passes: medium master, masters exactly the two, own IDs in range (bor-run X1)
  CHECK: node tools/gates/wp-004/check-header.mjs tests/gates/WP-005/evidence/core-headergate.txt --file SkipTracer.esm
  EXPECT: HEADER GATE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=2536ff52bd8b79f27829d6841c22b0c139ddbdfa3d85e45f8ac157887ae0c00f; exit=0; EXPECT=matched; output-sha256=a0fb45f953f5e9add07374971a1357dd294ade742ddd35664b3f5d0bf04a741c; output-bytes=30; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B9: (PC free) the SF1Edit text dump of SkipTracer.esm is split into plugin/dump/SkipTracer.esm with every record (the dump tools/build.ps1's closure check reads) (bor-run X1)
  CHECK: node tools/gates/wp-004/check-split.mjs tests/gates/WP-005/evidence/core-dump.txt --file SkipTracer.esm
  EXPECT: SPLIT DUMP OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=dbf6ed2535d13aa004c0bfd95ba72207181ebfed47b7ee1d43823e4d3b936b6f; exit=0; EXPECT=matched; output-sha256=5e3645089cc3375dbdb474393c304db550e75af1ff73f6ed68ba5c5b5f11918b; output-bytes=66; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B10: (PC free) the SF1Edit dump shows no record of SkipTracer.esm that overrides a vanilla record (bor-run X1)
  CHECK: node tools/gates/wp-004/check-no-overrides.mjs tests/gates/WP-005/evidence/core-dump.txt --file SkipTracer.esm
  EXPECT: NO VANILLA OVERRIDES
  EVIDENCE: automatic-evidence=v1; definition-sha256=0e43cecc0b919164fb3ca6f15c978185a320837c119fb13a701a33ff124519b2; exit=0; EXPECT=matched; output-sha256=82c34c6e17cc304ac8689aefa6ac6d265630bb1ab7a0f14eba0bfacf6e514ca3; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B11: (PC free) every session of the default chain ran in its mode, ended DONE with no FAIL line, quit by itself and left its own Papyrus log (bor-run X2)
  CHECK: node tools/gates/wp-005/check-sessions.mjs --sessions vanilla,scratch,midsave,reload1,reload2,reload3,reload4,reload5,quitb,shot,flagsrel --mode vanilla:VANILLA --mode scratch:FIRST --mode midsave:CHECK_SAVE --mode reload5:CHECK_SAVE --mode quitb:CHECK_SETDEBUG_SAVE --mode shot:SHOT --mode flagsrel:FIRST
  EXPECT: SESSIONS OK vanilla,scratch,midsave,reload1,reload2,reload3,reload4,reload5,quitb,shot,flagsrel
  EVIDENCE: automatic-evidence=v1; definition-sha256=79e797d3200a4d92249bc73bc34843509836f60145da6805578c5605b632a633; exit=0; EXPECT=matched; output-sha256=c7c31580218b26d82bc0b620690a9e785fbbced115a9244b4f32ce90d95a655d; output-bytes=96; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B12: (PC free) acceptance "exactly one [Core] init line per quest" after a scratch start (coc from the main menu with the plugin on), Core's line first and the others in the section 2.10 order (bor-run X2)
  CHECK: node tools/gates/wp-005/check-init-log.mjs tests/gates/WP-005/evidence/sessions/scratch/papyrus.log
  EXPECT: INIT LOG OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=c1ef817cc58db3a8419cd67d3bd9bf3f1c617afab5b82274bd69bce7045f9a98; exit=0; EXPECT=matched; output-sha256=6347c6cdd90c15a492b86439870d8eac5e9de8cc89d8b8d8de20d368dfde47dd; output-bytes=47; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B13: (PC free) acceptance "exactly one [Core] init line per quest" after a mid-save install: the vanilla save's session (plugin off) and the session that loads it with the plugin on (bor-run X2)
  CHECK: node tools/gates/wp-005/check-init-log.mjs tests/gates/WP-005/evidence/sessions/vanilla/papyrus.log tests/gates/WP-005/evidence/sessions/midsave/papyrus.log
  EXPECT: INIT LOG OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=d1d1f7271858423f3e1b6eedb16d7eb4597a1c1148016ddc727c84398829ef88; exit=0; EXPECT=matched; output-sha256=30d963f6809d4ea135376c40129dccb678307c62b1fddc949759c645f7e76b75; output-bytes=47; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B14: (PC free) acceptance "exactly one [Core] init line per quest" after five reloads: the install session and five launches that each load its save add no init line (bor-run X2)
  CHECK: node tools/gates/wp-005/check-init-log.mjs --only count tests/gates/WP-005/evidence/sessions/midsave/papyrus.log tests/gates/WP-005/evidence/sessions/reload1/papyrus.log tests/gates/WP-005/evidence/sessions/reload2/papyrus.log tests/gates/WP-005/evidence/sessions/reload3/papyrus.log tests/gates/WP-005/evidence/sessions/reload4/papyrus.log tests/gates/WP-005/evidence/sessions/reload5/papyrus.log
  EXPECT: INIT LOG OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=af21110619a00fd217c3c352f150060c103fc89efa3d0346fdb581e38dde8391; exit=0; EXPECT=matched; output-sha256=cca1d1f60df62872441cd7a408f2265b56f6e41bd8932cfa3757e13e35033a60; output-bytes=58; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B15: (PC free) acceptance "reloading the save runs the version check once and does nothing": each of the five reload launches and the load after the quit has exactly one "[Core] version check when=load" line, with action=none (bor-run X2)
  CHECK: node tools/gates/wp-005/check-init-log.mjs --only loads --per-log-loads 1 tests/gates/WP-005/evidence/sessions/reload1/papyrus.log tests/gates/WP-005/evidence/sessions/reload2/papyrus.log tests/gates/WP-005/evidence/sessions/reload3/papyrus.log tests/gates/WP-005/evidence/sessions/reload4/papyrus.log tests/gates/WP-005/evidence/sessions/reload5/papyrus.log tests/gates/WP-005/evidence/sessions/quitb/papyrus.log
  EXPECT: INIT LOG OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=1f39a1bd25cc5b8209467b48b8023473e0a5bf9850c0c6ce42e995db4e126ca1; exit=0; EXPECT=matched; output-sha256=fc9e23e73442aa03851a5232bf84876f9beaa483c0d5bd43fb1eabbf3e98c44f; output-bytes=57; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B16: (PC free) acceptance "exactly one [Core] init line per quest" after quit to desktop and load: the install session, the session that saved and quit, and the launch that loads that save (bor-run X2)
  CHECK: node tools/gates/wp-005/check-init-log.mjs --only count tests/gates/WP-005/evidence/sessions/midsave/papyrus.log tests/gates/WP-005/evidence/sessions/reload5/papyrus.log tests/gates/WP-005/evidence/sessions/quitb/papyrus.log
  EXPECT: INIT LOG OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=63a089d243161c41fa5f95ff101738b830aa5aa37c44bf440ca8a0d690377c1f; exit=0; EXPECT=matched; output-sha256=fc7a9c097cc2513953b62e452068bfd49319fe67ffbaa0d54c536bff4d3abdc9; output-bytes=58; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B17: (PC free) acceptance "only SkTr_Core acts at start and calls the others' Init() in the section 2.10 order (runnable on evidence files: the order of the init lines)" on the mid-save install (the scratch start's order is in B12) (bor-run X2)
  CHECK: node tools/gates/wp-005/check-init-log.mjs --only order tests/gates/WP-005/evidence/sessions/midsave/papyrus.log
  EXPECT: INIT LOG OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=4a2702c74fa704618f18b01d89fc50847f5ffff3027e07834a38dd4ced64498c; exit=0; EXPECT=matched; output-sha256=614bd59797eabb18662d747a07b375e89c9340b88e55df70f77fb9855c9e25f3; output-bytes=58; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B18: (PC free) acceptance "with debug mode on, a debug Message shows on load" (log half): the load with SkTr_G_DebugMode set to 1 logs "[Core] debug message shown on load" and the load before it, with debug mode off, does not (bor-run X2)
  CHECK: node tools/gates/wp-005/check-sessions.mjs --sessions quitb,shot --expect "shot:\[core\] debug message shown on load" --absent "quitb:\[core\] debug message shown on load"
  EXPECT: SESSIONS OK quitb,shot
  EVIDENCE: automatic-evidence=v1; definition-sha256=1c051307fdcea4413db1491dc10ab7272fcb86e7e42bb48ea9b09f04165e387b; exit=0; EXPECT=matched; output-sha256=e3315bfa20f1f974bbe5e4eb467f2e6100df07f9457f6a719013455f0fb63c3d; output-bytes=23; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [ ] B19: (PC free) acceptance "with debug mode on, a debug Message shows on load" (screen half): a window capture of the shot session shows the Skip Tracer debug notice on the HUD; reviewer: the orchestrator or Stephen looks at the captures that the shot session's shots.txt lists (bor-run, game sessions step)
  EVIDENCE: pending

- [x] B20: (PC free) acceptance "one script is compiled with and without -release, both run, and what reaches the log is recorded in docs/parts/WP-005/compile-flags.md (runnable on evidence files)": the measured rows of the scratch and flagsrel sessions are in the doc (bor-run C1)
  CHECK: node tools/gates/wp-005/check-compile-flags.mjs
  EXPECT: COMPILE FLAGS RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=8c7408d6b1052f24c46cd9e97ec691f7faeec794aecd77054a7eb5d002ff7a20; exit=0; EXPECT=matched; output-sha256=3357101e9e4952daacb6c7a4a91acce31b841d50440691d443ce3a7725d1b9b0; output-bytes=73; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [ ] B21: (PC free) acceptance "all eleven quests are hidden (no journal entry) (manual: a screenshot of the journal)": during the journal session's hold the journal's quest list shows no Skip Tracer entry; reviewer: the orchestrator or Stephen reads the screenshot (bor-run, journal step)
  EVIDENCE: pending

- [ ] B22: (PC free) acceptance "a new game started from the menu with the plugin on" (Stephen's open item in the MASTER-PLAN open-items list): Stephen starts a New Game from the main menu with the plugin on and plays until the Frontier is his home ship; the harness then checks Core and quits; Claude reads the log with check-init-log and check-sessions on the newgame session. Not run until he does it (bor-run, Stephen's step)
  EVIDENCE: pending

- [x] B23: (windowless) a real tools\build.ps1 dev build of the WP-005 plugin and scripts (compile, ESM header, console-safety lint, script closure against the new SF1Edit dump) ends BUILD OK and its package listing holds SkipTracer.esm (bor-run C2)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs release tests/gates/WP-005/evidence/release-build.txt tests/gates/WP-005/evidence/release-listing.txt
  EXPECT: RELEASE BUILD OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=1482b4518f57a0f6b9355355173357286151d5137205544110ac3e77ef3a0f3c; exit=0; EXPECT=matched; output-sha256=1f9a5d7a5e40eb200d7e9349cf69cb0c94ec8bb760b975b9765a61f0b6a0efc2; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B24: (windowless) the release package listing holds no SkTr_Harness entry (the WP-005 harness never ships) (bor-run C2)
  CHECK: node tools/gates/wp-141/check-harness.mjs --listing tests/gates/WP-005/evidence/release-listing.txt
  EXPECT: HARNESS DEV-ONLY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=99e9bac0f13504cb81d3c1a57cb0c9ddb28fc7e5be8d0a843dca2ba37836456f; exit=0; EXPECT=matched; output-sha256=14bdc0c622b1cc18b71209df3a8b640a2c0d4b2b6096a141d5d17ecb936afaf0; output-bytes=20; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B25: (windowless) no file the bor session commits for WP-005 holds the banned word, a Windows user folder other than the redacted one, a Steam ID or an e-mail address (bor-run C3)
  CHECK: node tools/gates/wp-004/check-hygiene.mjs --paths tests/gates/WP-005/evidence,plugin/SkipTracer,plugin/dump/SkipTracer.esm,plugin/SkipTracer.esm.sha256,plugin/harvest-manifest.json,docs/parts/WP-005/compile-flags.md
  EXPECT: WP004 HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=2ac101a955568bf24f24f46ad02376011cb276cd375ca7227e238fbd7113eff0; exit=0; EXPECT=matched; output-sha256=e26a23071c049baceeeef5e2c2fcf9781bd4778e1d4d57d98854a8985f4b789d; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries

- [x] B26: (windowless) every file of the record export plugin/SkipTracer and of the split dump plugin/dump/SkipTracer.esm is in git (staged or committed): the repo's "*.esm" ignore rule also matches their record folders, so bor-run C4 adds them with git add -f before this check
  CHECK: node tools/gates/wp-005/check-tracked.mjs --paths plugin/SkipTracer,plugin/dump/SkipTracer.esm
  EXPECT: TRACKED OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=d91353adb861b4ac03ae5fdba2f11ec4d7434c7ad6316c3e871f4ebbcb3f01ab; exit=0; EXPECT=matched; output-sha256=f941605ace89566d66779ccfe20225cede840bc687069d620f084446feceb04f; output-bytes=20; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=a4f09f077df5/19 entries
