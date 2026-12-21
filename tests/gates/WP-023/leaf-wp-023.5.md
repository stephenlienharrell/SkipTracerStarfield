# Gates: leaf-wp-023.5 the tone run on bor: measured delivery for every spliced voice, coverage of the index, the test lines re-picked in one tone, A/B WAVs for Stephen, new masters, lips and the paced session

OWNS: tests/gates/WP-023/leaf-wp-023.5.md, tests/gates/WP-023/delivery/**, tests/gates/WP-023/evidence-tone/**

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo, per docs/parts/WP-023/bor-run-tone.md (written by leaf-wp-023.4).
Audio stays under E:\SFVoiceWork\WP023\; only text enters git. Rules: one delivery class per spliced line
(tests/gates/WP-023/bor/wp023_pick.py); no AI voice, no ML editing (the recognizer only ranks finished sets); base-game
audio only.

- Windowless: T0 tests; T1 features, classify, sentences (10 voices); T2 coverage of the dialogue index; T3 select (test
  lines and rewrite options, with the b20 calibration); T4 the A/B WAVs (the interim test); L seed, masters, filter,
  convert, stage, deploy loose, lipstage; C lipharvest, stage, deploy loose.
- Window: W the CK lip run (GUI, a Stephen block or the UIA route); G the paced session (the game, PC free, Stephen at
  the PC).
- Stephen: listens to the A/B folder (T9) and plays the paced session and marks it (T10).

| leaf-wp-023.4 brief item | Gates |
|---|---|
| same delivery for every line; how many of the 422 can be built today | T2, T3 |
| the test lines rebuilt with the new picker; stray syllables gone | T4, T6 |
| new A/B WAVs without the game (interim test) | T5, T9 |
| the paced in-game session (qasmoke, Continue/Repeat/Stop, mode 15) | T7a-T7c, T8, T10 |

Positive controls: the c-gates of leaf-wp-023.4 (G7c-G11c) run the same checkers on broken copies; T4 carries the
control on real recordings (every b20 set the recognizer heard with a stray syllable must be refused by the new rules
or have been built with outward pad).

- [ ] T0: this ledger passes strict lint with only its manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-023/leaf-wp-023.5.md --manual T9,T10
  EXPECT: LEDGER LINT OK manual=2
  EVIDENCE: pending

- [ ] T1: the WP-023 Python tests pass on bor, the tone tests among them
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tests/gates/WP-023/bor --min 73
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: pending

- [ ] T2: every voice a SPLICE line of the index is cast in is classified (barks against talk AUC at least 0.75, radio flag, eclipticfemale01 radio) with its sentence and edge tables
  CHECK: node tools/gates/wp-023/check-tone.mjs --step classes
  EXPECT: CLASSES OK voices=
  EVIDENCE: pending

- [ ] T3: the measured coverage of every voiced line of the index: per-sentence classes and measured cuts for all voices; every single-delivery set one class with every inner cut in a pause
  CHECK: node tools/gates/wp-023/check-tone.mjs --step coverage --file tests/gates/WP-023/delivery/coverage-bor.json --measured
  EXPECT: COVERAGE OK voiced=
  EVIDENCE: pending

- [ ] T4: the test lines and every rewrite option tried; every chosen set one class, measured clean cuts, inward offsets only, heard by the recognizer; every b20 stray-syllable set refused by the new rules or built with outward pad
  CHECK: node tools/gates/wp-023/check-tone.mjs --step proposal
  EXPECT: PROPOSAL OK lines=
  EVIDENCE: pending

- [ ] T5: the A/B folder for Stephen holds a TONE file per test line with a set and an option file per built option, under E:\SFVoiceWork
  CHECK: node tools/gates/wp-023/check-tone.mjs --step ab
  EXPECT: AB OK files=
  EVIDENCE: pending

- [ ] T6: the new masters are one class each; the lines with no set keep their b20 master
  CHECK: node tools/gates/wp-023/check-tone.mjs --step masters
  EXPECT: MASTERS OK new=
  EVIDENCE: pending

- [ ] T7a: lips for the new masters from this CK run (flat-lip rule, the empty control)
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step lips --dir tests/gates/WP-023/evidence-tone
  EXPECT: LIPS EVIDENCE OK
  EVIDENCE: pending

- [ ] T7b: every voice file staged with its lip, only under our plugin's voice folder
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step stage --dir tests/gates/WP-023/evidence-tone
  EXPECT: STAGE EVIDENCE OK
  EVIDENCE: pending

- [ ] T7c: the plugin and the loose voice files deployed for the session
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step deploy --pack loose --dir tests/gates/WP-023/evidence-tone
  EXPECT: DEPLOY LOOSE EVIDENCE OK
  EVIDENCE: pending

- [ ] T8: the paced session ran in qasmoke in mode 15 (Continue / Repeat / Stop after each clip), the plugin's mode restored, at least one line said
  CHECK: node tools/gates/wp-023/check-tone.mjs --step session
  EXPECT: SESSION OK said=
  EVIDENCE: pending

- [ ] T9: Stephen listened to the interim A/B folder named in the run sheet: his words on the TONE files against the in-game cuts, and his wording pick per line in the rewrite-options ask, quoted with the date
  EVIDENCE: pending

- [ ] T10: Stephen played the paced session and marked each line in the marks file (pass, re-cut or rewrite), quoted with the date
  EVIDENCE: pending

- [ ] T11: no audio, lip file, archive, plugin, personal path or file over 2 MB in the committed tone results
  CHECK: node tools/gates/wp-023/check-hygiene.mjs
  EXPECT: HYGIENE OK files=
  EVIDENCE: pending
