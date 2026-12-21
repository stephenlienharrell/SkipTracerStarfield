# Gates: leaf-wp-011.1 tracker device terminal (cloud: generator kinds, test plugins, harness, checkers, bor run sheet)

OWNS: tools/records/recordslib/planner.py, tools/records/schema/fields.json, tools/records/SkTrRecords/RecordWriter.cs, tools/records/SkTrRecords/RecordDumper.cs, tools/records/SkTrRecords/Program.cs, tools/records/SkTrRecords/VanillaLookup.cs, tools/records/SkTrRecords.Tests/ItemTerminalTests.cs, tools/records/tests/test_items_terminal.py, tools/records/README.md, tools/records/records.config.json (the WP-011 block only), tests/gates/WP-141/records/fixtures/fields-extra.json, tests/gates/WP-141/records/evidence/dotnet-test.json, tools/gates/wp-011/**, tests/gates/WP-011/**, docs/parts/WP-011/**

Scope: WP-011 (gate G-10, tracker device terminal) in the cloud. The records generator gains the kinds Weapon and Ingestible (a copy of one vanilla item: our name, the source's model and data, scripts dropped), template body texts in terminal menus (TPLT), and a read-only `vanilla` lookup of Starfield.esm (terminal menus with template items or text tags, weapons, aid items, terminals). Two dev-only test plugins are specified in the WP-011 FormID block 000C00-000CFF (SkTr_Proto_WP011.esm: two device items, two hidden terminals in an interior cell of their own, four terminal menus with template items and template body texts, the zero-g and capture cells, the device quest; SkTr_Proto_WP011_Auto.esm: the harness quest), with two Papyrus scripts (the device quest and the S1 harness), the bor runner, the checkers that decide the bor sessions from their logs, the answer recorder, the bor run sheet docs/parts/WP-011/bor-run.md and the bor ledger tests/gates/WP-011/leaf-wp-011.2.md. Nothing here runs the game: every in-game fact is a bor gate.

WP-011 block (MASTER-PLAN, snapshot tests/gates/WP-011/wp-011-block.md). F/D read: F-43 (the device UI on a hidden terminal; fallback chained Message menus), D55 (the intel/weakness file: the dossier page with template body texts), D56 (the visible clock home screen: the home page with a template body text and a value tag), D117 (client > Broker > hunter chain: the 40 entries stand for the chain's list). Decided D-IDs only shape the test content; no story decision is made here. Deviation: RT-29 says "tag syntax read from vanilla TMLM in the CK"; it is read with the generator's Mutagen lookup instead (read-only, no CK; bor B2/B3), and the CK is not needed.

Acceptance clause -> gate: item opens the terminal on foot in a city, in combat, in zero-g, while captured -> bor B10 (harness, cloud G9/G9c); in the pilot seat, aboard a hunter ship -> bor B16 (a person, session D; cloud G9b); unloaded interior cell -> bor B11 (cloud G9, G9c); 40 dynamic entries with paging and text replacement -> generator G2, G4, G7, bor B12, B14, B16; 50 open/close cycles without errors -> bor B13 (cloud G9, G9p, G9c); tag syntax from vanilla -> G11, bor B2, B3; the item and the TMLM written by the generator (CK-05) -> G1, G2, G4; the yes/no answer with the fallback as a question for Stephen -> G10, bor B17. Brief items: FormID block -> G5; Papyrus check -> G6; bor ledger lint -> G16; run sheet with exact cmd.exe commands -> G15; redacted gate-check -> G17; no binaries, banned word -> G18; regression of the generator's earlier leaves -> G19.

- [ ] G0: this ledger passes strict lint with no manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-011.1.md
  EXPECT: LEDGER LINT OK manual=0

- [ ] G0c: the committed ledger copy has the same gates, CHECKs and EXPECTs as the working ledger
  CHECK: node tools/gates/wp-200/check-ledger-copy.mjs .unlazy/m0/gates/leaf-wp-011.1.md tests/gates/WP-011/leaf-wp-011.1.md
  EXPECT: LEDGER COPY OK

- [ ] G1: the records generator's Python tests pass, the new ones included (Weapon and Ingestible plans, template body texts, the frozen test-plugin plans with every ID in 000C00-000C7F), at least 161 tests
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tools/records/tests --min 161
  EXPECT: RECORDS PY TESTS OK

- [ ] G2: the C# generator builds and every [Fact] of ItemTerminalTests passed on .NET 10 in the cloud, for the current C# source (the copies have our name and no scripts, template items and body texts are in the bytes, the vanilla lookup lists template menus, a copy without game data is refused), with the whole-suite rule of WP-141 G10
  CHECK: node tools/gates/wp-011/check-dotnet-items.mjs
  EXPECT: DOTNET ITEMS TESTS PASSED facts=5

- [ ] G2c: positive control: the .NET evidence of the source before WP-011 is flagged
  CHECK: node tools/gates/wp-011/check-dotnet-items.mjs --evidence tests/gates/WP-011/fixtures/dotnet-test-before-wp011.json --must-flag
  EXPECT: DOTNET ITEMS CONTROL FLAGGED

- [ ] G3: regression: every plan field is still read by the C# writer and written by the dumper (WP-141 parity, the new kinds included) and the diff check passes the fixture dump
  CHECK: node tools/gates/wp-141/records/check-parity.mjs --root tools/records && node tools/gates/wp-141/records/check-verify.mjs --plan tests/gates/WP-141/records/fixtures/verify/plan.json --dump tests/gates/WP-141/records/fixtures/verify/dump-good.json
  EXPECT: RECORDS VERIFY OK

- [ ] G4: both test plugins plan with their frozen locks (no FormID would change) and equal the committed plans that the harness check reads (device item bases aside: they are picked on bor)
  CHECK: node tools/gates/wp-011/check-plans.mjs
  EXPECT: PLANS CURRENT plugins=2

- [ ] G4c: positive control: a committed plan with one changed value (EntryCount 25) is reported stale
  CHECK: node tools/gates/wp-011/check-plans.mjs --proto-fixture tests/gates/WP-011/fixtures/plan-entries25.json --must-flag
  EXPECT: PLANS CONTROL FLAGGED E_STALE

- [ ] G5: every locked FormID of the two test plugins is in the WP-011 block (device plugin 000C00-000C7F, harness 000C80-000CFF), both configs allow Starfield.esm only, and the shared config holds the WP-011 block 000C00-000CFF overlapping no other
  CHECK: node tools/gates/wp-011/check-block.mjs
  EXPECT: BLOCK OK ids=38

- [ ] G5c: positive control: a harness lock with an ID outside its range is flagged
  CHECK: node tools/gates/wp-011/check-block.mjs --auto-lock tests/gates/WP-011/fixtures/auto-lock-outside.json --must-flag
  EXPECT: BLOCK CONTROL FLAGGED E_OUTSIDE

- [ ] G6: the cloud Papyrus checker passes both dev-only scripts (compiled without -release/-final)
  CHECK: node tools/papyrus-check/check.mjs tests/gates/WP-011/bor/scripts/SkTr_Proto011_Device.psc tests/gates/WP-011/bor/scripts/SkTr_Proto011_Auto.psc
  EXPECT: PAPYRUS CHECK OK files=2

- [ ] G7: the plans, the scripts, the checker and the runner agree: every spec property is declared in its script with a matching type and in name order; EntryCount 40, PageSize 20 and Cycles 50 equal the checker's numbers; DeviceQuestId equals the lock's 000C24 and DevicePlugin the device plugin; one user log name everywhere; the runner waits for both DONE lines; the harness runs all four scripted scenarios; every template index the script fills is a template item (ID = index) or template body text; no variable named Length, no on-screen debug text, no FAIL literal, OnQuestInit present
  CHECK: node tools/gates/wp-011/check-harness.mjs
  EXPECT: HARNESS CONSISTENT

- [ ] G7c: positive control: a plan with 25 entries, a harness without the zero-g scenario and a wrong quest ID are each flagged
  CHECK: node tools/gates/wp-011/check-harness.mjs --plan tests/gates/WP-011/fixtures/plan-entries25.json --auto tests/gates/WP-011/fixtures/auto-no-zerog.psc.txt --auto-plan tests/gates/WP-011/fixtures/auto-plan-wrong-quest.json --must-flag
  EXPECT: HARNESS CONTROL FLAGGED E_ENTRIES,E_QUEST_ID,E_SCENARIO

- [ ] G8: the synthetic session logs and the synthetic bor evidence folder equal a fresh render of their generator
  CHECK: node tools/gates/wp-011/fixtures.mjs --check
  EXPECT: EVIDENCE FIXTURE CURRENT files=19

- [ ] G9: the S1 checks pass the good synthetic log: started and finished, an item open in each scripted state closed by script, every open from the unloaded cell, 40 entries built, 50 cycles with no Papyrus error about our scripts
  CHECK: L=tests/gates/WP-011/fixtures/sessions/s1-good.log; node tools/gates/wp-011/check-session.mjs --log $L --check s1 && node tools/gates/wp-011/check-session.mjs --log $L --check scenarios && node tools/gates/wp-011/check-session.mjs --log $L --check unloaded && node tools/gates/wp-011/check-session.mjs --log $L --check entries && node tools/gates/wp-011/check-session.mjs --log $L --check cycles --papyrus tests/gates/WP-011/fixtures/sessions/papyrus-good.log
  EXPECT: OPEN CLOSE CYCLES OK

- [ ] G9b: the session D check passes the good synthetic log (pilot seat landed and in space, another ship, both pages and the dossier, the DONE line)
  CHECK: node tools/gates/wp-011/check-session.mjs --log tests/gates/WP-011/fixtures/sessions/d-good.log --check d
  EXPECT: PERSON SESSION OK

- [ ] G9p: a vanilla Papyrus error whose stack does not name our scripts is not counted against the cycles
  CHECK: node tools/gates/wp-011/check-session.mjs --log tests/gates/WP-011/fixtures/sessions/s1-good.log --check cycles --papyrus tests/gates/WP-011/fixtures/sessions/papyrus-vanilla-error.log
  EXPECT: OPEN CLOSE CYCLES OK

- [ ] G9c: positive controls: each bad synthetic log is refused by its check (no device quest, no DONE line, no combat state, a loaded terminal cell, 25 entries, 49 cycles, an error in our script's stack, no opening in space)
  CHECK: F=tests/gates/WP-011/fixtures/sessions; C=tools/gates/wp-011/check-session.mjs; node $C --log $F/s1-no-device.log --check s1 --must-flag && node $C --log $F/s1-no-done.log --check s1 --must-flag && node $C --log $F/s1-no-combat.log --check scenarios --must-flag && node $C --log $F/s1-loaded.log --check unloaded --must-flag && node $C --log $F/s1-short.log --check entries --must-flag && node $C --log $F/s1-few-cycles.log --check cycles --papyrus $F/papyrus-good.log --must-flag && node $C --log $F/s1-good.log --check cycles --papyrus $F/papyrus-errors.log --must-flag && node $C --log $F/d-no-space.log --check d --must-flag
  EXPECT: SESSION CONTROL FLAGGED d E_PILOT_SPACE

- [ ] G10: the answer recorder gives Yes on the good logs and review, Partial with the four session-D facts "not tested" on S1 alone, and Partial with combat, space, render and cycles "not met" on the bad ones (with the fallback question for Stephen), each equal to its committed fixture answer
  CHECK: F=tests/gates/WP-011/fixtures/sessions; R=tools/gates/wp-011/record-answer.mjs; node $R --s1 $F/s1-good.log --s1-papyrus $F/papyrus-good.log --d $F/d-good.log --d-papyrus $F/papyrus-good.log --render $F/render-review-good.json --out $F/answer-yes.json --check && node $R --s1 $F/s1-good.log --s1-papyrus $F/papyrus-good.log --render $F/render-review-good.json --out $F/answer-s1-only.json --check && node $R --s1 $F/s1-no-combat.log --s1-papyrus $F/papyrus-errors.log --d $F/d-no-space.log --d-papyrus $F/papyrus-good.log --render $F/render-review-bad.json --out $F/answer-partial.json --check
  EXPECT: ANSWER CURRENT answer=Partial

- [ ] G11: the vanilla tag shapes are derived from a lookup (the synthetic fixture: names become X, numbers N, values *, so no game text is kept) and the shapes our test menus use are listed against them
  CHECK: node tools/gates/wp-011/vanilla-tags.mjs --vanilla tests/gates/WP-011/fixtures/vanilla-fixture.json --spec tests/gates/WP-011/bor/proto/records/proto011.yaml --out tools/records/out/wp011/vanilla-tags-fixture.json
  EXPECT: VANILLA TAGS OK templateMenus=1 taggedMenus=2 shapes=5 oursSeen=5/8

- [ ] G11c: positive control: a lookup without template menus is refused
  CHECK: node tools/gates/wp-011/vanilla-tags.mjs --vanilla tests/gates/WP-011/fixtures/vanilla-notemplate.json --spec tests/gates/WP-011/bor/proto/records/proto011.yaml --out tools/records/out/wp011/vanilla-tags-control.json --must-flag
  EXPECT: TAGS CONTROL FLAGGED E_NO_TEMPLATES

- [ ] G12: the item pick rules pick Cutter and MedPack from the synthetic lookup, the committed fixture picks equal that, and the committed device item spec is the render of those picks
  CHECK: node tools/gates/wp-011/render-items.mjs pick --vanilla tests/gates/WP-011/fixtures/vanilla-fixture.json --out tests/gates/WP-011/fixtures/picks-fixture.json --check && node tools/gates/wp-011/render-items.mjs render --picks tests/gates/WP-011/fixtures/picks-fixture.json --check
  EXPECT: ITEMS RENDER CURRENT

- [ ] G12c: positive control: a lookup with no candidate weapon is refused
  CHECK: node tools/gates/wp-011/render-items.mjs pick --vanilla tests/gates/WP-011/fixtures/vanilla-nopick.json --must-flag
  EXPECT: PICK CONTROL FLAGGED E_PICK

- [ ] G13: the bor evidence checker passes every mode on the synthetic good evidence folder (vanilla, build, compile, deploy, S1, D) and the review checker passes the good review
  CHECK: E="--evidence-dir tests/gates/WP-011/fixtures/evidence-good --hash-dir tests/gates/WP-011/fixtures/evidence-good/proto"; B=tools/gates/wp-011/check-bor-evidence.mjs; node $B --vanilla $E && node $B --build $E && node $B --compile $E && node $B --deploy $E && node $B --s1 $E && node $B --d $E && node tools/gates/wp-011/check-render-review.mjs --review tests/gates/WP-011/fixtures/sessions/render-review-good.json --shots tests/gates/WP-011/fixtures/sessions/s1-shots.json
  EXPECT: RENDER REVIEW RECORDED verdict=yes shots=2

- [ ] G13c: positive controls: an evidence folder without build files and a review of a capture S1 did not take are refused
  CHECK: node tools/gates/wp-011/check-bor-evidence.mjs --build --evidence-dir tests/gates/WP-011/fixtures/sessions --must-flag && node tools/gates/wp-011/check-render-review.mjs --review tests/gates/WP-011/fixtures/sessions/render-review-bad.json --shots tests/gates/WP-011/fixtures/sessions/s1-shots.json --must-flag
  EXPECT: RENDER CONTROL FLAGGED E_NOT_S1

- [ ] G14: the bor runner's pure parts pass their unit tests (session arguments enable the test mod and the right plugins for the session only, compile never -release, frozen builds, the DONE patterns match the scripts, the shot command passes sktr_shot.py's name checks, redaction)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tests/gates/WP-011/bor --min 11
  EXPECT: RECORDS PY TESTS OK

- [ ] G15: the bor run sheet names every leaf-wp-011.2 gate, every script it and the ledger call exists, session S1 is only in the PC-free Part B and session D only in Part D (needs Stephen), Parts A, C and E are windowless, gate-check runs only through the redacting wrapper, and no command uses grep/tail/findstr or a bare python
  CHECK: node tools/gates/wp-011/check-runsheet.mjs
  EXPECT: RUNSHEET OK gates=25

- [ ] G15c: positive control: a run sheet with a findstr command, a direct gate-check and an unknown gate is flagged
  CHECK: node tools/gates/wp-011/check-runsheet.mjs --sheet tests/gates/WP-011/fixtures/bad-bor-run.md --must-flag
  EXPECT: RUNSHEET CONTROL FLAGGED

- [ ] G16: the bor ledger leaf-wp-011.2 passes strict lint with no manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-011/leaf-wp-011.2.md
  EXPECT: LEDGER LINT OK manual=0

- [ ] G17: the redacting gate-check wrapper the run sheet uses removes the Windows user folder and login name (its self-test, with its positive control)
  CHECK: node tools/gates/wp-200/redact-gate-check.mjs --self-test
  EXPECT: REDACT SELF-TEST OK

- [ ] G18: no file this leaf writes holds the banned word (D131), and none is a plugin or compiled script
  CHECK: node tools/gates/wp-011/check-hygiene.mjs
  EXPECT: HYGIENE OK

- [ ] G18c: positive control: a temp file with the banned word and a temp .esp are both flagged
  CHECK: node tools/gates/wp-011/check-hygiene.mjs --control
  EXPECT: HYGIENE CONTROL FLAGGED

- [ ] G19: regression: every gate of the leaves whose code this leaf changed passes again (WP-141 leaf 141.3, WP-206 leaf 206.1, WP-006 leaf 006.1; their .unlazy lint copies skipped), with the one EXPECT this leaf changes on purpose named (WP-006 G22: records tests 153 -> 161)
  CHECK: node tools/gates/wp-011/run-regression.mjs
  EXPECT: REGRESSION OK ledgers=3 checks=90 skipped=1 drift=leaf-wp-006.1.md G22

- [ ] G19c: positive control: a fixture ledger with a CHECK whose EXPECT is not printed is flagged
  CHECK: node tools/gates/wp-011/run-regression.mjs --ledger tests/gates/WP-011/fixtures/regression-control.md --must-flag
  EXPECT: REGRESSION CONTROL FLAGGED regression-control.md R2
