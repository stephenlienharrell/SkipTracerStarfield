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

- [x] G0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-012.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=8c7cf45c71631eaec3cdc24ce070d6a2831e39aeff598ea58920a609908c5406; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G1: the generator's Python tests pass, the WP-012 tests included (placed actors, own book base, forced alias onto our placed refs, struct arrays, actor values, slates)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tools/records/tests --min 171
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=6b67a422f639c43d2e30130eabf14b4b2b82c88520dc4cff5323149f03c79ade; exit=0; EXPECT=matched; output-sha256=9d9285d2f97917d976df3e18e266d2fa19302813372c6599b3df711155d224c4; output-bytes=28; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G2: every [Fact] of tools/records/SkTrRecords.Tests/Wp012GeneratorTests.cs passed on .NET 10 for the current C# source (cloud run of run_dotnet_tests.py)
  CHECK: node tools/gates/wp-012/check-dotnet-wp012.mjs
  EXPECT: DOTNET WP012 TESTS PASSED facts=6
  EVIDENCE: automatic-evidence=v1; definition-sha256=83cd9946badbdfba280b66491f50f787661e9793932532f7ca74dad79aec694c; exit=0; EXPECT=matched; output-sha256=aadc6c76d3930abcba8713f9ec93f35b89d21aae1c8c0f14c9be382ccb4c2f53; output-bytes=34; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G2c: control: the .NET evidence of the source before WP-012 is flagged
  CHECK: node tools/gates/wp-012/check-dotnet-wp012.mjs --evidence tests/gates/WP-012/fixtures/dotnet-test-before-wp012.json --must-flag
  EXPECT: DOTNET WP012 CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=bbd8ea303f6c3c5c0c9add27b40d60aea64c64c0997af29449a6a22fb4cd5e50; exit=0; EXPECT=matched; output-sha256=3c247f6414d5ea6de52e15a7e5b376e83bbe3fe5985a80b6e9e16d1c68b7e792; output-bytes=40; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G3: the whole .NET suite evidence is current for the C# source (WP-141 G10 rule)
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs --root tools/records
  EXPECT: RECORDS DOTNET TESTS PASSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=43c5e44b5ac3c3ef51fedd177c5a2209f4fc3a58bff087fd73805707376baa4c; exit=0; EXPECT=matched; output-sha256=0187b1354333103db3b04b6cff43f6c1ccd2b43212eeb9811245dddc5dc7e17c; output-bytes=28; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G4: the generator builds the WP-012 fixture end to end with no game data (plan with frozen lock, C# write, dump, verify, esm, re-encode, verify, header), and the committed fixture plan is current
  CHECK: node tools/gates/wp-012/check-generator.mjs
  EXPECT: GENERATOR FIXTURE OK records=8
  EVIDENCE: automatic-evidence=v1; definition-sha256=1d959fbd1bb0ed0e60f99305187fb9975f2f30db9ee44927ea9225f6ebff3ecc; exit=0; EXPECT=matched; output-sha256=d6fe17e98abff805f9f5ca964e9370da1aa31d064d37253d2b2cef349e361bcd; output-bytes=31; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G5: the schema fields of the new kinds match the C# writer and dumper (WP-141 parity rule)
  CHECK: node tools/gates/wp-141/records/check-parity.mjs
  EXPECT: RECORDS PARITY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=9e7d993fe1d48a4b6a82779078ecaa969e8f704a56723d46bfba5f9529d9bb04; exit=0; EXPECT=matched; output-sha256=938b5c43240aed15e70cc37544fb47c4ac2a02a1d478935b552b61505be81432; output-bytes=38; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G5u: every unsupported key stays documented in tools/records/README.md
  CHECK: node tools/gates/wp-141/records/check-unsupported.mjs
  EXPECT: RECORDS UNSUPPORTED DOCUMENTED
  EVIDENCE: automatic-evidence=v1; definition-sha256=8f8f0fb8c1f16a18cf6c257f38a0387ae62623eebd4a3b649ebe674cb3922983; exit=0; EXPECT=matched; output-sha256=2035fafb5cbb8a9ba28231653f8c4f72a80269be9d16087c60486893cc8f0040; output-bytes=40; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G6: the test plugin template renders five session variants that plan with the frozen lock inside block 000D00-000DFF (block registered in tools/records/records.config.json), only the v2 variant has the added alias, and the harness properties and struct members equal the spec's
  CHECK: node tools/gates/wp-012/check-proto.mjs
  EXPECT: PROTO SPEC OK variants=5 records=39
  EVIDENCE: automatic-evidence=v1; definition-sha256=f7e038eaa5bc22681a846ce66cbeda0a1164239d9dec5f9e56b0804becb077fb; exit=0; EXPECT=matched; output-sha256=d4a6154957d3d04d78e6e2d944e06a16dd534b676620346f7ef64f0bcf52151c; output-bytes=50; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G6c: control: a harness property missing from the spec is flagged
  CHECK: node tools/gates/wp-012/check-proto.mjs --drop Scar --must-flag
  EXPECT: PROTO CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=cea144f28e83d49e33dcc41f4ff68e87e215b5843eb0652a52e6af19e0693f4f; exit=0; EXPECT=matched; output-sha256=976a8a689fbaf21360abe883cfda18ee75947f1ca5137be0d357054b7c47fd6b; output-bytes=93; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G7: the harness script passes the cloud Papyrus check (Caprica against the vanilla sources)
  CHECK: node tools/papyrus-check/check.mjs tests/gates/WP-012/bor/proto/SkTr_Harness012.psc
  EXPECT: PAPYRUS CHECK OK files=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=82276414554efc06bb17fa05bad4db2c8e90c7389c81821c4895c0a201b05495; exit=0; EXPECT=matched; output-sha256=fb0667feabb70ef22d5cf353387f3142fdfc90a4dd46bd616b7088c27475e924; output-bytes=79; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G8: the bor runner's unit tests pass (render, lookup parsing, session chain and saves, shot timing, eyes items, the committed cloud render current)
  CHECK: node tools/gates/wp-012/run-tests.mjs --min 18
  EXPECT: WP012 RUNNER TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=30f8661057da3743c6ed83a2e4ad7a302495b07350a0bd810b71aaa5269e368f; exit=0; EXPECT=matched; output-sha256=cab80070430fa51d72647239ff5daeb86f0e950c29d1d77c5b99c863aec37e5b; output-bytes=31; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G9: the SF1Edit lookup script only reads
  CHECK: python3 tools/pc/sktr_xedit.py check-script tests/gates/WP-012/bor/SkTr_Lookup012.pas
  EXPECT: READ-ONLY
  EVIDENCE: automatic-evidence=v1; definition-sha256=498b87b2c34f78a735a999ebc4485766828dff562d4503e2f3c99206481e8782; exit=0; EXPECT=matched; output-sha256=55f418e28811072899e90f8992bfab62c5af8c32d653b50fc4ccaef9aa1b7892; output-bytes=59; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G10: every session check passes on the fixture logs (run, arrays, fill, kill, persist, hold, reset, eyes-run)
  CHECK: node tools/gates/wp-012/check-fixtures.mjs
  EXPECT: SESSION CHECKS OK gates=8
  EVIDENCE: automatic-evidence=v1; definition-sha256=e447e88c684bc3a8b85291dd5cd4293e053858d79ea39d80ea1680f69c4be49d; exit=0; EXPECT=matched; output-sha256=82b5e00e6a995974aaa76d100fc0946b8c4feb5fcd527d741609f69bfeffe1cf; output-bytes=960; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G10c: control: each of 11 broken logs (no DONE, short struct array, alias not holding, v2 alias not holding, a lost guarded count, a stack dump, a lost AV after reload, too few days, a revived body, no Reset lines, a missing capture) is flagged by its check
  CHECK: node tools/gates/wp-012/check-fixtures.mjs --controls
  EXPECT: SESSION CONTROLS FLAGGED n=11
  EVIDENCE: automatic-evidence=v1; definition-sha256=f55a567765a566c4f1d4872e0ce08db72af41fe491fcc00ccc1acb3be221cf51; exit=0; EXPECT=matched; output-sha256=d7ee445a9680a530e8603d0f73d9c24ac0c6f7eb9d24cba4a31f15aabb4a862a; output-bytes=789; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G11: the answer recorder gives Yes for G-11, G-06 and G-27 on the all-seen fixture and its file is current
  CHECK: node tools/gates/wp-012/record-answer.mjs --fixture good --check
  EXPECT: ANSWER RECORDED G-11=Yes G-06=Yes G-27=Yes fill=Yes kill=Yes hold=Yes struct=Yes
  EVIDENCE: automatic-evidence=v1; definition-sha256=365a63cf7a970d00713eedc71e80b89ced07e8aa475f5d908e77d75f1e9619fe; exit=0; EXPECT=matched; output-sha256=203cb36208535b851e52771b63fa981be59413045c695922c2467bf9d0b633fa; output-bytes=92; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G11p: control: a fixture where scanner and slate fail gives Partial (with the fallback questions in branches)
  CHECK: node tools/gates/wp-012/record-answer.mjs --fixture partial --check
  EXPECT: ANSWER RECORDED G-11=Partial G-06=Partial G-27=Partial
  EVIDENCE: automatic-evidence=v1; definition-sha256=d68a6cb767a0b0c4842339fea0928695057081074376b8f3f25150039f3fc5b7; exit=0; EXPECT=matched; output-sha256=f4b00fc989b1445bb75fbe5147e365862fb14b90722316db080e75ed38222e0b; output-bytes=104; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G12: the bor evidence checker passes a complete fixture evidence folder (picks, five builds, compile, deploy, runs)
  CHECK: node tools/gates/wp-012/check-bor-evidence.mjs --build --dir tests/gates/WP-012/fixtures/evidence
  EXPECT: BUILD EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ba8e4fbd3a189a4d636a650693df2664e73aa6f8e78ffb3ee7d8c0c1c2f87637; exit=0; EXPECT=matched; output-sha256=62c83a6af1b897ef077e617417987d833670ccebacad4ac6b50b76087769e6b1; output-bytes=18; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G12c: control: a v2 variant carrying the apply hash (not rebuilt) is flagged
  CHECK: node tools/gates/wp-012/check-bor-evidence.mjs --build --dir tests/gates/WP-012/fixtures/evidence-bad --must-flag
  EXPECT: BUILD CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=6577b1e1a3d23428d9459a889e8bda18b7841889e4b489ba71366af52a27d8cd; exit=0; EXPECT=matched; output-sha256=50f0e91ab5ecb6edb04dacc89e249bc85959288c02458b2ea082a68a7c95d480; output-bytes=71; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G13: record-only questions from sources (network): xEdit's Starfield definitions list GetVMQuestVariable and GetVMScriptVariable; the vanilla Papyrus sources declare AddSpell and every function the harness uses and lack the read-backs it cannot use
  CHECK: node tools/gates/wp-012/check-sources.mjs
  EXPECT: SOURCES CONFIRM WP012 conditions=2 functions=11 absent=4
  EVIDENCE: automatic-evidence=v1; definition-sha256=3c95f215368ed435c771b49e508ebbc6f5505f2049c8f4a7268bf72c79294bf2; exit=0; EXPECT=matched; output-sha256=e17d742ba1c598812b11539913d5edf055805afe707339894cdc245eae48d28f; output-bytes=57; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G14: the bor run sheet is complete and runnable (every bor gate named, scripts exist, sessions only in PC-free parts, computer use only in Part E, redacted gate-check)
  CHECK: node tools/gates/wp-012/check-runsheet.mjs
  EXPECT: RUNSHEET OK gates=19
  EVIDENCE: automatic-evidence=v1; definition-sha256=2e0e9ea8bc2458419c22a784782659e994caccf2204afb7ade7fb94cc47d8e45; exit=0; EXPECT=matched; output-sha256=991e017c7642a587d30f2ea723391b899fadafac0e59c42558f2b96b95ebc513; output-bytes=33; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G14c: control: a sheet with a game session in a windowless part and a gate missing is flagged
  CHECK: node tools/gates/wp-012/check-runsheet.mjs --sheet tests/gates/WP-012/fixtures/bor-run-bad.md --must-flag
  EXPECT: RUNSHEET CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=2997045c8cde7f6d50ea7cc160afb11f0bdf98e1cfc119e51f2994ffb02515b7; exit=0; EXPECT=matched; output-sha256=c01fa085bf29b9fafb2ef8e004181859ff02b3e67b6877591c8cc472e2e57907; output-bytes=75; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G15: the draft bor ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-012/leaf-wp-012.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=27d3498a5487498dba4b77bd8369c2d1d306fe49123a7605e6c79125856c0896; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G16: no file of this leaf holds the banned word, and none is a plugin or compiled script
  CHECK: node tools/gates/wp-012/check-hygiene.mjs
  EXPECT: HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=2c5bb907ef689d83f5cf769bb823a79c299d1c113c140b9825fe2f602aa7f5af; exit=0; EXPECT=matched; output-sha256=4ef769574d29caa766d482d162ac568315a18e238c4694f8c8f7638e92747408; output-bytes=21; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G16c: control: the hygiene scan flags a file with the word and a .esp
  CHECK: node tools/gates/wp-012/check-hygiene.mjs --control
  EXPECT: HYGIENE CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=fdcbdc668c17c672b83a7babca4d7a0f0e5c61d246035af035e8968cd3497071; exit=0; EXPECT=matched; output-sha256=d72c647bf445e0d65f863d1294d77692d3a39b7677e27fecc634b61a3cd54d34; output-bytes=24; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries

- [x] G17: the shipping plugin's records are unchanged: its specs still plan with the frozen lock
  CHECK: python3 tools/records/sktr_records.py plan --frozen --out /tmp/wp012-main-plan.json
  EXPECT: lockChanged=false
  EVIDENCE: automatic-evidence=v1; definition-sha256=1abc634f530fe6b55a143b855b25ababcadf42139dbb9473c6d371759337f0b8; exit=0; EXPECT=matched; output-sha256=6d02db02523542c428dbda31f8221b2749f88583c2cb89a8e768f5c7c5d4b274; output-bytes=198; shell=/bin/sh; cwd=/root/orch/w12c; path=a4ea48824c88/17 entries
