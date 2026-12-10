# Gates: leaf-wp-004.2 WP-004 Create the plugin (bor: build, SF1Edit readback, Spriggit round trips, first PC unlazy, release listing)

OWNS: tests/gates/WP-004/leaf-wp-004.2.md, tests/gates/WP-004/evidence/**, tests/gates/WP-004/bor/first-use.md, tests/gates/WP-004/proto/SkTr_Proto_WP004.esm.sha256, plugin/SkipTracer/**, plugin/dump/SkipTracer.esm/**, plugin/SkipTracer.esm.sha256, plugin/harvest-manifest.json, tests/gates/WP-141/records/evidence/dotnet-test.json, docs/parts/WP-004/toolchain.md

Scope: on bor (E:\SkipTracerDev\repo, cmd.exe as WP-002 recorded, Python through .venv\Scripts\python.exe), the run of docs/parts/WP-004/bor-run.md: build the empty medium-master SkipTracer.esm and the throwaway SkTr_Proto_WP004.esm with the records generator, record their hashes, Spriggit round trip both (the empty plugin's export committed under plugin/SkipTracer/), read both back with SF1Edit (header gate, dump, the Spriggit-rebuilt copies too), compare the throwaway dumps record for record, run the first approved unlazy gate on bor, re-run the generator's .NET tests, and do the carried live-141.5 step 6 (release listing of a real tools\build.ps1 dev build). Each gate's description starts with its window class: "windowless" runs from a shell while Stephen uses the PC; "PC free" needs evidence from the SF1Edit window session, which runs only after Stephen says "PC free" (the CHECK itself only reads the evidence file). The throwaway plugin lives only on bor in its own MO2 mod SkTr-Proto-WP004, enabled in SkTr-dev only during X3/X4 (MASTER-PLAN section 1.1 rule 4); the repo keeps its specs, lock, hash and SF1Edit dumps. The WP-004 block is copied in tests/gates/WP-004/leaf-wp-004.1.md; this leaf owns the acceptance clauses that need bor (mapping in that ledger). B17 is the only manual gate.

- [ ] B0: (windowless) this ledger passes strict lint with no error and no warning except the manual-gate warning of B17
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-004/leaf-wp-004.2.md --manual B17
  EXPECT: LEDGER LINT OK manual=1
  EVIDENCE: pending

- [ ] B1: (windowless) acceptance "on bor, in the recorded shell, the vendored checker lints the WP-003 sample ledger (LINT OK)"
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict tests/gates/WP-003/sample/GATES.md
  EXPECT: LINT OK
  EVIDENCE: pending

- [ ] B2: (windowless) acceptance "runs one approved Node gate to ALL MET with --reverify (first PC use of unlazy)": the gate-check run of tests/gates/WP-004/bor/first-use.md re-executed every gate in cmd.exe, each passed, and it ended ALL MET (bor-run step A2)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs first-use tests/gates/WP-004/evidence/first-use-gate-check.txt --ledger tests/gates/WP-004/bor/first-use.md
  EXPECT: FIRST PC UNLAZY OK
  EVIDENCE: pending

- [ ] B3: (windowless) the generator with the spec-declared masters change builds on the .NET 10 SDK and all its in-memory Mutagen round-trip tests pass, incl. DeclaredMastersAreWrittenWithNoRecords, bound to the current C# source hash (bor-run A1; re-meets leaf-wp-141.3 G10)
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs --evidence tests/gates/WP-141/records/evidence/dotnet-test.json --root tools/records
  EXPECT: RECORDS DOTNET TESTS PASSED
  EVIDENCE: pending

- [ ] B4: (windowless) acceptance "empty medium-master ESM": the generator build of plugin/records (frozen lock) planned, wrote, read back and verified the plan, converted to flags 0x401 and passed the header check with masters exactly Starfield.esm, SFBGS003.esm, record count equal to the lock (bor-run A3)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs build-log tests/gates/WP-004/evidence/build-empty.txt --lock plugin/records/formids.lock.json --esm SkipTracer.esm
  EXPECT: BUILD LOG OK
  EVIDENCE: pending

- [ ] B5: (windowless) acceptance "medium-master flag, masters exactly Starfield.esm + SFBGS003.esm, zero records overriding masters", independent of SF1Edit: the built SkipTracer.esm read by the Node record-header check (bor-run A3)
  CHECK: node tools/build/esm-check.mjs tools/records/out/wp004/SkipTracer.esm --masters Starfield.esm,SFBGS003.esm
  EXPECT: ESM HEADER OK
  EVIDENCE: pending

- [ ] B6: (windowless) Outputs "empty medium-master ESM ... the hashed ESM": the built SkipTracer.esm has the SHA-256 committed in plugin/SkipTracer.esm.sha256 and in plugin/harvest-manifest.json (the build input record tools/build.ps1 step 1 reads) (bor-run A3)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs esm-record tools/records/out/wp004/SkipTracer.esm --record plugin/SkipTracer.esm.sha256 --manifest plugin/harvest-manifest.json
  EXPECT: ESM RECORD OK
  EVIDENCE: pending

- [ ] B7: (PC free) acceptance "SF1Edit shows medium-master flag, masters exactly Starfield.esm + SFBGS003.esm (D214), zero records overriding masters": the SkTr_HeaderGate report of SkipTracer.esm written by SF1Edit passes the header gate (bor-run X1)
  CHECK: node tools/gates/wp-004/check-header.mjs tests/gates/WP-004/evidence/empty-headergate.txt --file SkipTracer.esm
  EXPECT: HEADER GATE OK
  EVIDENCE: pending

- [ ] B8: (PC free) Outputs "plugin/dump/": the SF1Edit dump of SkipTracer.esm splits into the review copy with sorted lines, no version-control field and no load-order FormID (bor-run X1)
  CHECK: node tools/gates/wp-004/check-split.mjs tests/gates/WP-004/evidence/empty-dump.txt --file SkipTracer.esm
  EXPECT: SPLIT DUMP OK
  EVIDENCE: pending

- [ ] B9: (windowless) acceptance "Spriggit import of the export reproduces a byte-identical or record-identical plugin", Outputs "Spriggit export committed under plugin/SkipTracer/": export, import and re-export of the built SkipTracer.esm gave identical YAML trees and a plugin with the same records, the hash is the committed one, and plugin/SkipTracer/ holds the exported files (bor-run A4)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs spriggit tests/gates/WP-004/evidence/spriggit-empty.txt --record plugin/SkipTracer.esm.sha256 --export plugin/SkipTracer
  EXPECT: SPRIGGIT RESULT OK
  EVIDENCE: pending

- [ ] B10: (windowless) the committed plugin/SkipTracer/ equals a fresh Spriggit export of the built plugin (bor-run A4, second run without --update)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs spriggit tests/gates/WP-004/evidence/spriggit-empty-compare.txt --record plugin/SkipTracer.esm.sha256 --expect-no-diff
  EXPECT: SPRIGGIT RESULT OK
  EVIDENCE: pending

- [ ] B11: (PC free) acceptance "the round-trip counts as passed only if SF1Edit reports no bad FormIDs on the Spriggit-imported medium plugin (Mutagen issue 756)": the SkTr_HeaderGate report of the Spriggit-rebuilt SkipTracer.esm passes the header gate, OUTOFRANGE=0 and HITME=0 included (bor-run X2)
  CHECK: node tools/gates/wp-004/check-header.mjs tests/gates/WP-004/evidence/empty-rt-headergate.txt --file SkipTracer.esm
  EXPECT: HEADER GATE OK
  EVIDENCE: pending

- [ ] B12: (windowless) acceptance "a throwaway plugin holding one record of every type": the generator build of the SkTr_Proto_WP004 specs (frozen lock) verified every planned record and converted to a medium master with both masters (bor-run A5)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs build-log tests/gates/WP-004/evidence/build-proto.txt --lock tests/gates/WP-004/proto/formids.lock.json --esm SkTr_Proto_WP004.esm
  EXPECT: BUILD LOG OK
  EVIDENCE: pending

- [ ] B13: (windowless) the throwaway plugin survives Spriggit export, import and re-export (identical YAML trees, same records) and its hash is the committed one (bor-run A5, A6)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs spriggit tests/gates/WP-004/evidence/spriggit-proto.txt --record tests/gates/WP-004/proto/SkTr_Proto_WP004.esm.sha256
  EXPECT: SPRIGGIT RESULT OK
  EVIDENCE: pending

- [ ] B14: (PC free) acceptance "survives export, import and re-export with the same SF1Edit text dump record for record" and "no bad FormIDs on the Spriggit-imported medium plugin": the SF1Edit dumps of the throwaway plugin and of its Spriggit-rebuilt copy match record for record, and the rebuilt copy has no out-of-range or invalid FormID (bor-run X3, X4)
  CHECK: node tools/gates/wp-004/roundtrip.mjs --original tests/gates/WP-004/evidence/proto-dump.txt --imported tests/gates/WP-004/evidence/proto-rt-dump.txt --file SkTr_Proto_WP004.esm --header tests/gates/WP-004/evidence/proto-rt-headergate.txt
  EXPECT: ROUNDTRIP MATCH
  EVIDENCE: pending

- [ ] B15: (PC free) acceptance "zero records overriding masters" on real records: every record of the throwaway plugin dump is its own (bor-run X3)
  CHECK: node tools/gates/wp-004/check-no-overrides.mjs tests/gates/WP-004/evidence/proto-dump.txt --file SkTr_Proto_WP004.esm
  EXPECT: NO VANILLA OVERRIDES
  EVIDENCE: pending

- [ ] B16: (PC free) the SkTr_HeaderGate report of the throwaway plugin passes the header gate (medium, both masters, own IDs in range) (bor-run X3)
  CHECK: node tools/gates/wp-004/check-header.mjs tests/gates/WP-004/evidence/proto-headergate.txt --file SkTr_Proto_WP004.esm
  EXPECT: HEADER GATE OK
  EVIDENCE: pending

- [ ] B17: (PC free) acceptance "the result picks the source of truth ... recorded in docs/toolchain.md with the failing types (manual: the orchestrator reads the compare report)": reviewer the orchestrator reads the round-trip report and the record list gaps and records the choice in the WP part of the toolchain doc
  EVIDENCE: pending

- [ ] B18: (windowless) carried live-141.5 step 6: a real tools\build.ps1 dev build of the generator-built SkipTracer.esm ends BUILD OK and its package listing holds SkipTracer.esm (bor-run A10, after X1)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs release tests/gates/WP-004/evidence/release-build.txt tests/gates/WP-004/evidence/release-listing.txt
  EXPECT: RELEASE BUILD OK
  EVIDENCE: pending

- [ ] B19: (windowless) carried live-141.5 step 6: the release package listing holds no SkTr_Harness entry (the dev-only harness never ships)
  CHECK: node tools/gates/wp-141/check-harness.mjs --listing tests/gates/WP-004/evidence/release-listing.txt
  EXPECT: HARNESS DEV-ONLY OK
  EVIDENCE: pending

- [ ] B20: (windowless) no file the bor session commits for WP-004 holds the banned word, a Windows user folder other than the redacted one, a Steam ID or an e-mail address
  CHECK: node tools/gates/wp-004/check-hygiene.mjs --paths tests/gates/WP-004/evidence,plugin/SkipTracer,plugin/dump/SkipTracer.esm,plugin/SkipTracer.esm.sha256,plugin/harvest-manifest.json,tests/gates/WP-004/proto
  EXPECT: WP004 HYGIENE OK
  EVIDENCE: pending
