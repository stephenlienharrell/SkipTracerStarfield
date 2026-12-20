# Gates: leaf-wp-014.1 player capture transport (G-19) and hunter survival (G-59) (cloud: prototype records, prototype scripts, checkers with positive controls, bor runner, bor run sheet)

OWNS: tools/records/records.config.json, tools/gates/wp-014/**, tests/gates/WP-014/**, docs/parts/WP-014/**

Scope: the cloud half of WP-014: the FormID block 000F00-000FFF registered; a dev-only prototype plugin SkTr_Proto_WP014 as records-as-code with its own config and frozen lock (master Starfield.esm only, never committed as a binary, never in plugin/records); the lock owner script (stands in for SkTr_Core: one input layer, released on load when no capture is live and first by shutdown) and the test driver (Method A and B defeat hooks against four threats, the capture transport, the extra rows, G-59 hunter escapes, the yield question, save and load during the fade); the Node checkers that decide the records, the scripts, the session logs and the bor evidence, each negative check with a committed positive control; the bor runner (tests/gates/WP-014/bor/wp014_runs.py) and its tests; the bor run sheet docs/parts/WP-014/bor-run.md, the design page docs/parts/WP-014/capture-design.md (log lines, deviations, questions for Stephen), the pending results page, and the draft bor ledger tests/gates/WP-014/leaf-wp-014.2.md. The game result (which method, Yes/No/Partial per gate) comes only from the bor run.

WP-014 block (MASTER-PLAN, copied 2026-12-20; snapshot tests/gates/WP-014/wp-014-block.md):

> **WP-014 Gate G-19: player capture transport**
> - F/D: F-40 · D17, D99, D94
> - Depends: 006 · Runs: PC-CK, PC-G (B3)
> - Inputs (added 2026-12-09): `research/hunter-memory/00-synthesis.md` (capture and bleedout notes); CK `Actor.psc` (`SetGhost`, `SetNoBleedoutRecovery`, `OnEnterBleedout`), F-27's bleedout escape pattern; `plan/03` §8.5 (no `tgm` in defeat lines).
> - Outputs (added 2026-12-09, pre-build review H3): `tests/gates/WP-014/**` (ledger copy, evidence files, the prototype's SF1Edit text dump and hash under `proto/`), `tools/gates/wp-014/**`, `docs/parts/WP-014/gate-results.md` (merged into `docs/gate-results.md` by the orchestrator); throwaway plugin `SkTr_Proto_WP014.esm` on bor only, never committed (§1.1 rule 4).
> - Acceptance: during combat with 3 hostiles, at a health threshold the player is made immune, screen fades, gear moves to a container, player lands in a cell, hostiles are cleaned up, no death screen, works in a ship interior and on a planet; repeat 20 times without a stuck state. Fallback: player-chosen surrender prompt at low health.
> - Added 2026-12-09 (final audit P-22, P-24, VO-18; one gate each):
>   - two capture methods compared: the player alias Essential only during a live strike with the bleedout event, against a conditioned ability at a health threshold (a threshold cannot catch a one-hit kill); the result picks one (runnable on evidence files; manual: the orchestrator records the branch);
>   - extra rows for the chosen method: pilot seat on the ground and in space, mid-dialogue, a menu open, zero-g, with a companion and crew, killed by something that is not a hunter, quest items kept, save or quit during the fade; the control lock is one input layer owned by `SkTr_Core`, released on load when no capture is live and first by the shutdown routine (runnable on evidence files);
>   - **G-59 hunter survival** (gate text in `plan/01`): an alias-Essential named hunter enters bleedout, our handler fires and the hunter leaves before anything can kill it: 20 defeats give 20 escapes; 5 with explosives; 5 with a companion landing the last hit; fallback (changes what players see; needs Stephen's pre-approval, §1.2 N20(i)) a health-threshold exit with a short immune window (runnable on evidence files); WP-048 and WP-053 build on the branch through WP-026;
>   - can the player open dialogue with a just-yielded hunter while other hostiles are alive? Fallback: the Message-menu route of F-31 (runnable on evidence files).
>

(Register row: Runs "C + PC shell, PC-G"; the block says PC-CK, which the wave-2 brief replaces with the records generator: no Creation Kit step. The output "the prototype's SF1Edit text dump and hash under proto/" is replaced by the per-plan build hashes on bor and the cloud Mutagen read-back of G1: docs/parts/WP-014/capture-design.md "Stand-ins and deviations".)

Acceptance clause -> gate: "combat with 3 hostiles, at a health threshold the player is made immune, screen fades, gear moves to a container, player lands in a cell, hostiles are cleaned up, no death screen" -> G3 (H_IMMUNE, H_TRANSPORT, H_NO_KILL) and G4c (capture controls), bor B6; "works in a ship interior and on a planet" -> G4c, bor B6 and B13 (ship interior is save-bound); "repeat 20 times without a stuck state" -> G1 (Trials property), G4c, bor B6; two methods compared -> G3 (H_ALIAS_A, H_B_EVENT), G4c (methods controls), bor B5; extra rows -> G4c (rows, lock, rowsave controls), bor B7, B10, B13; control lock owned by SkTr_Core, released on load when no capture is live and first by shutdown -> G3 (H_LOCK_OWNER, H_LOCK_LOAD, H_LOCK_SHUTDOWN), bor B7, B10; G-59 20/5/5 -> G3 (H_HUNTER), G4c (survival controls), bor B8; yield question -> G1 (P_YIELD), G4c, bor B9. Brief items: FormID block -> G1 (P_BLOCK); masters and no overrides -> G1; aliases carry ALFG/VTCK -> G1; Papyrus rules and checker -> G2, G3 (H_ACTOR_VARS, H_DOC); no tgm, no kill, no AI toggles (plan/03 8.5) -> G3 (H_NO_KILL), G5 (every startup bat line is only coc or load); bor run sheet, ledger and redacted gate-check -> G6, G8, G8c, G9, G10; public repo hygiene and the banned word -> G11, G11c; no regression of the records generator and the main plugin -> G12, G13.

- [x] G0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-014.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=d307d5deb8ddd2c6258e80e44b258366c3bd13a34dbbd69c649bf4284413fb10; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G1: the prototype records as planned (frozen harness lock) and as built and read back in the cloud: every record in block 000F00-000FFF (registered in tools/records/records.config.json, no overlap), master Starfield.esm only, no vanilla override, both quests start-game enabled, seven aliases with PlayerEssential and Hunter Essential (QuestObject on QuestItem) in the vanilla ALFG/VTCK layout, script properties in name order equal to the scripts' declarations, the own-record IDs equal to the lock, the yield greeting conditioned on the yield global, and the brig marker and chest persistent
  CHECK: node tools/gates/wp-014/check-proto.mjs
  EXPECT: PROTO OK records=10 own=10 block=000F00-000FFF aliases=7 essential=PlayerEssential,Hunter readback=clean
  EVIDENCE: automatic-evidence=v1; definition-sha256=1bc433486a9a38cb894f228b11d7eb0cbad215b8fcb4db54160367a60bd7cda6; exit=0; EXPECT=matched; output-sha256=98b74c39bfe3ec71f905a463c1eda9b1dbe7026b0a999bab3dc5d5d3891587bb; output-bytes=105; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G1c: positive controls: each of the 14 committed one-line mutations of the prototype spec (fixtures/spec-controls.json: a quest not start-game, aliases without or with a wrong Essential or QuestObject flag, a missing alias, a renamed or undeclared property, own-record, core and explosion IDs off the lock or the dump, an unconditioned yield line, a chest not persistent) is flagged with its own code, a comment-only edit passes, and three edits of the real plan that no spec edit can reach (a second master, a FormID outside the block, properties out of order) are flagged
  CHECK: node tools/gates/wp-014/check-proto.mjs --controls
  EXPECT: PROTO CONTROLS OK clean=pass flagged=17/17
  EVIDENCE: automatic-evidence=v1; definition-sha256=0f8c0bfc855cdba028c6fa21254151cbf22afdc8b4f3b6980a65fbc6ef1e581f; exit=0; EXPECT=matched; output-sha256=1cd2a3b678c75d2f9a9aeeec4629f73fe64873a0384cb0d42c442fdf53f80265; output-bytes=553; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G2: both prototype scripts compile with the cloud Papyrus checker (Caprica against the vanilla sources)
  CHECK: node tools/papyrus-check/check.mjs tests/gates/WP-014/bor/harness/SkTr_Proto014.psc tests/gates/WP-014/bor/harness/SkTr_Proto014Core.psc
  EXPECT: PAPYRUS CHECK OK files=2
  EVIDENCE: automatic-evidence=v1; definition-sha256=4a723d5ef220505615e763bedbfb1e5c41e74f9a8077b260aa8bfd04872d95ad; exit=0; EXPECT=matched; output-sha256=a6646beedce0d70b3012399591261a914450abd57ff9a592365be708828ccb5f; output-bytes=137; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G3: the prototype scripts' static rules: one input layer created only by the lock owner, load releases it only when no capture is live, shutdown releases it first; the player is made ghost in the handler before the defeat is marked; Essential only while a trial is armed (A); B is the engine threshold event with no timer; the transport's order; the hunter leaves by a fade with no SetEssential call; no kill or god-mode call; no player text; every field the session checker reads is printed; no literal FormID; no script-level Actor variable; both logs written; doc comments under 4096 characters; every printed line kind documented in capture-design.md
  CHECK: node tools/gates/wp-014/check-harness.mjs
  EXPECT: HARNESS STATIC OK rules=16 reads=67
  EVIDENCE: automatic-evidence=v1; definition-sha256=cc2aad84f850dad46dd116f70008f9f2731b7c70059cf2d11c4551db8b4a1942; exit=0; EXPECT=matched; output-sha256=f467341f73d697b594f746b256459a5d996029b41b7162114eca414a4cd64380; output-bytes=36; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G3c: positive controls: each of the 31 committed script edits of fixtures/harness-controls.json (a second layer, a driver layer, no load registration, a load that always or never releases, the lock released last at shutdown, ghost after the defeat mark, a timer, a Kill call, an undocumented line kind, and the rest) is flagged with its code, and a comment-only edit passes
  CHECK: node tools/gates/wp-014/check-harness.mjs --controls
  EXPECT: HARNESS CONTROLS OK clean=pass flagged=31/31
  EVIDENCE: automatic-evidence=v1; definition-sha256=ba6c4e741476b3d3a2a818a4fffd8d8a7cc67ef133e2769f93eef24f0dfb2f5d; exit=0; EXPECT=matched; output-sha256=6218e8a6f1ab9641f67ab5821763ec286a4e9e8036cadf818da5b5c0b3c62139; output-bytes=878; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G4: the committed good session fixtures are exactly what make-fixtures.mjs generates (eleven sessions in the shape the scripts print)
  CHECK: node tools/gates/wp-014/make-fixtures.mjs --check
  EXPECT: FIXTURES FRESH sessions=11
  EVIDENCE: automatic-evidence=v1; definition-sha256=d8eb21242a980d7bd064866a9d4678c95fb055e3033eb72bb7e7995267d9b832; exit=0; EXPECT=matched; output-sha256=86ba541c47af7e0042c6a853effb44c9a26e468e66e2bc5a126dbfb70e1f967f; output-bytes=27; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G4c: the session checker passes the good fixtures (method A chosen, 20/20 and 5/5 captures, rows, 20/5/5 escapes, yield answered, lock released on load and the fade capture finished) and flags each of the 37 committed log mutations of fixtures/session-controls.json (a death, a missed one-shot, a capture without ghost or fade, hostiles left, gear not in the chest, a stuck lock, a hunter killed, a hunter left standing in bleedout, a stale lock after load, and the rest); rowsave fails without its sessions
  CHECK: node tools/gates/wp-014/check-session.mjs --controls
  EXPECT: SESSION CONTROLS OK good=pass flagged=37/37 rowsave=needs-sessions
  EVIDENCE: automatic-evidence=v1; definition-sha256=0eda198757c1594dff2f7f464e2f4fc29ecc9f866560922e1e64c2e04d38c97b; exit=0; EXPECT=matched; output-sha256=cb2d7556f626009ecc11e1b6266d02283cb65f6e0e22eb08752e9e6ea9db1fb2; output-bytes=13543; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G5: the bor runner's Python tests pass (plan copies differ only in Plan, Method, Trials and RowTag; 18 variants; plan.json records the copy's hash; redaction of the user folder; the bat lines per plan, only coc or load)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tests/gates/WP-014/bor --min 13
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=0f24de3473cc92612a7fd66327443b824bdee163e4728598df39ab0e9ea9b456; exit=0; EXPECT=matched; output-sha256=0fe6cc3cc96369f57dc60431b6cfd8a87930a74f2e05ac7b586bba3d31bb1280; output-bytes=27; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G6: the bor evidence checker passes a complete good evidence fixture (build of 18 plans, compile, deploy, eleven sessions, saves) and flags each of its 13 committed mutations
  CHECK: node tools/gates/wp-014/check-bor-evidence.mjs --controls
  EXPECT: BOR EVIDENCE CONTROLS OK good=pass flagged=13/13
  EVIDENCE: automatic-evidence=v1; definition-sha256=32518802d658d2e2460c497e2f5573796fec693d4f080ff8516537fdf0b08ddb; exit=0; EXPECT=matched; output-sha256=7196438883bfdb16feac8465f74065dc83422307dd01de6278f42d5952eb01c0; output-bytes=358; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G7: the results page renders every part from the good fixtures (rowsave pending) and the committed page is fresh against the empty bor evidence folder
  CHECK: node tools/gates/wp-014/write-results.mjs --selftest && node tools/gates/wp-014/write-results.mjs --check
  EXPECT: RESULTS FRESH
  EVIDENCE: automatic-evidence=v1; definition-sha256=49e6da7dc637a526ad567ebad672871c82c84e5e4663b8a0ed78494e0703d62e; exit=0; EXPECT=matched; output-sha256=d8f8a9179ec08dbb2347f6e461c6a42ab7a9bce14995621691c4ed93e922368a; output-bytes=42; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G8: the bor run sheet names every gate of leaf-wp-014.2, every script and runner command it uses exists, the chain is complete, every game session is under PC-free Part B or later Part D, Parts A and C are windowless, and gate-check runs only through the redacting wrapper
  CHECK: node tools/gates/wp-014/check-runsheet.mjs
  EXPECT: RUNSHEET OK gates=14
  EVIDENCE: automatic-evidence=v1; definition-sha256=c9130f603d90b4671cfd9694f44a99a0babef50f881c0eaf2a6f0cfe09df82ec; exit=0; EXPECT=matched; output-sha256=af10fd751e85c690f8cbd23dc0df4feee04e46a53078af9db2a50ddc3d3323b6; output-bytes=45; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G8c: positive control: a sheet with a game session in windowless Part A and gate B13 unnamed is flagged
  CHECK: node tools/gates/wp-014/check-runsheet.mjs --sheet tests/gates/WP-014/fixtures/bad-bor-run.md --must-flag
  EXPECT: RUNSHEET CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=51a80eadfa1426856613b3bc15bb6b31be249523a8a67f5aa14b5064b8bc4629; exit=0; EXPECT=matched; output-sha256=6761e72697ff6526b28cf3fcc32dbc9de18ff0367e8263aec0ea1c936d1701d6; output-bytes=36; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G9: the draft bor ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-014/leaf-wp-014.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=95b0e9445922794b4e467a7a3d85ab813604a925c00ff2948e4d54d1577be555; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G10: the redacting gate-check wrapper the sheet uses passes its self-test (with its positive control)
  CHECK: node tools/gates/wp-200/redact-gate-check.mjs --self-test
  EXPECT: REDACT SELF-TEST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3cc3ac6c3f016d5cef2c3803bc9a18c295ce7342eb8397112d3a8973c4462968; exit=0; EXPECT=matched; output-sha256=a4940d1ac781db35761421e4dfbf92aaed5032e24f7f6079a2ac7a3ee85d775e; output-bytes=28; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G11: every file this leaf owns holds no Windows user folder, e-mail, Steam ID, banned word or binary, and no plugin or compiled script is in the tree
  CHECK: node tools/gates/wp-014/check-hygiene.mjs
  EXPECT: HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=d8b7b7ab5fea1341baec6bdc07497560df7b870c9529518222f430b47bb73c71; exit=0; EXPECT=matched; output-sha256=28863ad0500f024f93511dfea7b00d26f1eb04f9580d1e5f7698f36652cbe625; output-bytes=20; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G11c: positive control: the four planted findings (a user folder, an e-mail, a Steam ID, the banned word) are each flagged
  CHECK: node tools/gates/wp-014/check-hygiene.mjs --control
  EXPECT: HYGIENE CONTROL FLAGGED 4/4
  EVIDENCE: automatic-evidence=v1; definition-sha256=6aac6a5f81f20cdffb114b4cec2d67458bce1c93cd35298f6e6c2827e24c3e18; exit=0; EXPECT=matched; output-sha256=0eddf25551c2b913b82662970d4898772873e1a2a4cf32b99eae1f759f046953; output-bytes=28; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G12: regression: the records generator's Python tests still pass with no skips after the block was added to records.config.json
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tools/records/tests --min 150
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ade88fd4ddd46828596f3a727824866fbd4f0869d72862eb1718419e2855e3cb; exit=0; EXPECT=matched; output-sha256=da3d288ac98bc7b6f0cc7c9b049dfb92d2c1af01b434d6bb7b429eae1b3daa93; output-bytes=28; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries

- [x] G13: regression: the main plugin still plans with its frozen lock unchanged (no record of this leaf in plugin/records)
  CHECK: python3 tools/records/sktr_records.py plan --frozen --no-lock-write --out tools/records/out/wp014-main-plan.json
  EXPECT: lockChanged=false
  EVIDENCE: automatic-evidence=v1; definition-sha256=57755d4b22ff85c8c48c010b1b8692e925003a19e7813bd8dad457d18e56e930; exit=0; EXPECT=matched; output-sha256=6d02db02523542c428dbda31f8221b2749f88583c2cb89a8e768f5c7c5d4b274; output-bytes=198; shell=/bin/sh; cwd=/home/user/w014; path=6eff2adb0c79/17 entries
