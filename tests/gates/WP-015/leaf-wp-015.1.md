# Gates: leaf-wp-015.1 ship spawning, legendary copy, boarding, signature ships, landing (cloud: ship tool, harness, deciders, bor run sheet)

OWNS: tools/gates/wp-015/**, tests/gates/WP-015/**, docs/parts/WP-015/**, tools/records/records.config.json (the WP-015 block entry only)

Scope: the cloud half of WP-015 (both plan leaves): a text-only ship-record tool (tools/gates/wp-015/ships, Mutagen 0.54.4, .NET 10) that copies a vanilla ship's GBFM with childless copies of its blueprint cell records (b23: the WP-016 design PROVEN on bor b22; a whole copy with the cells' ~13,000 refs and navmeshes cannot fit the block) and its captain into dev-only plugins inside the WP-015 FormID block 001000-0011FF (plugin A a plain medium master, plugin B a BlueprintShips- companion with the 0x800 bit, a one-Global mode plugin), with xunit tests and a mutant control; a dev-only harness plugin spec (records generator: quest with ten vanilla-layout aliases, keyword, the Message-form hail) and its harness script covering every program (ships, dock, guard, soak, control, g60, g61, hail, long); the deciders that turn the harness logs, the build report and the save sizes into Yes/Partial/No answers, tested on good, bad and incomplete evidence trees; the bor-evidence, plugin-byte, run-sheet and hygiene checkers with positive controls; the bor runner and its tests; the bor run sheet docs/parts/WP-015/bor-run.md; the draft ledgers leaf-wp-015.2 (plan leaf 1) and leaf-wp-015.3 (plan leaf 2). Deviation from the block's "built in the CK": the ship records are copied text-only (bor-run.md "Why no Creation Kit"); the dialogue hail and a new ship design are questions for Stephen there.

WP-015 block (MASTER-PLAN, copied 2026-12-20; snapshot tests/gates/WP-015/wp-015-block.md): Gates G-13, G-04, G-20 with leaf 1 (G-13, G-04, G-20, the ship release guard B8) and leaf 2 (G-60, G-61, the ship records' file and companion plugin RT-23, the hail RT-33), and the dbg probe through the G-13 cycles (TP-19).

F/D read: F-25 (signature ships and hull stages; Camulus copy never ownable D184), F-32 (space encounters; CanReleaseShip, cleanup pending, all ship removal through the guard), F-35 (boarding), D42, D43, D60 (stolen flag), D214 (masters Starfield.esm and SFBGS003.esm), D223-225 (N20 fallbacks pre-approved).

Acceptance clause -> gate: G-04 "a copied Camulus GBFM in our plugin ... nothing in Starfield.esm is overridden" -> G1, G1c (the copy owns childless copies of its blueprint cells and links them; without the cell the link and master stay), G11b, G11c (the evidence checker reads the tool's real inspect/build layouts and refuses a copy without its own childless cells), G6, G6c (plugin bytes: no override, IDs in block, flags), bor leaf-wp-015.2 B1-B3p, B7, B13; "spawns, flies, fights with our captain" -> G2 (harness: spawn, describe, fight, captain check), G8 (the g04 decider), bor B13; G-13 "50 cycles, 10 boardings, travel/save/quit/load every 10, dev minus vanilla within 100 KB, dbg audit 0, FormID counter recorded, last 10 on LONG" -> G2 (harness: soak, control, long programs; no reference held in a script variable E_VAR; every spawn tagged E_KEYWORD), G8 (g13, probe and long deciders), G11 (runner: chained sessions, sizes median of three), bor B10-B12, B16-B18; G-20 -> G2, G8, bor B8, B14; release guard -> G2 (E_GUARD), G8, bor B9, B15; G-60, G-61, records' file, companion, hail -> G2, G8, bor leaf-wp-015.3 C1-C8. Brief items: FormID block in tools/records/records.config.json -> G4, G7; Papyrus rules and checker -> G3; vanilla alias layout -> G5; bor run sheet with exact commands, windowless/PC-free parts and questions for Stephen -> G12, G12c; draft bor ledgers -> G13; gate-check output only through the redacting wrapper -> G12 and G14; no banned word, no binaries, no personal data -> G15, G15c. b24 pilot-variant run (our Camulus copy flown by the vanilla pilot, built as a record behind the plan option pilotVariants; the copy-vs-vanilla diff in the build report; fights measured by GetDistance; the fight controls read case-insensitively) -> G1, G2, G9, G11c, G16, G12 (bor-run.md B1b). b26 full-cell run (bor b25 verdict ship_record: a dev-only plugin C, its own block 002000-00FFFF, with copies whose blueprint cells keep their refs, navmeshes and snap links (full) or only the exterior cell's (exterior), behind the plan option fullCellVariants; the full-cell fights against the same target with the vanilla ship of the same base as control; g04 "fights" only with damage; the pilot variant's vanilla-pilot link allowed by name in the clean-file test) -> G1, G1c, G2, G2c, G9, G11b, G11c, G11r, G12, G17, G18 (bor-run.md B1c).

- [x] G0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-015.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=10e968b2b754e59ae138b54b6009e8008c666bed4f3c220fdbbe4f25911745c1; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G1: the ship tool builds and its fifteen xunit facts pass on .NET 10 (TRX read by name): the copy owns childless copies of its blueprint cell records (no refs, navmeshes or snap links: the WP-016 design PROVEN on bor b22; ship + cells + captain only, so it fits the block) under new keys inside the block and the ship links them; the cell copy clears links outside Starfield.esm/SFBGS003.esm and keeps a Starfield.esm one (control); without the cell the link and its master stay (control inside the suite); the stale-link check finds a missed remap; the allocator refuses to leave the block; the written plugin is a medium master on Starfield.esm only with the 0x800 bit and childless cells; the mode plugin holds one Global and no masters; the landing marker is picked by size from the plan's list (45 m footprint -> 60 m pad, 75 m -> the largest, an unknown name unresolved); b24: read back from the written bytes, the copy differs from the vanilla ship only in its name (weapon bindings, equipment, property sheet, blueprint items and pilot link equal once our links are mapped back) and the captain from the vanilla pilot only in name and the dropped script; the diff names a changed weapon slot and an unmapped pilot (control); the vanilla-pilot variant keeps the vanilla pilot link with no captain copy (the normal copy, control, names our captain); a whole build on stand-in game files writes the variant only with pilotVariants true and reports each copy's pilot and diff, and with false skips it (XMarker, not unresolved); b26: a full-cell copy keeps every ref, navmesh and snap link of both cells under new keys inside its own block with ref-to-ref, snap, navmesh door and parent links remapped, a blueprint-plugin location cleared and counted, a ref with a blueprint-plugin base dropped and counted, the weapon slot's part-origin ref counted, written and read back on Starfield.esm only; the exterior-only copy keeps only the exterior children and clears its link into the childless interior, while the default copy stays childless (control); a whole build writes plugin C only with fullCellVariants true and leaves plugin A byte-identical (control: false writes no plugin C)
  CHECK: node tools/gates/wp-015/run-dotnet-tests.mjs
  EXPECT: DOTNET SHIPS TESTS PASSED facts=15
  EVIDENCE: automatic-evidence=v1; definition-sha256=3dee0bfbbad6a879062c932fd03192f25eca3f3adc629b36d93d4d2bab41018c; exit=0; EXPECT=matched; output-sha256=d652262b90fe3c7c8e0a3add90e53f10471b31e53ee96ec984911db6d35f4b85; output-bytes=959; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G1c: positive control: a temp copy of the tool with the link remap removed fails the childless blueprint-cell test and the full-cell test (b26)
  CHECK: node tools/gates/wp-015/run-dotnet-tests.mjs --mutant
  EXPECT: DOTNET SHIPS MUTANT FLAGGED failed=CopyOwnsChildlessBlueprintCellsAndRemapsTheShipLinks,FullCellCopyKeepsEveryChildUnderNewKeysAndRemapsInnerLinks
  EVIDENCE: automatic-evidence=v1; definition-sha256=9a3dc1793e2090e986fbae2e3016bb1e1c81bb0d90b2e9993005688a515ba160; exit=0; EXPECT=matched; output-sha256=b5453d74695b810ee6110a959ed1619dbe0d0eb29ae4d3b21a728826a86ecc1d; output-bytes=490; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G2: the harness, its record spec, its frozen lock and the ship plan agree: spec properties declared and in name order, Mandatory ones set, the quest start-game enabled, lock IDs inside 001000-0010FF, aliases 0-9 taken with GetAlias(id), every F_* index on the plan's list entry (b24: F_CAMULUS_VANILLA_PILOT on camulusVanillaPilot; b26: every FC_* index on plugin C's list entry, ID_FORMS_C and ShipsC on plugin C), plugin B's list = A's first four, the FormIDs and file names of A, B and the mode plugin, every placed ref tagged with SpawnedKeyword, no reference held in a script variable, CanReleaseShip checking docked both ways, aboard, home and owned with Release going through it, no Notification/MessageBox, no FAIL literal, the DONE line format
  CHECK: node tools/gates/wp-015/check-harness.mjs
  EXPECT: HARNESS STATIC OK checks=13
  EVIDENCE: automatic-evidence=v1; definition-sha256=05326d856168eed047a1229ca4623c5afa24b117f8199bb39a75f4e7eb022d9b; exit=0; EXPECT=matched; output-sha256=209d0ace892c8e04e62cb6f852c720a66fa6342f09ff905330ef4d9b6c3e84a0; output-bytes=28; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G2c: positive controls: seventeen committed one-line mutations (an F_ index, an FC_ index (b26), a FormID, a file name, a missing and a reordered spec property, start-game off, an alias ID, two untagged spawns, a reference variable, a weakened guard, a bypassed guard, a Notification, a FAIL literal, the DONE line, plugin B's list) are each flagged with their code, and a comment-only edit passes
  CHECK: node tools/gates/wp-015/check-harness.mjs --controls
  EXPECT: clean=pass controls=17 flagged=17
  EVIDENCE: automatic-evidence=v1; definition-sha256=f3c25cb31adb19d2c49b70b3ed5681eac359a193ba39dd402cf7ae005908a3cc; exit=0; EXPECT=matched; output-sha256=b95ba9766527cd2d92366740e43ec1e54869d199cdfc0e1eeb4513c4f2393132; output-bytes=1296; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G3: the cloud Papyrus checker (Caprica with the vanilla sources) compiles the harness
  CHECK: node tools/papyrus-check/check.mjs tests/gates/WP-015/bor/proto/SkTr_Proto015_Harness.psc
  EXPECT: PAPYRUS CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ff5ef68cd3cad02e2dde47c1cee839094f1e742089d9677d6c6d34be784983ac; exit=0; EXPECT=matched; output-sha256=7125e72a6524f1e1f16c8496a9d9a91192b4c8cf28cba1c791497d1f89b45c37; output-bytes=85; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G4: the harness plugin's spec plans with its frozen lock under its dev-only config (no FormID would change; IDs 001000-0010FF)
  CHECK: python3 tools/records/sktr_records.py --config tests/gates/WP-015/bor/proto/records.config.json plan --frozen --out tools/records/out/proto015/plan.json
  EXPECT: lockChanged=false
  EVIDENCE: automatic-evidence=v1; definition-sha256=7eaab219b9316bcaad8f580d979854f9a94cc4b2b3b9fe2af039e19a05b8d1e3; exit=0; EXPECT=matched; output-sha256=c3ac88e50bf9acdb263d3dca792ca1ea796930e212fc7a69f7cb11ad1a6b326b; output-bytes=86; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G5: the harness plugin builds in the cloud (plan, write, dump, verify, esm, verify, header) and its quest's ten aliases carry the vanilla layout (WP-206 rule)
  CHECK: python3 tools/records/sktr_records.py --config tests/gates/WP-015/bor/proto/records.config.json build --frozen --data none --out tools/records/out/proto015 && node tools/gates/wp-206/qust-alias-layout.mjs --plugin tools/records/out/proto015/SkTr_Proto_WP015.esm --quest SkTr_Proto015_Harness --min-aliases 10 --check
  EXPECT: QUST ALIAS LAYOUT OK quests=1 aliases=10
  EVIDENCE: automatic-evidence=v1; definition-sha256=39838101c1e828fd3026dbf56aa216448c236e3ab5cdd3dfd415e192dfb736a6; exit=0; EXPECT=matched; output-sha256=84c3f52690fe6de8a5daee7bd1b9eaade43330800dbacf8166fa93cdc0226191; output-bytes=1944; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G6: the bytes of the cloud-built harness plugin and of a mode plugin written by the ship tool: ESM (+medium for the harness plugin), masters Starfield.esm and none, own IDs inside their ranges, no override, the mode plugin exactly one GLOB
  CHECK: dotnet run --project tools/gates/wp-015/ships -c Release -- mode --plan tests/gates/WP-015/bor/ships/ships.plan.json --value 4 --out tools/records/out/proto015 && node tools/gates/wp-015/check-plugins.mjs --dir tools/records/out/proto015 --only proto,mode
  EXPECT: PLUGINS OK files=2 masters=Starfield.esm blueprintMaster=no
  EVIDENCE: automatic-evidence=v1; definition-sha256=6f433b440cf7ce18653f6434462d086c9c9e04202210aa50d4e3f5261c4fc965; exit=0; EXPECT=matched; output-sha256=6cc6d925df1227d67acb56e710c3745dc80f369d177ea8995038b90c0eafbc13; output-bytes=293; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G6c: positive control: synthetic plugins with an override, an ID out of range, a missing and an extra blueprint bit, a foreign master and a two-record mode plugin are each flagged, the good set passes
  CHECK: node tools/gates/wp-015/check-plugins.mjs --self-test
  EXPECT: PLUGINS SELF-TEST OK good=pass bad=6/6
  EVIDENCE: automatic-evidence=v1; definition-sha256=c8de4fbfa9935034e95b16d2d33da5efb9e709131bdab94417d767fc68d7b0fd; exit=0; EXPECT=matched; output-sha256=77d8473a6eaabf507e4e65bc5e293350d74c2ab3a4320e616222291253326b0a; output-bytes=595; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G7: regression: the records generator's Python tests still pass with the WP-015 block added to tools/records/records.config.json (block rules included; count measured from the run)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tools/records/tests --min 150
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ade88fd4ddd46828596f3a727824866fbd4f0869d72862eb1718419e2855e3cb; exit=0; EXPECT=matched; output-sha256=da3d288ac98bc7b6f0cc7c9b049dfb92d2c1af01b434d6bb7b429eae1b3daa93; output-bytes=28; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G8: every decider (g04, records, companion, g20, guard, g13, probe, long, g60, g61, hail) answers Yes on the good evidence tree, No on the bad one (the probe Partial: counter drops after load) and gives no answer on the incomplete one, naming what is missing; game-log tokens are read without regard to case (bor b22: the game logs a literal in the case it first met): the good tree with topics upper-cased and word values capitalised still answers Yes everywhere, and the same with one genuinely wrong token (the g20 release tag G2O) is not Yes
  CHECK: node tools/gates/wp-015/check-session.mjs --self-test
  EXPECT: DECIDERS OK questions=11 good=Yes bad=No(probe:Partial) incomplete=none casefold=Yes wrongtoken=Partial
  EVIDENCE: automatic-evidence=v1; definition-sha256=53b707ddb62c6db5520abfd491d1292a13168d1ce95d1a049c2f4a46c12f9edc; exit=0; EXPECT=matched; output-sha256=7bf185f6dc11ab8d82a5b2e41fa906021d06a587131adcf7d2ad2a9617736f29; output-bytes=3783; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G9: the fixture trees are exactly what fixtures.mjs generates (harness line formats, runner layout; b24: the pilot fight-control cases; b26: plugin C in the build report, the full-cell fight cases)
  CHECK: node tools/gates/wp-015/fixtures.mjs --check
  EXPECT: FIXTURES FRESH trees=6
  EVIDENCE: automatic-evidence=v1; definition-sha256=693941d96a6868b2616b6b7eec57dbafbf67f37933cdab6753e3ba0a13a60bea; exit=0; EXPECT=matched; output-sha256=5fcd2f69388b31b3c630408ea4999d7264e289687b4485d8444be8304ad81717; output-bytes=33; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G10: the answer recorder: on the good and the bad tree the committed answers equal a fresh decision for every question
  CHECK: node tools/gates/wp-015/record-answer.mjs --question all --check --dir tests/gates/WP-015/fixtures/good --answers tests/gates/WP-015/fixtures/answers-good.json && node tools/gates/wp-015/record-answer.mjs --question all --check --dir tests/gates/WP-015/fixtures/bad --answers tests/gates/WP-015/fixtures/answers-bad.json
  EXPECT: ANSWER RECORDED g04=No records=No companion=No g20=No guard=No g13=No probe=Partial long=No g60=No g61=No hail=No
  EVIDENCE: automatic-evidence=v1; definition-sha256=9fd9db9d9f8f83c53354ea86707559ddeeb577ed73c7f5731c6a3ee54267a497; exit=0; EXPECT=matched; output-sha256=aac4310bb4e4ae6b03aef33e95fcc078659a3762480543505e308a43d2970a6d; output-bytes=234; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G10c: positive control: on the incomplete tree the recorded answers (all null) are refused
  CHECK: node tools/gates/wp-015/record-answer.mjs --question all --check --dir tests/gates/WP-015/fixtures/incomplete --answers tests/gates/WP-015/fixtures/answers-incomplete.json --must-flag
  EXPECT: ANSWER CONTROL FLAGGED findings=11
  EVIDENCE: automatic-evidence=v1; definition-sha256=2dfc8b37b54b0acfff542d49598538fac9f4a0b8ffc7ae1453001e5109b537ee; exit=0; EXPECT=matched; output-sha256=4c74899214cedc7836d2328cecd89ce9743989285eec3e7e1163a84716cf9549; output-bytes=914; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G11: the bor evidence checker passes every program's session chain and the sizes on the good tree, and flags a cut chain, a refused build, an unresolved entry, a release compile, a stale deploy and missing sizes (fixture trees incomplete and badbuild)
  CHECK: for p in ships dock guard soak control g60 g61 hail long; do node tools/gates/wp-015/check-bor-evidence.mjs --evidence-dir tests/gates/WP-015/fixtures/good --sessions $p || exit 1; done && node tools/gates/wp-015/check-bor-evidence.mjs --evidence-dir tests/gates/WP-015/fixtures/incomplete --sessions soak --must-flag && for f in --inspect --build-ships --build-proto --compile --deploy --sizes; do node tools/gates/wp-015/check-bor-evidence.mjs --evidence-dir tests/gates/WP-015/fixtures/badbuild $f --hashes tests/gates/WP-015/fixtures/badbuild/none.sha256 --must-flag || exit 1; done && node tools/gates/wp-015/check-bor-evidence.mjs --evidence-dir tests/gates/WP-015/fixtures/good --sizes
  EXPECT: SIZES RECORDED soak=5 control=5
  EVIDENCE: automatic-evidence=v1; definition-sha256=58503feaf3a60c4b942ed30d54bb8eb2f0846b049364ebfc34b36546dfc1a575; exit=0; EXPECT=matched; output-sha256=9fc4dcce2d810788896b5d2bdb43b3decfc6f0ca30fce68251f6220296cc8179; output-bytes=2341; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G11b: the bor evidence checker reads the ship tool's real layouts: on the good tree (inspect.json with components under winnerVersion and the landing marker picked from the sized list; a build report whose copies link only their own childless cell copies; b26: plus plugin C, whose full-cell copies keep their children in the written cells) --inspect and --build-ships pass
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --evidence-dir tests/gates/WP-015/fixtures/good --inspect && node tools/gates/wp-015/check-bor-evidence.mjs --evidence-dir tests/gates/WP-015/fixtures/good --build-ships --hashes tests/gates/WP-015/fixtures/good/plugins.sha256
  EXPECT: SHIPS BUILD EVIDENCE OK plugins=3 masters=Starfield.esm
  EVIDENCE: automatic-evidence=v1; definition-sha256=be97ffd8acae4c23d4f2647a9c6449877bc095137d3946d028cb57e737cee8ef; exit=0; EXPECT=matched; output-sha256=53270b815bd87633485aef9d7affb394a5dfcf19dd41340646475fafdb319da7; output-bytes=139; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G11c: positive control: one-field mutations of the good tree are each flagged (components only at the top level, the landing marker unresolved, no landing sites; a copy with no cells, a cell copy with refs, a ship linking the vanilla cell, a cell copy outside the plugin's range, IDs over the block; b24: the pilot variant flying our captain, a variant in plugin B; b26: a full-cell copy childless in the file, a cells variant in plugin A, a full-cell copy flying a captain copy) and the unmutated tree (with plugin A's pilot variant and plugin C) passes
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --controls
  EXPECT: EVIDENCE CONTROLS clean=pass inspect=3/3 build=10/10
  EVIDENCE: automatic-evidence=v1; definition-sha256=2dcc61d29a863bcc68911eee4a556ad73a5f66f502256d5f590c605362be1827; exit=0; EXPECT=matched; output-sha256=984f7490a1fb26161567637a43902e5f083f40b3912c4b76acd5c56d155dc354; output-bytes=53; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G11r: the bor runner's pure parts pass their unit tests (session arguments enable the test mods for the session only and never list the companion, coc first and load after, long needs its start save, compile never -release, proto build frozen without game data, program numbers and session counts equal the harness, DONE and save names match, next save from the DONE line, sizes as the median of three, redaction; b26: plugin C built, deployed and enabled only with fullCellVariants)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tests/gates/WP-015/bor --min 12
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=f5a7e9d98c45f5d39053af8b6676e4d0a5647b13897ae61f7fce7b6d995261d7; exit=0; EXPECT=matched; output-sha256=0fe6cc3cc96369f57dc60431b6cfd8a87930a74f2e05ac7b586bba3d31bb1280; output-bytes=27; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G12: the bor run sheet names every gate of both bor ledgers, every script it calls exists, every runner command exists, the game runs only in the PC-free Parts B and E and the attended Part C, Parts A and D are windowless, both ledgers are gate-checked only through the redacting wrapper, no command uses grep/tail/findstr or a bare python, and the questions for Stephen are there
  CHECK: node tools/gates/wp-015/check-runsheet.mjs
  EXPECT: RUNSHEET OK gates=35
  EVIDENCE: automatic-evidence=v1; definition-sha256=7bf3cc7e7424ee9ca9828964d90043c28eb416344eaf196cf75785d17c182934; exit=0; EXPECT=matched; output-sha256=2ee5f8072871aeae5112d308bdced25e7aea1535a475e39f210fa1bbc3290a42; output-bytes=33; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G12c: positive control: the sheet with a findstr pipe, the game run in Part A, a direct gate-check and a dropped gate is flagged
  CHECK: node tools/gates/wp-015/check-runsheet.mjs --sheet tests/gates/WP-015/fixtures/bad-bor-run.md --must-flag
  EXPECT: RUNSHEET CONTROL FLAGGED findings=5
  EVIDENCE: automatic-evidence=v1; definition-sha256=a20fff59b17f4d2cca16bb14b44378bd724a75ce5e61b4f9d495d6636421a8cc; exit=0; EXPECT=matched; output-sha256=30f544b9dc7e5d2e137411a553782d66c01dba170f3d3102698addf0468a76b1; output-bytes=445; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G13: both draft bor ledgers pass strict lint with no manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-015/leaf-wp-015.2.md && node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-015/leaf-wp-015.3.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=0d43ec1d51f0d996ed7806b683ef5d1d671f0f2bab2ad061eb845ba763e48bca; exit=0; EXPECT=matched; output-sha256=c2bca764d73ec865b619616826bd795cb8d81abee5fa2c8829a71db552b2bb21; output-bytes=48; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G14: the redacting gate-check wrapper the run sheet uses removes the Windows user folder and login name (its self-test, with its positive control)
  CHECK: node tools/gates/wp-200/redact-gate-check.mjs --self-test
  EXPECT: REDACT SELF-TEST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3cc3ac6c3f016d5cef2c3803bc9a18c295ce7342eb8397112d3a8973c4462968; exit=0; EXPECT=matched; output-sha256=a4940d1ac781db35761421e4dfbf92aaed5032e24f7f6079a2ac7a3ee85d775e; output-bytes=28; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G15: no file this WP writes holds the banned word (D131), a Windows user folder or a plugin, compiled script or save
  CHECK: node tools/gates/wp-015/check-hygiene.mjs
  EXPECT: HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=f6020e4e7ccca9dfa240d98b4c81a219c8b83b75fbb58c517fe242b05cae6ce8; exit=0; EXPECT=matched; output-sha256=2ecac526ebadcbab61141f48bea83273e2e6c013c4e25ff4507e523b28b6838c; output-bytes=21; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G15c: positive control: temp files with the banned word, a .esp and a user folder are flagged and a redacted one is not
  CHECK: node tools/gates/wp-015/check-hygiene.mjs --control
  EXPECT: HYGIENE CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=95936c9afa8ef9a49adfeabfa0f0a5e4ce8499ed34b7b1bf27be0448c90f34e3; exit=0; EXPECT=matched; output-sha256=d72c647bf445e0d65f863d1294d77692d3a39b7677e27fecc634b61a3cd54d34; output-bytes=24; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G16: b24 fight controls: the ships session's Fight lines are read as controls (vanilla_camulus, copy_a, copy_b, cutter_a, pilot_vanilla; damage = target hull lost) and give a verdict on why our copies do no damage: on the committed cases, pilot_vanilla hurting the target while copy_a does not gives captain, no damage with the vanilla pilot while the vanilla Camulus kills gives ship_record, the same captain case as the game folds it (FIGHT topic, capitalised tags and words) gives captain, and the controls (no pilot_vanilla line, the variant flown by another pilot, a misspelt tag) give not_run
  CHECK: node tools/gates/wp-015/check-session.mjs --fight-controls
  EXPECT: FIGHT CONTROLS OK cases=6 captain=captain ship=ship_record folded=captain controls=not_run
  EVIDENCE: automatic-evidence=v1; definition-sha256=185ebd54f19972490a4c05e54c8325643477aa19dcba2433ea37443af30c5ed2; exit=0; EXPECT=matched; output-sha256=2acb6f5ef5a0c1bcd36788653a1dc688d281d0a0adbe57c25d33916320f314c4; output-bytes=269; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G17: b26 full-cell controls: the ships session's full-cell fights (camulus_full vs pilot_vanilla and vanilla_camulus; cutter_full vs cutter_a and vanilla_cutter; cutter_exterior) give a verdict on whether the blueprint cells' children give the weapons: both full-cell copies killing the target while their childless copies do nothing gives cells (exterior hurts), the full-cell copies doing no damage while the vanilla controls kill gives not_cells (exterior no_damage), the same with every copy reporting combat=yes and 0 damage (control: combat alone is no damage) gives not_cells, the cells case as the game folds it gives cells, and plugin C missing (ran=no) or the full-cell fights flown by another pilot give not_run
  CHECK: node tools/gates/wp-015/check-session.mjs --full-cell-controls
  EXPECT: FULL CELL CONTROLS OK cases=6 cells=cells not_cells=not_cells combat_only=not_cells folded=cells controls=not_run exterior=hurts/no_damage
  EVIDENCE: automatic-evidence=v1; definition-sha256=4d699be68463b90cbd73acef2b8f89216c69097dd2026a7108f3097b1dcc1ec2; exit=0; EXPECT=matched; output-sha256=99548054714d4fb8a282e0f1e3166d682619adc382c7fa990225cafbff2a7b5d; output-bytes=601; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries

- [x] G18: b26 g04 decider fixes on copies of the good tree: unchanged it answers Yes; the copies in combat for the whole fight with the target's hull unchanged (bor b23-b25) do not fight (No); the pilot variant's deliberate stale link "<variant ship> -> <its vanilla pilot>" in plugin A keeps plugin A clean (explicit allow-list for dev-only variants), while a stale link to a vanilla blueprint cell, or the same vanilla-pilot link on our normal copy, makes plugin A not clean (controls)
  CHECK: node tools/gates/wp-015/check-session.mjs --g04-controls
  EXPECT: G04 CONTROLS OK damage=Yes combat_only=No allowed_stale=clean unexpected_stale=not_clean captain_stale=not_clean
  EVIDENCE: automatic-evidence=v1; definition-sha256=1d20e8836145f2a62347c3dac2b17f99363342b01d76fa9d78d541b42b65cb14; exit=0; EXPECT=matched; output-sha256=63f211fb8563c56c7ccc04b28241bef1a1a4130418b7111d65644dfe12022ed7; output-bytes=1074; shell=/bin/sh; cwd=/root/w015v; path=df48635b2483/17 entries
