# Gates: leaf-wp-201.2 quest lifecycle on bor (PC shell, then one game session of about 15-20 minutes)

OWNS: tests/gates/WP-201/leaf-wp-201.2.md, tests/gates/WP-201/evidence/**, tests/gates/WP-201/proto/**, tests/gates/WP-141/records/evidence/dotnet-test.json, docs/parts/WP-201/gate-results.md

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo, per docs/parts/WP-201/bor-run.md: run the C# generator tests (the new SceneTests read the written bytes), build the dev-only test plugin SkTr_Proto_WP201.esm (five lifecycle test quests, each with two aliases, a timer, a remote registration and a timer-only scene; a beacon quest; the harness quest), compare its scene bytes with the vanilla timer-only scenes of Starfield.esm (read-only), compile and deploy the six scripts, then (PC free) one self-quitting game session in which the harness runs 50 raw stop/start cycles (plain Stop() and Start(), no routine), 50 cycles of the start routine, 20 immediate Start()-after-Stop() probes, 20 cycles of the two-quest fallback and the three forced failures, and logs each item's state; then decide the gates from the log and record the answer and the behaviour table. Windowless except the one game session; no Creation Kit, no SF1Edit, no computer use.

Question this ledger answers (Yes / Partial / No, written to tests/gates/WP-201/evidence/answer.json and docs/parts/WP-201/gate-results.md by B12): does a repeatable quest holding an alias, a timer, a remote registration and a scene survive 50 stop/start cycles with a start routine that never fails (Yes: 50/50 and the forced failures clean; Partial: only the generated scene failed, so scenes of repeatable quests come from the CK; No: the fallback, two identical encounter quests used in turn, whose own result B11 records)? The behaviour table (B8) answers what Stop() leaves behind and whether Start() right after Stop() is refused.

b23 re-run (2026-12-21 cloud fix after b22): the generator now writes vanilla-shaped scenes (an actor bound to a quest alias, ALID and FNAM on the timer action, WNAM on the phase), so B1, B3, B4 and B4c changed and every Part runs again; the session checks compare words without case (B8 now also needs every quick cycle readable, B8c is new); the routine check flags a Start() made before the quest had stopped (L11).

WP-201 acceptance -> gate: 50 cycles logged with each item's state after stop and after start -> B8; the start routine fails 0/50 -> B9 (controls B9c, B9d: the same log, altered in memory, is flagged); forced failures (hunter in another encounter, no navmesh point, ship form None) each end in a clean skip, no orphan (RT-21) -> B10 (control B10c); the fallback's evidence -> B11; the answer -> B12. Tooling: B1/B1c/B13 (C# tests on bor), B2-B7 (built bytes, vanilla comparison, compile, deploy, session ran). B9 and B10 may stay unmet: that is an engine finding, recorded by B12, and the gate is not softened.

- [ ] B0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-201/leaf-wp-201.2.md
  EXPECT: LEDGER LINT OK manual=0

- [ ] B1: the C# generator builds on bor and every [Fact] of tools/records/SkTrRecords.Tests/SceneTests.cs passed on .NET 10 for the current C# source, recorded on Windows (run_dotnet_tests.py evidence; the whole-suite rule of WP-141 G10 included)
  CHECK: node tools/gates/wp-201/check-dotnet-scene.mjs --host Windows
  EXPECT: DOTNET SCENE TESTS PASSED facts=4

- [ ] B1c: control: the .NET evidence of the source before WP-201 is flagged (stale source, no scene tests)
  CHECK: node tools/gates/wp-201/check-dotnet-scene.mjs --evidence tests/gates/WP-201/fixtures/dotnet-test-before-wp201.json --must-flag
  EXPECT: DOTNET SCENE CONTROL FLAGGED

- [ ] B2: the test plugin was built by the generator from tests/gates/WP-201/bor/proto (frozen lock): BUILD OK and VERIFY OK in the log, its hash recorded in tests/gates/WP-201/proto/SkTr_Proto_WP201.esm.sha256
  CHECK: node tools/gates/wp-201/check-bor-evidence.mjs --build
  EXPECT: BUILD EVIDENCE OK

- [ ] B3: the built plugin (the recorded hash) holds the five scenes in the vanilla shape b22 measured: an actor whose ALID is an alias of its quest, only timer actions, each with FNAM and an ALID that is that actor, every phase with WNAM
  CHECK: node tools/gates/wp-201/scene-layout.mjs --plugin E:/SkipTracerDev/scratch/WP201/out/SkTr_Proto_WP201.esm --expect-sha256-file tests/gates/WP-201/proto/SkTr_Proto_WP201.esm.sha256 --min-scenes 5 --vanilla-shaped --out tests/gates/WP-201/evidence/proto-scenes.txt
  EXPECT: SCENES VANILLA-SHAPED count=5

- [ ] B4: the vanilla scenes of Starfield.esm (read-only) that hold a timer action are counted and the share of each scene-, phase-, actor- and timer-action-level subrecord and the most common values recorded (tests/gates/WP-201/evidence/vanilla-scene-stats.json, format 2)
  CHECK: node tools/gates/wp-201/scene-layout.mjs --plugin "E:/SkipTracerDev/Stock Game/Data/Starfield.esm" --stats --out tests/gates/WP-201/evidence/vanilla-scene-stats.json
  EXPECT: SCENE STATS RECORDED

- [ ] B4c: our scenes match the vanilla timer scenes: no subrecord that at least 90 % of the vanilla timer scenes, phases, actors or timer actions hold is missing from ours, and ours holds none that no vanilla one holds (our values beside vanilla's most common ones are recorded as facts; the session decides whether the scene plays)
  CHECK: node tools/gates/wp-201/scene-layout.mjs --plugin E:/SkipTracerDev/scratch/WP201/out/SkTr_Proto_WP201.esm --compare tests/gates/WP-201/evidence/vanilla-scene-stats.json --out tests/gates/WP-201/evidence/scene-compare.txt
  EXPECT: SCENE LAYOUT MATCHED scenes=5

- [ ] B5: the six scripts (harness, lifecycle script, four quest fragments) compiled with the CK's PapyrusCompiler.exe, without -release or -final
  CHECK: node tools/gates/wp-201/check-bor-evidence.mjs --compile
  EXPECT: COMPILE EVIDENCE OK scripts=6

- [ ] B6: the MO2 mod SkTr-Proto-WP201 holds the recorded plugin and the six compiled scripts
  CHECK: node tools/gates/wp-201/check-bor-evidence.mjs --deploy
  EXPECT: DEPLOY EVIDENCE OK files=7

- [ ] B7: the game session ran to the harness DONE line and quit by itself; sktr_game.py restored the profile and LOCALAPPDATA files and found MO2's overwrite empty (exit 0)
  CHECK: node tools/gates/wp-201/check-bor-evidence.mjs --session
  EXPECT: SESSION EVIDENCE OK

- [ ] B8: WP-201 acceptance: 50 raw stop/start cycles logged with each item's state (aliases, timer ticks, remote registration, scene, script variables, running/stopping/stopped) right after Stop(), 1 s later and after the next Start(); the behaviour table is written to tests/gates/WP-201/evidence/behaviour-table.md
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log --table --out tests/gates/WP-201/evidence/behaviour-table.md
  EXPECT: BEHAVIOUR TABLE RECORDED cycles=50 complete=50 quick=20

- [ ] B8c: the game folds equal string literals to one case (b22: QUICK and Quick), and the session checks give the same table, routine, forced and pair results on this log with every tag, type and word value in the other case
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log --table --mutate fold-case --same-unmutated && node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log --routine --mutate fold-case --same-unmutated && node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log --forced --mutate fold-case --same-unmutated && node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log --pair --mutate fold-case --same-unmutated
  EXPECT: PAIR SAME UNDER fold-case

- [ ] B9: WP-201 acceptance: the start routine (Start() result checked; ResetState first in the startup stage; the shutdown stage cancels every timer and unregisters every event; handlers return unless running and the run token matches; the watchdog only asks for the cleanup stage) fails 0 of 50 cycles
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log --routine --out tests/gates/WP-201/evidence/routine-result.txt
  EXPECT: START ROUTINE OK cycles=50 failed=0

- [ ] B9c: control: the same session log with one routine shutdown line removed is flagged by the routine check
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log --routine --mutate drop-shutdown --must-flag
  EXPECT: ROUTINE CONTROL FLAGGED

- [ ] B9d: control: the same session log with one ping handled after a stop is flagged by the routine check
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log --routine --mutate handle-stale-ping --must-flag
  EXPECT: ROUTINE CONTROL FLAGGED

- [ ] B10: WP-201 acceptance (RT-21): the forced failures (hunter held by the other encounter quest, no navmesh point, ship form None) each end in a clean skip with no orphan quest, nothing placed or registered, and a normal start of the same quest works afterwards
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log --forced --out tests/gates/WP-201/evidence/forced-result.txt
  EXPECT: FORCED FAILURES CLEAN cases=3 after=ok

- [ ] B10c: control: the same session log with the busy skip left running is flagged by the forced check
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log --forced --mutate orphan-skip --must-flag
  EXPECT: FORCED CONTROL FLAGGED

- [ ] B11: the fallback's evidence (two identical encounter quests used in turn, 20 cycles) is recorded whatever the answer is
  CHECK: node tools/gates/wp-201/check-session.mjs --log tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log --pair --out tests/gates/WP-201/evidence/pair-result.txt
  EXPECT: PAIR RECORDED cycles=20

- [ ] B12: the WP-201 answer (Yes, Partial or No), its branch, the counts and the behaviour table are recorded in tests/gates/WP-201/evidence/answer.json and docs/parts/WP-201/gate-results.md and equal a recomputation from the session log
  CHECK: node tools/gates/wp-201/record-answer.mjs --check
  EXPECT: ANSWER RECORDED

- [ ] B13: regression: the WP-141 generator's .NET gate (leaf-wp-141.3 G10) passes again for the changed C# source
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs --evidence tests/gates/WP-141/records/evidence/dotnet-test.json --root tools/records
  EXPECT: RECORDS DOTNET TESTS PASSED
