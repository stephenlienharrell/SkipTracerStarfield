# Gates: leaf-wp-200.1 cloud-side Papyrus syntax check (cloud: checker, samples, cloud result list, compare gates, bor run sheet)

OWNS: tools/papyrus-check/**, tools/gates/wp-200/**, tests/gates/WP-200/**, docs/parts/WP-200/**

Scope: an open-source Papyrus compiler with Starfield support (Caprica, MIT) built from a pinned commit plus a committed patch in this Linux container, wrapped as one command `node tools/papyrus-check/check.mjs <files>` (exit code + one success token) that compiles each .psc against the vanilla Starfield headers fetched at check time from the public mirror rux616/modding-sf1-scripts-vanilla at a pinned commit into an ignored cache (never committed, D220); the 20-sample set (10 clean, 10 with one planted error each); the cloud result list; Node gates that compare the cloud list with the CK compiler's list from leaf-wp-200.2 (bor) with a positive control; docs/parts/WP-200/toolchain.md (tool, version, commit, license); docs/parts/WP-200/bor-run.md (windowless shell steps for leaf-wp-200.2) and the draft ledger of leaf-wp-200.2. The WP's yes/no answer needs the CK list, so the equality gate itself is leaf-wp-200.2's.

WP-200 block (MASTER-PLAN, copied 2026-12-11; snapshot tests/gates/WP-200/wp-200-block.md):

> **WP-200 Verify: cloud-side Papyrus syntax check** *(added 2026-12-09, pre-build review M10; first verify package)*
> - F/D: F-05 · D85
> - Depends: 002, 003 · Runs: C (set up the checker), PC (compare with the CK compiler on bor, in B1 or B2)
> - Question (yes/no): can an open-source Papyrus compiler with Starfield support (for example Caprica [Inferred: not checked]) run in the cloud and flag the same errors as the CK's compiler on a sample of 20 scripts (10 clean, 10 with one planted error each)?
> - Outputs: `tools/papyrus-check/` (if yes), `docs/parts/WP-200/toolchain.md` (tool, version, license), `tools/gates/wp-200/**`, `tests/gates/WP-200/**`.
> - Acceptance (one gate each): the checker's result on each of the 20 samples equals the CK compiler's (runnable on evidence files: both result lists); if yes, every cloud leaf that writes Papyrus adds a gate "the checker passes on every changed script"; if no, every such leaf ends with a compile gate in its next PC batch, and this plan says so in §1.1 (manual: the orchestrator records the branch). A license that bars use is a No.

Acceptance clause -> gate: results on the 20 samples equal the CK's -> leaf-wp-200.2 C5 (bor evidence), made decidable here by G12-G14 (compare script, its positive control, the cloud list); the branch record -> node (orchestrator, manual); a license that bars use is a No -> G3. Outputs: tools/papyrus-check -> G1, G2, G6-G9; toolchain.md -> G3, G4; tools/gates/wp-200 and tests/gates/WP-200 -> every gate. Brief (orchestrator): D220 headers never committed -> G5, G5c, and the same headers on both sides -> G5h; samples 10+10 -> G10; cloud result list -> G11; every error line equal to the CK logs (added 2026-12-11 after the bor run) -> G11b, G11c; CK-compiler comparison with positive control -> G12-G14, G14b; bor run sheet (windowless, PapyrusCompiler.exe, no -release) and 200.2 draft ledger -> G15-G17; gate-check output in the public repo with the Windows user folder redacted (added 2026-12-11 after bor b11) -> G15 (the sheet uses the wrapper) and G15b; banned word -> G18, G18c.

- [x] G0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-200.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=741b468bf9bf02f699f2d22dd85f0412a2bf61374dd93760cb151ea8af15b3bf; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G1: setup fetches Caprica at the pinned commit, applies the committed patch (hash pinned), builds it with clang in this container, fetches the vanilla mirror at the pinned commit into the ignored cache, and the built binary reports Starfield as its default game
  CHECK: node tools/papyrus-check/setup.mjs
  EXPECT: SETUP OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=60b1e062b26d8eb77a1852a308ce79591eea69a9b89b358c995e52d115ae6182; exit=0; EXPECT=matched; output-sha256=3a1d856d55ee760e8caaa2f510b567cb150b48bde1bc8753321fb50973ba9d2f; output-bytes=278; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G2: the committed copy of tools/papyrus-check/pins.json, the patch file hash and the cache agree (the cache's Caprica HEAD and vanilla HEAD equal the pins, the patch applied is the committed one) and the binary in the cache was built from them
  CHECK: node tools/gates/wp-200/check-pins.mjs
  EXPECT: PINS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=626fcdd6c6f8ba542dcf1ae125fc383f1f30c12b263d8ca19a285b8c2c9b1ee0; exit=0; EXPECT=matched; output-sha256=ec616520f383ba7ef0ec746cd92d2eb174dec52a5d7fa94ebd47b23d3f3c65e0; output-bytes=50; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G3: Caprica's license as fetched at the pinned commit is MIT (permits use, modification and redistribution), and the vanilla mirror's files are only read at check time (a license that bars use is a No)
  CHECK: node tools/gates/wp-200/check-license.mjs
  EXPECT: LICENSE MIT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=331339574be376baf9ba5c3d55d2e8fda1e1cc6f3104b00bd81c672e02aeec4e; exit=0; EXPECT=matched; output-sha256=fae683d9109d58110909af51963080cc4a503db2c816f604dc91df437cb610c4; output-bytes=15; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G4: docs/parts/WP-200/toolchain.md names the tool, its version string as the built binary prints it, the upstream repos and pinned commits (Caprica and the vanilla mirror), the patch file and its SHA-256, and the license; every value equals what the pins and the cache say
  CHECK: node tools/gates/wp-200/check-toolchain-doc.mjs
  EXPECT: TOOLCHAIN DOC OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=1b6e346913a10aca3d5acd078b2e621c77802e6a65e2517b5adb709b2065177f; exit=0; EXPECT=matched; output-sha256=8449529f7300f3b31da4b73a9f8f064791651b11cc274bb514e11f3399b6a86b; output-bytes=47; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G5: no vanilla script source is tracked in git (D220): no tracked .psc declares a Scriptname that the vanilla mirror defines, and the cache folder is ignored by git
  CHECK: node tools/gates/wp-200/check-no-vanilla.mjs
  EXPECT: NO VANILLA SOURCES TRACKED
  EVIDENCE: automatic-evidence=v1; definition-sha256=a43e533533213d8e999197860888dab9a41b11f4628f90cdbb354e1f4a23ca03; exit=0; EXPECT=matched; output-sha256=6902f248d1062d9dbf60eb86101e27980d56a9adb91ba7e8c49e4df8e2495a8c; output-bytes=61; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G5c: positive control for G5: a fixture folder holding a script header with a vanilla Scriptname is flagged
  CHECK: node tools/gates/wp-200/check-no-vanilla.mjs --fixture tests/gates/WP-200/fixtures/has-vanilla --must-flag
  EXPECT: CONTROL FLAGGED VANILLA
  EVIDENCE: automatic-evidence=v1; definition-sha256=769bd144382f7c9699473a3ff8c44b94230ae2de677471d49d5c1ab9ec7d2626; exit=0; EXPECT=matched; output-sha256=8fe4cd4382226b6c647f034f52a8b27840e387de82d81d14e40b2d64f422665a; output-bytes=31; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G5h: tests/gates/WP-200/vanilla-headers.json (normalised SHA-256 of the key vanilla scripts and of the whole mirror; hashes only, no vanilla text) equals the cache, so bor can confirm the CK compiles against the same headers (leaf-wp-200.2 C3)
  CHECK: node tools/gates/wp-200/vanilla-headers.mjs --check-cache
  EXPECT: VANILLA HEADERS MATCH
  EVIDENCE: automatic-evidence=v1; definition-sha256=76e1a15c63de0976a23d12e6adce4526124c05d338553228c9a46dfc1247dac2; exit=0; EXPECT=matched; output-sha256=c15614b0eb20a9704796907b19a99b03c48a9ed89e9ca2c2952b5c1da5d6d252; output-bytes=70; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G6: the checker accepts every script of the vanilla corpus at the pinned commit (all of it compiles with the CK; a checker that rejects any of it would give false errors)
  CHECK: node tools/papyrus-check/check.mjs --vanilla-corpus --quiet
  EXPECT: PAPYRUS CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ff63389532834bd4ac82941f22b0c83b5725789a092cbfb0faca17ba3e349a52; exit=0; EXPECT=matched; output-sha256=95a6216ddc52b46a6b711f2a9daf1933a832e6f432e3cdad65d303c850482217; output-bytes=28; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G7: the checker passes every .psc under scripts/Source (the repo's own scripts, which the CK compiled clean on bor in WP-005)
  CHECK: node tools/papyrus-check/check.mjs --all-repo
  EXPECT: PAPYRUS CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=2f8ff8533fc39935815e20b648f255ef6a14f8e40b2dc7fad164a5bba59d5543; exit=0; EXPECT=matched; output-sha256=b68723078254fc91379943bd593f55cb8fe8e7d9c1295ec5fadca38f0690bf08; output-bytes=712; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G8: positive control for G7: the same command exits non-zero and prints the failure token on a fixture with one error
  CHECK: node tools/gates/wp-200/expect-check-fails.mjs tests/gates/WP-200/fixtures/one-error/SkTr200_Fixture_OneError.psc
  EXPECT: CONTROL FLAGGED CHECKER
  EVIDENCE: automatic-evidence=v1; definition-sha256=4154a2e65ea7646919f20261563048ed96ecc2ae4684555b6793dbfae7d695bd; exit=0; EXPECT=matched; output-sha256=ce249594020d536cccd7207f6b325afe1d4ceee0d1a8e340b10ee7fc457622f8; output-bytes=24; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G9: the checker's helpers pass their unit tests: Scriptname reading (comments, CRLF), namespace root and its mismatch errors (on this OS's paths; leaf-wp-200.2 C1 runs the same tests on Windows), Caprica and CK diagnostic parsing, the recorded error (lowest line, not print order) and diagnostic-to-script matching on Windows and POSIX paths, result-list writer and reader
  CHECK: node tools/papyrus-check/test/run-tests.mjs
  EXPECT: PAPYRUS CHECK TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=67d3e26fe1e387b4a8b0b926717004e9235ba2bb8caee635e32c46394e7fec13; exit=0; EXPECT=matched; output-sha256=61e9a49ee95a6c3c0816ebbfba68348d423d0284d48f75a774cab94cef70e31d; output-bytes=32; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G10: the sample set has 20 entries: 10 clean and 10 planted, each planted sample marks exactly one planted line (`; PLANTED:`) and names the error class, every sample file exists, ids are unique, and clean samples include repo scripts from scripts/Source/SkTr
  CHECK: node tools/gates/wp-200/check-samples.mjs
  EXPECT: SAMPLES OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3ad80d3766111d7ceb0da6b14aa68d0e0ee686b000b4341d0fa9672c8be6f835; exit=0; EXPECT=matched; output-sha256=488168ce436d90eb0ac4dcc2e880a007af3d994575e2ff3be11cf45706e2438f; output-bytes=40; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G11: the committed cloud result list tests/gates/WP-200/results/cloud.csv is reproduced by a fresh checker run on the 20 samples, and in it every clean sample passes and every planted sample fails with an error on its planted line (the list records the lowest error line since 2026-12-11, so the planted line is checked in the run's full error list and the recorded line must be the lowest)
  CHECK: node tools/gates/wp-200/check-cloud-list.mjs
  EXPECT: CLOUD LIST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=f35a8e00a4bc0c6789afdc72c7c20c642788b9a80fe7d1bcf8dffa5d55c92dd2; exit=0; EXPECT=matched; output-sha256=266e8d0789ade4f19fdae67890d029375cd4ba21e20a5f723e75184625186389; output-bytes=34; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [ ] G11b: for every sample and probe (25 scripts) the set of lines on which the cloud checker reports an error equals the set of lines on which the CK compiler reported one in the committed bor logs (tests/gates/WP-200/evidence/ck-logs); stronger than C5, which compares one line per script
  CHECK: node tools/gates/wp-200/compare-all-errors.mjs
  EXPECT: ERROR SETS MATCH scripts=25
  EVIDENCE: pending

- [ ] G11c: positive control for G11b: against a copy of the logs where one sample's log gains an extra CK error line, exactly that sample differs
  CHECK: node tools/gates/wp-200/compare-all-errors.mjs --control
  EXPECT: CONTROL FLAGGED ERROR SET
  EVIDENCE: pending

- [x] G12: the compare script reports equality when the CK list equals the cloud list (fixture: a CK list in the CK runner's format with the same verdicts and lines)
  CHECK: node tools/gates/wp-200/compare.mjs --cloud tests/gates/WP-200/results/cloud.csv --ck tests/gates/WP-200/fixtures/ck-equal.csv
  EXPECT: RESULTS MATCH
  EVIDENCE: automatic-evidence=v1; definition-sha256=d35c63bb96976fed79aa59b6d6988cb0b0c5406213a9b14c724a70a65901576e; exit=0; EXPECT=matched; output-sha256=d630581ea661d298b4d66ac77bae5ee6862987844092fe0accf3a53021d8740a; output-bytes=2349; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G13: positive control for the compare: a CK list that differs on one sample's verdict and one sample's error line is flagged with both
  CHECK: node tools/gates/wp-200/compare.mjs --cloud tests/gates/WP-200/results/cloud.csv --ck tests/gates/WP-200/fixtures/ck-mismatch.csv --must-flag 2
  EXPECT: CONTROL FLAGGED MISMATCH
  EVIDENCE: automatic-evidence=v1; definition-sha256=466912f0fa3e4e59b979dec6f44e60521d052d5d00578f1a49a318e005f5dcd4; exit=0; EXPECT=matched; output-sha256=cfd5466d0d45f88016686f2eb8fa2fc8a682e22fefbc37b9d57cb727ebc591bc; output-bytes=2410; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G14: the bor CK runner (tools/gates/wp-200/ck-run.mjs) compiles every sample one by one with a hidden window, parses the CK compiler's output format and writes the CK list; proven on a fake compiler that prints the CK compiler's exact output lines (WP-005 evidence format), including a failing sample
  CHECK: node tools/gates/wp-200/test-ck-run.mjs
  EXPECT: CK RUNNER OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=90850b881a4273f80cb33f7ef8ba95f964831513fca57f45e824db6ebd2ce5d0; exit=0; EXPECT=matched; output-sha256=e4c3c0c1b77e6e5fd92e78bfd250aaeae90387d6dad6ff94e9b88b769c27743d; output-bytes=21; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G14b: the other leaf-wp-200.2 gate scripts work before bor runs them: check-ck-evidence.mjs accepts the runner's evidence (fake compiler behind a PapyrusCompiler.exe wrapper) and rejects it with -release added (positive control); check-ck-evidence.mjs also rejects a hand-edited ck-results.csv row and accepts it again once ck-run.mjs --from-logs re-derives the list from the logs (positive control); record-answer.mjs records Yes for the equal fixture and No for the mismatch fixture, and its check mode rejects an edited answer
  CHECK: node tools/gates/wp-200/test-bor-gates.mjs
  EXPECT: BOR GATES OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=f1445e9ff3ffc57528e6760404649e3a349e54d2ce5300fcd0dd39819bdfb15c; exit=0; EXPECT=matched; output-sha256=46eb6f6353c7dbaa2bc03f4fa3879d4da362148250914a73972e2522909761a7; output-bytes=13; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G15: docs/parts/WP-200/bor-run.md gives windowless cmd.exe steps that run PapyrusCompiler.exe (through ck-run.mjs) on all 20 samples with the flags file and imports, never -release or -final, never the Creation Kit window, then the compare and the 200.2 ledger, whose gate-check output goes to the evidence file only through redact-gate-check.mjs (never gate-check.mjs directly); each step names its gates
  CHECK: node tools/gates/wp-200/check-runsheet.mjs
  EXPECT: RUNSHEET OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=94c447f8de3523fe705a72155e15302e350e5a79485b6f243d129f9adda6d300; exit=0; EXPECT=matched; output-sha256=47084c52122df592db12edaae0bc97300aa60bf70b346223a444d706accabe8d; output-bytes=32; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G15b: the run sheet's gate-check wrapper (tools/gates/wp-200/redact-gate-check.mjs, S5) redacts the Windows user folder (C:\Users\<name> -> C:\Users\USER, also in PATH= / PATH: / APPROVED: lines, / and doubled \\ forms) and keeps everything else byte for byte (CRLF), with a positive control: the unredacted lines are detected as leaks
  CHECK: node tools/gates/wp-200/redact-gate-check.mjs --self-test
  EXPECT: REDACT SELF-TEST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3cc3ac6c3f016d5cef2c3803bc9a18c295ce7342eb8397112d3a8973c4462968; exit=0; EXPECT=matched; output-sha256=a4940d1ac781db35761421e4dfbf92aaed5032e24f7f6079a2ac7a3ee85d775e; output-bytes=28; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G16: the draft ledger tests/gates/WP-200/leaf-wp-200.2.md passes the same lint
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-200/leaf-wp-200.2.md
  EXPECT: LEDGER LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=aef130af8d6ec2815600c2cb7468ad88e5d34f2f431cb55baca814b341bd4fea; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G17: the committed copy of this ledger exists at tests/gates/WP-200/leaf-wp-200.1.md with the same gate lines (ids, CHECK, EXPECT) as this one
  CHECK: node tools/gates/wp-200/check-ledger-copy.mjs .unlazy/m0/gates/leaf-wp-200.1.md tests/gates/WP-200/leaf-wp-200.1.md
  EXPECT: LEDGER COPY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=e42cfbd352af855c419c8585071468a4e49d974492b1f9f7e9d11c65a59f6e09; exit=0; EXPECT=matched; output-sha256=824a3b109a66e9b14a332aaee2f45124c1b1a22c59b77d6b8a64d17bb4582616; output-bytes=24; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G18: no file this leaf owns holds the banned project word (D131)
  CHECK: node tools/gates/wp-200/check-banned-word.mjs
  EXPECT: NO BANNED WORD
  EVIDENCE: automatic-evidence=v1; definition-sha256=f749b563c49818e77fc2b85b4e0aaa8cff4051bb909226418295d2f58dc879d8; exit=0; EXPECT=matched; output-sha256=487d936e342234cc745d67075c99d8901412cf9b9f3a6de38970b6e418044f03; output-bytes=24; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries

- [x] G18c: positive control for G18
  CHECK: node tools/gates/wp-200/check-banned-word.mjs --control
  EXPECT: CONTROL FLAGGED BANNED WORD
  EVIDENCE: automatic-evidence=v1; definition-sha256=7d8d47c2cae017b7e09ad671a02a3f2e53aab41ddd63c1c968cb72a70043f3f4; exit=0; EXPECT=matched; output-sha256=92faa647c5ad225d7cca81a0cf8e2489185a2fe6ce0ff0716547765b737dde75; output-bytes=28; shell=/bin/sh; cwd=/home/user/wp-200c; path=b47f4658273d/16 entries
