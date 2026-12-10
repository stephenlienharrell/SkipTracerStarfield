# Gates: leaf-wp-141.1 WP-141 GUI-step map (cloud): every GUI step and PC procedure mapped to its proven text-only route or kept on screen with a reason

OWNS: docs/parts/WP-141/gui-step-map.md, docs/parts/WP-141/plan-edits-141.1.md, docs/parts/WP-141/handbook-notes.md, tools/gates/wp-141/lib.mjs, tools/gates/wp-141/check-map.mjs, tools/gates/wp-141/check-snapshots.mjs, tools/gates/wp-141/check-plan-edits.mjs, tools/gates/wp-141/check-public.mjs, tools/gates/wp-141/check-handbook-notes.mjs, tests/gates/WP-141/leaf-wp-141.1.md, tests/gates/WP-141/snapshots/**, tests/gates/WP-141/fixtures/map/**, tests/gates/WP-141/fixtures/public/**, tests/gates/WP-141/fixtures/notes/**

Scope: docs/parts/WP-141/gui-step-map.md maps (A) every row of the GUI-step inventory (research/tooling/parts/00-gui-step-inventory.md, snapshot in tests/gates/WP-141/snapshots/), (B) every PC procedure section of plan/03 and (C) every M0/M1 work package whose Runs column names a PC kind (MASTER-PLAN §3.1 register, snapshot) to a final route (text, UIA or screen) with the WP-205 evidence path that proves it or the visual/human/failed-probe reason that keeps it on screen, plus a "still on screen" list with an owner per step; the plan edits the map implies are proposed in docs/parts/WP-141/plan-edits-141.1.md (MASTER-PLAN and plan/ are not edited by this leaf). WP-141 block (MASTER-PLAN v1.5, copied): "Acceptance (one gate each): every row of the GUI-step map has a final route and a WP-205 evidence link or a visual/human reason (runnable: table check); each new tool passes its own tests on fixtures in the cloud (runnable) and one live run on bor (runnable on evidence); the per-session smoke test (plan/03 §6.2) runs end to end with zero computer-use calls (runnable on evidence: session log and harness log); no plan line still sends a PROVEN step to the screen (runnable: grep of the plan files for the map's GUI markers, listed exceptions only); the dev-only harness is absent from the release build (runnable: build file listing); the handbook has the WP-205/WP-141 techniques (manual); Stephen gets a one-page what-still-needs-the-screen summary (manual)." This leaf owns the first clause; the grep clause belongs to leaf 141.4 after the plan edits land (this leaf proposes the edits and gives the marker list); the tool, live-run, smoke, harness and handbook clauses belong to leaves 141.2, 141.5 and 141.6 (docs/parts/WP-141/brief.md §4). Route rules: "text" needs a PROVEN WP-205 probe, "UIA" a PROVEN or PARTIAL one (P9), and a cited evidence path must exist under tests/gates/WP-205/evidence/; "screen" needs a reason tagged V (visual judgement), H (human only) or F:<probe> (a FAILED or PARTIAL probe and its fallback). G4 reads the live plan files on the project mount, so it re-verifies only where /mnt/project-files is mounted (the cloud); every other gate reads committed files only.

- [ ] G0: this ledger has zero lint findings in strict mode
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict tests/gates/WP-141/leaf-wp-141.1.md
  EXPECT: LINT OK
  EVIDENCE: pending

- [ ] G1: acceptance (map, part A): every inventory id in the snapshot has exactly one row in the map's inventory table, with a route of text, UIA or screen, and every text/UIA row cites an existing WP-205 evidence path whose probe result.json allows that route (text: PROVEN; UIA: PROVEN or PARTIAL), and every screen row gives a V, H or F:<probe> reason
  CHECK: node tools/gates/wp-141/check-map.mjs --map docs/parts/WP-141/gui-step-map.md --part inventory
  EXPECT: MAP PART inventory OK
  EVIDENCE: pending

- [ ] G2: acceptance (map, part B): every PC procedure section of plan/03 listed in the snapshot has a row with a route and evidence or reason under the same rules
  CHECK: node tools/gates/wp-141/check-map.mjs --map docs/parts/WP-141/gui-step-map.md --part plan03
  EXPECT: MAP PART plan03 OK
  EVIDENCE: pending

- [ ] G3: acceptance (map, part C): every M0/M1 work package whose register Runs column names PC, PC-CK, PC-G or PC-X (snapshot; cancelled rows excluded) has a row with a route and evidence or reason under the same rules
  CHECK: node tools/gates/wp-141/check-map.mjs --map docs/parts/WP-141/gui-step-map.md --part wp
  EXPECT: MAP PART wp OK
  EVIDENCE: pending

- [ ] G4: the three snapshots the map is checked against equal what they were cut from on the project mount today (inventory file byte-equal; plan/03 procedure headings and the M0/M1 PC register rows re-extracted and equal)
  CHECK: node tools/gates/wp-141/check-snapshots.mjs --project-root /mnt/project-files
  EXPECT: SNAPSHOTS MATCH SOURCES
  EVIDENCE: pending

- [ ] G5: the "still on screen" list names every row (any part) routed screen, each with an owner (Stephen or a computer-use block) and its reason, and names no row that is routed text or UIA
  CHECK: node tools/gates/wp-141/check-map.mjs --map docs/parts/WP-141/gui-step-map.md --part screen-list
  EXPECT: MAP PART screen-list OK
  EVIDENCE: pending

- [ ] G6: the proposed plan edits cover the map: every inventory row routed text or UIA is named in docs/parts/WP-141/plan-edits-141.1.md with at least one target plan file and section, and the file lists the GUI markers and exceptions for the 141.4 grep gate
  CHECK: node tools/gates/wp-141/check-plan-edits.mjs --map docs/parts/WP-141/gui-step-map.md --edits docs/parts/WP-141/plan-edits-141.1.md
  EXPECT: PLAN EDITS COVER MAP
  EVIDENCE: pending

- [ ] G7: positive control: a map that routes CK-10 (lip files) to text citing the FAILED probe P8 is flagged
  CHECK: node tools/gates/wp-141/check-map.mjs --map tests/gates/WP-141/fixtures/map/bad-failed-probe.md --part inventory --must-flag E_PROBE_NOT_PROVEN
  EXPECT: CONTROL FLAGGED E_PROBE_NOT_PROVEN
  EVIDENCE: pending

- [ ] G8: positive control: a map missing one inventory id is flagged
  CHECK: node tools/gates/wp-141/check-map.mjs --map tests/gates/WP-141/fixtures/map/bad-missing-row.md --part inventory --must-flag E_MISSING_ROW
  EXPECT: CONTROL FLAGGED E_MISSING_ROW
  EVIDENCE: pending

- [ ] G9: positive control: a screen row with no V/H/F reason is flagged
  CHECK: node tools/gates/wp-141/check-map.mjs --map tests/gates/WP-141/fixtures/map/bad-no-reason.md --part inventory --must-flag E_NO_REASON
  EXPECT: CONTROL FLAGGED E_NO_REASON
  EVIDENCE: pending

- [ ] G10: positive control: a text row whose evidence path does not exist under tests/gates/WP-205/evidence/ is flagged
  CHECK: node tools/gates/wp-141/check-map.mjs --map tests/gates/WP-141/fixtures/map/bad-no-evidence.md --part inventory --must-flag E_NO_EVIDENCE
  EXPECT: CONTROL FLAGGED E_NO_EVIDENCE
  EVIDENCE: pending

- [ ] G11: positive control: a map missing one M0/M1 PC work package is flagged
  CHECK: node tools/gates/wp-141/check-map.mjs --map tests/gates/WP-141/fixtures/map/bad-missing-wp.md --part wp --must-flag E_MISSING_ROW
  EXPECT: CONTROL FLAGGED E_MISSING_ROW
  EVIDENCE: pending

- [ ] G12: positive control: a map missing one plan/03 procedure section is flagged
  CHECK: node tools/gates/wp-141/check-map.mjs --map tests/gates/WP-141/fixtures/map/bad-missing-section.md --part plan03 --must-flag E_MISSING_ROW
  EXPECT: CONTROL FLAGGED E_MISSING_ROW
  EVIDENCE: pending

- [ ] G13: positive control: a "still on screen" list that leaves out a screen-routed row is flagged
  CHECK: node tools/gates/wp-141/check-map.mjs --map tests/gates/WP-141/fixtures/map/bad-screen-list.md --part screen-list --must-flag E_SCREEN_LIST
  EXPECT: CONTROL FLAGGED E_SCREEN_LIST
  EVIDENCE: pending

- [ ] G14: positive control: plan edits that leave out a text-routed inventory row are flagged
  CHECK: node tools/gates/wp-141/check-plan-edits.mjs --map docs/parts/WP-141/gui-step-map.md --edits tests/gates/WP-141/fixtures/map/bad-plan-edits.md --must-flag E_NOT_COVERED
  EXPECT: CONTROL FLAGGED E_NOT_COVERED
  EVIDENCE: pending

- [ ] G15: positive control: the snapshot check flags an inventory snapshot that differs from its source
  CHECK: node tools/gates/wp-141/check-snapshots.mjs --project-root tests/gates/WP-141/fixtures/map/stale-project --must-flag E_STALE
  EXPECT: CONTROL FLAGGED E_STALE
  EVIDENCE: pending

- [ ] G16: the leaf's files are safe for the public repo: no forbidden title word, no Windows user folder other than the USER placeholder, no e-mail address, no Steam ID
  CHECK: node tools/gates/wp-141/check-public.mjs docs/parts/WP-141 tools/gates/wp-141 tests/gates/WP-141/snapshots tests/gates/WP-141/fixtures/map tests/gates/WP-141/leaf-wp-141.1.md
  EXPECT: PUBLIC SAFE
  EVIDENCE: pending

- [ ] G17: positive control: the public-safety scan flags a fixture holding each forbidden kind (title word, user folder, e-mail, Steam ID)
  CHECK: node tools/gates/wp-141/check-public.mjs tests/gates/WP-141/fixtures/public --must-flag E_TITLE,E_USER_PATH,E_EMAIL,E_STEAM_ID
  EXPECT: CONTROL FLAGGED E_TITLE,E_USER_PATH,E_EMAIL,E_STEAM_ID
  EVIDENCE: pending

- [ ] G18: the general lessons of this WP are written for the handbook: docs/parts/WP-141/handbook-notes.md has at least one note per leaf (141.1, 141.2), each with an evidence level (PROVEN, READ, REPORTED or INFERRED) and no project story or personal path
  CHECK: node tools/gates/wp-141/check-handbook-notes.mjs --doc docs/parts/WP-141/handbook-notes.md
  EXPECT: HANDBOOK NOTES OK
  EVIDENCE: pending

- [ ] G19: positive control: the handbook-notes check flags a note with no evidence level
  CHECK: node tools/gates/wp-141/check-handbook-notes.mjs --doc tests/gates/WP-141/fixtures/notes/bad-no-level.md --must-flag E_NO_LEVEL
  EXPECT: CONTROL FLAGGED E_NO_LEVEL
  EVIDENCE: pending
