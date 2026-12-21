# Gates: leaf-wp-023.4 one delivery per spliced line (cloud): picker rule for the whole dialogue index, coverage, rewrite options, edge fix, the bor tone run sheet and ledger

OWNS: tests/gates/WP-023/bor/wp023_pick.py, tests/gates/WP-023/bor/wp023_delivery.py, tests/gates/WP-023/bor/wp023_voice.py, tests/gates/WP-023/bor/test_wp023_tone.py, tests/gates/WP-023/bor/test_wp023_delivery.py, tests/gates/WP-023/delivery/coverage-cloud.json, tests/gates/WP-023/delivery/rewrite-options.json, tests/gates/WP-023/leaf-wp-023.4.md, tests/gates/WP-023/leaf-wp-023.5.md, tests/gates/WP-023/evidence-tone/gate-check-leaf-wp-023.4.txt, tools/gates/wp-023/check-tone.mjs, tools/gates/wp-023/check-handbook.mjs, docs/parts/WP-023/bor-run-tone.md, docs/parts/WP-023/tone-analysis.md

Scope: Stephen heard the first spliced lines in game (b20) and said a line "combines yelling and talking all into one
sentence ... classify all lines as yelling, or talking or do some other analysis ... redo all the lines with that
knowledge, let me know if you have an interim test I can check". The b20 PC run classified delivery for the eight
test voices and re-picked the ten spliced test lines (docs/parts/WP-023/delivery-analysis.md). This leaf (cloud):

1. Same delivery is a hard rule of the fragment picker for every line of the 422-line index (tests/gates/WP-023/bor/
   wp023_pick.py: R_ONE, R_SPREAD, R_TYPE, R_EDGE, R_YELL, R_SIZE; continuity score), used by bor's
   wp023_delivery.py, with unit tests, mutants and controls; coverage of all 422 lines computed now (estimate) and
   measured by bor (T2).
2. Rewrite options (2-3 per line, A/B/C with the delivery class) for the test lines with no single-delivery set
   (05 Harrow p5, 10 Brask s1, 11 Marrick m2) plus fallbacks for 01, 02, 08, 09: plan/asks/2026-12-21-voice-rewrite-
   options.md (project files) and tests/gates/WP-023/delivery/rewrite-options.json. No story text is decided here.
3. The stray-syllable cause of 01, 02, 08, 09 (cuts at word boundaries with no pause, outward pad, a question piece)
   fixed by measurement: cuts at the measured valley, inward offsets only, R_EDGE, R_TYPE.
4. The bor tone run (docs/parts/WP-023/bor-run-tone.md) and its ledger tests/gates/WP-023/leaf-wp-023.5.md: rebuild the
   test lines with the new picker, render the A/B WAVs (the interim test, no game), and the paced in-game session
   (qasmoke, Continue/Repeat/Stop, mode 15).
5. The handbook section "Lessons from WP-023 delivery matching" and its Update-log line (project files).

Rules kept: no AI voice and no ML editing (the speech recognizer only ranks finished sets on bor); never audio from paid
Creations (the picker reads base-game files only); no audio, lips or binaries in git; the repo is public (WHOLE and
TRIM rows' vanilla text left out of the coverage file); D139 checked on the options. The WP-023 block is in
tests/gates/WP-023/wp-023-block.md (copied whole by leaf-wp-023.1).

| Brief item | Gates |
|---|---|
| 1 hard rule for all lines, tests and controls | G1, G2, G2c, G3 |
| 1 coverage of the 422 lines (estimate now; bor measures) | G2, G2c, G3; leaf-wp-023.5 T3 |
| 2 rewrite options and the ask | G4, G4c |
| 3 edge fix (valley cut, no outward pad, R_EDGE, R_TYPE) | G1 (LeakTests, ValleyTests, RuleTests), G7c (the calibration control) |
| 4 bor run sheet and ledger | G5, G5c, G6, G7c, G8c, G9c, G10c, G11c |
| leaf-wp-023.1 and .2 still green after the merge and the changes | G12, G13, G14 |
| no audio, binaries, personal data or banned word | G15, G15c |
| 5 handbook | G16, G16c |

- [x] G0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-023.4.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=00bade8ae3a04d9d7d35ea4ca7d01cd356be9182518e7bebdabe98aac6dfa5a4; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G1: the picker's rules, the cut valley and the bor commands end to end pass their unit tests (each rule with a control; the whole bor tone pipeline on a fake voice), with every earlier WP-023 test
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tests/gates/WP-023/bor --min 73
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=585a76719b7d2c03e1a7c1300c32ad47f748cc019db6823da5cbc494e060b09c; exit=0; EXPECT=matched; output-sha256=8f30c7361b239722f9f7511b13c3eeeaad4bb995db22cc0860934f00f9e8a80f; output-bytes=27; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G2: the coverage of every voiced line of the dialogue index: counts equal the index, every single-delivery set is one class, says the line's words, fits its staging, uses no question piece outside a question; no vanilla text in the file
  CHECK: node tools/gates/wp-023/check-tone.mjs --step coverage
  EXPECT: COVERAGE OK voiced=
  EVIDENCE: automatic-evidence=v1; definition-sha256=a9801484ae22d6a0b10e437b7a01bd419bdf385687541cf96a96508d11721281; exit=0; EXPECT=matched; output-sha256=cf505d890ff18881626225bb963f6976beb15982ee0e79ebdabfd3103e3f0f51; output-bytes=113; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G2c: positive control: copies with mixed classes, wrong words, too many pieces, a question piece, a cut with no pause, a missing line, vanilla text, pieces on a 'none' line and an estimate called measured are each flagged
  CHECK: node tools/gates/wp-023/check-tone.mjs --step coverage --control
  EXPECT: COVERAGE CONTROL FLAGGED n=9
  EVIDENCE: automatic-evidence=v1; definition-sha256=c753a77d48035a96414c4086a5cc413269a563fa72794f7462648375edbe2c20; exit=0; EXPECT=matched; output-sha256=03d00d1e58bb756f3f719d42a36a97e8614aa82c5b1ecd827d8216eade8e8779; output-bytes=29; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G3: the committed coverage is what the picker writes now from the project's timing and the committed delivery classes (cloud only)
  CHECK: node tools/gates/wp-023/check-tone.mjs --step rerun
  EXPECT: RERUN OK COVERAGE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=bd79e1213d4bb12d8f6d1d6a59c94fc35947fb9f3650e6292997cfe313b7da09; exit=0; EXPECT=matched; output-sha256=16222c01eb1de3e3090051f6d34064bd98f89f2b57c5ecab9c0d214c22b57835; output-bytes=182; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G4: rewrite options: 2-3 for each of Harrow p5, Brask s1 and Marrick m2, each a new wording estimated buildable in one speaking class by the picker, naming no other speaker (D139), every option listed in the ask file (cloud only)
  CHECK: node tools/gates/wp-023/check-tone.mjs --step rewrites
  EXPECT: REWRITES OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=18de711e729d73e978562797e0b2cfd29a8519a95cbcde10097bc52d4fb0a2b6; exit=0; EXPECT=matched; output-sha256=7a15fe4c8bd673c79cfe56ec4a8923bb64a0836fb0b06ea2cd6c5c10066bc952; output-bytes=31; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G4c: positive control: a missing line, a yell option, an unchanged wording, an option naming another hunter and an ask file without the options are each flagged
  CHECK: node tools/gates/wp-023/check-tone.mjs --step rewrites --control
  EXPECT: REWRITES CONTROL FLAGGED n=5
  EVIDENCE: automatic-evidence=v1; definition-sha256=c0a7515fe0ae61ccbcd1917e6815035754ea3550a1211f5314afc0109e8ebffb; exit=0; EXPECT=matched; output-sha256=b5047c08d852767b96152fc78413f72d906031ab954abb1f6078ad0c2ec06740; output-bytes=29; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G5: the bor tone run sheet is runnable: every script, subcommand and step exists; windowless and window parts marked; the game only where PC free is needed; the evidence-tone folder set before every wp023_voice.py step; the paced mode-15 qasmoke session; redacted gate-check of leaf-wp-023.5
  CHECK: node tools/gates/wp-023/check-tone.mjs --step runsheet
  EXPECT: TONE RUNSHEET OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=57cc449ce61550c692e48ac7f9f66306465f5edea8e8c37a8de84a66157eaefb; exit=0; EXPECT=matched; output-sha256=d8dde2af936de0fab7fc9c191b5978adacf2a3e32cea4c5f6697b23ceab0a870; output-bytes=29; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G5c: positive control: sheets without the evidence folder, with mode 7, with an unknown command, with a direct gate-check and with a bare python are each flagged
  CHECK: node tools/gates/wp-023/check-tone.mjs --step runsheet --control
  EXPECT: TONE RUNSHEET CONTROL FLAGGED n=5
  EVIDENCE: automatic-evidence=v1; definition-sha256=e21aa437965c70e3c9fd19e0d2de019652c981b980424cc06fba9c4b9dea401f; exit=0; EXPECT=matched; output-sha256=78402ec483c519d0b5dcd2db4ac182a344682259bb11cc975fc6129169abb5da; output-bytes=34; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G6: the bor ledger leaf-wp-023.5 passes strict lint with only its two manual gates (Stephen's listening)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-023/leaf-wp-023.5.md --manual T9,T10
  EXPECT: LEDGER LINT OK manual=2
  EVIDENCE: automatic-evidence=v1; definition-sha256=bf0c53a1e96453552f0866762e1d377e7207697b087bd199f871671cd4ec9665; exit=0; EXPECT=matched; output-sha256=affc9f8accd0c091d20132c23f2af10913fc1e24aa288afec5442802cc3c9d62; output-bytes=24; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G7c: positive control of the bor proposal check: a mixed set, a cut with no dip, an outward offset, a test line not tried, a b20 stray-syllable set the new rules keep, and an empty calibration are each flagged
  CHECK: node tools/gates/wp-023/check-tone.mjs --step proposal --control
  EXPECT: PROPOSAL CONTROL FLAGGED n=6
  EVIDENCE: automatic-evidence=v1; definition-sha256=e076093a833c444646dd85c64307e61fbb250c95ee5ee03beec5850a2632275c; exit=0; EXPECT=matched; output-sha256=52e11bec725577a62e7819aa75d403a44a8f730027a1c0a58adc67c08b11c37a; output-bytes=29; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G8c: positive control of the bor classes check: a voice not classified, weak separation, no edge table, the radio voice not marked radio are each flagged
  CHECK: node tools/gates/wp-023/check-tone.mjs --step classes --control
  EXPECT: CLASSES CONTROL FLAGGED n=4
  EVIDENCE: automatic-evidence=v1; definition-sha256=58c650c056302e62f9905ea8b657c8649916450e4ad2c98ac9dd76614d40310f; exit=0; EXPECT=matched; output-sha256=c49e732543f04349ab91ad1974db3fbf3875b71d97dabd24e90e0d94e97cb373; output-bytes=28; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G9c: positive control of the bor A/B check: WAVs outside E:\SFVoiceWork, a missing option file, a file of the wrong class are each flagged
  CHECK: node tools/gates/wp-023/check-tone.mjs --step ab --control
  EXPECT: AB CONTROL FLAGGED n=3
  EVIDENCE: automatic-evidence=v1; definition-sha256=56f784eb49a93c2c42eadb6e7c7846c15556ab18fdfe3a80a1ab6f0554fe2931; exit=0; EXPECT=matched; output-sha256=ac9d80fefbc7eadb9022017a85c3bc60e7087512ce27fb784adf46239e157634; output-bytes=23; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G10c: positive control of the bor masters check: a mixed master, a line with no set not kept, a missing master, a clipped master are each flagged
  CHECK: node tools/gates/wp-023/check-tone.mjs --step masters --control
  EXPECT: MASTERS CONTROL FLAGGED n=4
  EVIDENCE: automatic-evidence=v1; definition-sha256=753157b8e41d0c6b7130f553aafdea54f992c23ded914f27cee078fe6ef457a9; exit=0; EXPECT=matched; output-sha256=89466cfaf8816372392fd30ca6c15b9791fac541dec27ad4f914e45677620d51; output-bytes=28; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G11c: positive control of the bor session check: mode 7, a log of mode 7, no line said, the plugin not restored are each flagged
  CHECK: node tools/gates/wp-023/check-tone.mjs --step session --control
  EXPECT: SESSION CONTROL FLAGGED n=4
  EVIDENCE: automatic-evidence=v1; definition-sha256=940ec527f6662e09fd9976bdcf4f09b19001751b5fe5d9e8ea1d9df74c718bf7; exit=0; EXPECT=matched; output-sha256=f85267e9994aeb36c83b338527d4528807f449660437097206ee1ef88d48482e; output-bytes=28; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G12: leaf-wp-023.1's cut spec is still what make-testset writes (the tone picks do not touch the committed cut spec)
  CHECK: node tools/gates/wp-023/make-testset.mjs --check
  EXPECT: TESTSET CURRENT lines=18
  EVIDENCE: automatic-evidence=v1; definition-sha256=3c3b2eb841d3080337943912168b871bea5726839c80682c7d54bd35842cd5a9; exit=0; EXPECT=matched; output-sha256=f9a5087d1e8a49c0175387b6321d6fc04eecd4d1a62465571b7cf2d1cb06a608; output-bytes=33; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G13: leaf-wp-023.2's run sheet and evidence checker still pass (the tone run keeps its own evidence folder)
  CHECK: node tools/gates/wp-023/check-runsheet.mjs
  EXPECT: RUNSHEET OK gates=34
  EVIDENCE: automatic-evidence=v1; definition-sha256=4b6560db59207826bee6c9615464e3e654e6f1432b22037185c74ea97d45092c; exit=0; EXPECT=matched; output-sha256=20661b96a1c6081a91bf4f8ae3546df5cb786380925816bd87b2a7243e04b968; output-bytes=34; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G14: the evidence checker's self-test still passes after the merge of the integration branch
  CHECK: node tools/gates/wp-023/check-evidence.mjs --self-test
  EXPECT: EVIDENCE SELF-TEST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=5ff954663e0175d1bc6095e33489d8c2c3e96ebf671d6948d92f6a3ec8631e2a; exit=0; EXPECT=matched; output-sha256=40dd92305476d23a23fb1a16524a46ec36b3d282cb1692b049fcbe773ba33e8d; output-bytes=7291; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G15: no audio, lip file, archive, plugin, compiled script, personal path, file over 2 MB or the banned word in any WP-023 file
  CHECK: node tools/gates/wp-023/check-hygiene.mjs
  EXPECT: HYGIENE OK files=
  EVIDENCE: automatic-evidence=v1; definition-sha256=f0dd49fb58ad80a3050ebdad477dd370dc20ec36a9fbe8f966bc279037eb4023; exit=0; EXPECT=matched; output-sha256=0846c77f8ca87cac31f26628bdd73ef3a0e63f1d7fe702c65823691f1c95b054; output-bytes=21; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G15c: positive control: one planted file per hygiene rule is flagged
  CHECK: node tools/gates/wp-023/check-hygiene.mjs --control
  EXPECT: HYGIENE CONTROL FLAGGED n=5
  EVIDENCE: automatic-evidence=v1; definition-sha256=d3e9253382a37ae75aca3ac4cf938b3ce457a56377d184891fc171c023dcbc91; exit=0; EXPECT=matched; output-sha256=2b38738f49f106a19d9bf602d898aad206190eb321ff3e34a5fe54a148af79cc; output-bytes=337; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G16: the shared handbook has the section "Lessons from WP-023 delivery matching" before the update log, every bullet with an evidence level and nothing project-private, and its Update-log line (cloud only)
  CHECK: node tools/gates/wp-023/check-handbook.mjs --section "Lessons from WP-023 delivery matching" --log "WP-023 delivery matching"
  EXPECT: HANDBOOK WP-023 DELIVERY SECTION OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=9e390166245a595ecc272ee15bc69b7e3c5bcedb9e22f9d7ce5df3144b13caf9; exit=0; EXPECT=matched; output-sha256=097d1e52090c617898b0ebe24e3f6b4174581295da6c7dc55ad4a4fb3b16471f; output-bytes=46; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries

- [x] G16c: positive control: copies without the section, with an unlevelled bullet, with a private path and without the log line are each flagged (cloud only)
  CHECK: node tools/gates/wp-023/check-handbook.mjs --section "Lessons from WP-023 delivery matching" --log "WP-023 delivery matching" --control
  EXPECT: HANDBOOK CONTROL FLAGGED n=4
  EVIDENCE: automatic-evidence=v1; definition-sha256=70ae8f213d01f1e123039275954bf27870736973c43b9bf9581af6504ece6dd8; exit=0; EXPECT=matched; output-sha256=ccba116adc6e5a725ef7a90b894237386d5bd8e85b733a1281ff2358be63249a; output-bytes=322; shell=/bin/sh; cwd=/root/w023t; path=92240483d9cb/17 entries
