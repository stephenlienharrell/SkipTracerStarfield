# Gates: leaf-wp-206.1 generated multi-alias quests (cloud: cause, generator fix, byte check, harness, bor run sheet)

OWNS: tools/records/SkTrRecords/RecordWriter.cs, tools/records/SkTrRecords/RecordDumper.cs, tools/records/SkTrRecords/AliasLayout.cs, tools/records/SkTrRecords.Tests/AliasLayoutTests.cs, tools/records/recordslib/planner.py, tools/records/tests/test_alias_layout.py, tools/records/README.md, tests/gates/WP-141/records/fixtures/verify/plan.json, tests/gates/WP-141/records/fixtures/verify/dump-good.json, tests/gates/WP-141/records/fixtures/verify/dump-missing-vmad-prop.json, tests/gates/WP-141/records/fixtures/plan-no-faction.json, tools/gates/wp-206/**, tests/gates/WP-206/**, docs/parts/WP-206/**

Scope: find why WP-021 b12's generated 2-alias quest resolved wrongly by comparing our QUST alias layout with vanilla multi-alias quests (Mutagen 0.54.4 sources, xEdit wbDefinitionsSF1.pas, vanilla SF1Edit trees) and name the difference; fix the records generator so every alias is written in the vanilla layout (C# writer and dumper, planner plan field, dev-only probe layouts for the test, Python tests here and C# tests for bor); a Node byte-level QUST alias checker with fixtures modelled on the Mutagen writer (the b12 layout flagged); a dev-only test plugin spec with a 4-alias quest in the fixed layout (plus out-of-order, mixed, and three broken-layout probes) and a harness script that logs GetAlias(i) for i = 0..3, ForceRefTo and GetReference on each (checked with tools/papyrus-check), the evidence checkers that decide the bor session, the bor runner, the bor run sheet docs/parts/WP-206/bor-run.md and the draft ledger tests/gates/WP-206/leaf-wp-206.2.md.

WP-206 block (MASTER-PLAN, copied 2026-12-11; snapshot tests/gates/WP-206/wp-206-block.md):

> **WP-206 Verify: generated quests with several reference aliases** *(added 2026-12-11 by the orchestrator from WP-021 b12, §1.1 "When a package hits an unknown")*
> - F/D: F-19, F-22 · D24
> - Depends: 141, 021 · Runs: C (generator), PC shell + PC-G (one harness session) · feeds WP-044, WP-045, WP-048 and every quest with more than one alias
> - Question (yes/no): can tools/records write a quest with 3 or more reference aliases that the game resolves correctly (`GetAlias(i)` returns alias i for every i, ForceRefTo and GetReference work on each), with no CK step?
> - Evidence so far: WP-021 b12 alias-probe on SkTr_Proto021_Enc (2 aliases, ALST 0 and 1, no ALFG/VTCK): enc0=the ALST 1 alias, enc1=None; a one-alias quest works.
> - Acceptance (one gate each): a cloud byte-level comparison of our QUST alias layout against vanilla multi-alias quests (ALST/ALID/FNAM/ALFG/VTCK/ALED order and presence, ANAM), with the difference named; the generator fix (or the reason none is possible); a harness session on bor logging `GetAlias(i)` for i = 0..N-1 on a 4-alias generated quest, every alias resolving to itself. Fallback if No: quests with several aliases are authored in the CK and harvested (WP-205 route), recorded in §2.2.

F/D read: F-19 (roster aliases Optional/Allow Disabled/Allow Dead/Allow Reserved; memory quest without aliases), F-22 (grunts spawned into fixed alias slots), D24 Decided (project rule; this leaf changes no behaviour, only the record layout).

Acceptance clause -> gate: the cloud comparison against vanilla multi-alias quests with the difference named -> G1 (SF1Edit trees and the b12 dump, measured), G2 (the upstream definitions re-read), G4-G5n (the byte-level checker on Mutagen-shaped fixtures; vanilla bytes of Starfield.esm are leaf-wp-206.2 B4/B4s); the generator fix -> G3, G6, G7, G8 (cloud) and leaf-wp-206.2 B1, B3 (C# tests and built bytes on bor); the harness session on bor -> G9-G13 (harness and its checkers, with positive controls) and leaf-wp-206.2 B7-B10. Brief items: Papyrus check -> G10; bor run sheet and draft ledger -> G15, G15c, G16; gate-check output through a redacting wrapper -> G15 (the sheet uses tools/gates/wp-200/redact-gate-check.mjs) and G17; banned word, no binaries -> G18, G18c; C# changes tested on bor -> G19 (the bor gate's checker fails on pre-WP-206 evidence).

- [x] G0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-206.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=748a6cba65c3e8211675108c3c419ae29f9711614a7a38b052f4b774c0cafc9f; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G1: WP-206 acceptance: the vanilla SF1Edit alias trees of five quests (four with 2 or more aliases) compared with the b12 dump name the difference: subrecords every vanilla reference alias carries that every b12 alias lacks (here ALFG and VTCK), ANAM the same rule in both, the fixed generator's layout lacking none, and the b12 probe line showing GetAlias(0) = the ALST 1 alias and GetAlias(1) = None
  CHECK: node tools/gates/wp-206/compare-dumps.mjs
  EXPECT: DIFFERENCE NAMED ref_missing=ALFG,VTCK
  EVIDENCE: automatic-evidence=v1; definition-sha256=6294da357b27d119669868b1014c43b389fc8bbb5aec4282254df1f0ba307821; exit=0; EXPECT=matched; output-sha256=3a4e3aba651cf320a5595325b2ec86d786f8a6ffbe7480eaf16df74678003950; output-bytes=1378; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G2: the upstream sources say what the finding cites (network): Mutagen.Bethesda.Starfield at the pinned tag writes ALFG and VTCK only when set and ANAM = max ID + 1 with an empty ALED after each alias; xEdit's wbDefinitionsSF1.pas has VTCK required and ALFG a float in reference and location aliases
  CHECK: node tools/gates/wp-206/check-sources.mjs
  EXPECT: SOURCES CONFIRM ALFG VTCK
  EVIDENCE: automatic-evidence=v1; definition-sha256=aee2aa0743c7e1bb3bddbb6efd31f94c657b47a7d8227b1fb2512d69a5529fde; exit=0; EXPECT=matched; output-sha256=f498937809504522f4193fe0b4cdc814d1587b01e3462f8bf3e80b723219c459; output-bytes=34; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G3: the generator's Python tests pass, the new alias-layout tests included (the vanilla layout is the default for every alias, a probe layout is refused in the real config and accepted only with allowAliasLayoutProbe, the committed WP-141 fixtures match the new plan shape); count measured from the run
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tools/records/tests --min 130
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ee4d0aff7d4cc8ad2de15a502106344cca086241afd12b4609293f8349942aad; exit=0; EXPECT=matched; output-sha256=d23500d7cbdd79a69137ec2706c038c7863234b05ac1d5a5b1c524e055339edb; output-bytes=28; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G4: the byte-level checker passes the fixed generator's layout (4 reference aliases, one with a unique actor, and a location alias, written as Mutagen writes them)
  CHECK: node tools/gates/wp-206/qust-alias-layout.mjs --fixture generator --check
  EXPECT: QUST ALIAS LAYOUT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=b7ce47a123d746054e66ac5b6490f5558e87a4993f176843dc6772e0bdc9c744; exit=0; EXPECT=matched; output-sha256=c9b2b7728fe78ddc3ef0c75bdd3792231abd3f0830e975f0a29cd5bb4705e497; output-bytes=491; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G4v: the checker also passes vanilla shapes: a compressed QUST record, aliases out of ID order, a collection alias head and ALTM after VTCK
  CHECK: node tools/gates/wp-206/qust-alias-layout.mjs --fixture vanillaish --check
  EXPECT: QUST ALIAS LAYOUT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=548c4af23ed02322ef8154beb855eb869fc72d47d49d00552804cc88f9d97e9a; exit=0; EXPECT=matched; output-sha256=5e02552786c501547593c528effc15749c0d1f1bfdcb4fa969fa5fb4e9058946; output-bytes=656; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G5: positive control: the b12 layout is flagged for the missing VTCK
  CHECK: node tools/gates/wp-206/qust-alias-layout.mjs --fixture b12 --must-flag E_NO_VTCK
  EXPECT: LAYOUT CONTROL FLAGGED E_NO_VTCK
  EVIDENCE: automatic-evidence=v1; definition-sha256=d362bdbb66b0bcc2d4e29edeb113377daf1e36394c1ffaf887901cc55ae6bdca; exit=0; EXPECT=matched; output-sha256=3449f10aac50ea8c530cc917016f328cddc8554722be182dc843258a8726bd6c; output-bytes=710; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G5a: positive control: the b12 layout is flagged for the missing ALFG
  CHECK: node tools/gates/wp-206/qust-alias-layout.mjs --fixture b12 --must-flag E_NO_ALFG
  EXPECT: LAYOUT CONTROL FLAGGED E_NO_ALFG
  EVIDENCE: automatic-evidence=v1; definition-sha256=0564ece3f8d61d24d9a1b967978ac2a133dfed2ce75ad02107d0315503a1ba32; exit=0; EXPECT=matched; output-sha256=309c74ff1fbd29be1a75677e51202255b1b6a297df932fa332ca5ca96f045cc4; output-bytes=710; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G5n: positive control: ANAM written after the aliases is flagged
  CHECK: node tools/gates/wp-206/qust-alias-layout.mjs --fixture anamLate --must-flag E_ANAM_ORDER
  EXPECT: LAYOUT CONTROL FLAGGED E_ANAM_ORDER
  EVIDENCE: automatic-evidence=v1; definition-sha256=b76dbe7ebb3804c2edfaf57b0ea21663fdc3625f42e9c421344f0892946febcf; exit=0; EXPECT=matched; output-sha256=69a2552e01288b71ecfe874b586e12c3cc7ed2bdf8047e7c03738d288874e59b; output-bytes=511; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G6: the C# writer emits ALFG = 0 in every alias and VTCK = NULL in every reference alias for the vanilla layout, the dumper reads the layout back for both alias kinds, the probe names agree with the planner, and the C# tests assert the exact subrecord sequences (static; the compile and run are leaf-wp-206.2 B1)
  CHECK: node tools/gates/wp-206/check-writer.mjs
  EXPECT: WRITER EMITS VANILLA ALIAS LAYOUT
  EVIDENCE: automatic-evidence=v1; definition-sha256=716700a95e4066a177e18f1ab8c980b190cee95ac3ffc732f32232d562962cf7; exit=0; EXPECT=matched; output-sha256=41df51fc84756f6d262328579da93813227934ee9a1f321d733cce8913651fe6; output-bytes=34; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G7: regression: every plan field is still read by the C# writer and written by the dumper (WP-141 parity), and the diff check still passes the regenerated fixture dump
  CHECK: node tools/gates/wp-141/records/check-parity.mjs --root tools/records && node tools/gates/wp-141/records/check-verify.mjs --plan tests/gates/WP-141/records/fixtures/verify/plan.json --dump tests/gates/WP-141/records/fixtures/verify/dump-good.json
  EXPECT: RECORDS VERIFY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=093ce95d958c39102b570a0b986f18f1ed394066e83f4a0070bf4e6625eab558; exit=0; EXPECT=matched; output-sha256=e857870191e2f29786cc9d09fdf183e05f5dbb30dfa396c93e1781b2a1127aa7; output-bytes=55; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G8: the test plugin's spec plans with the frozen lock (no FormID would change) under its dev-only config
  CHECK: python3 tools/records/sktr_records.py --config tests/gates/WP-206/bor/proto/records.config.json plan --frozen --out tools/records/out/proto206/plan.json
  EXPECT: lockChanged=false
  EVIDENCE: automatic-evidence=v1; definition-sha256=3d9ec134d6fac254c0fcca3a8e44e2d56ef4e1fde803f25357c534237b9ba5c5; exit=0; EXPECT=matched; output-sha256=748b746d2ae4b64b94e3e95e72ab563625120e4a0f469f980acd8985afd33370; output-bytes=66; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G9: the harness and the test spec agree: a vanilla-layout quest with 4 reference aliases in ID order, one out of order, one with a location alias, the three probe layouts, one alias count for all and AliasCount equal to it, every quest a harness property and tested, every spec property declared in the script, the lock complete, and the script calls GetAlias, ForceRefTo, GetReference and the cleanup calls, with no Debug.Notification or MessageBox and no literal FAIL
  CHECK: node tools/gates/wp-206/check-harness.mjs
  EXPECT: HARNESS STATIC OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=806d4778b75054a25b1c3c0fb16a7d5dd6418e0850b7f7885df425022961b574; exit=0; EXPECT=matched; output-sha256=73e9621a1aaa3d7ea9583c04c2acaaeb0f2ea59dedfa96f12d0eeb02bb2d43a4; output-bytes=40; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G10: the cloud Papyrus checker passes the harness script
  CHECK: node tools/papyrus-check/check.mjs tests/gates/WP-206/bor/proto/SkTr_Proto206_Harness.psc
  EXPECT: PAPYRUS CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=889524c43ca23c1481179f2c9e09abcfbaf31274c5c54b478a4460267154beb3; exit=0; EXPECT=matched; output-sha256=968f287358ff6d97cf9c62b8ffef8469accbc475f4ca390a74a644e9f7d20536; output-bytes=85; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G11: the session checker passes a synthesized log in which every vanilla-layout quest resolves and the broken probes do not
  CHECK: node tools/gates/wp-206/check-session.mjs --log tests/gates/WP-206/fixtures/session-good.user.log
  EXPECT: ALIASES RESOLVE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=5028c4f002e3b8417e86d70595da4aab664d82a23a0ef27321b13877d0125455; exit=0; EXPECT=matched; output-sha256=ff75cb823c66ef46f2a07f5c652aab35e8356ee4f0c52f395fd6e47ec19d1f40; output-bytes=712; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G11c: positive control: a log in which the 4-alias vanilla-layout quest resolves like b12 (one alias left, ID 0 with the last alias's name) is flagged
  CHECK: node tools/gates/wp-206/check-session.mjs --log tests/gates/WP-206/fixtures/session-bad.user.log --must-flag
  EXPECT: SESSION CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=65cd0ea243acc386ce02e5707b17de1f2365e0c249a95556aca90dd5739ee0c8; exit=0; EXPECT=matched; output-sha256=c2cd7d644aa3d09f38e99f74ab8d49ada9553b2a1b31e79a6d5f9d59d6c8ef34; output-bytes=847; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G12: the controls check reports the b12 quest broken on the good log (the in-game control leaf-wp-206.2 B9 can pass)
  CHECK: node tools/gates/wp-206/check-session.mjs --log tests/gates/WP-206/fixtures/session-good.user.log --controls
  EXPECT: B12 CONTROL REPRODUCED
  EVIDENCE: automatic-evidence=v1; definition-sha256=bb381a88d3b03027e28e7443de58ff7ea8e55cfd991ae77d130df7018dc8fc74; exit=0; EXPECT=matched; output-sha256=8192bfa44e54079005d902cedf2253fa31edf5c75e34e1212ce186e6f710c34b; output-bytes=852; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G12c: positive control: on a log where the b12 quest resolves, the controls check refuses
  CHECK: node tools/gates/wp-206/check-session.mjs --log tests/gates/WP-206/fixtures/session-allgood.user.log --controls --must-flag
  EXPECT: CONTROLS CHECK FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=865d784862e71a4d34f8c963a8c7e60efcf39f3d4da6ecb19fc7a6205eec39ee; exit=0; EXPECT=matched; output-sha256=16d459804e27312ad1062d2914d26f0c2b9d8b4ed1ad2b7f89afcf832abf7526; output-bytes=544; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G13: the answer recorder gives Yes on the good log and No on the bad one, each equal to its committed fixture answer
  CHECK: node tools/gates/wp-206/record-answer.mjs --log tests/gates/WP-206/fixtures/session-good.user.log --answer tests/gates/WP-206/fixtures/answer-good.json --check && node tools/gates/wp-206/record-answer.mjs --log tests/gates/WP-206/fixtures/session-bad.user.log --answer tests/gates/WP-206/fixtures/answer-bad.json --check
  EXPECT: ANSWER RECORDED No
  EVIDENCE: automatic-evidence=v1; definition-sha256=0997e7dabbe28943030044e36299ca03350a7a4cbb1434adaba0a0c13154c2bb; exit=0; EXPECT=matched; output-sha256=005dfd9f5170f9bee6c13188fd902e02884a0e7ccc0ce595f83f0b60cf80416a; output-bytes=121; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G13b: the session check reads the game's own word case (b13: started=true, same=Yes) as the fixtures' True/yes: on the good log rewritten in the game's case it still passes and the recorder still says Yes
  CHECK: node tools/gates/wp-206/check-session.mjs --log tests/gates/WP-206/fixtures/session-good-gamecase.user.log && node tools/gates/wp-206/record-answer.mjs --log tests/gates/WP-206/fixtures/session-good-gamecase.user.log --answer tests/gates/WP-206/fixtures/answer-good-gamecase.json --check
  EXPECT: ANSWER RECORDED Yes
  EVIDENCE: automatic-evidence=v1; definition-sha256=e14c6077aec3654fe8819cb87a05c20f059901f4722cf20fddf65690f8b2e362; exit=0; EXPECT=matched; output-sha256=1908b624b21605a783f22a844d1bb5b0f0cd7309c08f9165e6910269d9654fa6; output-bytes=773; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G14: the bor runner's pure parts pass their unit tests (session arguments enable the test mod for the session only, compile never -release, build frozen without game data, the DONE pattern matches the harness, the harness never prints FAIL)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tests/gates/WP-206/bor --min 5
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=422eb9bff2ede9f99694ebcf9427e940c0a153979c6438f866cf0aca4ab07ae1; exit=0; EXPECT=matched; output-sha256=622eb9193ede40d42c2a2c3bcbdeef62205ea9be0a5a08094e28965ed94c85d2; output-bytes=26; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G15: the bor run sheet names every leaf-wp-206.2 gate, every script it calls exists, the game session is the only PC-free part, the other parts are windowless, gate-check runs only through the redacting wrapper, and no command uses grep/tail/findstr or a bare python
  CHECK: node tools/gates/wp-206/check-runsheet.mjs
  EXPECT: RUNSHEET OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=645ee4bf1034c8f6e1af39782c9281b3b842e41d0ee65ae07377e41415df4faf; exit=0; EXPECT=matched; output-sha256=9d6a84dd9e119ecab48f0ef722650182d964ee1bfda62fa1780bc84172e6488b; output-bytes=33; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G15c: positive control: a run sheet with a findstr command and a direct gate-check is flagged
  CHECK: node tools/gates/wp-206/check-runsheet.mjs --sheet tests/gates/WP-206/fixtures/bad-bor-run.md --must-flag
  EXPECT: RUNSHEET CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=4b5132749e4844275880d96c66247b84512003656cc27d4b4c6e36e26fb89a50; exit=0; EXPECT=matched; output-sha256=e9187de9d6d982e5325cf2368292c336c6b14dd10f3073a21ababc3c0915babd; output-bytes=36; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G16: the draft ledger of leaf-wp-206.2 passes strict lint with no manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-206/leaf-wp-206.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=650cffc201a89d32ef5284ba7c45f9786ef661f08a086fd24c3c2145c64cdea8; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G17: the redacting gate-check wrapper the run sheet uses removes the Windows user folder and login name (its self-test, with its positive control)
  CHECK: node tools/gates/wp-200/redact-gate-check.mjs --self-test
  EXPECT: REDACT SELF-TEST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3cc3ac6c3f016d5cef2c3803bc9a18c295ce7342eb8397112d3a8973c4462968; exit=0; EXPECT=matched; output-sha256=a4940d1ac781db35761421e4dfbf92aaed5032e24f7f6079a2ac7a3ee85d775e; output-bytes=28; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G18: no file this leaf writes holds the banned word (D131), and none is a plugin or compiled script
  CHECK: node tools/gates/wp-206/check-hygiene.mjs
  EXPECT: HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3a625650518459e10798fa6be7892542dc71742890ed01ea8cc8755d539419ea; exit=0; EXPECT=matched; output-sha256=d85d4f40e540597b227d991a16dea32face76d19eb64b1e07c1782eb5acad0e7; output-bytes=20; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G18c: positive control: a temp file with the banned word and a temp .esp are both flagged
  CHECK: node tools/gates/wp-206/check-hygiene.mjs --control
  EXPECT: HYGIENE CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=1e75cab8d5da26426452324ad48545702d8fec1c35b159ad936db9b6a764feb3; exit=0; EXPECT=matched; output-sha256=d72c647bf445e0d65f863d1294d77692d3a39b7677e27fecc634b61a3cd54d34; output-bytes=24; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries

- [x] G19: the bor gate for the C# tests (leaf-wp-206.2 B1) can fail: on the .NET evidence of the source before WP-206 it reports the stale source and the missing alias tests
  CHECK: node tools/gates/wp-206/check-dotnet-alias.mjs --evidence tests/gates/WP-206/fixtures/dotnet-test-before-wp206.json --must-flag
  EXPECT: DOTNET ALIAS CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=95871097cb1973d714d5e432cf3185cc044e7054aadad63fc1a1ef78fc9a74cc; exit=0; EXPECT=matched; output-sha256=a4eb2bea3bf7a90c13c1b2403f813302fd8c0be00cc9d24b0dd7b120700a3492; output-bytes=40; shell=/bin/sh; cwd=/root/orch/fresh; path=e7245f732b59/17 entries
