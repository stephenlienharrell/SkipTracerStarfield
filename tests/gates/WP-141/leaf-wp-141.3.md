# Gates: leaf-wp-141.3 WP-141 records-as-code generator (cloud; live runs are leaf-wp-141.5 on bor)

OWNS: tools/records/**, tools/gates/wp-141/records/**, tests/gates/WP-141/leaf-wp-141.3.md, tests/gates/WP-141/records/**, docs/parts/WP-141/records-generator.md, plugin/records/README.md

Scope: turn the WP-205 P5 probe (Mutagen.Bethesda.Starfield 0.54.4 wrote QUST/VMAD/fragment, DIAL, INFO, MESG, TMLM/TERM, NPC_, CELL, ACHR; Spriggit 0.41.0 round trip byte-identical; SF1Edit and the game read it) into a maintained generator under tools/records/: YAML/JSON record specs in a repo folder (default plugin/records/) -> a validated, deterministic plan with FormIDs held in a lock file -> a C#/.NET 10 Mutagen writer that writes the authoring-mode-B work file SkipTracer.esp -> the mode-B convert to the medium-master SkipTracer.esm -> a readback dump diffed against the plan -> a Spriggit export with a round-trip and committed-tree diff. Record types from the WP-141 brief: quests (stages, log entries, objectives, script VMAD with properties, stage fragments), quest reference and location aliases, globals, messages, keywords, factions, NPC templates, terminals and terminal menus, dialogue topics and INFO responses (text, WEM File number, a small condition set, set-parent-quest-stage). Unsupported features are documented and rejected by the validator. Hard rules enforced: SkTr_ prefix, never the banned word (D131), masters only Starfield.esm and SFBGS003.esm (D214), no vanilla overrides and no placed refs (D26), no SFSE. The cloud has no .NET SDK (the SDK download host is refused by this session's proxy), so the C# build and its in-memory round-trip tests are a runnable-on-evidence gate (G10) that leaf-wp-141.5 or any .NET host fills; live loads (SF1Edit, harness, Spriggit on a generator-built plugin, PapyrusCompiler on emitted fragments) are listed for leaf-wp-141.5 (G13). WP-141 block (MASTER-PLAN v1.5, copied for reference): "Scope 2. Repo tools ... the records-as-code generator (if P5 passed) ... Acceptance: each new tool passes its own tests on fixtures in the cloud (runnable) and one live run on bor (runnable on evidence)". Brief section 4 leaf row: "leaf-wp-141.3 records-as-code generator | cloud (+ .NET) | tools/records/** (Mutagen project), Spriggit YAML layout | 141.1 | generator for the record types P5 proved; scenes and a voiced INFO added as the first unproven cases". Gate idea kept: "a generator output with a missing VMAD property is flagged" (G7c).

- [x] G0: this ledger has zero lint errors in strict mode
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict tests/gates/WP-141/leaf-wp-141.3.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=d7df66d24f15a43f8b3aeb07cc0043bef080a80b6dcfbff2b04961be001f210c; exit=0; EXPECT=matched; output-sha256=48630b7361dd44ee870917b12c3d19b9d7bdea738aaca16bb04d4cab83b772d2; output-bytes=8; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G1: every package and tool version of the generator is pinned exactly (Mutagen.Bethesda.Starfield equal to the P5-proven 0.54.4, net10.0 target, global.json SDK pin, test packages, PyYAML, Spriggit 0.41.0 in the config) with no floating or range versions
  CHECK: node tools/gates/wp-141/records/check-pins.mjs --root tools/records --p5 tools/pc/probe/mutagen/SkTrWp205Gen.csproj
  EXPECT: RECORDS PINS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=bed9acc7191f0dcea870d4637783e22a235c72d3ab451a3f630e0ca6eebbb4e8; exit=0; EXPECT=matched; output-sha256=a1a747802316e776bb42f5e87e539e2919e8dbe6ce334985ea5a56d4a6cb91b7; output-bytes=16; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G1c: control: a fixture project with a floating package version is flagged by the pin check
  CHECK: node tools/gates/wp-141/records/check-pins.mjs --root tests/gates/WP-141/records/fixtures/bad-pins --p5 tools/pc/probe/mutagen/SkTrWp205Gen.csproj --must-flag E_FLOATING_VERSION
  EXPECT: CONTROL FLAGGED E_FLOATING_VERSION
  EVIDENCE: automatic-evidence=v1; definition-sha256=a4a4fa80ecab26c9737a371022ad82f5f3a1c5713613306e763d60ec11ba96b9; exit=0; EXPECT=matched; output-sha256=034aeca8438a6de3678b68bb2333b44c23a359f04316b1be267dde64dae8cb31; output-bytes=35; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G2: the Python planner, validator, convert, verify, fragment and Spriggit-step unit tests all pass with no skips and no failures (count measured from the test run)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tools/records/tests --min 30
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=4bfd98ce92885402bc7a8d5e174ad56f31cf1e9e4e04e8a72fe3913945ab0c89; exit=0; EXPECT=matched; output-sha256=d6c3c4af689ee2073df45ad8340077ed9f80104abb7061f1aab6a43e85390161; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G3: the plan built from the example specs holds at least one record of every brief record kind (Quest, QuestReferenceAlias, QuestLocationAlias, Global, Message, Keyword, Faction, Npc, Terminal, TerminalMenu, DialogTopic, DialogResponses), and the C# writer, the C# dumper and the README each handle every kind
  CHECK: node tools/gates/wp-141/records/check-coverage.mjs --specs tools/records/examples --root tools/records
  EXPECT: RECORDS COVERAGE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=68c33e60112fd789bf679c373c14e41d57fda76841c9c191a06c509895aecca5; exit=0; EXPECT=matched; output-sha256=c933dd8268ae29aba4f9d9ed324d91b582dd940f9c59720fceb5c3535ada9d94; output-bytes=20; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G3c: control: a fixture plan with no Faction record is flagged by the coverage check
  CHECK: node tools/gates/wp-141/records/check-coverage.mjs --plan tests/gates/WP-141/records/fixtures/plan-no-faction.json --root tools/records --must-flag E_KIND_MISSING
  EXPECT: CONTROL FLAGGED E_KIND_MISSING
  EVIDENCE: automatic-evidence=v1; definition-sha256=692ec0949957150bf970d6c37dcbe9061ec977bc63fa36c79279b6a3c4cf3807; exit=0; EXPECT=matched; output-sha256=3ba043bcbc5fb949856262360199a7b3e37d497269cbb573f4962dbf11619259; output-bytes=31; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G4: the validator rejects every bad spec fixture with its expected error code (missing SkTr_ prefix, the banned word built at run time, duplicate EditorID, unresolved reference, vanilla override, master outside Starfield.esm/SFBGS003.esm, placed reference, unknown enum name, unknown field) and accepts the example specs
  CHECK: node tools/gates/wp-141/records/check-validator.mjs --fixtures tests/gates/WP-141/records/fixtures/specs --good tools/records/examples
  EXPECT: RECORDS VALIDATOR OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=b3dee6ff6bf5048f0a1ee5a93e7bf65714076099627140d5f82b7c42f9eff4bc; exit=0; EXPECT=matched; output-sha256=a9e0abf86af790337073221408fb3ca62403208cdcdb8f989295ebc8356c2dc8; output-bytes=41; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G5: FormIDs are stable: two plan runs give byte-identical plans, a record added later keeps every earlier FormID, a removed record's FormID is never reused, and --frozen fails when the lock would change
  CHECK: node tools/gates/wp-141/records/check-stability.mjs --specs tools/records/examples
  EXPECT: RECORDS FORMIDS STABLE
  EVIDENCE: automatic-evidence=v1; definition-sha256=76eebbb34208836377281266d2448a3bfdf4b8e6b299ff111ba061a4d42e091d; exit=0; EXPECT=matched; output-sha256=903d7e0742ecd1aa20233ba84d25a1ba5d3bd2649f19df99ccbabbd8c0cc47a1; output-bytes=23; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G6: the mode-B convert turns a work .esp into a same-named .esm with the Master and Medium header flags set and every other byte unchanged, and the header check accepts only Starfield.esm and SFBGS003.esm as masters
  CHECK: node tools/gates/wp-141/records/check-convert.mjs
  EXPECT: RECORDS CONVERT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3657af62d20bfa5f7422d47571130d81733402deef5d78746ed7ce6105e68360; exit=0; EXPECT=matched; output-sha256=51387d3d7884c10f37bdd158a309c47194d2e3578ae3c3f52583bd41988a2c0d; output-bytes=19; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G6c: control: a plugin header listing a third master is flagged by the header check
  CHECK: node tools/gates/wp-141/records/check-convert.mjs --control extra-master --must-flag E_MASTER_NOT_ALLOWED
  EXPECT: CONTROL FLAGGED E_MASTER_NOT_ALLOWED
  EVIDENCE: automatic-evidence=v1; definition-sha256=a144eb7461173a5af9a1ca9b7e5f5447b5be7478e8394e02612e61b5fcb850e5; exit=0; EXPECT=matched; output-sha256=00cba3b909172e3f21bac161d7ce8c54dffecfcd597721cc9a244752ba8e98e5; output-bytes=37; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G7: the diff check passes a readback dump that equals the plan, field by field
  CHECK: node tools/gates/wp-141/records/check-verify.mjs --plan tests/gates/WP-141/records/fixtures/verify/plan.json --dump tests/gates/WP-141/records/fixtures/verify/dump-good.json
  EXPECT: RECORDS VERIFY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=2028b65438f0e7675bcaf86856de73d621ce217cbc7cd792b3ba5671de7ce875; exit=0; EXPECT=matched; output-sha256=af33bab921a7934bc097ea09feb83d5da97523374e46877fd1532181ce6f47aa; output-bytes=18; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G7c: control: a readback dump whose quest VMAD lost a script property is flagged by the diff check
  CHECK: node tools/gates/wp-141/records/check-verify.mjs --plan tests/gates/WP-141/records/fixtures/verify/plan.json --dump tests/gates/WP-141/records/fixtures/verify/dump-missing-vmad-prop.json --must-flag E_FIELD_MISSING
  EXPECT: CONTROL FLAGGED E_FIELD_MISSING
  EVIDENCE: automatic-evidence=v1; definition-sha256=076346f7b149cb642b7eda21db30caaefb29cb6c23bd1965934b61b9ea9ef5a5; exit=0; EXPECT=matched; output-sha256=53448be7b71fd98428484b92cc6726e57483fd7482c6eb8d76fb18937b74c739; output-bytes=32; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G8: the Spriggit step runs serialize, deserialize, serialize with Spriggit.Yaml.Starfield 0.41.0, finds the two YAML trees identical and the rebuilt plugin byte-identical, and diffs the tree against a committed tree (run against a fake Spriggit CLI in the cloud)
  CHECK: node tools/gates/wp-141/records/check-spriggit.mjs --mode good
  EXPECT: RECORDS SPRIGGIT STEP OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ef0592a608dcc93ace15cdc3da0a136127f8ae34a16e8058b4ea37b99daa1b68; exit=0; EXPECT=matched; output-sha256=7ce7566c7c56a5926f32ecbf14f762481a3717207aeea65cab414348361b079c; output-bytes=25; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G8c: control: a Spriggit run whose second YAML tree differs from the first is flagged
  CHECK: node tools/gates/wp-141/records/check-spriggit.mjs --mode drift --must-flag E_ROUNDTRIP_DIFF
  EXPECT: CONTROL FLAGGED E_ROUNDTRIP_DIFF
  EVIDENCE: automatic-evidence=v1; definition-sha256=dd14abdcc5eb3b22ba79ea68fec2ee295a797c5d614b0a254d747111db568c0a; exit=0; EXPECT=matched; output-sha256=68507459681ec84214525831940103ad261ebdda12496c8176e2b443e260391b; output-bytes=33; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G9: every unsupported feature in tools/records/schema/unsupported.json is named in the README with its route (CK, later leaf or never) and a spec that uses it is rejected with E_UNSUPPORTED
  CHECK: node tools/gates/wp-141/records/check-unsupported.mjs --root tools/records
  EXPECT: RECORDS UNSUPPORTED DOCUMENTED
  EVIDENCE: automatic-evidence=v1; definition-sha256=dbea552a0a8c9e6650c527e7bd11a162bd9550fa019805c15770c091c4134ec2; exit=0; EXPECT=matched; output-sha256=2035fafb5cbb8a9ba28231653f8c4f72a80269be9d16087c60486893cc8f0040; output-bytes=40; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G10: the C# generator builds and its in-memory Mutagen round-trip tests pass on a .NET 10 host (runnable on evidence: dotnet build and dotnet test output written by tools/records/run_dotnet_tests.py, bound to the current C# source hash)
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs --evidence tests/gates/WP-141/records/evidence/dotnet-test.json --root tools/records
  EXPECT: RECORDS DOTNET TESTS PASSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=3b1d640a03de10caac37a0a7d1f4f08c93e3033d8546daad25916bf4fceca655; exit=0; EXPECT=matched; output-sha256=0187b1354333103db3b04b6cff43f6c1ccd2b43212eeb9811245dddc5dc7e17c; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G10c: control: dotnet evidence whose source hash does not match the current C# source is flagged as stale
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs --evidence tests/gates/WP-141/records/fixtures/dotnet-stale.json --root tools/records --must-flag E_STALE_EVIDENCE
  EXPECT: CONTROL FLAGGED E_STALE_EVIDENCE
  EVIDENCE: automatic-evidence=v1; definition-sha256=2c5ab52f92e2d05208d6b9e7cafbbb2f6faec7bab38d04d10f56edc6677b658c; exit=0; EXPECT=matched; output-sha256=cd33439ec2a5e985d1a444dcb8598d55ec849a7f2ef7ee1024bf59794d4361d6; output-bytes=33; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G11: no owned file contains the banned word (D131) or a personal path or address, and the generator sources carry no machine-specific absolute path outside the config defaults
  CHECK: node tools/gates/wp-141/records/check-hygiene.mjs --paths tools/records,tools/gates/wp-141/records,tests/gates/WP-141/records,docs/parts/WP-141/records-generator.md,plugin/records/README.md
  EXPECT: RECORDS HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3f1c3fc0b52276400cf7eceda7a2920fd90a46359203cd32f939e3e8cdd32444; exit=0; EXPECT=matched; output-sha256=e664dbd1b4f87d84a454b297b914c8d5d1f4ed4072afa2ee8bab36e230108cd4; output-bytes=19; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G11c: control: a temporary file holding the banned word (assembled at run time) is flagged by the hygiene check
  CHECK: node tools/gates/wp-141/records/check-hygiene.mjs --control --must-flag E_BANNED_WORD
  EXPECT: CONTROL FLAGGED E_BANNED_WORD
  EVIDENCE: automatic-evidence=v1; definition-sha256=5ab707390f134877031eb16c99c9e5a72022740b91925a7a1a401904746dff81; exit=0; EXPECT=matched; output-sha256=feb17f7f0fb33ab04d355957459e308343b4f2c5493b4d094f594021aad3ff82; output-bytes=30; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G12: every plan field of every kind listed in tools/records/schema/fields.json is read by the C# writer and written by the C# dumper, and every enum the writer parses has its names in schema/enums.json (static parity, since the cloud cannot compile C#)
  CHECK: node tools/gates/wp-141/records/check-parity.mjs --root tools/records
  EXPECT: RECORDS PARITY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ae471ef7599ddf46abcc6771f59c4b6cdfb963a3b2997f11605d27e361b28c69; exit=0; EXPECT=matched; output-sha256=cf242e85a07c341a7182a2b6eb3188ea97d5c5f13ec02296fc4c748e582e0a1e; output-bytes=37; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G12c: control: a fields list naming a field the C# writer never reads is flagged
  CHECK: node tools/gates/wp-141/records/check-parity.mjs --root tools/records --fields tests/gates/WP-141/records/fixtures/fields-extra.json --must-flag E_FIELD_NOT_WRITTEN
  EXPECT: CONTROL FLAGGED E_FIELD_NOT_WRITTEN
  EVIDENCE: automatic-evidence=v1; definition-sha256=cf5690c74547c5cbc79da60d5d96a63fbed48d491414d3810efe2912e5076eeb; exit=0; EXPECT=matched; output-sha256=5a99067b30c0c73de853af8fa2884dc32e9984b7cdd59f8f36c8f60cc62f2dfe; output-bytes=36; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] G13: the leaf-wp-141.5 handoff in docs/parts/WP-141/records-generator.md lists each live bor run with its command and pass rule (dotnet test, generator build of the examples, SF1Edit readback, Spriggit round trip on the generated plugin, harness FormID lookup in game, PapyrusCompiler on the emitted fragments, a templated NPC loading in game, a voiced INFO playing)
  CHECK: node tools/gates/wp-141/records/check-handoff.mjs --doc docs/parts/WP-141/records-generator.md
  EXPECT: RECORDS HANDOFF LISTED
  EVIDENCE: automatic-evidence=v1; definition-sha256=bbbcaaa43d3a6f4658804b19c49093bbcc24313a5ca343ac61045a6a2121dfc5; exit=0; EXPECT=matched; output-sha256=15ea6be955979355957445d3d7526ffd6a966c129f34b342199f715ac155c346; output-bytes=31; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries
