# Gates: leaf-wp-015.2 ship spawning, legendary copy, boarding, release guard on bor (plan leaf 1: G-13, G-04, G-20, B8, TP-19)

OWNS: tests/gates/WP-015/leaf-wp-015.2.md, tests/gates/WP-015/evidence/**, tests/gates/WP-015/proto/**

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo, per docs/parts/WP-015/bor-run.md: run the ship tool's tests, read the vanilla Camulus and Razorleaf records (read-only) and write the two dev-only ship plugins (A: plain medium master; B: BlueprintShips- companion with the 0x800 bit) with tools/gates/wp-015/ships (Mutagen, text only: this replaces "built in the CK", see docs/parts/WP-015/bor-run.md "Why no Creation Kit"), build the dev-only harness plugin with the records generator, compile and deploy the harness, then (PC free) the game sessions of the programs ships (G-04), dock (G-20), guard (B8, two sessions), soak and control (G-13, five sessions each with travel, save, quit and load between) and read the save sizes. Every question gets a recorded answer Yes, Partial or No (a verify package: a well-evidenced No meets its gate; an incomplete run does not). The LONG repeat (B18) needs the LONG save of WP-009a.

WP-015 acceptance -> gate (block copied whole in tests/gates/WP-015/wp-015-block.md): G-13 "50 spawn, fight and cleanup cycles, 10 with docking, boarding, killing the crew and leaving; every 10 cycles travel, save, quit and load" -> B10 (sessions), B16 (cycles, boardings, travel, loads); "save size after cycle 50 ... dev minus the vanilla loop, provisional 100 KB" -> B11 (control loop), B12 (sizes), B16; "dbg audit finds no ref of ours in any alias or variable" -> B16 (live=0 aliases=0 after every cycle; the harness holds no reference in a script variable, leaf-wp-015.1 G2); "the FormID counter is recorded, not failed" and TP-19 -> B17; "the last 10 cycles repeated on LONG" -> B18; G-04 "a copied Camulus GBFM in our plugin spawns, flies, fights with our captain, and nothing in Starfield.esm is overridden" -> B3, B3p, B7, B13; G-20 "an NPC ship docks with the player ship and its crew boards" -> B8, B14; ship release guard (B8 of the final audit) -> B9, B15. Positive controls: B1c (a copier without the link remap fails its test), B3c (bad plugin bytes flagged), B4a is the WP-206 alias-layout rule on the harness quest.

- [ ] B0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-015/leaf-wp-015.2.md
  EXPECT: LEDGER LINT OK manual=0

- [ ] B1: the ship tool builds and its eighteen xunit facts pass on bor's .NET 10 (b27: full copies are the default, the template locations are copied, external links classified, each ship in its plan range; b24: plus the copy-vs-vanilla diff and the vanilla-pilot variant; b26: the dev-only full-cell and exterior-only copies; the explicit childless copy owns childless copies of its blueprint cells and links them, the cell copy clears links outside the allowed masters, the control without the cell, the stale-link check, the block allocator, a medium master on Starfield.esm only with the 0x800 bit, the mode plugin, the landing marker picked by size from the plan's list)
  CHECK: node tools/gates/wp-015/run-dotnet-tests.mjs
  EXPECT: DOTNET SHIPS TESTS PASSED facts=18

- [ ] B1c: positive control: the tool with the link remap taken out fails the blueprint-cell test
  CHECK: node tools/gates/wp-015/run-dotnet-tests.mjs --mutant
  EXPECT: DOTNET SHIPS MUTANT FLAGGED

- [ ] B2: the vanilla records were read (Starfield.esm, SFBGS003.esm, BlueprintShips-Starfield.esm, read-only): both ships with their winning version, its components and blueprint cells, the landing marker resolved in Starfield.esm from the plan's sized list, travel and landing candidates (evidence/inspect.json)
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --inspect
  EXPECT: INSPECT EVIDENCE OK

- [ ] B3: plugins A and B were written by the ship tool with both ships copied as FULL copies (b27, D235: GBFM, copies of its blueprint cells that keep every ref, navmesh and snap link, their template locations copied, captain; plugin A also the explicit childless cutter, the negative control), no FormList entry unresolved, each copy's IDs inside its range (ships.plan.json shipRanges: the cutter in shipping slot tier1 00C000-00C7FF), hashes recorded in tests/gates/WP-015/proto/plugins.sha256
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --build-ships
  EXPECT: SHIPS BUILD EVIDENCE OK

- [ ] B3p: the bytes of the harness plugin, A and B: ESM + medium, B with the blueprint bit and A without, own object IDs only inside their ranges, no override of any master's record, masters only Starfield.esm, SFBGS003.esm or BlueprintShips-Starfield.esm (the line reports blueprintMaster=yes/no; yes is the RT-23 decision, recorded by B13 and leaf-wp-015.3 C4)
  CHECK: node tools/gates/wp-015/check-plugins.mjs --dir E:/SkipTracerDev/scratch/WP015/out --only proto,A,B
  EXPECT: PLUGINS OK files=3

- [ ] B3c: positive control: synthetic plugins with an override, an ID out of range, a missing or extra blueprint bit, a foreign master and a two-record mode plugin are each flagged
  CHECK: node tools/gates/wp-015/check-plugins.mjs --self-test
  EXPECT: PLUGINS SELF-TEST OK good=pass bad=6/6

- [ ] B4: the harness plugin was built by the records generator from tests/gates/WP-015/bor/proto (frozen lock): BUILD OK and VERIFY OK, its hash recorded
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --build-proto
  EXPECT: PROTO BUILD EVIDENCE OK

- [ ] B4a: the harness quest's ten aliases are in the vanilla layout (WP-206 rule: ALFG and VTCK), so GetAlias(0..9) resolve
  CHECK: node tools/gates/wp-206/qust-alias-layout.mjs --plugin E:/SkipTracerDev/scratch/WP015/out/SkTr_Proto_WP015.esm --quest SkTr_Proto015_Harness --min-aliases 10 --check
  EXPECT: QUST ALIAS LAYOUT OK

- [ ] B5: the harness compiled with the CK's PapyrusCompiler.exe, without -release or -final
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --compile
  EXPECT: COMPILE EVIDENCE OK

- [ ] B6: the MO2 mod SkTr-Proto-WP015 holds the three recorded plugins and the compiled harness
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --deploy
  EXPECT: DEPLOY EVIDENCE OK

- [ ] B7: the ships session ran to its DONE line and quit by itself
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --sessions ships
  EXPECT: SESSIONS OK ships sessions=1

- [ ] B7m: the mode plugin of the ships session is one GLOB, no masters
  CHECK: node tools/gates/wp-015/check-plugins.mjs --dir E:/SkipTracerDev/scratch/WP015/mode-ships --only mode
  EXPECT: PLUGINS OK files=1

- [ ] B8: the dock session ran to its DONE line and quit by itself
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --sessions dock
  EXPECT: SESSIONS OK dock sessions=1

- [ ] B9: both guard sessions ran to their DONE lines, the second loaded the save the first named
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --sessions guard
  EXPECT: SESSIONS OK guard sessions=2

- [ ] B10: the five soak sessions ran, each from the save the one before named (travel, save, quit, load every 10 cycles)
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --sessions soak
  EXPECT: SESSIONS OK soak sessions=5

- [ ] B11: the five control sessions (the same loop with nothing spawned: the vanilla comparison) ran the same way
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --sessions control
  EXPECT: SESSIONS OK control sessions=5

- [ ] B12: the measure saves of blocks 1-5 of soak and control were read (three per block, 60 s idle first; evidence/sizes.json)
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --sizes
  EXPECT: SIZES RECORDED soak=5 control=5

- [ ] B13: G-04 answered (Yes, Partial or No, with its branch) from the ships session and the build report: does a copied Camulus in our plugin spawn, fly, fight with our captain, with no Starfield.esm override
  CHECK: node tools/gates/wp-015/record-answer.mjs --question g04 --check
  EXPECT: ANSWER RECORDED g04=

- [ ] B14: G-20 answered: does an NPC ship dock with the player ship and its crew board
  CHECK: node tools/gates/wp-015/record-answer.mjs --question g20 --check
  EXPECT: ANSWER RECORDED g20=

- [ ] B15: the release guard answered: cleanup waits while docked and aboard and completes after undock; a piloted ship survives cleanup, watchdog and shutdown with its cargo, through save and load; whether it became the home ship is recorded
  CHECK: node tools/gates/wp-015/record-answer.mjs --question guard --check
  EXPECT: ANSWER RECORDED guard=

- [ ] B16: G-13 answered: 50 cycles, 10 boardings, 5 travel/save/quit/load blocks, dbg audit 0 after every cycle, dev minus vanilla and growth against the control within 100 KB
  CHECK: node tools/gates/wp-015/record-answer.mjs --question g13 --check
  EXPECT: ANSWER RECORDED g13=

- [ ] B17: TP-19 answered: the dbg probe values through the soak are recorded and whether they rise monotonically
  CHECK: node tools/gates/wp-015/record-answer.mjs --question probe --check
  EXPECT: ANSWER RECORDED probe=

- [ ] B18: the last 10 cycles on LONG answered (needs the LONG save of WP-009a: run --program long --start-save <name>, then sizes)
  CHECK: node tools/gates/wp-015/record-answer.mjs --question long --check
  EXPECT: ANSWER RECORDED long=

- [ ] B20: b27 boarding answered (Yes, Partial or No): does our full Razorleaf copy (plugin A, the shipping default) dock, show its dock door, board, put the player in a ship interior and reach its pilot seat like the vanilla Razorleaf (positive control), while the childless copy (negative control) does not
  CHECK: node tools/gates/wp-015/record-answer.mjs --question board --check
  EXPECT: ANSWER RECORDED board=

- [ ] B19: the evidence holds no banned word, no Windows user folder and no binary
  CHECK: node tools/gates/wp-015/check-hygiene.mjs
  EXPECT: HYGIENE OK
