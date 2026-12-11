# Gates: leaf-fid.1 FID medium FormID encoding (cloud: research, re-encoding build step, checkers, tests, runbook)

OWNS: tests/gates/FID/leaf-fid.1.md, tests/gates/FID/leaf-fid.2.md, docs/parts/FID/**, tools/gates/fid/**, tools/records/SkTrRecords/MediumEncoding.cs, tools/records/SkTrRecords.Tests/MediumEncodingTests.cs, tools/records/tests/test_fid.py, tools/records/tests/fake_dotnet.py

Scope: how a medium-flagged SkipTracer.esm (masters Starfield.esm full, SFBGS003.esm medium) encodes its own FormIDs. The generator shipped 01xxxxxx (Mutagen 0.54.4 puts plugins it does not know in the full list), which SF1Edit flags as HITME; the Creation Kit writes FD01xxxx. Decision and sources: docs/parts/FID/research.md. The build now keeps the plain .esp as the work file and writes the shipped .esm with Mutagen itself (the plugin registered in Mutagen's medium list by reflection, tools/records/SkTrRecords/MediumEncoding.cs), then checks byte by byte that only the flags and own FormIDs changed (tools/records/recordslib/esp.py check_reencode). Shared files changed under this decision, each kept met by the gate named: tools/build/esm.mjs and tools/gates/wp-007/check-esm.mjs (G1), tools/gates/wp-005/check-own-index.mjs and tests/gates/WP-005/leaf-wp-005.1.md G15/G34 (G2, G8), tools/records/SkTrRecords/Program.cs and SkTrRecords.Tests/RoundTripTests.cs (G3), tools/pc/xedit/SkTr_Report.pas, tools/xedit/SkTr_HeaderGate.pas and docs/parts/WP-004/xedit-api.md (G4, G13), tools/records/sktr_records.py, recordslib/esp.py, verify.py, spriggit.py and tests/fake_spriggit.py (G5, G8, G9), tools/gates/wp-141/records/check-convert.mjs (G12), tools/gates/wp-004/check-bor-evidence.mjs build-log (G14), tools/build/esm-check.mjs (taken as is from wp-007-build, G1). The C# cannot build in the cloud (the .NET SDK hosts are refused), so G3 proves the tests are written and wired, and leaf-fid.2 B1 runs them on bor; SF1Edit and the game are leaf-fid.2 too.

- [x] G0: this ledger passes strict lint with no error and no warning (every gate here is runnable)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/FID/leaf-fid.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=7befa0b0c8993b5ba57b22c7ee9522db581d42c9af094adddd3a1dd4fcd262d3; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/wt-fid; path=0f09c1f0225a/16 entries

- [x] G1: the Node header checker uses the per-style rule (own = FD01 in this medium plugin, full refs below the full count, medium refs FD below the medium count) and flags own records under 01, 02, FD02, FE and over-range IDs on every record, a companion plugin's own FD02, and the old 01 file through the esm-check CLI
  CHECK: node tools/gates/wp-007/check-esm.mjs
  EXPECT: ESM CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ed9811ea501febae9a95f380ab38c4308ef6e29c4adcd452e53bccd46bd1d29c; exit=0; EXPECT=matched; output-sha256=d250fa3c323edf2c80bb806157598f932a3f85adabe376806be3a11c3a225afa; output-bytes=848; shell=/bin/sh; cwd=/home/user/wt-fid; path=0f09c1f0225a/16 entries

- [x] G2: the 28 records of the first bor build rebuilt under FD01 pass the header check in both forms, and every one is flagged under 01, 02, FD02, 00 and FD00
  CHECK: node tools/gates/wp-005/check-own-index.mjs
  EXPECT: OWN INDEX OK records=28 own=28 index=FD01
  EVIDENCE: automatic-evidence=v1; definition-sha256=9d23ddefcb9ae1c3eb4704e3bd77a0484369c1e95c2375bf6aead4e616b1866f; exit=0; EXPECT=matched; output-sha256=5ca55ac3d74be52b7e4b164ec8a54c6196303c3d57fa0fe9498a88cd470cb316; output-bytes=395; shell=/bin/sh; cwd=/home/user/wt-fid; path=0f09c1f0225a/16 entries

- [x] G3: the C# esm command registers the plugin in Mutagen's medium list before writing, writes with NoModKeySync on both branches, reads the pinned Mutagen field, and MediumEncodingTests holds its nine facts; controls (Register after BeginWrite, no Register, one branch without NoModKeySync, a wrong field name, unpinned Mutagen, a fact missing) are each flagged
  CHECK: node tools/gates/fid/check-cs.mjs
  EXPECT: CS FID OK facts=9
  EVIDENCE: automatic-evidence=v1; definition-sha256=4bc1c131acdb1c160ed316d186fd4f7e39bbc641ad308c79dd86636de843a6d4; exit=0; EXPECT=matched; output-sha256=10c8c335d72e8f6217b5fc341f062c47430819c5498e63a399351ac8e45f1418; output-bytes=234; shell=/bin/sh; cwd=/home/user/wt-fid; path=0f09c1f0225a/16 entries

- [x] G4: the SF1Edit report and header gate count HITME with FixedFormID and take the object ID of an FD FormID from the low 16 bits; FixedFormID is documented in the xEdit API notes; controls (the old HITME rule, FixedFormID undocumented) are flagged
  CHECK: node tools/gates/fid/check-xedit.mjs
  EXPECT: XEDIT FID OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=fb227a4e2a63db36bee27cfe9deb8d49ab45fc3c82a7b513cf43b4df4afdd04e; exit=0; EXPECT=matched; output-sha256=6c93a69a88fcf1879d206a1f5820536c6aa45ab4c8044c95af6bbd31a9385bbb; output-bytes=166; shell=/bin/sh; cwd=/home/user/wt-fid; path=0f09c1f0225a/16 entries

- [x] G5: the build pipeline runs write, dump, verify, esm, check_reencode, dump and verify of the .esm, header, in that order, and its controls (the flag-only convert in the build, no .esm dump, the esm step without the check, convert without its refusal of plugins with records) are each flagged
  CHECK: node tools/gates/fid/check-pipeline.mjs
  EXPECT: PIPELINE FID OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=7942e47f1a2d073587c4a343acf31d8cd0c4f663618b69eb2cf4c7e771c9d3f2; exit=0; EXPECT=matched; output-sha256=501f11f49c2639ae437a2ed0f80acb7291fe846b57f6402dd44d9154c607fce8; output-bytes=174; shell=/bin/sh; cwd=/home/user/wt-fid; path=0f09c1f0225a/16 entries

- [x] G6: research.md gives the decision, seven findings with evidence levels, the source links and the limits; bor-run.md marks Part W windowless and Part P PC free with minutes, names only scripts that exist and every B gate of leaf-fid.2
  CHECK: node tools/gates/fid/check-docs.mjs
  EXPECT: DOCS FID OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=a48a42045d4ba1a041d08ac8c792f91e37084f7ba7fadf829878b720c5b5955f; exit=0; EXPECT=matched; output-sha256=ffadc30df0846095f625663bdeebf6437924fcf378c6c16473b506c24811b121; output-bytes=153; shell=/bin/sh; cwd=/home/user/wt-fid; path=0f09c1f0225a/16 entries

- [x] G7: each leaf-fid.2 evidence check fails on a built-in bad text for its own reason
  CHECK: node tools/gates/fid/check-bor-evidence.mjs --controls
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=ba0ca81e76787e8b7f52d5c4c4d341eee6e4fbeeb647c59cff4b3209ef994a07; exit=0; EXPECT=matched; output-sha256=eca0bcd2305cc963a3639f4d701fbe1a309cb7d61e6a32ef15aa1f82c6b4fce6; output-bytes=16; shell=/bin/sh; cwd=/home/user/wt-fid; path=0f09c1f0225a/16 entries

- [x] G8: the Python suites stay green with the re-encoding tests: tools/records, tools/pc and the WP-005 run driver
  CHECK: node tools/gates/wp-005/run-py-tests.mjs
  EXPECT: PY TESTS OK records=130 pc=118 wp005=17
  EVIDENCE: automatic-evidence=v1; definition-sha256=6ee18748bde71e702db548e33849250fec3c0a6792c5a33412e0c4d032db88b3; exit=0; EXPECT=matched; output-sha256=f373c953049680959a809e1a1852eed6dc25846ae29eca5af1fc595645a790f7; output-bytes=40; shell=/bin/sh; cwd=/home/user/wt-fid; path=0f09c1f0225a/16 entries

- [x] G9: the tools/records suite (with test_fid) passes with at least 130 tests
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tools/records/tests --min 130
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ee4d0aff7d4cc8ad2de15a502106344cca086241afd12b4609293f8349942aad; exit=0; EXPECT=matched; output-sha256=5acce0019924abf1cd6353433cb9f9906fa679d53c73ddfb70680a7641145abd; output-bytes=28; shell=/bin/sh; cwd=/home/user/wt-fid; path=0f09c1f0225a/16 entries

- [x] G10: no file this leaf wrote or changed holds the banned word
  CHECK: node tools/gates/wp-005/check-banned-word.mjs --paths docs/parts/FID,tools/gates/fid,tests/gates/FID,tools/build,tools/records/SkTrRecords,tools/records/SkTrRecords.Tests,tools/records/recordslib/esp.py,tools/records/recordslib/verify.py,tools/records/recordslib/spriggit.py,tools/records/sktr_records.py,tools/records/tests/test_fid.py,tools/records/tests/fake_dotnet.py,tools/records/tests/fake_spriggit.py,tools/records/README.md,tools/gates/wp-005/check-own-index.mjs,tools/gates/wp-007/check-esm.mjs,tools/pc/xedit/SkTr_Report.pas,tools/xedit/SkTr_HeaderGate.pas,docs/parts/WP-004/xedit-api.md,tools/gates/wp-004/check-bor-evidence.mjs,tools/gates/wp-141/records/check-convert.mjs,tests/gates/WP-005/leaf-wp-005.1.md
  EXPECT: BANNED WORD ABSENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=e62968efd43e32cbd7a6b5cd1c31965e05703d26b5bfa50b82f8742b8579a560; exit=0; EXPECT=matched; output-sha256=333e60fece4f0d287f0c1f56f99530e5bd492b7362b8ce6b7709c1b16090aeae; output-bytes=37; shell=/bin/sh; cwd=/home/user/wt-fid; path=0f09c1f0225a/16 entries

- [x] G11: positive control for G10: a temp file holding the word is flagged and a clean one is not
  CHECK: node tools/gates/wp-005/check-banned-word.mjs --control
  EXPECT: CONTROL FLAGGED BANNED WORD
  EVIDENCE: automatic-evidence=v1; definition-sha256=f415c940f9409b533b067cc7eedcd8c01a2b0080e87a1f1ff8b6c334e0f46d89; exit=0; EXPECT=matched; output-sha256=92faa647c5ad225d7cca81a0cf8e2489185a2fe6ce0ff0716547765b737dde75; output-bytes=28; shell=/bin/sh; cwd=/home/user/wt-fid; path=0f09c1f0225a/16 entries

- [x] G12: the flag-only convert (kept for plugins with no records) still passes its checks with a well-formed tail group
  CHECK: node tools/gates/wp-141/records/check-convert.mjs
  EXPECT: RECORDS CONVERT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3657af62d20bfa5f7422d47571130d81733402deef5d78746ed7ce6105e68360; exit=0; EXPECT=matched; output-sha256=51387d3d7884c10f37bdd158a309c47194d2e3578ae3c3f52583bd41988a2c0d; output-bytes=19; shell=/bin/sh; cwd=/home/user/wt-fid; path=0f09c1f0225a/16 entries

- [x] G13: the xEdit drafts, HeaderGate included, use only documented identifiers
  CHECK: node tools/gates/wp-004/check-pas.mjs tools/xedit
  EXPECT: XEDIT DRAFTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=609c1e0eba01af9687230a32cba5fa0d5fb636f301c279d5e4dde3971e8df317; exit=0; EXPECT=matched; output-sha256=d37a45eac68d0c14233e9adb66bfb41f1a5770918825d3c3913c97ca32b35920; output-bytes=123; shell=/bin/sh; cwd=/home/user/wt-fid; path=0f09c1f0225a/16 entries

- [x] G14: the empty-plugin pipeline of WP-004 still converts and checks with its controls
  CHECK: node tools/gates/wp-004/check-esm-pipeline.mjs
  EXPECT: ESM PIPELINE OK controls=5
  EVIDENCE: automatic-evidence=v1; definition-sha256=4d8b0d27ca7a2b360f41fc1dbe927af2948bcd251adb17cfc778ad89fc4ff9d7; exit=0; EXPECT=matched; output-sha256=efca89d63eb017555154851da1b3f3c974e9dbc4cca93c4cbd0aeb431387bcce; output-bytes=661; shell=/bin/sh; cwd=/home/user/wt-fid; path=0f09c1f0225a/16 entries

- [x] G15: the PC ledger leaf-fid.2 lints with only its optional manual gate
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/FID/leaf-fid.2.md --manual B10
  EXPECT: LEDGER LINT OK manual=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=d122e5d405065a2269a7a8aa18a8bffc51d34831997e938010fa7c43fdb029b7; exit=0; EXPECT=matched; output-sha256=955236fc6942146a3d7021742c91b255e69ea67ba9964a04629acb9a7d59a7bd; output-bytes=24; shell=/bin/sh; cwd=/home/user/wt-fid; path=0f09c1f0225a/16 entries
