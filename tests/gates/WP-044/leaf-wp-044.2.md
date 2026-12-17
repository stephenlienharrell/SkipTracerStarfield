# Gates: leaf-wp-044.2 hunter factions and grunt templates on bor (shell build chain, SF1Edit gates, one grunt slot session)

OWNS: tests/gates/WP-044/leaf-wp-044.2.md, tests/gates/WP-044/evidence/**, tests/gates/WP-141/records/evidence/dotnet-test.json, plugin/SkipTracer.esm.sha256, plugin/harvest-manifest.json, plugin/dump/SkipTracer.esm/**

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo, per docs/parts/WP-044/bor-run.md: run the C# generator tests (the new LeveledTests included), build SkipTracer.esm from plugin/records with the frozen lock and check its headers (zero vanilla overrides), record its hash, run tools\build.ps1 -SkipXEdit (PapyrusCompiler without -release, checks, Archive2, package), build, compile and deploy the dev-only harness, then (PC free) the SF1Edit report line, header gate and record dump, and one self-quitting game session in which the harness spawns tier 1 and tier 2 grunts of both pools into the four alias slots of SkTr_Test_GruntSlots, logs them, cleans up and logs that they are gone. No Creation Kit, no computer use.

WP-044 acceptance -> gate (MASTER-PLAN WP-044 block, copied whole into leaf-wp-044.1): "our factions and LVLN lists exist with zero vanilla list edits" -> B2 (Node header check own = records, LVLN/FACT counts), B6 (SF1Edit OVERRIDES=0), B8 (SF1Edit signature counts); "tier-1 and tier-2 grunts spawn into alias slots" -> B10; "with recoloured vanilla outfits" -> B11 (the vanilla faction suits are worn; the recolour itself is an art step, docs/parts/WP-044/grunts.md); "and are deleted at cleanup" -> B14, B15; P-29 "every spawned template carries SkTr_KW_Spawned, so dbg audit can count them" -> B10 (kw=yes on every spawn), B12 (the audit count by the keyword), B17 (the Node scan on bor). The shell-only chain of the brief (generator -> PapyrusCompiler -> Archive2 -> xedit gate) -> B2, B3, B6, B7. Positive controls of every checker run in the cloud (leaf-wp-044.1); B1c is the .NET control here.

- [x] B0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-044/leaf-wp-044.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=a29cc201947f33900d9a3b26b1e6efdb7dfea3a6ca71116f762f4ab0efe952ee; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B1: the C# generator builds and its whole xunit suite passed on .NET 10 for the current C# source, the leveled-list/outfit/template test included (bor-run A1)
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs && node tools/gates/wp-044/check-dotnet-leveled.mjs
  EXPECT: DOTNET LEVELED TESTS PASSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=d5e3a4d61715d881d4fc409952d93d7fd3b0b99d6ff8e53cee310aa29677905b; exit=0; EXPECT=matched; output-sha256=a0fbf787ddbad662425982952a0c1a9448c3d1953650b1144957d997518528c1; output-bytes=65; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B1c: control: the .NET evidence from before WP-044 (no LeveledTests) is flagged
  CHECK: node tools/gates/wp-044/check-dotnet-leveled.mjs --evidence tests/gates/WP-044/fixtures/dotnet-test-before-wp044.json --must-flag
  EXPECT: DOTNET LEVELED CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=bf65023386cc4fb691ca56575ad6ac7ea15855ca177dfd4dd9660a6a72dbc958; exit=0; EXPECT=matched; output-sha256=c7e6c67e3df805c92824b6881927c2f6ade899a560eed69ba7cb401e3b134331; output-bytes=42; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B2: the records generator built SkipTracer.esm (BUILD OK, two VERIFY OK, HEADER OK); the Node header check passed with own = records (zero vanilla overrides) and LVLN 4, NPC_ 4, OTFT 2, FACT 5; its hash is recorded in plugin/SkipTracer.esm.sha256 and the harvest manifest (bor-run A2)
  CHECK: node tools/gates/wp-044/check-bor-evidence.mjs --generator
  EXPECT: GENERATOR EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=6951fe3b5695d02a3df108768c5e6a6d97ca7840bf01aa191ee8ebb0d7ddf44b; exit=0; EXPECT=matched; output-sha256=8ac5357067e4901f3be66909b51df21e204b4668292cd31d1c4dc06bf189cc53; output-bytes=22; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B3: tools\build.ps1 -SkipXEdit packaged that plugin, compiled every script (no -release), passed the script closure and the release gate, packed and read back the Main archive (bor-run A3)
  CHECK: node tools/gates/wp-044/check-bor-evidence.mjs --package
  EXPECT: PACKAGE EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=2d6150a418e080b5452606129c74281f1506f03f4cd84957d85752940a0e8642; exit=0; EXPECT=matched; output-sha256=aef71283cb4231c0327b538a84ef562010c73251857d395f61d8ec8655108f85; output-bytes=20; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B4: the dev-only harness plugin was built (frozen harness lock) and its script compiled without -release or -final (bor-run A4)
  CHECK: node tools/gates/wp-044/check-bor-evidence.mjs --harness
  EXPECT: HARNESS EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=c5b8ae685f17c383a2b13bd7fa639b6a5ef40adf6d90df16bd1050ceb846c293; exit=0; EXPECT=matched; output-sha256=cd5c9d8d47cde2661a51b68ef8d822e9dba5ef70400dee8f8e5820e81b2d8e60; output-bytes=20; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B5: SkipTracer-work holds the recorded plugin and SkipTracer - Main.ba2 with no loose Scripts folder; SkTr-Harness044 holds the built harness plugin and .pex (bor-run A5)
  CHECK: node tools/gates/wp-044/check-bor-evidence.mjs --deploy
  EXPECT: DEPLOY EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=2bd8ce6abf8bb43d5f3cf01bf24d30419461c8567d575f9fe3e8895cbf919521; exit=0; EXPECT=matched; output-sha256=86475509c7237b34c04212089ce061517ed8b8252c197aba3bf2c70873121b44; output-bytes=19; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B6: (PC free) the SF1Edit report line for SkipTracer.esm: masters exactly Starfield.esm,SFBGS003.esm, MEDIUM=1, LOCALIZED=0, OVERRIDES=0, ITM=0, DELETED=0, ERRORS=0 (bor-run B1)
  CHECK: node tools/build/report-line.mjs tests/gates/WP-044/evidence/sktr-report.txt --file SkipTracer.esm --masters Starfield.esm,SFBGS003.esm
  EXPECT: REPORT LINE OK files=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=a5d8f8c233ccf974dcac3823f9bb72319be8bf054ab497295d6486cf709319e0; exit=0; EXPECT=matched; output-sha256=8b2712b97b02db2ea2c29f6bd2913a66843edbbb253516b576be3f3e41f0f629; output-bytes=192; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B7: (PC free) the SF1Edit header gate passes on the deployed plugin (bor-run B1)
  CHECK: node tools/gates/wp-004/check-header.mjs tests/gates/WP-044/evidence/headergate.txt
  EXPECT: HEADER GATE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=5d2a3b392c81156ffbee9a9573a7744d5738325c6e8fb20bfb2a11eadef92942; exit=0; EXPECT=matched; output-sha256=a0fb45f953f5e9add07374971a1357dd294ade742ddd35664b3f5d0bf04a741c; output-bytes=30; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B8: (PC free) SF1Edit counts our records: LVLN 4, NPC_ 4, OTFT 2, FACT 5 in SkipTracer.esm, OVERRIDES=0 (bor-run B1)
  CHECK: node tools/gates/wp-044/check-bor-evidence.mjs --sigs
  EXPECT: XEDIT SIGS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=9d038668872aa5ea5e6406d61539a6d6b4c9c15cba086d4589d6b0d1a564eb86; exit=0; EXPECT=matched; output-sha256=210c61831ba5e49bcfa353eb5eedc6c8c809199a8dcf9994e2e2886e4f1db622; output-bytes=14; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B9: (PC free) the game session ran to the harness DONE line and quit by itself; sktr_game.py exit 0 (restore equal, overwrite empty) (bor-run B2)
  CHECK: node tools/gates/wp-044/check-bor-evidence.mjs --session
  EXPECT: SESSION EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=8291dec5e2cd2c629a9a5904fb60307d9d3e0c02967e5d621a9b2583ea036e7f; exit=0; EXPECT=matched; output-sha256=e528c12d37225f11eba98440e91a41a1d44ccf09ff5628eccded5389ae483846; output-bytes=20; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B10: WP-044 acceptance: tier-1 and tier-2 grunts of both pools spawned into slots 0-3 of SkTr_Test_GruntSlots, each in its slot alias, enabled, in its pool's faction, carrying SkTr_KW_Spawned and its own tier keyword only
  CHECK: node tools/gates/wp-044/check-session.mjs --part spawns
  EXPECT: GRUNTS SPAWNED OK slots=4 t1=2 t2=2
  EVIDENCE: automatic-evidence=v1; definition-sha256=1ae129d8aa3586379f8363d52a49d8b2212c7aa7d9b3ca8e9f2d85f209cd2644; exit=0; EXPECT=matched; output-sha256=248d2590e53c6f8db7708465fb7593a73a6b147e560ad5dfadd1e69611559d81; output-bytes=36; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B11: each grunt wears its pool's faction suit (the vanilla suit item of SkTr_Outfit_Grunt_Tracker / _Fleet)
  CHECK: node tools/gates/wp-044/check-session.mjs --part suits
  EXPECT: SUITS OK worn=4/4
  EVIDENCE: automatic-evidence=v1; definition-sha256=957c692157194066ab60840590862bb212274391ffa3437cbcb842d6dbc26a63; exit=0; EXPECT=matched; output-sha256=bd6a337021ce0a4a934272d4cff5c55787c35216fcf089a627644755d111d0e8; output-bytes=18; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B12: P-29: the dbg-audit count of loaded references with SkTr_KW_Spawned rose by at least 4 with the spawns, and the four slots read filled
  CHECK: node tools/gates/wp-044/check-session.mjs --part audit
  EXPECT: AUDIT SPAWNED OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=95c153051ddf8993b76bdffb267dda56a33226862de257368df2c2bee11263eb; exit=0; EXPECT=matched; output-sha256=e27cb265a5a830cd65cc8c80ba81e8d5c3e73d28a686f8f29bd02adb5c9d2a85; output-bytes=45; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B13: D24: a second spawn into the filled slot 0 was refused and the slots stayed at 4
  CHECK: node tools/gates/wp-044/check-session.mjs --part refill
  EXPECT: REFILL REFUSED OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=46557dd5c7eac512b6ad2a01fcc3f954449542ecf32a628e30898500c0ba195c; exit=0; EXPECT=matched; output-sha256=4c2ccf204a308140daf178587e27dd006519f607e4c637d85ffcca7a7907a9a5; output-bytes=18; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B14: WP-044 acceptance: CleanupAll emptied the four slots, and every grunt is disabled and deleted; the test quest stopped; DONE spawned=4 gone=4
  CHECK: node tools/gates/wp-044/check-session.mjs --part cleanup
  EXPECT: CLEANUP GONE OK removed=4 gone=4
  EVIDENCE: automatic-evidence=v1; definition-sha256=af849e1f6b28c53f67421eed65a4f4d52565a969855a5c35cdf1b195dc123021; exit=0; EXPECT=matched; output-sha256=8dbcd35aa739970328f4ade073d22e14d97df3ce8d944c25017cff022b6642b3; output-bytes=33; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B15: after cleanup, with no harness variable holding a grunt, the after audit lists every SkTr_KW_Spawned reference it finds (auditref: FormID, base, disabled, deleted, dead, distance) with a live/pending/kept split that agrees with them, live is back to the before value, and within 60 s the raw count is back to the count before the spawns (nothing of ours left loaded; a deleted ref still loaded is flagged, not accepted: docs/parts/WP-044/gate-decisions.md)
  CHECK: node tools/gates/wp-044/check-session.mjs --part after
  EXPECT: AUDIT AFTER OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3c1cfdbd1507e610cd65021bcf9abd48f5dcd0579160594143d9d05bebe5cec0; exit=0; EXPECT=matched; output-sha256=b195dd8466d9bae5540533771b862d7f5b6b23604c249aa294350e84b365c369; output-bytes=72; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B16: the committed evidence holds no Windows user folder, e-mail, Steam ID, banned word or binary
  CHECK: node tools/gates/wp-044/check-hygiene.mjs --paths tests/gates/WP-044/evidence,plugin/dump/SkipTracer.esm,plugin/SkipTracer.esm.sha256,plugin/harvest-manifest.json
  EXPECT: HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=255b8068fa4ae8a1eeab89876d289813e4dbf0bb3957b26ddf2dd1e5de440cc6; exit=0; EXPECT=matched; output-sha256=39c7092f8242ee0bae60349df8810cb704a2912f8881e496eb44afdeacdfde25; output-bytes=20; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries

- [x] B17: P-29 on bor: the planner (venv Python) reads every NPC template with SkTr_KW_Spawned and the grunt record rules hold
  CHECK: node tools/gates/wp-044/check-spec.mjs
  EXPECT: GRUNT SPEC OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=6a14ebaa2a76dd09f16bedeeb9135aa0ac6fc8f62a98f56da6ded32678bcdb79; exit=0; EXPECT=matched; output-sha256=08830dc387f09f70437babc8167a19824c565ba10627d427c0574ff812627c42; output-bytes=83; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=83e99a80de74/18 entries
