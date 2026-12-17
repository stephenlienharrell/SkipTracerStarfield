# Gates: leaf-wp-044.2 hunter factions and grunt templates on bor (shell build chain, SF1Edit gates, one grunt slot session)

OWNS: tests/gates/WP-044/leaf-wp-044.2.md, tests/gates/WP-044/evidence/**, tests/gates/WP-141/records/evidence/dotnet-test.json, plugin/SkipTracer.esm.sha256, plugin/harvest-manifest.json, plugin/dump/SkipTracer.esm/**

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo, per docs/parts/WP-044/bor-run.md: run the C# generator tests (the new LeveledTests included), build SkipTracer.esm from plugin/records with the frozen lock and check its headers (zero vanilla overrides), record its hash, run tools\build.ps1 -SkipXEdit (PapyrusCompiler without -release, checks, Archive2, package), build, compile and deploy the dev-only harness, then (PC free) the SF1Edit report line, header gate and record dump, and one self-quitting game session in which the harness spawns tier 1 and tier 2 grunts of both pools into the four alias slots of SkTr_Test_GruntSlots, logs them, cleans up and logs that they are gone. No Creation Kit, no computer use.

WP-044 acceptance -> gate (MASTER-PLAN WP-044 block, copied whole into leaf-wp-044.1): "our factions and LVLN lists exist with zero vanilla list edits" -> B2 (Node header check own = records, LVLN/FACT counts), B6 (SF1Edit OVERRIDES=0), B8 (SF1Edit signature counts); "tier-1 and tier-2 grunts spawn into alias slots" -> B10; "with recoloured vanilla outfits" -> B11 (the vanilla faction suits are worn; the recolour itself is an art step, docs/parts/WP-044/grunts.md); "and are deleted at cleanup" -> B14, B15; P-29 "every spawned template carries SkTr_KW_Spawned, so dbg audit can count them" -> B10 (kw=yes on every spawn), B12 (the audit count by the keyword), B17 (the Node scan on bor). The shell-only chain of the brief (generator -> PapyrusCompiler -> Archive2 -> xedit gate) -> B2, B3, B6, B7. Positive controls of every checker run in the cloud (leaf-wp-044.1); B1c is the .NET control here.

- [ ] B0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-044/leaf-wp-044.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: pending

- [ ] B1: the C# generator builds and its whole xunit suite passed on .NET 10 for the current C# source, the leveled-list/outfit/template test included (bor-run A1)
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs && node tools/gates/wp-044/check-dotnet-leveled.mjs
  EXPECT: DOTNET LEVELED TESTS PASSED
  EVIDENCE: pending

- [ ] B1c: control: the .NET evidence from before WP-044 (no LeveledTests) is flagged
  CHECK: node tools/gates/wp-044/check-dotnet-leveled.mjs --evidence tests/gates/WP-044/fixtures/dotnet-test-before-wp044.json --must-flag
  EXPECT: DOTNET LEVELED CONTROL FLAGGED
  EVIDENCE: pending

- [ ] B2: the records generator built SkipTracer.esm (BUILD OK, two VERIFY OK, HEADER OK); the Node header check passed with own = records (zero vanilla overrides) and LVLN 4, NPC_ 4, OTFT 2, FACT 5; its hash is recorded in plugin/SkipTracer.esm.sha256 and the harvest manifest (bor-run A2)
  CHECK: node tools/gates/wp-044/check-bor-evidence.mjs --generator
  EXPECT: GENERATOR EVIDENCE OK
  EVIDENCE: pending

- [ ] B3: tools\build.ps1 -SkipXEdit packaged that plugin, compiled every script (no -release), passed the script closure and the release gate, packed and read back the Main archive (bor-run A3)
  CHECK: node tools/gates/wp-044/check-bor-evidence.mjs --package
  EXPECT: PACKAGE EVIDENCE OK
  EVIDENCE: pending

- [ ] B4: the dev-only harness plugin was built (frozen harness lock) and its script compiled without -release or -final (bor-run A4)
  CHECK: node tools/gates/wp-044/check-bor-evidence.mjs --harness
  EXPECT: HARNESS EVIDENCE OK
  EVIDENCE: pending

- [ ] B5: SkipTracer-work holds the recorded plugin and SkipTracer - Main.ba2 with no loose Scripts folder; SkTr-Harness044 holds the built harness plugin and .pex (bor-run A5)
  CHECK: node tools/gates/wp-044/check-bor-evidence.mjs --deploy
  EXPECT: DEPLOY EVIDENCE OK
  EVIDENCE: pending

- [ ] B6: (PC free) the SF1Edit report line for SkipTracer.esm: masters exactly Starfield.esm,SFBGS003.esm, MEDIUM=1, LOCALIZED=0, OVERRIDES=0, ITM=0, DELETED=0, ERRORS=0 (bor-run B1)
  CHECK: node tools/build/report-line.mjs tests/gates/WP-044/evidence/sktr-report.txt --file SkipTracer.esm --masters Starfield.esm,SFBGS003.esm
  EXPECT: REPORT LINE OK files=1
  EVIDENCE: pending

- [ ] B7: (PC free) the SF1Edit header gate passes on the deployed plugin (bor-run B1)
  CHECK: node tools/gates/wp-004/check-header.mjs tests/gates/WP-044/evidence/headergate.txt
  EXPECT: HEADER GATE OK
  EVIDENCE: pending

- [ ] B8: (PC free) SF1Edit counts our records: LVLN 4, NPC_ 4, OTFT 2, FACT 5 in SkipTracer.esm, OVERRIDES=0 (bor-run B1)
  CHECK: node tools/gates/wp-044/check-bor-evidence.mjs --sigs
  EXPECT: XEDIT SIGS OK
  EVIDENCE: pending

- [ ] B9: (PC free) the game session ran to the harness DONE line and quit by itself; sktr_game.py exit 0 (restore equal, overwrite empty) (bor-run B2)
  CHECK: node tools/gates/wp-044/check-bor-evidence.mjs --session
  EXPECT: SESSION EVIDENCE OK
  EVIDENCE: pending

- [ ] B10: WP-044 acceptance: tier-1 and tier-2 grunts of both pools spawned into slots 0-3 of SkTr_Test_GruntSlots, each in its slot alias, enabled, in its pool's faction, carrying SkTr_KW_Spawned and its own tier keyword only
  CHECK: node tools/gates/wp-044/check-session.mjs --part spawns
  EXPECT: GRUNTS SPAWNED OK slots=4 t1=2 t2=2
  EVIDENCE: pending

- [ ] B11: each grunt wears its pool's faction suit (the vanilla suit item of SkTr_Outfit_Grunt_Tracker / _Fleet)
  CHECK: node tools/gates/wp-044/check-session.mjs --part suits
  EXPECT: SUITS OK worn=4/4
  EVIDENCE: pending

- [ ] B12: P-29: the dbg-audit count of loaded references with SkTr_KW_Spawned rose by at least 4 with the spawns, and the four slots read filled
  CHECK: node tools/gates/wp-044/check-session.mjs --part audit
  EXPECT: AUDIT SPAWNED OK
  EVIDENCE: pending

- [ ] B13: D24: a second spawn into the filled slot 0 was refused and the slots stayed at 4
  CHECK: node tools/gates/wp-044/check-session.mjs --part refill
  EXPECT: REFILL REFUSED OK
  EVIDENCE: pending

- [ ] B14: WP-044 acceptance: CleanupAll emptied the four slots, and every grunt is disabled and deleted; the test quest stopped; DONE spawned=4 gone=4
  CHECK: node tools/gates/wp-044/check-session.mjs --part cleanup
  EXPECT: CLEANUP GONE OK removed=4 gone=4
  EVIDENCE: pending

- [ ] B15: after cleanup the audit count of SkTr_KW_Spawned references is back to the count before the spawns (nothing of ours left loaded)
  CHECK: node tools/gates/wp-044/check-session.mjs --part after
  EXPECT: AUDIT AFTER OK
  EVIDENCE: pending

- [ ] B16: the committed evidence holds no Windows user folder, e-mail, Steam ID, banned word or binary
  CHECK: node tools/gates/wp-044/check-hygiene.mjs --paths tests/gates/WP-044/evidence,plugin/dump/SkipTracer.esm,plugin/SkipTracer.esm.sha256,plugin/harvest-manifest.json
  EXPECT: HYGIENE OK
  EVIDENCE: pending

- [ ] B17: P-29 on bor: the planner (venv Python) reads every NPC template with SkTr_KW_Spawned and the grunt record rules hold
  CHECK: node tools/gates/wp-044/check-spec.mjs
  EXPECT: GRUNT SPEC OK
  EVIDENCE: pending
