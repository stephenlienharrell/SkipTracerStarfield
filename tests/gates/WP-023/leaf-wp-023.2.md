# Gates: leaf-wp-023.2 voice pipeline, references, player lines and speaker model on bor (PC shell, one SF1Edit read, one CK lip run, three game sessions, Stephen's marks)

OWNS: tests/gates/WP-023/leaf-wp-023.2.md, tests/gates/WP-023/evidence/**, tests/gates/WP-023/proto/**, tests/gates/WP-023/marks/marks.csv, docs/parts/WP-023/gate-results.md

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo, per docs/parts/WP-023/bor-run.md.

- Windowless steps:
  - extract the 39 vanilla source files the cut spec names from the game's own archives into E:\SFVoiceWork\WP023\ (never inside a Wabbajack folder; audio never enters git)
  - decode them with vgmstream; check the player line offline; cut and splice the masters; bake the three named filter chains
  - make the A/B clip; convert every master with WwiseConsole in one unattended run
  - build, patch and compile the throwaway plugin SkTr_Proto_WP023.esm and its harness (never committed)
  - stage and deploy
- Window steps:
  - one SF1Edit read (G-26b step 1; the window opens and closes by itself)
  - one Creation Kit lip run (GUI, a Stephen block)
  - three self-quitting game sessions: `lines` (mode 7: the G-26a lines, the G-26b/c references and player lines, the G-38 speaker model), then `main` and `voices` (mode 1, the lines from a packed BA2 with no loose file)
- After the sessions:
  - Stephen listens with docs/parts/WP-023/listening-sheet.md and writes tests/gates/WP-023/marks/marks.csv
  - the orchestrator fills docs/parts/WP-023/gate-results.md from the evidence

The acceptance clauses (MASTER-PLAN WP-023 block, copied whole into leaf-wp-023.1) map to gates as follows:

| Acceptance clause | Gates |
|---|---|
| G-26a: each test line plays in game with lip sync | B16, B18; B31 (lips) |
| G-26a: Stephen's mark per line and the decision rule | B26 (file complete and rule applied); B30 (manual: the marks are Stephen's) |
| TRIM rows | B5 (cut), B18 |
| G-26b: the SF1Edit read | B12 |
| G-26b: single-response reference test | B19 |
| G-26b: byte copy fallback | B14, B19 |
| G-26b: renamed lip drives the face | B32 (manual) |
| G-26c | B4 (offline pre-check); B19 (heard by Say); B33 (manual: the other body type and a player choice menu) |
| G-38: speaker model | B19; B31 (subtitle names) |
| G-38: filter method and three chains approved | B6, B34 (manual) |
| G-38: ship hail | B35 (manual, CK-only) |
| digits of a medium plugin's voice name | leaf-wp-023.1 (FH-8b recorded) |
| unattended conversion | B8 |
| A/B clip | B7 |
| at least 12 lips in one run, with time per file, the log and a failed file | B13 |
| packing in Main (default compression) and in a separate archive (compression None) | B20-B25 |
| scene silent-line hold and combat bark override | B35 (manual, CK-only) |
| FH-8: own voice folder only | B27, B14, B15, B20, B23 (E_PATH) |
| lips: a vanilla source with no lip file only on a WHOLE comms/PA line (A6 finding, 2026-12-17) | B1 (index searched the plugin's face-animation or Main archive), B27, B14 (E_LIPLESS) |

Positive controls:
- the evidence checker's self-test (leaf-wp-023.1)
- B17, the ambience above the floor before any "silent" counts
- B19, the no-file control must stay silent
- B13, the empty-WAV lip control must be found failed: rejected in the compiler log, or (revised 2026-12-17 after
  bor b16 PROVED the FaceFX compiler compiles an empty WAV) its lip flat by the size rule, the floor every real lip
  must clear by twice
- B16, B21, B24: the harness ran the requested mode (b16: every session ran mode 7) from this session's log, never the
  previous session's before-run copy (b16 measured it)
- B17: the null control: no expected WAV matches the ambience alone (the detector can tell a line from the background)

- [ ] B0: this ledger passes strict lint with only the listed manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-023/leaf-wp-023.2.md --manual B30,B31,B32,B33,B34,B35
  EXPECT: LEDGER LINT OK manual=6

- [ ] B1: every source .wem of the cut spec is in an allowed vanilla archive (base game or SFBGS003, English or language-neutral voice, face-animation or Main archives only, never a paid Creation or DLC archive, D22), read in place, and every source without a vanilla lip had its plugin's face-animation or Main archive read
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step index
  EXPECT: INDEX EVIDENCE OK

- [ ] B2: every indexed .wem and .ffxanim was extracted under E:\SFVoiceWork\ (never inside a Wabbajack folder), each .wem a RIFF file
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step extract
  EXPECT: EXTRACT EVIDENCE OK

- [ ] B3: every source decodes with vgmstream to the length the timing transcript gives (within 50 ms), so the cut times fit the files
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step decode
  EXPECT: DECODE EVIDENCE OK

- [ ] B4: G-26c pre-check: the vanilla player line was decoded for both body types and its verdict recorded (AUDIBLE, SILENT or MIXED; SILENT on both means every player choice is a text prompt, N20 e)
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step player
  EXPECT: PLAYER EVIDENCE OK

- [ ] B5: a master WAV exists for every spliced, trimmed and encoded line, with cuts minus one joins, every edge moved only inside its search window and pad, and the peak at or below -0.9 dBFS
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step cut
  EXPECT: CUT EVIDENCE OK

- [ ] B6: the three named filter chains (SkTr-Comms-v1, SkTr-PA-v1, SkTr-Helmet-v1, baked into the audio) were applied to their sample lines and to every filtered line, each narrowing the band
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step filter
  EXPECT: FILTER EVIDENCE OK

- [ ] B7: the A/B clip of a vanilla line against the same line decoded, re-encoded and decoded again was made and measured
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step abclip
  EXPECT: ABCLIP EVIDENCE OK

- [ ] B8: every master was converted to .wem by WwiseConsole in one unattended command-line run, with the time per file recorded
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step convert
  EXPECT: CONVERT EVIDENCE OK

- [ ] B9: the test plugin was built by the records generator from tests/gates/WP-023/bor/proto with the frozen lock and no game data (BUILD OK, VERIFY OK)
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step build
  EXPECT: BUILD EVIDENCE OK

- [ ] B10: the committed patches.json was applied to that build (the DNAM and TROI of every reference variant visible in patched-infos.txt) and the patched file's hash recorded in tests/gates/WP-023/proto/SkTr_Proto_WP023.esm.sha256
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step patch
  EXPECT: PATCH EVIDENCE OK

- [ ] B11: the committed harness source was compiled by the build's Papyrus compiler, not -release
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step compile
  EXPECT: COMPILE EVIDENCE OK

- [ ] B12: G-26b step one: the SF1Edit read of every INFO in Starfield.esm and SFBGS003.esm counted DNAM and TROI use and dumped every wanted vanilla INFO with its WEM File numbers
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step g26b
  EXPECT: G26B EVIDENCE OK

- [ ] B13: one CK lip run made at least 12 new lip files (every ck row of voice-files.csv), each fallback lip from the generic folder of the speaker's sex, the time per file is recorded, and the empty-WAV control was found failed (rejected in the compiler log with no lip file, or its lip flat: the smallest real lip at least twice its size), with no real lip flat
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step lips
  EXPECT: LIPS EVIDENCE OK

- [ ] B14: every voice file of proto/voice-files.csv is staged with its lip file (lipless only as B27 allows), only under our own plugin's voice folder (FH-8), with no .wav and no CK lip missing
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step stage
  EXPECT: STAGE EVIDENCE OK

- [ ] B27: A6, before the CK lip run: every voice file of proto/voice-files.csv is staged under our own voice folder; only CK rows may lack their lip; a vanilla-lip row may be lipless only for a WHOLE comms/PA line whose plugin's face-animation or Main archive the index read and found no lip in
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step stage --before-lips
  EXPECT: STAGE EVIDENCE OK

- [ ] B15: the loose deploy holds the recorded patched plugin and every voice file under our own voice folder, with no .wav
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step deploy --pack loose
  EXPECT: DEPLOY LOOSE EVIDENCE OK

- [ ] B16: session lines (mode 7) ran to DONE in mode 7 (START mode = the requested mode, read from this session's log, the plugin restored after) with the player's 3D loaded and an ambience window before the first line, logged every line, reference, player line and speaker-model call the harness holds, each with a speaker, and has a loopback recording
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step session --tag lines
  EXPECT: SESSION EVIDENCE OK

- [ ] B17: positive controls for session lines: measured from this session's log with the expected-WAV detector; the game ambience in the window before the first line (at least 3 s) is above the floor (the loopback hears the game); no expected WAV matches that ambience (null control); and every logged line was measured
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step measure --tag lines
  EXPECT: MEASURE EVIDENCE OK

- [ ] B18: G-26a: every test line of section L (reference variants aside, they are G-26b findings) played in game from loose files
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step heard --tag lines
  EXPECT: HEARD EVIDENCE OK

- [ ] B19: G-26b, G-26c and G-38 measured: every reference, copy and player variant and every speaker-model call has a played or silent result, and the no-file control stayed silent (the answer table is the output; a well-evidenced No is a result)
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step answers --tag lines
  EXPECT: ANSWERS EVIDENCE OK

- [ ] B20: packing (a): the Main archive with default compression holds the voice files, with no loose voice file and no .wav in the mod
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step deploy --pack main
  EXPECT: DEPLOY MAIN EVIDENCE OK

- [ ] B21: session main ran to DONE in mode 1 (START mode = the requested mode, from this session's log) and logged every test line
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step session --tag main
  EXPECT: SESSION EVIDENCE OK

- [ ] B22: packing (a) heard: every test line played from the Main archive (expected-WAV detector), the ambience and null controls holding
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step heard --tag main
  EXPECT: HEARD EVIDENCE OK

- [ ] B23: packing (b): a separate Voices_en archive written with compression None (read back unpacked) holds the voice files, with no loose voice file
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step deploy --pack voices
  EXPECT: DEPLOY VOICES EVIDENCE OK

- [ ] B24: session voices ran to DONE in mode 1 (START mode = the requested mode, from this session's log) and logged every test line
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step session --tag voices
  EXPECT: SESSION EVIDENCE OK

- [ ] B25: packing (b) heard: every test line played from the uncompressed Voices_en archive (expected-WAV detector), the ambience and null controls holding
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step heard --tag voices
  EXPECT: HEARD EVIDENCE OK

- [ ] B26: Stephen's marks file is complete (every row of the template, valid values, a note on each re-cut, rewrite and filter change) and the decision rule gives the in-person cut limit
  CHECK: node tools/gates/wp-023/check-marks.mjs
  EXPECT: MARKS COMPLETE limit=

- [ ] B30: the marks in this work package's marks file are Stephen's own, given after he listened to each test line in game or from the session recording (pass, re-cut or rewrite), and the orchestrator copied them unchanged

- [ ] B31: Stephen saw, in the session captures or in game, that the lips follow the words on the spliced lines and that the subtitle shows the right speaker name for each speaker-model call (marks lips and subtitle columns)

- [ ] B32: the renamed vanilla lip file still drives the face on the byte-copied Delgado line (marks row LIPCOPY), or the byte copy needs its own CK lip run

- [ ] B33: the player-line gate for the other body type and for a player choice: the vanilla player line is heard as a player dialogue choice on the female and the male body (a CK-made choice menu and a second character, handoff below), or every player choice is a text prompt (the pre-approved player-choice fallback)

- [ ] B34: Stephen approved the three named filter chains (comms, PA, helmet) on their sample lines, or asked for changes that were made and approved (marks rows FILTER)

- [ ] B35: the CK-only items are run in a CK block: a ship hail plays a WHOLE line by reference and a spliced line with the right subtitle name; a scene with a voiced line, a line with no audio and a voiced line shows how long the silent line holds and that the scene advances; one hunter is checked for inherited combat barks with our faction setup and an INFO of ours in the same subtype on a higher-priority quest replaces the vanilla bark for our actor only

Handoff for B33 and B35 (the cloud prep could not build these, because the records generator writes no scenes, ship
hails, dialogue menus or combat-bark subtypes):
- They need CK authoring in the test plugin, harvested by the WP-205 route.
- Until they are run they stay unmet. They do not block G-26a, G-26b or G-26c's offline pre-check.
- The orchestrator decides whether they get their own leaf.
