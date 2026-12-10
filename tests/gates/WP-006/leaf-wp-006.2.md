# Gates: leaf-wp-006.2 WP-006 Test cell, holding cell, debug terminal (bor: lookup, navmesh, build, export, SF1Edit readback, compile, in-game debug runs)

OWNS: tests/gates/WP-006/leaf-wp-006.2.md, tests/gates/WP-006/evidence/**, tests/gates/WP-141/records/evidence/dotnet-test.json, plugin/SkipTracer/**, plugin/dump/SkipTracer.esm/**, plugin/SkipTracer.esm.sha256, plugin/harvest-manifest.json, plugin/records/wp006-cells.json, plugin/records/formids.lock.json, tools/gates/wp-006/cells/picks.json

Scope: on bor (E:\SkipTracerDev\repo, cmd.exe, Python only through .venv\Scripts\python.exe), the run of docs/parts/WP-006/bor-run.md: the C# cell writer's tests, the read-only SF1Edit lookup of the vanilla bases, the pick and render of plugin/records/wp006-cells.json, a work build, the one Creation Kit step (navmesh of SkTr_TestCell and SkTr_HoldingCell), the final build that carries those navmeshes (FormIDs in the WP-006 block 000A00-000AFF, reserved in the lock), the record hash, the Spriggit export under plugin/SkipTracer, the SF1Edit readback, the dev compile, and the in-game sessions text only through tests/gates/WP-006/bor/wp006_runs.py (tools/pc/sktr_game.py: bat start "coc <cell>", dev-only harness SkTr_Harness006 writes SKTR| lines and quits the game itself). Each gate's description starts with its window class: "windowless" runs from a shell while Stephen uses the PC; "PC free" needs evidence made inside the Part B block, which runs only after Stephen says "PC free" (SF1Edit, the CK, the game, and the builds between them that need the CK's output); every CHECK itself only reads files. Every in-game start is a coc start from the main menu with the vanilla Frontier given as home ship by the harness (WP-005). Manual gate: B33 (dbg say, carried: no voiced line exists yet). The clause-to-gate map is in tests/gates/WP-006/leaf-wp-006.1.md.

- [ ] B0: (windowless) this ledger passes strict lint with no error and no warning except the manual-gate warning of B33
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-006/leaf-wp-006.2.md --manual B33
  EXPECT: LEDGER LINT OK manual=1

- [ ] B1: (windowless) the C# generator with the new cell writer builds and every SkTrRecords.Tests test passes on the .NET 10 host, bound to the current C# source hash (bor-run A1)
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs --evidence tests/gates/WP-006/evidence/dotnet-test.json --root tools/records
  EXPECT: RECORDS DOTNET TESTS PASSED

- [ ] B2: (windowless) every .psc under scripts/Source (the generated SkTr_DebugCmd fragment included) and the harness compiled without -release with exit 0 and a .pex each (bor-run A2)
  CHECK: node tools/gates/wp-006/check-bor006.mjs compile tests/gates/WP-006/evidence/compile.json
  EXPECT: COMPILE OK

- [ ] B3: (windowless) one harness plugin was built per session of wp006_runs.py (cell, holding, refuse, verbs, hold), each with exit 0 and a hash (bor-run A3)
  CHECK: node tools/gates/wp-006/check-bor006.mjs variants tests/gates/WP-006/evidence/harness-variants.json
  EXPECT: VARIANTS OK n=5

- [ ] B4: (PC free) the committed picks are exactly what the fixed pick rules choose from the SF1Edit lookup report of this run, lookup hash included (bor-run X1, X2)
  CHECK: node tools/gates/wp-006/render-cells.mjs pick --lookup tests/gates/WP-006/evidence/lookup006.txt --check
  EXPECT: PICKS CURRENT

- [ ] B5: (PC free) Output "SkTr_TestCell, SkTr_HoldingCell": the planned cells hold only their allowed refs, every ref stands on its cell's real floor, and the picks are final and bound to the lookup report (bor-run X2)
  CHECK: node tools/gates/wp-006/check-cells.mjs --final tests/gates/WP-006/evidence/lookup006.txt
  EXPECT: CELLS OK FINAL

- [ ] B6: (PC free) plugin/records/wp006-cells.json is the render of the template with the final (not provisional) picks (bor-run X2)
  CHECK: node tools/gates/wp-006/render-cells.mjs render --check
  EXPECT: CELLS RENDER CURRENT provisional=false

- [ ] B7: (PC free) the frozen generator build with the carried navmeshes planned, wrote, read back and verified every record, converted to a medium master and passed the header check, with a record count equal to the lock (bor-run X4)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs build-log tests/gates/WP-006/evidence/build-wp006.txt --lock plugin/records/formids.lock.json --esm SkipTracer.esm
  EXPECT: BUILD LOG OK records=

- [ ] B8: (PC free) Output "(navmeshed)": the build carried at least one CK navmesh into each of SkTr_TestCell and SkTr_HoldingCell, with FormIDs inside the WP-006 block, reserved in the lock and used by no record (bor-run X3, X4)
  CHECK: node tools/gates/wp-006/check-bor006.mjs navmesh tests/gates/WP-006/evidence/build-wp006.txt --lock plugin/records/formids.lock.json
  EXPECT: NAVMESH OK cells=2

- [ ] B9: (PC free) the built SkipTracer.esm hashes as plugin/SkipTracer.esm.sha256 and the harvest manifest record (bor-run X4)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs esm-record tools/records/out/wp006/SkipTracer.esm --record plugin/SkipTracer.esm.sha256 --manifest plugin/harvest-manifest.json
  EXPECT: ESM RECORD OK

- [ ] B10: (PC free) the independent Node header check reads the built plugin as a medium master with masters exactly Starfield.esm, SFBGS003.esm (bor-run X4)
  CHECK: node tools/build/esm-check.mjs tools/records/out/wp006/SkipTracer.esm --masters Starfield.esm,SFBGS003.esm
  EXPECT: ESM HEADER OK

- [ ] B11: (PC free) the Spriggit round trip of the built plugin passed and the committed export plugin/SkipTracer holds exactly the files it wrote (bor-run X4)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs spriggit tests/gates/WP-006/evidence/spriggit-wp006.txt --record plugin/SkipTracer.esm.sha256 --export plugin/SkipTracer
  EXPECT: SPRIGGIT RESULT OK

- [ ] B12: (PC free) a fresh Spriggit export of the built plugin equals the committed plugin/SkipTracer tree (bor-run X4)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs spriggit tests/gates/WP-006/evidence/spriggit-wp006-compare.txt --record plugin/SkipTracer.esm.sha256 --expect-no-diff
  EXPECT: SPRIGGIT RESULT OK

- [ ] B13: (PC free) acceptance "no player-reachable dialogue, terminal or activator outside the test cell calls SkTr:Debug" on the record export: the scripts, the specs and the committed Spriggit export name the debug records only where allowed (bor-run X4; positive control in leaf-wp-006.1)
  CHECK: node tools/gates/wp-006/check-reach.mjs --spriggit plugin/SkipTracer
  EXPECT: DEBUG REACH OK

- [ ] B14: (PC free) SF1Edit's header gate on the built SkipTracer.esm with the cells passes: medium master, masters exactly the two, no override, own IDs in range (bor-run X5)
  CHECK: node tools/gates/wp-004/check-header.mjs tests/gates/WP-006/evidence/wp006-headergate.txt --file SkipTracer.esm
  EXPECT: HEADER GATE OK

- [ ] B15: (PC free) the SF1Edit text dump of SkipTracer.esm is split into plugin/dump/SkipTracer.esm with every record (bor-run X5)
  CHECK: node tools/gates/wp-004/check-split.mjs tests/gates/WP-006/evidence/wp006-dump.txt --file SkipTracer.esm
  EXPECT: SPLIT DUMP OK

- [ ] B16: (PC free) D26: the SF1Edit dump shows no record of SkipTracer.esm that overrides a vanilla record, so no ref sits in a vanilla cell and the CK step left no override (bor-run X5)
  CHECK: node tools/gates/wp-004/check-no-overrides.mjs tests/gates/WP-006/evidence/wp006-dump.txt --file SkipTracer.esm
  EXPECT: NO VANILLA OVERRIDES

- [ ] B17: (PC free) acceptance "holding cell unreachable without console": SF1Edit finds SkTr_HoldingCell and no door teleport, map marker or quest target that leads into it (bor-run X5)
  CHECK: node tools/gates/wp-006/check-bor006.mjs holding tests/gates/WP-006/evidence/holding-links.txt
  EXPECT: HOLDING CELL UNREACHABLE

- [ ] B18: (PC free) the deployed plugin is the built one (sha256) and every compiled .pex was deployed (bor-run X4)
  CHECK: node tools/gates/wp-006/check-bor006.mjs deploy tests/gates/WP-006/evidence/deploy.json --esm tools/records/out/wp006/SkipTracer.esm --compile tests/gates/WP-006/evidence/compile.json
  EXPECT: DEPLOY OK

- [ ] B19: (PC free) acceptance "coc SkTr_TestCell works": the cell session's coc start loaded SkTr_TestCell, its 3D, and the player stood on its floor (bor-run X6)
  CHECK: node tools/gates/wp-006/check-bor006.mjs harness cell
  EXPECT: HARNESS OK session=cell mode=CELL

- [ ] B20: (PC free) the console way into the holding cell works (coc SkTr_HoldingCell loads it and the player stands on its floor) (bor-run X6)
  CHECK: node tools/gates/wp-006/check-bor006.mjs harness holding
  EXPECT: HARNESS OK session=holding mode=CELL

- [ ] B21: (PC free) the refuse session ran with debug mode 0 in the test cell and ended DONE with no FAIL (bor-run X6)
  CHECK: node tools/gates/wp-006/check-bor006.mjs harness refuse
  EXPECT: HARNESS OK session=refuse mode=REFUSE

- [ ] B22: (PC free) acceptance "with SkTr_G_DebugMode at 0 every verb changes nothing and logs one refusal line": the refuse log holds exactly one refusal per sheet verb and no other SKTR line from the verbs (bor-run X6)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs refused tests/gates/WP-006/evidence/sessions/refuse/papyrus.log
  EXPECT: DEBUG LOG OK refused

- [ ] B23: (PC free) the verbs session ran with debug mode 1, set the SkTr_DebugCmd stage, put debug mode back to 0 and ended DONE with no FAIL (bor-run X6)
  CHECK: node tools/gates/wp-006/check-bor006.mjs harness verbs
  EXPECT: HARNESS OK session=verbs mode=VERBS

- [ ] B24: (PC free) acceptance "cgf SkTr:Debug.Run runs each verb ... and writes that verb's log line": every verb of the cheat sheet wrote its log line in the verbs session (bor-run X6)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs verbs tests/gates/WP-006/evidence/sessions/verbs/papyrus.log
  EXPECT: DEBUG LOG OK verbs

- [ ] B25: (PC free) acceptance "dbg mark <ID> writes exactly SKTR|MARK|<ID>" (bor-run X6)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs mark --id WP006-MARK tests/gates/WP-006/evidence/sessions/verbs/papyrus.log
  EXPECT: DEBUG LOG OK mark

- [ ] B26: (PC free) acceptance "dbg dump ... every key group present, and sktr_log.py diff-state parses two dumps with no error" (bor-run X6; malformed-line control in leaf-wp-006.1)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs dump tests/gates/WP-006/evidence/sessions/verbs/papyrus.log
  EXPECT: DEBUG LOG OK dump

- [ ] B27: (PC free) acceptance "the setstage fallback uses SkTr_DebugCmd ... the same stage runs twice in a row": stage 10 set twice by the harness ran dump twice, each followed by SKTR|CMD|ready (bor-run X6)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs cmd --stage 10 tests/gates/WP-006/evidence/sessions/verbs/papyrus.log
  EXPECT: DEBUG LOG OK cmd

- [ ] B28: (PC free) acceptance "dbg seq runs a 50-step sequence unattended to END" (also the FH-9 runtime proof) (bor-run X6)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs seq --name selftest50 --steps 50 tests/gates/WP-006/evidence/sessions/verbs/papyrus.log
  EXPECT: DEBUG LOG OK seq

- [ ] B29: (PC free) acceptance "dbg audit, in a script that shares no state with the encounter code": the audit-control run spawned one probe carrying SkTr_KW_Spawned and the next audit counted it (bor-run X6)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs audit-control tests/gates/WP-006/evidence/sessions/verbs/papyrus.log
  EXPECT: DEBUG LOG OK audit-control

- [ ] B30: (PC free) acceptance "dbg dump-refs lists every ref our scripts hold": the last dump-refs block is complete and its count matches its lines (bor-run X6)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs refs tests/gates/WP-006/evidence/sessions/verbs/papyrus.log
  EXPECT: DEBUG LOG OK refs

- [ ] B31: (PC free) the wait verb really passed 2 game hours from the timer event (FH-12 input for WP-008) (bor-run X6)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs wait --hours 2 tests/gates/WP-006/evidence/sessions/verbs/papyrus.log
  EXPECT: DEBUG LOG OK wait

- [ ] B32: (PC free) the hold session ran with debug mode 1 and Arg1 = 1 in the test cell, held for the computer-use block and ended DONE with no FAIL (bor-run X7)
  CHECK: node tools/gates/wp-006/check-bor006.mjs harness hold
  EXPECT: HARNESS OK session=hold mode=HOLD

- [ ] B33: (PC free) acceptance "dbg say <line ID> sets a debug global to the line's say ID, makes the right speaker say the line's topic, logs SKTR|SAY|<line ID> and clears the global": carried, because no voiced line of ours exists yet; reviewer: the WP that ships the first voiced line with a debug_say_id runs check-debug-log.mjs say --id <that line ID> on its session log and writes the result here (bor-run, the carried dbg say step)

- [ ] B34: (PC free) acceptance "terminal pages open and each action logs": every terminal item 1..27, reached through the four pages, wrote SKTR|TERM|item=<n> followed by its verb's line (bor-run X7)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs term --items 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27 tests/gates/WP-006/evidence/sessions/hold/papyrus.log
  EXPECT: DEBUG LOG OK term

- [ ] B35: (PC free) the console line cgf "SkTr:Debug.Run" "mark" "WP006-CON" typed by hand wrote exactly SKTR|MARK|WP006-CON (the console path itself, not the harness) (bor-run X7)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs mark --id WP006-CON tests/gates/WP-006/evidence/sessions/hold/papyrus.log
  EXPECT: DEBUG LOG OK mark

- [ ] B36: (PC free) the console line setstage SkTr_DebugCmd 20 typed twice ran audit twice, each followed by SKTR|CMD|ready (bor-run X7)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs cmd --stage 20 tests/gates/WP-006/evidence/sessions/hold/papyrus.log
  EXPECT: DEBUG LOG OK cmd

- [ ] B37: (windowless) no file the bor session commits for WP-006 holds the banned word, a Windows user folder other than the redacted one, a Steam ID or an e-mail address (bor-run C1)
  CHECK: node tools/gates/wp-004/check-hygiene.mjs --paths tests/gates/WP-006/evidence,plugin/SkipTracer,plugin/dump/SkipTracer.esm,plugin/SkipTracer.esm.sha256,plugin/harvest-manifest.json,plugin/records,tools/gates/wp-006/cells
  EXPECT: WP004 HYGIENE OK

- [ ] B38: (windowless) every file of the record export plugin/SkipTracer and of the split dump plugin/dump/SkipTracer.esm is in git (staged or committed) (bor-run C2)
  CHECK: node tools/gates/wp-005/check-tracked.mjs --paths plugin/SkipTracer,plugin/dump/SkipTracer.esm
  EXPECT: TRACKED OK
