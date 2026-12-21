# Gates: leaf-wp-014.2 player capture transport (G-19) and hunter survival (G-59) on bor (prototype plugin, eleven self-quitting game sessions, save-bound rows later)

OWNS: tests/gates/WP-014/leaf-wp-014.2.md, tests/gates/WP-014/evidence/**, docs/parts/WP-014/gate-results.md

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo, per docs/parts/WP-014/bor-run.md: build the dev-only prototype plugin SkTr_Proto_WP014.esm (frozen harness lock, one copy per session plan, never committed), compile its two scripts without -release or -final, deploy it beside the newest SkipTracer package, then (PC free) eleven game sessions that start and quit by themselves: the two capture methods compared on four threats, the chosen method's 20 planet and 5 interior captures, the extra rows reachable from a fresh start, 30 hunter defeats, 5 yields with hostiles alive, and the control lock across a save and load; then the windowless decisions, the results page, hygiene and the redacted gate-check. The save-bound rows (pilot seat ground and space, mid-dialogue, menu, zero-g, companion and crew, ship interior) wait for saves from the save library (B13). No Creation Kit, no SF1Edit, no computer use; no `tgm`, no `kill` of the player, no AI toggles (plan/03 section 8.5).

WP-014 acceptance -> gate (MASTER-PLAN WP-014 block, copied whole into leaf-wp-014.1): "during combat with 3 hostiles, at a health threshold the player is made immune, screen fades, gear moves to a container, player lands in a cell, hostiles are cleaned up, no death screen" -> B5 (both methods, the hostiles threat), B6 (every capture line: ghost, faded, hostiles=0, items in the chest, in the brig cell, not dead); "works in a ship interior and on a planet" -> B6 (planet), B13 (ship interior, save-bound); "repeat 20 times without a stuck state" -> B6 (20/20, each returned with the lock released); two methods compared -> B5; extra rows -> B7 (quest items, non-hunter killer, teammate, shutdown), B10 (save during the fade, lock on load), B13 (pilot seat ground/space, mid-dialogue, menu, zero-g, companion and crew); the control lock -> B7 (shutdown releases first), B10; G-59 -> B8; the yield question -> B9 (answered yes, no or partial: a No selects F-31's Message-menu fallback, a decision for the orchestrator). The chain -> B1-B4; results and hygiene -> B11, B12.

- [ ] B0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-014/leaf-wp-014.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: pending

- [ ] B1: the prototype plugin was built from the frozen harness lock once per session plan (11 plans and 7 row copies), each copy differs from the spec only in Plan, Method, Trials and RowTag, with the method the decision chose (bor-run A1)
  CHECK: node tools/gates/wp-014/check-bor-evidence.mjs --build
  EXPECT: BUILD EVIDENCE OK plans=18
  EVIDENCE: pending

- [ ] B2: both prototype scripts compiled with PapyrusCompiler without -release or -final (bor-run A2)
  CHECK: node tools/gates/wp-014/check-bor-evidence.mjs --compile
  EXPECT: COMPILE EVIDENCE OK scripts=2
  EVIDENCE: pending

- [ ] B3: SkipTracer-work holds the newest package's plugin and archives with no loose Scripts folder; SkTr-Proto014 holds the two compiled scripts (bor-run B1)
  CHECK: node tools/gates/wp-014/check-bor-evidence.mjs --deploy
  EXPECT: DEPLOY EVIDENCE OK
  EVIDENCE: pending

- [ ] B4: (PC free) all eleven sessions quit by themselves (exit 0, lists restored, overwrite empty), each ran the plan copy the build recorded, and both named saves exist (bor-run B5)
  CHECK: node tools/gates/wp-014/check-bor-evidence.mjs --sessions
  EXPECT: SESSIONS EVIDENCE OK sessions=11
  EVIDENCE: pending

- [ ] B5: G-19 method comparison (audit P-24): each method ran its 20 trials (hostiles, grenade at full health, 120 m fall, one-shot); a method is usable only if it caught every defeat with no death; the chosen method is printed with every miss of the other
  CHECK: node tools/gates/wp-014/check-session.mjs --part methods
  EXPECT: METHODS OK chosen=
  EVIDENCE: pending

- [ ] B6: G-19 transport: 20 of 20 captures on a planet and 5 of 5 in an interior cell, each immune before the fade, faded, hostiles cleaned, gear in the chest, in the brig, not dead, health restored, returned with the lock released (no stuck state)
  CHECK: node tools/gates/wp-014/check-session.mjs --part capture
  EXPECT: CAPTURE OK planet=20/20 cell=5/5
  EVIDENCE: pending

- [ ] B7: extra rows from a fresh start: quest items stay with the player or the chest (5/5), a killer in no hunter faction still captures (5/5), a teammate is left alive and out of combat (5/5), and the shutdown routine releases the lock first
  CHECK: node tools/gates/wp-014/check-session.mjs --part rows
  EXPECT: ROWS OK qitem=5/5
  EVIDENCE: pending

- [ ] B8: G-59: an alias-Essential hunter stand-in entered bleedout, the handler fired and it left before anything killed it: 20 of 20 defeats, 5 of 5 by explosives, 5 of 5 with a teammate's last hit, no death
  CHECK: node tools/gates/wp-014/check-session.mjs --part survival
  EXPECT: SURVIVAL OK hunt=20/20 explosive=5/5 teammate=5/5 deaths=0
  EVIDENCE: pending

- [ ] B9: the yield question (VO-18, F-31) is answered from five trials: could the player open dialogue with a just-yielded hunter while two hostiles stayed alive (answer yes, no or partial)
  CHECK: node tools/gates/wp-014/check-session.mjs --part yield
  EXPECT: YIELD ANSWERED answer=
  EVIDENCE: pending

- [ ] B10: the control lock: a save made with no capture live loads with the lock released, and a save made during the fade loads, finishes its capture and releases the lock
  CHECK: node tools/gates/wp-014/check-session.mjs --part lock
  EXPECT: LOCK OK stale=released-on-load fade=resumed-and-finished
  EVIDENCE: pending

- [ ] B11: docs/parts/WP-014/gate-results.md is fresh against the evidence (bor-run C2)
  CHECK: node tools/gates/wp-014/write-results.mjs --check
  EXPECT: RESULTS FRESH
  EVIDENCE: pending

- [ ] B12: the committed evidence and results page hold no Windows user folder, e-mail, Steam ID, banned word or binary
  CHECK: node tools/gates/wp-014/check-hygiene.mjs --paths tests/gates/WP-014/evidence,docs/parts/WP-014/gate-results.md
  EXPECT: HYGIENE OK
  EVIDENCE: pending

- [ ] B13: (later, save-bound; needs saves from the save library and a person for two rows) the rows a fresh start cannot reach: pilot seat on the ground and in space, mid-dialogue, a menu open, zero-g, a companion and crew, a ship interior, 5 of 5 each, with the space-defeat branch read from the hull-zero line (bor-run Part D)
  CHECK: node tools/gates/wp-014/check-session.mjs --part rowsave
  EXPECT: ROWS SAVE OK
  EVIDENCE: pending
