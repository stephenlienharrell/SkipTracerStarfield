# Gates: leaf-wp-006.2 WP-006 Test cell, holding cell, debug terminal (bor: lookup, navmesh, build, export, SF1Edit readback, compile, in-game debug runs)

OWNS: tests/gates/WP-006/leaf-wp-006.2.md, tests/gates/WP-006/evidence/**, tests/gates/WP-141/records/evidence/dotnet-test.json, plugin/SkipTracer/**, plugin/dump/SkipTracer.esm/**, plugin/SkipTracer.esm.sha256, plugin/harvest-manifest.json, plugin/records/wp006-cells.json, plugin/records/formids.lock.json, tools/gates/wp-006/cells/picks.json

Scope: on bor (E:\SkipTracerDev\repo, cmd.exe, Python only through .venv\Scripts\python.exe), the run of docs/parts/WP-006/bor-run.md: the C# cell writer's tests, the read-only SF1Edit lookup of the vanilla bases, the pick and render of plugin/records/wp006-cells.json, a work build, the one Creation Kit step (navmesh of SkTr_TestCell and SkTr_HoldingCell), the final build that carries those navmeshes (FormIDs in the WP-006 block 000A00-000AFF, reserved in the lock), the record hash, the Spriggit export under plugin/SkipTracer, the SF1Edit readback, the dev compile, and the in-game sessions text only through tests/gates/WP-006/bor/wp006_runs.py (tools/pc/sktr_game.py: bat start "coc <cell>", dev-only harness SkTr_Harness006 writes SKTR| lines and quits the game itself). Each gate's description starts with its window class: "windowless" runs from a shell while Stephen uses the PC; "PC free" needs evidence made inside the Part B block, which runs only after Stephen says "PC free" (SF1Edit, the CK, the game, and the builds between them that need the CK's output); every CHECK itself only reads files. Every in-game start is a coc start from the main menu with the vanilla Frontier given as home ship by the harness (WP-005). Manual gate: B33 (dbg say, carried: no voiced line exists yet). B34 is labelled "(PC free, Stephen)": its window steps need Stephen himself at the debug terminal (bor-run X9; b11: the terminal menu cannot be driven by a script), its CHECK reads the log his session leaves. Re-run after b11 (2026-12-11): the gates left unticked are the ones the b11 cloud fix makes stale (scripts, terminal texts, harness variants: A2, A3, X4-X7, X9, C1, C2); B0, B1 and B4-B6 keep their b11 evidence and are re-verified in C2. The clause-to-gate map is in tests/gates/WP-006/leaf-wp-006.1.md.

- [x] B0: (windowless) this ledger passes strict lint with no error and no warning except the manual-gate warning of B33
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-006/leaf-wp-006.2.md --manual B33
  EXPECT: LEDGER LINT OK manual=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=4903be1c3b076c619efed4a352f736da62b4e1bb176692aec42b6452264a80d8; exit=0; EXPECT=matched; output-sha256=955236fc6942146a3d7021742c91b255e69ea67ba9964a04629acb9a7d59a7bd; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B1: (windowless) the C# generator with the new cell writer builds and every SkTrRecords.Tests test passes on the .NET 10 host, bound to the current C# source hash (bor-run A1)
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs --evidence tests/gates/WP-006/evidence/dotnet-test.json --root tools/records
  EXPECT: RECORDS DOTNET TESTS PASSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=f1d55e38097fb7d5285a5179cb1523a52c09aa7010fe39342e7fe2c39913c4ab; exit=0; EXPECT=matched; output-sha256=0187b1354333103db3b04b6cff43f6c1ccd2b43212eeb9811245dddc5dc7e17c; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B2: (windowless) every .psc under scripts/Source (the generated SkTr_DebugCmd fragment included) and the harness compiled without -release with exit 0 and a .pex each (bor-run A2)
  CHECK: node tools/gates/wp-006/check-bor006.mjs compile tests/gates/WP-006/evidence/compile.json
  EXPECT: COMPILE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=530865ad53c6ab81beed5ee822cfc9b7f1600f9761dbfb5522579a7999d702fe; exit=0; EXPECT=matched; output-sha256=dd22a8bba889398b2b0024f9e66ad2575cb82d18c62ea176b0426c328459f461; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B3: (windowless) one harness plugin was built per session of wp006_runs.py (cell, holding, refuse, verbs, hold, term), each with exit 0 and a hash (bor-run A3)
  CHECK: node tools/gates/wp-006/check-bor006.mjs variants tests/gates/WP-006/evidence/harness-variants.json
  EXPECT: VARIANTS OK n=6
  EVIDENCE: automatic-evidence=v1; definition-sha256=d6d5512a81a1a76a00b69039637f07bc9cf07b715e122b00a578250067ac183a; exit=0; EXPECT=matched; output-sha256=8121e930adebd2d4388a2d989a14e67fd81b8c7ce0ff94d2e7250bd729ef0c88; output-bytes=16; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B4: (PC free) the committed picks are exactly what the fixed pick rules choose from the SF1Edit lookup report of this run, lookup hash included (bor-run X1, X2)
  CHECK: node tools/gates/wp-006/render-cells.mjs pick --lookup tests/gates/WP-006/evidence/lookup006.txt --check
  EXPECT: PICKS CURRENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=3dc26cb19a6810dd637616b3ed595d7778cb37267fca905360bfef2b51888de3; exit=0; EXPECT=matched; output-sha256=8f3f0e5362d5b2aa4d746a02d900225649ecf7379958d7044c3d8f25a3fbdcb3; output-bytes=84; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B5: (PC free) Output "SkTr_TestCell, SkTr_HoldingCell": the planned cells hold only their allowed refs, every ref stands on its cell's real floor, each cell holds one NavMeshSeedMarker ref at its player start (the CK's navmesh generation needs it) and the test cell its light refs, and the picks are final and bound to the lookup report (bor-run X2)
  CHECK: node tools/gates/wp-006/check-cells.mjs --final tests/gates/WP-006/evidence/lookup006.txt
  EXPECT: CELLS OK FINAL
  EVIDENCE: automatic-evidence=v1; definition-sha256=ec26e515686a685254a4bdec1dc5744488bbe96dc6a52bd386df804288483691; exit=0; EXPECT=matched; output-sha256=9497185b3b5ae6a187abb881a5d39224ceff39a3c82a90578ea68966db80cd46; output-bytes=100; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B6: (PC free) plugin/records/wp006-cells.json is the render of the template with the final (not provisional) picks (bor-run X2)
  CHECK: node tools/gates/wp-006/render-cells.mjs render --check
  EXPECT: CELLS RENDER CURRENT provisional=false
  EVIDENCE: automatic-evidence=v1; definition-sha256=2cb65ab65fb20771f7566865992cb23597e5f23939fa2dfb11bb8712b3d65c99; exit=0; EXPECT=matched; output-sha256=ce7579f6081e3cb7dcc3f79361393efc3845d4d9db46ec5bde06306545f80360; output-bytes=89; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B7: (PC free) the frozen generator build with the carried navmeshes planned, wrote, read back and verified every record, converted to a medium master and passed the header check, with a record count equal to the lock (bor-run X4)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs build-log tests/gates/WP-006/evidence/build-wp006.txt --lock plugin/records/formids.lock.json --esm SkipTracer.esm
  EXPECT: BUILD LOG OK records=
  EVIDENCE: automatic-evidence=v1; definition-sha256=bae9340db59649df04edb4703d364061d19e71ee34b08469a37d1b44c8134512; exit=0; EXPECT=matched; output-sha256=6e8c71e109d88a30a1718f7724055da69d2c966cfb879cc8589fe38e5ae5c930; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B8: (PC free) Output "(navmeshed)": the build carried at least one CK navmesh into each of SkTr_TestCell and SkTr_HoldingCell, with FormIDs inside the WP-006 block, reserved in the lock and used by no record (bor-run X3, X4)
  CHECK: node tools/gates/wp-006/check-bor006.mjs navmesh tests/gates/WP-006/evidence/build-wp006.txt --lock plugin/records/formids.lock.json
  EXPECT: NAVMESH OK cells=2
  EVIDENCE: automatic-evidence=v1; definition-sha256=7f80c35d3343ba5400ade1d22e015fd4cc149f1b4f2b9daee459906c4c2a4caf; exit=0; EXPECT=matched; output-sha256=f88c92db5fb2e7f824aa9210b39e9830c166cd687f9823f49193aa3eaef5d1ed; output-bytes=25; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B9: (PC free) the built SkipTracer.esm hashes as plugin/SkipTracer.esm.sha256 and the harvest manifest record (bor-run X4)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs esm-record tools/records/out/wp006/SkipTracer.esm --record plugin/SkipTracer.esm.sha256 --manifest plugin/harvest-manifest.json
  EXPECT: ESM RECORD OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=570f2092d8c0a5f64f9da851d0aa87da93ef1a575d9d544dc8d1a64e0538a74d; exit=0; EXPECT=matched; output-sha256=b48d5d152abc128dc73c6e9d15200fdfe2f4ba8c71746e5e2ff5d6f0afedc051; output-bytes=86; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B10: (PC free) the independent Node header check reads the built plugin as a medium master with masters exactly Starfield.esm, SFBGS003.esm (bor-run X4)
  CHECK: node tools/build/esm-check.mjs tools/records/out/wp006/SkipTracer.esm --masters Starfield.esm,SFBGS003.esm
  EXPECT: ESM HEADER OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=56d24851bc518d5440a3bc430167b2285b50306aebc207d30a4f0799ed1fb943; exit=0; EXPECT=matched; output-sha256=717e32d182b73b535aa4b80d0492d92638e3b90e0d0bdba9aa97c00f852faf49; output-bytes=263; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B11: (PC free) the Spriggit round trip of the built plugin passed and the committed export plugin/SkipTracer holds exactly the files it wrote (bor-run X4)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs spriggit tests/gates/WP-006/evidence/spriggit-wp006.txt --record plugin/SkipTracer.esm.sha256 --export plugin/SkipTracer
  EXPECT: SPRIGGIT RESULT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=f8264bf3876412411f4aece702f8561f276b6437873b89966a7443fbbcc89228; exit=0; EXPECT=matched; output-sha256=a54f9f09644b6dcf446f5762e4cc2c2eae7e59acb9978fda1669ed48f341ee8d; output-bytes=48; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B12: (PC free) a fresh Spriggit export of the built plugin equals the committed plugin/SkipTracer tree (bor-run X4)
  CHECK: node tools/gates/wp-004/check-bor-evidence.mjs spriggit tests/gates/WP-006/evidence/spriggit-wp006-compare.txt --record plugin/SkipTracer.esm.sha256 --expect-no-diff
  EXPECT: SPRIGGIT RESULT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=15ed6928bdf9e7006d278e2ebcd648ead4ec320946807e906376f7b5f96c859f; exit=0; EXPECT=matched; output-sha256=a54f9f09644b6dcf446f5762e4cc2c2eae7e59acb9978fda1669ed48f341ee8d; output-bytes=48; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B13: (PC free) acceptance "no player-reachable dialogue, terminal or activator outside the test cell calls SkTr:Debug" on the record export: the scripts, the specs and the committed Spriggit export name the debug records only where allowed (bor-run X4; positive control in leaf-wp-006.1)
  CHECK: node tools/gates/wp-006/check-reach.mjs --spriggit plugin/SkipTracer
  EXPECT: DEBUG REACH OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=0a393de7febf32c7777b8cc1213de12443950a004ba39cca4094b8078db32a50; exit=0; EXPECT=matched; output-sha256=ad908df8892a24e5a96e0a5d72a5a03da503b1ac99f165241b00e328e9acc2bb; output-bytes=80; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B14: (PC free) SF1Edit's header gate on the built SkipTracer.esm with the cells passes: medium master, masters exactly the two, no override, own IDs in range (bor-run X5)
  CHECK: node tools/gates/wp-004/check-header.mjs tests/gates/WP-006/evidence/wp006-headergate.txt --file SkipTracer.esm
  EXPECT: HEADER GATE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=7de4aca9d47c3a80253f5bc387f43f533aa4e075e341e3ffbdaeb13656bfbac3; exit=0; EXPECT=matched; output-sha256=a0fb45f953f5e9add07374971a1357dd294ade742ddd35664b3f5d0bf04a741c; output-bytes=30; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B15: (PC free) the SF1Edit text dump of SkipTracer.esm is split into plugin/dump/SkipTracer.esm with every record (bor-run X5)
  CHECK: node tools/gates/wp-004/check-split.mjs tests/gates/WP-006/evidence/wp006-dump.txt --file SkipTracer.esm
  EXPECT: SPLIT DUMP OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=2b70e7ac0b89dc34a428abcfb6724f6c77174f35ca5e09b22bbf4c00dae567a0; exit=0; EXPECT=matched; output-sha256=cd9d56ff6c3a7909a9a0b33eb1e44949fbeda72d150bef7a9217a623d97e8e41; output-bytes=67; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B16: (PC free) D26: the SF1Edit dump shows no record of SkipTracer.esm that overrides a vanilla record, so no ref sits in a vanilla cell and the CK step left no override (bor-run X5)
  CHECK: node tools/gates/wp-004/check-no-overrides.mjs tests/gates/WP-006/evidence/wp006-dump.txt --file SkipTracer.esm
  EXPECT: NO VANILLA OVERRIDES
  EVIDENCE: automatic-evidence=v1; definition-sha256=0c4fe6915129a5228158091a72b1e87a4cec979d4c24639bbefcdf39b7ffa4ac; exit=0; EXPECT=matched; output-sha256=a1842f1daac9b8d199fc8a8b628787b743b68043c9c3f5fff01957b56ea14645; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B17: (PC free) acceptance "holding cell unreachable without console": SF1Edit finds SkTr_HoldingCell and no door teleport, map marker or quest target that leads into it (bor-run X5)
  CHECK: node tools/gates/wp-006/check-bor006.mjs holding tests/gates/WP-006/evidence/holding-links.txt
  EXPECT: HOLDING CELL UNREACHABLE
  EVIDENCE: automatic-evidence=v1; definition-sha256=948393ed80172eead738b2be705dc9540254f3c9a84ec1e818c70c8ccdcf6afc; exit=0; EXPECT=matched; output-sha256=a5a28f6da764341384d273b6c5090bf99ec7dee713f2ab8bb1fdd505cef3b57f; output-bytes=25; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B18: (PC free) the deployed plugin is the built one (sha256) and every compiled .pex was deployed (bor-run X4)
  CHECK: node tools/gates/wp-006/check-bor006.mjs deploy tests/gates/WP-006/evidence/deploy.json --esm tools/records/out/wp006/SkipTracer.esm --compile tests/gates/WP-006/evidence/compile.json
  EXPECT: DEPLOY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=27788bc25fa0d9f4a1fc522ef2962c92bfd47133da64422a34f66584ca6766f5; exit=0; EXPECT=matched; output-sha256=1731b8ac8005bf963b087c74439a4cb829f622dc5ba1e1725e4dbfe8e743a569; output-bytes=17; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B19: (PC free) acceptance "coc SkTr_TestCell works": the cell session's coc start loaded SkTr_TestCell, its 3D, and the player stood on its floor (bor-run X6)
  CHECK: node tools/gates/wp-006/check-bor006.mjs harness cell
  EXPECT: HARNESS OK session=cell mode=CELL
  EVIDENCE: automatic-evidence=v1; definition-sha256=0cc5fd61dae9514427e6e68d9b3ffc440d699d05982a2eeac218b2ece332f34e; exit=0; EXPECT=matched; output-sha256=e260997b6b3d8f500672b69172d3c9b98f320658ef400a11bca08d8da273a3a2; output-bytes=34; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B20: (PC free) the console way into the holding cell works (coc SkTr_HoldingCell loads it and the player stands on its floor) (bor-run X6)
  CHECK: node tools/gates/wp-006/check-bor006.mjs harness holding
  EXPECT: HARNESS OK session=holding mode=CELL
  EVIDENCE: automatic-evidence=v1; definition-sha256=67fdb43d880fee1127643526726529e06780d7b6d90bc6d1b849e5e6b20feaf3; exit=0; EXPECT=matched; output-sha256=779fabba0b8ee0cd4562431ff740dddce0e10d3cb72cd8dd7e99fa94844001fd; output-bytes=37; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B21: (PC free) the refuse session ran with debug mode 0 in the test cell and ended DONE with no FAIL (bor-run X6)
  CHECK: node tools/gates/wp-006/check-bor006.mjs harness refuse
  EXPECT: HARNESS OK session=refuse mode=REFUSE
  EVIDENCE: automatic-evidence=v1; definition-sha256=7471f5d2215fbc6e995774e9a9bec063f34cc96b8fd7483e1aa20fbccb97f633; exit=0; EXPECT=matched; output-sha256=a8b5ff5a3cbb8d7bf8c35cfaeb6f9b1bc6ebfd4ca05c56f1ce3e344a1670fdf3; output-bytes=38; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B22: (PC free) acceptance "with SkTr_G_DebugMode at 0 every verb changes nothing and logs one refusal line": the refuse log holds exactly one refusal per sheet verb and no other SKTR line from the verbs (bor-run X6)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs refused tests/gates/WP-006/evidence/sessions/refuse/papyrus.log
  EXPECT: DEBUG LOG OK refused
  EVIDENCE: automatic-evidence=v1; definition-sha256=4a382488a9d95f9d4d57ed4bbb969d0e83bee97800f63a42c9764ba9e19aa753; exit=0; EXPECT=matched; output-sha256=d7224c1a084c32e9ad51506a1e726c3bc0af97de92dacebdd23dfe935c64d21b; output-bytes=55; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B23: (PC free) the verbs session ran with debug mode 1, set the SkTr_DebugCmd stage, put debug mode back to 0 and ended DONE with no FAIL (bor-run X6)
  CHECK: node tools/gates/wp-006/check-bor006.mjs harness verbs
  EXPECT: HARNESS OK session=verbs mode=VERBS
  EVIDENCE: automatic-evidence=v1; definition-sha256=e325d52b67451e47cc1278be04e8cf7cb7a84e4552b1a4ff0ef766af57ff4b3b; exit=0; EXPECT=matched; output-sha256=091fb98352c5ff75f53ef49a34d59313232b658a871bcf71f43f9a4d5f8176b6; output-bytes=36; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B24: (PC free) acceptance "cgf SkTr:Debug.Run runs each verb ... and writes that verb's log line": every verb of the cheat sheet wrote its log line in the verbs session (bor-run X6)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs verbs tests/gates/WP-006/evidence/sessions/verbs/papyrus.log
  EXPECT: DEBUG LOG OK verbs
  EVIDENCE: automatic-evidence=v1; definition-sha256=7d4386b031eb5e0c8c05c20609d0990fca4ce3a23eadcf4809a0e368c8181e5f; exit=0; EXPECT=matched; output-sha256=357a1104ac48bcf9da5a10ae5aec2666bc1c1f3d82a40bb4b4abed5f7a835b60; output-bytes=52; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B25: (PC free) acceptance "dbg mark <ID> writes exactly SKTR|MARK|<ID>" (bor-run X6)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs mark --id WP006-MARK tests/gates/WP-006/evidence/sessions/verbs/papyrus.log
  EXPECT: DEBUG LOG OK mark
  EVIDENCE: automatic-evidence=v1; definition-sha256=7666c5576531189716a2425a6bef2adf056990fa9c0887c636160b656cc46c92; exit=0; EXPECT=matched; output-sha256=8178b2f8464c068124effbe83b0e42059cbbf18919609ddf2dc9321661d0421f; output-bytes=50; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B26: (PC free) acceptance "dbg dump ... every key group present, and sktr_log.py diff-state parses two dumps with no error" (bor-run X6; malformed-line control in leaf-wp-006.1)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs dump tests/gates/WP-006/evidence/sessions/verbs/papyrus.log
  EXPECT: DEBUG LOG OK dump
  EVIDENCE: automatic-evidence=v1; definition-sha256=7a250b4637d19bd9eb2dc14857df91427869a560235bab2c5f879244c51f12a4; exit=0; EXPECT=matched; output-sha256=ab7078e1d80e95fe3dcc7032b3ae90a81fed034f3caca3dd21c98093e7ff2b25; output-bytes=50; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B27: (PC free) acceptance "the setstage fallback uses SkTr_DebugCmd ... the same stage runs twice in a row": stage 10 set twice by the harness ran dump twice, each followed by exactly one SKTR|CMD|ready within 5 s of its run line, and no ready line without a run before it (b11: a ready at quest start) (bor-run X6)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs cmd --stage 10 --within 5 tests/gates/WP-006/evidence/sessions/verbs/papyrus.log
  EXPECT: DEBUG LOG OK cmd
  EVIDENCE: automatic-evidence=v1; definition-sha256=e4f5a9fa5b73efe408660d0958ac7f9437954b60623531d2ca684d610eb7689f; exit=0; EXPECT=matched; output-sha256=36f726ed01619a3df49a2c405cad0d6ed693df6f4695cf44cfd4765d8183a8a4; output-bytes=48; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B28: (PC free) acceptance "dbg seq runs a 50-step sequence unattended to END" (also the FH-9 runtime proof) (bor-run X6)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs seq --name selftest50 --steps 50 tests/gates/WP-006/evidence/sessions/verbs/papyrus.log
  EXPECT: DEBUG LOG OK seq
  EVIDENCE: automatic-evidence=v1; definition-sha256=f13258c5910f17213afacd3285ace91218c8c0e2cb076f1bb50711073dd32965; exit=0; EXPECT=matched; output-sha256=43a67683c8e12241edbe385830cee4918690db98c63555a6582a5f8a21e462d1; output-bytes=48; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B29: (PC free) acceptance "dbg audit, in a script that shares no state with the encounter code": the audit-control run spawned one probe carrying SkTr_KW_Spawned and the next audit counted it (bor-run X6)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs audit-control tests/gates/WP-006/evidence/sessions/verbs/papyrus.log
  EXPECT: DEBUG LOG OK audit-control
  EVIDENCE: automatic-evidence=v1; definition-sha256=ed0545efa7c4edf4025e73864b47b04e30e3904d083ea88e7b4694dd5e260b5f; exit=0; EXPECT=matched; output-sha256=a4d5fb6ca620d0e91aa58d4a372afa91593c7e3f5247fcb240a1a39edba6b1b9; output-bytes=68; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B30: (PC free) acceptance "dbg dump-refs lists every ref our scripts hold": the last dump-refs block is complete and its count matches its lines (bor-run X6)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs refs tests/gates/WP-006/evidence/sessions/verbs/papyrus.log
  EXPECT: DEBUG LOG OK refs
  EVIDENCE: automatic-evidence=v1; definition-sha256=8275ad6d437ff5825bcbefc75fad8642523ca54d59626cad728de68c9e4c212d; exit=0; EXPECT=matched; output-sha256=7adab3b6fbdfe2e2f59baa2673f840a406b5c70b155a91259d2ba78e0b520140; output-bytes=50; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B31: (PC free) the wait verb really passed 2 game hours of GetCurrentGameTime from the timer event (Game.PassTime, then the GameHour top-up of the shortfall; FH-12 input for WP-008) (bor-run X6)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs wait --hours 2 tests/gates/WP-006/evidence/sessions/verbs/papyrus.log
  EXPECT: DEBUG LOG OK wait
  EVIDENCE: automatic-evidence=v1; definition-sha256=53c87ce92e0a8a1a86e648899cdd0bce1b25cffc4b42de09a4eb21e6a37ae8bd; exit=0; EXPECT=matched; output-sha256=185ad13cd09498d094905f0566e5005c72ba5253fefd8bd02d36d07e671687e9; output-bytes=50; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B32: (PC free) the hold session ran with debug mode 1 and Arg1 = 1 in the test cell, found the debug terminal ref and SkTr_DebugCmd and logged its console FormID, held for the computer-use block and ended DONE with no FAIL (bor-run X7)
  CHECK: node tools/gates/wp-006/check-bor006.mjs harness hold
  EXPECT: HARNESS OK session=hold mode=HOLD
  EVIDENCE: automatic-evidence=v1; definition-sha256=074e9d1410957ffeca6e9ecd5c1c224f840ccd9b3a26d4db4f6e50f52e399400; exit=0; EXPECT=matched; output-sha256=23b37fa4ff15a3d7f5360682b66eea76a307282f3806b3b7c7eeda62b217ffd0; output-bytes=34; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [ ] B33: (PC free) acceptance "dbg say <line ID> sets a debug global to the line's say ID, makes the right speaker say the line's topic, logs SKTR|SAY|<line ID> and clears the global": carried, because no voiced line of ours exists yet; reviewer: the WP that ships the first voiced line with a debug_say_id runs check-debug-log.mjs say --id <that line ID> on its session log and writes the result here (bor-run, the carried dbg say step)

- [x] B34: (PC free, Stephen) acceptance "terminal pages open and each action logs": in Stephen's terminal session every terminal item 1..27, reached through the four pages, wrote SKTR|TERM|item=<n> and its verb's line before the next item (the verb runs inside the terminal event), or, for the later codes of the cheat sheet (latent work), SKTR|TERM|later|item=<n> at once and its verb's line after the terminal closed (b11: the terminal menu holds Papyrus timers; a script cannot drive the menu) (bor-run X9)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs term --items 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27 tests/gates/WP-006/evidence/sessions/term/papyrus.log
  EXPECT: DEBUG LOG OK term
  EVIDENCE: automatic-evidence=v1; definition-sha256=3d66875b7ed34bdfb79bf623ae2e90c79388c8c07a09762edb08fb26f92999d1; exit=0; EXPECT=matched; output-sha256=47cb905b00640efec0dd8afeac6193d11377be4e941336e3710888f5d3277fa6; output-bytes=50; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B35: (PC free) the console line cgf "SkTr:Debug.Run" "mark" "WP006-CON" typed by hand wrote exactly SKTR|MARK|WP006-CON (the console path itself, not the harness) (bor-run X7)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs mark --id WP006-CON tests/gates/WP-006/evidence/sessions/hold/papyrus.log
  EXPECT: DEBUG LOG OK mark
  EVIDENCE: automatic-evidence=v1; definition-sha256=d14cbbb939dae00c45b41522b6decde79a379e44c689129cd8d106ceb0928303; exit=0; EXPECT=matched; output-sha256=18d3ff41dc7bcad5cfbc79983c99a33b8509e5cb15030b0851961996906fed25; output-bytes=48; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B36: (PC free) the console line setstage <SkTr_DebugCmd's load-order FormID> 20 typed twice (the console keeps no EditorIDs at runtime) ran audit twice, each followed by exactly one SKTR|CMD|ready within 5 s of its run line, and no ready line without a run before it (b11: a stray ready at quest start, both audits 11-20 s late through the timer) (bor-run X7)
  CHECK: node tools/gates/wp-006/check-debug-log.mjs cmd --stage 20 --within 5 tests/gates/WP-006/evidence/sessions/hold/papyrus.log
  EXPECT: DEBUG LOG OK cmd
  EVIDENCE: automatic-evidence=v1; definition-sha256=518a8b9f969827d0d4507cbc20a8a8b6b4a708223546fdacd0ad720a7356eb90; exit=0; EXPECT=matched; output-sha256=3a80ebd5a24d0c3a9b3aef77ef7a2da36df7e4b6fe10b337872cd33d35f9156c; output-bytes=46; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B37: (windowless) no file the bor session commits for WP-006 holds the banned word, a Windows user folder other than the redacted one, a Steam ID or an e-mail address (bor-run C1)
  CHECK: node tools/gates/wp-004/check-hygiene.mjs --paths tests/gates/WP-006/evidence,plugin/SkipTracer,plugin/dump/SkipTracer.esm,plugin/SkipTracer.esm.sha256,plugin/harvest-manifest.json,plugin/records,tools/gates/wp-006/cells
  EXPECT: WP004 HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=db0b054ba37f51c696e9adc87afaa6e13328697ed6d2bc0eab17d5ccd2543996; exit=0; EXPECT=matched; output-sha256=422e308d3c0401d6ff670ef2d95e5deff0e0d6b6bcb5903f5733aee3b3ef6483; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [x] B38: (windowless) every file of the record export plugin/SkipTracer and of the split dump plugin/dump/SkipTracer.esm is in git (staged or committed) (bor-run C2)
  CHECK: node tools/gates/wp-005/check-tracked.mjs --paths plugin/SkipTracer,plugin/dump/SkipTracer.esm
  EXPECT: TRACKED OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=d91353adb861b4ac03ae5fdba2f11ec4d7434c7ad6316c3e871f4ebbcb3f01ab; exit=0; EXPECT=matched; output-sha256=bf74d26515054ff849a135bcd7ec9b98c63b5dcc12ed933049f982d99bf8a399; output-bytes=21; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries
