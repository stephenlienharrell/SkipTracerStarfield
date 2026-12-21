# Gates: leaf-wp-016.2 ship state reads on bor (PC shell, then one game session)

OWNS: tests/gates/WP-016/leaf-wp-016.2.md, tests/gates/WP-016/evidence/**, tests/gates/WP-016/proto/**, docs/parts/WP-016/gate-results.md

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo (the shell WP-002 recorded), per docs/parts/WP-016/bor-run.md: run the dev-only ship tool's .NET tests, build the throwaway test plugin SkTr_Proto_WP016.esm (FormID block 001200-0012FF; records generator for the harness quest, then the ship tool for our AV, two module copies and three Razorleaf copies, reading Starfield.esm and BlueprintShips-Starfield.esm read-only), compile and deploy the harness, then (PC free, about 10 minutes) one self-quitting game session in which the harness spawns five ships, makes each the home ship and logs AV reads, the Mantis condition form, OnHomeShipSet events, SpaceshipRegistration, engine part power and position samples; then decide G-03, G-05, G-21 and G-22 from the log. Windowless except the one game session; no Creation Kit, no SF1Edit, no computer use.

WP-016 acceptance -> gate (MASTER-PLAN WP-016 block; snapshot tests/gates/WP-016/wp-016-block.md): Papyrus reads MS04_MantisShip_PartCount on the home ship, Razorleaf >= 1 and another ship 0 -> B9 (G-03); reads ship speed and engine power allocation, or proves it cannot -> B10 (G-05); detects a home-ship change and a stolen or unregistered ship -> B11 (G-21); a test ship module carries an AV readable on the home ship -> B12 (G-22). Each answer is Yes, Partial or No with its branch (a well-evidenced No meets the gate, MASTER-PLAN section 1.1). Positive controls: B7 (in game: SetValue reads back, the vanilla Camulus reads 0 for the Mantis AV, our plain copy reads 0 for both AVs); the checkers' own controls are cloud gates of leaf-wp-016.1.

- [ ] B0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-016/leaf-wp-016.2.md
  EXPECT: LEDGER LINT OK manual=0

- [ ] B1: the ship tool builds and its .NET tests pass on bor (at least 8, none failed or skipped, the generator's real output of the harness spec included), for the current ship tool source and ships.json
  CHECK: node tools/gates/wp-016/check-bor-evidence.mjs --shiptests
  EXPECT: SHIPTOOL EVIDENCE OK

- [ ] B2: the test plugin was built (generator BUILD OK and VERIFY OK, then SHIPS OK added=6 with Starfield.esm the only master), its hash recorded, and the ship tool's read-back report shows every ships.json record, the ship copies taken from the winning BlueprintShips-Starfield.esm templates, the Mantis entry gone from each ship copy and one own part in each module ship
  CHECK: node tools/gates/wp-016/check-bor-evidence.mjs --build
  EXPECT: BUILD EVIDENCE OK

- [ ] B2f: every FormID, EditorID and record fact the test relies on (from the research dumps) held in the real game masters at build time
  CHECK: node tools/gates/wp-016/check-bor-evidence.mjs --facts
  EXPECT: GAME FACTS OK

- [ ] B3: the harness compiled with the CK's PapyrusCompiler.exe, without -release or -final
  CHECK: node tools/gates/wp-016/check-bor-evidence.mjs --compile
  EXPECT: COMPILE EVIDENCE OK

- [ ] B4: the MO2 mod SkTr-Proto-WP016 holds the recorded plugin and the compiled harness
  CHECK: node tools/gates/wp-016/check-bor-evidence.mjs --deploy
  EXPECT: DEPLOY EVIDENCE OK

- [ ] B5: the game session ran to the harness DONE line and quit by itself; sktr_game.py restored the profile and LOCALAPPDATA files and found MO2's overwrite empty (exit 0)
  CHECK: node tools/gates/wp-016/check-bor-evidence.mjs --session
  EXPECT: SESSION EVIDENCE OK

- [ ] B6: the session log is complete: player 3D, every form resolved, the five test ships and the take-off ship spawned from the requested bases, a reference read, home read and registration line per ship, the power line, both take-off speed lines and DONE
  CHECK: node tools/gates/wp-016/check-session.mjs --part valid
  EXPECT: SESSION COMPLETE ships=5

- [ ] B7: in-game positive controls: SetValue(SpaceshipRegistration, 1) reads back 1, no AV read is -1, the vanilla Camulus reads 0 for the Mantis AV and our plain copy 0 for both AVs
  CHECK: node tools/gates/wp-016/check-session.mjs --part controls
  EXPECT: SESSION CONTROLS OK

- [ ] B8: the answers were written from the log by record-answer.mjs --write --update-doc, recompute equal, and the answers block of docs/parts/WP-016/gate-results.md equals the one rendered from them
  CHECK: node tools/gates/wp-016/record-answer.mjs --check --doc-check
  EXPECT: ANSWER RECORDED

- [ ] B9: WP-016 acceptance G-03: the Yes, Partial or No answer to "does Papyrus read MS04_MantisShip_PartCount on the home ship (Razorleaf >= 1, another ship 0)" and its branch are recorded from the session
  CHECK: node tools/gates/wp-016/record-answer.mjs --check --gate G-03
  EXPECT: ANSWER RECORDED G-03=

- [ ] B10: WP-016 acceptance G-05: the answer to "does Papyrus read ship speed and engine power allocation" (or the proof that it cannot) and its branch are recorded from the session
  CHECK: node tools/gates/wp-016/record-answer.mjs --check --gate G-05
  EXPECT: ANSWER RECORDED G-05=

- [ ] B11: WP-016 acceptance G-21: the answer to "does Papyrus detect a home-ship change and an unregistered ship" and its branch are recorded from the session
  CHECK: node tools/gates/wp-016/record-answer.mjs --check --gate G-21
  EXPECT: ANSWER RECORDED G-21=

- [ ] B12: WP-016 acceptance G-22: the answer to "does a test ship module carry an AV readable on the home ship" and its branch are recorded from the session
  CHECK: node tools/gates/wp-016/record-answer.mjs --check --gate G-22
  EXPECT: ANSWER RECORDED G-22=

- [ ] B13: the bor evidence (at least 15 files) and the updated gate-results page hold no banned word, no binary, no user folder and no e-mail address (public repo)
  CHECK: node tools/gates/wp-016/check-hygiene.mjs --paths tests/gates/WP-016/evidence,tests/gates/WP-016/proto,docs/parts/WP-016 --min 15
  EXPECT: HYGIENE OK
