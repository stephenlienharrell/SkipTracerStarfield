# Gates: leaf-wp-201.1 quest lifecycle (cloud: generator scene support, test plugin, scripts, checkers, bor run sheet)

OWNS: tools/records/SkTrRecords/RecordWriter.cs, tools/records/SkTrRecords/RecordDumper.cs, tools/records/SkTrRecords.Tests/SceneTests.cs, tools/records/recordslib/planner.py, tools/records/schema/fields.json, tools/records/schema/enums.json, tools/records/schema/extract_enums.py, tools/records/tests/test_scenes.py, tools/records/README.md, tools/records/records.config.json, tests/gates/WP-141/records/fixtures/fields-extra.json, tests/gates/WP-141/records/evidence/dotnet-test.json, tools/gates/wp-201/**, tests/gates/WP-201/**, docs/parts/WP-201/**

Scope: everything WP-201 needs that the cloud can do. The records generator learns timer-only scenes (SCEN in the quest's child group) behind the config flag allowSceneProbe, refused in the real config (planner, C# writer and dumper, schema, Python and C# tests); a dev-only test plugin spec SkTr_Proto_WP201 in the WP-201 FormID block 001600-0016FF (five lifecycle test quests, each with two aliases, a timer, a remote registration and a scene; a beacon quest; a harness quest), the quest script with the start routine and the harness script (checked with tools/papyrus-check), the generated stage fragments; the checkers that decide the bor session from its log (behaviour table, start routine, forced failures, fallback pair, answer) with fixtures from a deterministic simulator and positive controls; the scene byte reader for the bor comparison with vanilla; the bor evidence checkers, runner, run sheet docs/parts/WP-201/bor-run.md and draft ledger leaf-wp-201.2; the part for docs/save-rules.md.

WP-201 block (MASTER-PLAN line 902, copied 2026-12-20; snapshot tests/gates/WP-201/wp-201-block.md): Question: does a repeatable quest that holds an alias, a timer, a remote registration and a scene survive 50 stop and start cycles with a start routine that never fails? What does Stop() leave behind, and is a Start() right after a stop refused? Acceptance (one gate each): 50 cycles logged with each item's state after stop and after start; the start routine fails 0 times in 50; forced failures (hunter already in another encounter, no navmesh point, ship form None) each end in a clean skip with no orphan quest (RT-21). Fallback: two identical encounter quests used in turn.

b22 cloud fix (2026-12-21; the PC run of 9905111 answered Partial): the scene writer emits the vanilla shape b22 measured (an actor bound to a quest alias, ALID and FNAM on every timer action, WNAM on every phase; the planner requires them) -> G2, G3, G7, G8, G9g; the session checks compare words without case (the game logged Quick as QUICK) -> G25, G25c, G26, G26c; Start() before IsStopped() is flagged (save rule L11) -> G27; the b22 answer and table re-read from the committed log -> G28.

F/D read: F-30 lifecycle and start-path rules (plan/01, copied into the snapshot), F-15, F-39, F-72 (encounter, wave and dialogue quests that repeat), D54 and D80 (Decided: settings and quiet windows; going to ground; no behaviour of this leaf changes them).

Acceptance clause -> gate: each clause is decided in game by leaf-wp-201.2 (B8 table, B9 routine, B10 forced, B11 pair, B12 answer); here the checkers that decide them are proven on simulated logs with positive controls: 50 cycles logged -> G11, G11c; start routine 0/50 -> G9 (static), G12, G12c-G12e; forced failures -> G13, G13c, G13d; fallback -> G14; answer -> G15. The scene the question names -> G2-G8 (generator), G7 (built bytes in the cloud). Brief items: Papyrus check -> G10; bor run sheet and draft ledger -> G18, G18c, G19; gate-check through the redacting wrapper -> G18 and G20; banned word, no binaries -> G21, G21c; FormID block -> G6; C# changes tested on bor -> G3c, G24 (the bor gate fails on stale or cloud evidence).

- [x] G0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-201.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=4cc89cda36c1773ecf096bc507ec350bea9f956df7b53a1bdf3f5b10440bbef9; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G1: the committed session fixtures equal what the deterministic simulator writes (good, routine-bad, orphan, noscene, raw-short)
  CHECK: node tools/gates/wp-201/make-fixtures.mjs --check
  EXPECT: FIXTURES CURRENT n=5
  EVIDENCE: automatic-evidence=v1; definition-sha256=85b9a55a9ef78b04b6073e09a691e8f4b5baf873de71a1b6d46d7ecdf4475a1f; exit=0; EXPECT=matched; output-sha256=fc59c78b6fa3ef1b8a9b343a592b45a55a9fce3c37c267212f2a3f5b1192b11a; output-bytes=21; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G2: the generator's Python tests pass, the new scene tests included (scenes refused in the real config and as a top-level kind, accepted only with allowSceneProbe, timer actions only, shape errors, the diff catches a lost action or a changed time); count measured from the run
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tools/records/tests --min 160
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=c70459271a75170ef71ca7dd79916086fd1735529901312938a074c7243a3ef5; exit=0; EXPECT=matched; output-sha256=577482fe700257ad91f9b62bfc8f9d8827f26c9aa8894d64787705bc06331c39; output-bytes=28; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G3: the C# generator builds on .NET 10 and every [Fact] of SceneTests.cs passed for the current C# source (cloud evidence of tools/records/run_dotnet_tests.py: the vanilla-shaped scene is written in its quest's child group with the exact subrecord sequence, actor ALID, timer ALID and FNAM, phase WNAM; it reads back equal to the plan; a lost action, actor, action alias or phase width is caught)
  CHECK: node tools/gates/wp-201/check-dotnet-scene.mjs
  EXPECT: DOTNET SCENE TESTS PASSED facts=4
  EVIDENCE: automatic-evidence=v1; definition-sha256=1a58c07d5f68eb35f38b6d20a911bd5daa80242c3742f8b0818fb44ebf3d7fe2; exit=0; EXPECT=matched; output-sha256=14a297264d8cfa6efed0f03354ed0564adae74366f5f0fa0d96d466d9331bff9; output-bytes=34; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G3c: positive control: the .NET evidence of the source before WP-201 is flagged (stale source hash, no scene tests)
  CHECK: node tools/gates/wp-201/check-dotnet-scene.mjs --evidence tests/gates/WP-201/fixtures/dotnet-test-before-wp201.json --must-flag
  EXPECT: DOTNET SCENE CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=6143e52770e9832200b1929a6c43f15936f0553835dd076947ef241fa00a51d7; exit=0; EXPECT=matched; output-sha256=253b131064a98a7677361e4afb4ef0350d02849281f54ea041f321f045e11edc; output-bytes=40; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G4: regression: the WP-141 generator gates still pass: every plan field is read by the C# writer and written by the dumper, the diff passes the fixture dump, and the whole .NET suite passed for the current source
  CHECK: node tools/gates/wp-141/records/check-parity.mjs --root tools/records && node tools/gates/wp-141/records/check-dotnet-evidence.mjs --evidence tests/gates/WP-141/records/evidence/dotnet-test.json --root tools/records && node tools/gates/wp-141/records/check-verify.mjs --plan tests/gates/WP-141/records/fixtures/verify/plan.json --dump tests/gates/WP-141/records/fixtures/verify/dump-good.json
  EXPECT: RECORDS VERIFY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=e3d9cb01382736b1a7b979030958d5935332a6eccffb4396594e58a3945a9a1c; exit=0; EXPECT=matched; output-sha256=58a0b8f8e343a85c617668c66c347d50c6b7ee82e27e9f1f97fa5ffd3be05170; output-bytes=84; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G5: the real plugin's spec still plans with the frozen lock (no FormID would change; the real config has no allowSceneProbe)
  CHECK: python3 tools/records/sktr_records.py plan --frozen --no-lock-write --out tools/records/out/wp201-gate/plan.json
  EXPECT: lockChanged=false
  EVIDENCE: automatic-evidence=v1; definition-sha256=4182de99ef02970362b9bdaaf61ef368ac07dfd723b3280b303a7c814177ecc5; exit=0; EXPECT=matched; output-sha256=6d02db02523542c428dbda31f8221b2749f88583c2cb89a8e768f5c7c5d4b274; output-bytes=198; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G6: the test plugin's spec plans with its frozen lock, every FormID inside the WP-201 block 001600-0016FF (records.config.json blocks)
  CHECK: python3 tools/records/sktr_records.py --config tests/gates/WP-201/bor/proto/records.config.json plan --frozen --no-lock-write --out tools/records/out/proto201/plan.json && node -e "const l=require('./tests/gates/WP-201/bor/proto/formids.lock.json');const all=Object.values(l.ids).map(v=>v.formId);const bad=all.filter(v=>!/^0016[0-9A-F]{2}$/i.test(v));if(!all.length||bad.length){console.error('outside the block: '+bad.join(','));process.exit(1)}console.log('LOCK IN BLOCK n='+all.length)"
  EXPECT: LOCK IN BLOCK n=12
  EVIDENCE: automatic-evidence=v1; definition-sha256=b5c8ba37f5fa3fc4b6bdde84dca862c6d2672f4a0bcfb3cd617bc8c80c965197; exit=0; EXPECT=matched; output-sha256=37537602128f841b726307d864451550915b366658b8c6e589f71ffc96951c75; output-bytes=94; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G7: the test plugin builds in the cloud with the generator (frozen lock, write, verify, medium re-encode) and its bytes hold the five scenes in the vanilla shape (actor = an alias of the quest, timer actions with ALID = that actor and FNAM, phases with WNAM) in their quests' child groups; positive controls: the same check asking for six scenes fails, and the b22 check for timer-only scenes fails on the new bytes
  CHECK: python3 tools/records/sktr_records.py --config tests/gates/WP-201/bor/proto/records.config.json build --frozen --out tools/records/out/proto201/gate-build --data none > /dev/null && node tools/gates/wp-201/scene-layout.mjs --plugin tools/records/out/proto201/gate-build/SkTr_Proto_WP201.esm --min-scenes 5 --vanilla-shaped --out tools/records/out/proto201/gate-build/scenes.txt > /dev/null && if node tools/gates/wp-201/scene-layout.mjs --plugin tools/records/out/proto201/gate-build/SkTr_Proto_WP201.esm --min-scenes 6 --vanilla-shaped > /dev/null; then echo "control passed"; elif node tools/gates/wp-201/scene-layout.mjs --plugin tools/records/out/proto201/gate-build/SkTr_Proto_WP201.esm --timer-only > /dev/null; then echo "timer-only control passed"; else echo "PROTO SCENES OK count=5 control=flagged"; fi
  EXPECT: PROTO SCENES OK count=5 control=flagged
  EVIDENCE: automatic-evidence=v1; definition-sha256=d157ef212b15befc8cc0edda79a0cf8c586aa83d86a36b8731235770408a8931; exit=0; EXPECT=matched; output-sha256=f1ab0b30902628482712a0884b8c10fb44ff0b234fc69b736a2966a42070683e; output-bytes=40; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G8: the scene byte reader parses its fixtures (the vanilla-shaped scene as Mutagen 0.54.4 writes it, compressed and plain) to the expected sequences and values; it flags the b22 timer-only shape, a timer ALID that is no scene actor and an actor that is no quest alias; the vanilla stats and the comparison work on a small vanilla-like set (missing XNAM found; the b22 shape misses ALID, FNAM, WNAM and the actor)
  CHECK: node tools/gates/wp-201/scene-layout.mjs --fixture
  EXPECT: SCENE LAYOUT SELF-TEST OK cases=7
  EVIDENCE: automatic-evidence=v1; definition-sha256=88f49a4984f180732df675c280fed704f23fc76056622e4dfc29d705a7453c1f; exit=0; EXPECT=matched; output-sha256=3263aacd995bab72518e8ccd457f9452a8b421dd15dd964e7d39d7a5414764bb; output-bytes=34; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G9: the spec, the two scripts and the committed fragments agree, and the quest script holds the start routine WP-201 names (ResetState first; checks before placing; shutdown cancels, unregisters, clears; guarded handlers; the watchdog only sets the cleanup stage; enough beacon stages for every ping)
  CHECK: node tools/gates/wp-201/check-harness.mjs
  EXPECT: HARNESS STATIC OK quests=5
  EVIDENCE: automatic-evidence=v1; definition-sha256=90c7964bbd9d3e7a70883a7187f8e76c2fe9de0a22b5f334ac8db611f8b8c20c; exit=0; EXPECT=matched; output-sha256=296d4b6754943b3461c81e2045851b98dcee03b018601f8681dd7aedf52ecefc; output-bytes=41; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G9s: positive control (b23 fix): Setup that starts the scene inside the startup stage, instead of the SCENE_START timer that waits for IsRunning(), is flagged
  CHECK: node tools/gates/wp-201/check-harness.mjs --control scene-in-startup
  EXPECT: HARNESS CONTROL FLAGGED scene-in-startup
  EVIDENCE: automatic-evidence=v1; definition-sha256=9804fc9ec0da6d7ef6a1feee8e201b18f1ea3b0e958ed37557df2d8d76c11e51; exit=0; EXPECT=matched; output-sha256=1f244b106dedfa2b1c33afff7da83760b3b8449e80cf5fb1f2649ae0c9440803; output-bytes=52; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G9c: positive control: the startup stage without ResetState() is flagged
  CHECK: node tools/gates/wp-201/check-harness.mjs --control no-reset
  EXPECT: HARNESS CONTROL FLAGGED no-reset
  EVIDENCE: automatic-evidence=v1; definition-sha256=32ac6e866a679d327b378a6dbaa888f4b9bdcc7c89c701fd14aa587d21f1e0d2; exit=0; EXPECT=matched; output-sha256=3a4526cd90f13bc564f6152f9cf21be5e94ee2187aea70b5531b530ec84e02ac; output-bytes=44; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G9d: positive control: the shutdown stage without UnregisterForAllEvents() is flagged
  CHECK: node tools/gates/wp-201/check-harness.mjs --control no-unregister
  EXPECT: HARNESS CONTROL FLAGGED no-unregister
  EVIDENCE: automatic-evidence=v1; definition-sha256=55f994cc4c91750218ccc8d09965146670a236986d0b3724bc583a131b0f0e44; exit=0; EXPECT=matched; output-sha256=ee9c2eb795e7eb9ce37837882c8b18e6024442d99999f545aa79aa0a2e4275f3; output-bytes=49; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G9e: positive control: a watchdog that calls Stop() is flagged
  CHECK: node tools/gates/wp-201/check-harness.mjs --control watchdog-stop
  EXPECT: HARNESS CONTROL FLAGGED watchdog-stop
  EVIDENCE: automatic-evidence=v1; definition-sha256=a086889eca060ad532185d5a93cfb084c592147b41c4ed8890fb02081c2244c3; exit=0; EXPECT=matched; output-sha256=f5847f68da96b0eafcf09b94b883fedca1a3967aef2714f8b8aa85592874819b; output-bytes=49; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G9f: positive control: an unguarded remote event handler is flagged
  CHECK: node tools/gates/wp-201/check-harness.mjs --control no-guard
  EXPECT: HARNESS CONTROL FLAGGED no-guard
  EVIDENCE: automatic-evidence=v1; definition-sha256=11aaaea1afd84fc20980a2fec5763795cb2ff2b85caf0565a0252415fa48dd55; exit=0; EXPECT=matched; output-sha256=598548dab9468da0cf3768da177c099377be8af5aafe306a87affad42e3e47bf; output-bytes=44; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G9g: positive control: a test quest's scene without its actor (the b22 timer-only shape) is flagged by the static check
  CHECK: node tools/gates/wp-201/check-harness.mjs --control scene-no-actor
  EXPECT: HARNESS CONTROL FLAGGED scene-no-actor
  EVIDENCE: automatic-evidence=v1; definition-sha256=dae5a20ad604498e2916ecf0905e976de0497c93ba1c1a176f36e16ddfa3b9ab; exit=0; EXPECT=matched; output-sha256=3a3799c26381cd62f81abe95794feb7e2905c089c1ea0aff00f3e8e8e149705d; output-bytes=50; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G10: the cloud Papyrus checker passes all six scripts (harness, quest script, four generated fragments)
  CHECK: node tools/papyrus-check/check.mjs --import tests/gates/WP-201/bor/proto tests/gates/WP-201/bor/proto/SkTr_Proto201_Harness.psc tests/gates/WP-201/bor/proto/SkTr_Proto201_Life.psc tests/gates/WP-201/bor/proto/Fragments/Quests/QF_SkTr_Proto201_Routine_00001603.psc tests/gates/WP-201/bor/proto/Fragments/Quests/QF_SkTr_Proto201_Quick_00001605.psc tests/gates/WP-201/bor/proto/Fragments/Quests/QF_SkTr_Proto201_EncA_00001607.psc tests/gates/WP-201/bor/proto/Fragments/Quests/QF_SkTr_Proto201_EncB_00001609.psc
  EXPECT: PAPYRUS CHECK OK files=6
  EVIDENCE: automatic-evidence=v1; definition-sha256=065dc20adb31e95660bf0bb084c32dc535db309541687fb447faaeb27a5193b4; exit=0; EXPECT=matched; output-sha256=e3366c244e2622358a1e70f05a13dfdc8c9eb7da2d5d51bdc07a889e342e2d82; output-bytes=490; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G11: the behaviour-table check passes a simulated session with 50 complete raw cycles
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/fixtures/session-good.user.log --table
  EXPECT: BEHAVIOUR TABLE RECORDED cycles=50 complete=50
  EVIDENCE: automatic-evidence=v1; definition-sha256=2d08513b6535cc96c8eb521beed1fa64ae468c4cc7ed6a2d7298625ef62ffd6f; exit=0; EXPECT=matched; output-sha256=241712560cd85ca2d91574e5687e7afca51df68eae792ab3c5e3e9bcf8070f66; output-bytes=1672; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G11c: positive control: a session whose raw block stopped early (missing lines, fewer than 50 cycles) is flagged
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/fixtures/session-raw-short.user.log --table --must-flag
  EXPECT: TABLE CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=51778dbe79e24e50af2321cf887f3716c89c00c7a083aea4db67ec37420d522a; exit=0; EXPECT=matched; output-sha256=2006cff0f1cc4c5315a127531f07f379cc7355812e7b5b82bf269bb5043c43d9; output-bytes=141; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G12: the start-routine check passes a simulated session with 50 clean routine cycles
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/fixtures/session-good.user.log --routine
  EXPECT: START ROUTINE OK cycles=50 failed=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=2c0b3f981aa7980cdf33ad7c8142708817745e113ab991b437eedf534c2ff156; exit=0; EXPECT=matched; output-sha256=776abe45875c43232076f397d35c24f191278d9b66619810afdfe1935f331bf9; output-bytes=36; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G12c: positive control: a session in which one cycle skipped its shutdown stage and another handled a ping after the cleanup request is flagged (both cycles)
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/fixtures/session-routine-bad.user.log --routine --must-flag
  EXPECT: ROUTINE CONTROL FLAGGED findings=2
  EVIDENCE: automatic-evidence=v1; definition-sha256=20b895f2765563c8120cd03aeaaa2991b2f8bb4c1bf0d5b5bc9e540d3bc694c8; exit=0; EXPECT=matched; output-sha256=326a2d6db9ebda0d1bda138357c7a6aeebbc46bcbf50444e2bd6d75d32b82618; output-bytes=247; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G12d: positive control: the good session with one routine shutdown line removed in memory is flagged (the mutation leaf-wp-201.2 B9c applies to the real log)
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/fixtures/session-good.user.log --routine --mutate drop-shutdown --must-flag
  EXPECT: ROUTINE CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=8121200478d4afe0837befe2a3d410454803e112ec9960cd628a714ccc79f909; exit=0; EXPECT=matched; output-sha256=fec36781bdc5b5e018d9e8a6307fc196b50c5e393edd29146a10d80ece55860b; output-bytes=96; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G12e: positive control: the good session with one ping handled after a stop is flagged (leaf-wp-201.2 B9d)
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/fixtures/session-good.user.log --routine --mutate handle-stale-ping --must-flag
  EXPECT: ROUTINE CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=04ef3eed49ba9a676a50347c5be08c85f5981eeb238d696722af7f6a74ce8f77; exit=0; EXPECT=matched; output-sha256=5897a67e138cceeb71ea5ad91fe94107d5ce92f35b980f0eb01104e57fb7995b; output-bytes=95; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G13: the forced-failure check passes a simulated session in which the busy hunter, no navmesh point and ship None each skip cleanly and a normal start works after
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/fixtures/session-good.user.log --forced
  EXPECT: FORCED FAILURES CLEAN cases=3 after=ok
  EVIDENCE: automatic-evidence=v1; definition-sha256=6e32e304cf2067931431c4b051bce8a020f861a4756263a8d68cb06596a28782; exit=0; EXPECT=matched; output-sha256=279e1a40b7007e5ae822b424af2a7d4ba974ea11d06293136b270e9fe7eabdd6; output-bytes=39; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G13c: positive control: a session in which a skipped quest stays running (an orphan) is flagged
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/fixtures/session-orphan.user.log --forced --must-flag
  EXPECT: FORCED CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=f82e0eee165417661c1cd94f3a202065f8e8fbea7843bf396d115e0bc807952c; exit=0; EXPECT=matched; output-sha256=ed97607a18352e371050627911a86634c3ad81e805fe2e4c7130cf29fcb81ad4; output-bytes=117; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G13d: positive control: the good session with the busy skip left running in memory is flagged (leaf-wp-201.2 B10c)
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/fixtures/session-good.user.log --forced --mutate orphan-skip --must-flag
  EXPECT: FORCED CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=9b79a92483eede9f38695a968cc96347676f3e618d70cc4a275ccb8b70edbb34; exit=0; EXPECT=matched; output-sha256=ed97607a18352e371050627911a86634c3ad81e805fe2e4c7130cf29fcb81ad4; output-bytes=117; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G14: the fallback pair's result is recorded from a simulated session (20 cycles of two identical quests in turn)
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/fixtures/session-good.user.log --pair
  EXPECT: PAIR RECORDED cycles=20 passed=20
  EVIDENCE: automatic-evidence=v1; definition-sha256=de5473bbeec32dc377919b877f831284671619f78e0678cd830fa328f138a514; exit=0; EXPECT=matched; output-sha256=96e303984dd76250d44462f2863338756c538fbab4d8227c2226679cc854dac1; output-bytes=507; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G15: the answer recorder gives Yes on the good session, each equal to its committed answer and gate-results fixtures
  CHECK: node tools/gates/wp-201/record-answer.mjs --log tests/gates/WP-201/fixtures/session-good.user.log --answer tests/gates/WP-201/fixtures/answer-good.json --doc tests/gates/WP-201/fixtures/gate-results-good.md --check
  EXPECT: ANSWER RECORDED Yes routine=50/50 forced=clean pair=20/20
  EVIDENCE: automatic-evidence=v1; definition-sha256=7eab780f6bf62e48fa7f5b7691a7b14fafb411ae7832685ea65770eeb0e5f83f; exit=0; EXPECT=matched; output-sha256=9c5ee09cdc65120059d677fe1210fed7d9d44cc5dd2e846b01dec9697386e999; output-bytes=58; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G15p: the answer recorder gives Partial when only the scene never played (the routine holds for alias, timer and registration)
  CHECK: node tools/gates/wp-201/record-answer.mjs --log tests/gates/WP-201/fixtures/session-noscene.user.log --answer tests/gates/WP-201/fixtures/answer-noscene.json --doc tests/gates/WP-201/fixtures/gate-results-noscene.md --check
  EXPECT: ANSWER RECORDED Partial
  EVIDENCE: automatic-evidence=v1; definition-sha256=b2674d776abe13ebd8732455b6251875c2e0993bcfb90ae6f43ab6ba2d60c0c2; exit=0; EXPECT=matched; output-sha256=ffee42bfd8102ce4cc7bbdb9433d10e0b7d601b0d338b8b880e0a76d220bd660; output-bytes=60; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G15n: positive control: the answer recorder gives No when routine cycles fail on something other than the scene
  CHECK: node tools/gates/wp-201/record-answer.mjs --log tests/gates/WP-201/fixtures/session-routine-bad.user.log --answer tests/gates/WP-201/fixtures/answer-routine-bad.json --doc tests/gates/WP-201/fixtures/gate-results-routine-bad.md --check
  EXPECT: ANSWER RECORDED No routine=48/50
  EVIDENCE: automatic-evidence=v1; definition-sha256=4f3bb8daca73c42d39300d835f8b80a439a52da3e9afde629a198e311dd61535; exit=0; EXPECT=matched; output-sha256=4bf5e699f80994fbc4e93286bce4ba82321c165d3ef2e0ab12ee96224d13a7d6; output-bytes=57; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G16: the bor evidence checker passes a complete evidence folder (build, compile of 6 scripts, deploy of 7 files, session)
  CHECK: E=tests/gates/WP-201/fixtures/bor-evidence; node tools/gates/wp-201/check-bor-evidence.mjs --build --evidence-dir $E/good --hash-file $E/hash.sha256 && node tools/gates/wp-201/check-bor-evidence.mjs --compile --evidence-dir $E/good --hash-file $E/hash.sha256 && node tools/gates/wp-201/check-bor-evidence.mjs --deploy --evidence-dir $E/good --hash-file $E/hash.sha256 && node tools/gates/wp-201/check-bor-evidence.mjs --session --evidence-dir $E/good --hash-file $E/hash.sha256
  EXPECT: SESSION EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=7bd93c1c4a3e62e5e07f643c9a359691611e719046ce38ecf5ca64b9e9c78d17; exit=0; EXPECT=matched; output-sha256=d9b3ede91ac439d5d170508141770c9cf6ed5caa0e709b3b40bf6906644319d7; output-bytes=95; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G16c: positive control: a compile log with -release is flagged
  CHECK: node tools/gates/wp-201/check-bor-evidence.mjs --compile --evidence-dir tests/gates/WP-201/fixtures/bor-evidence/release --hash-file tests/gates/WP-201/fixtures/bor-evidence/hash.sha256 --must-flag
  EXPECT: EVIDENCE CONTROL FLAGGED findings=1 first=compiled_with_-release_or_-final
  EVIDENCE: automatic-evidence=v1; definition-sha256=af5c127f639a40ae0c04686d4c999425232c17edf6ec10532a235e8a50a686c8; exit=0; EXPECT=matched; output-sha256=43fc2369b7a0a9fd620f9d44816a2946312e69e5025de27120bebb07150c9fe5; output-bytes=75; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G17: the bor runner's pure parts pass their unit tests (session arguments, compile never -release, frozen build without game data, the DONE pattern matches the harness, scripts in a fixed order, the harness never prints the failure word)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tests/gates/WP-201/bor --min 8
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=377066726e35a7eaf5e4806eb248fb48ed96f22c6fd9507e82f7a0546df489cf; exit=0; EXPECT=matched; output-sha256=dcc2a84d9290549eedbdf7e2cf675bcf79f70ede906b0a5ffd0018e3785b483b; output-bytes=26; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G18: the bor run sheet names every leaf-wp-201.2 gate, every script it calls exists, the game session is the only PC-free part, the other parts are windowless, gate-check runs only through the redacting wrapper, and no command uses grep/tail/findstr or a bare python
  CHECK: node tools/gates/wp-201/check-runsheet.mjs
  EXPECT: RUNSHEET OK gates=20
  EVIDENCE: automatic-evidence=v1; definition-sha256=bb519a4cac077e79781804b88c9c764cd1293b9013d695bcf30f368a9ae0b858; exit=0; EXPECT=matched; output-sha256=040dcd4668e5a5d20f26af38ab807e21cd6e50c699c279daf20484dfec3b0322; output-bytes=33; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G18c: positive control: a run sheet with a gate not named, a bare python and the game session in Part A is flagged
  CHECK: node tools/gates/wp-201/check-runsheet.mjs --sheet tests/gates/WP-201/fixtures/bad-bor-run.md --must-flag
  EXPECT: RUNSHEET CONTROL FLAGGED findings=3
  EVIDENCE: automatic-evidence=v1; definition-sha256=d10e08063167d06336d4ba07ea6fbccfa5f825c7a7da86a27ccac91780ecdb94; exit=0; EXPECT=matched; output-sha256=e9187de9d6d982e5325cf2368292c336c6b14dd10f3073a21ababc3c0915babd; output-bytes=36; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G19: the draft ledger of leaf-wp-201.2 passes strict lint with no manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-201/leaf-wp-201.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=9452f99805e8bc69d655f9dea3f5ced88ad67d806536c88dca087bba758336b5; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G20: the redacting gate-check wrapper the run sheet uses removes the Windows user folder and login name (its self-test, with its positive control)
  CHECK: node tools/gates/wp-200/redact-gate-check.mjs --self-test
  EXPECT: REDACT SELF-TEST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3cc3ac6c3f016d5cef2c3803bc9a18c295ce7342eb8397112d3a8973c4462968; exit=0; EXPECT=matched; output-sha256=a4940d1ac781db35761421e4dfbf92aaed5032e24f7f6079a2ac7a3ee85d775e; output-bytes=28; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G21: no file this leaf writes holds the banned word (D131), and none is a plugin or compiled script
  CHECK: node tools/gates/wp-201/check-hygiene.mjs
  EXPECT: HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ae11891d6bd164812b0f772807e1b55b3a0c503bcee4bed1600b08dafc9e22e7; exit=0; EXPECT=matched; output-sha256=631602b63b13f9255e62dd702021071dae33a6c71876818aa8bb4a886b8bc18d; output-bytes=21; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G21c: positive control: a temp file with the banned word and a temp .esp are both flagged
  CHECK: node tools/gates/wp-201/check-hygiene.mjs --control
  EXPECT: HYGIENE CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=c6bc19d2b3148d5704504451777c0db3cf68cae39e28e5c58fd9ceb93dbb4fe4; exit=0; EXPECT=matched; output-sha256=d72c647bf445e0d65f863d1294d77692d3a39b7677e27fecc634b61a3cd54d34; output-bytes=24; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G22: regression: WP-206's alias layout is still written (its writer check and its .NET alias facts pass on the changed C# source)
  CHECK: node tools/gates/wp-206/check-writer.mjs && node tools/gates/wp-206/check-dotnet-alias.mjs
  EXPECT: DOTNET ALIAS TESTS PASSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=8f835bc62ea8609d57e47fbe6ccd37c93340ad491a88e935f0e9a0a132598613; exit=0; EXPECT=matched; output-sha256=3e280856a548694b711fec48509cbf4a78d38065504210c6e5c2c42a458ca66c; output-bytes=68; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G23: the WP-141 gate fixtures (fields-extra.json among them) equal a regeneration from the schema with the new Scene kind
  CHECK: python3 tools/records/tests/make_fixtures.py --check
  EXPECT: FIXTURES CURRENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=612ac83de3c42727aa11b5d1f80b5dfddad12db3eb3c66d28fc84b970ab91a46; exit=0; EXPECT=matched; output-sha256=3eb3e2941c7f710115d92bf8d86f28c6ce6b351e5ba24d47e523d754283e7b69; output-bytes=17; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G24: the bor gate for the C# tests (leaf-wp-201.2 B1, --host Windows) can fail: on the committed cloud evidence (recorded on Linux) it is flagged, so B1 passes only after run_dotnet_tests.py ran on bor
  CHECK: node tools/gates/wp-201/check-dotnet-scene.mjs --host Windows --must-flag
  EXPECT: DOTNET SCENE CONTROL FLAGGED findings=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=1aea07a4be613c3943c5c1a790c99f66abfe29e9aff3896c2bb432b155e2068e; exit=0; EXPECT=matched; output-sha256=570288b5bfa1b8b8ad76f9f354f36bc34bc90bf22c6e9514a57198c83511f730; output-bytes=40; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G25: the session checks give the same table, routine, forced and pair results when every tag, line type and word value is in the other case (the game folds equal string literals to one case; b22 logged Quick as QUICK), on the good fixture and on the b22 log
  CHECK: for L in tests/gates/WP-201/fixtures/session-good.user.log tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log; do for m in table routine forced pair; do node tools/gates/wp-201/check-session.mjs --log $L --$m --mutate fold-case --same-unmutated || exit 1; done; done
  EXPECT: /PAIR SAME UNDER fold-case lines=22\s*$/
  EVIDENCE: automatic-evidence=v1; definition-sha256=0d487e446b8daf284f6fa4aec4b06b70233ede6aa2c84a6a2ef7b5b6e7da8be8; exit=0; EXPECT=matched; output-sha256=7240a047b0508173933eeb191d26dd3495c0ad980bd68be18d4e02538e0eb189; output-bytes=289; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G25c: positive control: the same-result check fails when the change does alter the result (the quick block's observations removed)
  CHECK: if node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log --table --mutate drop-quick-after --same-unmutated > /dev/null; then echo "control passed"; else echo "SAME CONTROL FLAGGED"; fi
  EXPECT: SAME CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=2e2628643b2abdbe1694f40e6726aeeb677b3f2f7f4afb5b6afc9b01e6740141; exit=0; EXPECT=matched; output-sha256=2104a0c8e41b2b9a4d860fc4c6a2dbff78db3e73d7e99b36a9dff2fd75875af6; output-bytes=21; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G26: the b22 log is read in full: the behaviour table covers all 50 raw cycles and all 20 quick cycles (b22's committed table showed the quick block as 0 cycles), and the quick row reads Start() accepted 20 of 20, 15 set up, 5 not set up for the new request
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log --table
  EXPECT: /refused \(false\): 0; accepted and set up: 15; accepted but not set up for the new request: 5[^]*BEHAVIOUR TABLE RECORDED cycles=50 complete=50 quick=20/
  EVIDENCE: automatic-evidence=v1; definition-sha256=de1d386b0c5cfef61dc65182632d81eac87d35e9a48c9e6bea2818181d5ac462; exit=0; EXPECT=matched; output-sha256=c72f366cb5c8ff0c3efb989c822f644d4c206f702ee509868d8d065768c50962; output-bytes=1669; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G26c: positive control: the b22 log without the quick block's observations is flagged by the table check (a block the checker cannot read is not a table)
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log --table --mutate drop-quick-after --must-flag
  EXPECT: TABLE CONTROL FLAGGED findings=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=b6e43c00204a86499a5b2e4b4c2b8c68dba3f61ea8d1cd7202a37e446c122347; exit=0; EXPECT=matched; output-sha256=b60128124e9ccb69e01299bd525fc1a0df2c37efef44fd00e0dc2495208b988f; output-bytes=95; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G27: positive control for save rule L11: a routine cycle whose Start() came after the full stop wait (the quest had not stopped) is flagged by the routine check on the good fixture
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/fixtures/session-good.user.log --routine --mutate start-before-stopped --must-flag
  EXPECT: /Start\(\) before the quest had stopped[^]*ROUTINE CONTROL FLAGGED findings=1/
  EVIDENCE: automatic-evidence=v1; definition-sha256=0816bfbac6641cc90c9fa70057d365f1d011c376b4baf2960743261ea7fe8eeb; exit=0; EXPECT=matched; output-sha256=2735e9ed9beb0786b2042e87c4c65dde6a007097af1b859feaf201d1b991ab18; output-bytes=119; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries

- [x] G28: the b22 answer, counts and behaviour table committed in tests/gates/WP-201/evidence/ and docs/parts/WP-201/gate-results.md equal a recomputation from the committed b22 log with the case-blind checker (Partial; the scene never played)
  CHECK: node tools/gates/wp-201/record-answer.mjs --check && node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log --table --out tools/records/out/wp201-gate/table.md > /dev/null && node -e "const fs=require('fs');const a=fs.readFileSync('tools/records/out/wp201-gate/table.md','utf8').split('\n').filter(l=>l.startsWith('|')).join('\n');const b=fs.readFileSync('tests/gates/WP-201/evidence/behaviour-table.md','utf8').split('\n').filter(l=>l.startsWith('|')).join('\n');if(a!==b){console.error('behaviour-table.md differs');process.exit(1)}console.log('B22 TABLE CURRENT')"
  EXPECT: /ANSWER RECORDED Partial routine=0\/50[^]*B22 TABLE CURRENT/
  EVIDENCE: automatic-evidence=v1; definition-sha256=120e1c07c59cc323b7fa438059e3db1c5bf1882e1b1bc21de86281262de1682c; exit=0; EXPECT=matched; output-sha256=c7e63a6194e55fbdc59a296010a729dadaf13cfbe3ce2e483392cf740f257f7a; output-bytes=78; shell=/bin/sh; cwd=/root/orch/w201f; path=243f48180bbe/17 entries
