# Gates: leaf-prep-b1.1 cloud drafts for PC batch B1 (WP-005 core shells, logging, settings, DataVersion; WP-006 test cell, holding cell, debug terminal)

OWNS: scripts/Source/SkTr/**, docs/parts/WP-005/**, docs/parts/WP-006/**, tools/gates/wp-005/**, tools/gates/wp-006/**, tests/gates/WP-005/**, tests/gates/WP-006/**

Scope: draft Papyrus sources for every script WP-005 and WP-006 attach (path rule of MASTER-PLAN §2.4 contract rev 2), the debug-terminal and SkTr_DebugCmd fragment drafts (one call each), the CK record build sheets docs/parts/WP-005/records.md and docs/parts/WP-006/records.md, the WP-005 save-rules and naming parts, the WP-006 console cheat-sheet part, the engine-call citation table, and the draft PC gate scripts for the in-game evidence, each proven here on fixtures. Notes: branch prep-b1-papyrus; the WP-005 and WP-006 leaves adopt this material; the WP blocks are copied whole into tests/gates/WP-005/wp-005-block.md and tests/gates/WP-006/wp-006-block.md. Compile, CK records and every in-game outcome stay with the PC leaves on bor (not gates here).

- [x] G0: this ledger states outcomes that can fail
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict .unlazy/m0/gates/leaf-prep-b1.1.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=5e8ad3e319fc32c9290c4fe97b7e2c548a8829d1a419da6ab814c58bb30964eb; exit=0; EXPECT=matched; output-sha256=48630b7361dd44ee870917b12c3d19b9d7bdea738aaca16bb04d4cab83b772d2; output-bytes=8; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries

- [x] G1: the static Papyrus lint passes on every draft source (scripts/Source/SkTr and the fragment drafts): console safety (no Debug call but Trace, Trace only inside SkTr:Log), ScriptName equals the path under the §2.4 rule, fragments hold one call, LockGuard rules, no array over 100, OnQuestInit never OnInit, no string built for SkTr:Log outside its level check, SKTR| text only in SkTr:Log, log tags known to sktr_log.py, balanced blocks, nothing outside the debug set refers to SkTr:Debug or SkTr_DebugCmd
  CHECK: node tools/gates/wp-005/lint-papyrus.mjs scripts/Source/SkTr docs/parts/WP-006/fragment-drafts
  EXPECT: PAPYRUS LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=61aea37c953e8effbb020861eee62790ff9cd13ad491feac065e049c58915b3a; exit=0; EXPECT=matched; output-sha256=7604a26f27079b619cb46c8d89c2a919e7eb724bfed19cb118d99a3b552280e3; output-bytes=33; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries

- [x] G2: the same lint flags a fixture folder that breaks each rule once, and reports every rule id (positive control for G1)
  CHECK: node tools/gates/wp-005/lint-papyrus.mjs tests/gates/WP-005/fixtures/lint-bad --must-flag-all
  EXPECT: CONTROL FLAGGED ALL RULES
  EVIDENCE: automatic-evidence=v1; definition-sha256=31c72a4cf8ccf8d585a2cf863b28500875b4b3bd5a3cb71be48cb2c91bd163d9; exit=0; EXPECT=matched; output-sha256=b2df3d0fa4a3780a1430fee626c69cb3a402e67f03f55096b07978aeb4d61d78; output-bytes=277; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries

- [x] G3: every script that records.md (WP-005 and WP-006) attaches exists with that ScriptName, every property it declares for the CK (not Hidden, not AutoReadOnly) has exactly one fill row on each record it is attached to, and no fill row names a property the script lacks
  CHECK: node tools/gates/wp-005/check-records.mjs docs/parts/WP-005/records.md docs/parts/WP-006/records.md
  EXPECT: RECORDS MATCH SCRIPTS
  EVIDENCE: automatic-evidence=v1; definition-sha256=ee5b4864a07547289427f96b8093ef8d4a1d2104207f4ea8cafce856789ec312; exit=0; EXPECT=matched; output-sha256=11365ca739a9f35d3f891f4074d0f49071c0ec3ca4e3df71cccfd5a4f68c47f7; output-bytes=63; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries

- [x] G4: the same cross-check flags a fixture build sheet that lacks one property fill and names one property the script lacks (positive control for G3)
  CHECK: node tools/gates/wp-005/check-records.mjs tests/gates/WP-005/fixtures/records-bad.md --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=8aa7448b995cd7e7434624c32d73bd10c3a95793e74547536f0f87cf722dae3d; exit=0; EXPECT=matched; output-sha256=89f056478d5217414b7f2a153675a90d5a7eef4de012d241b499ee222fe1f0ca; output-bytes=243; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries

- [x] G5: the bootstrap follows §2.10 and E-01: SkTr:CoreQuest initialises the ten quests in the snapshot's order and logs their EditorIDs in that order, it alone registers OnPlayerLoadGame and is the only manager script with OnQuestInit, and its version check, migration loop and debug Message on load are present
  CHECK: node tools/gates/wp-005/check-bootstrap.mjs tests/gates/WP-005/plan-2.10-snapshot.md
  EXPECT: BOOTSTRAP OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=80c0e03467c7fba10116d007d81796b4cae38ef92b0c18c32c87b2f89d195477; exit=0; EXPECT=matched; output-sha256=d19555f3d3328b07552ca5fc25e8e3b8fe36dac57d1fac4dfd895ed1283c88e9; output-bytes=425; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries

- [x] G6: every SKTR| line format that SkTr:Log writes, rendered with sample values into a fixture Papyrus log, is read by tools/pc/sktr_log.py as intended: MARK found as a mark, two dumps complete and diff-state exits 0, AUDIT, SEQ, SAY, SCENE, PROBE, HB, DBG, CMD and REFS parsed into their kind and fields
  CHECK: node tools/gates/wp-006/check-sktr-formats.mjs
  EXPECT: SKTR FORMATS MATCH PARSER
  EVIDENCE: automatic-evidence=v1; definition-sha256=ec34c70e83429b6a0321d55e56737e9057e4fb4a9edd12a3c7aec2c046b79ab6; exit=0; EXPECT=matched; output-sha256=20fc50b5c1438584df3860203f1141f360c8e87c62dbb9ccbd3170ed55a6639e; output-bytes=773; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries

- [x] G7: a fixture dump holding one malformed SKTR|STATE line (rendered from the same formats, one key without =) is refused by sktr_log.py state and diff-state (positive control for G6, WP-006 dump clause)
  CHECK: node tools/gates/wp-006/check-sktr-formats.mjs --malformed-control
  EXPECT: MALFORMED STATE FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=b8faa7bc07fb4c1f0e19f1cd6976a38ba6e2d3e6f822a2979ad89401b2273c05; exit=0; EXPECT=matched; output-sha256=a9abdcb8e4775aa392549b77ccb89d1e8d24e7498f940700e3b3a83270cbbb0d; output-bytes=67; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries

- [x] G8: the keys the drafts write in a dbg dump cover every key group plan/03 §8.1 names (snapshot), every key is legal for the parser (no |, non-empty), and no key is written twice
  CHECK: node tools/gates/wp-006/check-dump-keys.mjs tests/gates/WP-006/plan03-8.1-snapshot.md
  EXPECT: DUMP KEY GROUPS COMPLETE
  EVIDENCE: automatic-evidence=v1; definition-sha256=c1eb87ee91185ac26b079478296cbcbd489a5df8c6ee8f9037672767dcbf9051; exit=0; EXPECT=matched; output-sha256=a3d944065c076bfe49a889a982513905263e776993b0b29c6d980883461d5e62; output-bytes=761; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries

- [x] G9: every engine function the drafts call is cited in docs/parts/WP-005/engine-calls.md with its vanilla file, and the parameter count of each call fits the cited signature (offline)
  CHECK: node tools/gates/wp-005/check-engine-calls.mjs
  EXPECT: ENGINE CALLS CITED
  EVIDENCE: automatic-evidence=v1; definition-sha256=a5c5fc9a87720515113fe3f0369b32f3c8994dadc0b34068c38451d6104cc961; exit=0; EXPECT=matched; output-sha256=f35ed4dfc6e78e28cc3ae624f830ab368cbdd64535053fb5662b8b707a788fd1; output-bytes=48; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries

- [x] G9n: each cited signature line is present in the cited file of the public vanilla mirror at the pinned commit (network; cloud only, never on bor)
  CHECK: node tools/gates/wp-005/check-engine-calls.mjs --network
  EXPECT: ENGINE SIGNATURES MATCH MIRROR
  EVIDENCE: automatic-evidence=v1; definition-sha256=aba7da3490d80edc6b931e0ef670dc167900a6b6ad2b1569426830827b0ba3d6; exit=0; EXPECT=matched; output-sha256=d891d3326550e7f20906c0d2e06b42663f86b477463f013079ed3cf97b7308e0; output-bytes=96; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries

- [x] G10: the build sheets set the flags the plan requires: the eleven §2.10 quests start game enabled and hidden, SkTr_Memory has no aliases, SkTr_DebugCmd is not start game enabled, SkTr_G_DebugMode defaults to 0, SkTr_G_PluginVersion is constant, every layer flag defaults to 0, and every EditorID starts with SkTr_
  CHECK: node tools/gates/wp-005/check-record-flags.mjs docs/parts/WP-005/records.md docs/parts/WP-006/records.md
  EXPECT: RECORD FLAGS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=1a38a47e294b6ffdd3cdd30daf1f80d365990c7ef8051597030f606fbf2b63e0; exit=0; EXPECT=matched; output-sha256=c82165346b6424de8142bc2492f2dd8fd5414d66c1a5d95af4d2b18f239bfe15; output-bytes=194; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries

- [x] G11: the draft PC gate check-init-log.mjs passes a fixture log with exactly one [Core] init line per quest in §2.10 order and fails each of three bad fixtures (a quest twice, a quest missing, two quests out of order)
  CHECK: node tools/gates/wp-005/prove-init-log-check.mjs
  EXPECT: INIT LOG CHECK PROVEN
  EVIDENCE: automatic-evidence=v1; definition-sha256=6463e48928e1fa01a70fc1704b7cf98b6e52575b7b3def2cd0d7a1c721c138b6; exit=0; EXPECT=matched; output-sha256=4f1733c8fec5395d1adb85d82f4eea0c2618600edcade10ba7ba3b638c49df83; output-bytes=167; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries

- [x] G12: the draft PC gate check-debug-log.mjs passes good fixture logs for each WP-006 evidence mode (verbs, refused, mark, dump, cmd, seq) and fails a bad fixture for each mode
  CHECK: node tools/gates/wp-006/prove-debug-log-check.mjs
  EXPECT: DEBUG LOG CHECK PROVEN
  EVIDENCE: automatic-evidence=v1; definition-sha256=298423bb78d87f12cc844d0730ac4e08ad58b3c6a7ad27bff5c7e0604c4ef3c5; exit=0; EXPECT=matched; output-sha256=dce28adec10a76710656ec8387822445e12eb5a546e2ac1d2a62803cf72e9167; output-bytes=430; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries

- [x] G13: every dbg verb of plan/03 §8.1 (snapshot) and of the WP-006 block has a dispatch branch in SkTr:Debug and a row in the cheat-sheet part, and every fallback stage code in the scripts has the same verb in the cheat-sheet number table
  CHECK: node tools/gates/wp-006/check-verbs.mjs tests/gates/WP-006/plan03-8.1-snapshot.md tests/gates/WP-006/wp-006-block.md
  EXPECT: VERBS COVERED
  EVIDENCE: automatic-evidence=v1; definition-sha256=a1b265ce77a1541b2e019bcd82fac3a4ea2fad62bdafdf9b4b5e593431058476; exit=0; EXPECT=matched; output-sha256=e6c3e577e20500c02247a725cc44ac338959aeee5e964753b541a31ab4936930; output-bytes=183; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries

- [x] G14: the WP-005 save-rules part states each rule §2.4 and §2.8 assign to WP-005 (one bootstrap, OnQuestInit, guards a-d, due times, array cap, update rules, version global, no stray refs, aliases filled in Migrate) with its audit id
  CHECK: node tools/gates/wp-005/check-save-rules-part.mjs docs/parts/WP-005/save-rules.md
  EXPECT: SAVE RULES PART OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=a1e5c2425ffe2f3e06abff217cda48767ce219680c0c95c02d9ac4d5897e9d06; exit=0; EXPECT=matched; output-sha256=9962bf04c6ddea227de931eccef66c682039fdedb881b8447681bde016f4128b; output-bytes=39; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries

- [x] G15: no file this leaf owns holds the banned word (D131), in any case or position
  CHECK: node tools/gates/wp-005/check-banned-word.mjs
  EXPECT: BANNED WORD ABSENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=4ac07c50508e914fe379baa1f821dd27937cc19b46a26df4c528c9157bfbdb76; exit=0; EXPECT=matched; output-sha256=ef767113209470944462516dadc77167d4a7067e91c678d07ea16e3e8be6e3b8; output-bytes=37; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries

- [x] G16: the same scan flags a temp file holding the word and passes a clean one (positive control for G15)
  CHECK: node tools/gates/wp-005/check-banned-word.mjs --control
  EXPECT: CONTROL FLAGGED BANNED WORD
  EVIDENCE: automatic-evidence=v1; definition-sha256=f415c940f9409b533b067cc7eedcd8c01a2b0080e87a1f1ff8b6c334e0f46d89; exit=0; EXPECT=matched; output-sha256=92faa647c5ad225d7cca81a0cf8e2489185a2fe6ce0ff0716547765b737dde75; output-bytes=28; shell=/bin/sh; cwd=/home/user/prep-b1; path=87817bc0e3a4/16 entries
