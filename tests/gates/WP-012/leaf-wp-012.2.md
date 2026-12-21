# Gates: leaf-wp-012.2 persistence, names and text on bor (PC shell, one SF1Edit lookup, five game sessions)

OWNS: tests/gates/WP-012/leaf-wp-012.2.md, tests/gates/WP-012/evidence/**, tests/gates/WP-141/records/evidence/dotnet-test.json

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo, per docs/parts/WP-012/bor-run.md: run the C# generator tests and the generator fixture build; (PC free, about 3 minutes) one read-only SF1Edit lookup that confirms the head-part stand-in (no scar HDPT exists) and the vanilla IDs the test plugin uses; build the five variants of the dev-only test plugin SkTr_Proto_WP012.esm (FormID block 000D00-000DFF, frozen lock), compile and deploy the harness; (PC free, about 25 minutes) four self-quitting game sessions: apply (coc start: arrays, struct-array property, AddSpell, alias fills, 5 x 20 deaths in one burst, every runtime change on hunter A, hunter B killed, Reset() probe, holding-cell visit, save), reload (load, read back, 31 game days pass, save), aged (load, holding-cell visit, both hunters brought in), aliasv2 (load with a plugin that adds an alias to a running quest); then (PC free, about 12 minutes, computer use or Stephen) the eyes session: HUD, scanner, dialogue, terminal, slate, notice and subtitle names and numbers after a reload, recorded with wp012_runs.py eyes. Windowless except Part B (SF1Edit), Part D (four sessions) and Part E (operator session).

WP-012 acceptance -> gate (MASTER-PLAN WP-012 block, copied whole into leaf-wp-012.1): custom AV, added keyword, SetOutfit, CopyAppearance, ChangeHeadPart (scar; Starfield.esm has no scar HDPT, so the visible stand-in of bor/headpart012.json is used), SetCombatStyle survive save/load/quit -> B11 (read-backs: AV plain and copied, keyword, suit, slates) and B15 (G-11 answer with the operator's look at suit, appearance and the head part; combat style has no read-back and no visible sign: recorded as not observable); the struct-array property, array cap, `new T[n]` variable size, AddSpell, quest-variable condition (record-only) -> B8 (and leaf-wp-012.1 G13 for AddSpell and GetVMQuestVariable from sources); SetOverrideName with an alias token on HUD, scanner, dialogue, terminal after reload -> B14, B14s, B15 (G-06); Message and slate show alias names and numbers -> B14s, B15 (G-27); alias fill on parked hunters (start-game quest forced alias on a placed, initially disabled actor; the same dead; the same with flags off, the failure recorded; a second plugin version adds an alias: on load, then by script) -> B9; 20 actors killed in one burst x5, guarded counter exact, no stack dump -> B10; holding-cell reset (changed and dead hunters, 30+ game days, save, quit, load, bring both in) -> B12; what Reset() does to AVs, keywords, outfit, inventory, position, dead state (P-23) -> B13; the answers and branches -> B15. Positive controls: B1c (stale .NET evidence), leaf-wp-012.1 G10c (every session check flags its broken log), G11p (Partial answers), G12c (bad bor evidence). A failing B8-B13 is a result, not a reason to change a checker: B15 records the answer and the fallback question for Stephen.

- [ ] B0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-012/leaf-wp-012.2.md
  EXPECT: LEDGER LINT OK manual=0

- [ ] B1: the C# generator builds and every [Fact] of tools/records/SkTrRecords.Tests/Wp012GeneratorTests.cs passed on .NET 10 on bor, for the current C# source (run_dotnet_tests.py evidence; the whole-suite rule of WP-141 G10 included)
  CHECK: node tools/gates/wp-012/check-dotnet-wp012.mjs
  EXPECT: DOTNET WP012 TESTS PASSED

- [ ] B1c: control: the .NET evidence of the source before WP-012 is flagged
  CHECK: node tools/gates/wp-012/check-dotnet-wp012.mjs --evidence tests/gates/WP-012/fixtures/dotnet-test-before-wp012.json --must-flag
  EXPECT: DOTNET WP012 CONTROL FLAGGED

- [ ] B2: the generator builds the WP-012 fixture end to end on bor (placed actor in our cell, alias forced onto it, struct-array property, custom AV; frozen lock, no game data)
  CHECK: node tools/gates/wp-012/check-generator.mjs
  EXPECT: GENERATOR FIXTURE OK records=8

- [ ] B3: the read-only SF1Edit lookup ran and its picks are recorded: the head part named in tests/gates/WP-012/bor/headpart012.json (1F7EF3 Human_Female_Jewelry_Bridge_01_F; Starfield.esm has no scar HDPT) is a Starfield.esm HDPT with that EditorID, a PNAM type and a model (visible), and picks.json names it for the harness; 178CA4 a combat style, 000039 GameDaysPassed, 1CCFB0 a BOOK
  CHECK: node tools/gates/wp-012/check-bor-evidence.mjs --picks
  EXPECT: PICKS EVIDENCE OK

- [ ] B4: the five plugin variants were built by the generator (frozen lock, copies read from the game data): five exits 0, five different hashes
  CHECK: node tools/gates/wp-012/check-bor-evidence.mjs --build
  EXPECT: BUILD EVIDENCE OK

- [ ] B5: the harness compiled with the CK's PapyrusCompiler.exe, without -release or -final
  CHECK: node tools/gates/wp-012/check-bor-evidence.mjs --compile
  EXPECT: COMPILE EVIDENCE OK

- [ ] B6: the MO2 mod SkTr-Proto-WP012 holds the compiled harness
  CHECK: node tools/gates/wp-012/check-bor-evidence.mjs --deploy
  EXPECT: DEPLOY EVIDENCE OK

- [ ] B7: the four sessions apply, reload, aged, aliasv2 ran each with its own recorded plugin variant, logged DONE and quit by themselves
  CHECK: node tools/gates/wp-012/check-bor-evidence.mjs --runs
  EXPECT: RUNS EVIDENCE OK

- [ ] B7s: every session log ends with the DONE line of its own session and exit.txt says the game quit by itself
  CHECK: node tools/gates/wp-012/check-session.mjs --gate run
  EXPECT: SESSIONS RAN

- [ ] B8: arrays: the generator-filled struct-array property reads back 40 rows equal to the spec; new Int[n] for n = 64, 128, 129, 256, 1000, 0, Add to 300, and AddSpell are recorded (the facts line names the cap measured)
  CHECK: node tools/gates/wp-012/check-session.mjs --gate arrays
  EXPECT: ARRAYS RECORDED struct_rows=40

- [ ] B9: alias fill on parked hunters: the start-game quest's flagged alias holds its placed, initially disabled actor; the flagged alias on a dead actor holds it; the alias added by plugin v2 holds its actor after ForceRefTo (fills with flags off and the v2 alias on load are recorded in the facts)
  CHECK: node tools/gates/wp-012/check-session.mjs --gate fill
  EXPECT: ALIAS FILL OK

- [ ] B10: five bursts of 20 deaths: the guarded counter counts exactly 20 every round, all 20 dead, no stack dump in the Papyrus log (the unguarded counter's losses are in the facts)
  CHECK: node tools/gates/wp-012/check-session.mjs --gate kill
  EXPECT: KILL COUNTER EXACT rounds=5

- [ ] B11: G-11 read-backs: after save, quit and load, hunter A keeps the keyword, the equipped suit and 3 slates while parked, and AV 7 (new AV) and 11 (copied AV) plus all of those when brought in front of the player (AVs are read on the -front records only: GetValue on a parked, unloaded actor reads 0, PROVEN bor b23); hunter B stays dead
  CHECK: node tools/gates/wp-012/check-session.mjs --gate persist
  EXPECT: PERSISTENCE OK

- [ ] B12: holding cell: 30 or more game days passed, the player visited the cell before and after; hunter A keeps every read-back change (AVs judged when brought in, as B11) and hunter B stays dead, in the cell and when brought in
  CHECK: node tools/gates/wp-012/check-session.mjs --gate hold
  EXPECT: HOLDING CELL KEPT

- [ ] B13: Reset() (P-23) is recorded on a changed living actor and on a dead one: AV, keyword, outfit, inventory, position, dead state each kept or reverted
  CHECK: node tools/gates/wp-012/check-session.mjs --gate reset
  EXPECT: RESET RECORDED

- [ ] B14: the eyes session (load of the apply save, operator part) ran with its recorded variant and quit by itself
  CHECK: node tools/gates/wp-012/check-bor-evidence.mjs --runs --runs-of eyes
  EXPECT: RUNS EVIDENCE OK

- [ ] B14s: the eyes session logged and the runner saved every automatic capture (HUD on the token, plain, control and source actors; the notice; the subtitle) and the operator part started
  CHECK: node tools/gates/wp-012/check-session.mjs --gate eyes-run
  EXPECT: EYES SESSION OK

- [ ] B15: the answers are recorded from the evidence and the operator's eyes.json (G-11, G-06, G-27 Yes/Partial/No with the fallback question for each non-Yes; alias fill, kill counter, holding cell, struct array; the array cap and Reset() facts)
  CHECK: node tools/gates/wp-012/record-answer.mjs --check
  EXPECT: ANSWER RECORDED
