# Gates: leaf-wp-010.2 WP-010 SF1Edit second-pass lookups on bor (PC-X)

OWNS: tests/gates/WP-010/leaf-wp-010.2.md, tests/gates/WP-010/evidence/**

Scope: DRAFT, marked for the PC run. Written by leaf-wp-010.1 in the cloud; nothing here has run. The PC session runs `docs/parts/WP-010/bor-run.md` on bor (Part B only after Stephen says "PC free"). That means the three read-only SF1Edit lookup scripts under before/after snapshots of MO2 and the game Data, then the merge of their reports with the cloud answers into one results file, then these gates.

WP-010 block: see `tests/gates/WP-010/leaf-wp-010.1.md` (copied whole there; snapshot `tests/gates/WP-010/wp-010-block.md`).

Acceptance clause -> gate:
- "every item has a FormID (plugin-local, 4 hex digits for an FD medium plugin, 3 for a small master), EditorID and source plugin, or 'not found' with the search used" -> B2, B3 (B4 is the control);
- "no files changed in game or MO2 (before/after snapshot as in the first pass)" -> B5, and B11 for the Part D runs (B6 is the control);
- "INDEX.md row updated" -> B8 (the cloud row is leaf-wp-010.1 G13; the PC results row is the orchestrator's copy; B10 is the control). B8 runs in the cloud (it reads the project files), and holds only while the research copies equal the branch evidence.

The API rows that only bor can confirm are B7 (B9 is its control).

Follow-up (cloud, 2026-12-11, after the first bor run left B7 unmet): B7 now has a CHECK, `tools/gates/wp-010/check-api-confirm.mjs`. It requires every [Unverified] row and data-shape assumption 1 to be "held", each with a `<file>:<line>` citation whose quoted text really is on that line of the evidence file. The first run's file fails it on three rows: `ChildrenOf` not exercised, `Insert` with no citation, and assumption 1 failed. Fix: HAIL-SCENES is now kind `childof` (generator), plus the probe `tools/xedit/SkTr_WP010ProbeScen.pas`. Run sheet Part D (`docs/parts/WP-010/bor-run.md`) runs the probe and the Records script again, then the parse, completeness and unchanged gates (B2, B3, B5) and B7. These follow-up files are owned by leaf-wp-010.1 (OWNS `tools/xedit/**` items, `tools/gates/wp-010/**`, `docs/parts/WP-010/**`) and were changed under that leaf. The 010.1 gates G1-G19 and G21-G22 still pass. G20 (every 010.2 gate open) is a pre-run check and stops holding once bor met B1-B6.

- [x] B1: the three scripts are still read-only, documented and in step with the lookup list on bor (Part A, A1)
  CHECK: node tools/gates/wp-010/check-pas.mjs
  EXPECT: WP010 PAS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=4b60fa17cfecb8068435c40f0052cad2c58ae32b1d9a55de5761f801c7a4275e; exit=0; EXPECT=matched; output-sha256=2e5a820e3b12f2d531d554b7655a9e6151f324ffd23ec4e784ba2c7d71c27f9f; output-bytes=138; shell=/bin/sh; cwd=/home/user/red-wp-010-lookups; path=b47f4658273d/16 entries

- [x] B2: the three SF1Edit reports are whole (each ends in SKTR_WP010_END, every query has a DONE line) and merge with the cloud answers into one results file
  CHECK: node tools/gates/wp-010/parse-report.mjs --records tests/gates/WP-010/evidence/SkTr_WP010Records.txt --refs tests/gates/WP-010/evidence/SkTr_WP010Refs.txt --refby tests/gates/WP-010/evidence/SkTr_WP010RefBy.txt --cloud tests/gates/WP-010/cloud-answers.csv --out tests/gates/WP-010/evidence/7_second_pass.csv --stages-out tests/gates/WP-010/evidence/7_second_pass_stages.csv
  EXPECT: PARSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=6174ea1f9427decbd9502f9937c7cb7466533f4eb51e6c3c80f4ed9b1d1effe9; exit=0; EXPECT=matched; output-sha256=a1db328b29c651fda5fed7b4c1dc308df79566eb2ff6446da1474e8d7571d4e8; output-bytes=29; shell=/bin/sh; cwd=/home/user/red-wp-010-lookups; path=b47f4658273d/16 entries

- [x] B3: acceptance "every item has a FormID (plugin-local, 4 hex digits for an FD medium plugin, 3 for a small master), EditorID and source plugin, or not found with the search used": every item of the lookup list has a found row or a not-found row naming the search
  CHECK: node tools/gates/wp-010/check-results.mjs tests/gates/WP-010/evidence/7_second_pass.csv --complete
  EXPECT: RESULTS COMPLETE
  EVIDENCE: automatic-evidence=v1; definition-sha256=e9cfc355c0ab090a208cf5d5748f8fcd64ddc33f7d0564b1c057912d41452e7d; exit=0; EXPECT=matched; output-sha256=4fee1474722fa368cfe0bf7672d9d6ac07c075567a42531a22e2edadd08557d3; output-bytes=64; shell=/bin/sh; cwd=/home/user/red-wp-010-lookups; path=b47f4658273d/16 entries

- [x] B4: positive control for B3: the bad results fixture is flagged for every rule, including a missing item
  CHECK: node tools/gates/wp-010/check-results.mjs tests/gates/WP-010/fixtures/results-bad.csv --complete --must-flag E_DIGITS,E_SLOT,E_LOCALMISMATCH,E_NOSEARCH,E_UNKNOWN_ID,E_KINDCLASH,E_EDID,E_MISSING_ITEM
  EXPECT: CONTROL FLAGGED E_DIGITS,E_SLOT,E_LOCALMISMATCH,E_NOSEARCH,E_UNKNOWN_ID,E_KINDCLASH,E_EDID,E_MISSING_ITEM
  EVIDENCE: automatic-evidence=v1; definition-sha256=fc2c93d6195b37b128402e52dcff3158ea1c34954561c5895d6742d85156339d; exit=0; EXPECT=matched; output-sha256=8b8133f4ecce994707f8987a6dd14b1fa1eb7be2ae706ab8738f1bdd0fdeb399; output-bytes=8800; shell=/bin/sh; cwd=/home/user/red-wp-010-lookups; path=b47f4658273d/16 entries

- [x] B5: acceptance "no files changed in game or MO2 (before/after snapshot as in the first pass)": MO2 overwrite, profiles and mods (hashed) and Stock Game Data (size and time) are the same before and after the three runs
  CHECK: node tools/gates/wp-010/check-unchanged.mjs --before tests/gates/WP-010/evidence/before-overwrite.txt --after tests/gates/WP-010/evidence/after-overwrite.txt --before tests/gates/WP-010/evidence/before-profiles.txt --after tests/gates/WP-010/evidence/after-profiles.txt --before tests/gates/WP-010/evidence/before-mods.txt --after tests/gates/WP-010/evidence/after-mods.txt --before tests/gates/WP-010/evidence/before-data.txt --after tests/gates/WP-010/evidence/after-data.txt
  EXPECT: SNAPSHOTS UNCHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=d3492f225499b6ba0ed1fc56f18b5aa72716191ef39bbc8603f03918045363d9; exit=0; EXPECT=matched; output-sha256=4daa370426273a8c18c557bba96483107cc27e365f6a6c54f5d65667f9ac9f4a; output-bytes=247; shell=/bin/sh; cwd=/home/user/red-wp-010-lookups; path=b47f4658273d/16 entries

- [x] B6: positive control for B5: a changed and an added file between two fixture snapshots are flagged
  CHECK: node tools/gates/wp-010/check-unchanged.mjs --before tests/gates/WP-010/fixtures/listing-before.txt --after tests/gates/WP-010/fixtures/listing-after-changed.txt --must-flag E_CHANGED,E_ADDED
  EXPECT: CONTROL FLAGGED E_CHANGED,E_ADDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=43e996ae7020834812c7f1126a577727840eb6ab091da0ebaf42d3d4ed457657; exit=0; EXPECT=matched; output-sha256=03e2e1feb33d4f9f82b130823824564b312d2b3a787ff935cc7b23b020ea837f; output-bytes=231; shell=/bin/sh; cwd=/home/user/red-wp-010-lookups; path=b47f4658273d/16 entries

- [x] B7: every [Unverified] row of the xEdit API table of this work package is marked held or failed in the evidence file api-confirm.md, with the report line that shows it (run sheet step C-two); a failed row is fixed in the generator and the runs repeated before the parse and completeness gates count
  CHECK: node tools/gates/wp-010/check-api-confirm.mjs
  EXPECT: API ROWS CONFIRMED
  EVIDENCE: automatic-evidence=v1; definition-sha256=7226c8c19bd2ed5d0e8b772f7e1968d2e7d3a9d1ab7fbf390a81b8a890017aa4; exit=0; EXPECT=matched; output-sha256=4741d03abb896974eff9780d7a01f6fa2ce7a554c24ca1bc96752dd598e6e4f5; output-bytes=46; shell=/bin/sh; cwd=/home/user/red-wp-010-lookups; path=b47f4658273d/16 entries

- [x] B9: positive control for B7: an api-confirm table with a missing row, a row not held, a held row without a citation and a false citation is flagged on all four
  CHECK: node tools/gates/wp-010/check-api-confirm.mjs --confirm tests/gates/WP-010/fixtures/api-confirm-bad.md --evidence tests/gates/WP-010/fixtures/reports --must-flag E_MISSING,E_NOTHELD,E_NOCITE,E_CITE
  EXPECT: CONTROL FLAGGED E_MISSING,E_NOTHELD,E_NOCITE,E_CITE
  EVIDENCE: automatic-evidence=v1; definition-sha256=1f84cefb7437fe2d4c08f16afd6274dc11d2a7c2d6067abac9a6b9653c425573; exit=0; EXPECT=matched; output-sha256=3a819be5eeb9db5460c57377fdc5a56c11b49a54165509e0d49768af68ce691f; output-bytes=557; shell=/bin/sh; cwd=/home/user/red-wp-010-lookups; path=b47f4658273d/16 entries

- [x] B11: acceptance "no files changed in game or MO2" for the run-sheet Part D runs (probe and Records re-run): the Part D before/after snapshots are the same (B6 is the control)
  CHECK: node tools/gates/wp-010/check-unchanged.mjs --before tests/gates/WP-010/evidence/before-overwrite-d.txt --after tests/gates/WP-010/evidence/after-overwrite-d.txt --before tests/gates/WP-010/evidence/before-profiles-d.txt --after tests/gates/WP-010/evidence/after-profiles-d.txt --before tests/gates/WP-010/evidence/before-mods-d.txt --after tests/gates/WP-010/evidence/after-mods-d.txt --before tests/gates/WP-010/evidence/before-data-d.txt --after tests/gates/WP-010/evidence/after-data-d.txt
  EXPECT: SNAPSHOTS UNCHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=e832eb31702a2d2f0fad0243a6ee12d39efc07a47908cdfb3b62604aecf3e736; exit=0; EXPECT=matched; output-sha256=e149828dee214c3211fed5c9a907b9ded3b8cc988dc8e7a91bf35b39b042ac88; output-bytes=247; shell=/bin/sh; cwd=/home/user/red-wp-010-lookups; path=b47f4658273d/16 entries

- [x] B8: acceptance "INDEX.md row updated" (PC results): the orchestrator copies the second-pass results and stage table into research/xedit-lookups/ and updates the README second-pass section and the INDEX.md row (bor cannot reach the project files)
  CHECK: node tools/gates/wp-010/check-research.mjs --pc
  EXPECT: PC RESULTS COPIED
  EVIDENCE: automatic-evidence=v1; definition-sha256=43d0f486cffbbd1b4c59535d0e0e06c6eb915218b88cba3f2886a2ed6984d167; exit=0; EXPECT=matched; output-sha256=11c89c7f4144bb4afb1a5c00e5c64343a30942ddde53e23f38ca39026a1f57a1; output-bytes=46; shell=/bin/sh; cwd=/home/user/red-wp-010-lookups; path=b47f4658273d/16 entries

- [x] B10: positive control for B8: a project folder without the PC copies, with section 7 still waiting for the PC and the INDEX row still pending, is flagged on all three
  CHECK: node tools/gates/wp-010/check-research.mjs --pc --project tests/gates/WP-010/fixtures/project-bad --must-flag E_PCCSV,E_README,E_INDEX
  EXPECT: CONTROL FLAGGED E_PCCSV,E_README,E_INDEX
  EVIDENCE: automatic-evidence=v1; definition-sha256=27b37b96b806d6e77de505153f94464cf22defb564db3dab6aabe1811ae72715; exit=0; EXPECT=matched; output-sha256=f10b2c0beb30f1cc14d13021459169b10d062b4b899399167ca19ec76d956d48; output-bytes=397; shell=/bin/sh; cwd=/home/user/red-wp-010-lookups; path=b47f4658273d/16 entries
