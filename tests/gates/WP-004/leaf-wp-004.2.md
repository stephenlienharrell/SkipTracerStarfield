# Gates: leaf-wp-004.2 WP-004 Create the plugin (bor: build, SF1Edit readback, Spriggit round trips, first PC unlazy, release listing)

OWNS: tests/gates/WP-004/leaf-wp-004.2.md, tests/gates/WP-004/evidence/**, tests/gates/WP-004/bor/first-use.md, tests/gates/WP-004/proto/SkTr_Proto_WP004.esm.sha256, plugin/SkipTracer/**, plugin/dump/SkipTracer.esm/**, plugin/SkipTracer.esm.sha256, plugin/harvest-manifest.json, tests/gates/WP-141/records/evidence/dotnet-test.json, docs/parts/WP-004/toolchain.md

Scope: on bor (E:\SkipTracerDev\repo, cmd.exe as WP-002 recorded, Python through .venv\Scripts\python.exe), the run of docs/parts/WP-004/bor-run.md: build the empty medium-master SkipTracer.esm and the throwaway SkTr_Proto_WP004.esm with the records generator, record their hashes, Spriggit round trip both (the empty plugin's export committed under plugin/SkipTracer/), read both back with SF1Edit (header gate, dump, the Spriggit-rebuilt copies too), compare the throwaway dumps record for record, run the first approved unlazy gate on bor, re-run the generator's .NET tests, and do the carried live-141.5 step 6 (release listing of a real tools\build.ps1 dev build). Each gate's description starts with its window class: "windowless" runs from a shell while Stephen uses the PC; "PC free" needs evidence from the SF1Edit window session, which runs only after Stephen says "PC free" (the CHECK itself only reads the evidence file). The throwaway plugin lives only on bor in its own MO2 mod SkTr-Proto-WP004, enabled in SkTr-dev only during X3/X4 (MASTER-PLAN section 1.1 rule 4); the repo keeps its specs, lock, hash and SF1Edit dumps. The WP-004 block is copied in tests/gates/WP-004/leaf-wp-004.1.md; this leaf owns the acceptance clauses that need bor (mapping in that ledger). B17 is the only manual gate.

- [x] B0: (windowless) this ledger passes strict lint with no error and no warning except the manual-gate warning of B17
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-004/leaf-wp-004.2.md --manual B17
  EXPECT: LEDGER LINT OK manual=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=acbf843154314726612ecd5e6647b07f10e6d767e777cf7281afe26c656efb79; exit=0; EXPECT=matched; output-sha256=955236fc6942146a3d7021742c91b255e69ea67ba9964a04629acb9a7d59a7bd; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B1: (windowless) acceptance "on bor, in the recorded shell, the vendored checker lints the WP-003 sample ledger (LINT OK)"
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict tests/gates/WP-003/sample/GATES.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=8eaee231a5ea0f8748025fc8ee728bff646e504f8eca4abe0796c7f590e11e1d; exit=0; EXPECT=matched; output-sha256=48630b7361dd44ee870917b12c3d19b9d7bdea738aaca16bb04d4cab83b772d2; output-bytes=8; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B2: (windowless) acceptance "runs one approved Node gate to ALL MET with --reverify (first PC use of unlazy)": the gate-check run of tests/gates/WP-004/bor/first-use.md re-executed every gate in cmd.exe, each passed, and it ended ALL MET (bor-run step A2)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs first-use tests/gates/WP-004/evidence/first-use-gate-check.txt --ledger tests/gates/WP-004/bor/first-use.md
  EXPECT: FIRST PC UNLAZY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=47b8bbe17499c29d3458691f86c714b1815fc0f06ac4d4910ad739761eeb2303; exit=0; EXPECT=matched; output-sha256=5dd86523e9886a1ff9b520dbf8929368b79a03f34bab192d6397e1cd8f39c16f; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B3: (windowless) the generator with the spec-declared masters change builds on the .NET 10 SDK and all its in-memory Mutagen round-trip tests pass, incl. DeclaredMastersAreWrittenWithNoRecords, bound to the current C# source hash (bor-run A1; re-meets leaf-wp-141.3 G10)
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs --evidence tests/gates/WP-141/records/evidence/dotnet-test.json --root tools/records
  EXPECT: RECORDS DOTNET TESTS PASSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=3b1d640a03de10caac37a0a7d1f4f08c93e3033d8546daad25916bf4fceca655; exit=0; EXPECT=matched; output-sha256=0187b1354333103db3b04b6cff43f6c1ccd2b43212eeb9811245dddc5dc7e17c; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B4: (windowless) acceptance "empty medium-master ESM": the generator build of plugin/records (frozen lock) planned, wrote, read back and verified the plan, converted to flags 0x401 and passed the header check with masters exactly Starfield.esm, SFBGS003.esm, record count equal to the lock (bor-run A3)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs build-log tests/gates/WP-004/evidence/build-empty.txt --lock plugin/records/formids.lock.json --esm SkipTracer.esm
  EXPECT: BUILD LOG OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=35e10d64e19be1a13261956991a4f45b19c12205b4079b6c681105b4e098e5c7; exit=0; EXPECT=matched; output-sha256=25367cad8214f497feec02b357d4176465d68019813964d76233de8ba78c9e0e; output-bytes=23; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B5: (windowless) acceptance "medium-master flag, masters exactly Starfield.esm + SFBGS003.esm, zero records overriding masters", independent of SF1Edit: the built SkipTracer.esm read by the Node record-header check (bor-run A3)
  CHECK: node tools/build/esm-check.mjs tools/records/out/wp004/SkipTracer.esm --masters Starfield.esm,SFBGS003.esm
  EXPECT: ESM HEADER OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=56b38c2e46551ea8637d2bc09be9b8225144276d7f0ee9f6fa15fdb7214c414c; exit=0; EXPECT=matched; output-sha256=9a5de1b906ff2421467fe303d28b428b77f69635999f410fca458032ac7399df; output-bytes=185; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B6: (windowless) Outputs "empty medium-master ESM ... the hashed ESM": the built SkipTracer.esm has the SHA-256 committed in plugin/SkipTracer.esm.sha256 and in plugin/harvest-manifest.json (the build input record tools/build.ps1 step 1 reads) (bor-run A3)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs esm-record tools/records/out/wp004/SkipTracer.esm --record plugin/SkipTracer.esm.sha256 --manifest plugin/harvest-manifest.json
  EXPECT: ESM RECORD OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=98c752f089e20052d9c0da13c4ef17608f698100a0bae3e6d38a939166a56076; exit=0; EXPECT=matched; output-sha256=6e4f3f29c9e677080349d23154183863c92f630c52198865e60510bb487c6d43; output-bytes=86; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B7: (PC free) acceptance "SF1Edit shows medium-master flag, masters exactly Starfield.esm + SFBGS003.esm (D214), zero records overriding masters": the SkTr_HeaderGate report of SkipTracer.esm written by SF1Edit passes the header gate (bor-run X1)
  CHECK: node tools/gates/wp-004/check-header.mjs tests/gates/WP-004/evidence/empty-headergate.txt --file SkipTracer.esm
  EXPECT: HEADER GATE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=fd5d6950e46d31a9e3a4bc6292f5f23bed4767510879de7d5c0c066170567104; exit=0; EXPECT=matched; output-sha256=a0fb45f953f5e9add07374971a1357dd294ade742ddd35664b3f5d0bf04a741c; output-bytes=30; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B8: (PC free) Outputs "plugin/dump/": the SF1Edit dump of SkipTracer.esm splits into the review copy with sorted lines, no version-control field and no load-order FormID (bor-run X1)
  CHECK: node tools/gates/wp-004/check-split.mjs tests/gates/WP-004/evidence/empty-dump.txt --file SkipTracer.esm
  EXPECT: SPLIT DUMP OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=1dc601bf4cc5fea6620bf6cbce8a37e9b382b0c370f59c2c9ee85d8bae18f6ca; exit=0; EXPECT=matched; output-sha256=760a7a828fca5859260098af4f3ada29ba2e44b2a6972a5952ba7269ef62a03c; output-bytes=64; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B9: (windowless) acceptance "Spriggit import of the export reproduces a byte-identical or record-identical plugin", Outputs "Spriggit export committed under plugin/SkipTracer/": export, import and re-export of the built SkipTracer.esm gave identical YAML trees and a plugin with the same records, the hash is the committed one, and plugin/SkipTracer/ holds the exported files (bor-run A4)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs spriggit tests/gates/WP-004/evidence/spriggit-empty.txt --record plugin/SkipTracer.esm.sha256 --export plugin/SkipTracer
  EXPECT: SPRIGGIT RESULT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=596368446c114579825600d4df4006bfe4fd3a30dd2881642d27ec910c5b6546; exit=0; EXPECT=matched; output-sha256=f25a15bbee4abdb8e9ff19968f63b031cf2f8fb0a626bb4dbb9e3b4048886c62; output-bytes=46; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B10: (windowless) the committed plugin/SkipTracer/ equals a fresh Spriggit export of the built plugin (bor-run A4, second run without --update)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs spriggit tests/gates/WP-004/evidence/spriggit-empty-compare.txt --record plugin/SkipTracer.esm.sha256 --expect-no-diff
  EXPECT: SPRIGGIT RESULT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=1a5d95c7349d3be2cdec6e9fa5e7de858e9081bbb0b0e9d61ad156eda9ad793b; exit=0; EXPECT=matched; output-sha256=f25a15bbee4abdb8e9ff19968f63b031cf2f8fb0a626bb4dbb9e3b4048886c62; output-bytes=46; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B11: (PC free) acceptance "the round-trip counts as passed only if SF1Edit reports no bad FormIDs on the Spriggit-imported medium plugin (Mutagen issue 756)": the SkTr_HeaderGate report of the Spriggit-rebuilt SkipTracer.esm passes the header gate, OUTOFRANGE=0 and HITME=0 included (bor-run X2)
  CHECK: node tools/gates/wp-004/check-header.mjs tests/gates/WP-004/evidence/empty-rt-headergate.txt --file SkipTracer.esm
  EXPECT: HEADER GATE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=6f03e751605fd83bb52869851779bc167eef85e25785ea643cb0d4f631fa8809; exit=0; EXPECT=matched; output-sha256=a0fb45f953f5e9add07374971a1357dd294ade742ddd35664b3f5d0bf04a741c; output-bytes=30; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B12: (windowless) acceptance "a throwaway plugin holding one record of every type": the generator build of the SkTr_Proto_WP004 specs (frozen lock) verified every planned record and converted to a medium master with both masters (bor-run A5)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs build-log tests/gates/WP-004/evidence/build-proto.txt --lock tests/gates/WP-004/proto/formids.lock.json --esm SkTr_Proto_WP004.esm
  EXPECT: BUILD LOG OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=dd7ffdf4094a57f307b767041696554b3b9f9072263b33f35714acdf22e93da7; exit=0; EXPECT=matched; output-sha256=c2828a30a5d758447e9bdb8f4cdd489b127acae70eb6844b3f73104865be8105; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B13: (windowless) the throwaway plugin survives Spriggit export, import and re-export (identical YAML trees, same records) and its hash is the committed one (bor-run A5, A6)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs spriggit tests/gates/WP-004/evidence/spriggit-proto.txt --record tests/gates/WP-004/proto/SkTr_Proto_WP004.esm.sha256
  EXPECT: SPRIGGIT RESULT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=0cfb46f5fc47b7957110def36b2886eaa2d26ed1f06c3721bd21ce28f3900e96; exit=0; EXPECT=matched; output-sha256=8f0520dfbc89b8c5c0cee8b9bea0e12d5346698abc659b8f53302ede6ba7ab84; output-bytes=48; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B14: (PC free) acceptance "survives export, import and re-export with the same SF1Edit text dump record for record" and "no bad FormIDs on the Spriggit-imported medium plugin": the SF1Edit dumps of the throwaway plugin and of its Spriggit-rebuilt copy match record for record, and the rebuilt copy has no out-of-range or invalid FormID (bor-run X3, X4)
  CHECK: node tools/gates/wp-004/roundtrip.mjs --original tests/gates/WP-004/evidence/proto-dump.txt --imported tests/gates/WP-004/evidence/proto-rt-dump.txt --file SkTr_Proto_WP004.esm --header tests/gates/WP-004/evidence/proto-rt-headergate.txt
  EXPECT: ROUNDTRIP MATCH
  EVIDENCE: automatic-evidence=v1; definition-sha256=6067f755489b859cd351329f70d200deceac249a9726617232225ca65ac65591; exit=0; EXPECT=matched; output-sha256=2e20cfc5aa331d0b3b2980710ca51eccd3d44a5cb2ecf64f0370e01b149d35df; output-bytes=654; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B15: (PC free) acceptance "zero records overriding masters" on real records: every record of the throwaway plugin dump is its own (bor-run X3)
  CHECK: node tools/gates/wp-004/check-no-overrides.mjs tests/gates/WP-004/evidence/proto-dump.txt --file SkTr_Proto_WP004.esm
  EXPECT: NO VANILLA OVERRIDES
  EVIDENCE: automatic-evidence=v1; definition-sha256=144f7d687148df57eadda7aace7cc0ba0287032802ad29f8d902ab0c58d9938e; exit=0; EXPECT=matched; output-sha256=065555470418d672dd20517ba035756b1ed6c862cced649d0161074a53fd7775; output-bytes=28; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=5bf3d3fde07a/16 entries

- [x] B16: (PC free) the SkTr_HeaderGate report of the throwaway plugin passes the header gate (medium, both masters, own IDs in range) (bor-run X3)
  CHECK: node tools/gates/wp-004/check-header.mjs tests/gates/WP-004/evidence/proto-headergate.txt --file SkTr_Proto_WP004.esm
  EXPECT: HEADER GATE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ee6fb09b13180184dfaf7ed93b88adc4c0f5a00db117a9d8bb90cd84dca1c625; exit=0; EXPECT=matched; output-sha256=a0fb45f953f5e9add07374971a1357dd294ade742ddd35664b3f5d0bf04a741c; output-bytes=30; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B17: (PC free) acceptance "the result picks the source of truth ... recorded in docs/toolchain.md with the failing types (manual: the orchestrator reads the compare report)": reviewer the orchestrator reads the round-trip report and the record list gaps and records the choice in the WP part of the toolchain doc
  EVIDENCE: manual-review: orchestrator 2026-12-10, docs/parts/WP-004/toolchain.md (Source of truth per record type)

- [x] B18: (windowless) carried live-141.5 step 6: a real tools\build.ps1 dev build of the generator-built SkipTracer.esm ends BUILD OK and its package listing holds SkipTracer.esm (bor-run A10, after X1)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs release tests/gates/WP-004/evidence/release-build.txt tests/gates/WP-004/evidence/release-listing.txt
  EXPECT: RELEASE BUILD OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ef83fc1a4f998fe7c14e663959293326d697c33420d6dd574648bdc906fdc646; exit=0; EXPECT=matched; output-sha256=1f9a5d7a5e40eb200d7e9349cf69cb0c94ec8bb760b975b9765a61f0b6a0efc2; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B19: (windowless) carried live-141.5 step 6: the release package listing holds no SkTr_Harness entry (the dev-only harness never ships)
  CHECK: node tools/gates/wp-141/check-harness.mjs --listing tests/gates/WP-004/evidence/release-listing.txt
  EXPECT: HARNESS DEV-ONLY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=4cf8d4470f707bd8368e5f5304d874ce28b1621bc12c8b384f27e732b5e880ef; exit=0; EXPECT=matched; output-sha256=14bdc0c622b1cc18b71209df3a8b640a2c0d4b2b6096a141d5d17ecb936afaf0; output-bytes=20; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B20: (windowless) no file the bor session commits for WP-004 holds the banned word, a Windows user folder other than the redacted one, a Steam ID or an e-mail address
  CHECK: node tools/gates/wp-004/check-hygiene.mjs --paths tests/gates/WP-004/evidence,plugin/SkipTracer,plugin/dump/SkipTracer.esm,plugin/SkipTracer.esm.sha256,plugin/harvest-manifest.json,tests/gates/WP-004/proto
  EXPECT: WP004 HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=85eaa9eea13ee75f494375709ec13587325b5d2653b5cd512ee59bf6cdc23770; exit=0; EXPECT=matched; output-sha256=8bf1db022f639ba3449d8058b3fceee6f2b83b946c5ae0b41e96c0bef5df53e9; output-bytes=26; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries
