# Gates: leaf-wp-018.1 security, scanner and bounty-script gates (cloud: generator alias properties, test plugin, harness, checkers, bor run sheet)

OWNS: tools/gates/wp-018/**, tests/gates/WP-018/**, docs/parts/WP-018/**, tools/records/recordslib/planner.py, tools/records/SkTrRecords/RecordWriter.cs, tools/records/SkTrRecords/RecordDumper.cs, tools/records/SkTrRecords.Tests/ScriptAliasPropertyTests.cs, tools/records/tests/test_alias_property.py, tools/records/README.md, tools/records/records.config.json

Scope: everything of WP-018 that runs without the game: the records generator learns alias script properties (a quest plus an alias ID, needed for the vanilla bounty script's Const ReferenceAlias properties) and a config list of vanilla scripts a dev-only config may attach to our own records; the throwaway test plugin spec SkTr_Proto_WP018 (FormIDs of the WP-018 block 001400-0014FF, masters Starfield.esm and SFBGS003.esm) planned with a frozen lock and built in the cloud; a byte reader of its script properties; the harness script (sessions "sec" for G-25 and G-07, "scan" for G-24) checked statically and by the cloud Papyrus checker; the vanilla keys it names, read from the WP-010 lookups, and a reader that re-checks them in the game files on bor; the session checkers and the answer recorder on synthetic logs, each with a positive control; the bor runner, its evidence checker, the run sheet docs/parts/WP-018/bor-run.md, the draft bor ledger tests/gates/WP-018/leaf-wp-018.2.md and docs/parts/WP-018/gate-results.md (questions, method, answer block, questions for Stephen).

WP-018 block (MASTER-PLAN lines 730-734, copied 2026-12-20; snapshot tests/gates/WP-018/wp-018-block.md):

> **WP-018 Gates G-07, G-24, G-25: security, scanner, bounty script**
> - F/D: F-37, F-36, F-52 · D50, D59, D65
> - Depends: 006, 010 · Runs: PC-CK, PC-G (B3)
> - Outputs: tests/gates/WP-018/** (ledger copy, evidence files, the prototype's text dump and hash under proto/), tools/gates/wp-018/**, docs/parts/WP-018/gate-results.md; throwaway plugin SkTr_Proto_WP018.esm on bor only, never committed.
> - Acceptance: a runtime faction alliance makes New Atlantis UC security and Akila security fight beside a test hunter faction and stop after restore; a test actor shows the scanner red silhouette; a test contract using SFBGS003_SQ_Bounty_QuestScript handles surrender. Fallbacks per gate table.

Acceptance clause -> gate: each of the three in-game clauses is decided on bor (leaf-wp-018.2 B8, B9, B11) by the checkers proven here on synthetic logs: G-25 surrender -> G13a, G13d (and the incomplete-log control G14a); G-07 alliance and restore -> G13b, G13d, G14a; G-24 red silhouette -> G13c, G13e, G14b; "fallbacks per gate table" -> G15 (answers with their branches, Yes and a well-evidenced No/Partial) and G18 (the doc's answer block and questions). What the in-game test needs that did not exist: alias script properties -> G1, G3, G3c, G6, G6c; the vanilla script on our quests -> G1, G5, G5c; the test plugin -> G4, G5, G6; the harness -> G7, G7c, G8; the vanilla keys -> G9, G10, G10c, G10d (b22: engine values on an explicit list); the bor run -> G16, G17, G18, G18c, G19, G20. Brief items: banned word, no binaries, no user folder -> G21, G21c; the real plugin unchanged -> G2, G22.

- [x] G0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-018.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=1f0aa6012d2a1bb34de284365c1b449308b93e4cabf62079badc47c9bdbb3a14; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G1: the generator's Python tests pass, the new ones included (alias properties: value shape, alias ID range, own quest with that alias, E_ALIAS_ID; vanillaScripts: a listed vanilla script is accepted, an unlisted one refused, the real config lists none); count measured from the run
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tools/records/tests --min 160
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=c70459271a75170ef71ca7dd79916086fd1735529901312938a074c7243a3ef5; exit=0; EXPECT=matched; output-sha256=895ca85d8a5ffb50bcf6b800659ab5b1daa59520a4fb7be2fc9d2f0d79f7ef0e; output-bytes=28; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G2: regression: every plan field is still read by the C# writer and written by the dumper (WP-141 parity), the diff check still passes the WP-141 fixture dump, and WP-206's static writer check still passes
  CHECK: node tools/gates/wp-141/records/check-parity.mjs --root tools/records && node tools/gates/wp-141/records/check-verify.mjs --plan tests/gates/WP-141/records/fixtures/verify/plan.json --dump tests/gates/WP-141/records/fixtures/verify/dump-good.json && node tools/gates/wp-206/check-writer.mjs
  EXPECT: WRITER EMITS VANILLA ALIAS LAYOUT
  EVIDENCE: automatic-evidence=v1; definition-sha256=c919b4190d3548051cb81a14ce92c29a3959c156de6bb0470d29db8962fea015; exit=0; EXPECT=matched; output-sha256=ed066565ebd9ccd86a6b75d0fb21a984ee7498980bb69c16c5a1915f50bfa59f; output-bytes=89; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G3: the C# generator built and every [Fact] of ScriptAliasPropertyTests passed on .NET 10 in the cloud, for the current C# source (33 tests, the WP-141 whole-suite rule included; evidence tests/gates/WP-018/evidence/dotnet-cloud.json from tools/records/run_dotnet_tests.py)
  CHECK: node tools/gates/wp-018/check-dotnet-aliasprop.mjs --evidence tests/gates/WP-018/evidence/dotnet-cloud.json
  EXPECT: DOTNET ALIASPROP TESTS PASSED facts=3
  EVIDENCE: automatic-evidence=v1; definition-sha256=20c3156365c14df1f5e9fb6936f446a09d85e675b4c22d60397710f7f1568e58; exit=0; EXPECT=matched; output-sha256=bbdfa0829f9c547198d862b93058377b2e30367329b70266e05c2cfee1ddafad; output-bytes=38; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G3c: positive control: the .NET evidence of the source before WP-018 is flagged (stale source, no alias-property tests), so the bor gate leaf-wp-018.2 B1 can fail
  CHECK: node tools/gates/wp-018/check-dotnet-aliasprop.mjs --evidence tests/gates/WP-018/fixtures/dotnet-test-before-wp018.json --must-flag
  EXPECT: DOTNET ALIASPROP CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=1aa87f631215eff609339a01f1b941fad9fa2c90578eba9fdc1db9f2d485e0e4; exit=0; EXPECT=matched; output-sha256=9b8e32cf747e954cec73a60fa988cd4caae9803b076edc37086bc5aee06927d5; output-bytes=518; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G4: the test plugin's spec plans with the frozen lock (no FormID would change) under its dev-only config
  CHECK: python3 tools/records/sktr_records.py --config tests/gates/WP-018/bor/proto/records.config.json plan --frozen --out tools/records/out/proto018/plan.json
  EXPECT: lockChanged=false
  EVIDENCE: automatic-evidence=v1; definition-sha256=5336d86c62535f3b6f2b61c77eabeb017c365c5119b1a2ed508b353ebf5a7e69; exit=0; EXPECT=matched; output-sha256=46218bf53f1cc7819f6ee3b1c366db04b977f3cf66c0e2b9fa0f5447e99a370e; output-bytes=115; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G5: the spec against the vanilla script it reuses: each contract quest's properties are declared in SFBGS003_SQ_Bounty_QuestScript.psc with matching kinds, every Mandatory one set, alias properties on their own quest's aliases (BountyTargetAlias = alias 0), the globals it writes pointed at our globals, TASupport unset, one alive, one dead, one control contract; every vanilla key in the list; our factions related only to our factions; no template factions or keywords; only the harness start-game enabled; every FormID in the WP-018 block, which the real config reserves
  CHECK: node tools/gates/wp-018/check-spec.mjs
  EXPECT: SPEC OK quests=3
  EVIDENCE: automatic-evidence=v1; definition-sha256=d7282a1cb8af779f3a88936e2b00fd6ebd97baf8ac75f49764ebd90b79efaad1; exit=0; EXPECT=matched; output-sha256=a285abd8f1b64f0049adee9ca971b541000f8015aa966d71fa45ccec8ee9b5a5; output-bytes=34; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G5c: positive control: a vanilla global put into a contract, a misspelt property and a vanilla key not in the list are flagged
  CHECK: node tools/gates/wp-018/check-spec.mjs --control
  EXPECT: SPEC CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=720f0e43315bbe080dd2e73bdd80d3981cee272e87e2bb05820f8aa6ff923435; exit=0; EXPECT=matched; output-sha256=7e7b4e86afa44edbcf88cf49d34fc36b740772747476b3c08b04121037a51d1c; output-bytes=504; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G6: the test plugin builds in the cloud (frozen lock, no game data, VERIFY OK inside) and its bytes carry every planned script property: 4 quests, 97 properties, 15 alias properties with their alias IDs on their own quests, object properties with alias -1, masters Starfield.esm and SFBGS003.esm
  CHECK: python3 tools/records/sktr_records.py --config tests/gates/WP-018/bor/proto/records.config.json build --frozen --out tools/records/out/proto018/cloud --data none && node tools/gates/wp-018/check-plugin.mjs --plugin tools/records/out/proto018/cloud/SkTr_Proto_WP018.esm
  EXPECT: PLUGIN VMAD OK quests=4 props=97 alias=15
  EVIDENCE: automatic-evidence=v1; definition-sha256=d6f0d324688e903e44c1c63799bc047db7ec797f66e00cb43a0b831ce90dccb2; exit=0; EXPECT=matched; output-sha256=0d9f0b9b030f2997e6d36c2eddeaf0b8503bee472361f67bdd5b9dcebc4dbcbc; output-bytes=1112; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G6c: positive control: the same bytes with BountyAlive's BountyTargetAlias set to alias -1 and AlwaysAlive flipped are flagged
  CHECK: python3 tools/records/sktr_records.py --config tests/gates/WP-018/bor/proto/records.config.json build --frozen --out tools/records/out/proto018/cloud --data none && node tools/gates/wp-018/check-plugin.mjs --plugin tools/records/out/proto018/cloud/SkTr_Proto_WP018.esm --control
  EXPECT: PLUGIN CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=1e87390511ce9b680abdd44d095ce5960da644d3367ef808e6600f5869362729; exit=0; EXPECT=matched; output-sha256=64f56e1dcf2fdc56eb2eebe99cc6ff08d8e999580cd164a55e6611ff3f86a391; output-bytes=1355; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G7: the harness and the spec agree and the harness keeps the engine rules: every spec property declared and every undeclared-default property set, types of our records right; SetAlly/SetEnemy only on our faction, PlayerFaction never named; both security factions restored to neutral; no SetPlayerEnemy, Debug.Notification, Debug.MessageBox, Length variable or FAIL literal; the vanilla script's functions called as its stage fragments call them; OnScanned registered and handled; Message forms; both DONE lines and Debug.QuitGame; every log kind parsed by the checkers
  CHECK: node tools/gates/wp-018/check-harness.mjs
  EXPECT: HARNESS STATIC OK props=36
  EVIDENCE: automatic-evidence=v1; definition-sha256=736b0d14d118e05ce6da50934857e5ff3ca38b5c94f0b7b43076cda43dd8bfc9; exit=0; EXPECT=matched; output-sha256=9af773261bd8b2f591811cae6eb55efc175d9bd0ccfb5b6915f3dc6f73db0cb6; output-bytes=36; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G7c: positive control: the harness with SetAlly called on the vanilla faction, a Debug.Notification, a FAIL literal and one property declaration removed is flagged
  CHECK: node tools/gates/wp-018/check-harness.mjs --control
  EXPECT: HARNESS CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=b71ede7a5f64a18a2f9412479632fc707f0dd98a14bd512e59fae73260081791; exit=0; EXPECT=matched; output-sha256=a47501fb145fcbe55092f9b7ee3c91ba06c7d47646cf603c56b3c3828ad1db41; output-bytes=332; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G8: the cloud Papyrus checker passes the harness script (it imports the vanilla SFBGS003_SQ_Bounty_QuestScript)
  CHECK: node tools/papyrus-check/check.mjs tests/gates/WP-018/bor/proto/SkTr_Proto018_Harness.psc
  EXPECT: PAPYRUS CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=97e152be950db56f65d94aee01515418fa7a667734448c51e765a48fba8d7da0; exit=0; EXPECT=matched; output-sha256=8326f1be4732946d4016c76483e0f49683c1e5e26edb009749a19e685b707a90; output-bytes=85; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G9: the vanilla keys list equals what the WP-010 lookups say (each FormKey, signature and EditorID re-read from research/xedit-lookups; READ)
  CHECK: node tools/gates/wp-018/make-vanilla-keys.mjs --check
  EXPECT: VANILLA KEYS FRESH keys=20
  EVIDENCE: automatic-evidence=v1; definition-sha256=002d7da9ae86e88addbb9547ae2ed03f6b60a46e455df789a70b053ed74a5c94; exit=0; EXPECT=matched; output-sha256=b5f6ea8eff080b65aa35d9ef8dd8c38146270d2aef344a5dc783b2a0732ff23e; output-bytes=27; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G10: the bor key reader works on synthetic masters built from the list (full and medium FormIDs, a compressed record, decoys, a quest child group): every non-reference key confirmed, except the one engine value on the explicit list (b22: Aggression 0002BC has no record in Starfield.esm; the synthetic master, like the real one, holds none), which is reported as an engine value
  CHECK: node tools/gates/wp-018/check-vanilla-keys.mjs --fixture
  EXPECT: VANILLA KEYS CONFIRMED keys=17 engine=1 refs_skipped=2
  EVIDENCE: automatic-evidence=v1; definition-sha256=a52ee21b1647dca2562b0585f9264fdd4528b5364d548ebefcdaa6c3b8aad01a; exit=0; EXPECT=matched; output-sha256=d1864863660b31c0a45a5c7ad89895bc91c63316ea80670b6e65c0e2913a8be0; output-bytes=55; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G10c: positive control: a synthetic master where UCSecurityFaction's record carries another EditorID is flagged
  CHECK: node tools/gates/wp-018/check-vanilla-keys.mjs --fixture --control
  EXPECT: VANILLA KEYS CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=0b3a161e83b4f1233069f8e07ee9431b1a60851122aea5f68bc162b7754f1c46; exit=0; EXPECT=matched; output-sha256=5fc6f5dbc0ec4efb414906028dc8c58158c92029650ab802e221bceb93bc64f2; output-bytes=143; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G10d: positive control for the engine-value list: a synthetic master without UCSecurityFaction's record (a missing key that is not on the list) is still flagged "no record"
  CHECK: node tools/gates/wp-018/check-vanilla-keys.mjs --fixture --control-missing
  EXPECT: E_KEY: 052ADC:Starfield.esm FACT: no record
  EVIDENCE: automatic-evidence=v1; definition-sha256=6875eab4ade4a7484ab8d86d6eabecc62ff5cc63bd2cfe1870833e45ff69564a; exit=0; EXPECT=matched; output-sha256=bef4867f427520f4de6ccedf3b76460a63b8addb115edbeea613c69a18907ed3; output-bytes=125; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G11: the synthetic session logs are what tools/gates/wp-018/make-fixtures.mjs writes (no hand edits)
  CHECK: node tools/gates/wp-018/make-fixtures.mjs --check
  EXPECT: FIXTURES FRESH files=6
  EVIDENCE: automatic-evidence=v1; definition-sha256=55a44636445b7b6265e0ed2a6c902820bd19bb3743a8d9c6c7919a58b1648960; exit=0; EXPECT=matched; output-sha256=488d42dff4f800fd49adb2b95cf7653f2b9bc9a4709cb809b4b0d765d9b77649; output-bytes=23; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G13a: G-25 checker: the good sec log (surrender out of combat and faction, keyword, furniture, stage 600; dead 700, control 950; rewards paid) decides Yes
  CHECK: node tools/gates/wp-018/check-session.mjs --part bounty --log tests/gates/WP-018/fixtures/session-sec-good.user.log --expect Yes
  EXPECT: BOUNTY DECIDED answer=Yes
  EVIDENCE: automatic-evidence=v1; definition-sha256=4ea4b4954094318a069ef4d24b56834e8c1a5b4b9d2b816f108b7c56ce939fbb; exit=0; EXPECT=matched; output-sha256=9a995d335a34b809681451eea7082f920bb9e0cf475e5a092c1e9360c9bd07e2; output-bytes=47; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G13b: G-07 checker: the good sec log (guards join under ally and enemy, not in the baseline or after either restore, in both cities) decides Yes
  CHECK: node tools/gates/wp-018/check-session.mjs --part security --log tests/gates/WP-018/fixtures/session-sec-good.user.log --expect Yes
  EXPECT: SECURITY DECIDED answer=Yes
  EVIDENCE: automatic-evidence=v1; definition-sha256=619cb7584c41362675bee99f9ac1fbcc7950c7b66339dded1e9b0ef1997fb549; exit=0; EXPECT=matched; output-sha256=c8986822c6168859382da655c53055fa1d67b239250c0e4f8f6917693b47f09a; output-bytes=85; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G13c: G-24 checker: the good scan log (B and C red, A and D not, all four scans received) decides Yes
  CHECK: node tools/gates/wp-018/check-session.mjs --part scan --log tests/gates/WP-018/fixtures/session-scan-good.user.log --expect Yes
  EXPECT: SCAN DECIDED answer=Yes
  EVIDENCE: automatic-evidence=v1; definition-sha256=408f45e2643c1985d2a688f0f08bbe5b6609ce2b9f57596c639910d376164669; exit=0; EXPECT=matched; output-sha256=8ee8cbbc452aa22845c42a6b64f3984be392eb02852c3e4474cd65e0384f0de3; output-bytes=95; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G13d: the checkers give a well-evidenced No or Partial when the game does not cooperate: on the weak sec log no guard joins (G-07 No) and the surrendered target stays in combat (G-25 Partial)
  CHECK: node tools/gates/wp-018/check-session.mjs --part bounty --log tests/gates/WP-018/fixtures/session-sec-weak.user.log --expect Partial && node tools/gates/wp-018/check-session.mjs --part security --log tests/gates/WP-018/fixtures/session-sec-weak.user.log --expect No
  EXPECT: SECURITY DECIDED answer=No
  EVIDENCE: automatic-evidence=v1; definition-sha256=c0e1e6813d5a061f18aad9b5b77feb16e0fcdba31de1f6061234a3f36202ee4b; exit=0; EXPECT=matched; output-sha256=2eae2162aead305fc472d93db970e6eb9ce49e00364f1689100d3e9088288589; output-bytes=464; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G13e: on the scan log where no one was answered red but the scans arrived, G-24 is Partial with the finding named
  CHECK: node tools/gates/wp-018/check-session.mjs --part scan --log tests/gates/WP-018/fixtures/session-scan-nored.user.log --expect Partial
  EXPECT: SCAN DECIDED answer=Partial
  EVIDENCE: automatic-evidence=v1; definition-sha256=3beaf5e0b43f197df33d1220969af63d8bf670bb6bfc40aeb139181e257d1c2f; exit=0; EXPECT=matched; output-sha256=bd3a013839937486a5b4e90debd86d176ee83e4858aacfa140997c16aa00886b; output-bytes=118; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G14a: positive control: a sec log cut off in Akila City (phases missing, no DONE) decides nothing
  CHECK: node tools/gates/wp-018/check-session.mjs --part security --log tests/gates/WP-018/fixtures/session-sec-incomplete.user.log --must-flag
  EXPECT: SESSION CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=edaff84971fa7537447b614731aa93f51af7ceee5bfc2d4ba110f57c913ef366; exit=0; EXPECT=matched; output-sha256=7bbc560c70fb1b2413edcd7ba001a9b7d77f78a9a15d65865f598dcb1d3ff559; output-bytes=323; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G14b: positive control: a scan log where the control actor A was answered red decides nothing (the test cannot tell what makes red)
  CHECK: node tools/gates/wp-018/check-session.mjs --part scan --log tests/gates/WP-018/fixtures/session-scan-controlred.user.log --must-flag
  EXPECT: SESSION CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=5c4531c7899cff686e62a0846a8cda27e50165cedc407fc727afc4f021de096e; exit=0; EXPECT=matched; output-sha256=4e009fc1731c1be56b6f49294793a09ee04add4f78bf890df344b3a9cac325b6; output-bytes=155; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G15: the answer recorder writes each gate's answer, findings, evidence hash and proposed branch: all Yes on the good logs and G-07 No, G-24 Partial, G-25 Partial on the weak ones, each equal to its committed fixture answer and fixture document block
  CHECK: node tools/gates/wp-018/record-answer.mjs --sec tests/gates/WP-018/fixtures/session-sec-good.user.log --scan tests/gates/WP-018/fixtures/session-scan-good.user.log --answers tests/gates/WP-018/fixtures/answers-good.json --check --doc --doc-file tests/gates/WP-018/fixtures/gate-results-good.md && node tools/gates/wp-018/record-answer.mjs --sec tests/gates/WP-018/fixtures/session-sec-weak.user.log --scan tests/gates/WP-018/fixtures/session-scan-nored.user.log --answers tests/gates/WP-018/fixtures/answers-weak.json --check --doc --doc-file tests/gates/WP-018/fixtures/gate-results-weak.md
  EXPECT: ANSWERS RECORDED G-07=No G-24=Partial G-25=Partial
  EVIDENCE: automatic-evidence=v1; definition-sha256=88b1c5759b7aeb1b08a020c837b7ce7af8e1a9641044a94b3639e87e80cda045; exit=0; EXPECT=matched; output-sha256=3cee5f5f43956c990d687c9d905b451f113f070d03933a42409a4d3efd83ef19; output-bytes=95; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G16: the bor runner's pure parts pass their unit tests (session arguments enable the test mod for the session only, mode by start cell, compile never -release, build frozen without game data, the DONE patterns match the harness, the harness never prints FAIL, redaction of the user folder)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tests/gates/WP-018/bor --min 7
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=101e24bdbf0f77b6f6ffef86aeb937a36fc8529aa0214bd375d2b85a3d84a32f; exit=0; EXPECT=matched; output-sha256=8c2da59dedd81ef395e88dbd31a51d24ffd4a0370f26ec36a01e77e97dbdc09c; output-bytes=26; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G17: the bor evidence checker passes a good evidence folder and flags a bad one in every mode (build, compile, deploy, session sec, session scan)
  CHECK: node tools/gates/wp-018/check-bor-evidence.mjs --self-test
  EXPECT: BOR EVIDENCE SELF-TEST OK modes=5
  EVIDENCE: automatic-evidence=v1; definition-sha256=28fe66e354f28f9b6e15736e202f941cef03b91ece49ecdf93f796fc0bb62b34; exit=0; EXPECT=matched; output-sha256=99d42b28b2b59c383687fcd33b346c63428893a0f18a0fc72525250ab2c7bd6c; output-bytes=34; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G18: the bor run sheet names every leaf-wp-018.2 gate, runs every CHECK of that ledger, every script it calls exists, session sec is only under Part B (PC free) and session scan only under Part S (Stephen), Parts A and C are windowless, gate-check runs only through the redacting wrapper, no grep/tail/findstr or bare python; gate-results.md has the answer block, a question row per gate and the questions for Stephen
  CHECK: node tools/gates/wp-018/check-runsheet.mjs
  EXPECT: RUNSHEET OK gates=17
  EVIDENCE: automatic-evidence=v1; definition-sha256=08c7498f6bb09c39506d848b669bbbc41bde78770afbac58fc15ca393c2e981e; exit=0; EXPECT=matched; output-sha256=e63cee75db08215d8af2b350bb90796740a69e2617143873839f4c0482c42529; output-bytes=33; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G18c: positive control: a run sheet with a findstr command, a direct gate-check, an unknown runner command and a gate the ledger lacks is flagged
  CHECK: node tools/gates/wp-018/check-runsheet.mjs --sheet tests/gates/WP-018/fixtures/bad-bor-run.md --must-flag
  EXPECT: RUNSHEET CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=1d7f11b301e00912c92eab8bebf1aa57501670e881433547d85555ed2a4b4af6; exit=0; EXPECT=matched; output-sha256=7edfbbf8878d94d24b5fff08a0343c138dad304594003cf19d97ba888887e6cf; output-bytes=482; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G19: the draft ledger of leaf-wp-018.2 passes strict lint with no manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-018/leaf-wp-018.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=7dfd47b6ff2b19dc1d4d06bbed4dac1b831899dddef3db033968e1dc3fd6d96a; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G20: the redacting gate-check wrapper the run sheet uses removes the Windows user folder and login name (its self-test, with its positive control)
  CHECK: node tools/gates/wp-200/redact-gate-check.mjs --self-test
  EXPECT: REDACT SELF-TEST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3cc3ac6c3f016d5cef2c3803bc9a18c295ce7342eb8397112d3a8973c4462968; exit=0; EXPECT=matched; output-sha256=a4940d1ac781db35761421e4dfbf92aaed5032e24f7f6079a2ac7a3ee85d775e; output-bytes=28; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G21: no file this leaf writes holds the banned word (D131), is a plugin or compiled script, or (evidence and docs) names a Windows user folder
  CHECK: node tools/gates/wp-018/check-hygiene.mjs
  EXPECT: HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=1c70cf341209db5fdb62166a075f0551dbc475e74b6fd9c0aae35bdc19f4f60e; exit=0; EXPECT=matched; output-sha256=685bc8edc0af96499ff099dbd8215c01d6b7e2c35fbc2b899f8ebd8786618a7a; output-bytes=20; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G21c: positive control: temp files with the banned word, a .esp and a user folder are all flagged
  CHECK: node tools/gates/wp-018/check-hygiene.mjs --control
  EXPECT: HYGIENE CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=271ad474524dbc0a1f1bd6250e703c14a299ac32d6c2ddc89279fc9acab0aaaa; exit=0; EXPECT=matched; output-sha256=d72c647bf445e0d65f863d1294d77692d3a39b7677e27fecc634b61a3cd54d34; output-bytes=24; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries

- [x] G22: regression: the real plugin's specs still plan with the frozen lock under the changed planner and config (no FormID of SkipTracer.esm would move), and WP-005's FormID-block check still passes with the WP-018 block added
  CHECK: python3 tools/records/sktr_records.py plan --frozen --out tools/records/out/plan-wp018.json && node tools/gates/wp-005/check-formid-block.mjs
  EXPECT: FORMID BLOCK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=105fd8a1e29dcad371a84e44fe1ad946118966167b33c48b84fbdf76a200d06f; exit=0; EXPECT=matched; output-sha256=d178234a490db82da071c8dc3d51f7c1bc365ab1968292d9ffcb75982e3fefd1; output-bytes=253; shell=/bin/sh; cwd=/home/user/w018; path=24a909f5c65e/17 entries
