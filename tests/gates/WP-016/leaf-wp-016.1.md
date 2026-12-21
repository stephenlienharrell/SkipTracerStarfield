# Gates: leaf-wp-016.1 ship state reads (cloud: facts, test plugin tools, harness, checkers, bor run sheet)

OWNS: tools/gates/wp-016/**, tests/gates/WP-016/**, docs/parts/WP-016/**

Scope: everything for G-03, G-05, G-21 and G-22 that the cloud can do: the vanilla facts the test relies on, re-read from the research dumps and the pinned vanilla Papyrus sources; a dev-only ship tool (Mutagen 0.54.4, xunit tests on synthetic masters) that adds our AV, two module copies and three Razorleaf copies to the throwaway plugin SkTr_Proto_WP016.esm (FormID block 001200-0012FF) after the records generator has written the harness quest; the harness script (checked with tools/papyrus-check); the session checker and answer recorder with fixtures; the bor runner, the bor run sheet docs/parts/WP-016/bor-run.md and the draft ledger tests/gates/WP-016/leaf-wp-016.2.md; the gate-results part page with each gate's question and fallback. The answers themselves come only from the bor session (leaf-wp-016.2).

WP-016 block (MASTER-PLAN, copied 2026-12-20, Inputs and Outputs lines left out here; whole block in the snapshot tests/gates/WP-016/wp-016-block.md, G15 checks it is unchanged):

> **WP-016 Gates G-03, G-05, G-21, G-22: ship state reads**
> - F/D: F-16, F-33, F-59 · D44, D45, D57, D58
> - Depends: 006, 010 · Runs: PC-CK, PC-G (B3)
> - Acceptance: Papyrus reads `MS04_MantisShip_PartCount` on the home ship (Razorleaf = >=1, other ship = 0); reads ship speed and engine power allocation (or proves it cannot); detects a home-ship change and a stolen/unregistered ship; a test ship module carries an AV readable on the home ship. Fallbacks per gate table.

Acceptance clause -> gate: the Mantis AV on the home ship -> G1 (marker, IDs and the condition form in the dumps), G3 (harness reads it on the home ship of the Razorleaf, the Camulus and our copies) and leaf-wp-016.2 B9; speed and engine power -> G2 (GetPartPower/SetPartPower exist; no current-speed AV, so position samples) and leaf-wp-016.2 B10; home-ship change and unregistered ship -> G2 (OnHomeShipSet, SpaceshipRegistration read by vanilla) and leaf-wp-016.2 B11; a module carrying an AV read on the home ship -> G6 (the ship tool puts our module copy in a Razorleaf copy) and leaf-wp-016.2 B12. The decision rules -> G7, G8 (fixtures for Yes, Partial/No and an incomplete log). Brief items: Papyrus check -> G4; FormID block and frozen lock -> G5, G6; bor run sheet and draft ledger -> G11, G12; gate-check output through the redacting wrapper -> G11 and G13; banned word, no binaries, no personal data -> G14; the plan block not silently changed -> G15. The Outputs line names "the prototype's SF1Edit text dump" under proto/: the ship tool's read-back report and the generator's dump take its place (SF1Edit scripts are read-only by policy), recorded in docs/parts/WP-016/bor-run.md.

- [x] G0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-016.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=9ccbe747fdf484340e7da03271abd08dade3485fbf681bf3258360da87ea0d4f; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G1: every vanilla fact the test relies on (marker AV 057F53, condition form 057F54 run on the player home ship, Razorleaf template 02CC6C with the marker on its ship-level property sheet in BlueprintShips-Starfield.esm, Camulus 054511, the cargo module 26512F in the Razorleaf, SpaceshipRegistration 0C55B1, SpaceshipEnginePartMaxForwardSpeed 278988) is quoted at its file and line in the research dumps
  CHECK: node tools/gates/wp-016/check-facts.mjs
  EXPECT: FACTS MATCH RESEARCH rows=9
  EVIDENCE: automatic-evidence=v1; definition-sha256=d5949405d55ed921c3a41f376fb414d6767c404bf1c27ae1986c869483cf579a; exit=0; EXPECT=matched; output-sha256=a1ddf08ac928853a6d9b09459c9d84cdd20cb753ebead6b8aae6468d2951a831; output-bytes=36; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G1c: positive control: a facts file whose quoted line no longer matches the dump is flagged
  CHECK: node tools/gates/wp-016/check-facts.mjs --facts tests/gates/WP-016/fixtures/facts-stale-line.json --must-flag
  EXPECT: FACTS CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=0eee7531156106091680bc6891a4ff13c826481f007cd9560b68650d5820aedf; exit=0; EXPECT=matched; output-sha256=018b78d9228091e6305187e42437b2771670f4bead5bea835ba3f4f4aef58450; output-bytes=229; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G2: the vanilla Papyrus API and behaviour the harness and the answers rely on are present in the pinned vanilla sources (part power calls and part types, OnHomeShipSet, ConditionForm.IsTrue, TrySetPlayerHomeSpaceShip, WaitMenuPause, SQ_PlayerShip disabling the previous home ship, the unregistered test of MQ_TutorialQuestScript, the max-speed AV being a design maximum)
  CHECK: node tools/gates/wp-016/check-api.mjs
  EXPECT: API READ OK checks=28
  EVIDENCE: automatic-evidence=v1; definition-sha256=e93941fbb2b4d4f2c9772897e55cc757986cbc68b663f234f17de20862052ba7; exit=0; EXPECT=matched; output-sha256=3af2375e01d201cc66a4961acbe7c215675108c997db9a0c474fbcb0061c2ca9; output-bytes=1651; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G3: the harness and the test spec agree: every script property of the spec declared in the script, every FormID property equal to the fact or the ships.json record it names, the five test ships and the take-off ship read, every wait menu-safe, no Debug.Notification, no literal verdict word
  CHECK: node tools/gates/wp-016/check-harness.mjs
  EXPECT: HARNESS STATIC OK props=22 ids=10 ship_records=6
  EVIDENCE: automatic-evidence=v1; definition-sha256=6c747be3c0ef384daf7a1447984eff9e208b96660170285f46df1f13796b576c; exit=0; EXPECT=matched; output-sha256=b010aaa8bbd6c40fb37adb36bfe3e930e31bdcf3be12eee55f32a1314a4f8f30; output-bytes=49; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G3c: positive control: a spec with the Razorleaf FormID off by one is flagged
  CHECK: node tools/gates/wp-016/check-harness.mjs --fixture tests/gates/WP-016/fixtures/harness-wrong-id.json --must-flag
  EXPECT: HARNESS CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=c5253bf52d0fbbf56bdbab25c0cb3be79cddf1a9f54fa44ab4bd84b64325203e; exit=0; EXPECT=matched; output-sha256=2fced9489f107b5b7f85cbebe16d390558d4d83ba4134a777143a81732a0862c; output-bytes=168; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G3w: positive control: a harness that waits with Utility.Wait (stops while the vanilla tutorial box is open) is flagged
  CHECK: node tools/gates/wp-016/check-harness.mjs --fixture tests/gates/WP-016/fixtures/harness-wait.json --must-flag
  EXPECT: HARNESS CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=c6443a5e0c2969410d30db84991de4148f17c05ec31e7f12d6d0f547596ae990; exit=0; EXPECT=matched; output-sha256=9db6a2c64077a154b87126fc82e0103dc2f2508587fc9d166406b84c81086c77; output-bytes=92; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G4: the cloud Papyrus checker passes the harness script
  CHECK: node tools/papyrus-check/check.mjs tests/gates/WP-016/bor/proto/SkTr_Proto016_Harness.psc
  EXPECT: PAPYRUS CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=82caa1175df215eea0fcdfef775b2fe72e47bfb70e5014bea818d45c7dc1d798; exit=0; EXPECT=matched; output-sha256=0d56653f1ef0467923512fc51cad2f8067c31105e3b777f422adb57facb488aa; output-bytes=85; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G5: the harness quest's spec plans with the frozen lock in the WP-016 FormID block under its dev-only config (no FormID would change)
  CHECK: python3 tools/records/sktr_records.py --config tests/gates/WP-016/bor/proto/records.config.json plan --frozen --out tools/records/out/proto016/plan.json
  EXPECT: lockChanged=false
  EVIDENCE: automatic-evidence=v1; definition-sha256=367d105cf80ae71b06d09b6292af892e9cd49c571b03419d4da220221929f316; exit=0; EXPECT=matched; output-sha256=13d61b32aed9d708c95f1f05c96204d96d6bea05e0a315e32df36243e3dd3612; output-bytes=66; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G6: the ship tool's xunit tests pass on .NET 10 with the records generator's real output of the harness spec (synthetic masters: ship and module copies, the Mantis entry removed, our module swapped in, medium FormIDs FD001200-FD0012FF, refusal of a foreign master, a FormID outside the block, a missing part, a wrong fact and a bad spec)
  CHECK: node tools/gates/wp-016/run-shiptool-tests.mjs --min 8
  EXPECT: SHIPTOOL TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=a0c4bec6bbda698880dc389d832afc7aed8fec232faaa05ba20ec1dd810c87a3; exit=0; EXPECT=matched; output-sha256=cbaeb3d226c6ba490b70c2d6bb846d0d81b4dde982db44ec0741ab608b51b72f; output-bytes=27; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G6c: positive control: without the generator's output the end-to-end test fails
  CHECK: node tools/gates/wp-016/run-shiptool-tests.mjs --without-generated
  EXPECT: SHIPTOOL CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=2b654f6699eb054c9eaf4fd97e4e9c43af545b2cdd4ee5943cfc22aa0885197e; exit=0; EXPECT=matched; output-sha256=6a8f36790f0858af03c370b8af3df22fd45b8dbaef785ecba38881ac51e22c1b; output-bytes=34; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G7: the session checker passes a synthesized complete log and one in which a vanilla message box paused the game, and the in-game controls pass on the complete log
  CHECK: node tools/gates/wp-016/check-session.mjs --log tests/gates/WP-016/fixtures/session-good-cap.user.log --part valid && node tools/gates/wp-016/check-session.mjs --log tests/gates/WP-016/fixtures/session-good.user.log --part valid && node tools/gates/wp-016/check-session.mjs --log tests/gates/WP-016/fixtures/session-good.user.log --part controls
  EXPECT: SESSION CONTROLS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=37ce451b68694cf9a72a4343502f110dcdbc82495f5809349429ded2ff91a63e; exit=0; EXPECT=matched; output-sha256=3c7a650146d857099342393df945a20a8dbd9ea9ef40b89cf15283561f573347; output-bytes=104; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G7c: positive control: a log where a ship never spawned and DONE is missing fails the completeness part
  CHECK: node tools/gates/wp-016/check-session.mjs --log tests/gates/WP-016/fixtures/session-bad.user.log --part valid --must-flag
  EXPECT: SESSION CONTROL FLAGGED valid
  EVIDENCE: automatic-evidence=v1; definition-sha256=3d158a576f5a94f4a56a2806c616d17c2a74e739aeac790fe51ba2d530706c90; exit=0; EXPECT=matched; output-sha256=b4939abf5c8fe7e4ef7ed057f4ad0d6be78c600a8e14ae429c63209f37663cd7; output-bytes=179; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G7k: positive control: a log where the plain copy kept the Mantis marker fails the in-game controls
  CHECK: node tools/gates/wp-016/check-session.mjs --log tests/gates/WP-016/fixtures/session-bad.user.log --part controls --must-flag
  EXPECT: SESSION CONTROL FLAGGED controls
  EVIDENCE: automatic-evidence=v1; definition-sha256=19f958746f9757773ccca2d4cb4952382a35f3fde136447fc8daf11fae069d96; exit=0; EXPECT=matched; output-sha256=e1ec6a6561d6093330e0aef1d4b70ed5404274fdabea993221454f259550e5f6; output-bytes=142; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G8: the answer recorder gives Yes on the good log (and on the paused-by-a-box log) and Yes/Partial/Partial/No on the no log, each equal to its committed fixture answer, and the rendered answers block equals the fixture page
  CHECK: node tools/gates/wp-016/record-answer.mjs --log tests/gates/WP-016/fixtures/session-good-cap.user.log --answer tests/gates/WP-016/fixtures/answer-good-cap.json --check && node tools/gates/wp-016/record-answer.mjs --log tests/gates/WP-016/fixtures/session-good.user.log --answer tests/gates/WP-016/fixtures/answer-good.json --check --doc-check --doc tests/gates/WP-016/fixtures/gate-results-good.md && node tools/gates/wp-016/record-answer.mjs --log tests/gates/WP-016/fixtures/session-no.user.log --answer tests/gates/WP-016/fixtures/answer-no.json --check
  EXPECT: ANSWER RECORDED Yes/Partial/Partial/No
  EVIDENCE: automatic-evidence=v1; definition-sha256=bafe35ff94d804fa34f306e046192449c773cc3bbedaa8e69f9594c46c74bc89; exit=0; EXPECT=matched; output-sha256=bfcd7f2fb2eb9d15dcd6e43070d145d3daf54a6f7a86c2946f955050512db032; output-bytes=103; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G8g: each gate's answer carries a reason and a branch: on the no log G-22 is No with the fallback branch
  CHECK: node tools/gates/wp-016/record-answer.mjs --log tests/gates/WP-016/fixtures/session-no.user.log --answer tests/gates/WP-016/fixtures/answer-no.json --check --gate G-22
  EXPECT: ANSWER RECORDED G-22=No
  EVIDENCE: automatic-evidence=v1; definition-sha256=3bd9540e11e10139b00d1f18262dd82e1cdeaeaaecc3330dda589326a5e2bde9; exit=0; EXPECT=matched; output-sha256=07762e1c2b692473694456d58e9d4c186fc382ed499b519ad4c8c83a101dbdfa; output-bytes=118; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G8c: positive control: no answer is recorded from an incomplete log
  CHECK: node tools/gates/wp-016/record-answer.mjs --log tests/gates/WP-016/fixtures/session-bad.user.log --answer tests/gates/WP-016/fixtures/answer-good.json --check --must-flag
  EXPECT: ANSWER CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=4c95d38f104f21b9a71be9a093131f8cc323f8e82c13692f4937c5c233d3db62; exit=0; EXPECT=matched; output-sha256=686f9007f447b1bf1d1fb58aef766d658e812a719e442be573633b570dbb5faf; output-bytes=160; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G8d: positive control: the real gate-results page (answers still pending) fails the doc check, so leaf-wp-016.2 B8 cannot pass before the session's answers are written into it
  CHECK: node tools/gates/wp-016/record-answer.mjs --log tests/gates/WP-016/fixtures/session-good.user.log --answer tests/gates/WP-016/fixtures/answer-good.json --check --doc-check --must-flag
  EXPECT: ANSWER CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=ce0ba326ea043eb842ddc4d34389584abb04ad965778f94ff27e2d09540d2555; exit=0; EXPECT=matched; output-sha256=cc3958c8723529e373bc00d009c8847bddadfb8009274e3aa082466483aeb5af; output-bytes=140; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G9: the bor runner's pure parts pass their unit tests (session arguments enable the test mod for the session only, compile never -release, the build stages and their evidence, redaction, the DONE pattern matches the harness)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tests/gates/WP-016/bor --min 5
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=022aac96bd4ace5162a60f386ee508283ae49b48b108484083dc01d10619485a; exit=0; EXPECT=matched; output-sha256=18a4804337615abf721329a2028061262651d74fe11acc8345b4c3bd01979e13; output-bytes=27; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G10: the bor evidence checker passes synthetic good evidence for every part and flags a stale or wrong copy of each, and its source hash equals the runner's
  CHECK: node tools/gates/wp-016/check-bor-evidence.mjs --self-test
  EXPECT: EVIDENCE SELF-TEST OK parts=6
  EVIDENCE: automatic-evidence=v1; definition-sha256=5c469c98acb24e9c3c615e2016b89429594155c70e3de851860a9ce80a247bfa; exit=0; EXPECT=matched; output-sha256=5e98242821fd12b27a1c88adecf31b7f74d8dfd52b3ea9519190017d6b5b3067; output-bytes=30; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G11: the bor run sheet names every leaf-wp-016.2 gate, every script it calls exists, the game session is the only PC-free part, the other parts are windowless, gate-check runs only through the redacting wrapper, and no command uses grep/tail/findstr or a bare python
  CHECK: node tools/gates/wp-016/check-runsheet.mjs
  EXPECT: RUNSHEET OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=08e56f41d6e9f0a1caf2d30c711f1f12a32b7a0f519dedcff965e9ef3d49f421; exit=0; EXPECT=matched; output-sha256=e931cb02cdf8cb4a49e84246a1969ae76d39b55ce31c877f34dfad30e49b63b8; output-bytes=33; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G11c: positive control: a run sheet with a gate missing, the session in Part A, a bare python, a direct gate-check and a missing script is flagged
  CHECK: node tools/gates/wp-016/check-runsheet.mjs --sheet tests/gates/WP-016/fixtures/bad-bor-run.md --must-flag
  EXPECT: RUNSHEET CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=ca752b3e9182e4cc9e16dd24d8f5b87957c0d5389e0aa2c312ba7ec418564bf3; exit=0; EXPECT=matched; output-sha256=fd9a5e8fdca168b731cc03925ffcb329921419b741a492331e8621e18ea9ef96; output-bytes=36; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G12: the draft ledger of leaf-wp-016.2 passes strict lint with no manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-016/leaf-wp-016.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=02d4cfd671175126c02a230bc91fb10b600cc7ea941ee3c38e92191270416352; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G13: the redacting gate-check wrapper the run sheet uses removes the Windows user folder and login name (its self-test, with its positive control)
  CHECK: node tools/gates/wp-200/redact-gate-check.mjs --self-test
  EXPECT: REDACT SELF-TEST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3cc3ac6c3f016d5cef2c3803bc9a18c295ce7342eb8397112d3a8973c4462968; exit=0; EXPECT=matched; output-sha256=a4940d1ac781db35761421e4dfbf92aaed5032e24f7f6079a2ac7a3ee85d775e; output-bytes=28; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G14: no file this leaf writes holds the banned word (D131), a user folder or an e-mail address, and none is a plugin or compiled script
  CHECK: node tools/gates/wp-016/check-hygiene.mjs
  EXPECT: HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=1722d3a316602929e81b38d551cc093b4ca1db729dcf110b722dc4738302e574; exit=0; EXPECT=matched; output-sha256=7182d299cc23ebd43c1c4db698d0df8cb2c4c5feb04d2bb0179b7173f3ad9b70; output-bytes=20; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G14c: positive control: temp files with the banned word, a .esp, a user folder and an e-mail address are all flagged
  CHECK: node tools/gates/wp-016/check-hygiene.mjs --control
  EXPECT: HYGIENE CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=06f308deb5397743e28848a782c7f89b7f8b6bfc8a1af78baa960109a0a277fc; exit=0; EXPECT=matched; output-sha256=d72c647bf445e0d65f863d1294d77692d3a39b7677e27fecc634b61a3cd54d34; output-bytes=24; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G15: the WP-016 block of the master plan equals the snapshot this ledger was written from
  CHECK: node tools/gates/wp-016/check-block.mjs
  EXPECT: BLOCK UNCHANGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=efed8751240ca97cfc9bc1b1665c72a21ded9ecb45f86de68e1c631da703f9a9; exit=0; EXPECT=matched; output-sha256=00d4202b8e1fe01ea8869e6c872a01f6d0b37b9c35df5033119570b209f9c5d5; output-bytes=24; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries

- [x] G15c: positive control: an edited block is flagged
  CHECK: node tools/gates/wp-016/check-block.mjs --snapshot tests/gates/WP-016/fixtures/block-edited.md --must-flag
  EXPECT: BLOCK CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=4a67658864cc5c773290a37df699848d5a27302ad101503043b635c7bf2a30f5; exit=0; EXPECT=matched; output-sha256=309df14ec04cf2613e28141284c0247064fe9dc8858e1a5f1dba6ce6339b8dcc; output-bytes=22; shell=/bin/sh; cwd=/root/w016; path=6eff2adb0c79/17 entries
