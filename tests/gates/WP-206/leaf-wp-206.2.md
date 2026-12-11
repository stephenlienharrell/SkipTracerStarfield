# Gates: leaf-wp-206.2 generated multi-alias quests on bor (PC shell, then one short game session)

OWNS: tests/gates/WP-206/leaf-wp-206.2.md, tests/gates/WP-206/evidence/**, tests/gates/WP-206/proto/**, tests/gates/WP-141/records/evidence/dotnet-test.json

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo (the shell WP-002 recorded), per docs/parts/WP-206/bor-run.md: run the C# generator tests (tools/records/run_dotnet_tests.py; the new AliasLayoutTests read the written bytes), build the dev-only test plugin SkTr_Proto_WP206.esm with the fixed generator, check its QUST alias bytes and the bytes of vanilla multi-alias quests in Starfield.esm (read-only) with tools/gates/wp-206/qust-alias-layout.mjs, compile and deploy the harness, then (PC free, about 5 minutes) one self-quitting game session in which the harness logs GetAlias(i) for i = 0..3 (and the None control i = 4), ForceRefTo and GetReference on each alias of six test quests: three in the generator's layout (4 reference aliases in ID order; the same out of order; reference + location), three in broken layouts (no VTCK, no ALFG, the b12 layout). Windowless except the one game session; no Creation Kit, no SF1Edit, no computer use.

WP-206 acceptance -> gate (MASTER-PLAN WP-206 block, copied whole into leaf-wp-206.1): byte-level comparison against vanilla multi-alias quests with the difference named -> leaf-wp-206.1 G1 (cloud, SF1Edit trees) and here B4/B4s (bytes of Starfield.esm); the generator fix -> leaf-wp-206.1 G6-G9 and here B1 (C# tests), B3, B3v, B3a (bytes of the built plugin); a harness session logging GetAlias(i) for i = 0..N-1 on a 4-alias generated quest, every alias resolving to itself -> B8; the yes/no answer and its branch recorded (verify-package rule: a well-evidenced No meets it) -> B10. Positive controls: B1c (stale .NET evidence), B3v/B3a (probe quests flagged in the built bytes), B9 (the b12 layout reproduces the failure in game; if it does not, the layout was not the cause and B9 stays unmet, which is a finding).

- [ ] B0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-206/leaf-wp-206.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: pending

- [ ] B1: the C# generator builds and every [Fact] of tools/records/SkTrRecords.Tests/AliasLayoutTests.cs passed on .NET 10, for the current C# source (run_dotnet_tests.py evidence; the whole-suite rule of WP-141 G10 included)
  CHECK: node tools/gates/wp-206/check-dotnet-alias.mjs
  EXPECT: DOTNET ALIAS TESTS PASSED
  EVIDENCE: pending

- [ ] B1c: control: the .NET evidence of the source before WP-206 is flagged (stale source, no alias tests)
  CHECK: node tools/gates/wp-206/check-dotnet-alias.mjs --evidence tests/gates/WP-206/fixtures/dotnet-test-before-wp206.json --must-flag
  EXPECT: DOTNET ALIAS CONTROL FLAGGED
  EVIDENCE: pending

- [ ] B2: the test plugin was built by the generator from tests/gates/WP-206/bor/proto (frozen lock): BUILD OK and VERIFY OK in the log, its hash recorded in tests/gates/WP-206/proto/SkTr_Proto_WP206.esm.sha256
  CHECK: node tools/gates/wp-206/check-bor-evidence.mjs --build
  EXPECT: BUILD EVIDENCE OK
  EVIDENCE: pending

- [ ] B3: the built plugin (the recorded hash) holds the vanilla alias layout in the three generator-layout quests, each with at least 4 aliases: ANAM before the first alias and above every ID; ALST/ALLS ALID FNAM ALFG first; VTCK last before ALED in every reference alias
  CHECK: node tools/gates/wp-206/qust-alias-layout.mjs --plugin E:/SkipTracerDev/scratch/WP206/out/SkTr_Proto_WP206.esm --expect-sha256-file tests/gates/WP-206/proto/SkTr_Proto_WP206.esm.sha256 --quest SkTr_Proto206_Fixed,SkTr_Proto206_Order,SkTr_Proto206_Mixed --min-aliases 4 --check
  EXPECT: QUST ALIAS LAYOUT OK
  EVIDENCE: pending

- [ ] B3v: control: in the same file the noVtck and b12 probe quests are flagged for the missing VTCK
  CHECK: node tools/gates/wp-206/qust-alias-layout.mjs --plugin E:/SkipTracerDev/scratch/WP206/out/SkTr_Proto_WP206.esm --expect-sha256-file tests/gates/WP-206/proto/SkTr_Proto_WP206.esm.sha256 --quest SkTr_Proto206_NoVtck,SkTr_Proto206_B12 --must-flag E_NO_VTCK
  EXPECT: LAYOUT CONTROL FLAGGED E_NO_VTCK
  EVIDENCE: pending

- [ ] B3a: control: in the same file the noAlfg and b12 probe quests are flagged for the missing ALFG
  CHECK: node tools/gates/wp-206/qust-alias-layout.mjs --plugin E:/SkipTracerDev/scratch/WP206/out/SkTr_Proto_WP206.esm --expect-sha256-file tests/gates/WP-206/proto/SkTr_Proto_WP206.esm.sha256 --quest SkTr_Proto206_NoAlfg,SkTr_Proto206_B12 --must-flag E_NO_ALFG
  EXPECT: LAYOUT CONTROL FLAGGED E_NO_ALFG
  EVIDENCE: pending

- [ ] B4: byte-level vanilla comparison: the multi-alias quests MS04, SE_ZW08, SE_ZW14 and SE_ZW15 in Starfield.esm (read-only) pass the same layout rules as B3
  CHECK: node tools/gates/wp-206/qust-alias-layout.mjs --plugin "E:/SkipTracerDev/Stock Game/Data/Starfield.esm" --quest MS04,SE_ZW08,SE_ZW14,SE_ZW15 --min-aliases 2 --check
  EXPECT: QUST ALIAS LAYOUT OK
  EVIDENCE: pending

- [ ] B4s: the byte-level statistics over every quest with aliases in Starfield.esm are recorded (tests/gates/WP-206/evidence/vanilla-stats.txt: reference aliases with ALFG fourth and with VTCK last, location aliases with ALFG fourth, the first deviations listed)
  CHECK: node tools/gates/wp-206/check-bor-evidence.mjs --stats
  EXPECT: VANILLA STATS RECORDED
  EVIDENCE: pending

- [ ] B5: the harness compiled with the CK's PapyrusCompiler.exe, without -release or -final
  CHECK: node tools/gates/wp-206/check-bor-evidence.mjs --compile
  EXPECT: COMPILE EVIDENCE OK
  EVIDENCE: pending

- [ ] B6: the MO2 mod SkTr-Proto-WP206 holds the recorded plugin and the compiled harness
  CHECK: node tools/gates/wp-206/check-bor-evidence.mjs --deploy
  EXPECT: DEPLOY EVIDENCE OK
  EVIDENCE: pending

- [ ] B7: the game session ran to the harness DONE line and quit by itself; sktr_game.py restored the profile and LOCALAPPDATA files and found MO2's overwrite empty (exit 0)
  CHECK: node tools/gates/wp-206/check-bor-evidence.mjs --session
  EXPECT: SESSION EVIDENCE OK
  EVIDENCE: pending

- [ ] B8: WP-206 acceptance: on every generated quest in the vanilla layout (4 reference aliases in ID order; the same written out of order; reference + location) GetAlias(i) returns alias i (its own name, on its own quest, as a ReferenceAlias or LocationAlias) for every ID, GetAlias of the next ID returns None, and ForceRefTo then GetReference gives back the marker forced into each reference alias
  CHECK: node tools/gates/wp-206/check-session.mjs --log tests/gates/WP-206/evidence/session/SkTr_Harness206.user.log --out tests/gates/WP-206/evidence/session-result.txt
  EXPECT: ALIASES RESOLVE OK
  EVIDENCE: pending

- [ ] B9: in-game positive control: the 4-alias quest in the b12 layout (no ALFG, no VTCK) does not resolve, so the harness sees the WP-021 failure when it is present
  CHECK: node tools/gates/wp-206/check-session.mjs --log tests/gates/WP-206/evidence/session/SkTr_Harness206.user.log --controls
  EXPECT: B12 CONTROL REPRODUCED
  EVIDENCE: pending

- [ ] B10: the WP-206 answer (Yes, Partial or No), its branch and the probe results (which of ALFG and VTCK the game needs) are recorded in tests/gates/WP-206/evidence/answer.json from the session log
  CHECK: node tools/gates/wp-206/record-answer.mjs --check
  EXPECT: ANSWER RECORDED
  EVIDENCE: pending

- [ ] B11: regression: the WP-141 generator's .NET gate (leaf-wp-141.3 G10) passes again for the changed C# source
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs --evidence tests/gates/WP-141/records/evidence/dotnet-test.json --root tools/records
  EXPECT: RECORDS DOTNET TESTS PASSED
  EVIDENCE: pending
