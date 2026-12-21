# Gates: leaf-wp-017.1 boards, poster script and runtime placement (cloud: G-35 reading, Copy records in the generator, two prototype plugins, harness, checkers, bor run sheet)

OWNS: tests/gates/WP-017/**, tools/gates/wp-017/**, docs/parts/WP-017/**, tools/records/recordslib/planner.py, tools/records/recordslib/verify.py, tools/records/SkTrRecords/Program.cs, tools/records/SkTrRecords/RecordWriter.cs, tools/records/SkTrRecords/RecordDumper.cs, tools/records/SkTrRecords.Tests/CopyTests.cs, tools/records/SkTrRecords.Tests/ProtoBuildTests.cs, tools/records/tests/test_copy.py, tools/records/schema/fields.json, tools/records/schema/unsupported.json, tools/records/README.md, tests/gates/WP-141/records/fixtures/fields-extra.json, tests/gates/WP-141/records/evidence/dotnet-test.json

Scope: every WP-017 clause that can be decided in the cloud (MASTER-PLAN block copied whole in tests/gates/WP-017/wp-017-block.md; FormID block 001300-0013FF, used only by the two throwaway prototype plugins' own locks, so tools/records/records.config.json is unchanged), plus the bor ledger tests/gates/WP-017/leaf-wp-017.2.md and its run sheet docs/parts/WP-017/bor-run.md. Clause map: "poster script sources read and summarised (G-35: MISC handling, prereqs SFTA00 and MiscPointer 400/1000, slot limit, other-plugin quests)" G1, G1c (and bor B1); "test quest with SFBGS003_WantedPosterQuestScript ... zero overrides" G2, G3 (spec and stand-in build; in game bor B2, B5, B8); "test SMQN under MissionBranch_TA and MissionBranch ... zero parent overrides", "our nodes last child of each branch, no sibling touched", "second test plugin appending to both branches" G2, G2c, G3, G3c (in game bor B9, B10, B21, B22); "runtime registration in MissionParentScript data, survives save/load" G1 (source answer, g35 Q6) and G9 (the harness reads it before re-registering; bor B15); "PlaceAtMe at Akila HQ and The Key persists across save/load and cell reset", "placement twice leaves one, anchor disabled places nothing", "Key display copy, both buttons linked at runtime, cycling" G9, G9c (harness rules), G10 (session checker; bor B11, B14, B18); "card in the home ship ... or the item route is taken" G15 (item route recorded in gate-results.md); outputs "tests/gates/WP-017/**, tools/gates/wp-017/**, docs/parts/WP-017/gate-results.md, throwaway plugin on bor only, never committed" G15, G17. The generator gains one record kind, Copy (a new record duplicated from a vanilla one; off unless a config sets allowCopy, which only the two prototype configs do) and a config list vanillaScripts; G4-G7 hold it to its tests and to WP-141 parity. Nothing here starts SF1Edit, the CK or the game. Manual gates: none.

- [x] G0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-017.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=4cabac4856ea0d84be600fade9351bb511c2b14da1cbfd2b30e1e95058d3e485; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G1: G-35: the summary docs/parts/WP-017/g35-poster-scripts.md answers Q1-Q7 (MISC handling, prerequisites, slot limit, other-plugin quests, the completed poster, board registration, where a node goes); every quoted excerpt is a line of the pinned vanilla source, every source hashes as its table says, and the last children it names are recomputed from the xEdit export fixture
  CHECK: node tools/gates/wp-017/check-g35.mjs
  EXPECT: G35 SUMMARY OK files=7 excerpts=26 sections=7 lastchild=FD000058,001941F8
  EVIDENCE: automatic-evidence=v1; definition-sha256=788f1011b23f9cd2d6246a38712eef09e368b3eceb8e297c50ab761bfa200f2e; exit=0; EXPECT=matched; output-sha256=a5bb420daec31c40f24a69ba0ce17efd504b6bd6f2f6c9194428fc326d2097aa; output-bytes=74; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G1c: positive control: an invented excerpt, a changed hash digit, a missing Answer line and a wrong last child are each flagged, and the unedited copy passes
  CHECK: node tools/gates/wp-017/check-g35.mjs --controls
  EXPECT: G35 CONTROLS excerpt=flagged hash=flagged answer=flagged lastchild=flagged clean=pass
  EVIDENCE: automatic-evidence=v1; definition-sha256=fda126dfcdb87b10c5ca05044cc22d3537857b93cc3afff5bc363af0ef3d5924; exit=0; EXPECT=matched; output-sha256=a4166c7d566951d2e287ae81b809cecf56278063bcd38fec2bf9c9a8ea396886; output-bytes=86; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G2: both prototype specs plan with their frozen locks inside 001300-0013FF; every Copy copies a Starfield.esm/SFBGS003.esm record; every node names a vanilla branch and that branch's last child (or our own node under it), starts only our quests, with an event keyword of ours; A and B append after the same vanilla node; the poster quest sets every Mandatory property of the vanilla poster script; the harness properties equal the script's
  CHECK: node tools/gates/wp-017/check-proto.mjs
  EXPECT: PROTO SPECS OK records=A17+B6 nodes=6 copies=21
  EVIDENCE: automatic-evidence=v1; definition-sha256=4b70fedeabe441d249847b58a163586078752fdf7ce93ea96936b02279a222e0; exit=0; EXPECT=matched; output-sha256=15940da8f01c736d343a5346e2a3546b1377e32b7d927af487754bc85c71ef7c; output-bytes=48; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G2c: positive control: each committed one-line edit of the specs (middle child, not last, no own keyword, B elsewhere, B id off, undeclared or misordered property, a poster Mandatory property missing) is flagged with its code; a comment edit passes
  CHECK: node tools/gates/wp-017/check-proto.mjs --controls
  EXPECT: PROTO CONTROLS middle-child=E_LAST ta-not-last=E_LAST no-own-keyword=E_KW b-elsewhere=E_AB b-id-off=E_BID undeclared-prop=E_PROPS prop-order=E_ORDER poster-mandatory=E_POSTER comment-only=pass
  EVIDENCE: automatic-evidence=v1; definition-sha256=91617316ad473197fd3aa407b701622daedd0e11be9659894aa072dabd04bc83; exit=0; EXPECT=matched; output-sha256=b32f95bdce36082db3d6ba044ed011d6c04436d493a4407e58042134da78f82f; output-bytes=193; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G3: both prototype plugins build in the cloud as on bor (sktr_records.py build --frozen --data <stand-in masters>), the independent Node header check counts every record as our own (zero overrides) with the planned signatures, and the Mutagen read-back passes the same rules as G2; the stand-in SFBGS003.esm names its master "starfield.esm" in lower case as the game's does (b23 A2 E_MASTERS_DIFF) and both headers still spell the config's Starfield.esm,SFBGS003.esm
  CHECK: node tools/gates/wp-017/check-cloud-build.mjs
  EXPECT: PROTO BUILD OK A=17/17 B=6/6 overrides=0 readback=clean masters=canonical
  EVIDENCE: automatic-evidence=v1; definition-sha256=62e1103599e3f2b063490268d2edf93789a49683b43b224f92ece5b6be04524e; exit=0; EXPECT=matched; output-sha256=feed4b2cca70aa7f88f6a782e90970a8bdffdd444af8c0f4d2499d499905072a; output-bytes=74; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G3c: positive control: a copy of plugin A with one SMQN rewritten as a Starfield.esm record is refused by the header check, and a read-back with a node after a middle child is flagged; a copy with its master respelled starfield.esm passes the header check while one naming another file (Starfiele.esm) is refused
  CHECK: node tools/gates/wp-017/check-cloud-build.mjs --control
  EXPECT: PROTO BUILD CONTROL FLAGGED override=SMQN readback=E_LAST lowercase=pass othermaster=refused
  EVIDENCE: automatic-evidence=v1; definition-sha256=733695971d741387bee6a19a030bd549dd81442fb8d870a8137a30510eb7e89b; exit=0; EXPECT=matched; output-sha256=37d98902a17fb9956d9faeaf431e9a89e07408555c6f4cca4897cf4f147a9a73; output-bytes=93; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G4: the records generator's Python tests pass, the Copy tests included (Copy refused unless the config sets allowCopy and records.config.json does not; node wiring; field rules; vanilla scripts only by the config list); count measured from the run
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tools/records/tests --min 160
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=c70459271a75170ef71ca7dd79916086fd1735529901312938a074c7243a3ef5; exit=0; EXPECT=matched; output-sha256=0c5d9af005b49490d6f3d0f9461ffb7952ad44660cc8f46d4167ac8ad0bb94a0; output-bytes=28; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G5: regression: the main plugin's specs still plan with the frozen lock under records.config.json (no FormID changes, no Copy)
  CHECK: python3 tools/records/sktr_records.py plan --frozen --out tools/records/out/wp017-main/plan.json
  EXPECT: lockChanged=false
  EVIDENCE: automatic-evidence=v1; definition-sha256=facb532ccb0396f643e87fddc957e5a98bd837a74df41405c7644ec609b7ced4; exit=0; EXPECT=matched; output-sha256=6d02db02523542c428dbda31f8221b2749f88583c2cb89a8e768f5c7c5d4b274; output-bytes=198; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G6: the C# side: the .NET evidence is bound to the current C# sources, builds and tests exit 0, and every CopyTests test and ProtoBuildTests passed (wave-2 integration 2026-12-21: the suite total is a floor of 37 in the script, no longer pinned in EXPECT; the merged suite has 54)
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs && node tools/gates/wp-017/check-dotnet.mjs
  EXPECT: /DOTNET COPY TESTS PASSED total=\d+ copy=7/
  EVIDENCE: automatic-evidence=v1; definition-sha256=fad49b54447048e0c51198a4eb95495121f4a67016ac0106087df40639ab1e8c; exit=0; EXPECT=matched; output-sha256=2274cb3fb3dad214bccd43200dcd7046f4df6021e648cd7b2a7709286f08f7af; output-bytes=69; shell=/bin/sh; cwd=/root/w017; path=92240483d9cb/17 entries

- [x] G6c: positive control: the .NET evidence from before WP-017 (no Copy tests) is flagged
  CHECK: node tools/gates/wp-017/check-dotnet.mjs --must-flag --evidence tests/gates/WP-017/fixtures/dotnet-test-before-wp017.json
  EXPECT: DOTNET COPY CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=9f9cb8fef1adcaa5a45c41598c498baa92108979f658059b768c4224d4923cca; exit=0; EXPECT=matched; output-sha256=5bdc09496d4286ffcd9ac91176650449cb039b05d82a56d89e75d38eeba38d0e; output-bytes=39; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G7: regression: every plan field is still read by the C# writer and written by the dumper (WP-141 parity, the Copy kind included), and the diff check still passes the fixture dump
  CHECK: node tools/gates/wp-141/records/check-parity.mjs --root tools/records && node tools/gates/wp-141/records/check-verify.mjs --plan tests/gates/WP-141/records/fixtures/verify/plan.json --dump tests/gates/WP-141/records/fixtures/verify/dump-good.json
  EXPECT: RECORDS VERIFY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=093ce95d958c39102b570a0b986f18f1ed394066e83f4a0070bf4e6625eab558; exit=0; EXPECT=matched; output-sha256=cee342d3e83827ebbd516450287bbea534c322162b1430942ebbec42ebcf981f; output-bytes=56; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G8: the cloud Papyrus checker (matches the CK compiler) passes the harness script
  CHECK: node tools/papyrus-check/check.mjs tests/gates/WP-017/bor/proto/SkTr_Proto017.psc
  EXPECT: PAPYRUS CHECK OK files=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=c027ae388ce66833173c1245bd41870bbf63358ac4c9d53320d926f4246ef3c9; exit=0; EXPECT=matched; output-sha256=974de560d6754870b5c1142f55c1a150a5d10eb0063e4093026563324ceefa20; output-bytes=77; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G9: the harness's static rules: no Notification/MessageBox, no FAIL word, DONE lines after the save and before quit, the runner's four SHOT names, placement once with forced persistence and nothing when the anchor is off or moved, non-persistent probes, registration read after load before any re-registration, OnQuestInit setup with arrays <= 128, no variable named Length, every log tag read by the session checker and documented
  CHECK: node tools/gates/wp-017/check-harness.mjs
  EXPECT: HARNESS STATIC OK tags=17 shots=4
  EVIDENCE: automatic-evidence=v1; definition-sha256=9bc52997df7c2b5678ce354cf91b5eea05f6e1b598d6e0e70cd2e8f265d6d16c; exit=0; EXPECT=matched; output-sha256=8ac6e31045dfd0f1ac0ce1eae4530824568fe6e9e3c41d83fd44c362bc3a47c1; output-bytes=34; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G9c: positive control: each committed harness edit is flagged with its code (a 210.0 Skyrim-unit offset included: Starfield positions are metres, bor b22); a comment edit passes
  CHECK: node tools/gates/wp-017/check-harness.mjs --controls
  EXPECT: HARNESS CONTROLS notification=E_UI fail-word=E_FAIL_WORD done-renamed=E_DONE quit-before-save=E_DONE shot-renamed=E_SHOTS not-persistent=E_PLACE no-anchor-check=E_PLACE handle-not-kept=E_PLACE probe-persistent=E_PROBE register-first=E_REG no-types-add=E_REG oninit=E_INIT big-array=E_INIT length-var=E_LENGTH unread-tag=E_TAGS skyrim-units=E_METRES comment=pass
  EVIDENCE: automatic-evidence=v1; definition-sha256=fac35b381b7ee66bc095ec1a535286d13066e4737b2a59f38e966267f728a281; exit=0; EXPECT=matched; output-sha256=eb70ad7ce93d53271a959781134baf29b06a1fde8a6253f62e1e4d51e33b2aea; output-bytes=362; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G10: the session checker passes synthesized good logs of S1, S2 and S3 in every part, flags each one-line mutation in exactly its part, and fails every part of a log with no DONE; game-log tokens are read without regard to case (bor b22: a literal is logged in the case first met): the good logs with word values folded to other cases pass, and a folded log with one genuinely wrong value is flagged in exactly its part
  CHECK: node tools/gates/wp-017/check-session.mjs --controls
  EXPECT: SESSION CONTROLS good=pass poster-before=poster poster-none=poster ta-vanilla-gone=board-ta key-b-never=board-key placed-twice=place anchor-off-placed=place unlinked=place fallback=loaded button-gone=persist cycle-lost=persist reg-line-missing=registration no-reset=reset reset-lost-display=reset s3-b-not-loaded=fresh s3-own-never=board-ta nodone=flagged casefold=pass casefold-wrong=place
  EVIDENCE: automatic-evidence=v1; definition-sha256=b13cdfb565709f836a52582e1c897ef31c347dd145f6e0e224befadc8c45298e; exit=0; EXPECT=matched; output-sha256=321f1e98142f13e0bc46921a336945221bce04c8195be1e97bff99e912b39c68; output-bytes=391; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G11: the bor evidence checker passes the good evidence set in every mode and flags each one-file mutation in exactly its mode (a source hash, an override, a node after a middle child, -release, a stale deploy, an SF1Edit override, an own ID outside the block, modlist not restored, a black capture, a timeout, the same load order twice)
  CHECK: node tools/gates/wp-017/check-bor-evidence.mjs --controls
  EXPECT: BOR EVIDENCE CONTROLS good=pass source-hash=sources override=build readback-middle=build release=compile stale-deploy=deploy xedit-override=xedit xedit-outside-block=xedit modlist-kept=xedit s1-shot-black=s1 s2-timeout=s2 s3-same-order=s3
  EVIDENCE: automatic-evidence=v1; definition-sha256=2907df449a11a4f7a7fb55ec29022d028050d074295dd98acddd20ab2b0ba0d9; exit=0; EXPECT=matched; output-sha256=b9d2d659ae034d915a23abfef912bba4761d9aec50944ce5611cd40a5ec97066; output-bytes=239; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G12: the bor runner's pure parts pass their unit tests (session arguments and plugin order, compile never -release, build frozen with the Data folder, redaction, DONE pattern)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tests/gates/WP-017/bor --min 11
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=1126523f11e0bc81378ebd7ba22e14af9a2c5f568869113fc99393079d669fa2; exit=0; EXPECT=matched; output-sha256=18a4804337615abf721329a2028061262651d74fe11acc8345b4c3bd01979e13; output-bytes=27; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G13: the bor run sheet names every leaf-wp-017.2 gate and states every expected token, every script and runner command it names exists, SF1Edit and the game run only in the PC free Part B, Parts A and C are windowless, gate-check goes only through the redacting wrapper, no grep/tail/findstr or bare python
  CHECK: node tools/gates/wp-017/check-runsheet.mjs
  EXPECT: RUNSHEET OK gates=24 commands=40 expects=24
  EVIDENCE: automatic-evidence=v1; definition-sha256=c55f86292a2b9b24cf398884c7bfd58eaa4f907ef46eece9f8983be3a05bf967; exit=0; EXPECT=matched; output-sha256=ce224feab96cc246205a64a4bb4690d181a6944f07b8a5e012a4d8fa30b5fdd3; output-bytes=44; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G13c: positive control: a findstr pipe, a direct gate-check, a dropped Gates: line, a changed expected token, a session in Part A, a bare python and an unknown runner command are each flagged
  CHECK: node tools/gates/wp-017/check-runsheet.mjs --controls
  EXPECT: RUNSHEET CONTROLS findstr=E_SHELL direct-gatecheck=E_GATECHECK gate-dropped=E_GATES expect-changed=E_EXPECT run-in-part-a=E_PARTS bare-python=E_SHELL unknown-subcommand=E_SCRIPT clean=pass
  EVIDENCE: automatic-evidence=v1; definition-sha256=aa0f1f7b21fba8905a2753e5bbaad858aa399d66492c711c01846a9460e96a6f; exit=0; EXPECT=matched; output-sha256=8a86e6438f6674055e156d49937791709a6647bc1cb081dd775812523cd24b21; output-bytes=189; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G14: the bor ledger leaf-wp-017.2 passes strict lint with no manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-017/leaf-wp-017.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=51d8c98fad22f2b9f3469231967b84a07b631739deecd72e692339096abc1eb0; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G15: the gate-results part asks G-01, G-02 and G-29 each as a Yes/No/Partial question the bor run answers (with Yes, Partial, No and the fallback), marks G-35 Answered, records the item route for the home-ship card, and cites only real bor gates
  CHECK: node tools/gates/wp-017/check-results.mjs
  EXPECT: RESULTS PART OK sections=4 questions=3
  EVIDENCE: automatic-evidence=v1; definition-sha256=3fee7fb55abe6358a68b5ea847b8d4353f98eb7cc30dfffe30e1a045fa654fca; exit=0; EXPECT=matched; output-sha256=65d97031a20b272c42ad48c75181b57990c36252d5637438e631606fe9a5aa20; output-bytes=51; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G15c: positive control: a missing question, an unknown bor gate, G-35 left open, no item route and a missing section are each flagged
  CHECK: node tools/gates/wp-017/check-results.mjs --controls
  EXPECT: RESULTS CONTROLS no-question=E_QUESTION bad-gateref=E_GATEREF g35-open=E_G35 no-item-route=E_ITEM section-gone=E_SECTION clean=pass
  EVIDENCE: automatic-evidence=v1; definition-sha256=ba3cf8d27e639497a4befdea39eaf25f5e1ac7ec3419882d1f1cc83a1752b12d; exit=0; EXPECT=matched; output-sha256=8021f8a3037d62c9518df48a02ecd8bc830678047e76aab9f164d0248df0cdbc; output-bytes=132; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G16: the redacting gate-check wrapper the run sheet and this leaf use removes the Windows user folder and login name (self-test with its positive control)
  CHECK: node tools/gates/wp-200/redact-gate-check.mjs --self-test
  EXPECT: REDACT SELF-TEST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3cc3ac6c3f016d5cef2c3803bc9a18c295ce7342eb8397112d3a8973c4462968; exit=0; EXPECT=matched; output-sha256=a4940d1ac781db35761421e4dfbf92aaed5032e24f7f6079a2ac7a3ee85d775e; output-bytes=28; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G17: no file this leaf writes holds the banned word (D131), personal data (Windows user folder, e-mail, Steam ID) or a binary plugin or compiled script
  CHECK: node tools/gates/wp-017/check-hygiene.mjs
  EXPECT: HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=368a7e7540340a8e5aced3b18a6ad95baa76e9b2114cab5e4b6656bce857487f; exit=0; EXPECT=matched; output-sha256=905e84bb8676eb4ae05d0e25de6834f2c8e2abb2ce9fdcc97252b92589bf1424; output-bytes=20; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries

- [x] G17c: positive control: temp files with the banned word, a user folder, an e-mail and an .esp are each flagged and a clean one is not
  CHECK: node tools/gates/wp-017/check-hygiene.mjs --control
  EXPECT: HYGIENE CONTROL FLAGGED 4/4
  EVIDENCE: automatic-evidence=v1; definition-sha256=410211dcc98d6699bab78ee4db38f31a155e3367f2509ad56f581e49bf81d064; exit=0; EXPECT=matched; output-sha256=0eddf25551c2b913b82662970d4898772873e1a2a4cf32b99eae1f759f046953; output-bytes=28; shell=/bin/sh; cwd=/home/user/b23fix; path=24a909f5c65e/17 entries
