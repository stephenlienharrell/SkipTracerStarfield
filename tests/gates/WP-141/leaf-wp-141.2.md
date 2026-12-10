# Gates: leaf-wp-141.2 WP-141 text-only repo tools (cloud; fixture tests here, live runs on bor are leaf 141.5)

OWNS: tools/pc/sktr_game.py, tools/pc/sktr_game.ps1, tools/pc/sktr_mo2.py, tools/pc/sktr_mo2.ps1, tools/pc/sktr_wwise.py, tools/pc/sktr_wwise.ps1, tools/pc/sktr_shot.py, tools/pc/sktr_capture_window.ps1, tools/pc/sktr_uia.py, tools/pc/requirements-uia.txt, tools/pc/harness/**, tools/pc/tests/test_sktr_game.py, tools/pc/tests/test_sktr_mo2.py, tools/pc/tests/test_sktr_wwise.py, tools/pc/tests/test_sktr_shot.py, tools/pc/tests/test_sktr_uia.py, tools/pc/tests/fakes141/**, tools/gates/wp-141/check-tool-tests.mjs, tools/gates/wp-141/check-game-session.mjs, tools/gates/wp-141/check-harness.mjs, tools/gates/wp-141/check-map-tools.mjs, tests/gates/WP-141/leaf-wp-141.2.md, tests/gates/WP-141/fixtures/game/**, tests/gates/WP-141/fixtures/harness/**, tests/gates/WP-141/bor/**, tests/gates/WP-037/bor/run-ps1-fixtures.ps1

Scope: the text-only tools of docs/parts/WP-141/brief.md §4 leaf 141.2, built from the WP-205 probes (tools/pc/probe/: P2, P2b, P3, P7, P9, P10) with the logic in Python (tested here on fixtures and fakes; the venv path on bor) and thin PowerShell 5.1 wrappers in the pattern of sktr_xedit.ps1: sktr_game (MO2 closed check, INI and list backup/edit/restore, per-case startup bat, launch through ModOrganizer.exe run -e, wait for the harness DONE line, self quit or kill at timeout, log collection, %LOCALAPPDATA%\Starfield ContentCatalog.txt and Pipeline.cache backed up to the E:\SkipTracerBackup\ session folder before and ContentCatalog.txt restored from it after, with the localappdata-* records tools/gates/wp-002/check-contentcatalog.mjs reads); sktr_mo2 (profile list edits with MO2 closed, packed-clean install by unzip, the engine load-order rule, run -e / run <exe> command lines); sktr_wwise (WwiseConsole convert-external-source batch with N in = N out and each .wem RIFF tag 0xFFFF, mono, 44100 Hz); sktr_shot (PrintWindow capture of one process window, no screen-region fallback in that mode, non-black fraction measured from the PNG); sktr_uia (read-only UIA dump and find; invoke kept behind an explicit unproven flag because P9 proved reads only); the dev-only harness Papyrus scripts, named SkTr_Harness* (the brief's SkTr_Test* would collide with the shipped SkTr_TestCell and SkTr_Test_<Scenario> records of MASTER-PLAN §2.6 and docs/naming.md, so a SkTr_Test* release exclusion would strip shipped records; recorded as a deviation) and kept outside scripts/Source, so the build never compiles or packs them. The live run of each tool on bor, the §6.2 smoke test end to end and the release-build listing on a real build are leaf 141.5. pwsh is not in this container: the wrappers get WP-037's static check here and run on bor through tests/gates/WP-037/bor/run-ps1-fixtures.ps1 (extended additively by this leaf; a handoff, not a gate). The records-as-code generator that fills the harness properties is leaf 141.3.

- [x] G0: this ledger has zero lint findings in strict mode
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict tests/gates/WP-141/leaf-wp-141.2.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=8b559f3ceec0894d3451018f82e007363b2b304a6ceb8f993ef209d49cd3dfb0; exit=0; EXPECT=matched; output-sha256=48630b7361dd44ee870917b12c3d19b9d7bdea738aaca16bb04d4cab83b772d2; output-bytes=8; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G1: acceptance (each new tool passes its own tests on fixtures in the cloud): the unit tests of sktr_game, sktr_mo2, sktr_wwise, sktr_shot and sktr_uia all run and pass with none skipped, and each tool file named in the brief exists
  CHECK: node tools/gates/wp-141/check-tool-tests.mjs
  EXPECT: WP-141 TOOL TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=d74ad5b2239038949924a1b93f46bf393e1f0e9fd6ccd477a0b2d513b143e353; exit=0; EXPECT=matched; output-sha256=7f781f3a9ef870d8588063f279f8a1bb3fce0cd82946d71c1a6a1b35d2a419e7; output-bytes=129; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G2: sktr_game end to end on a fake MO2 + fake game: the bat lands in the game root, the profile INIs and lists are edited for the run and restored byte-identical, the harness DONE line is seen, EXIT_REASON=SELF, the logs are collected, ContentCatalog.txt (rewritten by the fake game) is backed up to the session folder under the backup root before launch and restored from that copy with the pre-session hash, and the localappdata-* records are in the sktr-listing v1 format of WP-002
  CHECK: node tools/gates/wp-141/check-game-session.mjs --scenario self-quit
  EXPECT: GAME SESSION self-quit OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=2dbad0ddd8a1e1dface4e2d618ad1ce9d939a4c9649c3afcc07ca6a3a09f6acf; exit=0; EXPECT=matched; output-sha256=54acb28849ce3dedda7f1210fc120e7d542a47beadb333bdd95632222030c51b; output-bytes=119; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G3: sktr_game when the game hangs: it is killed at the timeout, EXIT_REASON=KILLED_AT_TIMEOUT, the run exits nonzero, and the INIs, lists, bat and ContentCatalog.txt are still restored
  CHECK: node tools/gates/wp-141/check-game-session.mjs --scenario hang
  EXPECT: GAME SESSION hang OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=1725ae4c12137a09dcb9bf3512d23e0f5254dd155c39dc9543481951597edecd; exit=0; EXPECT=matched; output-sha256=83ec8a0f6f12625a037557bbd19f43660b954d777c4157594a0b33090944d291; output-bytes=122; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G4: sktr_game refuses to start while MO2, the game or the CK runs, and then writes nothing (no backup, no bat, no INI change)
  CHECK: node tools/gates/wp-141/check-game-session.mjs --scenario busy
  EXPECT: GAME SESSION busy OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=526e36c06f1519d3605ed27748d2e9e1bbc03f9ddae3025ac67be1d3fcaf1e8c; exit=0; EXPECT=matched; output-sha256=1ef9e39ffb38accb5bf7d11f146fbddbfc064745d4ac57bc49b976031e49de39; output-bytes=21; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G5: positive control (brief §5): the session-record check flags a session whose ContentCatalog.txt was restored from a scratch copy instead of the backup-root session folder
  CHECK: node tools/gates/wp-141/check-game-session.mjs --records tests/gates/WP-141/fixtures/game/bad-restored-from-scratch --must-flag E_NO_BACKUP
  EXPECT: CONTROL FLAGGED E_NO_BACKUP
  EVIDENCE: automatic-evidence=v1; definition-sha256=a80cabfa486e0a17ac3699fb0a69cedf910155d038539f86d483ebf854e0a47d; exit=0; EXPECT=matched; output-sha256=a1c5e2da2a42ae5c6f95f65f03f0e714ffc6f5442d04ac0d51fdf94f34f549f1; output-bytes=239; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G6: positive control: the session-record check flags a restored ContentCatalog.txt whose hash differs from the pre-session hash
  CHECK: node tools/gates/wp-141/check-game-session.mjs --records tests/gates/WP-141/fixtures/game/bad-restore-hash --must-flag E_CHANGED
  EXPECT: CONTROL FLAGGED E_CHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=70a260de9c8275f352c232fe18030d8fe9a07096d52ec8f6044123a755bc903b; exit=0; EXPECT=matched; output-sha256=30a94c7917a9d909e7a40d7e2ebc9b129e0d63bf0633eb48d44bd9dfc504a050; output-bytes=198; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G7: sktr_mo2 reproduces the bor P10 load-order result from its evidence file: the effective order the tool computes from the WANTED list (core masters first, BlueprintShips last) equals the list SF1Edit loaded under MO2
  CHECK: node tools/gates/wp-141/check-tool-tests.mjs --p10 tests/gates/WP-205/evidence/P10/packed-install.txt
  EXPECT: P10 LOAD ORDER REPRODUCED
  EVIDENCE: automatic-evidence=v1; definition-sha256=8f1bcffad92558ef52b5fbabe0d96e942835dfddd4c47e5bbaa9c4c145f23371; exit=0; EXPECT=matched; output-sha256=1b48694d09440eefce5f699cb3b9d20cfb7c17a7e028af80f19ea301e8ddce8f; output-bytes=90; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G8: sktr_uia finds the MO2 Run button by its automation id in the bor P9 dump, read only (no input method of the fake tree is called by dump or find)
  CHECK: node tools/gates/wp-141/check-tool-tests.mjs --p9 tests/gates/WP-205/evidence/P9/uia-mo2.txt
  EXPECT: P9 MO2 RUN BUTTON FOUND
  EVIDENCE: automatic-evidence=v1; definition-sha256=51b3430e0c46ad813393c98269fc7ec7157c83aba21ea4b091fe3f2be4d6d8c0; exit=0; EXPECT=matched; output-sha256=00590f826f3b0a173867d90e0b4b5e5c3f5b35756975b8a2714198eaea7b8d75; output-bytes=586; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G9: the harness scripts exist outside scripts/Source (so tools/build.ps1, which compiles only scripts\Source, never ships them), log only through Debug.TraceUser/Debug.Trace, never use Debug.Notification, Debug.MessageBox or Debug.ExecuteConsole, write a SKTR|DONE line and quit by Debug.QuitGame only when asked, and no SkTr_Harness file is under scripts/Source
  CHECK: node tools/gates/wp-141/check-harness.mjs
  EXPECT: HARNESS DEV-ONLY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=579cf16b20c0dab42e8e0161bb8d1a38aea9311ddfd6f6fb75513b2445096802; exit=0; EXPECT=matched; output-sha256=14bdc0c622b1cc18b71209df3a8b640a2c0d4b2b6096a141d5d17ecb936afaf0; output-bytes=20; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G10: positive control: the release-listing half of the harness check flags a package listing that holds a SkTr_Harness script
  CHECK: node tools/gates/wp-141/check-harness.mjs --listing tests/gates/WP-141/fixtures/harness/bad-release-listing.txt --must-flag E_HARNESS_IN_RELEASE
  EXPECT: CONTROL FLAGGED E_HARNESS_IN_RELEASE
  EVIDENCE: automatic-evidence=v1; definition-sha256=daceecccd8606ce99e5ce4f09b7a54685d0acf53d8d4a3ff4185f14196615380; exit=0; EXPECT=matched; output-sha256=594af5e264eacc7a02e7735f46c428b10382fd733a1fbdc1f6acb7ec5dcf9251; output-bytes=153; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G11: positive control: the harness check flags a harness script that uses Debug.ExecuteConsole (FAILED in retail, P2c) or Debug.Notification
  CHECK: node tools/gates/wp-141/check-harness.mjs --harness-dir tests/gates/WP-141/fixtures/harness/bad-scripts --must-flag E_FORBIDDEN_CALL
  EXPECT: CONTROL FLAGGED E_FORBIDDEN_CALL
  EVIDENCE: automatic-evidence=v1; definition-sha256=39b617b08263386abca6155a2855729a6e793d5d910ad1e11609149a7f6ad7d9; exit=0; EXPECT=matched; output-sha256=e2af22a5c1e5938d4cd2e116923f29e30b9a6f058d6d17dd3fc1952af4834c30; output-bytes=486; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G12: the three new PowerShell wrappers (sktr_game, sktr_mo2, sktr_wwise) pass WP-037's static check (PowerShell 5.1 syntax only, ASCII, CRLF, venv Python only, every parameter forwarded to a flag the Python tool accepts, listed in the bor fixture runner)
  CHECK: node tools/gates/wp-037/check-ps1.mjs tools/pc/sktr_game.ps1 tools/pc/sktr_mo2.ps1 tools/pc/sktr_wwise.ps1 tools/pc/sktr_xedit.ps1 tools/pc/sktr_ck_harvest.ps1
  EXPECT: PS1 STATIC OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ce11404b81ca4fc457db20f7249eefaa507bec40d3da34cf0829a8e66f75674e; exit=0; EXPECT=matched; output-sha256=6782ce4165a24bc8017ef74a874446307b84411975d072426a46e1ca6d523860; output-bytes=14; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G13: integration: WP-037's whole tools/pc suite still passes with the new tools in it (every tool of plan/03 §4.1 present, every test run, none skipped)
  CHECK: node tools/gates/wp-037/check-tools.mjs tests/gates/WP-037/plan03-4.1-snapshot.md
  EXPECT: TOOLS PRESENT AND TESTED
  EVIDENCE: automatic-evidence=v1; definition-sha256=5e446fa48ab744072e34f865eaee3a3123fbd2b3b82f5ded18d008c91c99eb39; exit=0; EXPECT=matched; output-sha256=d1bc14790bb40492d1b8c84b8a7470230eceec41eaaa6aca1b8bc3102083bc73; output-bytes=41; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G14: integration: tools/pc stays Windows-portable (AST scan: no POSIX-only module or call, no shell=True, every text open names an encoding)
  CHECK: node tools/gates/wp-037/check-windows-portable.mjs tools/pc
  EXPECT: WINDOWS PORTABLE
  EVIDENCE: automatic-evidence=v1; definition-sha256=11702082475129660440371569616ab21bd727e08dd4550c5b9f37c0b86673b4; exit=0; EXPECT=matched; output-sha256=65d930dfedb0f62ad9f5f850113f6681b8c224fe181c4d7a8b82a9c0e2bc367d; output-bytes=17; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G15: integration: no tool under tools/pc opens a network connection (WP-037 static and run-time check)
  CHECK: node tools/gates/wp-037/check-no-network.mjs tools/pc
  EXPECT: NO NETWORK
  EVIDENCE: automatic-evidence=v1; definition-sha256=4908bc5016774bc064dd36b2311094829b6a27a0769c5c00bf7442cebb0b9e47; exit=0; EXPECT=matched; output-sha256=194d07c91de70e8089defe354521e6ef0e3a1945766bebd91f2541f21d31ecd5; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G16: integration: no tool under tools/pc writes, runs or copies anything under the modlist tree (WP-037 guard check)
  CHECK: node tools/gates/wp-037/check-no-wabbajack.mjs tools/pc
  EXPECT: NO WABBAJACK
  EVIDENCE: automatic-evidence=v1; definition-sha256=0d081001735b5b16a72ea4bd7fd3933ed6d5ff4e10ab1a61dbed431f946152a7; exit=0; EXPECT=matched; output-sha256=9631d143a8bf18046b9857fc654c3d9e4ec1fde4d993690650facce76e8b1b01; output-bytes=20; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G17: integration with leaf 141.1: every repo tool the GUI-step map names as a route exists in tools/pc, and every new 141.2 tool is named by at least one map row
  CHECK: node tools/gates/wp-141/check-map-tools.mjs --map docs/parts/WP-141/gui-step-map.md
  EXPECT: MAP TOOLS EXIST
  EVIDENCE: automatic-evidence=v1; definition-sha256=f52fc838b35b54c444cbe1ecc1a4f205d8e0d30a43c6d2c0f0f24e27695c81d2; exit=0; EXPECT=matched; output-sha256=7540c904020b449980b8307060c82dbe698d642a655fb9248224f812989ee9ca; output-bytes=137; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G18: the leaf's files are safe for the public repo: no forbidden title word, no Windows user folder other than the USER placeholder, no e-mail address, no Steam ID
  CHECK: node tools/gates/wp-141/check-public.mjs tools/pc/sktr_game.py tools/pc/sktr_game.ps1 tools/pc/sktr_mo2.py tools/pc/sktr_mo2.ps1 tools/pc/sktr_wwise.py tools/pc/sktr_wwise.ps1 tools/pc/sktr_shot.py tools/pc/sktr_capture_window.ps1 tools/pc/sktr_uia.py tools/pc/requirements-uia.txt tools/pc/harness tools/pc/tests/fakes141 tests/gates/WP-141/fixtures/game tests/gates/WP-141/fixtures/harness tests/gates/WP-141/bor tests/gates/WP-141/leaf-wp-141.2.md
  EXPECT: PUBLIC SAFE
  EVIDENCE: automatic-evidence=v1; definition-sha256=d8a0f06385827ac989d4d06e7c3c4dc827cdb61c2567932b95e047c52e043751; exit=0; EXPECT=matched; output-sha256=a0cb2147941d3bc2f58b55c3215a528c303b7f47d24dfe4bd996310359905238; output-bytes=36; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries
