# Gates: leaf-wp-005.1 WP-005 Core shells (cloud: record specs, scripts, FormID block, gate tools, harness, runbook, docs)

OWNS: tests/gates/WP-005/leaf-wp-005.1.md, plugin/records/core.yaml, plugin/records/formids.lock.json, tools/records/recordslib/planner.py, tools/records/records.config.json, tools/records/tests/test_blocks.py, scripts/Source/SkTr/CoreQuest.psc, scripts/Source/SkTr/Debug.psc, tools/gates/wp-005/**, tests/gates/WP-005/bor/**, tests/gates/WP-005/fixtures/**, tests/gates/WP-005/formid-block.md, tests/gates/WP-005/wp-005-block.md, tests/gates/WP-005/vanilla-homeship-excerpt.md, docs/parts/WP-005/**

Scope: everything of WP-005 the cloud can build and decide. Records as code (MASTER-PLAN section 2.2, PE-8): plugin/records/core.yaml specifies the eleven section 2.10 quests (start-game-enabled, nothing that can show in the journal), the SkTr_G_ globals and settings and the two Messages, with script properties filled by EditorID in name order (PE-3); FormIDs come from the WP-005 block 000800-0009FF allocated by the orchestrator (PE-1), which the planner now enforces per spec file (tools/records). The Papyrus sources drafted in prep-b1 (cd13e58, compiled on bor: 17 .pex) are reviewed and kept; CoreQuest gains a forms check on init and on every load. The in-game cases run text only on bor through tests/gates/WP-005/bor/wp005_runs.py and the dev-only harness SkTr_Harness005 (never under scripts/Source, never shipped). The built plugin, its export and SF1Edit readback, the compile and every in-game outcome are leaf-wp-005.2 (bor). Shared with WP-006: scripts/Source/SkTr/Debug.psc (only DebugQuestLocalID changed, to the locked ID); scripts/Source/SkTr/Test/ is WP-006's and untouched. docs/parts/WP-005/compile-flags.md: the skeleton is this leaf's, the results rows are leaf-wp-005.2's. All gates read committed files, so they re-verify on bor too.

WP-005 block (MASTER-PLAN, copied 2026-12-10; snapshot tests/gates/WP-005/wp-005-block.md):

> **WP-005 Core shells, logging, settings, DataVersion**
> - F/D: F-02, F-03, F-04, F-07 (shell) · D54, D88
> - Depends: 004 · Runs: C (scripts), PC-CK (records, compile) (B1)
> - Inputs: §2.4-2.10; `research/hunter-memory/00-synthesis.md` T2, T10.
> - Outputs: the eleven quests of §2.10 (ten before the final audit split `SkTr_Memory` from `SkTr_Roster`, P-10) with stub scripts; `SkTr:Log`; `SkTr_G_DebugMode`; settings globals and flags; `DataVersion` = 1 with an empty migration step. `docs/save-rules.md` content for the rules of §2.4 and §2.8 (guards, one bootstrap, due times, array cap, update rules; final audit P-12, P-13, P-17, P-28, RT-30, RT-34). Repo paths: `scripts/Source/SkTr/{Core,Log,Settings,Compat,Ledger,Director,Memory,Roster,Sides,Device,Alerts,Debug}/`, the Spriggit files of the §2.10 quests and `SkTr_G_*` globals, `tools/gates/wp-005/**`, `tests/gates/WP-005/**`.
> - Acceptance: compiles clean; in game (a `coc SkTr_TestCell` start from the main menu is a **scratch start**, not a new game; the existing save is a vanilla save made the same way before the plugin was enabled, or `NEW` once WP-008 has made it) the log has **exactly one `[Core] init` line per quest** after each of: a new game started from the menu with the plugin on, a mid-save install, five reloads, and quit to desktop and load (final audit P-12, P-15; was "log shows each quest's init once"); reloading the save runs the version check once and does nothing; with debug mode on, a debug Message shows on load; no `Debug.Notification`/`MessageBox` anywhere (grep). Added 2026-12-09 (final audit P-01, P-12; one gate each): one script is compiled with and without `-release`, both run, and what reaches the log is recorded in `docs/parts/WP-005/compile-flags.md` (runnable on evidence files); only `SkTr_Core` acts at start and calls the others' `Init()` in the §2.10 order (runnable on evidence files: the order of the init lines); all eleven quests are hidden (no journal entry) (manual: a screenshot of the journal); `SkTr_Memory` has no aliases (runnable: a Node scan of the record export).
> - Added 2026-12-10 (m0 contract rev 5, FH-5): main-menu New Game cannot be reached by Claude on the dev copy, so the "new game started from the menu" case is run by Stephen at the PC (§1.2 N25) and Claude reads the log; until then that case is recorded "not run" (not met), and a `coc` start counts only as a scratch start.

Acceptance clause -> gate: compiles clean -> leaf-wp-005.2 B7, B23 (Papyrus lint G3-G4 here); exactly one init line per quest after a new game from the menu -> leaf-wp-005.2 B22 (Stephen, manual, not run until he does it); after a mid-save install -> B13; after five reloads -> B14; after quit to desktop and load -> B16; scratch start (not a new game) -> B12; reloading runs the version check once and does nothing -> B15; debug Message on load -> G6 (the record: a HUD notice owned by Core) here, B18 (log) and B19 (screen, manual); no Debug.Notification/MessageBox -> G1-G2; compile with and without -release, recorded -> B20 (proven here by G20); only SkTr_Core acts at start, section 2.10 order -> G5 here, B12 and B17; all eleven quests hidden -> G6 (no name, stages, objectives or aliases) here, B21 (journal screenshot, manual); SkTr_Memory has no aliases -> G10-G12 here, B6 (record export); Outputs: eleven quests with stub scripts -> G6-G7; SkTr:Log, SkTr_G_DebugMode, settings globals and flags -> G8-G9; DataVersion = 1 with an empty migration step -> G5; save-rules content -> G17; Spriggit files of the quests and globals -> B4-B5; per-WP FormID block (section 1.1 rule 4, PE-1) -> G13-G14. Fix of 2026-12-10 (after the first bor run stopped at midsave with homeship=None, and B3/B23/B24 were blocked by the old own-FormID rule): the harness gives every coc session the vanilla Frontier as home ship through SQ_PlayerShip.ResetHomeShip, so the base save carries it (G32-G33, the driver half in G15); the B3/B23/B24 header checker agrees with the esm.mjs rule for own FormIDs (G34; since leaf-fid.1 own records are FD01xxxx); SkTr_Core's wait for the home ship is kept as MASTER-PLAN section 2.10 (P-12) asks and stays checked by G5. Gate tools of the PC leaf proven here: B6 by G12, B7 by G21, B11/B18 by G19, B12-B17 by G18, B20 by G20, B26 by G28; the runbook and PC ledger by G24-G27.

- [x] G0: this ledger passes strict lint with no error and no warning (every gate here is runnable)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-005/leaf-wp-005.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=5364345f8ad38e7a13e7cca4cbf358e795e1d40dc20db251e2c65fee89e7564b; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G1: acceptance "no Debug.Notification/MessageBox anywhere (grep)": no .psc under scripts/Source or the WP-005 harness calls Debug.Notification or Debug.MessageBox in code (any case, comments and strings ignored) (files=20 re-measured 2026-12-20 at the WP-006 integration: the pin said 18 and was already stale on the base at 19; WP-006 and WP-044 scripts together make 20)
  CHECK: node tools/gates/wp-005/check-no-notify.mjs
  EXPECT: NO NOTIFICATION OR MESSAGEBOX files=20
  EVIDENCE: automatic-evidence=v1; definition-sha256=f76fb4135b1ef6baff8457579706db312560420a9a7c16c6fe19e82ae935824c; exit=0; EXPECT=matched; output-sha256=d279edc774ff1fc316194f480a911b04ba36f6ebfb81b14ccfaff81ea0e7c008; output-bytes=39; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G2: positive control for G1: a fixture script with one Debug.Notification and one Debug.MessageBox call is flagged with both hits
  CHECK: node tools/gates/wp-005/check-no-notify.mjs tests/gates/WP-005/fixtures/notify-bad --must-flag 2
  EXPECT: CONTROL FLAGGED 2 HITS
  EVIDENCE: automatic-evidence=v1; definition-sha256=06f5e594d95a383e1230f227a506113459ce451099922da6474c7107160a6a64; exit=0; EXPECT=matched; output-sha256=39541dbe67c82ddbeb62f045a2df03203758edf6354bcd16070d7215a3c1f5ec; output-bytes=181; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G3: the static Papyrus lint passes on every shipped source (console safety, path rule of section 2.4, guards, array cap, OnQuestInit not OnInit, log strings inside level checks, SKTR| only in SkTr:Log)
  CHECK: node tools/gates/wp-005/lint-papyrus.mjs scripts/Source/SkTr scripts/Source/Fragments
  EXPECT: PAPYRUS LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=cf08ffee74fd1e4d29d0802e94fbe684544ba78190770b724c47a5e93be64c81; exit=0; EXPECT=matched; output-sha256=7604a26f27079b619cb46c8d89c2a919e7eb724bfed19cb118d99a3b552280e3; output-bytes=33; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G4: positive control for G3: the lint fixture set raises every lint rule
  CHECK: node tools/gates/wp-005/lint-papyrus.mjs tests/gates/WP-005/fixtures/lint-bad --must-flag-all
  EXPECT: CONTROL FLAGGED ALL RULES
  EVIDENCE: automatic-evidence=v1; definition-sha256=31c72a4cf8ccf8d585a2cf863b28500875b4b3bd5a3cb71be48cb2c91bd163d9; exit=0; EXPECT=matched; output-sha256=b2df3d0fa4a3780a1430fee626c69cb3a402e67f03f55096b07978aeb4d61d78; output-bytes=277; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G5: acceptance "only SkTr_Core acts at start and calls the others' Init() in the section 2.10 order" (source half) and Outputs "DataVersion = 1 with an empty migration step": Core's ManagersInOrder and ManagerName follow the section 2.10 order through the generator's plan, Core alone handles OnQuestInit and OnPlayerLoadGame, the managers are inert until Init, Core checks its forms and waits for the home ship, DATA_VERSION is 1 with no Migrate code
  CHECK: node tools/gates/wp-005/check-bootstrap.mjs
  EXPECT: BOOTSTRAP OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=389974c31d6eeb9f3f48576ddcefb1ab2a4ac9c8549f12c7461ae8a972366c3a; exit=0; EXPECT=matched; output-sha256=d19555f3d3328b07552ca5fc25e8e3b8fe36dac57d1fac4dfd895ed1283c88e9; output-bytes=425; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G6: Outputs "the eleven quests of section 2.10 with stub scripts" and acceptance "all eleven quests are hidden" (record half): the plan of plugin/records has exactly the eleven quests, each start-game-enabled with no name, stages, objectives or aliases, carrying exactly its scripts with every Mandatory property filled by a record of the right type, properties in name order (PE-3), the two Messages console-safe and owned by SkTr_Core, and SkTr:Debug's quest ID equal to the lock
  CHECK: node tools/gates/wp-005/check-spec.mjs
  EXPECT: WP-005 SPEC MATCHES SCRIPTS
  EVIDENCE: automatic-evidence=v1; definition-sha256=c276d7c52680e87f0279a8b16b65c67554f331e39a8069d916e748f109509626; exit=0; EXPECT=matched; output-sha256=05c37d67a2af7ca2c51b661dc2845b391a4f7131463552fc70e0e58c9e20baba; output-bytes=257; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G7: positive control for G6: the bad spec fixture raises all ten spec findings
  CHECK: node tools/gates/wp-005/check-spec.mjs --specs tests/gates/WP-005/fixtures/spec-bad --fixture --must-flag E_QUEST_SET,E_QUEST_SHAPE,E_SCRIPTS,E_MISSING_FILL,E_UNKNOWN_PROP,E_FILL_TYPE,E_ARRAY_FILL,E_ORDER,E_MESSAGE,E_DEBUG_ID
  EXPECT: CONTROL FLAGGED E_QUEST_SET,E_QUEST_SHAPE,E_SCRIPTS,E_MISSING_FILL,E_UNKNOWN_PROP,E_FILL_TYPE,E_ARRAY_FILL,E_ORDER,E_MESSAGE,E_DEBUG_ID
  EVIDENCE: automatic-evidence=v1; definition-sha256=3fee8e0104b6b79954eb771c50373481e489a2b149bc9625f0678d56c4d216a2; exit=0; EXPECT=matched; output-sha256=b3c00d861580ae42c187593941812d448e007cbcba4d3a9534d7248c58a0457d; output-bytes=1420; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G8: Outputs "SkTr:Log; SkTr_G_DebugMode; settings globals and flags": every section 2.9 layer flag and setting has its SkTr_G_ global with the plan's default, SkTr_G_DebugMode ships 0 and is not constant, SkTr_G_PluginVersion is constant and equals SCRIPT_VERSION, SkTr_G_LogLevel is in range, and no global is orphaned
  CHECK: node tools/gates/wp-005/check-globals.mjs
  EXPECT: GLOBALS AND SETTINGS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=263e7332494d13c78a2f6cc7578e648a1463a9b3f8e04dcc9acacb5b08c39b5a; exit=0; EXPECT=matched; output-sha256=f38df84c6aaa47f519815ce6cabbdc4094509a143e9284196212dde6685539ef; output-bytes=75; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G9: positive control for G8: the bad globals fixture raises all six globals findings
  CHECK: node tools/gates/wp-005/check-globals.mjs --specs tests/gates/WP-005/fixtures/globals-bad --fixture --must-flag E_FLAG,E_SETTING,E_DEBUGMODE,E_VERSION,E_LOGLEVEL,E_ORPHAN
  EXPECT: CONTROL FLAGGED E_FLAG,E_SETTING,E_DEBUGMODE,E_VERSION,E_LOGLEVEL,E_ORPHAN
  EVIDENCE: automatic-evidence=v1; definition-sha256=9c597d70ff4b4ac2f37afb01193e55fe14a729d70ef03edcb7d5fa80d6fd0241; exit=0; EXPECT=matched; output-sha256=a491fa1de50450aec379a23596b8d339622b39dec39fe11c28f51963819a1e68; output-bytes=423; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G10: acceptance "SkTr_Memory has no aliases" (plan half; the record export is leaf-wp-005.2 B6): the generator's plan gives SkTr_Memory no alias
  CHECK: node tools/gates/wp-005/check-memory-aliases.mjs --plan
  EXPECT: MEMORY HAS NO ALIASES source=plan
  EVIDENCE: automatic-evidence=v1; definition-sha256=7803fa286fb79942ad164864a27884d38006ec0f3785605997cb8f5e6dfb9ccd; exit=0; EXPECT=matched; output-sha256=f573cc4019bd55ff8b8d71e06f01cbc5e8a4c0e5b248e1658ad1064f67df2e3d; output-bytes=34; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G11: positive control for G10 (plan mode): a spec whose SkTr_Memory has an alias is flagged
  CHECK: node tools/gates/wp-005/check-memory-aliases.mjs --plan --specs tests/gates/WP-005/fixtures/spec-bad --fixture --must-flag
  EXPECT: CONTROL FLAGGED E_ALIASES
  EVIDENCE: automatic-evidence=v1; definition-sha256=fe18873248054c1971b8c4622a411f37eff867edd41d97af00f309fd65d6b6f3; exit=0; EXPECT=matched; output-sha256=35c47d58fa6cfc9ed9b38a59a1043b47bad23e632d42ae580db76a1f13afdeb9; output-bytes=63; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G12: positive control for leaf-wp-005.2 B6 (Spriggit mode): an export folder whose SkTr_Memory record has an Aliases list is flagged
  CHECK: node tools/gates/wp-005/check-memory-aliases.mjs --spriggit tests/gates/WP-005/fixtures/spriggit-memory-alias --must-flag
  EXPECT: CONTROL FLAGGED E_ALIASES
  EVIDENCE: automatic-evidence=v1; definition-sha256=11c00201e7ae5a7d66e163cf87cb512818f5e738c7b2117b40c521e540d92bc6; exit=0; EXPECT=matched; output-sha256=a807ab488530eb738f09c8b019595b4ab12f57ecf1368368bd6ff704c4849288; output-bytes=93; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G13: MASTER-PLAN section 1.1 rule 4 (PE-1): every WP-005 record is locked inside the block the orchestrator allocated to WP-005 (000800-0009FF, recorded in tools/records/records.config.json and tests/gates/WP-005/formid-block.md), the spec file names its block, and the planner refuses IDs outside it
  CHECK: node tools/gates/wp-005/check-formid-block.mjs
  EXPECT: FORMID BLOCK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=a82179a7b62a096b077325601e609dd0e1e195f7c7ce327648ffd5996c72d991; exit=0; EXPECT=matched; output-sha256=f56ea48bec55c791d9858a24cb7d392fa371c2a306a972a8b69c73185e7458fa; output-bytes=55; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G14: positive control for G13: a lock that puts SkTr_Core outside the WP-005 block is refused by the planner
  CHECK: node tools/gates/wp-005/check-formid-block.mjs --lock tests/gates/WP-005/fixtures/lock-out-of-block.json --must-flag
  EXPECT: CONTROL FLAGGED E_BLOCK
  EVIDENCE: automatic-evidence=v1; definition-sha256=5ccbd32e4bf31bbc0ab4cce70ef7ca4bdc1734f78b4745e8d52fd86cff9521c3; exit=0; EXPECT=matched; output-sha256=c8250288792a26e92e1e77f4abac7712fc83a448fe9ed41aae4ed2220b5982ee; output-bytes=255; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G15: the Python suites stay green: tools/records (with the FormID-block tests), tools/pc and the WP-005 run driver (counts re-measured 2026-12-20 at the WP-006 integration: the pin said records=130 pc=118 and was already stale on the base at records=143 pc=122; the merged WP-006 record and PC tests make records=153 pc=123); wave-2 integration 2026-12-21: the pin became floors plus an independently collected count, as in WP-006 b21 fix 5, because every wave-2 branch that adds a records test broke it (control: leaf-wave2-integrate.1)
  CHECK: node tools/gates/wp-005/run-py-tests.mjs
  EXPECT: PY TESTS OK floors=records>=153,pc>=123,wp005>=17 ran=collected
  EVIDENCE: automatic-evidence=v1; definition-sha256=605fdc246ab5aab25a195f0900c14d203e52b690df48d84627897b75c8bc8f1b; exit=0; EXPECT=matched; output-sha256=393957531fa3a0e89f441bdaff08c3630c54f0f1519a82e1a438274f45b66009; output-bytes=40; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G16: every engine function the shipped scripts call is in the engine-call citation table with its vanilla source
  CHECK: node tools/gates/wp-005/check-engine-calls.mjs
  EXPECT: ENGINE CALLS CITED
  EVIDENCE: automatic-evidence=v1; definition-sha256=a5c5fc9a87720515113fe3f0369b32f3c8994dadc0b34068c38451d6104cc961; exit=0; EXPECT=matched; output-sha256=c7b338e93702c86de671dd67ec697c0d2180e258f8a8fec89892da2d083f031e; output-bytes=48; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G17: Outputs "docs/save-rules.md content for the rules of sections 2.4 and 2.8": the WP-005 part states every rule with its audit id, each in one bullet
  CHECK: node tools/gates/wp-005/check-save-rules-part.mjs docs/parts/WP-005/save-rules.md
  EXPECT: SAVE RULES PART OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=a1e5c2425ffe2f3e06abff217cda48767ce219680c0c95c02d9ac4d5897e9d06; exit=0; EXPECT=matched; output-sha256=94baa0d39cad767b634b0f7ca1e7b50f9b6ba484a1fa1af9911b9a14fb35bd4b; output-bytes=39; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G18: the init-log check of leaf-wp-005.2 B12-B17 passes good scenario logs and fails duplicate, missing, out-of-order, stopped and load-did-something logs, in the retail timestamp form with folded case, per check and per log
  CHECK: node tools/gates/wp-005/prove-init-log-check.mjs
  EXPECT: INIT LOG CHECK PROVEN
  EVIDENCE: automatic-evidence=v1; definition-sha256=6463e48928e1fa01a70fc1704b7cf98b6e52575b7b3def2cd0d7a1c721c138b6; exit=0; EXPECT=matched; output-sha256=4c0764bbf70ff6dc4534937c81baf9494180d17228be664f5f2fe8ad578e61d0; output-bytes=522; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G19: the sessions check of leaf-wp-005.2 B11 and B18 passes a good evidence set and fails a nonzero exit, a FAIL line, a fail count, no DONE, no or an older Papyrus log, a wrong session or mode, a missing expected line and a present absent line
  CHECK: node tools/gates/wp-005/prove-sessions-check.mjs
  EXPECT: SESSIONS CHECK PROVEN
  EVIDENCE: automatic-evidence=v1; definition-sha256=eacc535341792ec452265fbe521539a6b848e6bc22027a2d55268080b5bb4688; exit=0; EXPECT=matched; output-sha256=ccd85912500e32c848b9c2ac038bb2269490fe6c32dffd80f552d57698b8c2d8; output-bytes=345; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G20: the compile-flags check of leaf-wp-005.2 B20 passes consistent evidence recorded in the doc and fails a wrong doc row, a release command without -release, a release run on the dev .pex, equal .pex and a log that was off
  CHECK: node tools/gates/wp-005/prove-compile-flags-check.mjs
  EXPECT: COMPILE FLAGS CHECK PROVEN
  EVIDENCE: automatic-evidence=v1; definition-sha256=0c40bd97080b656578bab104b1e05301151518b7937a95c53052bfc5c6323cc4; exit=0; EXPECT=matched; output-sha256=4f1464023828a1e2b46167f4e0bbfca7e69870747d31fcf894f9e93ef9436627; output-bytes=195; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G21: the dev-build check of leaf-wp-005.2 B7 passes a consistent fixture and fails a -release dev compile, a script not compiled, a failed compile and a deployed plugin that is not the recorded one
  CHECK: node tools/gates/wp-005/prove-dev-build-check.mjs
  EXPECT: DEV BUILD CHECK PROVEN
  EVIDENCE: automatic-evidence=v1; definition-sha256=49ce76f9464860b1227427e020ddd591bc6bed96abec27afbc905e264c640f0c; exit=0; EXPECT=matched; output-sha256=6cc47b858da97d12ee3e691885f2084d09f963f59f678640d6898dc024aa0457; output-bytes=171; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G22: the dev-only harness of the in-game runs lives outside scripts/Source, reaches Skip Tracer only by the locked local IDs, declares exactly the spec's properties in name order, has Starfield.esm as its only master and writes only SKTR|H005 lines before it quits the game
  CHECK: node tools/gates/wp-005/check-harness.mjs
  EXPECT: HARNESS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ac7b857a8fc015559a05c5806d302cb46235a32f9b89111a5fbe8dc64061b730; exit=0; EXPECT=matched; output-sha256=f2d8b7364d254209d2eb30b1c17361895c4ed6a7eff67a2ef9801fcc306c058f; output-bytes=45; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G23: positive control for G22: a harness spec with a wrong Core ID and a wrong property type is flagged
  CHECK: node tools/gates/wp-005/check-harness.mjs --spec tests/gates/WP-005/fixtures/harness-bad/harness005.yaml --must-flag
  EXPECT: CONTROL FLAGGED E_IDS,E_MASTERS,E_PROPS
  EVIDENCE: automatic-evidence=v1; definition-sha256=31a27728d9a858c8e44b0d0167fbf267494a009cbedba7ebe2ab08b3d7d1891e; exit=0; EXPECT=matched; output-sha256=7088ad2df0e288e343f84a8ee096e6e7bf2afd8810a5a5e678cf90c373dbcf87; output-bytes=40; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G24: the bor runbook and the PC ledger agree: three parts with minutes, every PC gate labelled windowless or PC free and named on a Gates line, no windowless gate in the window part, manual gates PC free
  CHECK: node tools/gates/wp-005/check-runbook.mjs
  EXPECT: RUNBOOK OK gates=25 windowless=12 pcfree=13
  EVIDENCE: automatic-evidence=v1; definition-sha256=a12809e4f9e6d67a4cae06a06d3d7b696fc85de97025e2ec4c7766058de24a4a; exit=0; EXPECT=matched; output-sha256=516d58c979a9cd0fb3e945a60ce54e5d48a64737659b1428f12acb9a73eb71a7; output-bytes=64; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G25: positive control for G24: a runbook that drops a gate is flagged
  CHECK: node tools/gates/wp-005/check-runbook.mjs --runbook tests/gates/WP-005/fixtures/runbook-bad/bor-run.md --must-flag E_COVER
  EXPECT: CONTROL FLAGGED E_COVER
  EVIDENCE: automatic-evidence=v1; definition-sha256=72d1c45c9d68ae639ded3850b07b65795b29cb0850547b2750b1c3c99e1eb8c6; exit=0; EXPECT=matched; output-sha256=46271d5642c2123e29144a041231ede33516f288340cc65a8d12fddd42c56a19; output-bytes=24; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G26: positive control for G24: a runbook that names a windowless gate in the window part is flagged
  CHECK: node tools/gates/wp-005/check-runbook.mjs --runbook tests/gates/WP-005/fixtures/runbook-bad/bor-run.md --must-flag E_WINDOW
  EXPECT: CONTROL FLAGGED E_WINDOW
  EVIDENCE: automatic-evidence=v1; definition-sha256=eed820de2d4cab2b1f74d4f8f8af5ca661a70c46d3e55dacd0119ea79cf449b4; exit=0; EXPECT=matched; output-sha256=d9a99947259612139cf4f0a1187c3bf72fc721152c478c277549bf905be10085; output-bytes=25; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G27: the PC ledger passes strict lint with no error and no warning except the manual-gate warnings of B19, B21 and B22
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-005/leaf-wp-005.2.md --manual B19
  EXPECT: LEDGER LINT OK manual=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=9391c1fb8b629513a19b197d68d8732c8825e3c67a983151ef6ede851ef2abdf; exit=0; EXPECT=matched; output-sha256=955236fc6942146a3d7021742c91b255e69ea67ba9964a04629acb9a7d59a7bd; output-bytes=24; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G28: the record-folder check of leaf-wp-005.2 B26 flags a file under a folder named *.esm that a plain git add skipped
  CHECK: node tools/gates/wp-005/check-tracked.mjs --control
  EXPECT: CONTROL FLAGGED UNTRACKED
  EVIDENCE: automatic-evidence=v1; definition-sha256=557e1ceb9edbf5408787ae4698c5f9d2018279387c937672ad0d33b9457151e8; exit=0; EXPECT=matched; output-sha256=94c57acccf123319c4dfe970446733e6542a8400584dd19403a6c7604a7151e5; output-bytes=26; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G29: every committed fixture of this leaf is in git, including the Spriggit-shaped one under a folder named *.esm
  CHECK: node tools/gates/wp-005/check-tracked.mjs --paths tests/gates/WP-005/fixtures,tests/gates/WP-005/bor
  EXPECT: TRACKED OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=b1a490363d802f1f1ce6d527b8f36b6f42137923b9e11e52483cf0f38390de7a; exit=0; EXPECT=matched; output-sha256=2c3cfe441c5866093109e5f41edf9cfd17c407a6f24a3567eea3a218b935a9f8; output-bytes=20; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G30: no file this leaf owns holds the banned word of AGENTS.md (names, IDs, scripts, docs, fixtures)
  CHECK: node tools/gates/wp-005/check-banned-word.mjs
  EXPECT: BANNED WORD ABSENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=4ac07c50508e914fe379baa1f821dd27937cc19b46a26df4c528c9157bfbdb76; exit=0; EXPECT=matched; output-sha256=11de390a7a1bdc74d1e61818d581e19b29c4ddca2dede4635e53ae3eafb88ebd; output-bytes=38; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G31: positive control for G30: a temp file holding the banned word is flagged and a clean one is not
  CHECK: node tools/gates/wp-005/check-banned-word.mjs --control
  EXPECT: CONTROL FLAGGED BANNED WORD
  EVIDENCE: automatic-evidence=v1; definition-sha256=f415c940f9409b533b067cc7eedcd8c01a2b0080e87a1f1ff8b6c334e0f46d89; exit=0; EXPECT=matched; output-sha256=92faa647c5ad225d7cca81a0cf8e2489185a2fe6ce0ff0716547765b737dde75; output-bytes=28; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G32: the dev harness gives a coc start a home ship the way the game does and only where it must: HomeShipQuestId is the vanilla SQ_PlayerShip (Starfield.esm 000174A2), GiveShip waits for the quest to run and calls its ResetHomeShip with its Frontier_ModularREF and places the ship with debugMovePlayerShip, no vanilla helper that can open a MessageBox is called and the home ship is never set around the quest, GiveShip runs only under GiveHomeShip and before the vanilla save and before the wait for Core, the vanilla save is skipped after a failed check, wp005_runs.py gives the ship exactly to the coc sessions vanilla, scratch and flagsrel, and the harness and the handbook notes cite the vanilla tag and lines that tests/gates/WP-005/vanilla-homeship-excerpt.md holds
  CHECK: node tools/gates/wp-005/check-homeship.mjs
  EXPECT: HOMESHIP OK sessions=vanilla,scratch,flagsrel
  EVIDENCE: automatic-evidence=v1; definition-sha256=ccef59b88d5b713630cd03bb1d003b127eb2d80fd3bc44bf1138cd1a2bcb501c; exit=0; EXPECT=matched; output-sha256=bac0d7317ebc60b226ad94835c918c4a72b385b24eb322d6b4e5891371866807; output-bytes=55; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G33: positive control for G32: a broken harness copy (MessageBox helper, direct TrySetPlayerHomeSpaceShip, GiveShip outside If GiveHomeShip), a spec with the wrong quest ID, a session list that gives the ship to a load session and not to flagsrel, and notes without the cites raise all five findings
  CHECK: node tools/gates/wp-005/check-homeship.mjs --psc tests/gates/WP-005/fixtures/homeship-bad/SkTr_Harness005.psc --spec tests/gates/WP-005/fixtures/homeship-bad/harness005.yaml --notes tests/gates/WP-005/fixtures/homeship-bad/handbook-notes.md --sessions-json tests/gates/WP-005/fixtures/homeship-bad/sessions.json --must-flag E_QUEST,E_CALL,E_FLOW,E_SESSIONS,E_CITE
  EXPECT: CONTROL FLAGGED E_QUEST,E_CALL,E_FLOW,E_SESSIONS,E_CITE
  EVIDENCE: automatic-evidence=v1; definition-sha256=22f28b6e39ca78e89bdfe7588699113d25f4df303532901f4fa8579082de1faf; exit=0; EXPECT=matched; output-sha256=06846211f89a584d02db701f249fc1763b6a030465eb0860ceeb0dc97c09ea94; output-bytes=56; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G34: the header checker of leaf-wp-005.2 B3 and of tools/build.ps1 (B23/B24) agrees with the esm.mjs rule (changed by leaf-fid.1, docs/parts/FID/research.md): own records of a medium plugin are FD + the number of medium masters, FD01 here: the 28 records of the first bor build (frozen copy of its esm-check output) are exactly the lock IDs, a header-only rebuild of them under FD01 passes esm-check.mjs in the B3 form and in the build.ps1 form with own=28, and the controls under 01 (the full style the first build used), 02, FD02, 00 and FD00 are flagged on every record
  CHECK: node tools/gates/wp-005/check-own-index.mjs
  EXPECT: OWN INDEX OK records=28 own=28 index=FD01
  EVIDENCE: automatic-evidence=v1; definition-sha256=9d23ddefcb9ae1c3eb4704e3bd77a0484369c1e95c2375bf6aead4e616b1866f; exit=0; EXPECT=matched; output-sha256=5ca55ac3d74be52b7e4b164ec8a54c6196303c3d57fa0fe9498a88cd470cb316; output-bytes=395; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries

- [x] G35: every committed fixture of the fix is in git (the home-ship control and the frozen bor header output)
  CHECK: node tools/gates/wp-005/check-tracked.mjs --paths tests/gates/WP-005/fixtures/homeship-bad,tests/gates/WP-005/fixtures/own-index,tests/gates/WP-005/vanilla-homeship-excerpt.md
  EXPECT: TRACKED OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=00684f5fd179d68303fb38786846e0f1c5ee8f27a45c56f1478884c4e96b7310; exit=0; EXPECT=matched; output-sha256=b6b164d1c8eff92387398d5d34cf6d374d3937a693290683fa8902f9025fedd3; output-bytes=19; shell=/bin/sh; cwd=/root/k006; path=2f8aee4df09c/17 entries
