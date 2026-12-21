# WP-023 on bor: the run for leaf-wp-023.2

Written by leaf-wp-023.1 (cloud, 2026-12-17). Ledger: `tests/gates/WP-023/leaf-wp-023.2.md`.

## How to run it

Every command runs in **cmd.exe** (the shell WP-002 recorded) from `E:\SkipTracerDev\repo`. Python runs only through
`.venv\Scripts\python.exe`.

The parts, in order:

| Part | Kind | Needs | Time |
|---|---|---|---|
| A | windowless | nothing | about 20 min |
| W1 | **opens a window** (SF1Edit) | PC free | about 5 min |
| W2 | **opens a window** (Creation Kit) | a Stephen block, by hand | about 20 min |
| C | windowless | nothing | about 5 min |
| G | **opens a window** (game sessions) | PC free, after Stephen says "PC free" | about 25 min |
| D | windowless | nothing | about 10 min |
| M | Stephen listens and marks | Stephen | about 30 min |

Windowless parts never start the game, the CK or SF1Edit, and Stephen may use the PC during them. No step needs
computer use.

## Rules

- Audio never enters git:
  - the vanilla sources, WAV masters, `.wem` and `.ffxanim` files stay under `E:\SFVoiceWork\WP023\`
  - nothing goes inside `E:\Wabbajack\`
  - `extract` and `decode` only read the game's archives
- Only text evidence goes into `tests\gates\WP-023\evidence\`. The runner redacts the Windows user name.
- The throwaway plugin `SkTr_Proto_WP023.esm` and the harness `.pex` live only:
  - in `E:\SkipTracerDev\scratch\WP023\`
  - in the MO2 mod `SkTr-Proto-WP023`, enabled only for the sessions
- MO2 must be closed for `lipstage`, `lipharvest`, `deploy` and `run`.
- No AI voice or generated audio, ever. Every sound is a vanilla recording, cut, joined, filtered and re-encoded.
- Gate-check output goes into the repo only through the redacting wrapper (D3).

## Tools

The defaults are below. Each can be overridden by setting the environment variable named.

| Tool | Default | Override |
|---|---|---|
| vgmstream | `E:\SFVoiceWork\tools\vgmstream\vgmstream-cli.exe` | `SKTR_VGMSTREAM`, or `--vgmstream <exe>` before the step |
| WwiseConsole | `C:\Audiokinetic\Wwise2021.1.10.7883\Authoring\x64\Release\bin\WwiseConsole.exe` | `--wwise-console` |
| Work folder | `E:\SFVoiceWork\WP023` | `SKTR_VOICE_WORK` |
| Game Data | `E:\SkipTracerDev\Stock Game\Data` | `SKTR_GAME_DATA` |

If vgmstream is not on bor, stop and ask: do not download anything.

## Part A: windowless (start at once), about 20 min

### A0 Branch, ledger, cloud gates still green
```
git fetch origin
git checkout wp-023-voice
git pull --ff-only
if not exist tests\gates\WP-023\evidence mkdir tests\gates\WP-023\evidence
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-023\leaf-wp-023.2.md --manual B30,B31,B32,B33,B34,B35
node tools\gates\wp-023\check-cutspec.mjs
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_spec.py check
```
Expected output:
- `LEDGER LINT OK manual=6`
- `CUTSPEC MATCHES SOURCES fragments=39`
- `SPEC CHECK OK`

Gates: B0

### A1 Index and extract the vanilla sources (read-only on the game's archives)
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py index
node tools\gates\wp-023\check-evidence.mjs --step index
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py extract
node tools\gates\wp-023\check-evidence.mjs --step extract
```
Expected output:
- `INDEX OK sources=39 ...`
- `LIP ARCHIVES sfbgs003.esm: SFBGS003 - Main.ba2` and `LIP ARCHIVES starfield.esm: Starfield - FaceAnimation01.ba2, ...`
  (which lip-capable archives were read per plugin), then one `NO VANILLA LIP <path>` line per source with no lip
- `INDEX EVIDENCE OK`
- `EXTRACT OK files=...`
- `EXTRACT EVIDENCE OK`

A `PROBLEM no archive holds ...` line means the voiced-lines transcript and the installed game differ. Report it and
do not edit the cut spec.

Gates: B1, B2

### A2 Decode, and the offline player-line check (G-26c)
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py decode
node tools\gates\wp-023\check-evidence.mjs --step decode
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py playercheck
node tools\gates\wp-023\check-evidence.mjs --step player
```
Expected output:
- `DECODE OK files=39`
- `PLAYER PRECHECK <AUDIBLE|SILENT|MIXED> ...`
- `PLAYER EVIDENCE OK verdict=...`

If the verdict is SILENT, the vanilla player files hold no speech. G-26c then takes the text-prompt branch (N20 e),
and the player variants in session `lines` are expected silent.

Gates: B3, B4

### A3 Cut, filter, A/B clip
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py cut
node tools\gates\wp-023\check-evidence.mjs --step cut
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py filter
node tools\gates\wp-023\check-evidence.mjs --step filter
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py abclip
node tools\gates\wp-023\check-evidence.mjs --step abclip
```
Expected output:
- `CUT OK masters=15`, then `CUT EVIDENCE OK`
- `FILTER OK files=7`, then `FILTER EVIDENCE OK`
- `ABCLIP OK corr=...`, then `ABCLIP EVIDENCE OK`

The masters are at `E:\SFVoiceWork\WP023\masters\<line>.wav`, and the filtered ones at `<line>.<chain>.wav`. Each
has a `.joins.txt` with the join times in seconds. The A/B clip is `E:\SFVoiceWork\WP023\abclip\A-then-B.wav`.

Gates: B5, B6, B7

### A4 Convert every master (WwiseConsole, one unattended run)
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py convert
node tools\gates\wp-023\check-evidence.mjs --step convert
```
Expected output:
- `CONVERT OK files=15 seconds=...`
- `CONVERT EVIDENCE OK`

Gates: B8

### A5 Build, patch, compile the throwaway plugin
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py build
node tools\gates\wp-023\check-evidence.mjs --step build
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py patch
node tools\gates\wp-023\check-evidence.mjs --step patch
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py compile
node tools\gates\wp-023\check-evidence.mjs --step compile
```
Expected output:
- `BUILD OK SkTr_Proto_WP023.esm <sha256>`
- `PATCH OK ops=11 <sha256>`. The patched file's hash goes to `tests\gates\WP-023\proto\SkTr_Proto_WP023.esm.sha256`.
- `COMPILE OK`
- each step's `... EVIDENCE OK`

A compile error is reported with `tests\gates\WP-023\evidence\compile.txt`, not fixed here.

Gates: B9, B10, B11

### A6 Stage, deploy loose, put the WAVs out for the CK (MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py stage
node tools\gates\wp-023\check-evidence.mjs --step stage --before-lips
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py deploy --pack loose
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py lipstage
```
Expected output:
- `STAGE OK files=<24|28> ck_lips_missing=12 (expected before the CK lip run) lipless_vanilla=<4|0>`, exit 0. The 12
  missing CK lips are not a failure before W2: only C1's `--step stage` (B14) requires them.
- `LIPSTAGE OK wavs=13 generic_fallback=52 folders=...`. `lipstage` puts 13 WAVs into the mod at
  `Sound\Voice\SkTr_Proto_WP023.esm\<voice type>\<WEM File>.wav`, and a copy of each into every folder the previous
  `facefx-run.log` searched for it plus the four generic folders the CK fell back to (`GenericMaleEvenToned`,
  `GenericFemaleEvenToned` in b16; `GenericCrowdMale04`, `GenericCrowdFemale04` in b17); `--no-generic` skips the
  copies once a run shows the CK resolving the speaker folders:
  - 12 lines
  - one empty control WAV, `00239901.wav`. b16 PROVED the FaceFX compiler does not reject it (it compiles a flat
    2.2 KB lip), so its lip is the size floor of a failed lip (C1)
- `STAGE EVIDENCE OK` with `lipless_vanilla=<n> ck_lips_missing=12 (before the CK lip run)`.

Lipless vanilla lines. A row that copies a vanilla lip (`vanilla-renamed`) whose source has no `.ffxanim` in any
lip-capable archive of its plugin (face animation, or the Creation's `- Main` archive) is staged without a lip and
listed under `lipless_vanilla` in `stage.json`, but only for a WHOLE line staged `comms` or `PA` (no face on screen).
Any other missing vanilla lip (an in-person line, a TRIM or a splice, or a plugin whose lip archives were not read) is
a `PROBLEM` and `stage` exits 1. If `lipless_vanilla` is 0, the index found the lips (in `SFBGS003 - Main.ba2`) and
they were copied as usual.

Gates: B27

### A6 re-run after the 2026-12-17 finding (windowless; MO2 closed)
The first A6 (2026-12-17) exited 1: `index` had read only archives named `Voices` or `FaceAnimation`, and SFBGS003 has
no FaceAnimation archive (its archives are `Main`, `Textures` and `Voices_xx`), so its lips were never searched.
Re-run the index and everything after it that A6 needs, in one go:
```
git pull --ff-only
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py index
node tools\gates\wp-023\check-evidence.mjs --step index
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py extract
node tools\gates\wp-023\check-evidence.mjs --step extract
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py stage
node tools\gates\wp-023\check-evidence.mjs --step stage --before-lips
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py deploy --pack loose
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py lipstage
```
A2 to A5 need no re-run: decode, cut, filter, convert, build, patch and compile read only the `.wem` files, which did
not change. Commit `index.json`, `extract.json`, `stage.json`, `deploy-loose.json` and `lipstage.json` (E2), and report
the `LIP ARCHIVES`, `NO VANILLA LIP` and `LIPLESS` lines: they settle whether SFBGS003 ships lip files.

## Part W1: SF1Edit read for G-26b (opens a window that closes by itself; PC free), about 5 min

Before W1, close MO2, the game and the CK, and empty MO2 `overwrite` (sktr_xedit refuses otherwise).
```
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tests\gates\WP-023\bor\xedit\SkTr_WP023SharedInfo.pas -ProfileName SkTr-dev -Short -Out tests\gates\WP-023\evidence\g26b-sharedinfo.txt
node tools\gates\wp-023\check-evidence.mjs --step g26b
```
Expected output: `G26B EVIDENCE OK Starfield.esm: infos=... dnam=... troi=...`.

Then read the counts against the table in `docs\parts\WP-023\g26b-plan.md`, step 1. If the orchestrator changes
`tests\gates\WP-023\bor\proto\patches.json` because of them, re-run A5 and A6 before Part G.

If every `WEM File` leaf line is missing, the element path in the script is wrong ([Unverified] before this run).
Report the file; do not edit the script on bor.

Gates: B12

## Part W2: the CK lip run (GUI, a Stephen block), about 20 min

This is the only hand step. P8 found that LipGenerator output is editor data and does not move the mouth, so lips
come from the Creation Kit GUI. b16 (2026-12-17) ran it through pywinauto UIA from the shell (text only, no
screenshots); the record is `tests\gates\WP-023\evidence\w2\w2-ck-run.md`.

What the batch must cover: exactly the 13 WAVs `lipstage` put out (`lipstage.json`): the 12 `ck` rows of
`proto\voice-files.csv` (11 splices and the Agent No. 1 trim, WEM Files 00230101 to 00230c01) and the empty control
00239901. The byte copies, the Inevitable lines and the reference variants are not in the batch: they use the vanilla
lip renamed, or go lipless (comms) as A6 recorded. Before the block, `deploy --pack loose` and then `lipstage` must
have run (`LIPSTAGE OK wavs=13 generic_fallback=52 ...`; 13 in b16 and b17): **the WAVs must be in the mod before the CK starts** (b16: WAVs
copied in while the CK ran were not seen through MO2's VFS).

The menu path (PROVEN on bor b16, CK 1.16.244.0, Qt main window):
1. Close MO2.
2. Start the Creation Kit through MO2, profile `SkTr-ck`
   (`tools\pc\sktr_mo2.py run --profile SkTr-ck --exe-title "Creation Kit (dev)"`; the mod `SkTr-Proto-WP023` and
   the plugin `SkTr_Proto_WP023.esm` enabled in that profile for the block, lists backed up first and restored after).
3. Toolbar **Data**: select `SkTr_Proto_WP023.esm`, double-click its row (checks it), **Set as Active File**, **OK**.
   Loading takes about 1 min.
4. **Audio > Run FaceFX Compiler**. The Audio menu also holds `Process Local Voice WAVs` (do not use it: it converts
   the WAVs to .wem in place and writes no lip). Qt menus open only on a real click on the menu-bar item: a UIA Invoke
   of the menu action does not open the popup.
5. In the dialog, select `SkTr_Proto_WP023.esm` in **Loaded Files**, then **Compile**. This is the batch: one run per
   plugin, over every dialogue response of that plugin. A progress window shows the log and ends `Done!` (b16: about
   18 s for 26 files, 2 workers).
6. Save the progress window's text (UIA: the QPlainTextEdit's Value; or select all and copy) to
   `tests\gates\WP-023\evidence\w2\facefx-run.log`. Note the start and end time.
7. **File > Exit**.

Where the voice types come from. b16: the compiler looked for every response's WAV only under
`Data\Sound\Voice\SkTr_Proto_WP023.esm\GenericMaleEvenToned\` and `...\GenericFemaleEvenToned\`, never the
speaker's folder (`Could not find audio file ...GenericMaleEvenToned\00231201.wav` for the rows with no WAV), because
the proto INFOs named no speaker. The generator now writes each NPC INFO's Speaker (ANAM: the proto NPC of its voice
type). Whether the CK then looks in the speaker folder is [Inferred] until this run: the progress log names the
folders it searched. `lipstage` stages both, and `lipharvest` takes the speaker-folder lip first, else the fallback lip
of the speaker's sex, renamed into the speaker folder (`routes` in `lips.json`). b17 PROVED the next step: with ANAM
the CK resolved the speaker NPC, but those NPCs took Traits (voice type) from their crowd templates, so it searched
only `GenericCrowdMale04` / `GenericCrowdFemale04` and made 0 ffxanim. Since re-run 3 the NPCs carry their own voice
type, and `lipstage` also stages into every folder the previous run's log searched plus the four generic folders. The output lands in MO2 `overwrite`
under `Sound\Voice\SkTr_Proto_WP023.esm\<folder>\`; `lipharvest` moves it out to `E:\SFVoiceWork\WP023\ck-out\`.

Logs. The CK writes **no CreationKit.log** here (no CKPE log on this install, b16). The logs are:
- the progress window text (step 6)
- `E:\SkipTracerDev\Stock Game\Intermediate\ffxc_00.log` (male actor) and `ffxc_01.log` (female), the FaceFX
  compiler's own logs (`compiling N animations`, `*** build time`), with `Slice_0n.bat`, `.ffxcproj` and `.animset`
  files beside them

Gates: B13

## Part C: windowless (after W2), about 5 min

### C1 Harvest the lips, restage, redeploy (MO2 closed)
```
copy /Y "E:\SkipTracerDev\Stock Game\Intermediate\ffxc_00.log" tests\gates\WP-023\evidence\w2\ffxc_00.log
copy /Y "E:\SkipTracerDev\Stock Game\Intermediate\ffxc_01.log" tests\gates\WP-023\evidence\w2\ffxc_01.log
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py lipharvest --ck-log tests\gates\WP-023\evidence\w2\facefx-run.log --ck-log tests\gates\WP-023\evidence\w2\ffxc_00.log --ck-log tests\gates\WP-023\evidence\w2\ffxc_01.log
node tools\gates\wp-023\check-evidence.mjs --step lips
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py stage
node tools\gates\wp-023\check-evidence.mjs --step stage
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py deploy --pack loose
node tools\gates\wp-023\check-evidence.mjs --step deploy --pack loose
```
About the steps:
- `lipharvest` copies each `.ffxanim` into `E:\SFVoiceWork\WP023\lips\<voice type>\` (from the speaker folder, else
  from a fallback folder of the speaker's sex), deletes every staged WAV from the mod and moves the CK output out
  of MO2 `overwrite` into `E:\SFVoiceWork\WP023\ck-out\<time>\`. It prints
  `LIPHARVEST OK generated=13 of 13 routes=<speaker:n,generic:n> ck_ffxanim=<n> stale_ignored=<n> control_bytes=<n> min_real_bytes=<n> control_flat=True flat=none moved_out=<n>`.
- Since re-run 3 it takes only lips newer than `lipstage` and needs this run's `facefx-run.log` (newer than `lipstage`,
  at least 1 ffxanim copied). Otherwise it prints `LIPHARVEST FAIL ...` and `PROBLEM ...` lines, exits 3 and moves
  nothing (the WAVs stay for another CK run). b17: it took b16's lips while the CK had made none. An ffxc log older
  than `lipstage` is ignored (b17: the `copy` lines failed and the old copies were read).
- The control rule (B13): the empty WAV's lip is the size of a lip with no phoneme curves (b16: 2220 bytes against
  9168-24000 for the real lines). The control passes when it is rejected in the log with no lip, or when its lip is
  flat: the smallest real lip is at least twice its size. Any real lip under twice the control's size is a flat
  (failed) lip and fails B13. A miss is a finding, not a reason to edit the evidence.

Expected output:
- `LIPS EVIDENCE OK`
- `STAGE EVIDENCE OK`
- `DEPLOY LOOSE EVIDENCE OK`

Gates: B13, B14, B15

## Part G: game sessions (PC free: only after Stephen says "PC free"), about 25 min

Before G1:
- Close MO2, the game, the CK and SF1Edit, and empty MO2 `overwrite`.
- Turn the default sound output up and do not mute the game: the loopback records what the speakers play.
- Each run turns the mod and its plugin on for that session only and puts the lists back.
- `run --mode <n>` writes the mode into the deployed plugin's Global `SkTr_P023_G_Mode` for the session and puts
  the deployed plugin back after it (`plugin_mode` in `meta.json`, `restored=True` in the RUN line). b16: the bat's
  `set SkTr_P023_G_Mode to 1` after `coc` never reached the harness (all three sessions logged `mode=7`). The bat
  is only `coc NewAtlantisSpaceport`.
- The harness quest waits for the player's 3D and 10 s more, logs `ready`, waits 8 s with nothing said (the ambience
  window `measure` reads), logs `ambience`, plays its lines, logs `SKTR|DONE|P023|lines=<n>` and quits the game.
- The shell records the game audio and takes a window capture 1.5 s into each line (`--shots off` turns captures
  off; after 3 failed captures in a row the watcher stops and records why in `meta.json` `shots_status`). b16: every
  capture exited 2 because the session tag was passed as the capture epoch, which must be `E<n>`.
- Leave the game focused: `bAlwaysActive` is set, but a background mute setting would silence it.

### G1 Session lines (mode 7: G-26a lines, G-26b/c references and player lines, G-38 speaker model)
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py run --tag lines --mode 7
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py measure --tag lines
```
It must end `RUN EXIT 0 tag=lines mode=7 (plugin global 7.0, restored=True) ...`, then
`MEASURE tag=lines log=SkTr_Harness023.user.log mode=7 ambience=<dBFS> null_max=<score> lines=<n> played=<n>`.
`measure` reads only this session's log (never `SkTr_Harness023.before-run.log`, the previous session's copy that b16
measured) and finds each line by cross-correlating the WAV the game should play (speech band, 8 kHz) with the recording
and against every other test line (decoys); `rise_db` is kept for reference only.
- An exit 1 with a DONE line is still a result.
- An exit 5 or 7 (never started, killed) is reported, and retried at most once.

The recording is `E:\SFVoiceWork\WP023\sessions\lines.wav`, and the captures are in `...\sessions\shots-lines\`.

### G2 Session main (packing a: the Main archive, default compression, no loose file)
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py deploy --pack main
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py run --tag main --mode 1
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py measure --tag main
```

### G3 Session voices (packing b: a separate Voices_en archive, compression None)
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py deploy --pack voices
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py run --tag voices --mode 1
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py measure --tag voices
```

### G re-run 2 (after b16): the three sessions again
The sessions of Re-run 2 (below). Before them: Re-run 2 steps R1 to R3 done, MO2, the game, the CK and SF1Edit
closed, MO2 `overwrite` empty, Stephen has said "PC free". The new recordings replace the b16 ones in
`E:\SFVoiceWork\WP023\sessions\`.
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py run --tag lines --mode 7
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py measure --tag lines
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py deploy --pack main
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py run --tag main --mode 1
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py measure --tag main
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py deploy --pack voices
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py run --tag voices --mode 1
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py measure --tag voices
```
Each RUN line must show its own mode, `plugin global <mode>.0` and `restored=True`; each MEASURE line
`log=SkTr_Harness023.user.log` and its mode. If the window captures still fail, the RUN line says why (and the
session goes on); report the reason, and use `--shots off` on a retry only if the captures keep failing.

### G re-run 3 (after b17): the three sessions again
The sessions of Re-run 3 (below), the same commands as "G re-run 2", after Re-run 3 steps S1 to S4. Before them: MO2,
the game, the CK and SF1Edit closed, MO2 `overwrite` empty, Stephen has said "PC free".
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py run --tag lines --mode 7
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py measure --tag lines
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py deploy --pack main
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py run --tag main --mode 1
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py measure --tag main
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py deploy --pack voices
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py run --tag voices --mode 1
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py measure --tag voices
```
Each NPC `line` log line now ends `sex=<0|1> dist=<units>`: female voices must log `sex=1` (the NPC's own Female
flag, no Traits from its template).

## Part D: windowless, about 10 min

### D1 Decide from the evidence
```
node tools\gates\wp-023\check-evidence.mjs --step session --tag lines
node tools\gates\wp-023\check-evidence.mjs --step measure --tag lines
node tools\gates\wp-023\check-evidence.mjs --step heard --tag lines
node tools\gates\wp-023\check-evidence.mjs --step answers --tag lines
node tools\gates\wp-023\check-evidence.mjs --step deploy --pack main
node tools\gates\wp-023\check-evidence.mjs --step session --tag main
node tools\gates\wp-023\check-evidence.mjs --step heard --tag main
node tools\gates\wp-023\check-evidence.mjs --step deploy --pack voices
node tools\gates\wp-023\check-evidence.mjs --step session --tag voices
node tools\gates\wp-023\check-evidence.mjs --step heard --tag voices
```
`answers` prints the G-26b/G-26c/G-38 table: one PLAYED or silent per variant and per speaker-model way. Any of
these checks may fail, and that is the result. Do not edit the evidence.

If `measure` reports the ambience below -70 dBFS, the loopback heard nothing (the carried H8 finding). Every
"silent" is then meaningless:
1. Fix the output device or the mute.
2. Re-run that session once.

Gates: B16, B17, B18, B19, B20, B21, B22, B23, B24, B25

### D2 Re-cut loop (only if Stephen marks re-cut)
A re-cut changes only the knobs: a join's `gap_ms` and `xfade_ms`, and a cut's `pad_ms`. The cut times stay the
measured word times.
1. The cloud adds a `recut` block to `tests\gates\WP-023\testset\selection.json` and regenerates the cut spec
   (`make-testset.mjs`, cloud only).
2. Pull it, then on bor run: A3 `cut` and `filter`, A4, A6 `stage`, the C1 deploy and G1.

A re-cut line needs no new lip run if its words are unchanged and the timing moved less than about 50 ms. Otherwise,
run W2 again for that line.

## Part M: Stephen's marks (Stephen), about 30 min

Stephen fills in the marks:
1. He uses `docs\parts\WP-023\listening-sheet.md` (one row per line: what to listen for, and the mark box).
2. He listens in game or with `E:\SFVoiceWork\WP023\sessions\lines.wav` and the captures.
3. The orchestrator writes his marks, unchanged, into `tests\gates\WP-023\marks\marks.csv`, a copy of
   `marks-template.csv`.

Then:
```
node tools\gates\wp-023\check-marks.mjs
```
Expected output: `MARKS COMPLETE limit=<3|2> ...`.
- The limit is 2 when more than a quarter of the 7 in-person spliced lines are marked rewrite. The writer then
  restages those lines before WP-114.
- The manual gates are checked by the orchestrator from the marks and the captures. B35 (ship hail, scene, combat
  bark) needs CK authoring and stays open.

Gates: B26, B30, B31, B32, B33, B34, B35

## Part E: gate check and commit (windowless)

### E1 Gate check (through the redacting wrapper: the repo is public)
```
node tools\gates\wp-200\redact-gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-023\leaf-wp-023.2.md --out tests\gates\WP-023\evidence\gate-check-leaf-wp-023.2.txt
```
Approve only after reading every CHECK of the ledger and the scripts it calls (`tools\gates\wp-023\*.mjs`,
`tools\gates\wp-004\lint-ledger.mjs`).

### E2 Commit and push the text evidence (branch wp-023-voice)
```
git add tests\gates\WP-023\evidence tests\gates\WP-023\proto tests\gates\WP-023\leaf-wp-023.2.md
git commit -m "WP-023 leaf-wp-023.2 (bor): voice pipeline evidence, SF1Edit read, lips, three sessions"
git push origin wp-023-voice
```
Add the session's commit trailer lines. Never commit anything under `E:\SFVoiceWork\` or
`E:\SkipTracerDev\scratch\`, a `.wav`, `.wem`, `.ffxanim`, `.ba2`, `.esm` or `.pex`. `git status` must show only
text files under `tests\gates\WP-023\`.

## Re-run 2 (after bor b16, 2026-12-17)

The first full bor run (b16) found eight problems in the tools, not in the voice work. The cloud fix (this branch)
changes the generator, the harness, `wp023_voice.py` and the checkers:

| b16 finding | Fix |
|---|---|
| 1 FaceFX compiler looked only in GenericMale/FemaleEvenToned | every NPC INFO names its speaker NPC (ANAM); `lipstage` also stages the fallback folder of the speaker's sex, `lipharvest` takes the speaker-folder lip first, else the sex-matched fallback lip renamed |
| 2 the empty-WAV control compiled | the flat-lip rule: the control's lip is the size floor; a real lip under twice its size is a failed lip |
| 3 `measure` read `SkTr_Harness023.before-run.log` | only this session's log (never the before-run copy; START at or after the recording start) |
| 4 `ready` 1 s before the first line | the harness waits 8 s after `ready` and logs `ambience` |
| 5 lines rose 0-4 dB over -27 dBFS ambience | detector: the expected WAV's speech-band cross-correlation with the recording, against every other test line (decoys); null control on the ambience |
| 6 every session ran mode 7 | `run` writes the mode into the deployed plugin for the session and restores it |
| 7 `AgentNo1_a16 trim` "never logged" | it was logged as `v=Trim` (Papyrus strings ignore case); the checks compare variants without case |
| 8 every capture exited 2 | the capture epoch is `E23` (the tag was refused); failures recorded, `--shots off` |

What must run again, and what not:
- Not again: A1 index/extract, A2 decode/playercheck, A3 cut/filter/abclip, A4 convert, W1. Their inputs did not
  change (the masters, `.wem` files and the SF1Edit read stay valid).
- Again, windowless: A0 checks, A5 build, patch and compile (the records spec gained the INFO speakers and the harness
  its ambience wait), A6 stage, deploy loose and lipstage.
- Again, GUI: W2 (the lips, with the speaker-named plugin; also the first run of the scripted fallback and the
  flat-lip rule).
- Again, windowless: C1 (harvest, stage, deploy loose).
- Again, windows (PC free): G1, G2, G3 ("G re-run 2" in Part G).
- Again, windowless: D1, then E1 and E2.

### R1 Windowless: pull, checks, build, patch, compile (MO2 closed)
```
git fetch origin
git checkout wp-023-voice
git pull --ff-only
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-023\leaf-wp-023.2.md --manual B30,B31,B32,B33,B34,B35
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_spec.py check
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py build
node tools\gates\wp-023\check-evidence.mjs --step build
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py patch
node tools\gates\wp-023\check-evidence.mjs --step patch
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py compile
node tools\gates\wp-023\check-evidence.mjs --step compile
```
Expected: `LEDGER LINT OK manual=6`, `SPEC CHECK OK`, `BUILD OK ...`, `PATCH OK ops=11 ...`, `COMPILE OK`, and each
`... EVIDENCE OK`. The patched hash changes (the INFOs now carry ANAM): `patch` rewrites
`tests\gates\WP-023\proto\SkTr_Proto_WP023.esm.sha256`.

### R2 Windowless: stage, deploy loose, lipstage (MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py stage
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py deploy --pack loose
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py lipstage
```
Expected: `STAGE OK files=<n> ck_lips_missing=0 lipless_vanilla=4` (the b16 lips are still in
`E:\SFVoiceWork\WP023\lips\`; C1 replaces them), `DEPLOY OK ...`, `LIPSTAGE OK wavs=13 generic_fallback=13`.

### R3 GUI: the CK lip run (a Stephen block, or the UIA route of b16)
Part W2 steps 1 to 7, with the plugin R1 built. Save the progress text to
`tests\gates\WP-023\evidence\w2\facefx-run.log`, and write down whether the log names the speaker folders
(`...\crimsonfleetfemale01\...`) or only `GenericMaleEvenToned` / `GenericFemaleEvenToned`.

### R4 Windowless: harvest, restage, redeploy (MO2 closed)
Part C1, all of it (the two `copy` lines, `lipharvest` with the three `--ck-log` files, then `lips`, `stage`, `deploy
--pack loose` and their checks). Report the LIPHARVEST line: `routes=` says whether the speaker-named INFOs fixed the
CK's lookup (route `speaker`) or the fallback was used (route `generic`).

### R5 Windows: the sessions
"G re-run 2" in Part G (PC free).

### R6 Windowless: decide, gate check, commit
```
node tools\gates\wp-023\check-evidence.mjs --step lips
node tools\gates\wp-023\check-evidence.mjs --step stage
node tools\gates\wp-023\check-evidence.mjs --step deploy --pack loose
node tools\gates\wp-023\check-evidence.mjs --step session --tag lines
node tools\gates\wp-023\check-evidence.mjs --step measure --tag lines
node tools\gates\wp-023\check-evidence.mjs --step heard --tag lines
node tools\gates\wp-023\check-evidence.mjs --step answers --tag lines
node tools\gates\wp-023\check-evidence.mjs --step deploy --pack main
node tools\gates\wp-023\check-evidence.mjs --step session --tag main
node tools\gates\wp-023\check-evidence.mjs --step heard --tag main
node tools\gates\wp-023\check-evidence.mjs --step deploy --pack voices
node tools\gates\wp-023\check-evidence.mjs --step session --tag voices
node tools\gates\wp-023\check-evidence.mjs --step heard --tag voices
node tools\gates\wp-200\redact-gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-023\leaf-wp-023.2.md --out tests\gates\WP-023\evidence\gate-check-leaf-wp-023.2.txt
git add tests\gates\WP-023\evidence tests\gates\WP-023\proto tests\gates\WP-023\leaf-wp-023.2.md
git commit -m "WP-023 leaf-wp-023.2 (bor): re-run 2 after the b16 fixes"
git push origin wp-023-voice
```
Report the detector numbers (`score`, `decoy_max`, `envelope_score`, `null_control.max_score` in `measure-*.json`):
its thresholds (score at least 0.10 and at least twice the best decoy) are [Inferred] from synthetic tests, and `measure` can be re-run on the same
recordings, without a window, if the orchestrator retunes them. If every line is "silent", the vanilla byte copies
too, while `rise_db` and `envelope_score` still show sound, the game's processing breaks waveform correlation: report
it with the numbers and do not re-run the sessions. A failing check is the result; do not edit the evidence. Add the
commit trailer lines as in E2.

## Re-run 3 (after bor b17, 2026-12-17)

b17 (re-run 2) found three problems. All three are in the tools, not in the voice work. The numbers are in
`docs\parts\WP-023\b17-analysis.md`.

| b17 finding | Cause | Fix (this branch) |
|---|---|---|
| 1 CK lip run: 0 ffxanim; searched only GenericCrowdMale04/Female04 | the speaker NPCs took **Traits** from their crowd templates, and Traits carry the voice type (GenericCrowd*04, the templates' own) | the NPCs drop Traits: own VTCK, Female flag, height 1.0 byte-patched (`patch`: 11 more ops; verified E_TEMPLATE_VOICE/E_VOICE/E_SEX/E_NO_HEIGHT); `lipstage` also stages into every folder the previous `facefx-run.log` searched plus GenericMale/FemaleEvenToned and GenericCrowdMale04/Female04 |
| 2 `lipharvest` false pass on b16's lips | it took any lip in the speaker folders | only lips newer than `lipstage`, and this run's `facefx-run.log` (newer than `lipstage`, at least 1 ffxanim) required; else exit 3, nothing moved; `lips.json` format /3 |
| 3 only the player line detected; null control 0.137-0.150 over 0.10 | the NPC lines were silent (the same template voice type in game [Inferred]); the threshold 0.10 was under the real ambience's chance scores (crowd speech: decoys up to 0.286) | the NPC fix above; `NCC_MIN` 0.35 from b17's real scores (the player line 0.728); `check-evidence` refuses a threshold under 0.35 |

What runs again: everything from the build on. Not again: A1 to A4 and W1 (sources, masters, .wem and the SF1Edit read
are unchanged).

### S1 Windowless: pull, checks, build, patch, compile, stage, deploy loose, lipstage (MO2 closed)
```
git fetch origin
git checkout wp-023-voice
git pull --ff-only
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_spec.py check
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py build
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py patch
node tools\gates\wp-023\check-evidence.mjs --step patch
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py compile
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py stage
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py deploy --pack loose
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py lipstage
```
Expected: `SPEC CHECK OK`, `BUILD OK ...`, `PATCH OK ops=22 ...`, `PATCH EVIDENCE OK`, `COMPILE OK`, `STAGE OK ...`,
`DEPLOY OK ...`, and
`LIPSTAGE OK wavs=13 generic_fallback=52 folders=GenericCrowdFemale04,GenericCrowdMale04,GenericFemaleEvenToned,GenericMaleEvenToned`.
`lipstage` reads b17's committed `facefx-run.log` before S2 replaces it.

### S2 GUI: the CK lip run (a Stephen block, or the UIA route of b16)
Part W2, steps 1 to 7. Start the CK only after S1. Save the progress text over
`tests\gates\WP-023\evidence\w2\facefx-run.log`. Note which folders its `Could not find` lines name and the
`<n> ffxanim files successfully copied` count. Expected: the speaker folders (`crimsonfleetfemale01`, ...) or no
`Could not find` for the 13 staged files, and 13 or more ffxanim. If it again names only generic folders, the fallback
copies are there and `lipharvest` takes them by sex.

### S3 Windowless: harvest, restage, redeploy (MO2 closed)
Part C1, all of it. `LIPHARVEST OK ... ck_ffxanim=<n>` with `<n>` at least 13, then `LIPS EVIDENCE OK`. A
`LIPHARVEST FAIL` (exit 3) means no lip of this run was found: report its PROBLEM lines and do not go on to the
sessions.

### S4 Windows: the sessions
"G re-run 3" in Part G (PC free).

### S5 Windowless: decide, gate check, commit
Part D1, then:
```
node tools\gates\wp-200\redact-gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-023\leaf-wp-023.2.md --out tests\gates\WP-023\evidence\gate-check-leaf-wp-023.2.txt
git add tests\gates\WP-023\evidence tests\gates\WP-023\proto tests\gates\WP-023\leaf-wp-023.2.md
git commit -m "WP-023 leaf-wp-023.2 (bor): re-run 3 after the b17 fixes"
git push origin wp-023-voice
```
Report:
- the LIPHARVEST line and the folders S2's log names
- each MEASURE line (`null_max` must be under 0.35)
- whether NPC lines now PLAY (`heard`)

If the NPC lines are still silent while the player line plays, the template voice type is not the whole cause.
`measure` can be re-run on the recordings without a window, and
`.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_recheck.py --session lines=E:\SFVoiceWork\WP023\sessions\lines.wav --session main=E:\SFVoiceWork\WP023\sessions\main.wav`
gives the master-free numbers. Report both and do not re-run the sessions. Add the commit trailer lines as in E2.
