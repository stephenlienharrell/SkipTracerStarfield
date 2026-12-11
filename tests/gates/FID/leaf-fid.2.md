# Gates: leaf-fid.2 FID medium FormID encoding (bor: C# tests, rebuild, SF1Edit, in game)

OWNS: tests/gates/FID/leaf-fid.2.md, tests/gates/FID/evidence/**, plugin/SkipTracer.esm.sha256, plugin/harvest-manifest.json, tests/gates/WP-141/records/evidence/dotnet-test.json

Scope: the PC half of FID. leaf-fid.1 (cloud) changed the build so the shipped SkipTracer.esm (a medium master with masters Starfield.esm [full] and SFBGS003.esm [medium]) writes its own records as FD01xxxx, the form the Creation Kit and SF1Edit use, instead of 01xxxxxx (SF1Edit "HITME"); the reasons and sources are docs/parts/FID/research.md. This leaf runs it on bor: the C# tests (Mutagen cannot be restored in the cloud), the rebuild, the Node header check with the old 01 file as positive control, SF1Edit, and the game. Runbook: docs/parts/FID/bor-run.md; every gate names its step. (windowless) gates may run while Stephen uses the PC; (PC free) gates only after he says "PC free". B10 is optional and manual: mark it not run unless P4 ran.

- [x] B0: (windowless) this ledger passes strict lint with no error and no warning except the manual-gate warning of B10
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/FID/leaf-fid.2.md --manual B10
  EXPECT: LEDGER LINT OK manual=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=d122e5d405065a2269a7a8aa18a8bffc51d34831997e938010fa7c43fdb029b7; exit=0; EXPECT=matched; output-sha256=955236fc6942146a3d7021742c91b255e69ea67ba9964a04629acb9a7d59a7bd; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B1: (windowless) the C# xunit suite, MediumEncodingTests included, passed on bor against the current C# source (bor-run W1)
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs
  EXPECT: RECORDS DOTNET TESTS PASSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=f0572880fff060e31d039759df1ccad1768e671f3f1d9963373fbb4647e27b48; exit=0; EXPECT=matched; output-sha256=0187b1354333103db3b04b6cff43f6c1ccd2b43212eeb9811245dddc5dc7e17c; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B2: (windowless) the frozen rebuild wrote the .esp, verified it, re-encoded it to the .esm with own records FD01xxxx and only flags and own FormIDs changed, read the .esm back equal to the plan, and passed the header check (bor-run W2)
  CHECK: node tools/gates/fid/check-bor-evidence.mjs build tests/gates/FID/evidence/build.txt
  EXPECT: BUILD FID OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=09e83f4bbebb14854c42320753baf7a924ae37c23554555be12b3d2432fe0304; exit=0; EXPECT=matched; output-sha256=6f3f9145233427c76744bdcacd788dd1a144ec3bb370f0fb65ee0f32d2de4d11; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B3: (windowless) the independent Node header check reads the rebuilt plugin as a medium master with masters exactly Starfield.esm, SFBGS003.esm and every record own FD01 (bor-run W3)
  CHECK: node tools/gates/fid/check-bor-evidence.mjs esmcheck tests/gates/FID/evidence/esm-check.txt
  EXPECT: ESMCHECK FID OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=9ff9c287e6d5d6795ae18f03ffd42acd0ed112082331aef1228fa4f0cc6e43a4; exit=0; EXPECT=matched; output-sha256=311fe3778048201dbd0fb080b79178c49d71290199b1081fae20b1845165e83a; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B4: (windowless) positive control for B3: the same check on the WP-005 plugin built the old way (own 01xxxxxx) flags every record as HITME full index 01 (bor-run W3)
  CHECK: node tools/gates/fid/check-bor-evidence.mjs old01 tests/gates/FID/evidence/esm-check-old01.txt
  EXPECT: OLD01 FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=7cc71173ff7010b92b8b9751df76b387ef36024562f9a88c62150c7f0cd52a14; exit=0; EXPECT=matched; output-sha256=b6416c28bf7cef29fe3d074e565deaa6c69ffff4db0d3aa4f44c415e9b853e74; output-bytes=25; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B5: (windowless) the Spriggit export of the rebuilt plugin equals the committed tree, comparing own records by owner and object ID (bor-run W4)
  CHECK: node tools/gates/fid/check-bor-evidence.mjs spriggit tests/gates/FID/evidence/spriggit.txt
  EXPECT: SPRIGGIT FID OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=88d1885b1939e218a410f0deb6c0e03bff7d617d43861e40921ede1ac833957e; exit=0; EXPECT=matched; output-sha256=2b61000366390c1ec3f832874caa4397d70eedbfd3b4e7026fa6f015998a9365; output-bytes=16; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B6: (PC free) SF1Edit reports SkipTracer.esm as medium with HITME=0, ERRORS=0, OUTOFRANGE=0 and the lock's record count (bor-run P1)
  CHECK: node tools/gates/fid/check-bor-evidence.mjs report tests/gates/FID/evidence/sktr-report.txt
  EXPECT: REPORT FID OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=264d6ef311c5934a8e4554136daac305b45b04b441e17286ed04bfccfa09ffde; exit=0; EXPECT=matched; output-sha256=aab5854db4f52bf5e87840384618f1c39ac02da09e4eeb5a5a33e184214390fc; output-bytes=14; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B7: (PC free) the SF1Edit header gate passes on the rebuilt plugin (bor-run P1)
  CHECK: node tools/gates/wp-004/check-header.mjs tests/gates/FID/evidence/headergate.txt
  EXPECT: HEADER GATE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=6e988030a267f607dd74e83ce615133d0ab565047d8aadae0c06399ba074119b; exit=0; EXPECT=matched; output-sha256=a0fb45f953f5e9add07374971a1357dd294ade742ddd35664b3f5d0bf04a741c; output-bytes=30; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B8: (PC free) in game, the WP-005 scratch session with the FD01 plugin reached every core form by GetFormFromFile and finished with fail=0 (bor-run P2)
  CHECK: node tools/gates/wp-005/check-sessions.mjs --evidence tests/gates/FID/evidence --sessions scratch --mode scratch:FIRST
  EXPECT: SESSIONS OK scratch
  EVIDENCE: automatic-evidence=v1; definition-sha256=39e8714d666c42f99db04a0564183c8dfe957f66cb3af62ff6133c6ad5e06760; exit=0; EXPECT=matched; output-sha256=a4003782313252f27ce525035ad8818dc41630490055ac53178a465add883c25; output-bytes=20; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B9: (PC free) in game, a save made with the old 01 plugin loads with the FD01 plugin and Core's state carries over (CHECK mode, fail=0) (bor-run P3)
  CHECK: node tools/gates/wp-005/check-sessions.mjs --evidence tests/gates/FID/evidence --sessions reload1 --mode reload1:CHECK
  EXPECT: SESSIONS OK reload1
  EVIDENCE: automatic-evidence=v1; definition-sha256=478b42bfdb2ff85feb2c4b787aa4e2a57d21dd816770cec0693cf16fc27569e5; exit=0; EXPECT=matched; output-sha256=b88aea6fa3e8b4cd88947f22b7927aa04def447ec4a7dced06d01fcf3ac2a15c; output-bytes=20; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [ ] B10: (PC free, optional) the records harness on the examples plugin rebuilt with the new encoding: every GetFormFromFile lookup, the stage and the fragment PASS (bor-run, optional step); reviewer: the orchestrator reads the harness log the optional step writes
  EVIDENCE: manual: P4 ran on bor 2026-12-11 02:07Z (exit 0, self quit, ContentCatalog restored): tests/gates/FID/evidence/h5/SkTr_Harness.user.log has 18 SKTR|Records|<id>|PASS (000800-000811, all FD08xxxx), stage10|PASS, fragment10|PASS (tuning 42), npc3d/npcbase/npcrace/npcfaction PASS, DONE pass=25 fail=0; awaiting the orchestrator's review
