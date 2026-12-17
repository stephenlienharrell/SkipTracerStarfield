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
- `LIPSTAGE OK wavs=13`. `lipstage` puts 13 WAVs into the mod at
  `Sound\Voice\SkTr_Proto_WP023.esm\<voice type>\<WEM File>.wav`:
  - 12 lines
  - one empty control WAV, `00239901.wav`, which the FaceFX compiler must reject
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
come from the Creation Kit GUI.

What the batch must cover: exactly the 13 WAVs `lipstage` put out (`lipstage.json`): the 12 `ck` rows of
`proto\voice-files.csv` (11 splices and the Agent No. 1 trim, WEM Files 00230101 to 00230c01) and the empty control
00239901, which must fail. The byte copies, the Inevitable lines and the reference variants are not in the batch: they
use the vanilla lip renamed, or go lipless (comms) as A6 recorded. Before the block, A6 must have ended `STAGE OK` and
`LIPSTAGE OK wavs=13`. Stephen's part is steps 2 to 7 (about 20 min); write down the menu path used, the start and end
times, and where the CK log is.

1. Close MO2.
2. Start the Creation Kit through MO2, profile `SkTr-ck`.
3. Load `SkTr_Proto_WP023.esm` as the active file (the mod `SkTr-Proto-WP023` must be enabled in that profile for
   the block).
4. Open quest `SkTr_P023_Harness`, tab Dialogue Views or Player Dialogue. Its topics are
   `SkTr_P023_T01_*` ... `SkTr_P023_T99_LipFail`.
5. Generate the lip files for every INFO in one batch.
   - If no batch command exists, use each response's **Generate Lip File** button.
   - Record which way was used, and the start and end time.
   - The exact menu path in the Starfield CK is [Unverified]. Write down what it is called.
6. The CK writes `<WEM File>.ffxanim` next to each WAV, in MO2 `overwrite` or the mod. The control `00239901` must
   fail.
7. Close the CK.
8. Note where its log is. With CKPE that is usually `CreationKit.log` next to the CK; also check
   `Documents\My Games\Starfield\Logs`. Pass every log file to `--ck-log` below.

Gates: B13

## Part C: windowless (after W2), about 5 min

### C1 Harvest the lips, restage, redeploy (MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py lipharvest --ck-log "E:\SkipTracerDev\Stock Game\CreationKit.log"
node tools\gates\wp-023\check-evidence.mjs --step lips
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py stage
node tools\gates\wp-023\check-evidence.mjs --step stage
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py deploy --pack loose
node tools\gates\wp-023\check-evidence.mjs --step deploy --pack loose
```
About the steps:
- `lipharvest` copies each `.ffxanim` into `E:\SFVoiceWork\WP023\lips\` and deletes the WAVs from the mod. It prints
  `LIPHARVEST generated=12 of 13 control_failed_in_log=True`.
- If the control did not fail in the log, B13 stays unmet. That is a finding, not a reason to edit the evidence.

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
- The bat starts with `coc NewAtlantisSpaceport` and sets `SkTr_P023_G_Mode`. The harness quest waits for the
  player's 3D and 10 s more, plays its lines, logs `SKTR|DONE|P023|lines=<n>` and quits the game.
- The shell records the game audio and takes a window capture 1.5 s into each line.
- Leave the game focused: `bAlwaysActive` is set, but a background mute setting would silence it.

### G1 Session lines (mode 7: G-26a lines, G-26b/c references and player lines, G-38 speaker model)
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py run --tag lines --mode 7
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py measure --tag lines
```
It must end `RUN EXIT 0`, then `MEASURE tag=lines ambience=<dBFS> lines=<n> played=<n>`.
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
