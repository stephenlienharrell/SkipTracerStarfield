# Gates: leaf-wp-010.2 WP-010 SF1Edit second-pass lookups on bor (PC-X)

OWNS: tests/gates/WP-010/leaf-wp-010.2.md, tests/gates/WP-010/evidence/**

Scope: DRAFT, marked for the PC run. Written by leaf-wp-010.1 in the cloud; nothing here has run. The PC session runs `docs/parts/WP-010/bor-run.md` on bor (Part B only after Stephen says "PC free"). That means the three read-only SF1Edit lookup scripts under before/after snapshots of MO2 and the game Data, then the merge of their reports with the cloud answers into one results file, then these gates.

WP-010 block: see `tests/gates/WP-010/leaf-wp-010.1.md` (copied whole there; snapshot `tests/gates/WP-010/wp-010-block.md`).

Acceptance clause -> gate:
- "every item has a FormID (plugin-local, 4 hex digits for an FD medium plugin, 3 for a small master), EditorID and source plugin, or 'not found' with the search used" -> B2, B3 (B4 is the control);
- "no files changed in game or MO2 (before/after snapshot as in the first pass)" -> B5 (B6 is the control);
- "INDEX.md row updated" -> B8 (the cloud row is leaf-wp-010.1 G13; the PC results row is the orchestrator's copy).

The API rows that only bor can confirm are B7.

- [ ] B1: the three scripts are still read-only, documented and in step with the lookup list on bor (Part A, A1)
  CHECK: node tools/gates/wp-010/check-pas.mjs
  EXPECT: WP010 PAS OK

- [ ] B2: the three SF1Edit reports are whole (each ends in SKTR_WP010_END, every query has a DONE line) and merge with the cloud answers into one results file
  CHECK: node tools/gates/wp-010/parse-report.mjs --records tests/gates/WP-010/evidence/SkTr_WP010Records.txt --refs tests/gates/WP-010/evidence/SkTr_WP010Refs.txt --refby tests/gates/WP-010/evidence/SkTr_WP010RefBy.txt --cloud tests/gates/WP-010/cloud-answers.csv --out tests/gates/WP-010/evidence/7_second_pass.csv --stages-out tests/gates/WP-010/evidence/7_second_pass_stages.csv
  EXPECT: PARSED

- [ ] B3: acceptance "every item has a FormID (plugin-local, 4 hex digits for an FD medium plugin, 3 for a small master), EditorID and source plugin, or not found with the search used": every item of the lookup list has a found row or a not-found row naming the search
  CHECK: node tools/gates/wp-010/check-results.mjs tests/gates/WP-010/evidence/7_second_pass.csv --complete
  EXPECT: RESULTS COMPLETE

- [ ] B4: positive control for B3: the bad results fixture is flagged for every rule, including a missing item
  CHECK: node tools/gates/wp-010/check-results.mjs tests/gates/WP-010/fixtures/results-bad.csv --complete --must-flag E_DIGITS,E_SLOT,E_LOCALMISMATCH,E_NOSEARCH,E_UNKNOWN_ID,E_KINDCLASH,E_EDID,E_MISSING_ITEM
  EXPECT: CONTROL FLAGGED E_DIGITS,E_SLOT,E_LOCALMISMATCH,E_NOSEARCH,E_UNKNOWN_ID,E_KINDCLASH,E_EDID,E_MISSING_ITEM

- [ ] B5: acceptance "no files changed in game or MO2 (before/after snapshot as in the first pass)": MO2 overwrite, profiles and mods (hashed) and Stock Game Data (size and time) are the same before and after the three runs
  CHECK: node tools/gates/wp-010/check-unchanged.mjs --before tests/gates/WP-010/evidence/before-overwrite.txt --after tests/gates/WP-010/evidence/after-overwrite.txt --before tests/gates/WP-010/evidence/before-profiles.txt --after tests/gates/WP-010/evidence/after-profiles.txt --before tests/gates/WP-010/evidence/before-mods.txt --after tests/gates/WP-010/evidence/after-mods.txt --before tests/gates/WP-010/evidence/before-data.txt --after tests/gates/WP-010/evidence/after-data.txt
  EXPECT: SNAPSHOTS UNCHANGED

- [ ] B6: positive control for B5: a changed and an added file between two fixture snapshots are flagged
  CHECK: node tools/gates/wp-010/check-unchanged.mjs --before tests/gates/WP-010/fixtures/listing-before.txt --after tests/gates/WP-010/fixtures/listing-after-changed.txt --must-flag E_CHANGED,E_ADDED
  EXPECT: CONTROL FLAGGED E_CHANGED,E_ADDED

- [ ] B7: every [Unverified] row of the xEdit API table of this work package is marked held or failed in the evidence file api-confirm.md, with the report line that shows it (run sheet step C-two); a failed row is fixed in the generator and the runs repeated before the parse and completeness gates count
  EVIDENCE: pending

- [ ] B8: acceptance "INDEX.md row updated" (PC results): the orchestrator copies the second-pass results and stage table into research/xedit-lookups/ and updates the README second-pass section and the INDEX.md row (bor cannot reach the project files)
  EVIDENCE: pending
