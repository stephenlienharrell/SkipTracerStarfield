# Gates: leaf-fid.2 FID medium FormID encoding (bor: C# tests, rebuild, SF1Edit, in game)

OWNS: tests/gates/FID/leaf-fid.2.md, tests/gates/FID/evidence/**, plugin/SkipTracer.esm.sha256, plugin/harvest-manifest.json, tests/gates/WP-141/records/evidence/dotnet-test.json

Scope: the PC half of FID. leaf-fid.1 (cloud) changed the build so the shipped SkipTracer.esm (a medium master with masters Starfield.esm [full] and SFBGS003.esm [medium]) writes its own records as FD01xxxx, the form the Creation Kit and SF1Edit use, instead of 01xxxxxx (SF1Edit "HITME"); the reasons and sources are docs/parts/FID/research.md. This leaf runs it on bor: the C# tests (Mutagen cannot be restored in the cloud), the rebuild, the Node header check with the old 01 file as positive control, SF1Edit, and the game. Runbook: docs/parts/FID/bor-run.md; every gate names its step. (windowless) gates may run while Stephen uses the PC; (PC free) gates only after he says "PC free". B10 is optional and manual: mark it not run unless P4 ran.

- [ ] B0: (windowless) this ledger passes strict lint with no error and no warning except the manual-gate warning of B10
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/FID/leaf-fid.2.md --manual B10
  EXPECT: LEDGER LINT OK manual=1

- [ ] B1: (windowless) the C# xunit suite, MediumEncodingTests included, passed on bor against the current C# source (bor-run W1)
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs
  EXPECT: RECORDS DOTNET TESTS PASSED

- [ ] B2: (windowless) the frozen rebuild wrote the .esp, verified it, re-encoded it to the .esm with own records FD01xxxx and only flags and own FormIDs changed, read the .esm back equal to the plan, and passed the header check (bor-run W2)
  CHECK: node tools/gates/fid/check-bor-evidence.mjs build tests/gates/FID/evidence/build.txt
  EXPECT: BUILD FID OK

- [ ] B3: (windowless) the independent Node header check reads the rebuilt plugin as a medium master with masters exactly Starfield.esm, SFBGS003.esm and every record own FD01 (bor-run W3)
  CHECK: node tools/gates/fid/check-bor-evidence.mjs esmcheck tests/gates/FID/evidence/esm-check.txt
  EXPECT: ESMCHECK FID OK

- [ ] B4: (windowless) positive control for B3: the same check on the WP-005 plugin built the old way (own 01xxxxxx) flags every record as HITME full index 01 (bor-run W3)
  CHECK: node tools/gates/fid/check-bor-evidence.mjs old01 tests/gates/FID/evidence/esm-check-old01.txt
  EXPECT: OLD01 FLAGGED

- [ ] B5: (windowless) the Spriggit export of the rebuilt plugin equals the committed tree, comparing own records by owner and object ID (bor-run W4)
  CHECK: node tools/gates/fid/check-bor-evidence.mjs spriggit tests/gates/FID/evidence/spriggit.txt
  EXPECT: SPRIGGIT FID OK

- [ ] B6: (PC free) SF1Edit reports SkipTracer.esm as medium with HITME=0, ERRORS=0, OUTOFRANGE=0 and the lock's record count (bor-run P1)
  CHECK: node tools/gates/fid/check-bor-evidence.mjs report tests/gates/FID/evidence/sktr-report.txt
  EXPECT: REPORT FID OK

- [ ] B7: (PC free) the SF1Edit header gate passes on the rebuilt plugin (bor-run P1)
  CHECK: node tools/gates/wp-004/check-header.mjs tests/gates/FID/evidence/headergate.txt
  EXPECT: HEADER GATE OK

- [ ] B8: (PC free) in game, the WP-005 scratch session with the FD01 plugin reached every core form by GetFormFromFile and finished with fail=0 (bor-run P2)
  CHECK: node tools/gates/wp-005/check-sessions.mjs --evidence tests/gates/FID/evidence --sessions scratch --mode scratch:FIRST
  EXPECT: SESSIONS OK scratch

- [ ] B9: (PC free) in game, a save made with the old 01 plugin loads with the FD01 plugin and Core's state carries over (CHECK mode, fail=0) (bor-run P3)
  CHECK: node tools/gates/wp-005/check-sessions.mjs --evidence tests/gates/FID/evidence --sessions reload1 --mode reload1:CHECK
  EXPECT: SESSIONS OK reload1

- [ ] B10: (PC free, optional) the records harness on the examples plugin rebuilt with the new encoding: every GetFormFromFile lookup, the stage and the fragment PASS (bor-run, optional step); reviewer: the orchestrator reads the harness log the optional step writes
  EVIDENCE: manual: not run yet
