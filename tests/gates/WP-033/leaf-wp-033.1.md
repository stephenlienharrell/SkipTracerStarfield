# Gates: leaf-wp-033.1 dialogue index, record spec and bark policy (cloud)

OWNS: docs/dialogue-index.csv, docs/dialogue-index.sources.json, docs/dialogue-records.md, docs/bark-policy.md, tools/dialogue/**, tools/gates/wp-033/**, tests/gates/WP-033/**, docs/parts/WP-033/**

Scope: the dialogue index, the record spec (draft until WP-023), the bark policy and the script that regenerates them from story/dialogue/, story/content/minor-hunters.md and the vanilla transcripts, each acceptance clause of WP-033 checked from the files.

Notes: inputs are read from the project files (`--story`, `--research`, or SKTR_STORY_DIR / SKTR_RESEARCH_DIR / SKTR_PROJECT_FILES; default /mnt/project-files). No story file is written. Reviewed lint false positives are listed with reasons in tools/gates/wp-033/d139-allow.json and d135-allow.json; a stale entry fails the lint. Every control runs the same checker on a fixture under tests/gates/WP-033/fixtures/ (the lint controls with --no-allow).

WP block (MASTER-PLAN.md, copied whole):

> **WP-033 Dialogue index and record specs** *(added 2026-12-09)*
> - F/D: F-76, F-77, F-78, F-64 · D136, D139, D140, D25, D22
> - Depends: 003 · Runs: C
> - Inputs: `story/dialogue/README.md` and every character file; `research/vanilla-voices/transcripts/vanilla_voiced_lines.csv.gz` (source check); `story/narrative/v1-narrative.md` (scene placement).
> - Outputs: `docs/dialogue-index.csv` (one row per line: ID, speaker, voice type, tag WHOLE/SPLICE/TRIM/PLAYER/SILENT/TEXT, source INFO IDs, cut count, scene, quest and stage, conditions, staging (in person, sealed helmet, ship hail, ground comms, PA, after-escape comms; replaces "filter yes/no", final audit P-31, VO-02), QA status) and `docs/dialogue-records.md` (scene and INFO layout per character, condition scheme for callbacks, voice-type assignments; **a draft until WP-023 has a G-26a/b/c and G-38 result**, then revised to the chosen mechanism, final audit P-41); `docs/bark-policy.md` (per voice type and subtype: inherit, mask or accept silence, from the transcripts' CONDITIONS column; final audit P-38, VO-12); a script that regenerates the index and the totals from the files.
> - Acceptance: the totals the index script computes equal the table in `story/dialogue/README.md` on the same commit, and the check fails on any difference (final audit P-30, B6, VO-01; no literal numbers in the gate; at the 2026-12-09 sync the README gives 422 voiced lines: 252 WHOLE, 11 TRIM, 159 SPLICE; 71 player choices, 60 citing a player line and 11 silent; the old 338 = 188/150 is stale); every WHOLE/TRIM/PLAYER ID exists in the transcripts with source base game or SFBGS003 (none paid, none DLC); every SPLICE has a build sheet entry; every line with 4+ cuts is marked comms/PA/helmet; lint pass for D139 (no line names another hunter; Marrick never refers to the Hollow Wake contract) and D135 (no Broker pronoun). Added 2026-12-09 (final audit P-38, P-44, VO-13, VO-16, VO-19, VO-22, VO-03; one gate each, runnable on the record spec): every voiced INFO's EditorID contains its index line ID (for example `SkTr_INFO_Brask_c1`), one response per INFO for SPLICE and TRIM lines; every non-scene voiced INFO carries a speaker condition (the hunter's alias or ID) as its first condition; every voiced INFO in a shared topic has an OR condition on the `dbg say` debug global, and played-once and rate caps are our own resettable values, not the engine's once-only flag; no stage the quest needs is set only by a scene phase: each scene has an owner script that sets the result stage on scene end, on speaker death or unload and on a timeout, and stops the scene before its speaker is disabled or deleted; the number of WHOLE rows with a filtered staging is reported, so the cost of baking is known before WP-023 chooses; the spec says how a player-choice phase is timed when the choice has no audio; `docs/bark-policy.md` covers every cast voice type and each minor's voice type.
> - Added 2026-12-09 (final audit VO-30, VO-28; one gate each): the index has an `emotion` column, filled by script with the most common emotion of the line's source fragments and editable by the writer (runnable: every voiced row has a value); audio is keyed by build-sheet hash and staging, so a line used in two scenes maps to one master (runnable: no two rows with the same key point to different masters).

- [x] G0: this ledger states outcomes that can fail
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict .unlazy/m0/gates/leaf-wp-033.1.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=6cfd1b1cafa2516edf576c843c2c1ff1b6e97287ff6ccd4a234dc52b60b46890; exit=0; EXPECT=matched; output-sha256=48630b7361dd44ee870917b12c3d19b9d7bdea738aaca16bb04d4cab83b772d2; output-bytes=8; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G1: the totals the index script computes from the story files equal every figure of the story/dialogue/README.md totals table and its counted statements, read at run time (P-30, B6, VO-01)
  CHECK: node tools/gates/wp-033/check-totals.mjs
  EXPECT: TOTALS MATCH README
  EVIDENCE: automatic-evidence=v1; definition-sha256=fa5a81e5d38d77afe43c653c8c41e98753fae2b9f641331dcf36f00bf9029185; exit=0; EXPECT=matched; output-sha256=c55a98131a1d46320fd827b353a1c76d803afdfca46d1eedc5d11ec08c552ad3; output-bytes=159; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G2: the totals check fails when any README figure is changed by one, a row is dropped or a statement is lost (positive control for G1)
  CHECK: node tools/gates/wp-033/check-totals.mjs --mutation-control
  EXPECT: TOTALS CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=74f3f3d5d1af514bd2d06f534c756208ac61639551894a53e120d4f721d2964a; exit=0; EXPECT=matched; output-sha256=07ce9f1ae1a345bdf469111494ee1771ee3214f83eeb6c6ca2501ccdfbee29f9; output-bytes=175; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G3: the committed index, sources file, record spec and bark policy equal what the regeneration script builds from the inputs now
  CHECK: node tools/dialogue/build-index.mjs --check
  EXPECT: DIALOGUE DOCS IN SYNC
  EVIDENCE: automatic-evidence=v1; definition-sha256=2bb31eadc9472a9b0a4ed6469beaec9863b2b1a5fa27166e42103db75a829b6e; exit=0; EXPECT=matched; output-sha256=d0ce08433bafce482bba04e04ef2f615b0311d3261c71b1f127f8cbf98be6701; output-bytes=54; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G4: the index has every column the WP names (ID, speaker, voice type, tag, source INFOs, cut count, scene, quest, stage, conditions, staging, QA status) and exactly one row per parsed story line
  CHECK: node tools/gates/wp-033/check-index.mjs --rule columns
  EXPECT: INDEX COLUMNS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=aca1b51572ba285350790060db3a5c304ad80290b35fb5a1893c2634f46bce6a; exit=0; EXPECT=matched; output-sha256=41aa83d4078ee1f6647f4ae5650e79ba9dea93e0425f1a518530544513d1661e; output-bytes=51; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G5: the columns check flags an index with the staging column and one line dropped (positive control for G4)
  CHECK: node tools/gates/wp-033/check-index.mjs --rule columns --index tests/gates/WP-033/fixtures/index-missing-column.csv --must-flag column:staging,Brask_c1
  EXPECT: CONTROL FLAGGED COLUMNS
  EVIDENCE: automatic-evidence=v1; definition-sha256=d60f98fbb5e4a877837ea8c7c20bc0de5c491a31e48700dd7879e92f69a38bb4; exit=0; EXPECT=matched; output-sha256=ef73c895147f003591391a3de0a3349b3affe79f8cfab35bce44fd474e8c1606; output-bytes=30589; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G6: every WHOLE, TRIM and PLAYER INFO and every SPLICE fragment INFO exists in the transcripts for its voice type with source base game or SFBGS003, none paid, none DLC (D22, D25)
  CHECK: node tools/gates/wp-033/check-sources.mjs
  EXPECT: SOURCES OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=0fdd2625b3dfc4a1dc55b3f5d9a6b78e7c0af11c6797bbd1930e7f2712d83d7b; exit=0; EXPECT=matched; output-sha256=0636d1124d96e1df4330de7e1fe755c1397dfcd57bef1af1f182de99f03f403f; output-bytes=164; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G7: the source check flags paid sfta03 and sfta06 INFOs, a DLC INFO, a missing INFO, a wrong voice type and a paid splice fragment, and passes a clean row (positive control for G6)
  CHECK: node tools/gates/wp-033/check-sources.mjs --index tests/gates/WP-033/fixtures/sources-bad.csv --must-flag FX_paid_sfta03,FX_paid_sfta06,FX_dlc_shatteredspace,FX_missing_info,FX_wrong_voicetype,FX_splice_paid_fragment --must-pass FX_ok_whole
  EXPECT: CONTROL FLAGGED SOURCES
  EVIDENCE: automatic-evidence=v1; definition-sha256=7a51b2c5e33a94774ec7eb1682e0e7b6b3cdf9e8c2a5fb44392f0b6b6036789a; exit=0; EXPECT=matched; output-sha256=3775670545d81b0ff28c64473a8cf049a5a27b26ab7a0cd580be89a1f39fe3bb; output-bytes=2213; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G8: every SPLICE has a build sheet entry whose fragment count equals its cut count and whose fragments join to the line, no entry is orphaned, and the index lists the same fragments
  CHECK: node tools/gates/wp-033/check-sheets.mjs
  EXPECT: BUILD SHEETS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=6c11f843eb90c6e9a2423454a1aff394b253a6709f0d3f338d9d406849473eae; exit=0; EXPECT=matched; output-sha256=2aa3c4135d1b546ff2dc6e04cc496c32ea80568a3d53acc2bbb5224347b9ff8c; output-bytes=75; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G9: the build sheet check flags a SPLICE with no entry, a cut-count mismatch, fragments that do not join, an orphan entry and an index mismatch, and passes a clean row (positive control for G8)
  CHECK: node tools/gates/wp-033/check-sheets.mjs --story tests/gates/WP-033/fixtures/sheets-bad/story --allow-missing --index tests/gates/WP-033/fixtures/sheets-bad/index.csv --must-flag Brask_x2,Brask_x3,Brask_x4,Brask_x5,SHEET:Brask_x9 --must-pass Brask_x1
  EXPECT: CONTROL FLAGGED SHEETS
  EVIDENCE: automatic-evidence=v1; definition-sha256=9fdc39c9276b35e0c9a73f57918b97856750091c726a94ce30f172cc0228cd1c; exit=0; EXPECT=matched; output-sha256=567c6f90349df810533ba26eb88ecdc209c960c4e8835b2a3dadc7020b3bbe72; output-bytes=513; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G10: every line with 4 or more cuts is staged only comms, hail, PA, helmet or after-escape
  CHECK: node tools/gates/wp-033/check-index.mjs --rule cuts4
  EXPECT: 4+ CUTS FILTERED
  EVIDENCE: automatic-evidence=v1; definition-sha256=f38ba901acc3fe4f07ec92e42d025d65de0897254be990c75feea64e9cafd43d; exit=0; EXPECT=matched; output-sha256=34ddd81d4a31ae303f92e3d63e13d5ab17cddf4c9d8a7dbda0b557147b9cb4e4; output-bytes=125; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G11: the cut check flags a 4-cut line staged in person and passes clean rows (positive control for G10)
  CHECK: node tools/gates/wp-033/check-index.mjs --rule cuts4 --index tests/gates/WP-033/fixtures/index-bad.csv --must-flag FX_cuts4_inperson --must-pass FX_ok_bark,FX_ok_select
  EXPECT: CONTROL FLAGGED CUTS4
  EVIDENCE: automatic-evidence=v1; definition-sha256=a2f430fb95b7fce972b5201b0b7d9f9bcf8a4b510ac6639fd1aa2ac5d5733d5c; exit=0; EXPECT=matched; output-sha256=f8418dcd369898405689ee8104b291bad63d764fd62134b740d9c3f62931fd6f; output-bytes=75; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G12: no hunter's line (voiced, prop text or minor-hunter line) names another hunter (D139); reviewed allow-list entries are printed and a stale one fails
  CHECK: node tools/gates/wp-033/lint-dialogue.mjs --rule names
  EXPECT: D139 NAMES CLEAN
  EVIDENCE: automatic-evidence=v1; definition-sha256=489302ee9350034765a34ea5b3d1acdee1d7996b59817022f9423b2ab25b78f0; exit=0; EXPECT=matched; output-sha256=172e81ed1509613d10193a2a287b2cf8264fa8091f90646916938ac52dd984a1; output-bytes=340; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G13: the names lint flags a named hunter's line, a codename used as a word and a minor's line naming a named hunter, and passes a hunter naming himself (positive control for G12)
  CHECK: node tools/gates/wp-033/lint-dialogue.mjs --rule names --story tests/gates/WP-033/fixtures/lint-bad/story --allow-missing --no-allow --must-flag Brask_x1,Brask_x7,MIN01_first --must-pass Brask_x2,Brask_x3
  EXPECT: CONTROL FLAGGED NAMES
  EVIDENCE: automatic-evidence=v1; definition-sha256=b48255ba8a17ecb0a8d1bc0bfc10c62c1314137dd654f598bd19d230d2b5a27f; exit=0; EXPECT=matched; output-sha256=429da6811b01a685055b206e222b2c45c7e20557d83a2687b475c36355d39d09; output-bytes=348; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G14: no line or text of Marrick's refers to the Hollow Wake contract, its targets or its outcome (D139, D138)
  CHECK: node tools/gates/wp-033/lint-dialogue.mjs --rule marrick
  EXPECT: D139 MARRICK CLEAN
  EVIDENCE: automatic-evidence=v1; definition-sha256=f4ac216eb2a5b10a889a67e3607a4f1fff4d1ea7de941255e7fcc8131a38c7d1; exit=0; EXPECT=matched; output-sha256=9e1cd64a651f30f4886a7a7294a4dee49e95cca6ff5bb6b7c4eaefcac5f8fe42; output-bytes=81; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G15: the Marrick lint flags a contract line, a killed-my-crew line and a slate naming the bounty, and passes a clean line (positive control for G14)
  CHECK: node tools/gates/wp-033/lint-dialogue.mjs --rule marrick --story tests/gates/WP-033/fixtures/lint-bad/story --allow-missing --no-allow --must-flag Marrick_x1,Marrick_x3,CONTENT_Marrick_closingbeats_1 --must-pass Marrick_x2
  EXPECT: CONTROL FLAGGED MARRICK
  EVIDENCE: automatic-evidence=v1; definition-sha256=9db3fe382fcda1ab6604d33185f64f8a5597290255612c5411cb26271e8e90d3; exit=0; EXPECT=matched; output-sha256=0813c7da4b47bb02e4dd61d7fb855a3eeebd9645ca7ff7f5ab9cd8f3e7e05c9a; output-bytes=452; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G16: no line uses a gendered pronoun for the Broker and no Broker text states a gender (D135)
  CHECK: node tools/gates/wp-033/lint-dialogue.mjs --rule broker
  EXPECT: D135 BROKER CLEAN
  EVIDENCE: automatic-evidence=v1; definition-sha256=8ee17c2e0d2a1e1bce4c1d6c6c3d8730baf4dec96e03bb2f4698396a5c49a3c5; exit=0; EXPECT=matched; output-sha256=a1177bda92dbbf26c6b8c3ede5b7be8c9838976ddbfa431601abca25a9247b83; output-bytes=231; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G17: the Broker lint flags a pronoun in the same and the next sentence and two gendered Broker cards, and passes a clean line and card (positive control for G16)
  CHECK: node tools/gates/wp-033/lint-dialogue.mjs --rule broker --story tests/gates/WP-033/fixtures/lint-bad/story --allow-missing --no-allow --must-flag Brask_x4,Brask_x5,TEXT_Broker_B01_1,TEXT_Broker_B01_2 --must-pass Brask_x6,TEXT_Broker_B01_3
  EXPECT: CONTROL FLAGGED BROKER
  EVIDENCE: automatic-evidence=v1; definition-sha256=b6091d5380c060b18c372e4fa890bfed273cd4249c52772ef0070a5e9e68c070; exit=0; EXPECT=matched; output-sha256=5c09731619003b8e20e3a3dc025b988663084da3ff0c357fc669835c5c17bbc7; output-bytes=490; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G18: every voiced INFO's EditorID contains its index line ID and every SPLICE and TRIM INFO has one response (P-44)
  CHECK: node tools/gates/wp-033/check-index.mjs --rule edid
  EXPECT: INFO EDITORIDS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=e59bdaea93db6f3fb1472a02cb58e76cdd6b6cd7de8bc0cb112de2ea8e8eceb6; exit=0; EXPECT=matched; output-sha256=0aa2bd13e4c1b3b1b0fe03180b3e870a44161934d328bfb084ad6d4374604017; output-bytes=63; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G19: the EditorID check flags a wrong EditorID and a two-response SPLICE INFO (positive control for G18)
  CHECK: node tools/gates/wp-033/check-index.mjs --rule edid --index tests/gates/WP-033/fixtures/index-bad.csv --must-flag FX_edid_wrong,FX_edid_tworesp --must-pass FX_ok_bark,FX_ok_select
  EXPECT: CONTROL FLAGGED EDID
  EVIDENCE: automatic-evidence=v1; definition-sha256=c1a46c3e897482510d93599b000f8e96597212e31c3b6e0544133e04239141c9; exit=0; EXPECT=matched; output-sha256=28bd6a29a04561c2741e0d25d30c1f1d029f8312030970707de6c98a186ba78d; output-bytes=172; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G20: every non-scene voiced INFO carries its own speaker condition first (VO-13)
  CHECK: node tools/gates/wp-033/check-index.mjs --rule speaker
  EXPECT: SPEAKER FIRST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=f0f732ed29699a127a002e020d3af6da808b6759eda153a0a26c5eb956bb4040; exit=0; EXPECT=matched; output-sha256=3f700f480c2ffc90d3049cb6a2d53329466d3aef3359313c4c0e183470cbfc55; output-bytes=78; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G21: the speaker check flags a speaker condition not first and one naming another speaker (positive control for G20)
  CHECK: node tools/gates/wp-033/check-index.mjs --rule speaker --index tests/gates/WP-033/fixtures/index-bad.csv --must-flag FX_speaker_notfirst,FX_speaker_other --must-pass FX_ok_bark,FX_ok_select
  EXPECT: CONTROL FLAGGED SPEAKER
  EVIDENCE: automatic-evidence=v1; definition-sha256=b7ea7a1442c8cb153b2c43dafb40be2078fb3bc9ef27e25e6187357990bc20c7; exit=0; EXPECT=matched; output-sha256=9758a5b6b69af1be56e638922c3147788419b43b8d85bf615da70cd857325696; output-bytes=216; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G22: every voiced INFO in a shared topic has the dbg say OR condition with a unique id, and played-once and rate caps are our own resettable values with the engine's Say Once off (VO-16)
  CHECK: node tools/gates/wp-033/check-index.mjs --rule debug
  EXPECT: DEBUG SAY AND ONCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=9727ac357748f7b46673b0c2db0939b630b6da9ca0bd4a9d137fbd37e7c3a554; exit=0; EXPECT=matched; output-sha256=990ea537cd4665423b13d69ca79de56382220b4a0dad7e0a847046f345980895; output-bytes=73; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G23: the debug check flags a missing OR condition, the engine once flag, a cap that is not ours and a duplicate id (positive control for G22)
  CHECK: node tools/gates/wp-033/check-index.mjs --rule debug --index tests/gates/WP-033/fixtures/index-bad.csv --must-flag FX_debug_missing,FX_debug_engineonce,FX_debug_notown,FX_debug_dupid,FX_speaker_notfirst --must-pass FX_ok_select
  EXPECT: CONTROL FLAGGED DEBUG
  EVIDENCE: automatic-evidence=v1; definition-sha256=6d59413633ecba85e29115edf38d517ebed7763834f1cfe5f4e8efa031efefb6; exit=0; EXPECT=matched; output-sha256=972369d0286c9fcb17eb906e267f184f126f272da7e4c4fba01951adc6774ef3; output-bytes=531; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G24: every scene the index uses has an owner script that sets the result stage on end and on timeout and the abort stage on speaker death or unload, stops the scene before its speaker is disabled, and no phase sets a stage (VO-19)
  CHECK: node tools/gates/wp-033/check-records.mjs --rule scenes
  EXPECT: SCENE OWNERS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=9a849e372c5a51c33f2c247c32ccd5eae3a9ac850174c5d1e53dcdeb0cad98f9; exit=0; EXPECT=matched; output-sha256=50b9bb3e543dfafa0fff5b0ab08b6e88eb878a7a13575e6df6537f8665f9562a; output-bytes=64; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G25: the scene check flags a missing rule, a missing abort stage, a zero timeout, a phase that sets a stage, no stop before disable and an index scene with no row, and passes a clean row (positive control for G24)
  CHECK: node tools/gates/wp-033/check-records.mjs --rule scenes --doc tests/gates/WP-033/fixtures/records-bad.md --index tests/gates/WP-033/fixtures/records-index.csv --no-readme --must-flag scenes:rule-disable,FX_SCN_noabort,FX_SCN_timeout0,FX_SCN_phase,FX_SCN_nostop,FX_SCN_missing --must-pass FX_SCN_ok
  EXPECT: CONTROL FLAGGED SCENES
  EVIDENCE: automatic-evidence=v1; definition-sha256=5a3ca327706e53301c89e23381a522537666b1f72c73618ae943dcd545d32524; exit=0; EXPECT=matched; output-sha256=6eb7c3ab7ebd2ff7b2f9c9ca9535af555021e9d1d2b78a1b6445472363954e49; output-bytes=593; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G26: the record spec reports the number of WHOLE rows with a filtered staging, equal to the index's count, its story part equal to the README's statement, with a per-staging table that sums to it (VO-22)
  CHECK: node tools/gates/wp-033/check-records.mjs --rule filtered
  EXPECT: FILTERED WHOLE REPORTED
  EVIDENCE: automatic-evidence=v1; definition-sha256=ca9e6b45f9d32e9e418e866ab78711d1589ae3d8e4b9e722ea4f9d22776e7898; exit=0; EXPECT=matched; output-sha256=ddec919985ebbf79720b7de27d9fa0951a35aa2d7f66f2d557689d354c514d0a; output-bytes=124; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G27: the filtered-count check flags a wrong total, a wrong story part and a per-staging table that does not match (positive control for G26)
  CHECK: node tools/gates/wp-033/check-records.mjs --rule filtered --doc tests/gates/WP-033/fixtures/records-bad.md --index tests/gates/WP-033/fixtures/records-index.csv --no-readme --must-flag filtered:total,filtered:story,filtered:table-sum,filtered:staging:comms,filtered:staging:in-person/hail
  EXPECT: CONTROL FLAGGED FILTERED
  EVIDENCE: automatic-evidence=v1; definition-sha256=dc8cb9e7ed40c4599f60b85751ee612f141420d9f6f5f4c908d0ce6940ede40f; exit=0; EXPECT=matched; output-sha256=2982239f09cd5cac53a009ca65f4231f5dc25a86dee516339f693b34b035d353; output-bytes=391; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G28: the record spec says how a player-choice phase with no audio is timed: phase end, a hold in seconds, the timeout while waiting, and the G-26c pass and fail cases (VO-20)
  CHECK: node tools/gates/wp-033/check-records.mjs --rule choice
  EXPECT: SILENT CHOICE TIMING OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=7b1705b0fd04775f578a3a013460cc65c6e67342ade00cc2042e1c8e6b6a2d99; exit=0; EXPECT=matched; output-sha256=35e1dc456758c7baf9c106add38e4ea072c83578f4a677f56e3e4377befa46d1; output-bytes=46; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G29: the timing check flags a missing G-26c fail row and a hold with no time (positive control for G28)
  CHECK: node tools/gates/wp-033/check-records.mjs --rule choice --doc tests/gates/WP-033/fixtures/records-bad.md --must-flag "choice:if G-26c fails,choice:hold-value" --must-pass "choice:phase ends"
  EXPECT: CONTROL FLAGGED CHOICE
  EVIDENCE: automatic-evidence=v1; definition-sha256=8e6b2b71bd9211eb15b08b5650f346fe5e97ebd3298b0e8dc24da1a34f182a9e; exit=0; EXPECT=matched; output-sha256=b45c957c5322fcfcd9fe1bfd1b154806927c47a0de7468d58a8dac87f05abf21; output-bytes=173; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G30: docs/bark-policy.md covers every cast voice type and each minor's voice type, lists every bark subtype each has in the transcripts with a decision, and masks the D24 guard subtypes (P-38, VO-12)
  CHECK: node tools/gates/wp-033/check-bark-policy.mjs
  EXPECT: BARK POLICY COVERS CAST
  EVIDENCE: automatic-evidence=v1; definition-sha256=7d8cd770ba8d8f267326f3290090d82dfdfa41751f05686789c3d56479397c81; exit=0; EXPECT=matched; output-sha256=2e57e16799a39ab7fff6a80ed6475eb9a12190e94219130d7e41162397e6f4b0; output-bytes=134; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G31: the bark check flags a missing cast voice type, a missing minor voice type, an inherited guard subtype, an unknown decision, a summary mismatch and a subtype the transcripts lack, and passes a vanilla actor's section (positive control for G30)
  CHECK: node tools/gates/wp-033/check-bark-policy.mjs --doc tests/gates/WP-033/fixtures/bark-bad.md --must-flag "vt:crimsonfleetmale01,vt:spacermale03,vt:genericfemale10,genericfemale10:Ally Killed,genericfemale10:Hit,genericmale02:Fixture Subtype" --must-pass vt:npcmdelgado
  EXPECT: CONTROL FLAGGED BARKS
  EVIDENCE: automatic-evidence=v1; definition-sha256=7fb7b30933a0a026afa8646603bbc68d69ae0f82b1ca6288b5b6ad92850c11f5; exit=0; EXPECT=matched; output-sha256=c6be5f878b8c6df95fb0c498cd3f49a692ab53793fc3258547fc4a839bd2ecb7; output-bytes=11958; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G32: the index has an emotion column with a value and its source on every voiced row (VO-30)
  CHECK: node tools/gates/wp-033/check-index.mjs --rule emotion
  EXPECT: EMOTION FILLED
  EVIDENCE: automatic-evidence=v1; definition-sha256=a43ed051bc32202b3b3b5e39a9d43015382b5f88a7f4013192ccca6149ab04d1; exit=0; EXPECT=matched; output-sha256=18aa60ce2cb3b6910b0a16462942dba95761832bc2f0cd4c51b2ee25e1d033f8; output-bytes=103; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G33: the emotion check flags a voiced row with no emotion (positive control for G32)
  CHECK: node tools/gates/wp-033/check-index.mjs --rule emotion --index tests/gates/WP-033/fixtures/index-bad.csv --must-flag FX_emotion_empty --must-pass FX_ok_bark,FX_ok_select
  EXPECT: CONTROL FLAGGED EMOTION
  EVIDENCE: automatic-evidence=v1; definition-sha256=5e3cb521926ec559b00e1b0b2ba8089bd7cd1f1ef1e49b4514ab4ce690532a54; exit=0; EXPECT=matched; output-sha256=dd3332f7002998a57cca08953a67cec9b0a9480af11f2a42d8a3f15b7b49fd92; output-bytes=105; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G34: audio is keyed by build hash and staging and no two rows with the same key point to different masters (VO-28)
  CHECK: node tools/gates/wp-033/check-index.mjs --rule audiokey
  EXPECT: AUDIO KEYS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=5c9dc62416b52ce2d7f6b459e459f0c9f76443490a058143b34371d11fad016f; exit=0; EXPECT=matched; output-sha256=0a138005243fa18857f5732e013d3c5278d764ba329d6c6b7b3cefc56e2fcb7d; output-bytes=81; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G35: the audio key check flags two rows with one key and different masters (positive control for G34)
  CHECK: node tools/gates/wp-033/check-index.mjs --rule audiokey --index tests/gates/WP-033/fixtures/index-bad.csv --must-flag FX_audiokey_b --must-pass FX_ok_bark,FX_ok_select
  EXPECT: CONTROL FLAGGED AUDIOKEY
  EVIDENCE: automatic-evidence=v1; definition-sha256=929a42b01e47350cf6085ff8e7a54c196ccc66ae5a1554d8d8bd1b09c4c3f3f5; exit=0; EXPECT=matched; output-sha256=1799c37dd4bb57f757c0b9112f720d8bf880955ec2bd3e4b0aa3e6804d083532; output-bytes=433; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G36: docs/dialogue-records.md is marked DRAFT until WP-023 has a G-26a, G-26b, G-26c and G-38 result (P-41)
  CHECK: node tools/gates/wp-033/check-records.mjs --rule draft
  EXPECT: RECORDS DRAFT MARKED
  EVIDENCE: automatic-evidence=v1; definition-sha256=662ea6710f68a47810e50939db814e12eb4da8cd0a53241a395dbb5217e0e4e9; exit=0; EXPECT=matched; output-sha256=1d8dd4534678f799e6ccab855d382d1a97d18283bd4d4609e6c3c3fb3fadde66; output-bytes=204; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G37: the draft check flags a spec with no marker (positive control for G36)
  CHECK: node tools/gates/wp-033/check-records.mjs --rule draft --doc tests/gates/WP-033/fixtures/records-bad.md --must-flag draft:marker,draft:WP-023,draft:G-26a,draft:G-26b,draft:G-26c,draft:G-38
  EXPECT: CONTROL FLAGGED DRAFT
  EVIDENCE: automatic-evidence=v1; definition-sha256=dd95391e1890a6856b4facc85242ed59fc2775498c4b4fdc84a778aa63609a7a; exit=0; EXPECT=matched; output-sha256=11977ac9423df376611d9658de878851003b5767496c41953861f2717af92a55; output-bytes=381; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G38: the voice-type assignments in the record spec equal the README voice table, each minor's voice type and the index
  CHECK: node tools/gates/wp-033/check-records.mjs --rule voicetypes
  EXPECT: VOICE TYPES MATCH
  EVIDENCE: automatic-evidence=v1; definition-sha256=ddc87412c311a946f8e417f9e8a462b1151108cac832af1b07dafae43624422e; exit=0; EXPECT=matched; output-sha256=fcefa40bfaaf43b97675cb0dff5ad49913b6649e7d9ba307a79ae05300ca8514; output-bytes=71; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G39: the voice-type check flags a wrong voice type and a speaker with no voiced row, and passes a correct minor row (positive control for G38)
  CHECK: node tools/gates/wp-033/check-records.mjs --rule voicetypes --doc tests/gates/WP-033/fixtures/records-bad.md --index tests/gates/WP-033/fixtures/records-index.csv --no-readme --must-flag voicetypes:Brask,voicetypes:Ghost --must-pass "voicetypes:MIN01 Hob Callow"
  EXPECT: CONTROL FLAGGED VOICETYPES
  EVIDENCE: automatic-evidence=v1; definition-sha256=754bd715d3474012e684deb2d2e7ea6c9c37126243a98c541ec8f6b6034d60d9; exit=0; EXPECT=matched; output-sha256=ed3239fe96a7a1cdb4dfb1f3bcfd97adca167864e3fd8eaa49698155bf8d0b84; output-bytes=251; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G40: no file this leaf owns holds the banned rival word
  CHECK: node tools/gates/wp-033/check-banned-word.mjs
  EXPECT: BANNED WORD ABSENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=4e0f66e06fca4bf7acf5c76ede0c1cc80ed6b35fb3a73f37e30a4ff73c8e171f; exit=0; EXPECT=matched; output-sha256=9811467816e9017f4a2b58a0241619cb4aefa4a3e7992b0bb85b61e0b5e83af4; output-bytes=37; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries

- [x] G41: the banned-word scan flags a temp file holding the word and passes a clean one (positive control for G40)
  CHECK: node tools/gates/wp-033/check-banned-word.mjs --control
  EXPECT: CONTROL FLAGGED BANNED WORD
  EVIDENCE: automatic-evidence=v1; definition-sha256=1e37cddf0c584f980ae44d457b390194082d153ef6f04874de4cbeac63cfcada; exit=0; EXPECT=matched; output-sha256=92faa647c5ad225d7cca81a0cf8e2489185a2fe6ce0ff0716547765b737dde75; output-bytes=28; shell=/bin/sh; cwd=/home/user/wp-033/repo; path=5fd2dd24cc46/16 entries
