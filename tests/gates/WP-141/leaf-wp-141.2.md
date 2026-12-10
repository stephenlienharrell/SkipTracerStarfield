# Gates: leaf-wp-141.2 WP-141 text-only repo tools (cloud; fixture tests here, live runs on bor are leaf 141.5)

OWNS: tools/pc/sktr_game.py, tools/pc/sktr_game.ps1, tools/pc/sktr_mo2.py, tools/pc/sktr_mo2.ps1, tools/pc/sktr_wwise.py, tools/pc/sktr_wwise.ps1, tools/pc/sktr_shot.py, tools/pc/sktr_capture_window.ps1, tools/pc/sktr_uia.py, tools/pc/requirements-uia.txt, tools/pc/harness/**, tools/pc/tests/test_sktr_game.py, tools/pc/tests/test_sktr_mo2.py, tools/pc/tests/test_sktr_wwise.py, tools/pc/tests/test_sktr_shot.py, tools/pc/tests/test_sktr_uia.py, tools/pc/tests/fakes141/**, tools/gates/wp-141/check-tool-tests.mjs, tools/gates/wp-141/check-game-session.mjs, tools/gates/wp-141/check-harness.mjs, tools/gates/wp-141/check-map-tools.mjs, tests/gates/WP-141/leaf-wp-141.2.md, tests/gates/WP-141/fixtures/game/**, tests/gates/WP-141/fixtures/harness/**, tests/gates/WP-141/bor/**, tests/gates/WP-037/bor/run-ps1-fixtures.ps1

Scope: the text-only tools of docs/parts/WP-141/brief.md §4 leaf 141.2, built from the WP-205 probes (tools/pc/probe/: P2, P2b, P3, P7, P9, P10) with the logic in Python (tested here on fixtures and fakes; the venv path on bor) and thin PowerShell 5.1 wrappers in the pattern of sktr_xedit.ps1: sktr_game (MO2 closed check, INI and list backup/edit/restore, per-case startup bat, launch through ModOrganizer.exe run -e, wait for the harness DONE line, self quit or kill at timeout, log collection, %LOCALAPPDATA%\Starfield ContentCatalog.txt and Pipeline.cache backed up to the E:\SkipTracerBackup\ session folder before and ContentCatalog.txt restored from it after, with the localappdata-* records tools/gates/wp-002/check-contentcatalog.mjs reads); sktr_mo2 (profile list edits with MO2 closed, packed-clean install by unzip, the engine load-order rule, run -e / run <exe> command lines); sktr_wwise (WwiseConsole convert-external-source batch with N in = N out and each .wem RIFF tag 0xFFFF, mono, 44100 Hz); sktr_shot (PrintWindow capture of one process window, no screen-region fallback in that mode, non-black fraction measured from the PNG); sktr_uia (read-only UIA dump and find; invoke kept behind an explicit unproven flag because P9 proved reads only); the dev-only harness Papyrus scripts SkTr_Test* (outside scripts/Source, so the build never compiles or packs them). The live run of each tool on bor, the §6.2 smoke test end to end and the release-build listing on a real build are leaf 141.5. pwsh is not in this container: the wrappers get WP-037's static check here and run on bor through tests/gates/WP-037/bor/run-ps1-fixtures.ps1 (extended additively by this leaf; a handoff, not a gate). The records-as-code generator that fills the harness properties is leaf 141.3.

- [ ] G0: this ledger has zero lint findings in strict mode
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict tests/gates/WP-141/leaf-wp-141.2.md
  EXPECT: LINT OK
  EVIDENCE: pending

- [ ] G1: acceptance (each new tool passes its own tests on fixtures in the cloud): the unit tests of sktr_game, sktr_mo2, sktr_wwise, sktr_shot and sktr_uia all run and pass with none skipped, and each tool file named in the brief exists
  CHECK: node tools/gates/wp-141/check-tool-tests.mjs
  EXPECT: WP-141 TOOL TESTS OK
  EVIDENCE: pending

- [ ] G2: sktr_game end to end on a fake MO2 + fake game: the bat lands in the game root, the profile INIs and lists are edited for the run and restored byte-identical, the harness DONE line is seen, EXIT_REASON=SELF, the logs are collected, ContentCatalog.txt (rewritten by the fake game) is backed up to the session folder under the backup root before launch and restored from that copy with the pre-session hash, and the localappdata-* records are in the sktr-listing v1 format of WP-002
  CHECK: node tools/gates/wp-141/check-game-session.mjs --scenario self-quit
  EXPECT: GAME SESSION self-quit OK
  EVIDENCE: pending

- [ ] G3: sktr_game when the game hangs: it is killed at the timeout, EXIT_REASON=KILLED_AT_TIMEOUT, the run exits nonzero, and the INIs, lists, bat and ContentCatalog.txt are still restored
  CHECK: node tools/gates/wp-141/check-game-session.mjs --scenario hang
  EXPECT: GAME SESSION hang OK
  EVIDENCE: pending

- [ ] G4: sktr_game refuses to start while MO2, the game or the CK runs, and then writes nothing (no backup, no bat, no INI change)
  CHECK: node tools/gates/wp-141/check-game-session.mjs --scenario busy
  EXPECT: GAME SESSION busy OK
  EVIDENCE: pending

- [ ] G5: positive control (brief §5): the session-record check flags a session whose ContentCatalog.txt was restored from a scratch copy instead of the backup-root session folder
  CHECK: node tools/gates/wp-141/check-game-session.mjs --records tests/gates/WP-141/fixtures/game/bad-restored-from-scratch --must-flag E_NO_BACKUP
  EXPECT: CONTROL FLAGGED E_NO_BACKUP
  EVIDENCE: pending

- [ ] G6: positive control: the session-record check flags a restored ContentCatalog.txt whose hash differs from the pre-session hash
  CHECK: node tools/gates/wp-141/check-game-session.mjs --records tests/gates/WP-141/fixtures/game/bad-restore-hash --must-flag E_CHANGED
  EXPECT: CONTROL FLAGGED E_CHANGED
  EVIDENCE: pending

- [ ] G7: sktr_mo2 reproduces the bor P10 load-order result from its evidence file: the effective order the tool computes from the WANTED list (core masters first, BlueprintShips last) equals the list SF1Edit loaded under MO2
  CHECK: node tools/gates/wp-141/check-tool-tests.mjs --p10 tests/gates/WP-205/evidence/P10/packed-install.txt
  EXPECT: P10 LOAD ORDER REPRODUCED
  EVIDENCE: pending

- [ ] G8: sktr_uia finds the MO2 Run button by its automation id in the bor P9 dump, read only (no input method of the fake tree is called by dump or find)
  CHECK: node tools/gates/wp-141/check-tool-tests.mjs --p9 tests/gates/WP-205/evidence/P9/uia-mo2.txt
  EXPECT: P9 MO2 RUN BUTTON FOUND
  EVIDENCE: pending

- [ ] G9: the harness scripts exist outside scripts/Source (so tools/build.ps1, which compiles only scripts\Source, never ships them), log only through Debug.TraceUser/Debug.Trace, never use Debug.Notification, Debug.MessageBox or Debug.ExecuteConsole, write a SKTR|DONE line and quit by Debug.QuitGame only when asked, and no SkTr_Test file is under scripts/Source
  CHECK: node tools/gates/wp-141/check-harness.mjs
  EXPECT: HARNESS DEV-ONLY OK
  EVIDENCE: pending

- [ ] G10: positive control: the release-listing half of the harness check flags a package listing that holds a SkTr_Test script
  CHECK: node tools/gates/wp-141/check-harness.mjs --listing tests/gates/WP-141/fixtures/harness/bad-release-listing.txt --must-flag E_HARNESS_IN_RELEASE
  EXPECT: CONTROL FLAGGED E_HARNESS_IN_RELEASE
  EVIDENCE: pending

- [ ] G11: positive control: the harness check flags a harness script that uses Debug.ExecuteConsole (FAILED in retail, P2c) or Debug.Notification
  CHECK: node tools/gates/wp-141/check-harness.mjs --harness-dir tests/gates/WP-141/fixtures/harness/bad-scripts --must-flag E_FORBIDDEN_CALL
  EXPECT: CONTROL FLAGGED E_FORBIDDEN_CALL
  EVIDENCE: pending

- [ ] G12: the four new PowerShell wrappers pass WP-037's static check (PowerShell 5.1 syntax only, ASCII, CRLF, venv Python only, every parameter forwarded to a flag the Python tool accepts, listed in the bor fixture runner)
  CHECK: node tools/gates/wp-037/check-ps1.mjs tools/pc/sktr_game.ps1 tools/pc/sktr_mo2.ps1 tools/pc/sktr_wwise.ps1 tools/pc/sktr_xedit.ps1 tools/pc/sktr_ck_harvest.ps1
  EXPECT: PS1 STATIC OK
  EVIDENCE: pending

- [ ] G13: integration: WP-037's whole tools/pc suite still passes with the new tools in it (every tool of plan/03 §4.1 present, every test run, none skipped)
  CHECK: node tools/gates/wp-037/check-tools.mjs tests/gates/WP-037/plan03-4.1-snapshot.md
  EXPECT: TOOLS PRESENT AND TESTED
  EVIDENCE: pending

- [ ] G14: integration: tools/pc stays Windows-portable (AST scan: no POSIX-only module or call, no shell=True, every text open names an encoding)
  CHECK: node tools/gates/wp-037/check-windows-portable.mjs tools/pc
  EXPECT: WINDOWS PORTABLE
  EVIDENCE: pending

- [ ] G15: integration: no tool under tools/pc opens a network connection (WP-037 static and run-time check)
  CHECK: node tools/gates/wp-037/check-no-network.mjs tools/pc
  EXPECT: NO NETWORK
  EVIDENCE: pending

- [ ] G16: integration: no tool under tools/pc writes, runs or copies anything under the modlist tree (WP-037 guard check)
  CHECK: node tools/gates/wp-037/check-no-wabbajack.mjs tools/pc
  EXPECT: NO WABBAJACK
  EVIDENCE: pending

- [ ] G17: integration with leaf 141.1: every repo tool the GUI-step map names as a route exists in tools/pc, and every new 141.2 tool is named by at least one map row
  CHECK: node tools/gates/wp-141/check-map-tools.mjs --map docs/parts/WP-141/gui-step-map.md
  EXPECT: MAP TOOLS EXIST
  EVIDENCE: pending

- [ ] G18: the leaf's files are safe for the public repo: no forbidden title word, no Windows user folder other than the USER placeholder, no e-mail address, no Steam ID
  CHECK: node tools/gates/wp-141/check-public.mjs tools/pc/sktr_game.py tools/pc/sktr_game.ps1 tools/pc/sktr_mo2.py tools/pc/sktr_mo2.ps1 tools/pc/sktr_wwise.py tools/pc/sktr_wwise.ps1 tools/pc/sktr_shot.py tools/pc/sktr_capture_window.ps1 tools/pc/sktr_uia.py tools/pc/requirements-uia.txt tools/pc/harness tools/pc/tests/fakes141 tests/gates/WP-141/fixtures/game tests/gates/WP-141/fixtures/harness tests/gates/WP-141/bor tests/gates/WP-141/leaf-wp-141.2.md
  EXPECT: PUBLIC SAFE
  EVIDENCE: pending
