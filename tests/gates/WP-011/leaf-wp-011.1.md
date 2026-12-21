# Gates: leaf-wp-011.1 tracker device terminal (cloud: generator kinds, test plugins, harness, checkers, bor run sheet)

OWNS: tools/records/recordslib/planner.py, tools/records/schema/fields.json, tools/records/SkTrRecords/RecordWriter.cs, tools/records/SkTrRecords/RecordDumper.cs, tools/records/SkTrRecords/Program.cs, tools/records/SkTrRecords/VanillaLookup.cs, tools/records/SkTrRecords.Tests/ItemTerminalTests.cs, tools/records/tests/test_items_terminal.py, tools/records/README.md, tools/records/records.config.json (the WP-011 block only), tests/gates/WP-141/records/fixtures/fields-extra.json, tests/gates/WP-141/records/evidence/dotnet-test.json, tools/gates/wp-011/**, tests/gates/WP-011/**, docs/parts/WP-011/**

Scope: WP-011 (gate G-10, tracker device terminal) in the cloud. The records generator gains the kinds Weapon and Ingestible (a copy of one vanilla item: our name, the source's model and data, scripts dropped), template body texts in terminal menus (TPLT), and a read-only `vanilla` lookup of Starfield.esm (terminal menus with template items or text tags, weapons, aid items, terminals). Two dev-only test plugins are specified in the WP-011 FormID block 000C00-000CFF (SkTr_Proto_WP011.esm: two device items, two hidden terminals in an interior cell of their own, four terminal menus with template items and template body texts, the zero-g and capture cells, the device quest; SkTr_Proto_WP011_Auto.esm: the harness quest), with two Papyrus scripts (the device quest and the S1 harness), the bor runner, the checkers that decide the bor sessions from their logs, the answer recorder, the bor run sheet docs/parts/WP-011/bor-run.md and the bor ledger tests/gates/WP-011/leaf-wp-011.2.md. Nothing here runs the game: every in-game fact is a bor gate.

WP-011 block (MASTER-PLAN, snapshot tests/gates/WP-011/wp-011-block.md). F/D read: F-43 (the device UI on a hidden terminal; fallback chained Message menus), D55 (the intel/weakness file: the dossier page with template body texts), D56 (the visible clock home screen: the home page with a template body text and a value tag), D117 (client > Broker > hunter chain: the 40 entries stand for the chain's list). Decided D-IDs only shape the test content; no story decision is made here. Deviation: RT-29 says "tag syntax read from vanilla TMLM in the CK"; it is read with the generator's Mutagen lookup instead (read-only, no CK; bor B2/B3), and the CK is not needed.

Acceptance clause -> gate: item opens the terminal on foot in a city, in combat, in zero-g, while captured -> bor B10 (harness, cloud G9/G9c); in the pilot seat, aboard a hunter ship -> bor B16 (a person, session D; cloud G9b); unloaded interior cell -> bor B11 (cloud G9, G9c); 40 dynamic entries with paging and text replacement -> generator G2, G4, G7, bor B12, B14, B16; 50 open/close cycles without errors -> bor B13 (cloud G9, G9p, G9c); tag syntax from vanilla -> G11, bor B2, B3; the item and the TMLM written by the generator (CK-05) -> G1, G2, G4; the yes/no answer with the fallback as a question for Stephen -> G10, bor B17. Brief items: FormID block -> G5; Papyrus check -> G6; bor ledger lint -> G16; run sheet with exact cmd.exe commands -> G15; redacted gate-check -> G17; no binaries, banned word -> G18; regression of the generator's earlier leaves -> G19.

- [x] G0: this ledger passes strict lint with no manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-011.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=c4bb5402c6bbd97a1e74aaffb5c36232774be24d8fb7ba8f2642cba34180fcfd; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G0c: the committed ledger copy has the same gates, CHECKs and EXPECTs as the working ledger
  CHECK: node tools/gates/wp-200/check-ledger-copy.mjs .unlazy/m0/gates/leaf-wp-011.1.md tests/gates/WP-011/leaf-wp-011.1.md
  EXPECT: LEDGER COPY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=a681f66bd55644d3e5403f2f64fe3589bdda345c0712940d81b8a1d781b842e8; exit=0; EXPECT=matched; output-sha256=3d9090b2fd4981b7cc5d93f2b0a8bb47daae26e8fd88fdb089e6adaa1695dca5; output-bytes=24; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G1: the records generator's Python tests pass, the new ones included (Weapon and Ingestible plans, template body texts, the frozen test-plugin plans with every ID in 000C00-000C7F), at least 161 tests
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tools/records/tests --min 161
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=0adca3da02e113618f8f04f17a5009006a1d5152183a08a897608954f01396c4; exit=0; EXPECT=matched; output-sha256=25d66b7ba2bd61928b9b4d725be6d11c3d32ab4989bdb4efcb62fe90b35a6a4f; output-bytes=28; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G2: the C# generator builds and every [Fact] of ItemTerminalTests passed on .NET 10 in the cloud, for the current C# source (the copies have our name and no scripts, template items and body texts are in the bytes, the vanilla lookup lists template menus, a copy without game data is refused), with the whole-suite rule of WP-141 G10
  CHECK: node tools/gates/wp-011/check-dotnet-items.mjs
  EXPECT: DOTNET ITEMS TESTS PASSED facts=5
  EVIDENCE: automatic-evidence=v1; definition-sha256=3e927e68eb2131359d19609e27fd53fb611d76a197eb1c90b0eb71dda2d14f70; exit=0; EXPECT=matched; output-sha256=3c4e779c86d66520d5c6cf49c2e3563642d21dcd04ed01cd54abdf59e73ad00d; output-bytes=34; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G2c: positive control: the .NET evidence of the source before WP-011 is flagged
  CHECK: node tools/gates/wp-011/check-dotnet-items.mjs --evidence tests/gates/WP-011/fixtures/dotnet-test-before-wp011.json --must-flag
  EXPECT: DOTNET ITEMS CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=94a08bd33bebf05c2e813959099997d58f88305b2a8e2841d7765ccf231c6a38; exit=0; EXPECT=matched; output-sha256=8156994cdaefa21a7362aeb12b8b06feaf43638b325ede42b642b3bccff7414d; output-bytes=40; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G3: regression: every plan field is still read by the C# writer and written by the dumper (WP-141 parity, the new kinds included) and the diff check passes the fixture dump
  CHECK: node tools/gates/wp-141/records/check-parity.mjs --root tools/records && node tools/gates/wp-141/records/check-verify.mjs --plan tests/gates/WP-141/records/fixtures/verify/plan.json --dump tests/gates/WP-141/records/fixtures/verify/dump-good.json
  EXPECT: RECORDS VERIFY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=093ce95d958c39102b570a0b986f18f1ed394066e83f4a0070bf4e6625eab558; exit=0; EXPECT=matched; output-sha256=9e42def4d180b7408c303c0a057a7a5a0886854ec4a0618a78e7873cc7287db1; output-bytes=56; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G4: both test plugins plan with their frozen locks (no FormID would change) and equal the committed plans that the harness check reads (device item bases aside: they are picked on bor)
  CHECK: node tools/gates/wp-011/check-plans.mjs
  EXPECT: PLANS CURRENT plugins=2
  EVIDENCE: automatic-evidence=v1; definition-sha256=0bf7c35cc16fbdd82f7deaecd6cd68eb84b9292b7fbcf82a8b10c5f6095c8f97; exit=0; EXPECT=matched; output-sha256=f7e54e5d1422ab52885af04ff9e7c7c5f0946af84c7e76fa9cd424f49851a979; output-bytes=254; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G4c: positive control: a committed plan with one changed value (EntryCount 25) is reported stale
  CHECK: node tools/gates/wp-011/check-plans.mjs --proto-fixture tests/gates/WP-011/fixtures/plan-entries25.json --must-flag
  EXPECT: PLANS CONTROL FLAGGED E_STALE
  EVIDENCE: automatic-evidence=v1; definition-sha256=fefc120c0176b314da594be4da1adb6c8c88fe9ca78128205ba6da87481ee939; exit=0; EXPECT=matched; output-sha256=6962620f038fd7bb0dfe03641f335295001af3f94dcda73f0e03f881f7dd1658; output-bytes=395; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G5: every locked FormID of the two test plugins is in the WP-011 block (device plugin 000C00-000C7F, harness 000C80-000CFF), both configs allow Starfield.esm only, and the shared config holds the WP-011 block 000C00-000CFF overlapping no other
  CHECK: node tools/gates/wp-011/check-block.mjs
  EXPECT: BLOCK OK ids=38
  EVIDENCE: automatic-evidence=v1; definition-sha256=a77588d941882d476120d27484327db540741418f49e30b34c0656d7576a5cf9; exit=0; EXPECT=matched; output-sha256=ac806648890a9f488dbb71a46ce8cd961abb0a8f436f836ade292544f395a34a; output-bytes=16; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G5c: positive control: a harness lock with an ID outside its range is flagged
  CHECK: node tools/gates/wp-011/check-block.mjs --auto-lock tests/gates/WP-011/fixtures/auto-lock-outside.json --must-flag
  EXPECT: BLOCK CONTROL FLAGGED E_OUTSIDE
  EVIDENCE: automatic-evidence=v1; definition-sha256=7fd513133754e49a260e04f67bc8d87f7bf35b1d8094f8e950afd8b89e7f2e28; exit=0; EXPECT=matched; output-sha256=58137df8ca7dfdc2bb53040065183a969edee1ba87f90089994785d806297717; output-bytes=88; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G6: the cloud Papyrus checker passes both dev-only scripts (compiled without -release/-final)
  CHECK: node tools/papyrus-check/check.mjs tests/gates/WP-011/bor/scripts/SkTr_Proto011_Device.psc tests/gates/WP-011/bor/scripts/SkTr_Proto011_Auto.psc
  EXPECT: PAPYRUS CHECK OK files=2
  EVIDENCE: automatic-evidence=v1; definition-sha256=287a0b1b40c786b7a00439e61c29bf7948b58d55ebc61971ea5f463e746b8f91; exit=0; EXPECT=matched; output-sha256=a779e3c56919d564f93f4dd15270831afa9a356020a2f16719f5915a275299b0; output-bytes=145; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G7: the plans, the scripts, the checker and the runner agree: every spec property is declared in its script with a matching type and in name order; EntryCount 40, PageSize 20 and Cycles 50 equal the checker's numbers; DeviceQuestId equals the lock's 000C24 and DevicePlugin the device plugin; one user log name everywhere; the runner waits for both DONE lines; the harness runs all four scripted scenarios; every template index the script fills is a template item (ID = index) or template body text; no variable named Length, no on-screen debug text, no FAIL literal, OnQuestInit present
  CHECK: node tools/gates/wp-011/check-harness.mjs
  EXPECT: HARNESS CONSISTENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=3b67d61f3acc113ab7504998670eb70d34f922bd7bc0f92b86b6707ec5c43eb3; exit=0; EXPECT=matched; output-sha256=f5f127517d8dc0c9d3aab470a806842ad851d05e7b76817d255165517a14d285; output-bytes=30; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G7c: positive control: a plan with 25 entries, a harness without the zero-g scenario and a wrong quest ID are each flagged
  CHECK: node tools/gates/wp-011/check-harness.mjs --plan tests/gates/WP-011/fixtures/plan-entries25.json --auto tests/gates/WP-011/fixtures/auto-no-zerog.psc.txt --auto-plan tests/gates/WP-011/fixtures/auto-plan-wrong-quest.json --must-flag
  EXPECT: HARNESS CONTROL FLAGGED E_ENTRIES,E_QUEST_ID,E_SCENARIO
  EVIDENCE: automatic-evidence=v1; definition-sha256=59a5822cc3ea4dd5586cdf8766235d7f3b870e223d8a52c97f8cb0525326790a; exit=0; EXPECT=matched; output-sha256=551a05a3654b8fbb814ee8a276526574cdf5ff8c80241eafd87dc8540d7edc13; output-bytes=220; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G7m: positive control (bor b22 audit): a harness that places the combat enemy 600.0 away (Skyrim units; Starfield positions are metres) is flagged
  CHECK: node tools/gates/wp-011/check-harness.mjs --auto tests/gates/WP-011/fixtures/auto-skyrim-units.psc.txt --must-flag
  EXPECT: HARNESS CONTROL FLAGGED E_METRES
  EVIDENCE: automatic-evidence=v1; definition-sha256=a477bf79a58b0972071fae6ee22fa9f07f0daed55871cfdb5216f652c191195f; exit=0; EXPECT=matched; output-sha256=0a779b6710de9d2e8e38dd9e55b41c0c4221e86d6d7f02951ce252b63e59ed47; output-bytes=125; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G8: the synthetic session logs and the synthetic bor evidence folder equal a fresh render of their generator
  CHECK: node tools/gates/wp-011/fixtures.mjs --check
  EXPECT: EVIDENCE FIXTURE CURRENT files=19
  EVIDENCE: automatic-evidence=v1; definition-sha256=081bc3c6e0013d512ca56ea18f5f60930c0d8a621cce2e44c6e57318fb196e2a; exit=0; EXPECT=matched; output-sha256=68b9fe1eef7484548ff54b2ac498e6bb53f0d277d55d2bc26de57cb35f8ef535; output-bytes=60; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G9: the S1 checks pass the good synthetic log: started and finished, an item open in each scripted state closed by script, every open from the unloaded cell, 40 entries built, 50 cycles with no Papyrus error about our scripts
  CHECK: L=tests/gates/WP-011/fixtures/sessions/s1-good.log; node tools/gates/wp-011/check-session.mjs --log $L --check s1 && node tools/gates/wp-011/check-session.mjs --log $L --check scenarios && node tools/gates/wp-011/check-session.mjs --log $L --check unloaded && node tools/gates/wp-011/check-session.mjs --log $L --check entries && node tools/gates/wp-011/check-session.mjs --log $L --check cycles --papyrus tests/gates/WP-011/fixtures/sessions/papyrus-good.log
  EXPECT: OPEN CLOSE CYCLES OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=2a9b3dbeb6c27dc8f8efc9fe325f76e3dbad073e2b22e2ed62d3ff73b07d9a8d; exit=0; EXPECT=matched; output-sha256=46d6d9c87c9c3b36518e46afe15e2525271514891c1204cae0be2dc63196c441; output-bytes=715; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G9b: the session D check passes the good synthetic log (pilot seat landed and in space, another ship, both pages and the dossier, the DONE line)
  CHECK: node tools/gates/wp-011/check-session.mjs --log tests/gates/WP-011/fixtures/sessions/d-good.log --check d
  EXPECT: PERSON SESSION OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=24fe4e667394b90b9887fdc0014df89ee353a27287b18907873750c4ebee51bb; exit=0; EXPECT=matched; output-sha256=b542f2f1a1db1786cbc4d498898f4af35876d1c7bda1770ac5f191d0dc66284e; output-bytes=120; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G9p: a vanilla Papyrus error whose stack does not name our scripts is not counted against the cycles
  CHECK: node tools/gates/wp-011/check-session.mjs --log tests/gates/WP-011/fixtures/sessions/s1-good.log --check cycles --papyrus tests/gates/WP-011/fixtures/sessions/papyrus-vanilla-error.log
  EXPECT: OPEN CLOSE CYCLES OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=bee1f8852ad8695fb672c16be60773985091559788730febfc37548e49f987e6; exit=0; EXPECT=matched; output-sha256=09e9930d4e86cc04f7535bdbab321e9b0e64000efa8ede383156016404ff01ea; output-bytes=71; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G9c: positive controls: each bad synthetic log is refused by its check (no device quest, no DONE line, no combat state, a loaded terminal cell, 25 entries, 49 cycles, an error in our script's stack, no opening in space)
  CHECK: F=tests/gates/WP-011/fixtures/sessions; C=tools/gates/wp-011/check-session.mjs; node $C --log $F/s1-no-device.log --check s1 --must-flag && node $C --log $F/s1-no-done.log --check s1 --must-flag && node $C --log $F/s1-no-combat.log --check scenarios --must-flag && node $C --log $F/s1-loaded.log --check unloaded --must-flag && node $C --log $F/s1-short.log --check entries --must-flag && node $C --log $F/s1-few-cycles.log --check cycles --papyrus $F/papyrus-good.log --must-flag && node $C --log $F/s1-good.log --check cycles --papyrus $F/papyrus-errors.log --must-flag && node $C --log $F/d-no-space.log --check d --must-flag
  EXPECT: SESSION CONTROL FLAGGED d E_PILOT_SPACE
  EVIDENCE: automatic-evidence=v1; definition-sha256=81a6ec23476759186f714287ad392fdb1ee720c420ce4ac59044aa7f0fd5e154; exit=0; EXPECT=matched; output-sha256=29a17dc8d5fa2149b62cd3c7ec8ee6d29dd54aeed81691967df505c5c783c43f; output-bytes=1708; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G9f: game-log tokens are read without regard to case (bor b22: the game logs a literal in the case it first met, "ref" as "Ref"): the good S1 and D logs with their scenario, route, menu, how and ship values and two keys in other cases pass every check
  CHECK: F=tests/gates/WP-011/fixtures/sessions; C=tools/gates/wp-011/check-session.mjs; L=$F/s1-casefold.log; node $C --log $L --check s1 && node $C --log $L --check scenarios && node $C --log $L --check unloaded && node $C --log $L --check entries && node $C --log $L --check cycles --papyrus $F/papyrus-good.log && node $C --log $F/d-casefold.log --check d
  EXPECT: PERSON SESSION OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=69a353de25ff409503a824889c0e256d99d58ff825b40b5c4787c64926a2c5cc; exit=0; EXPECT=matched; output-sha256=870530c05a1125c40f59973d658fac3971c2562b084c610cb4caeda2bc13abc6; output-bytes=835; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G9fc: positive control: the case-folded S1 log with one genuinely wrong scenario token (Kombat for combat) is still refused
  CHECK: node tools/gates/wp-011/check-session.mjs --log tests/gates/WP-011/fixtures/sessions/s1-casefold-wrong.log --check scenarios --must-flag
  EXPECT: SESSION CONTROL FLAGGED scenarios E_SCENARIO
  EVIDENCE: automatic-evidence=v1; definition-sha256=9a4672fea0073910320a633c0791e8be32eed15d5f3242318ed63b5a6de4514d; exit=0; EXPECT=matched; output-sha256=80081aa4d3825162997967a921528a63febc61c872199d16d620bfb404e9df6d; output-bytes=421; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G10: the answer recorder gives Yes on the good logs and review, Partial with the four session-D facts "not tested" on S1 alone, and Partial with combat, space, render and cycles "not met" on the bad ones (with the fallback question for Stephen), each equal to its committed fixture answer
  CHECK: F=tests/gates/WP-011/fixtures/sessions; R=tools/gates/wp-011/record-answer.mjs; node $R --s1 $F/s1-good.log --s1-papyrus $F/papyrus-good.log --d $F/d-good.log --d-papyrus $F/papyrus-good.log --render $F/render-review-good.json --out $F/answer-yes.json --check && node $R --s1 $F/s1-good.log --s1-papyrus $F/papyrus-good.log --render $F/render-review-good.json --out $F/answer-s1-only.json --check && node $R --s1 $F/s1-no-combat.log --s1-papyrus $F/papyrus-errors.log --d $F/d-no-space.log --d-papyrus $F/papyrus-good.log --render $F/render-review-bad.json --out $F/answer-partial.json --check
  EXPECT: ANSWER CURRENT answer=Partial
  EVIDENCE: automatic-evidence=v1; definition-sha256=610a0f187a6f84c74ed70d859d4e0c6b430e2a054ff81df869da5cb0989f3bed; exit=0; EXPECT=matched; output-sha256=7ec42f8dde4b7fc2541235e08f43a8e4cae171d0f8747260935d71e7accf3bf1; output-bytes=86; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G11: the vanilla tag shapes are derived from a lookup (the synthetic fixture: names become X, numbers N, values *, so no game text is kept) and the shapes our test menus use are listed against them
  CHECK: node tools/gates/wp-011/vanilla-tags.mjs --vanilla tests/gates/WP-011/fixtures/vanilla-fixture.json --spec tests/gates/WP-011/bor/proto/records/proto011.yaml --out tools/records/out/wp011/vanilla-tags-fixture.json
  EXPECT: VANILLA TAGS OK templateMenus=1 taggedMenus=2 shapes=5 oursSeen=5/8
  EVIDENCE: automatic-evidence=v1; definition-sha256=5d52e9207c639e2bf2e85c2f95dda6f79ec5d7c99fa6c6bf55a09963e7974751; exit=0; EXPECT=matched; output-sha256=fb4e9d04a63893dc3547587a64b8786893dd9c5a38fd4ad59c3def96f96a885d; output-bytes=68; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G11c: positive control: a lookup without template menus is refused
  CHECK: node tools/gates/wp-011/vanilla-tags.mjs --vanilla tests/gates/WP-011/fixtures/vanilla-notemplate.json --spec tests/gates/WP-011/bor/proto/records/proto011.yaml --out tools/records/out/wp011/vanilla-tags-control.json --must-flag
  EXPECT: TAGS CONTROL FLAGGED E_NO_TEMPLATES
  EVIDENCE: automatic-evidence=v1; definition-sha256=bdb12f3d8ad6dffe25fd63417b634558f55cd5b188d3a4f5be1772f2ab6d1267; exit=0; EXPECT=matched; output-sha256=9730ca0bb09a273c6d8d324db6f62dbfed187fa1a4c5c4d24fb1a4baa9aebd86; output-bytes=36; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G12: the item pick rules pick Cutter and MedPack from the synthetic lookup, the committed fixture picks equal that, and the committed device item spec is the render of those picks
  CHECK: node tools/gates/wp-011/render-items.mjs pick --vanilla tests/gates/WP-011/fixtures/vanilla-fixture.json --out tests/gates/WP-011/fixtures/picks-fixture.json --check && node tools/gates/wp-011/render-items.mjs render --picks tests/gates/WP-011/fixtures/picks-fixture.json --check
  EXPECT: ITEMS RENDER CURRENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=ec78c93ec9c74fd8100e9ec11d55d390e208394a47e42aa8a9d3293b1af20e4e; exit=0; EXPECT=matched; output-sha256=5e2abc0e26c051867cdd06bbbdeb2d61d5923822fab20d674b19c285d2b1fe4b; output-bytes=61; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G12c: positive control: a lookup with no candidate weapon is refused
  CHECK: node tools/gates/wp-011/render-items.mjs pick --vanilla tests/gates/WP-011/fixtures/vanilla-nopick.json --must-flag
  EXPECT: PICK CONTROL FLAGGED E_PICK
  EVIDENCE: automatic-evidence=v1; definition-sha256=1c9f5514907836fe33a97ee764d5df0285beb85e79b8c3c1b58aa8d72ca23414; exit=0; EXPECT=matched; output-sha256=f28722c2e16eef992be233eb9cbd41037a706c9e6849a5a97c9bd8cb9e01ba6c; output-bytes=79; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G13: the bor evidence checker passes every mode on the synthetic good evidence folder (vanilla, build, compile, deploy, S1, D) and the review checker passes the good review
  CHECK: E="--evidence-dir tests/gates/WP-011/fixtures/evidence-good --hash-dir tests/gates/WP-011/fixtures/evidence-good/proto"; B=tools/gates/wp-011/check-bor-evidence.mjs; node $B --vanilla $E && node $B --build $E && node $B --compile $E && node $B --deploy $E && node $B --s1 $E && node $B --d $E && node tools/gates/wp-011/check-render-review.mjs --review tests/gates/WP-011/fixtures/sessions/render-review-good.json --shots tests/gates/WP-011/fixtures/sessions/s1-shots.json
  EXPECT: RENDER REVIEW RECORDED verdict=yes shots=2
  EVIDENCE: automatic-evidence=v1; definition-sha256=6f21c24176cbd4054c10300ae37ce9800b362c1bae329f262e3b6b405d98c2bd; exit=0; EXPECT=matched; output-sha256=f0d23b7c3e8745b46c86f24fb6107fbfb84fdcb4c7d4cc19be87b87a05249490; output-bytes=157; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G13c: positive controls: an evidence folder without build files and a review of a capture S1 did not take are refused
  CHECK: node tools/gates/wp-011/check-bor-evidence.mjs --build --evidence-dir tests/gates/WP-011/fixtures/sessions --must-flag && node tools/gates/wp-011/check-render-review.mjs --review tests/gates/WP-011/fixtures/sessions/render-review-bad.json --shots tests/gates/WP-011/fixtures/sessions/s1-shots.json --must-flag
  EXPECT: RENDER CONTROL FLAGGED E_NOT_S1
  EVIDENCE: automatic-evidence=v1; definition-sha256=0dd62e7f27dadc8eac15674c2febf1d667581cbeb77fec3bef40707c8220d7b3; exit=0; EXPECT=matched; output-sha256=ec5a0d5037d15695cb03f8d3d22956c6715394b100c63a0bc517a6be80b802a0; output-bytes=195; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G14: the bor runner's pure parts pass their unit tests (session arguments enable the test mod and the right plugins for the session only, compile never -release, frozen builds, the DONE patterns match the scripts, the shot command passes sktr_shot.py's name checks, redaction)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tests/gates/WP-011/bor --min 11
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=66faea169ce8f2af1f4c28434edfc87c98da29498b9103a80b1f55ce046d766d; exit=0; EXPECT=matched; output-sha256=18a4804337615abf721329a2028061262651d74fe11acc8345b4c3bd01979e13; output-bytes=27; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G15: the bor run sheet names every leaf-wp-011.2 gate, every script it and the ledger call exists, session S1 is only in the PC-free Part B and session D only in Part D (needs Stephen), Parts A, C and E are windowless, gate-check runs only through the redacting wrapper, and no command uses grep/tail/findstr or a bare python
  CHECK: node tools/gates/wp-011/check-runsheet.mjs
  EXPECT: RUNSHEET OK gates=25
  EVIDENCE: automatic-evidence=v1; definition-sha256=6c07100ca95872585c7a87774a30b68a28bb0894a57f0e921e3f00d7a463eb5a; exit=0; EXPECT=matched; output-sha256=86337402f50ed09d4732b2c5f4950b2935841eef1cb8189f8e553d7e87714dc7; output-bytes=33; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G15c: positive control: a run sheet with a findstr command, a direct gate-check and an unknown gate is flagged
  CHECK: node tools/gates/wp-011/check-runsheet.mjs --sheet tests/gates/WP-011/fixtures/bad-bor-run.md --must-flag
  EXPECT: RUNSHEET CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=c6109912106f2207b786539c74c2d16a3bb82f0354bb95a87c63196847162daa; exit=0; EXPECT=matched; output-sha256=80a7addfe8949a2c1c87868b943572c4f2d657059313fe968f5c7e0d760f881a; output-bytes=36; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G16: the bor ledger leaf-wp-011.2 passes strict lint with no manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-011/leaf-wp-011.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=64b5ed1f43988373f9bd2eec5d73b6035e1fc03041cc67ebf21d5a229ec3c9f1; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G17: the redacting gate-check wrapper the run sheet uses removes the Windows user folder and login name (its self-test, with its positive control)
  CHECK: node tools/gates/wp-200/redact-gate-check.mjs --self-test
  EXPECT: REDACT SELF-TEST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3cc3ac6c3f016d5cef2c3803bc9a18c295ce7342eb8397112d3a8973c4462968; exit=0; EXPECT=matched; output-sha256=a4940d1ac781db35761421e4dfbf92aaed5032e24f7f6079a2ac7a3ee85d775e; output-bytes=28; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G18: no file this leaf writes holds the banned word (D131), and none is a plugin or compiled script
  CHECK: node tools/gates/wp-011/check-hygiene.mjs
  EXPECT: HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=aab0d0a92c2055e8d383e6980ba1a6f1341613f555cbee0d7972a10b6ec5fea2; exit=0; EXPECT=matched; output-sha256=c98262f9869a485b9a8c9e60b5a8007c730fde27378dc42488008c95b4ad5c3f; output-bytes=21; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G18c: positive control: a temp file with the banned word and a temp .esp are both flagged
  CHECK: node tools/gates/wp-011/check-hygiene.mjs --control
  EXPECT: HYGIENE CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=fda898d902d4ce8450ed8b8e6fb59f7e8b8744a274eb3afadf6821aac0f15f6e; exit=0; EXPECT=matched; output-sha256=d72c647bf445e0d65f863d1294d77692d3a39b7677e27fecc634b61a3cd54d34; output-bytes=24; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G19: regression: every gate of the leaves whose code this leaf changed passes again (WP-141 leaf 141.3, WP-206 leaf 206.1, WP-006 leaf 006.1; their .unlazy lint copies skipped), with the one EXPECT this leaf changes on purpose named (WP-006 G22: records tests 153 -> 161)
  CHECK: node tools/gates/wp-011/run-regression.mjs
  EXPECT: REGRESSION OK ledgers=3 checks=90 skipped=1 drift=leaf-wp-006.1.md G22
  EVIDENCE: automatic-evidence=v1; definition-sha256=025310f86353e3ab416aed6d360d989ef7a7dd772c9fd5a91cd469dfd9ad969d; exit=0; EXPECT=matched; output-sha256=667b956f3456eff695119635cede68e3e539a829aed738051e7cbba77a4de35f; output-bytes=71; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries

- [x] G19c: positive control: a fixture ledger with a CHECK whose EXPECT is not printed is flagged
  CHECK: node tools/gates/wp-011/run-regression.mjs --ledger tests/gates/WP-011/fixtures/regression-control.md --must-flag
  EXPECT: REGRESSION CONTROL FLAGGED regression-control.md R2
  EVIDENCE: automatic-evidence=v1; definition-sha256=ff7b895c4d7f94e5ebfe71db44586ce7ab3ce60419aee72e0b8b51c5104e0d50; exit=0; EXPECT=matched; output-sha256=66aac3bd68a766ceefe7f4006b538e41fcd6c5311c6fcfa63e61c1e27902499d; output-bytes=107; shell=/bin/sh; cwd=/home/user/audit22; path=24a909f5c65e/17 entries
