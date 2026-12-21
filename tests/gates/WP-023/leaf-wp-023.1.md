# Gates: leaf-wp-023.1 voice gates G-26a/b/c and G-38, cloud prep (test set and cut spec, bor scripts, throwaway plugin, G-26b plan, ledgers, run sheet, listening sheet)

OWNS: tests/gates/WP-023/**, tools/gates/wp-023/**, docs/parts/WP-023/**

Scope: the cloud side of WP-023, so the orchestrator can run the PC (bor) side.

- **Test set and cut spec.** The stratified ~16-item G-26a test set (18 lines) is chosen in
  tests/gates/WP-023/testset/selection.json. It is turned by tools/gates/wp-023/make-testset.mjs into:
  - a machine-readable cut spec (testset/cutspec.json): every cut's vanilla file, archive, INFO and response, and its
    start and end times from the word-timing transcripts, each with its source file and line
  - a hashed source snapshot (testset/sources/)
- **Bor scripts** (Python, shell only; tests/gates/WP-023/bor/):
  - extract from the game's own archives into E:\SFVoiceWork\WP023 (never inside a Wabbajack folder)
  - decode with vgmstream; cut and splice; bake the comms, PA and helmet filter chains
  - make an A/B clip; convert with WwiseConsole
  - stage, lip-stage and lip-harvest around one CK GUI lip run
  - build the throwaway plugin SkTr_Proto_WP023.esm with tools/records, then byte-patch its reference variants
    (DNAM, TROI), compile and deploy (loose, Main, Voices_en)
  - run the game sessions with loopback recording and captures, and measure
- **The harness quest** (SkTr_Proto023_Harness.psc) plays each line in order and logs one line per line. Its sections:
  - L: the G-26a lines
  - R: the G-26b references, byte copies and the no-file control, and the G-26c player lines
  - S: the G-38 speaker model, five ways for a spliced line and a WHOLE line
- **G-26b plan** (docs/parts/WP-023/g26b-plan.md):
  - the read-only SF1Edit script (DNAM and TROI use in Starfield.esm and SFBGS003.esm, and a leaf dump of the INFOs
    used)
  - the single-response reference test
  - the byte-copy fallback
- **Evidence checkers and documents:**
  - the evidence checkers for every bor gate, with a self-test
  - the marks file format and decision rule
  - the one-page listening sheet for Stephen
  - the bor run sheet (docs/parts/WP-023/bor-run.md, window steps marked)
  - the draft ledger tests/gates/WP-023/leaf-wp-023.2.md
  - the voice-conversion draft and the gate-results skeleton
  - the handbook lessons
- **Not in scope:** nothing here plays audio or opens a window. Audio, lip files, the plugin and the .pex never enter
  git.

WP-023 block (MASTER-PLAN, copied whole 2026-12-17; snapshot tests/gates/WP-023/wp-023-block.md):

> **WP-023 Gates G-26a/b/c and G-38: splice quality, reference without copy, player lines, speaker model and comms filter** *(rescoped 2026-12-09 by the final audit: P-30, P-31, P-42, P-43, P-44, P-46, P-47, P-09)*
> - F/D: F-63, F-64, F-76, F-77 · D25, D81, D125, D136, D139, D140, D143, D16, D212
> - Depends: 004, 033 · Runs: PC (worked by the voice thread under an orchestrator-written leaf ledger; pre-build review M4)
> - Added 2026-12-10 (WP-141 leaf 141.1 plan edits, 2026-12-10, WP-141 brief §2): WwiseConsole batch conversion (`sktr_wwise.ps1`, WP-205 P7) replaces the Wwise GUI; INFO WEM File numbers come from the generator (CK-12); lips by the CK GUI only (P8: LipGenerator output is editor data).
> - Ownership (added 2026-12-09): the orchestrator owns WP-023 like every other WP. It writes the leaf ledger from the acceptance below and sends it to the voice thread by message (never by assumption); the voice thread works the leaf on bor and hands the ledger, evidence and report back; only the orchestrator's re-verify marks WP-023 Done (§1.1 rule 7). Its result is reviewed when it lands and feeds WP-088, WP-114 and WP-125; it does not hold up M1 work, but M1's exit needs its result (final audit P-41), and §1.2 N18 (Wwise) must be Answered before it starts.
> - Inputs: `research/vanilla-voices/00-summary.md`, `07-character-voice-casting.md`, `transcripts/` (incl. `timing/`); `story/dialogue/README.md` and the build sheets in the character files.
> - Outputs (added 2026-12-09, pre-build review H3): `tests/gates/WP-023/**` (ledger copy, evidence files, the prototype's SF1Edit text dump and hash under `proto/`), `tools/gates/wp-023/**`, `docs/parts/WP-023/gate-results.md` (merged into `docs/gate-results.md` by the orchestrator), test audio and lip files on bor under `E:\SFVoiceWork\` or the dev folder (§1.2 O6), never in git; throwaway plugin `SkTr_Proto_WP023.esm` on bor only, never committed (§1.1 rule 4).
>
> - Acceptance (rewritten 2026-12-09 by the final audit; one gate each): **G-26a splice quality** on a stratified set of about 16 lines from the build sheets instead of 10 comms taunts (P-46, VO-08): 4 in-person unfiltered 3-cut lines (one "one take only", one with a LISTEN cut), 2 in-person 2-cut lines and 1 one-cut line, 2 comms lines incl. one 4+-cut, 1 PA line, 1 sealed-helmet line, the two TRIM rows below, 1 WHOLE by reference, 1 player line, and at least one line from the smallest voice (`eclipticfemale01`), plus Inevitable's Burned message; each plays in game with lip sync on PC and gets a mark (pass, re-cut or rewrite) from Stephen; decision rule: if more than a quarter of the in-person lines need a rewrite, the in-person cut limit drops from 3 to 2 before WP-114 starts and the writer restages those lines first; **two TRIM rows** replace Naeva 00207ED5, removed by D212 (P-30, VO-01): Agent No. 1 a16 (`FD000E0A` r2, a sentence trim with word timing) and Delgado d10 (`0024EB0F` r2, a whole response of a two-response INFO), both still in `story/dialogue/vanilla-characters.md`; **G-26b reference without copy** (P-43, VO-09): a new INFO in our plugin plays an existing vanilla response without copying the file; first, how a vanilla or SFBGS003 INFO that repeats another INFO's line is stored is read in SF1Edit, and whether one response of a multi-response INFO can be referenced alone is tested; fallback a byte copy of the vanilla `.wem` and `.ffxanim` under our file name with no re-encode, and a renamed vanilla lip file is shown to still drive the face; **G-26c player lines** (P-42, VO-03): a player choice that references a vanilla player line is heard, for both body types; if no, every player choice is a text prompt (§1.2 N20 e) and WP-088, WP-114 and E7-F15 follow that branch; **G-38 speaker model** (P-31, VO-02): one line is played each way: ground comms with the hunter not loaded, PA with no actor, after the speaker is disabled, and one ship hail, each for a WHOLE line by reference and for a spliced file, with the right subtitle name; filter method chosen (engine or baked into the audio; no engine-side comms filter was found in any source [Src]) and three named filter chains (comms, PA, helmet) approved by Stephen on three sample lines; fallback: those lines become in-person or text, with Stephen's OK (§1.2 N20 f); **pipeline facts** (P-44, P-47, P-09, VO-10, VO-11, VO-20, VO-21): the digits used for a medium plugin's voice file name are recorded; WAV to `.wem` conversion runs unattended from a command line for a folder of files, or the per-file manual time is recorded and added to WP-125's size, with the Wwise version, project and settings in `docs/voice-conversion.md`; one A/B clip of a vanilla line against the same line decoded and re-encoded; lip files for at least 12 new files generated in one unattended run, with time per file and the compiler log, a failed file found from the log; the test lines also play from a BA2 with no loose file, packed (a) in Main with default compression and (b) in a separate archive with compression None, and the result fixes §2.5 step 4; one scene with a voiced line, a line with no audio and a voiced line shows how long the silent line holds and that the scene advances; one hunter is checked for inherited combat barks with our faction setup, and an INFO of ours in the same subtype on a higher-priority quest replaces the vanilla bark for our actor only (VO-12). Added 2026-12-10 (m0 contract rev 5, FH-8; one gate): every test line plays from our own voice folder, never from a vanilla path (a plugin BA2 never overrode a vanilla voice path, FH-8), and FH-8b's result (§3.7) is recorded in `docs/parts/WP-002/first-hour.md` before the packing test above (runnable on evidence files); a failed FH-8b follows the branch written in §3.7. Fallback (D143): rewrite failing lines around WHOLE or TRIM vanilla lines first; text only as a last resort, with Stephen's OK per character (pre-approval asked in §1.2 N4). Bethesda's published rules allow splicing (D219).

Acceptance clause -> gate (cloud here, bor in leaf-wp-023.2):

| Acceptance clause | Cloud gates (this leaf) | Bor gates (leaf-wp-023.2) |
|---|---|---|
| G-26a stratified set with the named strata, TRIM rows, smallest voice, Inevitable, WHOLE and player lines | G1, G1c, G2, G2c, G3 | — |
| G-26a plays in game with lips; Stephen's marks and the decision rule | G10, G11-G11c, G12 | B16-B18, B26, B30, B31 |
| G-26b SF1Edit read | G8, G8c, G9, G9c, G17 | B12 |
| G-26b single-response reference test and byte-copy fallback | G5, G6, G6c, G7, G17 | B19 |
| G-26b renamed lip file | — | B32 |
| G-26c | the player variants in G5-G7 | B4, B19, B33 |
| G-38 speaker model (ground comms with the hunter not loaded, PA with no actor, after the speaker is disabled, ship hail) | harness section S in G5 and G7 | B19, B31, B35 (ship hail, CK-only) |
| G-38 filter method and three named chains approved by Stephen | — | B6, B34 |
| pipeline facts: medium-plugin voice digits | G17 (FH-8b recorded in first-hour) | — |
| pipeline facts: unattended conversion and its settings | G17 (voice-conversion draft) | B8 |
| pipeline facts: A/B clip | — | B7 |
| pipeline facts: 12+ lips in one run with time, log and a failed file | — | B13 |
| pipeline facts: Main/default against separate/None packing | — | B20-B25 |
| pipeline facts: scene silent-line hold; combat bark override | — | B35 (CK-only) |
| FH-8: every test line plays from our own voice folder | — | B14, B15, B20, B23 |
| brief items | the Papyrus check G7; the run sheet and draft ledger G13, G13c, G14; gate-check through the redacting wrapper G15; no audio, plugins, personal data or banned word G16, G16c; the handbook section G18, G18c | — |

Every absence check has its positive control (the c-gates and G10).

Fix after the first full bor run (b16, 2026-12-17; docs/parts/WP-023/bor-run.md "Re-run 2"): the generator names each
NPC INFO's speaker (ANAM) and gives the harness an 8 s ambience window; `wp023_voice.py` stages and harvests lips with
a sex-matched GenericMale/FemaleEvenToned fallback, finds a failed lip by the flat-lip rule (the empty control's lip
as the size floor), writes the session's mode into the deployed plugin, reads only this session's log, detects lines
by the expected WAV's speech-band cross-correlation against decoys with a null control, and passes a valid capture epoch;
the evidence checker compares variants without letter case and flags each b16 finding (G4, G10).

Fix after the second bor run (b17, 2026-12-17; docs/parts/WP-023/b17-analysis.md, bor-run.md "Re-run 3"): the speaker
NPCs no longer take Traits from their crowd templates (Traits carried the templates' GenericCrowd voice types: the CK
searched only those folders and made 0 ffxanim, and no NPC line sounded in game) and get their own voice type, sex
and a byte-patched height; `lipstage` also stages into the folders the previous FaceFX log searched and the four
generic folders; `lipharvest` takes only lips newer than `lipstage` and needs this run's FaceFX log with at least one
ffxanim (b17 harvested b16's lips: a false pass); the detector threshold is 0.35, set from b17's real scores (null
0.137-0.150, decoys up to 0.286, the player line 0.728); the evidence checker flags b17's own lips.json and
measure-lines.json (G4, G6, G6c, G10).

- [x] G0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-023.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=5693f0f3bdca25c6201a154509ffcc894f8a3821a1c54ce379f620aea9862ba8; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G1: G-26a test set: 16 items from the build sheets with the acceptance's strata (in person: four 3-cut lines incl. the one-take and a LISTEN line, two 2-cut, one 1-cut; two comms lines incl. a 4+-cut one; one PA; one sealed helmet; the two TRIM rows Agent No. 1 a16 FD000E0A r2 and Delgado d10 0024EB0F r2; one WHOLE line by reference; one player line on both body types; a line from eclipticfemale01; Inevitable's Burned message), filters following the staging, no in-person line above 3 cuts
  CHECK: node tools/gates/wp-023/check-testset.mjs
  EXPECT: TESTSET COMPOSITION OK items=16 lines=18
  EVIDENCE: automatic-evidence=v1; definition-sha256=189e704766f09838aa35e10dff24f8e8b57329450c5e9d9c418518107451ce97; exit=0; EXPECT=matched; output-sha256=a1f83062258ddf851b2203ffdd9fd2c0b0cb30fda08d7f9cc2583b23c685ad89; output-bytes=140; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G1c: positive control: each broken copy of the test set (a TRIM row, the smallest voice, Inevitable, a player body type, the WHOLE line, the 4-cut comms line, an IP3 line, the LISTEN cut, the one-take line, a filter, the cut limit) is flagged with its own code
  CHECK: node tools/gates/wp-023/check-testset.mjs --control
  EXPECT: TESTSET CONTROL FLAGGED n=12
  EVIDENCE: automatic-evidence=v1; definition-sha256=f398c40be6a10efb75be20dc20a55a6477f205cab6d87f366fc9559f21589a4a; exit=0; EXPECT=matched; output-sha256=71790294c6691afb5cca691c9b91cae9a379ecc45f8544503268e0e19acaf6d9; output-bytes=944; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G2: every one of the 39 cut-spec fragments agrees with the committed source snapshot: the vanilla file, archive, INFO and response from the voiced-lines transcript, allowed audio only (base game or SFBGS003, D22), start and end equal to the first and last timed word, the fragment's words equal to the timed words, and the resolved cut-list row
  CHECK: node tools/gates/wp-023/check-cutspec.mjs
  EXPECT: CUTSPEC MATCHES SOURCES fragments=39
  EVIDENCE: automatic-evidence=v1; definition-sha256=7f4f2b66a27ff37da717d743742e518c2f656d606921e09ee50dfc0a360a43ba; exit=0; EXPECT=matched; output-sha256=375a2abb1b0753e1ce1c2eb54637ea0f10d98dc747c881354b88eaf4ebc721b9; output-bytes=37; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G2c: positive control: a moved start, a wrong file, a wrong response, a paid-Creation source, changed words and a wrong cut-list row are each flagged
  CHECK: node tools/gates/wp-023/check-cutspec.mjs --control
  EXPECT: CUTSPEC CONTROL FLAGGED n=6
  EVIDENCE: automatic-evidence=v1; definition-sha256=5084d9ba93fe1b14bc16b89ba95e6271f7850f367df2c99b44fab8a895ff85a8; exit=0; EXPECT=matched; output-sha256=1e2aba24b09ace0abf07a0b19841f81afe57ae2db0afa3ff23dc94f74b325274; output-bytes=641; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G3: the committed source snapshot and cut spec are exactly what the research and story files give now (cloud only: reads the project-files mount)
  CHECK: node tools/gates/wp-023/make-testset.mjs --check
  EXPECT: TESTSET CURRENT lines=18 cuts=39
  EVIDENCE: automatic-evidence=v1; definition-sha256=587e327cc950dcf101559b15b617c6917b37e3285c34dd5e060d2b6ffb3e1393; exit=0; EXPECT=matched; output-sha256=f9a5087d1e8a49c0175387b6321d6fc04eecd4d1a62465571b7cf2d1cb06a608; output-bytes=33; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G4: the bor runner's pure parts pass their unit tests: BA2 reading (versions, zlib and LZ4), WAV and DSP (edge refinement, joins, loudness, the three filter chains), the INFO byte patch and its verify, the generated files current, and the whole windowless pipeline on a fake game folder with fake vgmstream and WwiseConsole (a Creation's lips found in its Main archive; WHOLE comms lines with no vanilla lip staged lipless; the lipless rule refusing in-person, TRIM/SPLICE and unsearched cases), and since the b16 fix (2026-12-17) the
  mode Global written into a plugin copy, the INFO speaker (ANAM) check and that every NPC INFO of the spec has one,
  the sex-matched FaceFX fallback and lipharvest's speaker-first route with overwrite emptied, the flat-lip rule on
  the b16 sizes, the FaceFX log's time per file, this session's log chosen over the before-run copy (b16 logs), the
  expected WAVs keyed without letter case, the cross-correlation detector finding a line as loud as the babble and refusing
  silence and a decoy, and a valid capture epoch, and since the b17 fix (2026-12-17) the speaker NPCs without Traits (own voice type,
  Female flag, height op) and the NPC verify flagging a templated voice, a wrong sex, a wrong voice and no height, the
  FaceFX log of b17 parsed (0 ffxanim, the folders searched), lipstage into the logged and generic folders with its
  staging time, lipharvest refusing b17's state (b16's lips, 0 ffxanim: exit 3, nothing moved) and each b17 condition
  alone, the retuned threshold against b17's real scores, and the master-free repeat check
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tests/gates/WP-023/bor --min 37
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=240b8b5c5445bdad58d6c7854142a36fd4a92ef30828500bb64f5f1833e847d7; exit=0; EXPECT=matched; output-sha256=50b3f00a0937646256eb757e954e77e849705814b1d601ac8b93a39fc077f3d5; output-bytes=27; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G5: the generated records spec, patches, harness and voice-file list are current with the cut spec and the FormID lock
  CHECK: python3 tests/gates/WP-023/bor/wp023_spec.py check
  EXPECT: SPEC CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=12320c64185e5aee8a7dfeff11e723e7cf2b0797dbd87a01a92bbc0e650ee51a; exit=0; EXPECT=matched; output-sha256=ec0ce92331f0e525963e40f77fff9eac74e6fbc15a099df5f1eea823e73976ea; output-bytes=14; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G6: the throwaway plugin builds with the frozen lock and no game data, every DNAM, TROI and strip patch is in the patched bytes, every INFO's WEM File is the voice-file list's, every NPC INFO names its speaker NPC (ANAM, b16 fix), every speaker NPC has its own voice type and sex with no Traits from its template and height 1.0 (b17 fix), the harness mode Global takes a session's mode in a copy (b16 fix), and Mutagen reads the patched file (temp folder only, nothing committed)
  CHECK: node tools/gates/wp-023/check-proto.mjs
  EXPECT: PROTO PLUGIN OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=94045c2fa976f47d5ecfef6c1183f314c98442319096a869a8ffbe2963d60f84; exit=0; EXPECT=matched; output-sha256=d6f78a058aef5ee6c932759f28e7c535b42a5a77901956fdd59fa478fbc676eb; output-bytes=246; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G6c: positive control: the unpatched build is flagged for the missing DNAM, TROI and strip, and the speaker NPCs' missing height
  CHECK: node tools/gates/wp-023/check-proto.mjs --control
  EXPECT: PROTO CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=d05cb6d151ff99587c73ed8927cc8bc97a8c26d8e371110d3ca17dff17be6d1c; exit=0; EXPECT=matched; output-sha256=da8c2c4078de875a156204b6e3b37a6d25cf28c12aa32d9521458e3c662b77f2; output-bytes=492; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G7: the harness script passes the cloud Papyrus checker against the vanilla sources
  CHECK: node tools/papyrus-check/check.mjs tests/gates/WP-023/bor/proto/SkTr_Proto023_Harness.psc
  EXPECT: PAPYRUS CHECK OK files=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=b31d0200c5404a6e804beb8dbf5e2691b06da75f6875807b366c481d4ea43242; exit=0; EXPECT=matched; output-sha256=353d219b5b6f99b3d5e4622e3f4ce10009fcad28a462634c05e82177f15fdf16; output-bytes=85; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G8: xEdit's Starfield definitions still say what the G-26b plan rests on: DNAM Shared INFO and GNAM ahead of the responses, TROI Original INFO inside each response after TRDA (WEM File) and TROT, the No LIP File and Audio Output Override flags (network)
  CHECK: node tools/gates/wp-023/check-xedit-def.mjs
  EXPECT: XEDIT INFO DEFINITION CONFIRMED
  EVIDENCE: automatic-evidence=v1; definition-sha256=e36dbf793da29cf886d38a8742e7224a9ad80135f2363844584d75775c019be6; exit=0; EXPECT=matched; output-sha256=35a790c719664f4de94f9ba6cd27c25506c886420e4268f482e56c8b3f025ea1; output-bytes=143; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G8c: positive control: the same source with TROI renamed and DNAM moved after the responses fails (network)
  CHECK: node tools/gates/wp-023/check-xedit-def.mjs --control
  EXPECT: XEDIT CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=cdb1e54e6f5a64a13cd85b6f2bef8343b575d1dddfe1e0d7fa37f1c423aa0644; exit=0; EXPECT=matched; output-sha256=b12b357f293e3ee5bb810aa7d62d42ae79a64973205a07d3892ad12b780e36e3; output-bytes=180; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G9: the SF1Edit script for the G-26b read passes every read-only, encoding, structure, report-name and documented-API check of the WP-004 checker and sktr_xedit.py check-script
  CHECK: node tools/gates/wp-023/check-pas.mjs
  EXPECT: WP023 PAS OK scripts=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=14899fa1d90d59569d0b20f4fccadf970fc4542524b627a199aac758a3e93ce5; exit=0; EXPECT=matched; output-sha256=ef58ff645bb278ead74e3f8cf87c843fa50f68a5f63c78d2c1de2bbf5de5d2c5; output-bytes=57; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G9c: positive control: a copy of that script with SetEditValue and RemoveElement is flagged by both scans
  CHECK: node tools/gates/wp-004/check-pas.mjs tests/gates/WP-023/fixtures/pas-bad --must-flag
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=d1e195fbcd9c64940e14e26f7a4b8baaa49de68388c46cfc24889708e2352652; exit=0; EXPECT=matched; output-sha256=0abe3f32d2cb1d582cbfbfdf8b560674127cead1d589082d310e5749c07692f2; output-bytes=581; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G10: the bor evidence checker passes good synthetic evidence for all 22 step checks (incl. stage before the CK lip run, with Inevitable's sources lipless as on bor) and the before-lips state, and flags each of its 60 broken copies (every bor gate of leaf-wp-023.2 can pass and can fail; the lipless rule flags an in-person line, a TRIM row, an unlisted source and an unsearched plugin). Since the b16 fix (2026-12-17) it also passes a log that writes the variant 'Trim', a control rejected by the compiler, and flags each b16 finding reproduced: the old lips file with the compiled control, a flat real lip, a control not flat, a wrong-sex fallback lip, only the before-run log, a measure of the before-run log, a START before the recording, mode 7 run for a mode 1 session, an unrestored plugin, no ambience line, a short ambience window, the level-rise format with no detector and a failed null control; since the b17 fix (2026-12-17) b17's own lips.json (b16's lips, 0 ffxanim made), a FaceFX log with 0 ffxanim, a stale FaceFX log, a lip older than lipstage, a speaker NPC taking Traits, b17's own measure-lines.json (threshold 0.10, null 0.147), a threshold under 0.35 and a null score over the threshold
  CHECK: node tools/gates/wp-023/check-evidence.mjs --self-test
  EXPECT: EVIDENCE SELF-TEST OK steps=22 passes=4 controls=60
  EVIDENCE: automatic-evidence=v1; definition-sha256=e4ef47635819caabcc86efacbcd03474a1a88bfa8f1e9eb31ba64f79803d7ddd; exit=0; EXPECT=matched; output-sha256=40dd92305476d23a23fb1a16524a46ec36b3d282cb1692b049fcbe773ba33e8d; output-bytes=7291; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G11: the blank marks file matches the listening sheet's rows
  CHECK: node tools/gates/wp-023/check-marks.mjs --marks tests/gates/WP-023/marks/marks-template.csv --allow-pending
  EXPECT: MARKS TEMPLATE OK rows=40
  EVIDENCE: automatic-evidence=v1; definition-sha256=50d3097e02ccbe1f34e888d78f5d2a0e0db142be40398a8c19ab3cfa3c678138; exit=0; EXPECT=matched; output-sha256=f800bf0ba7c5c88425a7135993d9c5110049941856c753c21e77cea798be5061; output-bytes=26; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G11a: the decision rule keeps the in-person cut limit at 3 when 1 of the 7 in-person spliced lines is marked rewrite
  CHECK: node tools/gates/wp-023/check-marks.mjs --marks tests/gates/WP-023/fixtures/marks-limit3.csv --expect-limit 3
  EXPECT: MARKS COMPLETE limit=3
  EVIDENCE: automatic-evidence=v1; definition-sha256=bc3a2dfe30455750763d81252f86772c897b79574eff90de9f734446147803c9; exit=0; EXPECT=matched; output-sha256=3a4728c8bcad7b68f8ce95d45535ff969f456b8f2827906576cec3a0ace1360e; output-bytes=183; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G11b: the decision rule drops the in-person cut limit to 2 when 2 of the 7 (more than a quarter) are marked rewrite
  CHECK: node tools/gates/wp-023/check-marks.mjs --marks tests/gates/WP-023/fixtures/marks-limit2.csv --expect-limit 2
  EXPECT: MARKS COMPLETE limit=2
  EVIDENCE: automatic-evidence=v1; definition-sha256=52fb0a887907ccb627572223345d113532c90ed498c66473debb500878ac9b46; exit=0; EXPECT=matched; output-sha256=1f9cd4373b0383e363a5cd06a6e1de542d7841cebf700e30a7ef68488219a98d; output-bytes=176; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G11c: positive control: a marks file with a missing row, a bad value and a rewrite without a note is flagged
  CHECK: node tools/gates/wp-023/check-marks.mjs --marks tests/gates/WP-023/fixtures/marks-bad.csv --must-flag E_ROWS,E_VALUE,E_NOTE
  EXPECT: MARKS CONTROL FLAGGED E_ROWS,E_VALUE,E_NOTE
  EVIDENCE: automatic-evidence=v1; definition-sha256=15ae8a96fa538c0c4a7e8ebd495cfd2f304d45eccaa7b3ecf216bfefd2ef11da; exit=0; EXPECT=matched; output-sha256=2319920a08c4859c052cb634267168bb6a50c53415fdf1ebbb49283e61ab3fd1; output-bytes=276; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G12: the listening sheet and the marks template are current with the cut spec and the harness
  CHECK: node tools/gates/wp-023/make-sheet.mjs --check
  EXPECT: SHEET CURRENT rows=40
  EVIDENCE: automatic-evidence=v1; definition-sha256=ed1fb2bcb71a68d20ad62f572be68d2d74b9d2129f78934102c689c40f1cddea; exit=0; EXPECT=matched; output-sha256=2cabad25774d8e8806116ef987fd1556338a5306df318de191159ae77d4720bc; output-bytes=22; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G13: the bor run sheet names every leaf-wp-023.2 gate, every script and step it calls exists, the window steps (SF1Edit, the CK lip run, the game sessions) are marked and the rest windowless, gate-check only through the redacting wrapper, no shell filter, download or bare python
  CHECK: node tools/gates/wp-023/check-runsheet.mjs
  EXPECT: RUNSHEET OK gates=34
  EVIDENCE: automatic-evidence=v1; definition-sha256=4b6560db59207826bee6c9615464e3e654e6f1432b22037185c74ea97d45092c; exit=0; EXPECT=matched; output-sha256=20661b96a1c6081a91bf4f8ae3546df5cb786380925816bd87b2a7243e04b968; output-bytes=34; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G13c: positive control: a run sheet with a findstr filter, a session in Part A, a direct gate-check and a gate left off is flagged
  CHECK: node tools/gates/wp-023/check-runsheet.mjs --sheet tests/gates/WP-023/fixtures/bad-bor-run.md --must-flag
  EXPECT: RUNSHEET CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=e748d689973f9d5f36c666c75bbe33287fa19a285f925ef73b79669b8f64ef3d; exit=0; EXPECT=matched; output-sha256=090ac1597abf392855140004374f34dbd0f0506c386747199014dd857cf79c9a; output-bytes=557; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G14: the draft ledger of leaf-wp-023.2 passes strict lint with exactly its six manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-023/leaf-wp-023.2.md --manual B30,B31,B32,B33,B34,B35
  EXPECT: LEDGER LINT OK manual=6
  EVIDENCE: automatic-evidence=v1; definition-sha256=c54d7890a6f6a663ef15b1a974f5d0db54a7f36b1340cfc55aab91f862cd821f; exit=0; EXPECT=matched; output-sha256=255b83cc22665d83b41fcf840711928e96d473ed5a5d00cfa5f5825effd007eb; output-bytes=24; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G15: the redacting gate-check wrapper the run sheet uses removes the Windows user folder and login name (its self-test with its positive control)
  CHECK: node tools/gates/wp-200/redact-gate-check.mjs --self-test
  EXPECT: REDACT SELF-TEST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3cc3ac6c3f016d5cef2c3803bc9a18c295ce7342eb8397112d3a8973c4462968; exit=0; EXPECT=matched; output-sha256=a4940d1ac781db35761421e4dfbf92aaed5032e24f7f6079a2ac7a3ee85d775e; output-bytes=28; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G16: no file this leaf writes is audio, a lip file, an archive, a plugin or a compiled script, none names a user folder or holds the banned word, none is over 2 MB
  CHECK: node tools/gates/wp-023/check-hygiene.mjs
  EXPECT: HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=0f41541e5392242ee17ab5ab5f0a1c2d43be6d6161e5e7184ef22784dea50f21; exit=0; EXPECT=matched; output-sha256=f2bde9b24045f3073754a2aea3d92bcc48f59b2f30166313eac49c0b247d7724; output-bytes=21; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G16c: positive control: temp files with the banned word, a .wem, a renamed RIFF, a user folder and an oversize file are each flagged, a clean one is not
  CHECK: node tools/gates/wp-023/check-hygiene.mjs --control
  EXPECT: HYGIENE CONTROL FLAGGED n=5
  EVIDENCE: automatic-evidence=v1; definition-sha256=d3e9253382a37ae75aca3ac4cf938b3ce457a56377d184891fc171c023dcbc91; exit=0; EXPECT=matched; output-sha256=2b38738f49f106a19d9bf602d898aad206190eb321ff3e34a5fe54a148af79cc; output-bytes=337; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G17: the G-26b plan, the voice-conversion draft and the gate-results skeleton say what the code does, and FH-8b's result (own-plugin voice PASS, named by the WEM File value) is recorded in docs/parts/WP-002/first-hour.md before the packing test
  CHECK: node tools/gates/wp-023/check-docs.mjs
  EXPECT: WP023 DOCS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3142c626125e61e2e360ed8855806025b24c214a9daf7b09944c394d5a11dacb; exit=0; EXPECT=matched; output-sha256=e54a6b496725f60c2dffa7232f2b5b43f49b77687d3255ddd61fce299f46676c; output-bytes=14; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G17c: positive control: each document broken in memory is flagged
  CHECK: node tools/gates/wp-023/check-docs.mjs --control
  EXPECT: DOCS CONTROL FLAGGED n=5
  EVIDENCE: automatic-evidence=v1; definition-sha256=8f858583f3c129d9941950f11355dedaa2deed5ebd33471be457f20933890910; exit=0; EXPECT=matched; output-sha256=d8dea240e92f35f0bd3ec95048cb179cfcb0b7332d6996fd2dfb76c77a9a0c58; output-bytes=370; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G18: the shared handbook has a WP-023 prep lessons section before the update log, every bullet with an evidence level and nothing project-private, and an update-log line (cloud only)
  CHECK: node tools/gates/wp-023/check-handbook.mjs
  EXPECT: HANDBOOK WP-023 SECTION OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=8a432c38010413a74d3c2b43fa8db03ff46dbfe600407711ea3e4bb76b0f8bb6; exit=0; EXPECT=matched; output-sha256=844782fdc1f11130893b558dabf6b0dfa2238d076ac3d38ff1625efd2fbe5303; output-bytes=38; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries

- [x] G18c: positive control: copies of the handbook without the section, with an unlevelled bullet, with a private path and without the log line are each flagged (cloud only)
  CHECK: node tools/gates/wp-023/check-handbook.mjs --control
  EXPECT: HANDBOOK CONTROL FLAGGED n=4
  EVIDENCE: automatic-evidence=v1; definition-sha256=3c2a12f047f18774e543beeff78fcd133a02df457c14a881c8cf1c2dc0aab0c8; exit=0; EXPECT=matched; output-sha256=eb8e14aef9032b87432b6a7129a67307d7fb68fafda56db132f25fd20e40528f; output-bytes=296; shell=/bin/sh; cwd=/root/i023; path=a414d02358c4/17 entries
