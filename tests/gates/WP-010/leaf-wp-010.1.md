# Gates: leaf-wp-010.1 WP-010 Read-only lookup pass, cloud part (lookup list, SF1Edit scripts, gate tools, cloud answers, research, bor run sheet)

OWNS: tools/xedit/wp010-lookups.csv, tools/xedit/make-wp010-lookups.mjs, tools/xedit/SkTr_WP010Records.pas, tools/xedit/SkTr_WP010Refs.pas, tools/xedit/SkTr_WP010RefBy.pas, tools/gates/wp-010/**, tests/gates/WP-010/**, docs/parts/WP-010/**

Scope: everything of WP-010 the cloud can build and decide. That covers:
- the machine-readable lookup list of every item in the Outputs and Added outputs lines, and the read-only SF1Edit scripts generated from it;
- the Node gate tools that check the PC results, with positive-control fixtures;
- the cloud answers (dialogue export, CK fragment file names, first-pass raw data, the vanilla Papyrus sources of the public mirror; no vanilla file committed, D220);
- the research second-pass section, notes and CSV, and the INDEX.md row;
- the bor run sheet and the draft ledger of leaf 010.2.

The SF1Edit runs themselves, and so the full Acceptance, are leaf 010.2 on bor (not available now; SF1Edit opens a window).

WP-010 block (MASTER-PLAN, copied 2026-12-11; snapshot tests/gates/WP-010/wp-010-block.md):

> **WP-010 Read-only lookup pass (xEdit + script sources)**
> - F/D: G-01, G-02, G-16, G-17, G-18, G-23, G-29, G-32, G-33, G-34, G-35, G-36, G-37, G-39..G-48 inputs; F-08, F-10, F-12, F-13, F-37, F-47, F-49, F-53, F-61, F-62, F-73, F-74, F-75, F-85 · D26, D52, D53, D54, D67, D68, D69, D70, D84, D94, D73, D75, D90, D122, D132, D133, D134, D137, D148, D151, D153, D160, D161, D162, D163, D164, D167
> - Depends: 002 · Runs: C (write .pas scripts and the lookup list), PC-X (B2)
> - Inputs: `research/xedit-lookups/README.md` (method and first-pass results; already answered there and not to be repeated: leaders' Essential/Protected flags and LC088 aliases, Mantis marker AV and condition forms, Razorleaf and armor IDs, legendary GBFMs, the Wanted Poster Display hook and system quest, mission-board SM nodes and the CF kiosk condition, Aja Mamasa, COM_Affinity records), `research/trackers-alliance/03`, `05`, `research/events-and-hunt/events-and-feeling-hunted.md`, `story/narrative/artifact-trigger-table.md`, `research/xedit-lookups/artifact-count.md` (§6 lookup list).
> - Outputs: `research/xedit-lookups/` second pass (CSV + README section): crime factions; security factions per city; script sources read for `SFBGS003_WantedPosterQuestScript`, `SFBGS003_SQ_WantedPostersQuestScript`, `SFBGS003_SQ_Bounty_QuestScript`, `CompanionAffinityScript`; quest IDs and stages for: CF questline and endings, Vigilance brig, MQ204, Entangled, Revelation, Unity/MQ305, Kryx's Legacy assaults, Scaled Citadel, Captain's Bounty, Exorcism, All That Money Can Buy, No Sudden Moves, Burden of Proof outcomes, Mathis, Rake, Estelle blame, Ron Hope, Ryujin outcomes, Unearthed, Starborn cruise interdiction, `SE_Player_KT_Trait_Wanted*` and their chance globals; Trackers kiosk refs; The Key board kiosk and Shinya Voss chair positions; Unity/NG+ counter and Artifact count sources. Added 2026-12-09: how The Key is gated: CF01/CF02 stages, docking, load doors, DialogueCFTheKey 00015358, every writer of `MissionBoardAccessAllowed_CF` 00368BF1 (G-32); SFTA00 stages incl. 1900 and SFBGS003_MiscPointer stages (G-36); Artifact forms and where the player holds them (G-37); script sources `CompanionAffinityScript`, `companionaffinityeventsscript` (G-34) and the poster scripts (G-35). Added 2026-12-09 (D141-D168): the record side of G-39..G-48 (CF02 done-stage; *Legacy's End* Fleet ending; SFTA00 and SFBGS003_MiscPointer stages and their writers for a scripted join; each sfta mission quest and completion stage; MQ101/MQ104B Fleet NPCs and stage windows; the Wanted trait perk and every remover; *Peacemaker*; the Starjacker callsign) and the Artifact list in `artifact-count.md` §6 (G-37: stage per MQ quest, `Artifact_*` forms, Armillary and Lodge collection). `SE_Player_KT_Trait_Wanted*` chance globals are no longer needed (G-08 retired, D162). Dropped 2026-12-09 (D212: Juno Sayle always leads, so G-17, G-33, G-42 and G-43 are retired): the scripts that remove Essential from Naeva, Estelle and Rokov, the LC088_Vigilance alias conditions, *Absolute Power*'s Estelle stage and *Naeva's Revenge*'s completion. The quest IDs of *Absolute Power* and *Naeva's Revenge* are still looked up for the `ABS-PWR` and `NAEVA` saves only if `plan/02` keeps them.
> - Outputs (repo, once it exists): `tools/xedit/` lookup scripts, `tools/gates/wp-010/**`, `tests/gates/WP-010/**`.
> - Added outputs 2026-12-09 (final audit RT-12, RT-26, RT-33, read only): the vanilla boarding-encounter quests and the conditions or keywords that select a ship for them; a location keyword table for the director's classifier (settlement, city, POI, outpost, ship interior, station, orbit, system ownership) with 3 example locations each; the hail stages and scene of `SE_Player_KT_Trait_Wanted` and the structure of `OE_KMK_HostileHumans_Ship`.
> - Acceptance: every item has a FormID (plugin-local, 4 hex digits for an `FD` medium plugin, 3 for a small master; final audit P-39, RT-31), EditorID and source plugin, or "not found" with the search used; no files changed in game or MO2 (before/after snapshot as in the first pass); INDEX.md row updated.

Flags on the cited D-rows: D70 is Superseded by D230 (the block still cites D70); D52, D53 and D94 are "Decided (implementation pending)". The other cited D-rows are Decided.

Acceptance clause -> gate:
- "every item has a FormID (plugin-local, 4 hex digits for an FD medium plugin, 3 for a small master), EditorID and source plugin, or 'not found' with the search used":
  - the checker and its rules are proven here (G8-G13);
  - the cloud answers are valid (G12);
  - the full check is leaf-wp-010.2 B2-B4.
- "no files changed in game or MO2 (before/after snapshot as in the first pass)":
  - the checker is proven here (G18-G19);
  - the run is leaf-wp-010.2 B5-B6;
  - the scripts cannot write (G4, G5, G7).
- "INDEX.md row updated": G14-G15 (cloud row); leaf-wp-010.2 B8 (PC results).

Outputs -> gates:
- every Outputs / Added outputs clause has lookup items: G1-G3;
- the tools/xedit lookup scripts: G4-G7;
- research second pass: G14-G15;
- tools/gates/wp-010/** and tests/gates/WP-010/**: all gates;
- the banned word is absent: G16-G17;
- run sheet and PC ledger: G20-G22.

- [x] G0: this ledger passes strict lint with no error and no warning (every gate here is runnable)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-010.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=61de271c36f2bf51d876475a136bdf73c6e68e92c74df1d240ca9df1d63afc9c; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G1: the committed WP-010 block snapshot equals the block in plan/MASTER-PLAN.md now
  CHECK: node tools/gates/wp-010/check-block.mjs
  EXPECT: BLOCK SNAPSHOT MATCHES
  EVIDENCE: automatic-evidence=v1; definition-sha256=12ddf570bd0f36de6df68f01d9cbfdfda0c233512ed10b980452a9c71263182f; exit=0; EXPECT=matched; output-sha256=d7c4591e2fc0d78acbb0d68b58e2209dcaf8085b6703e4af1a094befa6d454c4; output-bytes=23; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G2: every word of the Outputs, Outputs (repo) and Added outputs lines is quoted in the clause map, and every clause key has at least one lookup item (and every item's clause is mapped); list rows are well formed
  CHECK: node tools/gates/wp-010/check-clauses.mjs
  EXPECT: CLAUSES COVERED
  EVIDENCE: automatic-evidence=v1; definition-sha256=bd783a56b540e26e80281f8cd38ab433056c845dbbdc563629002e9fc4a58619; exit=0; EXPECT=matched; output-sha256=f8f7490a2590139c78dab35b4561ee4b858b23fefda9df9249a8b5414f1aaced; output-bytes=16; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G3: positive control for G2: a clause map with a quote not in the block and a dropped clause line is flagged for both
  CHECK: node tools/gates/wp-010/check-clauses.mjs --map tests/gates/WP-010/fixtures/clause-map-bad.md --must-flag E_QUOTE,E_LEFTOVER
  EXPECT: CONTROL FLAGGED E_QUOTE,E_LEFTOVER
  EVIDENCE: automatic-evidence=v1; definition-sha256=7020f05541edce8ea407e93e50ac426a18bc0adcdfc0268380b4caadf5c4f411; exit=0; EXPECT=matched; output-sha256=cbeb5e4d2b8d8f8e5414a663468d1e3a5c993eb015a3d7950b44a38328942ebf; output-bytes=195; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G4: the three generated SF1Edit scripts are read-only (own scan of readonly-rules.json and sktr_xedit.py check-script), ASCII and CRLF, balanced, named for their files, save exactly one report into SkTr-reports, use only documented API identifiers, and are what the generator makes from the lookup list now
  CHECK: node tools/gates/wp-010/check-pas.mjs
  EXPECT: WP010 PAS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=4b60fa17cfecb8068435c40f0052cad2c58ae32b1d9a55de5761f801c7a4275e; exit=0; EXPECT=matched; output-sha256=13cfc8c1e04f91358582c6a40fdf4adb5b8fa5fb16a8d3ffecffcce55ff14b55; output-bytes=113; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G5: positive control for G4: a fixture script with write calls, LF line ends, a wrong unit name, a second SaveToFile, an unbalanced begin and an unknown identifier is flagged by every rule, including sktr_xedit.py
  CHECK: node tools/gates/wp-010/check-pas.mjs --dir tests/gates/WP-010/fixtures/pas-bad --must-flag E_WRITE,E_BYTES,E_STRUCT,E_NAME,E_SAVE,E_API,E_PYCHECK
  EXPECT: CONTROL FLAGGED E_WRITE,E_BYTES,E_STRUCT,E_NAME,E_SAVE,E_API,E_PYCHECK
  EVIDENCE: automatic-evidence=v1; definition-sha256=cd49687349c33654f394de34b10810b42c4e6b40be91beae4e52f506c15da108; exit=0; EXPECT=matched; output-sha256=45e932e446853c66ecf4d8b11f3a09042507502084af2b29c9eec1ac01114117; output-bytes=1273; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G6: positive control for G4 (generator in step): a lookup list with one more row makes the committed scripts stale
  CHECK: node tools/gates/wp-010/check-pas.mjs --list tests/gates/WP-010/fixtures/list-stale.csv --must-flag E_STALE
  EXPECT: CONTROL FLAGGED E_STALE
  EVIDENCE: automatic-evidence=v1; definition-sha256=07aed52618a48fedcf5d5b2e6e106cfc8807b8d2c0a85bfad49a500e231023c9; exit=0; EXPECT=matched; output-sha256=0ddeb2fdf63b22b0bb5220e469c69378f08e40c0fb0dd3eb9dbdc10b1779b9f8; output-bytes=226; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G7: the generator's own check agrees that the committed scripts are in step with the lookup list
  CHECK: node tools/xedit/make-wp010-lookups.mjs --check
  EXPECT: WP010 SCRIPTS IN STEP
  EVIDENCE: automatic-evidence=v1; definition-sha256=2162f0f8c843a06d65e4288bea0424fcaf4d2e3c8856a6d1fa5e9ab6f54f3982; exit=0; EXPECT=matched; output-sha256=234c72b2b164eac834fcb366d187341ea1a9c9f4640cf69f4ab1393bf6d039b0; output-bytes=22; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G8: the bor result path works end to end on fixture reports built from the lookup list: parse-report merges the three reports, check-results --complete accepts them, and the found, not-found, row and stage counts equal the fixture's expected.json (full, medium FD and small FE plugins)
  CHECK: node tools/gates/wp-010/check-pipeline.mjs
  EXPECT: PIPELINE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=24dd6ac6f4843cf7ec35c1a59171cd9e204d33771b64bac1a8b4777f62cd2414; exit=0; EXPECT=matched; output-sha256=a3022966e54e6e302971a368397b3f10a9ec703d8f8cd1a141de690e45937e0f; output-bytes=62; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G9: positive control for G8 (whole reports): a records report cut before its END line is refused
  CHECK: node tools/gates/wp-010/parse-report.mjs --records tests/gates/WP-010/fixtures/reports/records-cut.txt --out tests/gates/WP-010/fixtures/never-written.csv --must-flag E_REPORT
  EXPECT: CONTROL FLAGGED E_REPORT
  EVIDENCE: automatic-evidence=v1; definition-sha256=8f726aa0c0cb6be20e7caaeef8f6f441020fd11221fb47c4cd6b6c2d62a09c35; exit=0; EXPECT=matched; output-sha256=eb0d697b2a19455a8c4d7b1533dead9f9336bd53b3cda6bc45e0ee3ef37a41e9; output-bytes=93; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G10: positive control for the Acceptance rules: a bad results file is flagged for wrong digit count, wrong slot, local ID not matching the FormID, not-found without the search, unknown item, one plugin with two kinds, missing EditorID and, with --complete, missing items
  CHECK: node tools/gates/wp-010/check-results.mjs tests/gates/WP-010/fixtures/results-bad.csv --complete --must-flag E_DIGITS,E_SLOT,E_LOCALMISMATCH,E_NOSEARCH,E_UNKNOWN_ID,E_KINDCLASH,E_EDID,E_MISSING_ITEM
  EXPECT: CONTROL FLAGGED E_DIGITS,E_SLOT,E_LOCALMISMATCH,E_NOSEARCH,E_UNKNOWN_ID,E_KINDCLASH,E_EDID,E_MISSING_ITEM
  EVIDENCE: automatic-evidence=v1; definition-sha256=fc2c93d6195b37b128402e52dcff3158ea1c34954561c5895d6742d85156339d; exit=0; EXPECT=matched; output-sha256=8b8133f4ecce994707f8987a6dd14b1fa1eb7be2ae706ab8738f1bdd0fdeb399; output-bytes=8800; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G11: positive control for G12 (rows only, no --complete): the same bad file is flagged without the completeness rule
  CHECK: node tools/gates/wp-010/check-results.mjs tests/gates/WP-010/fixtures/results-bad.csv --must-flag E_DIGITS,E_SLOT,E_LOCALMISMATCH,E_NOSEARCH,E_UNKNOWN_ID,E_KINDCLASH,E_EDID
  EXPECT: CONTROL FLAGGED E_DIGITS,E_SLOT,E_LOCALMISMATCH,E_NOSEARCH,E_UNKNOWN_ID,E_KINDCLASH,E_EDID
  EVIDENCE: automatic-evidence=v1; definition-sha256=7d310b7f329d51e007c70e55056363e24e87663a59d339cbe24bd44db2619170; exit=0; EXPECT=matched; output-sha256=833c3f86b6feb444e2efe337489a27e8a4fe45f924fe3dec41e81289efdf58b7; output-bytes=837; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G12: the cloud answers keep every Acceptance rule row by row: each found row has signature, EditorID, plugin, plugin kind and a local ID of that kind's digit count, and each row names its source
  CHECK: node tools/gates/wp-010/check-results.mjs tests/gates/WP-010/cloud-answers.csv
  EXPECT: RESULTS ROWS VALID
  EVIDENCE: automatic-evidence=v1; definition-sha256=3095958d0c2d892c95aed509dc34594a4fbde614789ac93fc0d0bf5007cf8d80; exit=0; EXPECT=matched; output-sha256=2543cf761dffaf2a125aa385cd7afde29ff9883aa0ef4460447986bb480cbb7a; output-bytes=64; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G13: the cloud answers merge with fixture reports in the parser without an unknown item (the bor merge path with --cloud)
  CHECK: node tools/gates/wp-010/parse-report.mjs --records tests/gates/WP-010/fixtures/reports/records.txt --cloud tests/gates/WP-010/cloud-answers.csv --out .unlazy/m0/wp010-merge-check.csv
  EXPECT: PARSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=be053399da8f7c547d4aee37e48350256d875020b2e4cb58d8b7f62095d7d549; exit=0; EXPECT=matched; output-sha256=c66257f2c364ee12e3907b3341f63e14ff25455f1b56a26893ccb4662add93ad; output-bytes=25; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G14: research output and acceptance "INDEX.md row updated" (cloud part):
  - the INDEX.md xedit-lookups row names the WP-010 second pass and both new files;
  - README section 7 exists and names the list, the run sheet and the new files;
  - 7_script_sources.md names the mirror commit and holds no vanilla script header;
  - 7_second_pass_cloud.csv equals the committed cloud answers.
  CHECK: node tools/gates/wp-010/check-research.mjs
  EXPECT: RESEARCH UPDATED
  EVIDENCE: automatic-evidence=v1; definition-sha256=d9d0d455fabe1e5d86278cc8232cb4a16ab4767afd8576c489b7bd7cdfbad34a; exit=0; EXPECT=matched; output-sha256=5b541b0af4e52555798344d5357c935fd9cdc0623b83b308606e90b690382693; output-bytes=45; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G15: positive control for G14: a project folder with the old INDEX row, no section 7, no notes and a different CSV is flagged on all four
  CHECK: node tools/gates/wp-010/check-research.mjs --project tests/gates/WP-010/fixtures/project-bad --must-flag E_INDEX,E_README,E_NOTES,E_CSV
  EXPECT: CONTROL FLAGGED E_INDEX,E_README,E_NOTES,E_CSV
  EVIDENCE: automatic-evidence=v1; definition-sha256=8d4b7f2a0ab7944f1ede13d0d261688b2b5618e1269e23b773f5d426d7380ebd; exit=0; EXPECT=matched; output-sha256=91335d32f2e87d6b257e686c761409949ec3c118b056c228590666e0c3db798c; output-bytes=509; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G16: the banned word appears in no file this leaf owns, in no WP-010 research file and not in README section 7
  CHECK: node tools/gates/wp-010/check-banned.mjs
  EXPECT: NO BANNED WORD
  EVIDENCE: automatic-evidence=v1; definition-sha256=97210d07d6cbbbd65c50c3df0f673686b913302f3a1514f53e7a740bded85921; exit=0; EXPECT=matched; output-sha256=807f1cfb6c75273953e5afe1feb1d3b104f3e93e61e5857c93344161efa65eb9; output-bytes=54; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G17: positive control for G16: the control file (word stored reversed) is flagged
  CHECK: node tools/gates/wp-010/check-banned.mjs --control tests/gates/WP-010/fixtures/banned-control.txt --must-flag E_BANNED
  EXPECT: CONTROL FLAGGED E_BANNED
  EVIDENCE: automatic-evidence=v1; definition-sha256=35c951eec94a067eaf2e08433f14afd82af40c21f0e58f74b1534b4458639efd; exit=0; EXPECT=matched; output-sha256=467594d260a1040e858011143b30976eb316f240ea14205e196105a0f2ab2dc1; output-bytes=93; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G18: the snapshot comparer passes two identical sktr-listing v1 snapshots
  CHECK: node tools/gates/wp-010/check-unchanged.mjs --before tests/gates/WP-010/fixtures/listing-before.txt --after tests/gates/WP-010/fixtures/listing-before.txt
  EXPECT: SNAPSHOTS UNCHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=2fcb415c3c3e07a09694eca31db6965e39b450aacb812b93743c9a70989c4e37; exit=0; EXPECT=matched; output-sha256=bf6ee2ecc8a3a857a801ebec895546e07ded22b80b31a090faba36b9e2ccb9b2; output-bytes=74; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G19: positive control for G18: a changed and an added file are flagged
  CHECK: node tools/gates/wp-010/check-unchanged.mjs --before tests/gates/WP-010/fixtures/listing-before.txt --after tests/gates/WP-010/fixtures/listing-after-changed.txt --must-flag E_CHANGED,E_ADDED
  EXPECT: CONTROL FLAGGED E_CHANGED,E_ADDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=43e996ae7020834812c7f1126a577727840eb6ab091da0ebaf42d3d4ed457657; exit=0; EXPECT=matched; output-sha256=03e2e1feb33d4f9f82b130823824564b312d2b3a787ff935cc7b23b020ea837f; output-bytes=231; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G20: the bor run sheet and the 010.2 ledger fit:
  - every script the sheet runs exists;
  - the commands are cmd.exe text-only (no pipes into grep/tail, venv Python only, backslash paths);
  - every evidence file a 010.2 CHECK reads is written by the sheet;
  - every 010.2 gate is open and marked for the PC run.
  CHECK: node tools/gates/wp-010/check-runsheet.mjs
  EXPECT: RUN SHEET MATCHES LEDGER
  EVIDENCE: automatic-evidence=v1; definition-sha256=a72ed3eab063812449c332bdfddf7a9c288baa06b91ec6331c84b7aa89629435; exit=0; EXPECT=matched; output-sha256=b2b9c2d3ec97ff28e1821b8853e1fb8e5ee5fee5e3321b5a47b4d6a92929a27c; output-bytes=71; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G21: positive control for G20: a bad sheet and ledger are flagged on all four rules
  CHECK: node tools/gates/wp-010/check-runsheet.mjs --sheet tests/gates/WP-010/fixtures/runsheet-bad/bor-run.md --ledger tests/gates/WP-010/fixtures/runsheet-bad/leaf.md --must-flag E_MISSING,E_SHELL,E_EVIDENCE,E_DRAFT
  EXPECT: CONTROL FLAGGED E_MISSING,E_SHELL,E_EVIDENCE,E_DRAFT
  EVIDENCE: automatic-evidence=v1; definition-sha256=db11909aeaaa303cb2a24ebb4d13ebad953af15e0a7f38ed050e8e3cf5a25ee0; exit=0; EXPECT=matched; output-sha256=72a9b183212dab3964ad84477ca1932aa87d76f3d0baaa6b4f963ea6709495ba; output-bytes=773; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries

- [x] G22: the 010.2 draft ledger passes strict lint with only its two manual-gate warnings
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-010/leaf-wp-010.2.md --manual B7,B8
  EXPECT: LEDGER LINT OK manual=2
  EVIDENCE: automatic-evidence=v1; definition-sha256=3fdb9ff3e1f4199b50d141fa9fb20a7f35c16a57937d96156cbb4c7ad3ad7b9d; exit=0; EXPECT=matched; output-sha256=affc9f8accd0c091d20132c23f2af10913fc1e24aa288afec5442802cc3c9d62; output-bytes=24; shell=/bin/sh; cwd=/home/user/wp-010; path=3925ec8dfea3/16 entries
