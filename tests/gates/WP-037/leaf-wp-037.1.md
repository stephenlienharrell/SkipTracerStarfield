# Gates: leaf-wp-037.1 PC test tools and fixtures (cloud; tested here on fixtures, run on bor by the Claude-run passes)

OWNS: tools/pc/**, tests/pc/travel-loop.md, docs/parts/WP-037/**, tools/gates/wp-037/**, tests/gates/WP-037/**

Scope: every tool of plan/03 §4.1 under tools/pc/ (Python through the venv path, PowerShell 5.1 wrappers, read-only xEdit Pascal scripts), a pinned requirements.txt, tests/pc/travel-loop.md, the docs/parts/WP-037 skeletons of tests/matrix.md and tests/regression.md, and the fixtures and gate scripts that prove each acceptance clause of WP-037 except the E1 case files (leaf-wp-037.2). Notes: WP-037 block copied whole into tests/gates/WP-037/wp-037-block.md; the bad-pattern and vanilla-baseline fixtures are synthetic (built from plan/03 §4.1, §8.1, §12) and leaf-wp-037.2 replaces them with bor captures (WP-008); pwsh is not available in this container, so the two .ps1 wrappers are checked by a Node static gate here and by tests/gates/WP-037/bor/run-ps1-fixtures.ps1 on bor later (handoff, not a gate of this leaf).

- [x] G0: this ledger states outcomes that can fail
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict .unlazy/m0/gates/leaf-wp-037.1.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=88da7595ee6c069433db4d014d16e659fa907fbafae0b0235b12d7a71dc94051; exit=0; EXPECT=matched; output-sha256=48630b7361dd44ee870917b12c3d19b9d7bdea738aaca16bb04d4cab83b772d2; output-bytes=8; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G1: every tool named in plan/03 §4.1 (snapshot) exists under tools/pc/ and the whole tools/pc test suite passes on fixture files in the cloud, with no test skipped
  CHECK: node tools/gates/wp-037/check-tools.mjs tests/gates/WP-037/plan03-4.1-snapshot.md
  EXPECT: TOOLS PRESENT AND TESTED
  EVIDENCE: automatic-evidence=v1; definition-sha256=5e446fa48ab744072e34f865eaee3a3123fbd2b3b82f5ded18d008c91c99eb39; exit=0; EXPECT=matched; output-sha256=235322534954505f495e1247d256e715e4aa8d65372f8e4962e80054b01d94f6; output-bytes=40; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G2: sktr_log.py runs every command (mark, check, timeline, count, rate, diff-state, roster-diff, summary) on fixture logs, including a mark taken before a game restart rotated Papyrus.0.log to Papyrus.1.log
  CHECK: node tools/gates/wp-037/check-log-commands.mjs tests/gates/WP-037/fixtures/logs
  EXPECT: LOG COMMANDS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=364c522d18aea7fd4c240b69954c22648264c450947e743535ab6806f68fea7f; exit=0; EXPECT=matched; output-sha256=8152de12f0858fed385d37d39270a27a7037e0bcaafd3077aedf895f8b709a04; output-bytes=16; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G3: sktr_log.py summary flags a fixture log that holds one stack-dump line (positive control) and passes a clean log
  CHECK: node tools/gates/wp-037/check-log-summary.mjs --stack-dump tests/gates/WP-037/fixtures/logs/stackdump.log --clean tests/gates/WP-037/fixtures/logs/clean.log
  EXPECT: STACK DUMP FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=74230088d41ab04f8c939b3dc6cda5dcb82449a0a449cfab1ed8a5380461b64d; exit=0; EXPECT=matched; output-sha256=9169d2ebffa0ecb563723b3bfb2ab9df621576f9d9b0258607d011639605fc2d; output-bytes=19; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G4: sktr_log.py parses SKTR|MARK|<ID> and SKTR|STATE BEGIN/key=value/END exactly as the plan/03 §8.1 spec writes them, refuses a dump whose END count differs, and reads a key whose value holds = and |
  CHECK: node tools/gates/wp-037/check-sktr-format.mjs tests/gates/WP-037/fixtures/sktr-format
  EXPECT: SKTR FORMAT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=e01ac58b51356520e111caadbba090d8c9f0e9d361ec1eb081773c8589fd9180; exit=0; EXPECT=matched; output-sha256=d3eba00f1f35c5fc7cd640e00a9194a1d78a072fec2d372eaa7103ff68437571; output-bytes=15; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G5: sktr_save.py restore refuses SaveLibrary\ (and any folder inside it) as a target and leaves the library byte-identical, while a normal restore into the profile saves folder works (temp-folder fixture)
  CHECK: node tools/gates/wp-037/check-save-guard.mjs --tool tools/pc/sktr_save.py
  EXPECT: SAVE GUARD OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=7c659473e2f6a8a3989379a3f9d3407e41171c7b826ada76ffce54bfb89fb065; exit=0; EXPECT=matched; output-sha256=b2f27097d33d3c2fca717f269b7e00ce6fc1b8b922590669918d83bc2b3aaee6; output-bytes=14; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G6: the same save-guard check flags a fixture restore tool that writes into SaveLibrary (positive control for G5)
  CHECK: node tools/gates/wp-037/check-save-guard.mjs --tool tests/gates/WP-037/fixtures/unsafe-save/sktr_save_unsafe.py --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=b7812e7c7979989f5d580dcbb57fce11ce90b26b7517c001b93548025bf88d3b; exit=0; EXPECT=matched; output-sha256=9c48e65d82205a423481e898aa8868009791b2029163cd0976b14008924219a8; output-bytes=2059; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G7: sktr_xedit fails (non-zero exit, files listed) when MO2 overwrite is not empty after a run, and passes when it is empty (fixture folder with a fake SF1Edit)
  CHECK: node tools/gates/wp-037/check-xedit-overwrite.mjs tests/gates/WP-037/fixtures/xedit
  EXPECT: XEDIT OVERWRITE CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=7580309838566212fe89eae424ed4c18db7ec0d1adff65c39e6e49ff453163a7; exit=0; EXPECT=matched; output-sha256=000833123c467884b8660db37be094bfae54901068dbfb58451d596415810e14; output-bytes=25; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G8: the PowerShell wrappers sktr_xedit.ps1 and sktr_ck_harvest.ps1 use only PowerShell 5.1 syntax, call Python only through the venv path, forward every argument and return the Python exit code, and are CRLF in the working tree (Node static check; the run on bor is tests/gates/WP-037/bor/run-ps1-fixtures.ps1)
  CHECK: node tools/gates/wp-037/check-ps1.mjs tools/pc/sktr_xedit.ps1 tools/pc/sktr_ck_harvest.ps1
  EXPECT: PS1 STATIC OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=6afbdd3600a9e32aaed0c96529f0669e63a5a93d14cf93897c81e1542957f2c7; exit=0; EXPECT=matched; output-sha256=6782ce4165a24bc8017ef74a874446307b84411975d072426a46e1ca6d523860; output-bytes=14; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G9: the xEdit scripts are read-only: no call that adds, removes or changes a record, element, flag or master, saves a plugin, or writes a file outside the SF1Edit report folder
  CHECK: node tools/gates/wp-037/check-xedit-readonly.mjs tools/pc/xedit
  EXPECT: XEDIT SCRIPTS READ-ONLY
  EVIDENCE: automatic-evidence=v1; definition-sha256=9cdaac762c3a8d0ab19d0916013b8601fa5bf4a7237f0bf8d80dc15080220a33; exit=0; EXPECT=matched; output-sha256=25c92f7a6ad87634409a474a9c62cc444ab0d7f0299603f16bc969fe1e38d317; output-bytes=24; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G10: the same read-only scan flags every write call in a fixture script that holds one of each forbidden kind (positive control for G9)
  CHECK: node tools/gates/wp-037/check-xedit-readonly.mjs tests/gates/WP-037/fixtures/xedit-writes --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=af255d7d7037dbc0170f73c1a6f4565683c694e4be1ff6a02477fc1f9649a153; exit=0; EXPECT=matched; output-sha256=eca0bcd2305cc963a3639f4d701fbe1a309cb7d61e6a32ef15aa1f82c6b4fce6; output-bytes=16; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G11: text_lint.py flags each must-flag fixture once per rule (typo, the banned word of D131, D24 other hunter named or changed, D131 title or filename, D168 hindsight, Mantis lore, missing D-ID) and passes the clean fixture
  CHECK: node tools/gates/wp-037/check-text-lint.mjs tests/gates/WP-037/fixtures/text-lint
  EXPECT: TEXT LINT RULES OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=4bb7ba5ada0eb6856f807858f9301e88ae2a67405e7d7d4decb15ee2d0237d93; exit=0; EXPECT=matched; output-sha256=7750aae194004ca0a1ec33aa3136f49b216a962fab79993cc2de48f2d8843235; output-bytes=19; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G12: no tool under tools/pc writes under E:\Wabbajack\ or reuses or calls anything there: no tool names that tree except the guard lines, and every tool that writes refuses E:\Wabbajack\My Starfield List\_project\ and every other subfolder at run time
  CHECK: node tools/gates/wp-037/check-no-wabbajack.mjs tools/pc
  EXPECT: NO WABBAJACK WRITES
  EVIDENCE: automatic-evidence=v1; definition-sha256=b3d43736f071cac1a2d38c54c80bc8743b36ab0a8fbdb8df120c49b5c6c7288c; exit=0; EXPECT=matched; output-sha256=9631d143a8bf18046b9857fc654c3d9e4ec1fde4d993690650facce76e8b1b01; output-bytes=20; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G13: the same Wabbajack scan flags a fixture tool that writes into E:\Wabbajack\My Starfield List\_project\ and one that calls a script from there (positive control for G12)
  CHECK: node tools/gates/wp-037/check-no-wabbajack.mjs tests/gates/WP-037/fixtures/wabbajack --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=f9f37291d45c2d708589938289e1c59c8100529ddb3110439f1cd9c1a2b2b0b8; exit=0; EXPECT=matched; output-sha256=eca0bcd2305cc963a3639f4d701fbe1a309cb7d61e6a32ef15aa1f82c6b4fce6; output-bytes=16; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G14: no tool under tools/pc opens a network connection other than OBS's local websocket: the only network code is sktr_rec.py's client, it refuses every host but localhost, and a run against a non-local host is refused before any socket opens
  CHECK: node tools/gates/wp-037/check-no-network.mjs tools/pc
  EXPECT: NO NETWORK BEYOND LOCAL OBS
  EVIDENCE: automatic-evidence=v1; definition-sha256=9647f47b2fc365f85814d423e73981789592f9de7f9e8805667ad6b9c1e50db7; exit=0; EXPECT=matched; output-sha256=194d07c91de70e8089defe354521e6ef0e3a1945766bebd91f2541f21d31ecd5; output-bytes=28; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G15: the same network scan flags a fixture tool that fetches a URL, one that opens a raw socket and one PowerShell download (positive control for G14)
  CHECK: node tools/gates/wp-037/check-no-network.mjs tests/gates/WP-037/fixtures/network --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=aea9ef1648679b98ac1fb11e558a474d78024754ce12e7ed1c1c37266b10a3ec; exit=0; EXPECT=matched; output-sha256=eca0bcd2305cc963a3639f4d701fbe1a309cb7d61e6a32ef15aa1f82c6b4fce6; output-bytes=16; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G16: every Python tool is invoked through the venv path recorded in docs/toolchain.md, never as bare python3, python or py, in the case files, the wrappers and the tools/pc docs
  CHECK: node tools/gates/wp-037/check-venv-calls.mjs tests/pc tools/pc
  EXPECT: VENV CALLS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=8038fa81ceda2edba11995fb7a79601dcb688298cfa61f4557d4f188dc19948e; exit=0; EXPECT=matched; output-sha256=d2c1346413085aa56c118c07751814dd38c4501a13ac03f0c1d4132d15cd4ee2; output-bytes=14; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G17: the same venv scan flags a fixture case file and a fixture wrapper that call python3 and python directly (positive control for G16)
  CHECK: node tools/gates/wp-037/check-venv-calls.mjs tests/gates/WP-037/fixtures/venv --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=8179f3d74cadb1b26d6c756854fdc60a6a8046e798677062e5e025b1a60d6d5c; exit=0; EXPECT=matched; output-sha256=eca0bcd2305cc963a3639f4d701fbe1a309cb7d61e6a32ef15aa1f82c6b4fce6; output-bytes=16; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G18: sktr_ck_harvest stops on a fixture overwrite folder holding one unknown file (positive control: nothing moved, nothing deleted, the file named) and on the clean fixture moves every known path into SkipTracer-work, runs the header gate, records hashes and leaves overwrite empty; a failed header gate also stops it
  CHECK: node tools/gates/wp-037/check-harvest.mjs tests/gates/WP-037/fixtures/harvest
  EXPECT: HARVEST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=7a4030accaa33cb8944b630c10a6a2de93ea30cc96b77d7ae90c6fd4d97c5120; exit=0; EXPECT=matched; output-sha256=2afc3ffb0a1e497c6eaacaa7ebbde39bcc6b6357354505eee014921425dcff24; output-bytes=11; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G19: sktr_voice_cover.py counts a line as fired only from a SKTR|SAY|<line ID> line or a SKTR|SCENE|<scene>|<phase> line joined to line IDs through the voice manifest, and checks that each lip file exists and is newer than its WAV (fixtures)
  CHECK: node tools/gates/wp-037/check-voice-cover.mjs tests/gates/WP-037/fixtures/voice
  EXPECT: VOICE COVER OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=084affe9ddc9b7457c045626a48adafa69a1adc0940c3b05ec40d42aaecafd94; exit=0; EXPECT=matched; output-sha256=fe887e2c35b832792112cf3c4fb3808ddc6f439a363a10d60868b0c5f000412e; output-bytes=15; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G20: no case file (tests/pc/cases) or tools/pc doc or travel-loop file holds one of our own 8-digit FormIDs (FD or FE, except SFBGS003's FD00 slot), and no load-order check expects the plugins.txt index instead of FD plus the slot SF1Edit reports
  CHECK: node tools/gates/wp-037/check-case-formids.mjs tests/pc tools/pc
  EXPECT: NO OWN FORMIDS
  EVIDENCE: automatic-evidence=v1; definition-sha256=7786d953f2c3efacc1ee4a2d9a3e9cc160dda8b2cc78db9331f0ed4effd2a006; exit=0; EXPECT=matched; output-sha256=59af89af9aa0811ff600d6ce3c4710da461a043f89292ecbf1f37786194dd5be; output-bytes=15; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G21: the same FormID scan flags a fixture case file holding FD01080A, one holding FE00A800 and one expecting the plugins.txt index, and passes FD000E0A (positive control for G20)
  CHECK: node tools/gates/wp-037/check-case-formids.mjs tests/gates/WP-037/fixtures/formids --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=214cf7ad704eb35a31c7996cc3f0498abe54e0bf186fae7e924bbb273b9c3c0e; exit=0; EXPECT=matched; output-sha256=eca0bcd2305cc963a3639f4d701fbe1a309cb7d61e6a32ef15aa1f82c6b4fce6; output-bytes=16; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G22: sktr_log.py matches our lines without case (sktr, SkTr, SKTR) and by our FDxx slot, and does not take SFBGS003's FD00 records or another medium slot as ours (fixtures)
  CHECK: node tools/gates/wp-037/check-log-match.mjs tests/gates/WP-037/fixtures/logs/match.log
  EXPECT: LOG MATCH OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=e1bda619e99bd43e3ef1ca51e18f81a150b0c9b57602d484eb75d7e3fc441418; exit=0; EXPECT=matched; output-sha256=c65b6b10a64762657194523c73fe37a54bd24c862864b16274f0dedcb99848b2; output-bytes=13; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G23: summary reads its bad-pattern list from tools/pc/sktr_log_badpatterns.txt, the list holds the five plan/03 §4.1 classes (cannot be bound, cannot open or find a script, missing property, None object, stack dump), each class is flagged by its fixture, and each fixture is marked synthetic with the note that bor captures replace it in leaf-wp-037.2
  CHECK: node tools/gates/wp-037/check-badpatterns.mjs tests/gates/WP-037/fixtures/badpatterns
  EXPECT: BAD PATTERNS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=05e3d67124bed9ab83e6b47a507217452152b5da4abad961dcf56bb1e8fa2a66; exit=0; EXPECT=matched; output-sha256=fae12e6880c717c99b32af3cffa3add3b46fafff01a0e4f4aa379f37be9ef599; output-bytes=16; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G24: summary subtracts the vanilla baseline: a fixture with one vanilla error (also in the baseline) and one SkTr error reports only ours, and without the baseline reports both
  CHECK: node tools/gates/wp-037/check-baseline.mjs tests/gates/WP-037/fixtures/baseline
  EXPECT: BASELINE SUBTRACTED
  EVIDENCE: automatic-evidence=v1; definition-sha256=b38fd245b0fa33769f4d52ac04dca7ea15167288aadea32e6f49868731a73ca8; exit=0; EXPECT=matched; output-sha256=7062713934f4f8a6ed5b34634bcdb99c4ae4cc3728d152ba4765f5d8b3c4a073; output-bytes=20; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G25: tools/pc/requirements.txt pins every package with == and covers every third-party import in tools/pc
  CHECK: node tools/gates/wp-037/check-requirements.mjs tools/pc
  EXPECT: REQUIREMENTS PINNED
  EVIDENCE: automatic-evidence=v1; definition-sha256=1260108435634e8dce37e8fa691c400664fc3997bb93a4e6ad6673708b95caa1; exit=0; EXPECT=matched; output-sha256=e03d1024f790777f9848ec60d152c5c91789cc462ec88fa4f684102fc91935d0; output-bytes=20; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G26: the Python tools are Windows-correct: no POSIX-only module or call, no hard-coded POSIX path, every text open names an encoding, no shebang reliance
  CHECK: node tools/gates/wp-037/check-windows-portable.mjs tools/pc
  EXPECT: WINDOWS PORTABLE
  EVIDENCE: automatic-evidence=v1; definition-sha256=11702082475129660440371569616ab21bd727e08dd4550c5b9f37c0b86673b4; exit=0; EXPECT=matched; output-sha256=65d930dfedb0f62ad9f5f850113f6681b8c224fe181c4d7a8b82a9c0e2bc367d; output-bytes=17; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G27: the same portability scan flags a fixture that uses os.fork, fcntl, a /tmp path and an open() without encoding (positive control for G26)
  CHECK: node tools/gates/wp-037/check-windows-portable.mjs tests/gates/WP-037/fixtures/posix-only --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=c68a715c9b0089f1da0b29b11775cd6fefb095e5d4924ef80a364d4bbf9e8e79; exit=0; EXPECT=matched; output-sha256=eca0bcd2305cc963a3639f4d701fbe1a309cb7d61e6a32ef15aa1f82c6b4fce6; output-bytes=16; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G28: tests/pc/travel-loop.md names six stops of the plan/03 §9.3 kinds (2 cities, 2 POIs, 1 orbit in a non-aligned system, 1 settlement edge), two wait places each with a local-to-universal ratio cell, the screenshot cadence and the measurement link to §3.6 test 10
  CHECK: node tools/gates/wp-037/check-travel-loop.mjs tests/pc/travel-loop.md
  EXPECT: TRAVEL LOOP OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=68886b6f03f50b979a8cc1a1171c41d2f6a9e9a1751060c4bb99170944b2638a; exit=0; EXPECT=matched; output-sha256=6d0bb32cf45507db8e74b26a61ced0dbf136f30b8f6019bb27f16d4cb7148e28; output-bytes=15; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries

- [x] G29: docs/parts/WP-037/matrix.md and regression.md are skeletons the orchestrator can merge: the matrix holds every F-69 save, compat, soak and audit save case, and the regression part holds the R-line columns and one R-E1 row per E1 line marked with the regression sign in plan/02 (snapshot)
  CHECK: node tools/gates/wp-037/check-doc-parts.mjs tests/gates/WP-037/plan02-e1-snapshot.md
  EXPECT: DOC PARTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=fc0c18d4ea277c16e120d49ced24ee395d7339960472ee7c57bbadd4ff9ab63a; exit=0; EXPECT=matched; output-sha256=4aa1795d85aa2a46398974f6c7788fa811a9fac05dc419a5288283077fc6ac9e; output-bytes=13; shell=/bin/sh; cwd=/home/user/wp-037/repo; path=5fd2dd24cc46/16 entries
