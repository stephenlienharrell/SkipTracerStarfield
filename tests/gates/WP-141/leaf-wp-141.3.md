# Gates: leaf-wp-141.3 WP-141 records-as-code generator (cloud; live runs are leaf-wp-141.5 on bor)

OWNS: tools/records/**, tools/gates/wp-141/records/**, tests/gates/WP-141/leaf-wp-141.3.md, tests/gates/WP-141/records/**, docs/parts/WP-141/records-generator.md, plugin/records/README.md

Scope: turn the WP-205 P5 probe (Mutagen.Bethesda.Starfield 0.54.4 wrote QUST/VMAD/fragment, DIAL, INFO, MESG, TMLM/TERM, NPC_, CELL, ACHR; Spriggit 0.41.0 round trip byte-identical; SF1Edit and the game read it) into a maintained generator under tools/records/: YAML/JSON record specs in a repo folder (default plugin/records/) -> a validated, deterministic plan with FormIDs held in a lock file -> a C#/.NET 10 Mutagen writer that writes the authoring-mode-B work file SkipTracer.esp -> the mode-B convert to the medium-master SkipTracer.esm -> a readback dump diffed against the plan -> a Spriggit export with a round-trip and committed-tree diff. Record types from the WP-141 brief: quests (stages, log entries, objectives, script VMAD with properties, stage fragments), quest reference and location aliases, globals, messages, keywords, factions, NPC templates, terminals and terminal menus, dialogue topics and INFO responses (text, WEM File number, a small condition set, set-parent-quest-stage). Unsupported features are documented and rejected by the validator. Hard rules enforced: SkTr_ prefix, never the banned word (D131), masters only Starfield.esm and SFBGS003.esm (D214), no vanilla overrides and no placed refs (D26), no SFSE. The cloud has no .NET SDK (the SDK download host is refused by this session's proxy), so the C# build and its in-memory round-trip tests are a runnable-on-evidence gate (G10) that leaf-wp-141.5 or any .NET host fills; live loads (SF1Edit, harness, Spriggit on a generator-built plugin, PapyrusCompiler on emitted fragments) are listed for leaf-wp-141.5 (G13). WP-141 block (MASTER-PLAN v1.5, copied for reference): "Scope 2. Repo tools ... the records-as-code generator (if P5 passed) ... Acceptance: each new tool passes its own tests on fixtures in the cloud (runnable) and one live run on bor (runnable on evidence)". Brief section 4 leaf row: "leaf-wp-141.3 records-as-code generator | cloud (+ .NET) | tools/records/** (Mutagen project), Spriggit YAML layout | 141.1 | generator for the record types P5 proved; scenes and a voiced INFO added as the first unproven cases". Gate idea kept: "a generator output with a missing VMAD property is flagged" (G7c).

- [ ] G0: this ledger has zero lint errors in strict mode
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict tests/gates/WP-141/leaf-wp-141.3.md
  EXPECT: LINT OK
  EVIDENCE: pending

- [ ] G1: every package and tool version of the generator is pinned exactly (Mutagen.Bethesda.Starfield equal to the P5-proven 0.54.4, net10.0 target, global.json SDK pin, test packages, PyYAML, Spriggit 0.41.0 in the config) with no floating or range versions
  CHECK: node tools/gates/wp-141/records/check-pins.mjs --root tools/records --p5 tools/pc/probe/mutagen/SkTrWp205Gen.csproj
  EXPECT: RECORDS PINS OK
  EVIDENCE: pending

- [ ] G1c: control: a fixture project with a floating package version is flagged by the pin check
  CHECK: node tools/gates/wp-141/records/check-pins.mjs --root tests/gates/WP-141/records/fixtures/bad-pins --p5 tools/pc/probe/mutagen/SkTrWp205Gen.csproj --must-flag E_FLOATING_VERSION
  EXPECT: CONTROL FLAGGED E_FLOATING_VERSION
  EVIDENCE: pending

- [ ] G2: the Python planner, validator, convert, verify, fragment and Spriggit-step unit tests all pass with no skips and no failures (count measured from the test run)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tools/records/tests --min 30
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: pending

- [ ] G3: the plan built from the example specs holds at least one record of every brief record kind (Quest, QuestReferenceAlias, QuestLocationAlias, Global, Message, Keyword, Faction, Npc, Terminal, TerminalMenu, DialogTopic, DialogResponses), and the C# writer, the C# dumper and the README each handle every kind
  CHECK: node tools/gates/wp-141/records/check-coverage.mjs --specs tools/records/examples --root tools/records
  EXPECT: RECORDS COVERAGE OK
  EVIDENCE: pending

- [ ] G3c: control: a fixture plan with no Faction record is flagged by the coverage check
  CHECK: node tools/gates/wp-141/records/check-coverage.mjs --plan tests/gates/WP-141/records/fixtures/plan-no-faction.json --root tools/records --must-flag E_KIND_MISSING
  EXPECT: CONTROL FLAGGED E_KIND_MISSING
  EVIDENCE: pending

- [ ] G4: the validator rejects every bad spec fixture with its expected error code (missing SkTr_ prefix, the banned word built at run time, duplicate EditorID, unresolved reference, vanilla override, master outside Starfield.esm/SFBGS003.esm, placed reference, unknown enum name, unknown field) and accepts the example specs
  CHECK: node tools/gates/wp-141/records/check-validator.mjs --fixtures tests/gates/WP-141/records/fixtures/specs --good tools/records/examples
  EXPECT: RECORDS VALIDATOR OK
  EVIDENCE: pending

- [ ] G5: FormIDs are stable: two plan runs give byte-identical plans, a record added later keeps every earlier FormID, a removed record's FormID is never reused, and --frozen fails when the lock would change
  CHECK: node tools/gates/wp-141/records/check-stability.mjs --specs tools/records/examples
  EXPECT: RECORDS FORMIDS STABLE
  EVIDENCE: pending

- [ ] G6: the mode-B convert turns a work .esp into a same-named .esm with the Master and Medium header flags set and every other byte unchanged, and the header check accepts only Starfield.esm and SFBGS003.esm as masters
  CHECK: node tools/gates/wp-141/records/check-convert.mjs
  EXPECT: RECORDS CONVERT OK
  EVIDENCE: pending

- [ ] G6c: control: a plugin header listing a third master is flagged by the header check
  CHECK: node tools/gates/wp-141/records/check-convert.mjs --control extra-master --must-flag E_MASTER_NOT_ALLOWED
  EXPECT: CONTROL FLAGGED E_MASTER_NOT_ALLOWED
  EVIDENCE: pending

- [ ] G7: the diff check passes a readback dump that equals the plan, field by field
  CHECK: node tools/gates/wp-141/records/check-verify.mjs --plan tests/gates/WP-141/records/fixtures/verify/plan.json --dump tests/gates/WP-141/records/fixtures/verify/dump-good.json
  EXPECT: RECORDS VERIFY OK
  EVIDENCE: pending

- [ ] G7c: control: a readback dump whose quest VMAD lost a script property is flagged by the diff check
  CHECK: node tools/gates/wp-141/records/check-verify.mjs --plan tests/gates/WP-141/records/fixtures/verify/plan.json --dump tests/gates/WP-141/records/fixtures/verify/dump-missing-vmad-prop.json --must-flag E_FIELD_MISSING
  EXPECT: CONTROL FLAGGED E_FIELD_MISSING
  EVIDENCE: pending

- [ ] G8: the Spriggit step runs serialize, deserialize, serialize with Spriggit.Yaml.Starfield 0.41.0, finds the two YAML trees identical and the rebuilt plugin byte-identical, and diffs the tree against a committed tree (run against a fake Spriggit CLI in the cloud)
  CHECK: node tools/gates/wp-141/records/check-spriggit.mjs --mode good
  EXPECT: RECORDS SPRIGGIT STEP OK
  EVIDENCE: pending

- [ ] G8c: control: a Spriggit run whose second YAML tree differs from the first is flagged
  CHECK: node tools/gates/wp-141/records/check-spriggit.mjs --mode drift --must-flag E_ROUNDTRIP_DIFF
  EXPECT: CONTROL FLAGGED E_ROUNDTRIP_DIFF
  EVIDENCE: pending

- [ ] G9: every unsupported feature in tools/records/schema/unsupported.json is named in the README with its route (CK, later leaf or never) and a spec that uses it is rejected with E_UNSUPPORTED
  CHECK: node tools/gates/wp-141/records/check-unsupported.mjs --root tools/records
  EXPECT: RECORDS UNSUPPORTED DOCUMENTED
  EVIDENCE: pending

- [ ] G10: the C# generator builds and its in-memory Mutagen round-trip tests pass on a .NET 10 host (runnable on evidence: dotnet build and dotnet test output written by tools/records/run_dotnet_tests.py, bound to the current C# source hash)
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs --evidence tests/gates/WP-141/records/evidence/dotnet-test.json --root tools/records
  EXPECT: RECORDS DOTNET TESTS PASSED
  EVIDENCE: pending

- [ ] G10c: control: dotnet evidence whose source hash does not match the current C# source is flagged as stale
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs --evidence tests/gates/WP-141/records/fixtures/dotnet-stale.json --root tools/records --must-flag E_STALE_EVIDENCE
  EXPECT: CONTROL FLAGGED E_STALE_EVIDENCE
  EVIDENCE: pending

- [ ] G11: no owned file contains the banned word (D131) or a personal path or address, and the generator sources carry no machine-specific absolute path outside the config defaults
  CHECK: node tools/gates/wp-141/records/check-hygiene.mjs --paths tools/records,tools/gates/wp-141/records,tests/gates/WP-141/records,docs/parts/WP-141/records-generator.md,plugin/records/README.md
  EXPECT: RECORDS HYGIENE OK
  EVIDENCE: pending

- [ ] G11c: control: a temporary file holding the banned word (assembled at run time) is flagged by the hygiene check
  CHECK: node tools/gates/wp-141/records/check-hygiene.mjs --control --must-flag E_BANNED_WORD
  EXPECT: CONTROL FLAGGED E_BANNED_WORD
  EVIDENCE: pending

- [ ] G12: every plan field of every kind listed in tools/records/schema/fields.json is read by the C# writer and written by the C# dumper, and every enum the writer parses has its names in schema/enums.json (static parity, since the cloud cannot compile C#)
  CHECK: node tools/gates/wp-141/records/check-parity.mjs --root tools/records
  EXPECT: RECORDS PARITY OK
  EVIDENCE: pending

- [ ] G12c: control: a fields list naming a field the C# writer never reads is flagged
  CHECK: node tools/gates/wp-141/records/check-parity.mjs --root tools/records --fields tests/gates/WP-141/records/fixtures/fields-extra.json --must-flag E_FIELD_NOT_WRITTEN
  EXPECT: CONTROL FLAGGED E_FIELD_NOT_WRITTEN
  EVIDENCE: pending

- [ ] G13: the leaf-wp-141.5 handoff in docs/parts/WP-141/records-generator.md lists each live bor run with its command and pass rule (dotnet test, generator build of the examples, SF1Edit readback, Spriggit round trip on the generated plugin, harness FormID lookup in game, PapyrusCompiler on the emitted fragments, a templated NPC loading in game, a voiced INFO playing)
  CHECK: node tools/gates/wp-141/records/check-handoff.mjs --doc docs/parts/WP-141/records-generator.md
  EXPECT: RECORDS HANDOFF LISTED
  EVIDENCE: pending
