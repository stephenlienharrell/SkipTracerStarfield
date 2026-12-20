# Gates: leaf-wp-012.1 persistence, names, text (cloud: generator kinds, test plugin, harness, checkers, bor run sheet)

OWNS: tools/records/recordslib/planner.py, tools/records/schema/fields.json, tools/records/records.config.json, tools/records/README.md, tools/records/SkTrRecords/RecordWriter.cs, tools/records/SkTrRecords/CellWriter.cs, tools/records/SkTrRecords/Program.cs, tools/records/SkTrRecords/RecordDumper.cs, tools/records/SkTrRecords.Tests/Wp012GeneratorTests.cs, tools/records/tests/test_wp012_kinds.py, tools/records/tests/test_planner.py, tests/gates/WP-141/records/fixtures/fields-extra.json, tests/gates/WP-141/records/evidence/dotnet-test.json, tools/gates/wp-012/**, tests/gates/WP-012/**, docs/parts/WP-012/**

Scope: everything WP-012 needs before bor, done in the cloud: the records generator learns the record shapes the tests need (placed actors in our own cells, aliases forced onto our own placed refs, struct-array script properties, custom actor values, slates; Python planner and C# writer/dumper, with tests); a dev-only test plugin template (FormID block 000D00-000DFF) rendered into five session variants; the harness script (cloud Papyrus check); the bor runner with unit tests; evidence checkers for every question with fixture logs and positive controls; the Yes/No/Partial answer recorder; the record-only questions answered from sources; the bor run sheet docs/parts/WP-012/bor-run.md and the draft bor ledger tests/gates/WP-012/leaf-wp-012.2.md.

WP-012 block (MASTER-PLAN, copied 2026-12-20; snapshot tests/gates/WP-012/wp-012-block.md):

> **WP-012 Gates G-11, G-06, G-27: persistence, names, text replacement**
> - F/D: F-19, F-21, F-24, F-02, F-45 · D41, D78, D61
> - Depends: 006 · Runs: PC-CK, PC-G (B3)
> - Acceptance: custom AV, added keyword, SetOutfit, CopyAppearance, ChangeHeadPart (scar), SetCombatStyle survive save/load/quit; CK fills a struct-array property; array of 130 entries behaves as documented; SetOverrideName with alias token shows on HUD, scanner, dialogue, terminal after reload; Message and slate show alias names and numbers. Fallbacks: alternate pre-built actors per stage; fixed names; pre-authored text variants.
> - Added 2026-12-09: alias fill on parked hunters (start-game quest, forced alias on a CK-placed initially disabled actor; the same dead; flags off, failure recorded; a second plugin version adds an alias: load, record, fill by script); 20 actors killed in one frame x5, guarded counter exact, no stack dump; holding-cell reset (change AV, keyword, outfit, inventory of a parked hunter, kill a second and park; 30+ game days, save, quit, load, bring both in; if anything reverts, flag no-reset and re-run); record-only (RT-34): the array cap (64 or more passes; roster limit 40), `new T[n]` variable size, whether AddSpell exists, whether a quest-variable condition exists.

Deviation (stated, not hidden): "CK fills a struct-array property" and "CK-placed actor" are done by the records generator, which writes the same records with no CK step (MASTER-PLAN section 2.2 records-as-code); the bor run reads the property and fills the aliases in game, so the in-game half of each clause is unchanged. The cap clause follows the 2026-12-09 replacement (any cap of 64 or more passes). G-11, G-06, G-27 answers and each fallback stay questions for Stephen when not Yes.

Acceptance clause -> gate: the generator able to write the test records -> G1-G5u (planner, C#, fixture build, parity); the test plugin and its five variants -> G6, G6c; the harness -> G7; the runner -> G8; the SF1Edit lookup read-only -> G9; every in-game question judged from evidence (persistence, holding cell, alias fill, kill counter, arrays, Reset, eyes session) -> G10, G10c (fixture logs, one control per question) and leaf-wp-012.2 B7-B14s; the Yes/No/Partial answers -> G11, G11p and leaf-wp-012.2 B15; bor evidence files -> G12, G12c; AddSpell exists and a quest-variable condition exists (record-only) -> G13; bor run sheet and draft ledger -> G14, G14c, G15; hygiene -> G16, G16c; the shipping plugin unchanged -> G17.

- [ ] G0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-012.1.md
  EXPECT: LEDGER LINT OK manual=0

- [ ] G1: the generator's Python tests pass, the WP-012 tests included (placed actors, own book base, forced alias onto our placed refs, struct arrays, actor values, slates)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tools/records/tests --min 171
  EXPECT: RECORDS PY TESTS OK

- [ ] G2: every [Fact] of tools/records/SkTrRecords.Tests/Wp012GeneratorTests.cs passed on .NET 10 for the current C# source (cloud run of run_dotnet_tests.py)
  CHECK: node tools/gates/wp-012/check-dotnet-wp012.mjs
  EXPECT: DOTNET WP012 TESTS PASSED facts=6

- [ ] G2c: control: the .NET evidence of the source before WP-012 is flagged
  CHECK: node tools/gates/wp-012/check-dotnet-wp012.mjs --evidence tests/gates/WP-012/fixtures/dotnet-test-before-wp012.json --must-flag
  EXPECT: DOTNET WP012 CONTROL FLAGGED

- [ ] G3: the whole .NET suite evidence is current for the C# source (WP-141 G10 rule)
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs --root tools/records
  EXPECT: RECORDS DOTNET TESTS PASSED

- [ ] G4: the generator builds the WP-012 fixture end to end with no game data (plan with frozen lock, C# write, dump, verify, esm, re-encode, verify, header), and the committed fixture plan is current
  CHECK: node tools/gates/wp-012/check-generator.mjs
  EXPECT: GENERATOR FIXTURE OK records=8

- [ ] G5: the schema fields of the new kinds match the C# writer and dumper (WP-141 parity rule)
  CHECK: node tools/gates/wp-141/records/check-parity.mjs
  EXPECT: RECORDS PARITY OK

- [ ] G5u: every unsupported key stays documented in tools/records/README.md
  CHECK: node tools/gates/wp-141/records/check-unsupported.mjs
  EXPECT: RECORDS UNSUPPORTED DOCUMENTED

- [ ] G6: the test plugin template renders five session variants that plan with the frozen lock inside block 000D00-000DFF (block registered in tools/records/records.config.json), only the v2 variant has the added alias, and the harness properties and struct members equal the spec's
  CHECK: node tools/gates/wp-012/check-proto.mjs
  EXPECT: PROTO SPEC OK variants=5 records=39

- [ ] G6c: control: a harness property missing from the spec is flagged
  CHECK: node tools/gates/wp-012/check-proto.mjs --drop Scar --must-flag
  EXPECT: PROTO CONTROL FLAGGED

- [ ] G7: the harness script passes the cloud Papyrus check (Caprica against the vanilla sources)
  CHECK: node tools/papyrus-check/check.mjs tests/gates/WP-012/bor/proto/SkTr_Harness012.psc
  EXPECT: PAPYRUS CHECK OK files=1

- [ ] G8: the bor runner's unit tests pass (render, lookup parsing, session chain and saves, shot timing, eyes items, the committed cloud render current)
  CHECK: node tools/gates/wp-012/run-tests.mjs --min 18
  EXPECT: WP012 RUNNER TESTS OK

- [ ] G9: the SF1Edit lookup script only reads
  CHECK: python3 tools/pc/sktr_xedit.py check-script tests/gates/WP-012/bor/SkTr_Lookup012.pas
  EXPECT: READ-ONLY

- [ ] G10: every session check passes on the fixture logs (run, arrays, fill, kill, persist, hold, reset, eyes-run)
  CHECK: node tools/gates/wp-012/check-fixtures.mjs
  EXPECT: SESSION CHECKS OK gates=8

- [ ] G10c: control: each of 11 broken logs (no DONE, short struct array, alias not holding, v2 alias not holding, a lost guarded count, a stack dump, a lost AV after reload, too few days, a revived body, no Reset lines, a missing capture) is flagged by its check
  CHECK: node tools/gates/wp-012/check-fixtures.mjs --controls
  EXPECT: SESSION CONTROLS FLAGGED n=11

- [ ] G11: the answer recorder gives Yes for G-11, G-06 and G-27 on the all-seen fixture and its file is current
  CHECK: node tools/gates/wp-012/record-answer.mjs --fixture good --check
  EXPECT: ANSWER RECORDED G-11=Yes G-06=Yes G-27=Yes fill=Yes kill=Yes hold=Yes struct=Yes

- [ ] G11p: control: a fixture where scanner and slate fail gives Partial (with the fallback questions in branches)
  CHECK: node tools/gates/wp-012/record-answer.mjs --fixture partial --check
  EXPECT: ANSWER RECORDED G-11=Partial G-06=Partial G-27=Partial

- [ ] G12: the bor evidence checker passes a complete fixture evidence folder (picks, five builds, compile, deploy, runs)
  CHECK: node tools/gates/wp-012/check-bor-evidence.mjs --build --dir tests/gates/WP-012/fixtures/evidence
  EXPECT: BUILD EVIDENCE OK

- [ ] G12c: control: a v2 variant carrying the apply hash (not rebuilt) is flagged
  CHECK: node tools/gates/wp-012/check-bor-evidence.mjs --build --dir tests/gates/WP-012/fixtures/evidence-bad --must-flag
  EXPECT: BUILD CONTROL FLAGGED

- [ ] G13: record-only questions from sources (network): xEdit's Starfield definitions list GetVMQuestVariable and GetVMScriptVariable; the vanilla Papyrus sources declare AddSpell and every function the harness uses and lack the read-backs it cannot use
  CHECK: node tools/gates/wp-012/check-sources.mjs
  EXPECT: SOURCES CONFIRM WP012 conditions=2 functions=11 absent=4

- [ ] G14: the bor run sheet is complete and runnable (every bor gate named, scripts exist, sessions only in PC-free parts, computer use only in Part E, redacted gate-check)
  CHECK: node tools/gates/wp-012/check-runsheet.mjs
  EXPECT: RUNSHEET OK gates=19

- [ ] G14c: control: a sheet with a game session in a windowless part and a gate missing is flagged
  CHECK: node tools/gates/wp-012/check-runsheet.mjs --sheet tests/gates/WP-012/fixtures/bor-run-bad.md --must-flag
  EXPECT: RUNSHEET CONTROL FLAGGED

- [ ] G15: the draft bor ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-012/leaf-wp-012.2.md
  EXPECT: LEDGER LINT OK manual=0

- [ ] G16: no file of this leaf holds the banned word, and none is a plugin or compiled script
  CHECK: node tools/gates/wp-012/check-hygiene.mjs
  EXPECT: HYGIENE OK

- [ ] G16c: control: the hygiene scan flags a file with the word and a .esp
  CHECK: node tools/gates/wp-012/check-hygiene.mjs --control
  EXPECT: HYGIENE CONTROL FLAGGED

- [ ] G17: the shipping plugin's records are unchanged: its specs still plan with the frozen lock
  CHECK: python3 tools/records/sktr_records.py plan --frozen --out /tmp/wp012-main-plan.json
  EXPECT: lockChanged=false
