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
- B17: the null control: no expected WAV matches the ambience alone (the detector can tell a line from the background);
  b17 failed it at threshold 0.10 (the New Atlantis ambience holds real speech: 0.137-0.150), so the threshold is now
  0.35, set from b17's real scores (docs/parts/WP-023/b17-analysis.md)
- B10 (since b17): the speaker NPCs carry their own voice type (no Traits from the crowd template); B13 (since b17):
  only this CK run's lips count (b17 harvested b16's lips while the CK made 0 ffxanim)

- [x] B0: this ledger passes strict lint with only the listed manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-023/leaf-wp-023.2.md --manual B30,B31,B32,B33,B34,B35
  EXPECT: LEDGER LINT OK manual=6
  EVIDENCE: automatic-evidence=v1; definition-sha256=c54d7890a6f6a663ef15b1a974f5d0db54a7f36b1340cfc55aab91f862cd821f; exit=0; EXPECT=matched; output-sha256=255b83cc22665d83b41fcf840711928e96d473ed5a5d00cfa5f5825effd007eb; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B1: every source .wem of the cut spec is in an allowed vanilla archive (base game or SFBGS003, English or language-neutral voice, face-animation or Main archives only, never a paid Creation or DLC archive, D22), read in place, and every source without a vanilla lip had its plugin's face-animation or Main archive read
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step index
  EXPECT: INDEX EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=c18a8f642633c80e8fe29bbe185fcf7a984c76fdd60665397f62915d81683dd5; exit=0; EXPECT=matched; output-sha256=bb4f485de1688b59e965189afbc698ee06db46b2f7fa28659fc44f5c7d7acd3f; output-bytes=283; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B2: every indexed .wem and .ffxanim was extracted under E:\SFVoiceWork\ (never inside a Wabbajack folder), each .wem a RIFF file
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step extract
  EXPECT: EXTRACT EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=0e98461e27af4ac8be7688991b9fd96a86b616a0021dad907cc69008c66f9137; exit=0; EXPECT=matched; output-sha256=03eed3ac6841755acef1270c1f6bf857911d679b40ed426d6bb9e367aa9c7240; output-bytes=29; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B3: every source decodes with vgmstream to the length the timing transcript gives (within 50 ms), so the cut times fit the files
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step decode
  EXPECT: DECODE EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=670aecb0360f35f84ce404c09f85d2e6cf546e4498b4e6a70131f47768944a16; exit=0; EXPECT=matched; output-sha256=35076d61b304efe3a1855e2f3ee5a2521fd6717ead34d532f2e151e3e8492de2; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B4: G-26c pre-check: the vanilla player line was decoded for both body types and its verdict recorded (AUDIBLE, SILENT or MIXED; SILENT on both means every player choice is a text prompt, N20 e)
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step player
  EXPECT: PLAYER EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ab9724ba1e287607c7622a2009f2e739036fdaab4059c7912b6ca54b927d48b6; exit=0; EXPECT=matched; output-sha256=c9d47c31baa8789de7a667f270805c4ec1d52efed0b7247edc793f7308ed0ff8; output-bytes=35; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B5: a master WAV exists for every spliced, trimmed and encoded line, with cuts minus one joins, every edge moved only inside its search window and pad, and the peak at or below -0.9 dBFS
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step cut
  EXPECT: CUT EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=bcd9bc74e06db05fbb09756b6a55ef9759dfba27093d902ed2d30497b34a2fbb; exit=0; EXPECT=matched; output-sha256=ec582767e38226a83f2dd5165296f39b2cd960c4bcae04ac2b9c80119c1c3cac; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B6: the three named filter chains (SkTr-Comms-v1, SkTr-PA-v1, SkTr-Helmet-v1, baked into the audio) were applied to their sample lines and to every filtered line, each narrowing the band
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step filter
  EXPECT: FILTER EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=fe9733c9a172700ebd976c4cb0a0dc137853a3119b6f77ebaf60ab1600dba2f6; exit=0; EXPECT=matched; output-sha256=26e5a8b13946f145e3cdc56d91646d09e0fda7174d77658b0512a84fe34ed4a3; output-bytes=74; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B7: the A/B clip of a vanilla line against the same line decoded, re-encoded and decoded again was made and measured
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step abclip
  EXPECT: ABCLIP EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=868f5d9db63420e7d94dc606ffd1f0017019f4cf64c9e5eeb9a15db17c860c77; exit=0; EXPECT=matched; output-sha256=66eb7cd8e888161031f3808b1607f30e3e3b1b49f9994dad3c9f52ee7b4f0dd4; output-bytes=53; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B8: every master was converted to .wem by WwiseConsole in one unattended command-line run, with the time per file recorded
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step convert
  EXPECT: CONVERT EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=98410151b286a6e438b6f7a7adb7ca8af1dd07cfc9b1feae44005c05d6452367; exit=0; EXPECT=matched; output-sha256=df6064a19381f4c3982c54175f3e60d097d0e2047312e4e1dd1f0bb53b8c5874; output-bytes=57; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B9: the test plugin was built by the records generator from tests/gates/WP-023/bor/proto with the frozen lock and no game data (BUILD OK, VERIFY OK)
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step build
  EXPECT: BUILD EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=f2ce08d42ec9cc7501dfaa37f0a1d67b25c29c81a2278c4de6fa6d848e6c6ee9; exit=0; EXPECT=matched; output-sha256=82b269ce08018239e7648314d134a050c79f95c543dc7e396d28e1392259dad2; output-bytes=90; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B10: the committed patches.json was applied to that build (the DNAM and TROI of every reference variant visible in patched-infos.txt; since bor b17 every speaker NPC with its own voice type and sex, no Traits from its crowd template and height 1.0) and the patched file's hash recorded in tests/gates/WP-023/proto/SkTr_Proto_WP023.esm.sha256
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step patch
  EXPECT: PATCH EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=d9d6b0c9ded81cf216a626f2bf40c142885d7f6a55a2f0bac269bf6d1afbe9ba; exit=0; EXPECT=matched; output-sha256=a8fdb784e3ff76b9f293ff125eb53e5d7891deda7fc13554f6bb6733e6f5d845; output-bytes=97; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B11: the committed harness source was compiled by the build's Papyrus compiler, not -release
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step compile
  EXPECT: COMPILE EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=7daa6a40bdb941e757ffff3a01a78bb30a9cdf21b4376c37535544087ddb0d41; exit=0; EXPECT=matched; output-sha256=e85f7ace6cf8dbd6a125937f194e118f3c1971ad0b74b308a65f32dc36d746d0; output-bytes=89; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B12: G-26b step one: the SF1Edit read of every INFO in Starfield.esm and SFBGS003.esm counted DNAM and TROI use and dumped every wanted vanilla INFO with its WEM File numbers
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step g26b
  EXPECT: G26B EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=27821b7b5b97c079326a28a2b406a516246392729385a7e0f11fbb3c830990e3; exit=0; EXPECT=matched; output-sha256=b6484be351023f85b5afd2217e269ef68b55e13f35eedd1b0b259ab1bcc0dbbd; output-bytes=145; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B13: one CK lip run made at least 12 new lip files (every ck row of voice-files.csv), each fallback lip from a generic folder of the speaker's sex, the time per file is recorded, and the empty-WAV control was found failed (rejected in the compiler log with no lip file, or its lip flat: the smallest real lip at least twice its size), with no real lip flat; since bor b17 (a false pass on b16's lips while the CK made 0) the lips are this run's: this run's FaceFX log, newer than lipstage, reports at least one ffxanim made, and every lip is newer than lipstage
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step lips
  EXPECT: LIPS EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=94d76fa46c1d6d2d13beb504833d2007e90a015cf365cfadccd267fe72536c1e; exit=0; EXPECT=matched; output-sha256=071eff3f4d4297deb13afee6bcaf44f5e0e71f15374b5302e3d65193ccfb1eeb; output-bytes=92; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B14: every voice file of proto/voice-files.csv is staged with its lip file (lipless only as B27 allows), only under our own plugin's voice folder (FH-8), with no .wav and no CK lip missing
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step stage
  EXPECT: STAGE EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=fef0b0e5fae650747fdebddba19df00f502ff02766b197eb40e963c0dfd89386; exit=0; EXPECT=matched; output-sha256=ce0d276eb3c13d78aefd390fe884c347a9df10e332fb9fc032050f4d187eafd1; output-bytes=63; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B27: A6, before the CK lip run: every voice file of proto/voice-files.csv is staged under our own voice folder; only CK rows may lack their lip; a vanilla-lip row may be lipless only for a WHOLE comms/PA line whose plugin's face-animation or Main archive the index read and found no lip in
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step stage --before-lips
  EXPECT: STAGE EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=2e6f84fc23161a10c6c7eaf5ceb529fe5183bb42353d58c4301bcfda344bb06a; exit=0; EXPECT=matched; output-sha256=0fb04851055f8ef7a06d3601380ed231e086946050e32d48fe8254bd68bdc808; output-bytes=87; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B15: the loose deploy holds the recorded patched plugin and every voice file under our own voice folder, with no .wav
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step deploy --pack loose
  EXPECT: DEPLOY LOOSE EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=cf13734f17ba8f793357a431c648970a20f7b8456a265a1981861fed7cf89f2d; exit=0; EXPECT=matched; output-sha256=25507fdd24d9ed4d7624edf4e6f04a521aa8967da98ff8d4af93a082aad5df03; output-bytes=60; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B16: session lines (mode 7) ran to DONE in mode 7 (START mode = the requested mode, read from this session's log, the plugin restored after) with the player's 3D loaded and an ambience window before the first line, logged every line, reference, player line and speaker-model call the harness holds, each with a speaker, and has a loopback recording
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step session --tag lines
  EXPECT: SESSION EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=f109bbb6bb07a842d606741086c3505840f6a9ce656f9f55da61b489b04f354f; exit=0; EXPECT=matched; output-sha256=7d243645ea538baef4f83ef1aee297cd806d267901b9a5dfaad020ea7d8d1056; output-bytes=217; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B17: positive controls for session lines: measured from this session's log with the expected-WAV detector at the b17-retuned threshold (at least 0.35: b17's ambience alone scored up to 0.150 and decoys up to 0.286, the one line that played 0.728); the game ambience in the window before the first line (at least 3 s) is above the floor (the loopback hears the game); no expected WAV matches that ambience (null control, below the threshold); and every logged line was measured
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step measure --tag lines
  EXPECT: MEASURE EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3450094517b39d028e963bbea1c4f9f5ac00530174abc8afe23f93b9de4d85bc; exit=0; EXPECT=matched; output-sha256=d0279503556a9557631ca6b9def8e269982abaa7399fe1d3cb07818aeafaf2ba; output-bytes=79; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [ ] B18: G-26a: every test line of section L (reference variants aside, they are G-26b findings) played in game from loose files
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step heard --tag lines
  EXPECT: HEARD EVIDENCE OK

- [x] B19: G-26b, G-26c and G-38 measured: every reference, copy and player variant and every speaker-model call has a played or silent result, and the no-file control stayed silent (the answer table is the output; a well-evidenced No is a result)
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step answers --tag lines
  EXPECT: ANSWERS EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=be3a08276ab13bb0c5883214d48d755fbd97ed4f3a8bff6d6771e9ba7a59b644; exit=0; EXPECT=matched; output-sha256=4482402739f4fa4b8c959c91a545b628bb2bc0d469d860d949e46c42a1168c05; output-bytes=549; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B20: packing (a): the Main archive with default compression holds the voice files, with no loose voice file and no .wav in the mod
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step deploy --pack main
  EXPECT: DEPLOY MAIN EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=acaf46882ec6e76ead3aba37eef2a311db2dfdf40c942602f89d41a0853a04e5; exit=0; EXPECT=matched; output-sha256=f61567d232c69b0079f9afd0f879cb2a22aac1103ae3004ff4e2e554586f78c2; output-bytes=56; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B21: session main ran to DONE in mode 1 (START mode = the requested mode, from this session's log) and logged every test line
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step session --tag main
  EXPECT: SESSION EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=f2b11b5958a33dbd16c410649594b6437a11c52a8cbe6aa64eeb0f2b5b2b4201; exit=0; EXPECT=matched; output-sha256=ccb3869ce952b382115556a900a7a1a9206255639ba72647da829735a9dd7838; output-bytes=216; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [ ] B22: packing (a) heard: every test line played from the Main archive (expected-WAV detector), the ambience and null controls holding
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step heard --tag main
  EXPECT: HEARD EVIDENCE OK

- [x] B23: packing (b): a separate Voices_en archive written with compression None (read back unpacked) holds the voice files, with no loose voice file
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step deploy --pack voices
  EXPECT: DEPLOY VOICES EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=f7f4affc2100010eb5861105c35893e1e2d3c47e6f253101a8fa214ba5b9a53d; exit=0; EXPECT=matched; output-sha256=ccc4c0bcbe0212f32598a02ac670c032e41c46f853141fb09c37c55a5d15ff55; output-bytes=60; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B24: session voices ran to DONE in mode 1 (START mode = the requested mode, from this session's log) and logged every test line
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step session --tag voices
  EXPECT: SESSION EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=b24dafbf5c94e4148048850f0df47f551f66ed223b659f7653d1ab952a587759; exit=0; EXPECT=matched; output-sha256=62134e0b5bc333621e498a31d003037397cf6c3a21c1d44b490c3c73433acbda; output-bytes=218; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

- [x] B25: packing (b) heard: every test line played from the uncompressed Voices_en archive (expected-WAV detector), the ambience and null controls holding
  CHECK: node tools/gates/wp-023/check-evidence.mjs --step heard --tag voices
  EXPECT: HEARD EVIDENCE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=efec527fcf9c121b87713bc4da7cb0da49c7fe37092ab013c5195594cfeed516; exit=0; EXPECT=matched; output-sha256=80fb7e221211f0cab5a7ed70c1ed9914bb8c58ba31fde159e7053fd6991db900; output-bytes=42; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp023; path=1d3a225b99ed/18 entries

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
