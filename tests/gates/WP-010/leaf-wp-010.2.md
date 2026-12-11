# Gates: leaf-wp-010.2 WP-010 SF1Edit second-pass lookups on bor (PC-X)

OWNS: tests/gates/WP-010/leaf-wp-010.2.md, tests/gates/WP-010/evidence/**

Scope: DRAFT, marked for the PC run. Written by leaf-wp-010.1 in the cloud; nothing here has run. The PC session runs `docs/parts/WP-010/bor-run.md` on bor (Part B only after Stephen says "PC free"). That means the three read-only SF1Edit lookup scripts under before/after snapshots of MO2 and the game Data, then the merge of their reports with the cloud answers into one results file, then these gates.

WP-010 block: see `tests/gates/WP-010/leaf-wp-010.1.md` (copied whole there; snapshot `tests/gates/WP-010/wp-010-block.md`).

Acceptance clause -> gate:
- "every item has a FormID (plugin-local, 4 hex digits for an FD medium plugin, 3 for a small master), EditorID and source plugin, or 'not found' with the search used" -> B2, B3 (B4 is the control);
- "no files changed in game or MO2 (before/after snapshot as in the first pass)" -> B5 (B6 is the control);
- "INDEX.md row updated" -> B8 (the cloud row is leaf-wp-010.1 G13; the PC results row is the orchestrator's copy).

The API rows that only bor can confirm are B7.

- [x] B1: the three scripts are still read-only, documented and in step with the lookup list on bor (Part A, A1)
  CHECK: node tools/gates/wp-010/check-pas.mjs
  EXPECT: WP010 PAS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=4b60fa17cfecb8068435c40f0052cad2c58ae32b1d9a55de5761f801c7a4275e; exit=0; EXPECT=matched; output-sha256=13cfc8c1e04f91358582c6a40fdf4adb5b8fa5fb16a8d3ffecffcce55ff14b55; output-bytes=113; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp010; path=83e99a80de74/18 entries

- [x] B2: the three SF1Edit reports are whole (each ends in SKTR_WP010_END, every query has a DONE line) and merge with the cloud answers into one results file
  CHECK: node tools/gates/wp-010/parse-report.mjs --records tests/gates/WP-010/evidence/SkTr_WP010Records.txt --refs tests/gates/WP-010/evidence/SkTr_WP010Refs.txt --refby tests/gates/WP-010/evidence/SkTr_WP010RefBy.txt --cloud tests/gates/WP-010/cloud-answers.csv --out tests/gates/WP-010/evidence/7_second_pass.csv --stages-out tests/gates/WP-010/evidence/7_second_pass_stages.csv
  EXPECT: PARSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=6174ea1f9427decbd9502f9937c7cb7466533f4eb51e6c3c80f4ed9b1d1effe9; exit=0; EXPECT=matched; output-sha256=c4cb9ae05c2df0a87ab1cff850a816f8f6f7e340cd72eb0415757ef5df149d25; output-bytes=29; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp010; path=83e99a80de74/18 entries

- [x] B3: acceptance "every item has a FormID (plugin-local, 4 hex digits for an FD medium plugin, 3 for a small master), EditorID and source plugin, or not found with the search used": every item of the lookup list has a found row or a not-found row naming the search
  CHECK: node tools/gates/wp-010/check-results.mjs tests/gates/WP-010/evidence/7_second_pass.csv --complete
  EXPECT: RESULTS COMPLETE
  EVIDENCE: automatic-evidence=v1; definition-sha256=e9cfc355c0ab090a208cf5d5748f8fcd64ddc33f7d0564b1c057912d41452e7d; exit=0; EXPECT=matched; output-sha256=ea49ae469c922ace3c39381862849ef9dc5356f1bc85bbd9665e485dbd770c34; output-bytes=64; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp010; path=83e99a80de74/18 entries

- [x] B4: positive control for B3: the bad results fixture is flagged for every rule, including a missing item
  CHECK: node tools/gates/wp-010/check-results.mjs tests/gates/WP-010/fixtures/results-bad.csv --complete --must-flag E_DIGITS,E_SLOT,E_LOCALMISMATCH,E_NOSEARCH,E_UNKNOWN_ID,E_KINDCLASH,E_EDID,E_MISSING_ITEM
  EXPECT: CONTROL FLAGGED E_DIGITS,E_SLOT,E_LOCALMISMATCH,E_NOSEARCH,E_UNKNOWN_ID,E_KINDCLASH,E_EDID,E_MISSING_ITEM
  EVIDENCE: automatic-evidence=v1; definition-sha256=fc2c93d6195b37b128402e52dcff3158ea1c34954561c5895d6742d85156339d; exit=0; EXPECT=matched; output-sha256=8b8133f4ecce994707f8987a6dd14b1fa1eb7be2ae706ab8738f1bdd0fdeb399; output-bytes=8800; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp010; path=83e99a80de74/18 entries

- [x] B5: acceptance "no files changed in game or MO2 (before/after snapshot as in the first pass)": MO2 overwrite, profiles and mods (hashed) and Stock Game Data (size and time) are the same before and after the three runs
  CHECK: node tools/gates/wp-010/check-unchanged.mjs --before tests/gates/WP-010/evidence/before-overwrite.txt --after tests/gates/WP-010/evidence/after-overwrite.txt --before tests/gates/WP-010/evidence/before-profiles.txt --after tests/gates/WP-010/evidence/after-profiles.txt --before tests/gates/WP-010/evidence/before-mods.txt --after tests/gates/WP-010/evidence/after-mods.txt --before tests/gates/WP-010/evidence/before-data.txt --after tests/gates/WP-010/evidence/after-data.txt
  EXPECT: SNAPSHOTS UNCHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=d3492f225499b6ba0ed1fc56f18b5aa72716191ef39bbc8603f03918045363d9; exit=0; EXPECT=matched; output-sha256=4daa370426273a8c18c557bba96483107cc27e365f6a6c54f5d65667f9ac9f4a; output-bytes=247; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp010; path=83e99a80de74/18 entries

- [x] B6: positive control for B5: a changed and an added file between two fixture snapshots are flagged
  CHECK: node tools/gates/wp-010/check-unchanged.mjs --before tests/gates/WP-010/fixtures/listing-before.txt --after tests/gates/WP-010/fixtures/listing-after-changed.txt --must-flag E_CHANGED,E_ADDED
  EXPECT: CONTROL FLAGGED E_CHANGED,E_ADDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=43e996ae7020834812c7f1126a577727840eb6ab091da0ebaf42d3d4ed457657; exit=0; EXPECT=matched; output-sha256=03e2e1feb33d4f9f82b130823824564b312d2b3a787ff935cc7b23b020ea837f; output-bytes=231; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp010; path=83e99a80de74/18 entries

- [ ] B7: every [Unverified] row of the xEdit API table of this work package is marked held or failed in the evidence file api-confirm.md, with the report line that shows it (run sheet step C-two); a failed row is fixed in the generator and the runs repeated before the parse and completeness gates count
  EVIDENCE: pending

- [ ] B8: acceptance "INDEX.md row updated" (PC results): the orchestrator copies the second-pass results and stage table into research/xedit-lookups/ and updates the README second-pass section and the INDEX.md row (bor cannot reach the project files)
  EVIDENCE: pending
