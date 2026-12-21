# Gates: leaf-wp-013.2 crime gold and events on bor (PC shell, 24 scripted sessions, one played session)

OWNS: tests/gates/WP-013/leaf-wp-013.2.md, tests/gates/WP-013/evidence/**, tests/gates/WP-013/proto/**

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo, per docs/parts/WP-013/bor-run.md: build the 25 variants of the throwaway plugin SkTr_Proto_WP013.esm (records generator, frozen lock; the api variant must hash to the cloud build), rebuild and header-check it (no override of any vanilla record), compile the probe and the driver (never -release), deploy them to the MO2 mod SkTr-Proto-WP013; then (PC free, no input, about 65 min) the scripted sessions api, ft, load01-load20, waitna and waitslow; then (PC free and computer use, 3 to 5 h) the played session that walks the trial sheet; then decide every part from the probe's user logs with tools/gates/wp-013/check-session.mjs and record the answer. No Creation Kit, no SF1Edit.

Gate question (G-12, answered by B20): can the director be event-driven: do the crime-gold calls work as their signatures say, and do the kill, load, grav-jump, landing, dock and location events reach one quest-script wake entry, with no travel kind fed by one trigger alone, the timer fallback firing alone when the events are muted, the home-ship events surviving a change of home ship, and a Crimson Fleet kill priced once? Yes / Partial (list of failed parts) / No (fallback of the WP block: timer polling of crime gold; kill tracking by an SM Kill Actor node).

WP-013 acceptance -> gate (MASTER-PLAN WP-013 block, snapshot tests/gates/WP-013/wp-013-block.md): signatures confirmed -> leaf-wp-013.1 G1 (cloud, read in the pinned vanilla sources); each fires in a test -> B6 (crime-gold calls, OnKill), B7 (OnPlayerLoadGame), B12 (grav jump, landing, dock, location change, load, kill), B13 (crime-gold event; OnStoryCrimeGold needs an SM node the generator cannot write, see leaf-wp-013.1 G2); fallback recorded -> B20; jump, landing and dock reach the director through one home-ship alias after buying, after taking a captured ship and after switching back -> B17; the game-time change of a 1-hour wait in New Atlantis and on a second planet -> B9, a 24-hour timer across the wait fires once -> B10; each event 20 times across the named transitions with misses and duplicates -> B7, B8, B14, B19 (every state of the grav jump -> B15); no single trigger type the only source -> B16; the timer fallback within its period when muted -> B6; SM node override and starvation -> not applicable, no SM node is used (B2 shows the plugin overrides nothing); destroying a Crimson Fleet ship adds the price once -> B18. Positive controls for every negative check live in leaf-wp-013.1 (G9c-G20c, G23c) on the committed fixtures.

- [ ] B0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-013/leaf-wp-013.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: pending

- [ ] B1: all 25 plugin variants built on bor from the frozen lock, and the api variant hashes to the cloud build recorded in tests/gates/WP-013/proto/SkTr_Proto_WP013.esm.sha256
  CHECK: node tools/gates/wp-013/check-bor-evidence.mjs --variants
  EXPECT: VARIANTS EVIDENCE OK n=25
  EVIDENCE: pending

- [ ] B2: the plugin rebuilt with bor's .NET has masters Starfield.esm only, overrides no vanilla record, writes the home-ship alias in the vanilla layout, and equals the recorded hash and text dump
  CHECK: node tools/gates/wp-013/check-proto-build.mjs
  EXPECT: PROTO BUILD OK
  EVIDENCE: pending

- [ ] B3: the probe and the driver compiled with the CK's compiler, without -release
  CHECK: node tools/gates/wp-013/check-bor-evidence.mjs --compile
  EXPECT: COMPILE EVIDENCE OK scripts=2
  EVIDENCE: pending

- [ ] B4: the MO2 mod SkTr-Proto-WP013 holds the recorded plugin and both compiled scripts
  CHECK: node tools/gates/wp-013/check-bor-evidence.mjs --deploy
  EXPECT: DEPLOY EVIDENCE OK files=3
  EVIDENCE: pending

- [ ] B5: the 24 scripted sessions (api, ft, load01-load20, waitna, waitslow) each ran to their DONE line and quit, and the api session wrote its save
  CHECK: node tools/gates/wp-013/check-bor-evidence.mjs --runs
  EXPECT: RUNS EVIDENCE OK sessions=24
  EVIDENCE: pending

- [ ] B6: api session: ModCrimeGold, SetCrimeGold and SetCrimeGoldViolent move GetCrimeGoldNonViolent/GetCrimeGoldViolent exactly as their signatures say on two crime factions (and the gold is put back); the player's OnKill fires for each spawned victim and each Crimson Fleet victim adds the price once, the Spacer none; while the mute flag is set only the fallback timer wakes, the first time within its period plus the debounce plus 5 s
  CHECK: node tools/gates/wp-013/check-session.mjs --part api
  EXPECT: API FACTS OK crime=2
  EVIDENCE: pending

- [ ] B7: 20 load sessions recorded, misses and duplicates of OnPlayerLoadGame counted
  CHECK: node tools/gates/wp-013/check-session.mjs --part load
  EXPECT: LOAD TRIALS RECORDED n=20
  EVIDENCE: pending

- [ ] B8: 20 scripted fast travels to the landed home ship and 20 back to an interior recorded, misses and duplicates counted
  CHECK: node tools/gates/wp-013/check-session.mjs --part ft
  EXPECT: FT TRIALS RECORDED n=20+20
  EVIDENCE: pending

- [ ] B9: the universal and local game-time change of a 1-hour Game.PassTime from a timer event is logged in New Atlantis and at the second wait place
  CHECK: node tools/gates/wp-013/check-session.mjs --part wait
  EXPECT: WAIT RECORDED
  EVIDENCE: pending

- [ ] B10: at both places a 24-hour game-time timer started before a 26-hour pass fires exactly once
  CHECK: node tools/gates/wp-013/check-session.mjs --part timer24
  EXPECT: TIMER24 ONCE places=2
  EVIDENCE: pending

- [ ] B11: the played session ran to its DONE line (EndPlay), with the scripted ones still in place
  CHECK: node tools/gates/wp-013/check-bor-evidence.mjs --runs --with-play
  EXPECT: RUNS EVIDENCE OK sessions=25
  EVIDENCE: pending

- [ ] B12: each acceptance event fired at least once: grav jump (arrival state 2), landing and dock (complete), location change, load, kill
  CHECK: node tools/gates/wp-013/check-session.mjs --part fired
  EXPECT: EVENTS FIRED
  EVIDENCE: pending

- [ ] B13: the player's OnPlayerCrimeGold fired (the crime-gold wake without an SM node)
  CHECK: node tools/gates/wp-013/check-session.mjs --part crime-event
  EXPECT: CRIME EVENT FIRED
  EVIDENCE: pending

- [ ] B14: every travel kind has 20 trials (grav jump, fast travel to the landed ship, landing, take-off, dock and undock with a station and with a ship, load door, Cydonia walk, lift or train, load) and buy, capture, switch back, fleet kill and crime at least one
  CHECK: node tools/gates/wp-013/check-session.mjs --part counts
  EXPECT: TRIAL COUNTS OK kinds=17 min=20
  EVIDENCE: pending

- [ ] B15: every grav-jump arrival logged states 0, 1 and 2 once each from the home ship
  CHECK: node tools/gates/wp-013/check-session.mjs --part gravstates
  EXPECT: GRAVJUMP STATES OK
  EVIDENCE: pending

- [ ] B16: no travel kind was woken by one trigger type alone (timer left out)
  CHECK: node tools/gates/wp-013/check-session.mjs --part sources
  EXPECT: NO SINGLE SOURCE kinds=12
  EVIDENCE: pending

- [ ] B17: after buying a ship, after taking a ship and after switching back, the alias was re-pointed and the next grav jump, landing and dock each reached the probe from the new home ship, with no event from the old ship
  CHECK: node tools/gates/wp-013/check-session.mjs --part cases
  EXPECT: HOME SHIP CASES OK buy capture switchback
  EVIDENCE: pending

- [ ] B18: destroying a Crimson Fleet ship in space added the price once; the events that reached the probe are named
  CHECK: node tools/gates/wp-013/check-session.mjs --part fleetkill
  EXPECT: FLEET KILL PRICED ONCE
  EVIDENCE: pending

- [ ] B19: the per-kind table (n, misses, duplicates, wake reasons) is written to tests/gates/WP-013/evidence/session-report.md
  CHECK: node tools/gates/wp-013/check-session.mjs --part report
  EXPECT: REPORT WRITTEN
  EVIDENCE: pending

- [ ] B20: the gate's answer (Yes / Partial / No with the failed parts) is recorded in tests/gates/WP-013/evidence/answer.json and equals a fresh computation
  CHECK: node tools/gates/wp-013/record-answer.mjs --check
  EXPECT: ANSWER RECORDED
  EVIDENCE: pending
