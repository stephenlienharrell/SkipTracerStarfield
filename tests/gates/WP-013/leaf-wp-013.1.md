# Gates: leaf-wp-013.1 crime gold and events (cloud: signatures, probe plugin and scripts, session checkers, bor run sheet)

OWNS: tools/gates/wp-013/**, tests/gates/WP-013/**, docs/parts/WP-013/**, tools/records/records.config.json (the WP-013 block entry only)

Scope: confirm in the pinned vanilla Papyrus sources the signatures of the crime-gold calls and of every event the director would wake on; write the throwaway test plugin SkTr_Proto_WP013 (records generator, own config and lock in block 000E00-000EFF, two globals and two quests: the event probe with one home-ship alias, and the driver of the scripted sessions) and its two scripts (checked with tools/papyrus-check); the checkers that decide the bor sessions from the probe's user logs, with synthesized good, bad and partial session folders as positive controls; the answer recorder; the bor runner and its unit tests; the bor run sheet docs/parts/WP-013/bor-run.md and the draft ledger tests/gates/WP-013/leaf-wp-013.2.md. Nothing here runs the game; every in-game fact is leaf-wp-013.2.

WP-013 block (MASTER-PLAN; snapshot tests/gates/WP-013/wp-013-block.md): Gate G-12, crime gold and events. Acceptance: signatures confirmed for GetCrimeGold/ModCrimeGold/SetCrimeGold, OnStoryCrimeGold, OnStoryKillActor or player OnKill, OnPlayerLoadGame, OnShipGravJump, OnShipLanding, OnShipDock, OnLocationChange; each fires in a test. Fallback: timer polling of crime gold; kill tracking by SM Kill Actor only.

Acceptance clause -> gate: signatures confirmed -> G1, G1c (read in the pinned vanilla sources; OnStoryCrimeGold and OnStoryKillActor are confirmed as signatures but need a Story Manager node the generator cannot write -> G2, so the probe uses the player's OnPlayerCrimeGold and OnKill instead, and the in-game check is leaf-wp-013.2 B13); each fires in a test -> the probe and driver G3-G8, the checkers G9-G21 with positive controls G9c-G20c, the bor run leaf-wp-013.2 B5-B20; jump/landing/dock through one home-ship alias after buy, capture and switch back -> G4 (static), G19, G19c; game-time change of a 1-hour wait in two places -> G14, G14c, and the 24-hour timer -> G15, G15c; each event 20 times with misses and duplicates -> G12, G13, G16, G21 with G12c, G13c, G16c, grav-jump states -> G17, G17c; no single trigger the only source and the muted timer fallback -> G18, G18c, G9, G9c; Crimson Fleet ship priced once -> G20, G20c; no vanilla override -> G7, G7c; gate answer and fallback recorded -> G22, G22n, G22p. Brief items: Papyrus check -> G3; bor run sheet and draft ledger -> G24, G24c, G25; bor evidence decided by checkers -> G23, G23c; redacting gate-check wrapper -> G26; banned word, no binaries -> G27, G27c; FormID block registered -> G28.

- [x] G0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-013.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=aa0c1158e06f30b81c4ffefb3bf154a2692f10cd1e51d12aafc35b2091e57721; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G1: WP-013 acceptance: every signature (crime gold get/mod/set on Faction and Actor, OnStoryCrimeGold, OnStoryKillActor, the player's OnKill and OnPlayerCrimeGold, OnPlayerLoadGame, OnShipGravJump, OnShipLanding, OnShipDock and the other ship events, OnLocationChange, the teleport/wait registrations, timers, PassTime) is found exactly once in the pinned vanilla sources as written in the checker, and the committed signature table is current
  CHECK: node tools/gates/wp-013/check-signatures.mjs && node tools/gates/wp-013/check-signatures.mjs --check-evidence
  EXPECT: SIGNATURES
  EVIDENCE: automatic-evidence=v1; definition-sha256=e5760476839bdf6193bbc6a28fcf94bae51cadf0b6461a28d7d6abba7cdde2c9; exit=0; EXPECT=matched; output-sha256=89fd9f173b3a2b43aedb994eb7072f5c4b92107424b533526f4859c6f2a2459d; output-bytes=68; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G1c: positive control: copies of Faction.psc and SpaceshipReference.psc with ModCrimeGold's default removed and an extra OnShipGravJump parameter are flagged for exactly those two
  CHECK: node tools/gates/wp-013/check-signatures.mjs --control
  EXPECT: SIGNATURE CONTROL FLAGGED crime-mod,ev-gravjump
  EVIDENCE: automatic-evidence=v1; definition-sha256=dfd00db450c0b30b16db565bb2370d30048c63a5818793cdd20bd0e7b01d8d13; exit=0; EXPECT=matched; output-sha256=c87d4e8d5fefa4cafdfb2ba835f94d438e87c7a3c7afee9159f5333729cfca85; output-bytes=486; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G2: the records generator cannot write a Story Manager node (it is listed unsupported and its probe is rejected), so OnStoryCrimeGold and OnStoryKillActor cannot be tested without the CK; the probe uses the player's events instead
  CHECK: node tools/gates/wp-141/records/check-unsupported.mjs && node -e "const u=require('./tools/records/schema/unsupported.json');const s=u.items.find((i)=>i.id==='story-manager');if(!s)process.exit(1);console.log('STORY MANAGER UNSUPPORTED route='+s.route.split(';')[0])"
  EXPECT: STORY MANAGER UNSUPPORTED
  EVIDENCE: automatic-evidence=v1; definition-sha256=3a40559469282384feb4b43deb0d16246b971432f586ba942093ff75d0468cb9; exit=0; EXPECT=matched; output-sha256=a7d9e6dbe63dfcd5fb6d5fd939699e9d52b12fa8bce44f47ef5ad1667afa7328; output-bytes=83; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G3: the cloud Papyrus checker passes the probe and the driver
  CHECK: node tools/papyrus-check/check.mjs tests/gates/WP-013/bor/proto/SkTr_Proto013_Probe.psc tests/gates/WP-013/bor/proto/SkTr_Proto013_Driver.psc
  EXPECT: PAPYRUS CHECK OK files=2
  EVIDENCE: automatic-evidence=v1; definition-sha256=b764a7dc85ca9952fb77df70ef41e175641f957aa57ba321450c6e91978ccf0c; exit=0; EXPECT=matched; output-sha256=d93e529a60e5e65cfc509408873776acd5d9c1d1d7dca6a5c61f9f81f1153feb; output-bytes=142; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G4: the spec, the lock, the scripts and the run sheet agree: masters, block, start-game-enabled quests, vanilla FormKeys cited, every property declared with its type, every event registered and handled through one wake entry with one debounce timer, the mute flag bypassed only by the timer, the fallback re-armed, the home-ship alias re-pointed on OnHomeShipSet and on load with the old ship unregistered, the console helpers' FormID equal to the lock, the 17 trial kinds in the checker and the sheet, no Notification or MessageBox, no literal PASS or FAIL
  CHECK: node tools/gates/wp-013/check-harness.mjs
  EXPECT: HARNESS STATIC OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=431411d2583ba2c11dcaed9e0ad4ce17d7bdda174f358388c5069e00ebd9179a; exit=0; EXPECT=matched; output-sha256=52bff6128798535b7de61e83741023e4521fb7d7d8bd16b64b07cc7ab2a58450; output-bytes=29; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G4c: positive control: copies with the dock registration removed, a wrong console FormID and a second debounce timer are flagged for all three
  CHECK: node tools/gates/wp-013/check-harness.mjs --control
  EXPECT: HARNESS CONTROL FLAGGED dock-registration console-formid debounce
  EVIDENCE: automatic-evidence=v1; definition-sha256=9f58301cfee6ea4c52540015f0ecfb47b4e4f76124a079033b21ca237543a0a1; exit=0; EXPECT=matched; output-sha256=cc21ba7b29dd6f00b646334d4cff70a16203d1154ef84cc31281f4a2372a76f2; output-bytes=243; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G5: the committed session fixtures are exactly what the fixture writer makes
  CHECK: node tools/gates/wp-013/fixtures.mjs --check
  EXPECT: FIXTURES CURRENT files=75
  EVIDENCE: automatic-evidence=v1; definition-sha256=1d4c4419038b83930304a5ed2c1f89c4f2890391174489079101423fa0b13f77; exit=0; EXPECT=matched; output-sha256=6f36b1eb4673aed81c575e76e8d72b36f18419892b9414cdb6764879dbec1198; output-bytes=26; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G6: the test plugin's spec plans with the frozen lock (no FormID would change), every record inside 000E00-000EFF
  CHECK: python3 tools/records/sktr_records.py --config tests/gates/WP-013/bor/proto/records.config.json plan --frozen --out tools/records/out/proto013/plan.json
  EXPECT: lockChanged=false
  EVIDENCE: automatic-evidence=v1; definition-sha256=1e778fb25859bf0b8b05de4cafc2571708d3b075cd8ba470ebba5adbdf6ae73e; exit=0; EXPECT=matched; output-sha256=a0179d9225736f9da5dcd95645f5435c6eda7d2884d0b82d22d80931894c50ec; output-bytes=75; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G7: the test plugin builds (Mutagen, .NET) with masters Starfield.esm only, overrides no vanilla record, writes the home-ship alias in the vanilla layout, and equals the recorded hash and read-back dump
  CHECK: node tools/gates/wp-013/check-proto-build.mjs
  EXPECT: PROTO BUILD OK sha256=30c3141d5e61 records=4 overrides=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=b6a37734163f1c1a35bc7d699c271e4978a93a9c1ade5644bf0df82cb74f777d; exit=0; EXPECT=matched; output-sha256=f5f57c97093b20cf62d1e2f430dd742ec93725908448ba4e5665dfd90404cf79; output-bytes=57; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G7c: positive control: an override of a master record is refused by the header check, and a changed property changes the hash
  CHECK: node tools/gates/wp-013/check-proto-build.mjs --control
  EXPECT: PROTO CONTROL FLAGGED override hash
  EVIDENCE: automatic-evidence=v1; definition-sha256=037060d147598bb2644a09bde986629e215060d4426b7d6d115525dbd609932e; exit=0; EXPECT=matched; output-sha256=ba92a9dcd63b3b42cac6dac6fb30f5a8074925e16cd43a989ff9a174c259d0ec; output-bytes=120; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G8: the bor runner's pure parts pass their unit tests (variants differ only in the session properties, compile never -release, the DONE pattern matches the driver, the session chain, redaction)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tests/gates/WP-013/bor --min 10
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=f4074656057fb2a90109b8399a5b1f2b074e6588dcdf9197efc7f17dab120091; exit=0; EXPECT=matched; output-sha256=18a4804337615abf721329a2028061262651d74fe11acc8345b4c3bd01979e13; output-bytes=27; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G9: on the good sessions the api part passes: crime gold moves as the signatures say on two factions, four kill events, two price adds, only the timer wakes while muted and first within the period
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --part api
  EXPECT: API FACTS OK crime=2 kills=4 priceAdds=2 mute=timer-only
  EVIDENCE: automatic-evidence=v1; definition-sha256=e64b6369ce4d221a2e969dff882a01e1f0a9ebebb2c60f9a133c2371520c8e77; exit=0; EXPECT=matched; output-sha256=040c0910b344bd21a10df6cd86cd4f9aee4a31d20c2753282924ec442504141b; output-bytes=88; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G9c: positive control: the bad sessions (an event wake while muted, a price added twice) are flagged
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-bad --part api --must-flag
  EXPECT: API CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=98d96a72efdb718973413d5f949482b2c6997d9767ab9ffe1eb962c4781d786f; exit=0; EXPECT=matched; output-sha256=909a0f67a3dc55d31a49ba15e2465aa5ece164926c0ecd508d3883e04e7241fb; output-bytes=248; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G10: on the good sessions every acceptance event fired (grav jump state 2, landing, dock, location change, load, kill)
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --part fired
  EXPECT: EVENTS FIRED gravjump=
  EVIDENCE: automatic-evidence=v1; definition-sha256=3f1a672e39cd2f3baa10b053f474ead6491a88df05ec3d9e29385e018fa207d8; exit=0; EXPECT=matched; output-sha256=19a87eb91d2057e5fd6df26831c133a30106ebd1302316de235fec216d3c335b; output-bytes=67; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G10c: positive control: the api and one load session alone (no travel) are flagged
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --only api,load01 --part fired --must-flag
  EXPECT: FIRED CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=6ef2a610aba88c5ed0c6daf29a7137e31d03379a24e78310a77545e22c0db824; exit=0; EXPECT=matched; output-sha256=a9ea7c451ed3b5494794d6a7783be0c755ad9a5935fd04d7625cc378207931a3; output-bytes=357; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G11: on the good sessions OnPlayerCrimeGold fired
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --part crime-event
  EXPECT: CRIME EVENT FIRED
  EVIDENCE: automatic-evidence=v1; definition-sha256=d5ded92c5576462a9bc078034644fa2ed222871bf4694e394700e1213aeb6219; exit=0; EXPECT=matched; output-sha256=f7c0057703726de1de094322e8a112dfd0c5fef1d8ffe413bec4dadcefc261b4; output-bytes=22; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G11c: positive control: sessions without a crime are flagged
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --only waitna,ft --part crime-event --must-flag
  EXPECT: CRIME-EVENT CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=2ad6935c999531d21ff9d6da3c9c0c0439690af64d91c44520b88cfe7e6d92f5; exit=0; EXPECT=matched; output-sha256=2687904690cc2ba2675e88e04648b44c8fb37fbcfbec0061f99ef3127dd522cc; output-bytes=214; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G12: 20 load sessions are recorded with misses and duplicates counted
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --part load
  EXPECT: LOAD TRIALS RECORDED n=20
  EVIDENCE: automatic-evidence=v1; definition-sha256=42f862c1419f6889ce631cd21c6ee9981ec53481f158f584f015f2384e81980d; exit=0; EXPECT=matched; output-sha256=1e56be9ed3304c8cc9acabd45be35d26c462cd0a7df9b7d7fc00199df933105c; output-bytes=39; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G12c: positive control: asking for 21 load trials is flagged
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --part load --min 21 --must-flag
  EXPECT: LOAD CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=77182c3e42639fbad47eb6ab336cb31a30b80b2dce539a30891b6390679409d1; exit=0; EXPECT=matched; output-sha256=8a249908c0aea65984d439715ff4dfc6023522a13ef9569cbf7b111c9037a45f; output-bytes=85; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G13: 20 fast travels to the landed ship and 20 back are recorded
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --part ft
  EXPECT: FT TRIALS RECORDED n=20+20
  EVIDENCE: automatic-evidence=v1; definition-sha256=bbf21abe207043137b8a58488e6e9bbd929961b5482c3019fcfb7794401392c3; exit=0; EXPECT=matched; output-sha256=029ef6f64e0fb9820770e3f1185cff7e1890eba169c1f4641e1b406dbd3cab05; output-bytes=40; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G13c: positive control: asking for 21 fast-travel laps is flagged
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --part ft --min 21 --must-flag
  EXPECT: FT CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=1223cedda80ad19e5a67e4f2af49e6c3007fe5557ff05782b9da05bac7890f12; exit=0; EXPECT=matched; output-sha256=b2749365067af2fdaf52a464f5129e0d9ed5518832cdc4a7f99c894f4c4c7c26; output-bytes=126; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G14: the 1-hour wait's game-time change is logged at both places
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --part wait
  EXPECT: WAIT RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=64e3c0e512d90dbed802c07d9972f979503155ebfea207c1161aee8ec48643be; exit=0; EXPECT=matched; output-sha256=999b988f3477da258ab2778c1edbeb776e72a110a736ea66530671153c6afe8b; output-bytes=60; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G14c: positive control: one wait place alone is flagged
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --only waitna --part wait --must-flag
  EXPECT: WAIT CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=8dcc1a7eb793aa326217a47779d89c679dfe4bdc3a43883a8711c1e5f5e2b009; exit=0; EXPECT=matched; output-sha256=4751e10451e26e943cf9cdb28285f057c1a973d8a029ff887b021261b07e5e82; output-bytes=71; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G15: the 24-hour game-time timer fires once at both places
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --part timer24
  EXPECT: TIMER24 ONCE places=2
  EVIDENCE: automatic-evidence=v1; definition-sha256=654e3f95c6243c5359e6055567676076e1321ea935ebd3ccae2e7583c0db869c; exit=0; EXPECT=matched; output-sha256=37235322c4a983857e95c788eb3e3c2a7b645da5614345136dc7724e4d0c24a1; output-bytes=22; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G15c: positive control: a timer that fires twice is flagged
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-bad --part timer24 --must-flag
  EXPECT: TIMER24 CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=12e09d205a3468f99a75f1d7dbcaae192d51116e7df91fb9b328f9d36beeecb3; exit=0; EXPECT=matched; output-sha256=378dcd03ea8e5198a2480701dfb01605fea7753cb483f71538e16f7615eec8f4; output-bytes=174; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G16: every kind has its trials (20 per travel kind, 1 for the one-off kinds)
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --part counts
  EXPECT: TRIAL COUNTS OK kinds=17 min=20
  EVIDENCE: automatic-evidence=v1; definition-sha256=221e54d18bf849cd1e3e4e875211396fb9f7fbe6a9319c9471b037c104dacc77; exit=0; EXPECT=matched; output-sha256=495a9f8299b3d52bf5afcb539fe692ade898b1d5aaeb073f020f06808ec928fd; output-bytes=32; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G16c: positive control: asking for 21 per kind is flagged
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --part counts --min 21 --must-flag
  EXPECT: COUNTS CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=5396e679467210ee4acc3c1f7c653a3c03c33a21d66b506d600211b8d3b1bfc6; exit=0; EXPECT=matched; output-sha256=398425d739edabfb7a7259e64d630c773c457c1b9d368068bff7f6cfbe382a99; output-bytes=356; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G17: every grav-jump arrival logged states 0, 1 and 2 once each
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --part gravstates
  EXPECT: GRAVJUMP STATES OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=aa4c9559688a26b65ae4ac2aca76da21b509d0786179483e808c0d3081a741dc; exit=0; EXPECT=matched; output-sha256=c092bff4b8c372cf25b630d652d11f8a68bb10012d890cc6c825071fb9db02bc; output-bytes=41; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G17c: positive control: a jump missing state 1 is flagged
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-bad --part gravstates --must-flag
  EXPECT: GRAVSTATES CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=2f1eff9de32d1d243736acab02a6c39ef7656ae8c56730898472c2862733d51e; exit=0; EXPECT=matched; output-sha256=adeaa0cc9a440c84607d192cd51227df0d1a6ce13b9ea2a22692158a737d07ed; output-bytes=155; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G18: no travel kind is woken by one trigger type alone
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --part sources
  EXPECT: NO SINGLE SOURCE kinds=12
  EVIDENCE: automatic-evidence=v1; definition-sha256=6c3d2220171a7dd394d6718507574d1828d40df44859a38d6e8fea6eff0b6137; exit=0; EXPECT=matched; output-sha256=d5b64378238bdcf33f26189ebd5c409fb2cee003c0bfe536869a3e0724cbc3b1; output-bytes=26; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G18c: positive control: a Cydonia walk without a location change (one source left) is flagged
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-bad --part sources --must-flag
  EXPECT: SOURCES CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=53f101dee4b10f0f30d90662172f950dce23f0b1abfae5b37837ba708695d7d4; exit=0; EXPECT=matched; output-sha256=3103864cd53c81f57ae1d36e5152eaa1e78782b452dc8df051d3dd8b9840bddb; output-bytes=112; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G19: after buy, capture and switch back the alias is re-pointed and jump, landing and dock arrive from the new home ship
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --part cases
  EXPECT: HOME SHIP CASES OK buy capture switchback
  EVIDENCE: automatic-evidence=v1; definition-sha256=80b2edfb78f99bba130cfaea510bc559e20f2747dc509aad1a6ca29f6e455d53; exit=0; EXPECT=matched; output-sha256=c7b240dcd37e4c85ea0fc8412151fcec8499738681412767f565132e88b77c8c; output-bytes=42; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G19c: positive control: a landing from the old ship after switching back is flagged
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-bad --part cases --must-flag
  EXPECT: CASES CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=a0fa77a6928cb00f21c31381786675cafd0c2b58ef6c973d6a5318ab406135e1; exit=0; EXPECT=matched; output-sha256=263e9bf6a0a5c27d702e3c3e28a9515b1a4020c0519ca030c17c6b07f37be3a8; output-bytes=198; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G20: a Crimson Fleet ship kill is priced once
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --part fleetkill
  EXPECT: FLEET KILL PRICED ONCE
  EVIDENCE: automatic-evidence=v1; definition-sha256=1678f39a978ed6156ff0d87bfe1f1f463c61a1542aea24279305598b5c460cb4; exit=0; EXPECT=matched; output-sha256=edb46596791a6f72d7bd2165d3fd4583cf2be06cfb416279fb3fa63e8ccf581e; output-bytes=41; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G20c: positive control: a fleet kill priced twice is flagged
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-bad --part fleetkill --must-flag
  EXPECT: FLEETKILL CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=4993851118e12d48d070046d31366b40d7032872d0e6a588a88b007da5870f25; exit=0; EXPECT=matched; output-sha256=13bb6e771354efe04dcfcc3816ee9bf289bb7243ede9edab008e297c7bf09486; output-bytes=102; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G21: the per-kind report (n, misses, duplicates, wake reasons) is written from the good sessions
  CHECK: node tools/gates/wp-013/check-session.mjs --dir tests/gates/WP-013/fixtures/sessions-good --part report --out tools/records/out/proto013/session-report.md
  EXPECT: REPORT WRITTEN kinds=18 sessions=25
  EVIDENCE: automatic-evidence=v1; definition-sha256=92f8eab6a798f6c5cd30babc774cdddf1c532e0831340a293717d49d2d76d373; exit=0; EXPECT=matched; output-sha256=107610b64679ef9a70044e79d62a8051cc9d91fafae035fb9597d42d7371a206; output-bytes=36; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G22: the answer recorder gives Yes on the good sessions, equal to its committed fixture answer
  CHECK: node tools/gates/wp-013/record-answer.mjs --dir tests/gates/WP-013/fixtures/sessions-good --answer tests/gates/WP-013/fixtures/answer-good.json --check
  EXPECT: ANSWER RECORDED Yes failed=none
  EVIDENCE: automatic-evidence=v1; definition-sha256=836096eac80de656994f1242006feb3757d6951deac697282ce7408b3c094ba8; exit=0; EXPECT=matched; output-sha256=e527078dc79053a2d15f9041bb8b3becae7800c642550df52330235034d5109d; output-bytes=32; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G22n: the recorder gives No (core part api failed, the plan's fallback) on the bad sessions
  CHECK: node tools/gates/wp-013/record-answer.mjs --dir tests/gates/WP-013/fixtures/sessions-bad --answer tests/gates/WP-013/fixtures/answer-bad.json --check
  EXPECT: ANSWER RECORDED No failed=api,
  EVIDENCE: automatic-evidence=v1; definition-sha256=b9bc06623803edcff762b4d27e16e08f176b8a7178f9ad93937e41b381b78743; exit=0; EXPECT=matched; output-sha256=ce6782d5425aad8632c11e2bb90372892f4d9ee5fecfc236de5095fb1a7b0960; output-bytes=73; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G22p: the recorder gives Partial with the failed part named on the partial sessions
  CHECK: node tools/gates/wp-013/record-answer.mjs --dir tests/gates/WP-013/fixtures/sessions-partial --answer tests/gates/WP-013/fixtures/answer-partial.json --check
  EXPECT: ANSWER RECORDED Partial failed=sources
  EVIDENCE: automatic-evidence=v1; definition-sha256=827a9327501068e4453a0f296f3df567992e89f2f1e312d7234c24a48853578a; exit=0; EXPECT=matched; output-sha256=cfa7060a796993069dc8713c34128c4520db649818a64db5b54246a378ff156e; output-bytes=39; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G23: the bor evidence checkers pass good evidence fixtures (variants with the cloud hash, compile without -release, deploy, runs)
  CHECK: for p in variants compile deploy runs; do node tools/gates/wp-013/check-bor-evidence.mjs --$p --dir tests/gates/WP-013/fixtures/bor-good || exit 1; done
  EXPECT: RUNS EVIDENCE OK sessions=24
  EVIDENCE: automatic-evidence=v1; definition-sha256=2f6fbf5f9e186503a5e696857eb9bd6031898d22bd7d33cf6593ebbd3dccedf8; exit=0; EXPECT=matched; output-sha256=9add6f092ff2a6fa7d727f6c88387cd5f93ad54a333179a3b597ae2aef62e7c7; output-bytes=112; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G23c: positive control: bad evidence fixtures are flagged by each of the four checks (wrong hash, -release, missing .pex, a failed session)
  CHECK: for p in variants compile deploy runs; do node tools/gates/wp-013/check-bor-evidence.mjs --$p --dir tests/gates/WP-013/fixtures/bor-bad --must-flag || exit 1; done
  EXPECT: BOR EVIDENCE CONTROL FLAGGED session load05
  EVIDENCE: automatic-evidence=v1; definition-sha256=2b6f33b3a268754f97802d8f2e22a0389b90ae54b8767b6b61dca24201a900f6; exit=0; EXPECT=matched; output-sha256=a9e0f5e8b35b602834a84c6933b1e14776e54d51d5c49bf5e8eca45e054aeef7; output-bytes=295; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G24: the bor run sheet names every leaf-wp-013.2 gate, every script it calls exists, game sessions only in the PC-free parts, the other parts windowless, computer use only in Part D, gate-check only through the redacting wrapper, no grep/tail/findstr or bare python
  CHECK: node tools/gates/wp-013/check-runsheet.mjs
  EXPECT: RUNSHEET OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=8647c47a4f0f453a860f8a0d4ab3abed389d81a1031bb558594e1b25685974d8; exit=0; EXPECT=matched; output-sha256=ff4b3c4f721d9050482a4945870fb3df5b0be9e6f96a5ab7601c459d14623be3; output-bytes=33; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G24c: positive control: a sheet with a findstr pipe, a direct gate-check and a session in Part C is flagged
  CHECK: node tools/gates/wp-013/check-runsheet.mjs --control
  EXPECT: RUNSHEET CONTROL FLAGGED findstr gate-check session-in-C
  EVIDENCE: automatic-evidence=v1; definition-sha256=06042f0d8954bc9e421e1d3bbfb9c6981dcaf1b9667433fdd694c5ec8b062dc1; exit=0; EXPECT=matched; output-sha256=c544755fdcd2eeb70afde60efac422b729f90144ae042051813701cbb5f8c8df; output-bytes=57; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G25: the draft ledger of leaf-wp-013.2 passes strict lint with no manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-013/leaf-wp-013.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=db803e9f33710de0c35dd0005c298c7d43adf7f30d7180d0787572b6d6ff60d8; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G26: the redacting gate-check wrapper the run sheet uses removes the Windows user folder and login name (its self-test, with its positive control)
  CHECK: node tools/gates/wp-200/redact-gate-check.mjs --self-test
  EXPECT: REDACT SELF-TEST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3cc3ac6c3f016d5cef2c3803bc9a18c295ce7342eb8397112d3a8973c4462968; exit=0; EXPECT=matched; output-sha256=a4940d1ac781db35761421e4dfbf92aaed5032e24f7f6079a2ac7a3ee85d775e; output-bytes=28; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G27: no file this leaf writes holds the banned word (D131), and none is a plugin or compiled script
  CHECK: node tools/gates/wp-013/check-hygiene.mjs
  EXPECT: HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=f5efcc80cb6279523c95056d54cb1b9c2164bf640d1b10a3c6701d35d8901bd3; exit=0; EXPECT=matched; output-sha256=af58c32516cdae41fb466bbf825b796c8a2d510480b52a371517197a7532dcd1; output-bytes=21; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G27c: positive control: a temp file with the banned word and a temp .esp are both flagged
  CHECK: node tools/gates/wp-013/check-hygiene.mjs --control
  EXPECT: HYGIENE CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=9656daf37a654efaf1aa8512c26ffa3330a5ca33a60e4a48493a9ed5dceff0f6; exit=0; EXPECT=matched; output-sha256=d72c647bf445e0d65f863d1294d77692d3a39b7677e27fecc634b61a3cd54d34; output-bytes=24; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries

- [x] G28: the WP-013 block 000E00-000EFF is registered in tools/records/records.config.json, equals the test plugin's range, and the generator's tests still pass
  CHECK: node -e "const a=require('./tools/records/records.config.json').blocks['WP-013'];const b=require('./tests/gates/WP-013/bor/proto/records.config.json');if(!a||a.first!=='000E00'||a.last!=='000EFF'||b.firstFormId!==a.first||b.lastFormId!==a.last)process.exit(1);console.log('BLOCK REGISTERED 000E00-000EFF')" && node tools/gates/wp-141/records/run-py-tests.mjs --dir tools/records/tests --min 130
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=7818724f03d23fa74dcff7500bf677f5304438feca666d925164437127ea1ea0; exit=0; EXPECT=matched; output-sha256=268b4a86a05a87a0c4e19e0ffd3f27d60da1e07fb5eb83b9af5d9975674275bf; output-bytes=59; shell=/bin/sh; cwd=/home/user/w013; path=6eff2adb0c79/17 entries
