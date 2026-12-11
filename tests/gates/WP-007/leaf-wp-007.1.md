# Gates: leaf-wp-007.1 WP-007 build and packaging pipeline v0, patch-watch list v0 (cloud)

OWNS: tools/build.ps1, tools/build.config.example.json, tools/build/**, tools/lint/**, packaging/**, tests/patch-watch.md, tools/xedit/SkTr_DumpRecords.pas, tools/xedit/SkTr_DumpPlugin.pas, tools/xedit/SkTr_HeaderGate.pas, tools/xedit/SkTr_InfoExport.pas, tools/pc/xedit/SkTr_Report.pas, tools/records/recordslib/esp.py, tools/records/sktr_records.py, tools/records/records.config.json, tools/records/tests/**, tools/gates/wp-007/**, tests/gates/WP-007/**, docs/parts/WP-007/**

Scope: the cloud half of WP-007 (MASTER-PLAN section 3.2 block copied whole in tests/gates/WP-007/wp-007-block.md; sections 2.5, 2.3, 2.6, 2.11): tools/build.ps1 finished per section 2.5 (generator ESM from a clean checkout, compile without -release/-final, Node header check, SF1Edit report gate, console-safety lint, script, FaceGen and voice closures, release gate for debug records, Archive2 per the committed packaging/archive2-manifest.json with a read-back of every archive, package lint, manifest and .pex list, Nexus zip from a tag only and only once), the patch-watch list v0 with the voice reference-integrity check, the PE-6 exact-masters rule in tools/records, the proven own-FormID rule in the SF1Edit script comments, the packed-clean SkTr-fresh runner and its evidence check, and the bor runbook; each proven here on fixtures and on a full fake run of build.ps1 under PowerShell 7 (fake generator, PapyrusCompiler and Archive2; the real tools run only on bor, leaf-wp-007.2). WP-007 adds no records and has no FormID block. Decisions cited by the block: D85, D88, D205, D214, D216, D219 (all Decided). Absence checks each have a positive-control gate on a fixture that must be flagged. No manual gates.

- [x] G0: this ledger passes strict lint with no error and no warning
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-007/leaf-wp-007.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=fa75ebd63bf0df104e1e05963742a217bca7ab067682861330d8a1e1cfdff4b9; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G1: tools/build.ps1 is PowerShell 5.1 syntax only, ASCII and CRLF, and runs every section 2.5 step in order: the generator (or the hashed folder) ESM checked against the harvest manifest and every asset against assets/manifest.sha256, the compile with no -release or -final (refused from switches, arguments and config), the Node header check, the SF1Edit report gate and its report-line check, the lint of scripts/Source, the script closure and the release gate, staging from packaging/archive2-manifest.json, the staging lint, the FaceGen and voice closures, one Archive2 call per archive followed by a read-back against the staging list, the package lint, the package manifest and .pex list, and the zip only from a tag and only once; built-in positive controls are each flagged first
  CHECK: node tools/gates/wp-007/check-build-ps1.mjs tools/build.ps1
  EXPECT: BUILD PS1 STATIC OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=1e2891999b7c8bc02cf88f3344a2cab01880ed0874a57e9436afd64914c52b46; exit=0; EXPECT=matched; output-sha256=f9753d7924ff8ecfd8ac83e1da7ae9c3cdef93f4dd7740aa2b7d87c14b9e31c0; output-bytes=33; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G2: tools/build.config.example.json parses, holds every key build.ps1 reads and no other, no -release or -final in any argument list, every bor path under E:\SkipTracerDev; the checker names keys build.ps1 now ignores (the archive layout moved to packaging/) as obsolete instead of failing on them, so bor's existing config stays usable
  CHECK: node tools/gates/wp-007/check-build-config.mjs tools/build.config.example.json tools/build.ps1 --obsolete-control
  EXPECT: BUILD CONFIG OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=bef36944f10eb2d42f89b2a55a074ae4b189fa9a81f37c6d4688cfbaeea32f73; exit=0; EXPECT=matched; output-sha256=4204a084a9b6fed22766c838326d74446a637f7d3c01a64f4929b0c34c7f18c4; output-bytes=136; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G3: acceptance "from a clean checkout one command produces the zip": build.ps1 run under PowerShell 7 on a fresh git clone of a scratch repo (fake generator, compiler and Archive2; real Node checks) ends BUILD OK for a dev build with the ESM and SkipTracer - Main.ba2 in the package, writes the Archive2 manifest that equals the archive's name table, and with -Tag writes the zip once (its entries equal the package files, its SHA-256 file matches), a second -Tag run exits 9 and leaves the zip unchanged, and no compiler call carried -release or -final
  CHECK: node tools/gates/wp-007/run-build-fake.mjs
  EXPECT: BUILD FAKE RUN OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=98dcdecafe9eef867946446e10c641990e3b2d8ada8909d0e7b785c64fa7e08c; exit=0; EXPECT=matched; output-sha256=9bec6b2c3dedb1cb5c122a696843ecab7f1d2d62791a030bf2f64d0cc2e5fc61; output-bytes=150; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G4: the same fake run fails the build on purpose with the documented exit code for each planted fault: -release, -final, /release and a config compiler argument -release (3, nothing compiled); an override record of a Starfield.esm record in the ESM (6, the header check names it); a changed asset (4); a generator ESM whose hash differs from the harvest manifest (4); a Debug.Notification in a script (6); a PNG texture (6); a script named in the ESM with no source (6); an archive whose read-back misses a staged file (7); a test quest start-game enabled (6) (positive controls for G3)
  CHECK: node tools/gates/wp-007/run-build-fake.mjs --controls
  EXPECT: BUILD FAKE CONTROLS FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=1fb730a59ee5348a1a7ad598e8c4e767654e306a6fa79751c4daa384d4635e05; exit=0; EXPECT=matched; output-sha256=e91e4cfba41ca206dd983cc33c4bfcaad4fc5eb4045acfa493459b4e25bfd8c7; output-bytes=563; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G5: the console-safety lint passes the clean fixture tree (Debug.Trace only, one-call fragments, guards on own variables in Ledger-Memory-Roster-Director order, TryLockGuard in menu functions, refs only in aliases, SetLinkedRef promote false, Log writer calls that build text only inside If Log.<Level>On())
  CHECK: node tools/gates/wp-007/check-lint.mjs --clean tools/lint/fixtures/clean
  EXPECT: LINT CLEAN OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=9e705ae374ce1c9d9fb4abe3cec6637518f8894ded7b3d92c3f8f40ed9cf1328; exit=0; EXPECT=matched; output-sha256=69523cea951890c4cab319178be73158dc7604e1e3f7b285cec329867ffe84d6; output-bytes=24; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G6: the lint flags every bad fixture with exactly the rule ids its expected.json names, including a WP-005-style "Log.Info(tag, text + x)" call outside the level check, an SFSE call and a Native declaration (positive controls for G5 and G7)
  CHECK: node tools/gates/wp-007/check-lint.mjs --controls tools/lint/fixtures/bad
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=d2aa12f20cb981f3688c7e7419f1a1c73de9ddd7e9ba72e7300c773856a0d72f; exit=0; EXPECT=matched; output-sha256=9d2088029de87a7dfc661f164ca13f7695bb8a442104da06893defdb75504310; output-bytes=905; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G7: the lint of the real scripts/Source (all of it: SkTr/ and Fragments/, P-03) finds nothing, and the number of scripts it read equals the number of .psc files under scripts/Source
  CHECK: node tools/gates/wp-007/check-lint.mjs --real scripts/Source
  EXPECT: LINT REAL OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=eac0141081367d856d191e865a8cae7e7734bca31903c320242af88be0d6321e; exit=0; EXPECT=matched; output-sha256=d278d94eac1c3b873f6a5f253f435817920f0bc4ef52a19bd3613d99c1f9e8ff; output-bytes=24; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G8: the package lint passes a generated clean package and flags each generated bad package: a DLL, an ASI, an INI, an SFSE loader, a third master, a PNG texture, a non-BC DDS, a WAV, an .animset, a log file, an archive entry starting with Data\, a wrongly named archive, a voice file without its .ffxanim (positive controls inside)
  CHECK: node tools/gates/wp-007/check-package-lint.mjs
  EXPECT: PACKAGE LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=cc280246b64aa767eee013b68a43dec5445fe707a31735bd9a9b6fe7f6487e90; exit=0; EXPECT=matched; output-sha256=178c78485602b8460e99d93f07df83b8164f174d99ecc51d60ff9246b74136f5; output-bytes=699; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G9: the independent Node ESM header check passes a generated medium plugin with own records in the per-style form (FD01xxxx with Starfield.esm full and SFBGS003.esm medium; changed from 01 by the FID merge, docs/parts/FID/research.md) and fails generated plugins with one override of Starfield.esm, one of SFBGS003.esm, LOCALIZED set, no medium flag, a third master and an own object ID above FFFF, also inside a compressed record and a nested group
  CHECK: node tools/gates/wp-007/check-esm.mjs
  EXPECT: ESM CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ed9811ea501febae9a95f380ab38c4308ef6e29c4adcd452e53bccd46bd1d29c; exit=0; EXPECT=matched; output-sha256=d250fa3c323edf2c80bb806157598f932a3f85adabe376806be3a11c3a225afa; output-bytes=848; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G10: acceptance "the build fails on purpose when a test record overrides a vanilla record": make-override.mjs copies one real record of a generated master byte for byte into a copy of a generated plugin (inside its own top group, group size and HEDR count raised, every other byte unchanged); the Node header check passes the copy's source and flags the copy as an override of that master's record
  CHECK: node tools/gates/wp-007/check-override-fixture.mjs
  EXPECT: OVERRIDE FIXTURE FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=5154b5b107bff0afc79c6d70b74a31ebaebb1ae0fff329eb69275f7d84074f91; exit=0; EXPECT=matched; output-sha256=77b7f7b3efeacb6ff6f5c06088b2d216bfd14bed5e03bbe8dc16366f8b264f01; output-bytes=318; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G11: the script closure passes a fixture where every SkTr and fragment script the dump and the generator plan name has a .psc and a .pex, and fails fixtures with one fragment source removed, one stray .pex and one script named only in the plan
  CHECK: node tools/gates/wp-007/check-closure.mjs
  EXPECT: CLOSURE CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=28784a56fb18515e37d617b7519e29a0a1e41b447b73a383b0832735865bc5fa; exit=0; EXPECT=matched; output-sha256=eaf7f9b487fba48c58f80336c53443b267d193fe42eadfcea400ab0488d9c5a7; output-bytes=147; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G12: the FaceGen and voice closures (section 2.5 step 4c) pass a fixture with one non-template NPC and its FaceGen files, one template NPC with none, and one voiced response with .wem and .ffxanim, and flag fixtures with the face mesh missing, the .ffxanim missing and the .wem missing
  CHECK: node tools/gates/wp-007/check-closure.mjs --assets
  EXPECT: ASSET CLOSURE CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=05ee4cf326d3e0488812404c8021cb4d5bc54b90c23dc5d2674fd1549fd6e584; exit=0; EXPECT=matched; output-sha256=92d0ec4687579e5643eb665b748784fb6584f8c4f2977a88957bfab3ff4abf8a; output-bytes=104; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G13: the Archive2 read-back (ba2-verify.mjs) passes a generated General and a generated DX10 archive whose name tables equal their staging folders and writes the Archive2 manifest, and flags a missing file, an extra file, a wrong archive type and a bad magic
  CHECK: node tools/gates/wp-007/check-ba2-verify.mjs
  EXPECT: BA2 VERIFY CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=0e34c7e10e8fb6f1f028ec7b93395f4dd8285980e0852ee416e7c735c3b2522b; exit=0; EXPECT=matched; output-sha256=c6f7023f265968555e34add11fdb19cc7029b3b17cad9e76ffb1e5b890fc439e; output-bytes=109; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G14: the release gate for debug records (section 2.6, TP-35) passes the real generator plan of plugin/records (planned here with the frozen lock) and the real scripts/Source: no SkTr_Test_* or SkTr_DebugCmd quest is start-game enabled, SkTr_G_DebugMode exists with default 0, no script outside the debug and test scripts refers to them
  CHECK: node tools/gates/wp-007/check-release-gate.mjs
  EXPECT: RELEASE GATE REAL OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=8f2f4fc2cd5e72140676d5468f830b4c3dee9d3cee818cc185d7c47bd9106d4b; exit=0; EXPECT=matched; output-sha256=b6ebd7689e3924ae6eaffbcbb0be1332f37a38eafa2255c459a4d106665980da; output-bytes=186; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G15: the same release gate flags fixtures with a start-game-enabled SkTr_Test_Smoke quest, a start-game-enabled SkTr_DebugCmd, SkTr_G_DebugMode defaulting to 1, no SkTr_G_DebugMode at all, and a non-debug script that names SkTr_DebugCmd (positive controls for G14)
  CHECK: node tools/gates/wp-007/check-release-gate.mjs --controls
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=e2030fe9bb5a38aaa31fd2d1192d0623bcdb39a2cfc394d08a4108aadcb2d1a1; exit=0; EXPECT=matched; output-sha256=8d062015a0e412ad3568252ae250f4a0f55d892969bcb9544fb3178a08495a2a; output-bytes=330; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G16: the SF1Edit report-line check reads the section 2.5 line (MASTERS= MEDIUM=1 LOCALIZED=0 OVERRIDES=0 ITM=0 DELETED=0 ERRORS= SKIPPED_SIGS= RECORDS=) from the committed bor report of WP-004 and from a fixture with records, and flags fixtures with a missing field, OVERRIDES=1, ITM=1, a third master and two FILE lines for the plugin
  CHECK: node tools/gates/wp-007/check-report-line.mjs
  EXPECT: REPORT LINE CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=db503142060716980f5641848da18bf9390a8894b9400b36f6639919711b1efb; exit=0; EXPECT=matched; output-sha256=d546d77daa43709754edd9157f3dd2492560d9e8316008c208d3066557b03d3f; output-bytes=306; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G17: the .pex compare (P-01: a release zip carries the .pex of the zip the last epoch pass ran on) passes two equal lists and flags one changed hash, one missing script and one extra script
  CHECK: node tools/gates/wp-007/check-pex-compare.mjs
  EXPECT: PEX COMPARE CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=77ad50a91a7fcb903f677898b5a4c58dd51754b3fb415eb9b404936631004c52; exit=0; EXPECT=matched; output-sha256=252c00e40301a4de49b0b1ce5f1c4793e72be8143e8b1b4c79ba68b538028b53; output-bytes=109; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G18: the Node build helpers work on generated fixtures: the input-hash check fails on a missing, a changed and an unlisted file and passes a good tree; the package manifest lists every file with its SHA-256; the zip writer gives byte-identical zips on two runs with forward-slash entries that Python's zipfile reads back with the same bytes, and refuses an existing zip
  CHECK: node tools/gates/wp-007/check-build-helpers.mjs
  EXPECT: BUILD HELPERS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ba973a081640c26d251fa85afb8b2c97a4b6481156710f18147f1ba729b0d06b; exit=0; EXPECT=matched; output-sha256=5934cacfbf0821b5e0dfbb2cb68344d334af63beeed6f5855a37fbc2c4731640; output-bytes=17; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G19: PE-6: "sktr_records.py header" passes a medium plugin whose masters are exactly Starfield.esm, SFBGS003.esm, and fails a one-master fixture (E_MASTERS_EXACT) and a plugin with no master, from the command line with the repo config; a config without "mastersExact" (the dev harness) still accepts its one master
  CHECK: node tools/gates/wp-007/check-records-header.mjs
  EXPECT: RECORDS HEADER EXACT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=14fc28ebcd9e7e86f5483533d05dda301c6600d9b9cafda70eb7f1723c486826; exit=0; EXPECT=matched; output-sha256=03adf379733511486e1489d38e195c2af5bd4f0fa5008b4970a68f991f8a2bf6; output-bytes=362; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G20: the Python suites of tools/records/tests and tools/pc/tests, the WP-005 run driver, the WP-007 fresh-install runner tests and the PE-6 tests (tests/gates/WP-007/py) pass, each run in its own process, with the number of tests run printed per suite and none skipped for a missing module
  CHECK: node tools/gates/wp-007/run-py-tests.mjs
  EXPECT: PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=9528d93f79ad6d9b0d371c13110f08fe2a017141aa6cbe927772fa096fcecefc; exit=0; EXPECT=matched; output-sha256=718ceb3b8b1eead24d9ca2a9dbc4b164995f184a92625f9249a63cee7967ceb8; output-bytes=55; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G21: tests/patch-watch.md v0 lists, for a game or CK update, the version check against section 2.11, a zero-override build, the smoke test, re-runs of G-01, G-02, G-04, G-18 and G-24, and the voice reference-integrity check, each row with a CHECK that names an existing script or command, the WP that owns it and when it becomes runnable
  CHECK: node tools/gates/wp-007/check-patch-watch.mjs tests/patch-watch.md
  EXPECT: PATCH WATCH OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=6787a7e1d0cda660b76bdb95accd31157c1a759f979468c78dae5a06c7d762d4; exit=0; EXPECT=matched; output-sha256=a9767e9be65a2a277e4a114fada18732429da22a12b53ce6df11203b63e3a662; output-bytes=23; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G22: the same patch-watch check flags a fixture list that lacks the G-18 row and has one row without a CHECK (positive control for G21)
  CHECK: node tools/gates/wp-007/check-patch-watch.mjs tests/gates/WP-007/fixtures/patch-watch-bad.md --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=02188f3ae2522e296e5f3033d426878ae5bcccc73559ce1e404f62f143b42a67; exit=0; EXPECT=matched; output-sha256=8b1f5d009a742c12f08b2670e38d1618e8bc6bb610d7bd49ea5e0016eed72f36; output-bytes=73; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G23: the voice reference-integrity check (VO-26) reads every WHOLE and PLAYER row of docs/dialogue-index.csv (count measured from the file) and passes a fixture export and voice listing that hold each row's INFO with one response, the same text and its voice file; it flags a fixture where one INFO is missing, one has two responses, one text changed and one voice file is gone
  CHECK: node tools/gates/wp-007/check-voice-integrity.mjs
  EXPECT: VOICE INTEGRITY CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=8b664c49191b399d9267ef354135d587d60de3e2ceef49f532d0cb4a58cad91c; exit=0; EXPECT=matched; output-sha256=30817bfd4ec1893858517c457a920c679c3e4319ad028f99d9cefa9000204dff; output-bytes=675; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G24: tools/xedit/SkTr_InfoExport.pas is exactly the script generated from docs/dialogue-index.csv (every WHOLE and PLAYER INFO FormID once), and every script in tools/xedit still passes the WP-004 read-only check (only reads, writes only its own report under SkTr-reports, calls only documented functions)
  CHECK: node tools/gates/wp-007/check-info-export.mjs
  EXPECT: INFO EXPORT SCRIPT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=98d3dcf00302fd1b10204897e7429da3b397972cb07d8abcbae0bd1ebfdf3f6c; exit=0; EXPECT=matched; output-sha256=e4e7393693ef8e4e02105227cb431ba3d44ac90ac0b5dae04008a282c39a5e95; output-bytes=211; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G25: RT-23, M24-26: the package lint and the Node header check take a per-file master list: a fixture package with SkipTracer.esm and BlueprintShips-SkipTracer.esm (masters Starfield.esm, SFBGS003.esm, SkipTracer.esm) passes; a companion that lists BlueprintShips-Starfield.esm, a companion with an override record, and a companion missing from packaging/archive2-manifest.json's plugin list are each flagged
  CHECK: node tools/gates/wp-007/check-companion.mjs
  EXPECT: COMPANION CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=edf590862086a398c5a29e2c9de51fa51b3fa563572d07dfdd2f6e45d99e808d; exit=0; EXPECT=matched; output-sha256=d5e91d2b1f7185a0d53c09197347ccd3e3637ed533e656f4042e8c9f462fff0d; output-bytes=760; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G26: the packed-clean install evidence check (section 2.5 step 7, plan/03 section 6.6) passes a fixture evidence set: SkTr-fresh rebuilt with no dev mod, empty overwrite and a StarfieldCustom.ini of only the three [Papyrus] lines, the stored tagged zip installed with its SHA-256 equal to the stored one, the installed files equal to the zip, every plugin of the zip active, the session harness core-ready PASS and DONE, and a Papyrus log with no missing-master, archive or SkTr script error
  CHECK: node tools/gates/wp-007/check-fresh.mjs tests/gates/WP-007/fixtures/fresh/good
  EXPECT: FRESH INSTALL OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=7aaf9693dd4e615b0f4f57a0a9ee6cab36ee9fe44a853ce948dd9f6365e2410b; exit=0; EXPECT=matched; output-sha256=f704d9eeba4e90e48c07cc476edf5e5f63461a79b44002778c598f77496d0ec5; output-bytes=17; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G27: the same check flags each bad fixture set for its own reason: a dev mod enabled, overwrite not empty, a fourth INI line, a zip hash that differs from the stored one, an installed file not in the zip, a plugin left inactive, no core-ready PASS, a missing-master line and an SkTr script bind error (positive controls for G26)
  CHECK: node tools/gates/wp-007/check-fresh.mjs --controls tests/gates/WP-007/fixtures/fresh/bad
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=9288f197528e78b5fcbda462453476ae3b4f64c901673014939f63c114fcb441; exit=0; EXPECT=matched; output-sha256=3035963277ccf941c477be3a0cc8da6e766223276439f2bf5594d51b0289aebe; output-bytes=2199; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G28: the stale own-FormID comments are gone: no SF1Edit script in tools/xedit or tools/pc/xedit says own records carry MasterCount; SkTr_DumpRecords.pas, SkTr_HeaderGate.pas and SkTr_Report.pas state the per-style rule (own records FD + the number of medium masters; the FULL-masters wording was replaced by the FID merge) and none states the FULL-masters rule; the change is comment-only against the base commit merged with the FID commit (FID's own code change to the HITME count allowed only as it merges cleanly); SkTr_DumpPlugin.pas is exactly the alias generated from SkTr_DumpRecords.pas
  CHECK: node tools/gates/wp-007/check-xedit-comments.mjs --base a33271f --with 15002a1
  EXPECT: XEDIT COMMENTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=b77cc45cef9dec7db79dea36c2a0ee6aede05a666b07aebbf11514e4aba42f05; exit=0; EXPECT=matched; output-sha256=99533262586a1c29f8c0bb54b385cba900fa026420f7f3b40ba8c531a23c7ee4; output-bytes=383; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G29: the build has no Xbox archive and no console upload step: tools/build.ps1, the example config and packaging/archive2-manifest.json name no Xbox format, compression or platform and no console target, every archive is PC (General or DDS), and the scan flags a fixture manifest with an Xbox archive and a fixture script with an upload step (positive control inside)
  CHECK: node tools/gates/wp-007/check-no-xbox.mjs
  EXPECT: NO XBOX STEP OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=c1f84fb3d3cb3b0e83027b6183cea9ffbeceaa6731a2d97ed4edba8ae27985ac; exit=0; EXPECT=matched; output-sha256=09ad4a974a13f20dc96f26f58fa63994e23f138b60157879686347d76dbcb29f; output-bytes=210; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G30: no packaging step targets anything but Nexus (D216): tools/build.ps1 and packaging/ hold no Bethesda.net, Creations, CK upload or publish step, the zip is the only release artifact, and the scan flags a fixture build script with a Bethesda.net upload (positive control inside)
  CHECK: node tools/gates/wp-007/check-nexus-only.mjs
  EXPECT: NEXUS ONLY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=7dc00c788e17abe43e068029c1e6db44fa984556896e1e3c94af6dafbe0ac5d8; exit=0; EXPECT=matched; output-sha256=45dbfd04240480ef3fb110c664836b310309ff1d330c6a4cea3d249f47985ef5; output-bytes=90; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G31: docs/parts/WP-007/bor-run.md covers every gate of tests/gates/WP-007/leaf-wp-007.2.md, splits its steps into windowless and PC free parts each with a time in minutes, runs commands only from cmd.exe with the venv Python, and names no step that needs the screen except the PC free ones
  CHECK: node tools/gates/wp-007/check-runbook.mjs docs/parts/WP-007/bor-run.md tests/gates/WP-007/leaf-wp-007.2.md
  EXPECT: RUNBOOK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=7a7d699faada6bf6dff4546ab77199003e6e32af1d82ab07d62d74fb1493b577; exit=0; EXPECT=matched; output-sha256=6a7e681658abec976b458163a5516be536cc616328d417ab7ec1fb53686ec0b2; output-bytes=142; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G32: the bor ledger tests/gates/WP-007/leaf-wp-007.2.md passes strict lint with no error and no warning, every gate's description starts with "(windowless)" or "(PC free)", and every CHECK is a Node script under tools/gates/ or tools/build/ (no grep, tail or findstr)
  CHECK: node tools/gates/wp-007/check-bor-ledger.mjs tests/gates/WP-007/leaf-wp-007.2.md
  EXPECT: BOR LEDGER OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=23a9c7fdea08163d0c43f16dbf5586e4fd754688c5743cb1814d51ab46e39235; exit=0; EXPECT=matched; output-sha256=30a593a72cbe692afb47a02a2a4411772ad9ebdc84ce95875e6cb777fd1d79e5; output-bytes=405; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G33: the bor evidence checks of leaf-wp-007.2 pass fixture evidence of a good bor run and flag a fixture of a failed run for each check (build log without BUILD OK, refusal exit 0, override build exit 0, SF1Edit report with OVERRIDES=0 for the override, a second tag build exit 0, a generator hash that differs between two builds)
  CHECK: node tools/gates/wp-007/check-bor-evidence.mjs --self-test
  EXPECT: BOR EVIDENCE SELF TEST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=430ac1701d8e5a546e93fdd83b0f32ee1b989d826b27ec911426cc9e92a08317; exit=0; EXPECT=matched; output-sha256=f65b16a3369464c4c5b981e540448fe79f946493f1b78a069dcd93d12e314f2c; output-bytes=2356; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G34: docs/parts/WP-007/handbook-notes.md and plan-edits.md exist; every handbook note carries an evidence level (PROVEN, READ, REPORTED or INFERRED) and names no personal path; every plan edit names the plan section it changes
  CHECK: node tools/gates/wp-007/check-docs.mjs
  EXPECT: WP-007 DOCS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=c175861ad44c2a26894118e66f6d353b656d0ee45b3331bcda68a7ff61e535cd; exit=0; EXPECT=matched; output-sha256=7b02e5b47585e062526b6cc01a5f2101803169817fc289acd48221db2ffac5c5; output-bytes=154; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G35: no file this leaf owns holds the banned word (D131)
  CHECK: node tools/gates/wp-007/check-banned-word.mjs
  EXPECT: BANNED WORD ABSENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=0678d33ba3901edc4d3af2d043ec39ad2bd6fabc6eed4f13eb1872f8c27ed708; exit=0; EXPECT=matched; output-sha256=f9e8f7168c568cc6f6380db6e75cb899eedd23f3bf16a69b5a3f38b8f8a0d5a4; output-bytes=38; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries

- [x] G36: the banned-word scan flags a planted temp file (positive control for G35)
  CHECK: node tools/gates/wp-007/check-banned-word.mjs --control
  EXPECT: CONTROL FLAGGED BANNED WORD
  EVIDENCE: automatic-evidence=v1; definition-sha256=a40198c5888faa16f30f34762fb61a2e97c53c2b5631edb513eedd1e5adf396f; exit=0; EXPECT=matched; output-sha256=92faa647c5ad225d7cca81a0cf8e2489185a2fe6ce0ff0716547765b737dde75; output-bytes=28; shell=/bin/sh; cwd=/home/user/wt-fid-merge; path=0f09c1f0225a/16 entries
