# Gates: leaf-wp-141.1 WP-141 GUI-step map (cloud): every GUI step and PC procedure mapped to its proven text-only route or kept on screen with a reason

OWNS: docs/parts/WP-141/gui-step-map.md, docs/parts/WP-141/plan-edits-141.1.md, docs/parts/WP-141/handbook-notes.md, tools/gates/wp-141/lib.mjs, tools/gates/wp-141/check-map.mjs, tools/gates/wp-141/check-snapshots.mjs, tools/gates/wp-141/check-plan-edits.mjs, tools/gates/wp-141/check-public.mjs, tools/gates/wp-141/check-handbook-notes.mjs, tests/gates/WP-141/leaf-wp-141.1.md, tests/gates/WP-141/snapshots/**, tests/gates/WP-141/fixtures/map/**, tests/gates/WP-141/fixtures/public/**, tests/gates/WP-141/fixtures/notes/**

Scope: docs/parts/WP-141/gui-step-map.md maps (A) every row of the GUI-step inventory (research/tooling/parts/00-gui-step-inventory.md, snapshot in tests/gates/WP-141/snapshots/), (B) every PC procedure section of plan/03 and (C) every M0/M1 work package whose Runs column names a PC kind (MASTER-PLAN §3.1 register, snapshot) to a final route (text, UIA or screen) with the WP-205 evidence path that proves it or the visual/human/failed-probe reason that keeps it on screen, plus a "still on screen" list with an owner per step; the plan edits the map implies are proposed in docs/parts/WP-141/plan-edits-141.1.md (MASTER-PLAN and plan/ are not edited by this leaf). WP-141 block (MASTER-PLAN v1.5, copied): "Acceptance (one gate each): every row of the GUI-step map has a final route and a WP-205 evidence link or a visual/human reason (runnable: table check); each new tool passes its own tests on fixtures in the cloud (runnable) and one live run on bor (runnable on evidence); the per-session smoke test (plan/03 §6.2) runs end to end with zero computer-use calls (runnable on evidence: session log and harness log); no plan line still sends a PROVEN step to the screen (runnable: grep of the plan files for the map's GUI markers, listed exceptions only); the dev-only harness is absent from the release build (runnable: build file listing); the handbook has the WP-205/WP-141 techniques (manual); Stephen gets a one-page what-still-needs-the-screen summary (manual)." This leaf owns the first clause; the grep clause belongs to leaf 141.4 after the plan edits land (this leaf proposes the edits and gives the marker list); the tool, live-run, smoke, harness and handbook clauses belong to leaves 141.2, 141.5 and 141.6 (docs/parts/WP-141/brief.md §4). Route rules: "text" needs a PROVEN WP-205 probe, "UIA" a PROVEN or PARTIAL one (P9), and a cited evidence path must exist under tests/gates/WP-205/evidence/; "screen" needs a reason tagged V (visual judgement), H (human only) or F:<probe> (a FAILED or PARTIAL probe and its fallback). G4 reads the live plan files on the project mount, so it re-verifies only where /mnt/project-files is mounted (the cloud); every other gate reads committed files only.

- [x] G0: this ledger has zero lint findings in strict mode
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict tests/gates/WP-141/leaf-wp-141.1.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=342ada6d3b4b7f42be07d5d3223447b9a44d37865354030bb6add988ae95575e; exit=0; EXPECT=matched; output-sha256=48630b7361dd44ee870917b12c3d19b9d7bdea738aaca16bb04d4cab83b772d2; output-bytes=8; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G1: acceptance (map, part A): every inventory id in the snapshot has exactly one row in the map's inventory table, with a route of text, UIA or screen, and every text/UIA row cites an existing WP-205 evidence path whose probe result.json allows that route (text: PROVEN; UIA: PROVEN or PARTIAL), and every screen row gives a V, H or F:<probe> reason
  CHECK: node tools/gates/wp-141/check-map.mjs --map docs/parts/WP-141/gui-step-map.md --part inventory
  EXPECT: MAP PART inventory OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=cb548fae019773f91aa900c397acaf2e0d5950e2fb2d3a51c0490190f31ea37d; exit=0; EXPECT=matched; output-sha256=10f96ddd9592297e778fee775080cef9545bc75c64d5612bc9b39243a41ffe37; output-bytes=102; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G2: acceptance (map, part B): every PC procedure section of plan/03 listed in the snapshot has a row with a route (text, UIA, screen, or mixed for a procedure with a text part and a screen part: at least one cited PROVEN probe plus a V, H, U or F:<probe> reason for the screen part) and evidence or reason under the same rules
  CHECK: node tools/gates/wp-141/check-map.mjs --map docs/parts/WP-141/gui-step-map.md --part plan03
  EXPECT: MAP PART plan03 OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=d17e728b6e2d3e0db7301484746058aff926dcf9cf5bf6782806646a62363407; exit=0; EXPECT=matched; output-sha256=c64c6ea0b52e45289512aa38107b5487a63a866d97620f5063ae867610215200; output-bytes=105; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G3: acceptance (map, part C): every M0/M1 work package whose register Runs column names PC, PC-CK, PC-G or PC-X (snapshot; cancelled rows excluded) has a row with a route (text, UIA, screen or mixed, as in G2) and evidence or reason under the same rules
  CHECK: node tools/gates/wp-141/check-map.mjs --map docs/parts/WP-141/gui-step-map.md --part wp
  EXPECT: MAP PART wp OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=81800657941e60fcf3a472eeaf87f101946c5d1fc3797f2656c2573bd6293afc; exit=0; EXPECT=matched; output-sha256=f79f6e00c9c3b3b810dcf9f4de179ed78c0635d7be37edc3bdd2c98e60da8781; output-bytes=98; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G4: the three snapshots the map is checked against equal what they were cut from on the project mount today (inventory file byte-equal; plan/03 procedure headings and the M0/M1 PC register rows re-extracted and equal)
  CHECK: node tools/gates/wp-141/check-snapshots.mjs --project-root /mnt/project-files
  EXPECT: SNAPSHOTS MATCH SOURCES
  EVIDENCE: automatic-evidence=v1; definition-sha256=3d7e77c73848a25d64213dbc3376c915dcf51935390ef72cc4b42aacf633a164; exit=0; EXPECT=matched; output-sha256=f32824a0021e64511e7f3939df9830e1e53375579dbf1a4a78e5ca051bbf23b2; output-bytes=172; shell=/bin/sh; cwd=/home/user/skiptracerstarfield; path=2364d8ce06d8/16 entries

- [x] G5: the "still on screen" list names every row (any part) routed screen or mixed, each with an owner (Stephen or a computer-use block) and its reason, and names no row that is routed text or UIA
  CHECK: node tools/gates/wp-141/check-map.mjs --map docs/parts/WP-141/gui-step-map.md --part screen-list
  EXPECT: MAP PART screen-list OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=c96a077eb155e3461f982d67db0cacf6a7535a4404746c52e9a82418954c3d33; exit=0; EXPECT=matched; output-sha256=36b2df3a566e80bc4eb1b55a03ff62eca3590d9ac8e5ebe2fe481dc75606312e; output-bytes=296; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G6: the proposed plan edits cover the map: every inventory row routed text or UIA is named in docs/parts/WP-141/plan-edits-141.1.md with at least one target plan file and section, and the file lists the GUI markers and exceptions for the 141.4 grep gate
  CHECK: node tools/gates/wp-141/check-plan-edits.mjs --map docs/parts/WP-141/gui-step-map.md --edits docs/parts/WP-141/plan-edits-141.1.md
  EXPECT: PLAN EDITS COVER MAP
  EVIDENCE: automatic-evidence=v1; definition-sha256=0391fa7ea2c023bd17d0292e5a9102fd4fc0fae9209c67e4ec989d9e8f3d9189; exit=0; EXPECT=matched; output-sha256=02b7ef20bbb11f7a499b9c5ab52ffd3373377e8f5b7a5013ffb896d442368030; output-bytes=72; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G7: positive control: a map that routes CK-10 (lip files) to text citing the FAILED probe P8 is flagged
  CHECK: node tools/gates/wp-141/check-map.mjs --map tests/gates/WP-141/fixtures/map/bad-failed-probe.md --part inventory --must-flag E_PROBE_NOT_PROVEN
  EXPECT: CONTROL FLAGGED E_PROBE_NOT_PROVEN
  EVIDENCE: automatic-evidence=v1; definition-sha256=04437f61f739bd55b4da9fd7574654a0e5c7ff2830c1269db01641dff7361915; exit=0; EXPECT=matched; output-sha256=bbac2fc9d0e143fb33c990458dc46bde2606d5f344ee2ce4db2de6a526a19701; output-bytes=191; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G8: positive control: a map missing one inventory id is flagged
  CHECK: node tools/gates/wp-141/check-map.mjs --map tests/gates/WP-141/fixtures/map/bad-missing-row.md --part inventory --must-flag E_MISSING_ROW
  EXPECT: CONTROL FLAGGED E_MISSING_ROW
  EVIDENCE: automatic-evidence=v1; definition-sha256=bd16fc760a1a2e93b31d88a9936f1e240f381056670425bd4c7d7c14433281e1; exit=0; EXPECT=matched; output-sha256=0e06dcb909d8d96ef7c97a8f03f6969ec9280754940e37d8005c28d07412b741; output-bytes=162; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G9: positive control: a screen row with no V/H/F reason is flagged
  CHECK: node tools/gates/wp-141/check-map.mjs --map tests/gates/WP-141/fixtures/map/bad-no-reason.md --part inventory --must-flag E_NO_REASON
  EXPECT: CONTROL FLAGGED E_NO_REASON
  EVIDENCE: automatic-evidence=v1; definition-sha256=24caf5216b388973a793db33c424b05e63c82457a23a0e3330d297d41de43d20; exit=0; EXPECT=matched; output-sha256=da7216b121d1027c680f21e99ce82f42925d1ea3be7a09b3037586abadb48d6d; output-bytes=166; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G10: positive control: a text row whose evidence path does not exist under tests/gates/WP-205/evidence/ is flagged
  CHECK: node tools/gates/wp-141/check-map.mjs --map tests/gates/WP-141/fixtures/map/bad-no-evidence.md --part inventory --must-flag E_NO_EVIDENCE
  EXPECT: CONTROL FLAGGED E_NO_EVIDENCE
  EVIDENCE: automatic-evidence=v1; definition-sha256=fb5078aca2ca6b41e1b8cbd4324b5b2d90582db33dbc66febb7c980427556c1a; exit=0; EXPECT=matched; output-sha256=e28b44fc0b6bb490b16896ea82c30b67dbd81b0f735115495565caee1604e8f2; output-bytes=211; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G11: positive control: a map missing one M0/M1 PC work package is flagged
  CHECK: node tools/gates/wp-141/check-map.mjs --map tests/gates/WP-141/fixtures/map/bad-missing-wp.md --part wp --must-flag E_MISSING_ROW
  EXPECT: CONTROL FLAGGED E_MISSING_ROW
  EVIDENCE: automatic-evidence=v1; definition-sha256=b890ca165f1b843f64a93cbde4ac337e071e5d30763d77b93070ce5719ed42e0; exit=0; EXPECT=matched; output-sha256=ac235d643966250f28e7dca7c1be926455579dd7a1ea3c27f450d37fb72182ea; output-bytes=166; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G12: positive control: a map missing one plan/03 procedure section is flagged
  CHECK: node tools/gates/wp-141/check-map.mjs --map tests/gates/WP-141/fixtures/map/bad-missing-section.md --part plan03 --must-flag E_MISSING_ROW
  EXPECT: CONTROL FLAGGED E_MISSING_ROW
  EVIDENCE: automatic-evidence=v1; definition-sha256=688af203f212971d947d5f0c68296510519f27319956c1114de4e834e902914f; exit=0; EXPECT=matched; output-sha256=aab2f154c02d977c14884b6e2534707b95b4ca20e315b9ba9831fa821089be54; output-bytes=169; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G13: positive control: a "still on screen" list that leaves out a screen-routed row is flagged
  CHECK: node tools/gates/wp-141/check-map.mjs --map tests/gates/WP-141/fixtures/map/bad-screen-list.md --part screen-list --must-flag E_SCREEN_LIST
  EXPECT: CONTROL FLAGGED E_SCREEN_LIST
  EVIDENCE: automatic-evidence=v1; definition-sha256=9bbaab785ba166c16753460e4f2e0c36ccd12d496dccadcd4754bb00141549ce; exit=0; EXPECT=matched; output-sha256=470018c82e12b352219ecec78bc9e38f09d0e191a4f8be1636d30af478e71c29; output-bytes=382; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G14: positive control: plan edits that leave out a text-routed inventory row are flagged
  CHECK: node tools/gates/wp-141/check-plan-edits.mjs --map docs/parts/WP-141/gui-step-map.md --edits tests/gates/WP-141/fixtures/map/bad-plan-edits.md --must-flag E_NOT_COVERED
  EXPECT: CONTROL FLAGGED E_NOT_COVERED
  EVIDENCE: automatic-evidence=v1; definition-sha256=06ee659dcbf05af82965afca2cdbe8bac1924528fc5e2c0ae81313b7adb9dcf7; exit=0; EXPECT=matched; output-sha256=30ea6ef61ec9b446e81d88d01e5ea480cc0be4e6237290581754a11f423bd948; output-bytes=166; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G15: positive control: the snapshot check flags an inventory snapshot that differs from its source
  CHECK: node tools/gates/wp-141/check-snapshots.mjs --project-root tests/gates/WP-141/fixtures/map/stale-project --must-flag E_STALE
  EXPECT: CONTROL FLAGGED E_STALE
  EVIDENCE: automatic-evidence=v1; definition-sha256=b017ce0e0efa7adc8076556ed54cb50b8fb8d26590157e0af80b0238fb24f95f; exit=0; EXPECT=matched; output-sha256=4708ac28c377bfed1394251c7109cea79c073c621c52e92a44e2d3b83b9e34b5; output-bytes=355; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G16: the leaf's files are safe for the public repo: no forbidden title word, no Windows user folder other than the USER placeholder, no e-mail address, no Steam ID
  CHECK: node tools/gates/wp-141/check-public.mjs docs/parts/WP-141 tools/gates/wp-141 tests/gates/WP-141/snapshots tests/gates/WP-141/fixtures/map tests/gates/WP-141/leaf-wp-141.1.md
  EXPECT: PUBLIC SAFE
  EVIDENCE: automatic-evidence=v1; definition-sha256=dc5b85071f61885807e040f177a43e9b7e6ea66a969d2bcc47683b4f1586315e; exit=0; EXPECT=matched; output-sha256=dc0e60ebc2fffc68cc6e26dba415be663881354fd40acc14fe7cc838c6e8b4d7; output-bytes=36; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G17: positive control: the public-safety scan flags a fixture holding each forbidden kind (title word, user folder, e-mail, Steam ID)
  CHECK: node tools/gates/wp-141/check-public.mjs tests/gates/WP-141/fixtures/public --must-flag E_TITLE,E_USER_PATH,E_EMAIL,E_STEAM_ID
  EXPECT: CONTROL FLAGGED E_TITLE,E_USER_PATH,E_EMAIL,E_STEAM_ID
  EVIDENCE: automatic-evidence=v1; definition-sha256=0ad46b27b41fb54f00741cf7d4c74e1eb0a41b129da766a271bede5349b724c6; exit=0; EXPECT=matched; output-sha256=00e3c9ecf4b506b5c52e085f293dfa8fbb22ce2196cf51ba03ac13c11c00d782; output-bytes=405; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G18: the general lessons of this WP are written for the handbook: docs/parts/WP-141/handbook-notes.md has at least one note per leaf (141.1, 141.2), each with an evidence level (PROVEN, READ, REPORTED or INFERRED) and no project story or personal path
  CHECK: node tools/gates/wp-141/check-handbook-notes.mjs --doc docs/parts/WP-141/handbook-notes.md
  EXPECT: HANDBOOK NOTES OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=82fec6b85c0245fac4a504e7184c0853220f1905cfde7da3cf6739919ea8724e; exit=0; EXPECT=matched; output-sha256=9f53fa3a4a10cf4b6110687db917c8fd814d45ccaf633e1805c45afeed6a168d; output-bytes=48; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G19: positive control: the handbook-notes check flags a note with no evidence level
  CHECK: node tools/gates/wp-141/check-handbook-notes.mjs --doc tests/gates/WP-141/fixtures/notes/bad-no-level.md --must-flag E_NO_LEVEL
  EXPECT: CONTROL FLAGGED E_NO_LEVEL
  EVIDENCE: automatic-evidence=v1; definition-sha256=994947a490279db55c4af47381f9f7d107e9c9cdaec3cd2f44d7425dcf163eb5; exit=0; EXPECT=matched; output-sha256=9ac41638d6390d0a0e76809876de1662a3545b9ccf80ede679f3ccb45c73b8d7; output-bytes=173; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries
