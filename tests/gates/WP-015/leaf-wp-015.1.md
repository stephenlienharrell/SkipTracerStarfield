# Gates: leaf-wp-015.1 ship spawning, legendary copy, boarding, signature ships, landing (cloud: ship tool, harness, deciders, bor run sheet)

OWNS: tools/gates/wp-015/**, tests/gates/WP-015/**, docs/parts/WP-015/**, tools/records/records.config.json (the WP-015 block entry only)

Scope: the cloud half of WP-015 (both plan leaves): a text-only ship-record tool (tools/gates/wp-015/ships, Mutagen 0.54.4, .NET 10) that copies a vanilla ship's GBFM with its blueprint cells, placed refs, navmeshes and captain into dev-only plugins inside the WP-015 FormID block 001000-0011FF (plugin A a plain medium master, plugin B a BlueprintShips- companion with the 0x800 bit, a one-Global mode plugin), with xunit tests and a mutant control; a dev-only harness plugin spec (records generator: quest with ten vanilla-layout aliases, keyword, the Message-form hail) and its harness script covering every program (ships, dock, guard, soak, control, g60, g61, hail, long); the deciders that turn the harness logs, the build report and the save sizes into Yes/Partial/No answers, tested on good, bad and incomplete evidence trees; the bor-evidence, plugin-byte, run-sheet and hygiene checkers with positive controls; the bor runner and its tests; the bor run sheet docs/parts/WP-015/bor-run.md; the draft ledgers leaf-wp-015.2 (plan leaf 1) and leaf-wp-015.3 (plan leaf 2). Deviation from the block's "built in the CK": the ship records are copied text-only (bor-run.md "Why no Creation Kit"); the dialogue hail and a new ship design are questions for Stephen there.

WP-015 block (MASTER-PLAN, copied 2026-12-20; snapshot tests/gates/WP-015/wp-015-block.md): Gates G-13, G-04, G-20 with leaf 1 (G-13, G-04, G-20, the ship release guard B8) and leaf 2 (G-60, G-61, the ship records' file and companion plugin RT-23, the hail RT-33), and the dbg probe through the G-13 cycles (TP-19).

F/D read: F-25 (signature ships and hull stages; Camulus copy never ownable D184), F-32 (space encounters; CanReleaseShip, cleanup pending, all ship removal through the guard), F-35 (boarding), D42, D43, D60 (stolen flag), D214 (masters Starfield.esm and SFBGS003.esm), D223-225 (N20 fallbacks pre-approved).

Acceptance clause -> gate: G-04 "a copied Camulus GBFM in our plugin ... nothing in Starfield.esm is overridden" -> G1, G1c (the copy takes its blueprint cells along and remaps every link; without the cell the link and master stay), G6, G6c (plugin bytes: no override, IDs in block, flags), bor leaf-wp-015.2 B1-B3p, B7, B13; "spawns, flies, fights with our captain" -> G2 (harness: spawn, describe, fight, captain check), G8 (the g04 decider), bor B13; G-13 "50 cycles, 10 boardings, travel/save/quit/load every 10, dev minus vanilla within 100 KB, dbg audit 0, FormID counter recorded, last 10 on LONG" -> G2 (harness: soak, control, long programs; no reference held in a script variable E_VAR; every spawn tagged E_KEYWORD), G8 (g13, probe and long deciders), G11 (runner: chained sessions, sizes median of three), bor B10-B12, B16-B18; G-20 -> G2, G8, bor B8, B14; release guard -> G2 (E_GUARD), G8, bor B9, B15; G-60, G-61, records' file, companion, hail -> G2, G8, bor leaf-wp-015.3 C1-C8. Brief items: FormID block in tools/records/records.config.json -> G4, G7; Papyrus rules and checker -> G3; vanilla alias layout -> G5; bor run sheet with exact commands, windowless/PC-free parts and questions for Stephen -> G12, G12c; draft bor ledgers -> G13; gate-check output only through the redacting wrapper -> G12 and G14; no banned word, no binaries, no personal data -> G15, G15c.

- [ ] G0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-015.1.md
  EXPECT: LEDGER LINT OK manual=0

- [ ] G1: the ship tool builds and its six xunit facts pass on .NET 10 (TRX read by name): the copy takes the blueprint cell, its refs, navmesh and snap links along under new keys inside the block and remaps every inner link; without the cell the link and its master stay (control inside the suite); the stale-link check finds a missed remap; the allocator refuses to leave the block; the written plugin is a medium master on Starfield.esm only with the 0x800 bit; the mode plugin holds one Global and no masters
  CHECK: node tools/gates/wp-015/run-dotnet-tests.mjs
  EXPECT: DOTNET SHIPS TESTS PASSED facts=6

- [ ] G1c: positive control: a temp copy of the tool with the link remap removed fails the blueprint-cell test
  CHECK: node tools/gates/wp-015/run-dotnet-tests.mjs --mutant
  EXPECT: DOTNET SHIPS MUTANT FLAGGED failed=CopyTakesTheBlueprintCellAlongAndRemapsEveryInnerLink

- [ ] G2: the harness, its record spec, its frozen lock and the ship plan agree: spec properties declared and in name order, Mandatory ones set, the quest start-game enabled, lock IDs inside 001000-0010FF, aliases 0-9 taken with GetAlias(id), every F_* index on the plan's list entry, plugin B's list = A's first four, the FormIDs and file names of A, B and the mode plugin, every placed ref tagged with SpawnedKeyword, no reference held in a script variable, CanReleaseShip checking docked both ways, aboard, home and owned with Release going through it, no Notification/MessageBox, no FAIL literal, the DONE line format
  CHECK: node tools/gates/wp-015/check-harness.mjs
  EXPECT: HARNESS STATIC OK checks=13

- [ ] G2c: positive controls: sixteen committed one-line mutations (an F_ index, a FormID, a file name, a missing and a reordered spec property, start-game off, an alias ID, two untagged spawns, a reference variable, a weakened guard, a bypassed guard, a Notification, a FAIL literal, the DONE line, plugin B's list) are each flagged with their code, and a comment-only edit passes
  CHECK: node tools/gates/wp-015/check-harness.mjs --controls
  EXPECT: clean=pass controls=16 flagged=16

- [ ] G3: the cloud Papyrus checker (Caprica with the vanilla sources) compiles the harness
  CHECK: node tools/papyrus-check/check.mjs tests/gates/WP-015/bor/proto/SkTr_Proto015_Harness.psc
  EXPECT: PAPYRUS CHECK OK

- [ ] G4: the harness plugin's spec plans with its frozen lock under its dev-only config (no FormID would change; IDs 001000-0010FF)
  CHECK: python3 tools/records/sktr_records.py --config tests/gates/WP-015/bor/proto/records.config.json plan --frozen --out tools/records/out/proto015/plan.json
  EXPECT: lockChanged=false

- [ ] G5: the harness plugin builds in the cloud (plan, write, dump, verify, esm, verify, header) and its quest's ten aliases carry the vanilla layout (WP-206 rule)
  CHECK: python3 tools/records/sktr_records.py --config tests/gates/WP-015/bor/proto/records.config.json build --frozen --data none --out tools/records/out/proto015 && node tools/gates/wp-206/qust-alias-layout.mjs --plugin tools/records/out/proto015/SkTr_Proto_WP015.esm --quest SkTr_Proto015_Harness --min-aliases 10 --check
  EXPECT: QUST ALIAS LAYOUT OK quests=1 aliases=10

- [ ] G6: the bytes of the cloud-built harness plugin and of a mode plugin written by the ship tool: ESM (+medium for the harness plugin), masters Starfield.esm and none, own IDs inside their ranges, no override, the mode plugin exactly one GLOB
  CHECK: dotnet run --project tools/gates/wp-015/ships -c Release -- mode --plan tests/gates/WP-015/bor/ships/ships.plan.json --value 4 --out tools/records/out/proto015 && node tools/gates/wp-015/check-plugins.mjs --dir tools/records/out/proto015 --only proto,mode
  EXPECT: PLUGINS OK files=2 masters=Starfield.esm blueprintMaster=no

- [ ] G6c: positive control: synthetic plugins with an override, an ID out of range, a missing and an extra blueprint bit, a foreign master and a two-record mode plugin are each flagged, the good set passes
  CHECK: node tools/gates/wp-015/check-plugins.mjs --self-test
  EXPECT: PLUGINS SELF-TEST OK good=pass bad=6/6

- [ ] G7: regression: the records generator's Python tests still pass with the WP-015 block added to tools/records/records.config.json (block rules included; count measured from the run)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tools/records/tests --min 150
  EXPECT: RECORDS PY TESTS OK

- [ ] G8: every decider (g04, records, companion, g20, guard, g13, probe, long, g60, g61, hail) answers Yes on the good evidence tree, No on the bad one (the probe Partial: counter drops after load) and gives no answer on the incomplete one, naming what is missing
  CHECK: node tools/gates/wp-015/check-session.mjs --self-test
  EXPECT: DECIDERS OK questions=11 good=Yes bad=No(probe:Partial) incomplete=none

- [ ] G9: the fixture trees are exactly what fixtures.mjs generates (harness line formats, runner layout)
  CHECK: node tools/gates/wp-015/fixtures.mjs --check
  EXPECT: FIXTURES FRESH trees=4

- [ ] G10: the answer recorder: on the good and the bad tree the committed answers equal a fresh decision for every question
  CHECK: node tools/gates/wp-015/record-answer.mjs --question all --check --dir tests/gates/WP-015/fixtures/good --answers tests/gates/WP-015/fixtures/answers-good.json && node tools/gates/wp-015/record-answer.mjs --question all --check --dir tests/gates/WP-015/fixtures/bad --answers tests/gates/WP-015/fixtures/answers-bad.json
  EXPECT: ANSWER RECORDED g04=No records=No companion=No g20=No guard=No g13=No probe=Partial long=No g60=No g61=No hail=No

- [ ] G10c: positive control: on the incomplete tree the recorded answers (all null) are refused
  CHECK: node tools/gates/wp-015/record-answer.mjs --question all --check --dir tests/gates/WP-015/fixtures/incomplete --answers tests/gates/WP-015/fixtures/answers-incomplete.json --must-flag
  EXPECT: ANSWER CONTROL FLAGGED findings=11

- [ ] G11: the bor evidence checker passes every program's session chain and the sizes on the good tree, and flags a cut chain, a refused build, an unresolved entry, a release compile, a stale deploy and missing sizes (fixture trees incomplete and badbuild)
  CHECK: for p in ships dock guard soak control g60 g61 hail long; do node tools/gates/wp-015/check-bor-evidence.mjs --evidence-dir tests/gates/WP-015/fixtures/good --sessions $p || exit 1; done && node tools/gates/wp-015/check-bor-evidence.mjs --evidence-dir tests/gates/WP-015/fixtures/incomplete --sessions soak --must-flag && for f in --inspect --build-ships --build-proto --compile --deploy --sizes; do node tools/gates/wp-015/check-bor-evidence.mjs --evidence-dir tests/gates/WP-015/fixtures/badbuild $f --hashes tests/gates/WP-015/fixtures/badbuild/none.sha256 --must-flag || exit 1; done && node tools/gates/wp-015/check-bor-evidence.mjs --evidence-dir tests/gates/WP-015/fixtures/good --sizes
  EXPECT: SIZES RECORDED soak=5 control=5

- [ ] G11r: the bor runner's pure parts pass their unit tests (session arguments enable the test mods for the session only and never list the companion, coc first and load after, long needs its start save, compile never -release, proto build frozen without game data, program numbers and session counts equal the harness, DONE and save names match, next save from the DONE line, sizes as the median of three, redaction)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tests/gates/WP-015/bor --min 12
  EXPECT: RECORDS PY TESTS OK

- [ ] G12: the bor run sheet names every gate of both bor ledgers, every script it calls exists, every runner command exists, the game runs only in the PC-free Parts B and E and the attended Part C, Parts A and D are windowless, both ledgers are gate-checked only through the redacting wrapper, no command uses grep/tail/findstr or a bare python, and the questions for Stephen are there
  CHECK: node tools/gates/wp-015/check-runsheet.mjs
  EXPECT: RUNSHEET OK gates=35

- [ ] G12c: positive control: the sheet with a findstr pipe, the game run in Part A, a direct gate-check and a dropped gate is flagged
  CHECK: node tools/gates/wp-015/check-runsheet.mjs --sheet tests/gates/WP-015/fixtures/bad-bor-run.md --must-flag
  EXPECT: RUNSHEET CONTROL FLAGGED findings=5

- [ ] G13: both draft bor ledgers pass strict lint with no manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-015/leaf-wp-015.2.md && node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-015/leaf-wp-015.3.md
  EXPECT: LEDGER LINT OK manual=0

- [ ] G14: the redacting gate-check wrapper the run sheet uses removes the Windows user folder and login name (its self-test, with its positive control)
  CHECK: node tools/gates/wp-200/redact-gate-check.mjs --self-test
  EXPECT: REDACT SELF-TEST OK

- [ ] G15: no file this WP writes holds the banned word (D131), a Windows user folder or a plugin, compiled script or save
  CHECK: node tools/gates/wp-015/check-hygiene.mjs
  EXPECT: HYGIENE OK

- [ ] G15c: positive control: temp files with the banned word, a .esp and a user folder are flagged and a redacted one is not
  CHECK: node tools/gates/wp-015/check-hygiene.mjs --control
  EXPECT: HYGIENE CONTROL FLAGGED
