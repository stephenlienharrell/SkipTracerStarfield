# Gates: leaf-wp-018.2 security, scanner and bounty-script gates on bor (PC shell, one automated session, one session with Stephen)

OWNS: tests/gates/WP-018/leaf-wp-018.2.md, tests/gates/WP-018/evidence/**, tests/gates/WP-018/proto/**, tests/gates/WP-141/records/evidence/dotnet-test.json, docs/parts/WP-018/gate-results.md

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo (the shell WP-002 recorded), per docs/parts/WP-018/bor-run.md: run the C# generator tests (tools/records/run_dotnet_tests.py; the new ScriptAliasPropertyTests), build the dev-only test plugin SkTr_Proto_WP018.esm (frozen lock, FormIDs of the WP-018 block 001400-0014FF) and read its script properties from its bytes, re-read the vanilla keys it names from Starfield.esm and SFBGS003.esm (read-only), compile and deploy the harness, then two game sessions: "sec" (PC free, quits itself: the vanilla SFBGS003_SQ_Bounty_QuestScript on three contract quests, then runtime alliances between our test hunter faction and the security factions of New Atlantis and Akila City, restored after each phase) and "scan" (Stephen at the PC, about 10 minutes: four test actors with different bounty setups, Stephen answers which showed red in the hand scanner); decide the three answers and record them with their branches. Windowless except the two sessions; no Creation Kit, no SF1Edit, no computer use.

WP-018 acceptance -> gate (MASTER-PLAN WP-018 block, snapshot tests/gates/WP-018/wp-018-block.md): "a runtime faction alliance makes New Atlantis UC security and Akila security fight beside a test hunter faction and stop after restore" -> B9 (G-07, with the enemy side and the baseline as controls); "a test actor shows the scanner red silhouette" -> B11 (G-24, actor A with nothing set as the control); "a test contract using SFBGS003_SQ_Bounty_QuestScript handles surrender" -> B8 (G-25, the killed alive-contract as the control); "Fallbacks per gate table" -> B12 (each answer Yes, Partial or No with its branch in tests/gates/WP-018/evidence/answers.json and docs/parts/WP-018/gate-results.md; a well-evidenced No meets it). The generator change the plugin needs -> B1, B3, B13; positive controls B1c, B3c.

- [ ] B0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-018/leaf-wp-018.2.md
  EXPECT: LEDGER LINT OK manual=0

- [ ] B1: the C# generator builds and every [Fact] of tools/records/SkTrRecords.Tests/ScriptAliasPropertyTests.cs passed on .NET 10, for the current C# source (run_dotnet_tests.py evidence; the whole-suite rule of WP-141 G10 included)
  CHECK: node tools/gates/wp-018/check-dotnet-aliasprop.mjs
  EXPECT: DOTNET ALIASPROP TESTS PASSED

- [ ] B1c: control: the .NET evidence of the source before WP-018 is flagged (stale source, no alias-property tests)
  CHECK: node tools/gates/wp-018/check-dotnet-aliasprop.mjs --evidence tests/gates/WP-018/fixtures/dotnet-test-before-wp018.json --must-flag
  EXPECT: DOTNET ALIASPROP CONTROL FLAGGED

- [ ] B2: the test plugin was built by the generator from tests/gates/WP-018/bor/proto (frozen lock): BUILD OK and VERIFY OK in the log, its hash recorded in tests/gates/WP-018/proto/SkTr_Proto_WP018.esm.sha256
  CHECK: node tools/gates/wp-018/check-bor-evidence.mjs --build
  EXPECT: BUILD EVIDENCE OK

- [ ] B3: the built plugin (the recorded hash), read from its bytes, carries every planned script property: the three contract quests the vanilla SFBGS003_SQ_Bounty_QuestScript with their alias properties on their own quest and planned alias IDs (BountyTargetAlias on alias 0), object properties with alias -1, the masters Starfield.esm and SFBGS003.esm
  CHECK: node tools/gates/wp-018/check-plugin.mjs --plugin E:/SkipTracerDev/scratch/WP018/out/SkTr_Proto_WP018.esm --expect-sha256-file tests/gates/WP-018/proto/SkTr_Proto_WP018.esm.sha256
  EXPECT: PLUGIN VMAD OK quests=4

- [ ] B3c: control: the same bytes with BountyAlive's BountyTargetAlias set to alias -1 and AlwaysAlive flipped are flagged
  CHECK: node tools/gates/wp-018/check-plugin.mjs --plugin E:/SkipTracerDev/scratch/WP018/out/SkTr_Proto_WP018.esm --control
  EXPECT: PLUGIN CONTROL FLAGGED

- [ ] B4: every vanilla key the plugin names that is not a placed reference is in Starfield.esm or SFBGS003.esm (read-only) with the listed signature and EditorID, except the engine values on the explicit list tests/gates/WP-018/vanilla/engine-values.txt (b22: Aggression 0002BC has no record, an engine value), which must have no other record
  CHECK: node tools/gates/wp-018/check-vanilla-keys.mjs --data "E:/SkipTracerDev/Stock Game/Data"
  EXPECT: VANILLA KEYS CONFIRMED keys=17 engine=1

- [ ] B5: the harness compiled with the CK's PapyrusCompiler.exe, without -release or -final
  CHECK: node tools/gates/wp-018/check-bor-evidence.mjs --compile
  EXPECT: COMPILE EVIDENCE OK

- [ ] B6: the MO2 mod SkTr-Proto-WP018 holds the recorded plugin and the compiled harness
  CHECK: node tools/gates/wp-018/check-bor-evidence.mjs --deploy
  EXPECT: DEPLOY EVIDENCE OK

- [ ] B7: session "sec" ran to the harness DONE line and quit by itself; sktr_game.py restored the profile and LOCALAPPDATA files and found MO2's overwrite empty (exit 0)
  CHECK: node tools/gates/wp-018/check-bor-evidence.mjs --session sec
  EXPECT: SESSION SEC EVIDENCE OK

- [ ] B8: G-25 decided (WP-018 acceptance: a test contract using SFBGS003_SQ_Bounty_QuestScript handles surrender): the sec log is complete (three contracts started, target in alias 0, amounts set, the alive target in combat before the surrender, both killed targets dead) and gives Yes, Partial or No with its findings
  CHECK: node tools/gates/wp-018/check-session.mjs --part bounty --log tests/gates/WP-018/evidence/session-sec/SkTr_Harness018.user.log
  EXPECT: BOUNTY DECIDED answer=

- [ ] B9: G-07 decided (WP-018 acceptance: a runtime faction alliance makes New Atlantis UC security and Akila security fight beside a test hunter faction and stop after restore): both cities reached, security actors found in the faction, all five phases logged, no guard joining in the baseline; Yes, Partial or No with its findings per city and side
  CHECK: node tools/gates/wp-018/check-session.mjs --part security --log tests/gates/WP-018/evidence/session-sec/SkTr_Harness018.user.log
  EXPECT: SECURITY DECIDED answer=

- [ ] B10: session "scan" ran to the harness DONE line after Stephen's answers and quit by itself (exit 0)
  CHECK: node tools/gates/wp-018/check-bor-evidence.mjs --session scan
  EXPECT: SESSION SCAN EVIDENCE OK

- [ ] B11: G-24 decided (WP-018 acceptance: a test actor shows the scanner red silhouette): four test actors with their setups, every answer given, the control A not answered red; Yes, Partial or No with which setups showed red and which scans reached the script
  CHECK: node tools/gates/wp-018/check-session.mjs --part scan --log tests/gates/WP-018/evidence/session-scan/SkTr_Harness018.user.log
  EXPECT: SCAN DECIDED answer=

- [ ] B12: the three answers, their findings, evidence hashes and proposed branches are recorded in tests/gates/WP-018/evidence/answers.json and in the answer block of docs/parts/WP-018/gate-results.md, equal to what the logs decide now
  CHECK: node tools/gates/wp-018/record-answer.mjs --check --doc
  EXPECT: ANSWERS RECORDED G-07=

- [ ] B13: regression: the WP-141 generator's .NET gate (leaf-wp-141.3 G10) passes again for the changed C# source
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs --evidence tests/gates/WP-141/records/evidence/dotnet-test.json --root tools/records
  EXPECT: RECORDS DOTNET TESTS PASSED

- [ ] B14: no file of WP-018, the bor evidence included, holds the banned word (D131), is a plugin or compiled script, or names a Windows user folder
  CHECK: node tools/gates/wp-018/check-hygiene.mjs
  EXPECT: HYGIENE OK
