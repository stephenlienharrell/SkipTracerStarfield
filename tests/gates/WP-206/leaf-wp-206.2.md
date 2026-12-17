# Gates: leaf-wp-206.2 generated multi-alias quests on bor (PC shell, then one short game session)

OWNS: tests/gates/WP-206/leaf-wp-206.2.md, tests/gates/WP-206/evidence/**, tests/gates/WP-206/proto/**, tests/gates/WP-141/records/evidence/dotnet-test.json

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo (the shell WP-002 recorded), per docs/parts/WP-206/bor-run.md: run the C# generator tests (tools/records/run_dotnet_tests.py; the new AliasLayoutTests read the written bytes), build the dev-only test plugin SkTr_Proto_WP206.esm with the fixed generator, check its QUST alias bytes and the bytes of vanilla multi-alias quests in Starfield.esm (read-only) with tools/gates/wp-206/qust-alias-layout.mjs, compile and deploy the harness, then (PC free, about 5 minutes) one self-quitting game session in which the harness logs GetAlias(i) for i = 0..3 (and the None control i = 4), ForceRefTo and GetReference on each alias of six test quests: three in the generator's layout (4 reference aliases in ID order; the same out of order; reference + location), three in broken layouts (no VTCK, no ALFG, the b12 layout). Windowless except the one game session; no Creation Kit, no SF1Edit, no computer use.

WP-206 acceptance -> gate (MASTER-PLAN WP-206 block, copied whole into leaf-wp-206.1): byte-level comparison against vanilla multi-alias quests with the difference named -> leaf-wp-206.1 G1 (cloud, SF1Edit trees) and here B4/B4s (bytes of Starfield.esm); the generator fix -> leaf-wp-206.1 G6-G9 and here B1 (C# tests), B3, B3v, B3a (bytes of the built plugin); a harness session logging GetAlias(i) for i = 0..N-1 on a 4-alias generated quest, every alias resolving to itself -> B8; the yes/no answer and its branch recorded (verify-package rule: a well-evidenced No meets it) -> B10. Positive controls: B1c (stale .NET evidence), B3v/B3a (probe quests flagged in the built bytes), B9 (the b12 layout reproduces the failure in game; if it does not, the layout was not the cause and B9 stays unmet, which is a finding).

- [x] B0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-206/leaf-wp-206.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=650cffc201a89d32ef5284ba7c45f9786ef661f08a086fd24c3c2145c64cdea8; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=22c98ca3b7eb/18 entries

- [x] B1: the C# generator builds and every [Fact] of tools/records/SkTrRecords.Tests/AliasLayoutTests.cs passed on .NET 10, for the current C# source (run_dotnet_tests.py evidence; the whole-suite rule of WP-141 G10 included)
  CHECK: node tools/gates/wp-206/check-dotnet-alias.mjs
  EXPECT: DOTNET ALIAS TESTS PASSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=09efb09fbbd41e37684fea123a34edd48b28ac1b15ed19847f6a68f1ddb000a4; exit=0; EXPECT=matched; output-sha256=09c8c31107472eee948d02ade138c30119878090a78ecb2be77b7d087a68d705; output-bytes=34; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=22c98ca3b7eb/18 entries

- [x] B1c: control: the .NET evidence of the source before WP-206 is flagged (stale source, no alias tests)
  CHECK: node tools/gates/wp-206/check-dotnet-alias.mjs --evidence tests/gates/WP-206/fixtures/dotnet-test-before-wp206.json --must-flag
  EXPECT: DOTNET ALIAS CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=95871097cb1973d714d5e432cf3185cc044e7054aadad63fc1a1ef78fc9a74cc; exit=0; EXPECT=matched; output-sha256=a4eb2bea3bf7a90c13c1b2403f813302fd8c0be00cc9d24b0dd7b120700a3492; output-bytes=40; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=22c98ca3b7eb/18 entries

- [x] B2: the test plugin was built by the generator from tests/gates/WP-206/bor/proto (frozen lock): BUILD OK and VERIFY OK in the log, its hash recorded in tests/gates/WP-206/proto/SkTr_Proto_WP206.esm.sha256
  CHECK: node tools/gates/wp-206/check-bor-evidence.mjs --build
  EXPECT: BUILD EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=14f65078b3129be6e3362383c01d620af401618aef8c579dbca3b3c3cc26a81f; exit=0; EXPECT=matched; output-sha256=62c83a6af1b897ef077e617417987d833670ccebacad4ac6b50b76087769e6b1; output-bytes=18; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=22c98ca3b7eb/18 entries

- [x] B3: the built plugin (the recorded hash) holds the vanilla alias layout in the three generator-layout quests, each with at least 4 aliases: ANAM before the first alias and above every ID; ALST/ALLS ALID FNAM ALFG first; VTCK last before ALED in every reference alias
  CHECK: node tools/gates/wp-206/qust-alias-layout.mjs --plugin E:/SkipTracerDev/scratch/WP206/out/SkTr_Proto_WP206.esm --expect-sha256-file tests/gates/WP-206/proto/SkTr_Proto_WP206.esm.sha256 --quest SkTr_Proto206_Fixed,SkTr_Proto206_Order,SkTr_Proto206_Mixed --min-aliases 4 --check
  EXPECT: QUST ALIAS LAYOUT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3ad08c21f3494a19773fc2e82781be053528f297a60e20e4acdff8ecf24d85fc; exit=0; EXPECT=matched; output-sha256=67acaf5e669aa06b475ec5053c7572566946792d6075dd9435929ec5a079619f; output-bytes=1339; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=22c98ca3b7eb/18 entries

- [x] B3v: control: in the same file the noVtck and b12 probe quests are flagged for the missing VTCK
  CHECK: node tools/gates/wp-206/qust-alias-layout.mjs --plugin E:/SkipTracerDev/scratch/WP206/out/SkTr_Proto_WP206.esm --expect-sha256-file tests/gates/WP-206/proto/SkTr_Proto_WP206.esm.sha256 --quest SkTr_Proto206_NoVtck,SkTr_Proto206_B12 --must-flag E_NO_VTCK
  EXPECT: LAYOUT CONTROL FLAGGED E_NO_VTCK
  EVIDENCE: automatic-evidence=v1; definition-sha256=5bd6cbd33ccf0db0cc471316f8231a4eebd6bae05a9cfb28763b3fa9d1e19b09; exit=0; EXPECT=matched; output-sha256=f003b41dc97d0f2f75ce759ddb0cf9ca1de40e4db5314f582e8d598b4a91c983; output-bytes=2105; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=22c98ca3b7eb/18 entries

- [x] B3a: control: in the same file the noAlfg and b12 probe quests are flagged for the missing ALFG
  CHECK: node tools/gates/wp-206/qust-alias-layout.mjs --plugin E:/SkipTracerDev/scratch/WP206/out/SkTr_Proto_WP206.esm --expect-sha256-file tests/gates/WP-206/proto/SkTr_Proto_WP206.esm.sha256 --quest SkTr_Proto206_NoAlfg,SkTr_Proto206_B12 --must-flag E_NO_ALFG
  EXPECT: LAYOUT CONTROL FLAGGED E_NO_ALFG
  EVIDENCE: automatic-evidence=v1; definition-sha256=a649a2d93dfa009ce9eedf3a22af7180d8bba4d288a2db66bed8a9a07664fb63; exit=0; EXPECT=matched; output-sha256=b3d0eb7b33b8da92d375a4a176553d3aab19f45900e3aa0e540896950afdbc5a; output-bytes=2165; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=22c98ca3b7eb/18 entries

- [x] B4: byte-level vanilla comparison: the multi-alias quests MS04, SE_ZW08, SE_ZW14 and SE_ZW15 in Starfield.esm (read-only) pass the same layout rules as B3
  CHECK: node tools/gates/wp-206/qust-alias-layout.mjs --plugin "E:/SkipTracerDev/Stock Game/Data/Starfield.esm" --quest MS04,SE_ZW08,SE_ZW14,SE_ZW15 --min-aliases 2 --check
  EXPECT: QUST ALIAS LAYOUT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=04d1aae58c3424b5b0a4666cd3f6e1a285eeb7b0cce295cf717a995ef89bc002; exit=0; EXPECT=matched; output-sha256=f21141a6c0d030545941aa00b3d169c47c8422337f1e14c4df46e36556e1c57a; output-bytes=6879; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=22c98ca3b7eb/18 entries

- [x] B4s: the byte-level statistics over every quest with aliases in Starfield.esm are recorded (tests/gates/WP-206/evidence/vanilla-stats.txt: reference aliases with ALFG fourth and with VTCK last, location aliases with ALFG fourth, the first deviations listed)
  CHECK: node tools/gates/wp-206/check-bor-evidence.mjs --stats
  EXPECT: VANILLA STATS RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=544c8efb7c60fd73b018fbe5f37cf8f159d18a01883950f20c50d3a3f2f211d9; exit=0; EXPECT=matched; output-sha256=f0c241ae06d84b433ccc66e7ec87802cdaad16f4ea8e374be1574c110f9abaad; output-bytes=111; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=22c98ca3b7eb/18 entries

- [x] B5: the harness compiled with the CK's PapyrusCompiler.exe, without -release or -final
  CHECK: node tools/gates/wp-206/check-bor-evidence.mjs --compile
  EXPECT: COMPILE EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=12a7a2281955f8dcb3614c60fd3b0a8944be8fa3b225f5387d6adb9f5940796f; exit=0; EXPECT=matched; output-sha256=38f3de24c3995d7ae9ed15732675ee30bf6592a4ae0da995460f702b10178b8a; output-bytes=20; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=22c98ca3b7eb/18 entries

- [x] B6: the MO2 mod SkTr-Proto-WP206 holds the recorded plugin and the compiled harness
  CHECK: node tools/gates/wp-206/check-bor-evidence.mjs --deploy
  EXPECT: DEPLOY EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=91f07816f8f0cae738f4898dd67b61ad8c88c94885d261645a3920354c61ecc9; exit=0; EXPECT=matched; output-sha256=86475509c7237b34c04212089ce061517ed8b8252c197aba3bf2c70873121b44; output-bytes=19; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=22c98ca3b7eb/18 entries

- [x] B7: the game session ran to the harness DONE line and quit by itself; sktr_game.py restored the profile and LOCALAPPDATA files and found MO2's overwrite empty (exit 0)
  CHECK: node tools/gates/wp-206/check-bor-evidence.mjs --session
  EXPECT: SESSION EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=080e8f6817b07f424077128fb4a17169f9737ed37f89b11af31d687d0fa70771; exit=0; EXPECT=matched; output-sha256=e528c12d37225f11eba98440e91a41a1d44ccf09ff5628eccded5389ae483846; output-bytes=20; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=22c98ca3b7eb/18 entries

- [x] B8: WP-206 acceptance: on every generated quest in the vanilla layout (4 reference aliases in ID order; the same written out of order; reference + location) GetAlias(i) returns alias i (its own name, on its own quest, as a ReferenceAlias or LocationAlias) for every ID, GetAlias of the next ID returns None, and ForceRefTo then GetReference gives back the marker forced into each reference alias
  CHECK: node tools/gates/wp-206/check-session.mjs --log tests/gates/WP-206/evidence/session/SkTr_Harness206.user.log --out tests/gates/WP-206/evidence/session-result.txt
  EXPECT: ALIASES RESOLVE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=099911f9c3074503c6d9b689ce774780daafafb05df74812542e3a59e20a653c; exit=0; EXPECT=matched; output-sha256=0ecf18295ffabf66cf210ea8ab6e8a31de3ba5d146f3ef0b95c1ad375a215574; output-bytes=554; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=22c98ca3b7eb/18 entries

- [x] B9: in-game positive control: the 4-alias quest in the b12 layout (no ALFG, no VTCK) does not resolve, so the harness sees the WP-021 failure when it is present
  CHECK: node tools/gates/wp-206/check-session.mjs --log tests/gates/WP-206/evidence/session/SkTr_Harness206.user.log --controls
  EXPECT: B12 CONTROL REPRODUCED
  EVIDENCE: automatic-evidence=v1; definition-sha256=df30d5b0a7d886202d6ea94b4fd635cd67ee89c7175a1fb3090a338f611525e2; exit=0; EXPECT=matched; output-sha256=4c7ab168fb794b452be7a9ca5db4a1d4252ab63bb46200ad73f68a13993f0b20; output-bytes=696; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=22c98ca3b7eb/18 entries

- [x] B10: the WP-206 answer (Yes, Partial or No), its branch and the probe results (which of ALFG and VTCK the game needs) are recorded in tests/gates/WP-206/evidence/answer.json from the session log
  CHECK: node tools/gates/wp-206/record-answer.mjs --check
  EXPECT: ANSWER RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=775acf9d56af6a0caea7e266b2f2f624661ba3a5054e3f1de042fce2a23e111f; exit=0; EXPECT=matched; output-sha256=a91f0e78c4d6be1c924fe6d6caf50d2044d41f3662ff4a68867f857c2787b528; output-bytes=63; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=22c98ca3b7eb/18 entries

- [x] B11: regression: the WP-141 generator's .NET gate (leaf-wp-141.3 G10) passes again for the changed C# source
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs --evidence tests/gates/WP-141/records/evidence/dotnet-test.json --root tools/records
  EXPECT: RECORDS DOTNET TESTS PASSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=3b1d640a03de10caac37a0a7d1f4f08c93e3033d8546daad25916bf4fceca655; exit=0; EXPECT=matched; output-sha256=0187b1354333103db3b04b6cff43f6c1ccd2b43212eeb9811245dddc5dc7e17c; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=22c98ca3b7eb/18 entries
