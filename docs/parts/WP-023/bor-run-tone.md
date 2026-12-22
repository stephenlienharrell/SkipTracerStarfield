# WP-023 on bor: the tone run (leaf-wp-023.5)

Written by leaf-wp-023.4 (cloud, 2026-12-21). Ledger: `tests/gates/WP-023/leaf-wp-023.5.md`. Branch: `wp-023-tone`.

Why: Stephen heard the b20 splice of clip 1 and said it "combines yelling and talking all into one sentence". From now
on the picker (`tests/gates/WP-023/bor/wp023_pick.py`) refuses any set of pieces that does not share one delivery
class, for every SPLICE line of `docs/dialogue-index.csv`. A cut inside a recording must also sit in a measured pause:
b20's stray syllables (lines 01, 02, 08, 09) all sat at cuts with no pause. Analysis: `docs/parts/WP-023/tone-analysis.md`.

## How to run it

Every command runs in **cmd.exe** from `E:\SkipTracerDev\repo`. Python runs only through `.venv\Scripts\python.exe`,
except the speech recognizer, which `wp023_delivery.py select` starts itself through `py -I` (the Python with
faster-whisper, as in b20).

| Part | Kind | Needs | Time |
|---|---|---|---|
| T | windowless | nothing (Stephen may use the PC) | about 1-2 h [Inferred: features re-reads every base-game file of 10 voices] |
| L | windowless | MO2 closed | about 10 min |
| W | **opens a window** (Creation Kit, GUI) | a Stephen block, or the UIA route of b16 | about 20 min |
| C | windowless | MO2 closed | about 5 min |
| G | **opens a window** (the game, paced by Stephen) | PC free, Stephen at the PC with sound on | about 20-40 min |
| E | windowless | nothing | about 5 min |

**The interim test is ready after Part T.** Stephen can play the WAVs in `E:\SFVoiceWork\WP023\delivery-ab-tone\` (see
`README.txt` there) before any game runs. Parts L to G only put the same new cuts into the game.

Rules, the same as `bor-run.md`:
- Audio never enters git. WAVs, `.wem` and `.ffxanim` files stay under `E:\SFVoiceWork\WP023\`.
- Only text goes into `tests\gates\WP-023\delivery\` and `tests\gates\WP-023\evidence-tone\`.
- No AI voice or generated audio. Every sound is a vanilla recording, cut and joined. The speech recognizer only measures (it ranks finished sets).
- The tone run writes its evidence to `tests\gates\WP-023\evidence-tone\` through `set SKTR_WP023_EVIDENCE=evidence-tone`,
  so leaf-wp-023.2's evidence stays as its gates checked it. Set it once in each new cmd window before any
  `wp023_voice.py` step.
- Gate-check output goes into the repo only through the redacting wrapper.

## Part T: windowless (start at once), about 1-2 h

### T0 Branch and tests
```
git fetch origin
git checkout wp-023-tone
git pull --ff-only
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-023\leaf-wp-023.5.md --manual T9,T10
node tools\gates\wp-141\records\run-py-tests.mjs --dir tests\gates\WP-023\bor --min 73
node tools\gates\wp-023\check-tone.mjs --step runsheet
```
Expected:
- `LEDGER LINT OK manual=2`
- `ran=73` (or more), then `RECORDS PY TESTS OK`
- `TONE RUNSHEET OK commands=<n>`

### T1 Measure every spliced voice again (adds the 5 ms track for the cut valleys, and the two voices b20 did not measure)
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_delivery.py features --jobs 8
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_delivery.py classify
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_delivery.py sentences
```
Expected:
- one `FEATURES <voice> files=<n>` line for each of the 10 voices, then `FEATURES OK`. The 10 voices are
  crimsonfleetfemale01, crimsonfleetmale01, eclipticfemale01, eclipticmale01, genericfemale10, genericmale02,
  genericmale03, genericmalerough, marinemale01 and spacermale01.
- 10 classify rows, then `CLASSIFY OK`. In `tests\gates\WP-023\delivery\classes.json`, eclipticfemale01 has
  `"radio": true`. Report every voice's `voiced_share` and `radio`, and each `separation_auc`.
- 10 `SENTENCES <voice> sentences=<n> edges=<n>` lines, then `SENTENCES OK voices=10`

If `features` prints `PROBLEM <file>` for a voice whose decoded WAVs are not under `E:\SFVoiceWork\wav\<voice>\` (for
spacermale01 and eclipticmale01, [Inferred] present from the 2026-12-08 timing run), stop and report it. Do not decode
anything new.

### T2 Coverage of the whole dialogue index, measured
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_delivery.py coverage
node tools\gates\wp-023\check-tone.mjs --step coverage --file tests\gates\WP-023\delivery\coverage-bor.json --measured
```
Expected:
- `COVERAGE OK voiced=422 whole=252 trim=11 splice=159 splice_measured=159 ...`. Report the whole line: it gives
  `splice_single_measured`, `splice_none_measured` and `single_today`.
- `COVERAGE OK voiced=422 ...`

### T3 Pick the test lines and the rewrite options again, built and heard
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_delivery.py select
node tools\gates\wp-023\check-tone.mjs --step proposal
```
Expected:
- one line per test line and per option (`<key>  <text> -> <result> <class> heard='...'`)
- `CALIBRATION Mags_a1:<match>:<refused|kept> ...`: for each of b20's re-picked sets, whether the new rules refuse it.
  The sets the recognizer heard wrong in b20 (01, 02, 08, 09) should say `refused`.
- `SELECT OK lines=10 consistent=<n> one_tone=<n> none=<n> options=17 options_built=<n>`
- `PROPOSAL OK lines=10 ...`. If it fails with `E_CALIB`, a stray-syllable set from b20 passes the new edge rule:
  report `tests\gates\WP-023\delivery\edge-calibration.json` (the dips at its cuts) and go on. The cloud then sets
  `MIN_DIP_DB` from those numbers.

### T4 The interim test for Stephen: A/B WAVs, no game
```
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_delivery.py ab
node tools\gates\wp-023\check-tone.mjs --step ab
```
Expected:
- `AB OK E:\SFVoiceWork\WP023\delivery-ab-tone files=<n>`
- `AB OK files=<n> folder=E:\SFVoiceWork\WP023\delivery-ab-tone`

Then tell Stephen: the folder `E:\SFVoiceWork\WP023\delivery-ab-tone\` holds, per test line, `NN_<line>_B20.wav` (what
he heard in the game) and `NN_<line>_TONE.wav` (the new cut), plus `NN_<line>_option-A.wav` and so on for the rewrite
options. Each option is in `plan/asks/2026-12-21-voice-rewrite-options.md`, where he picks the wording.

### T5 Commit the text results now, so the cloud and Stephen see them before the game parts
```
git add tests\gates\WP-023\delivery
git commit -m "WP-023 tone run (bor): measured delivery for 10 voices, coverage, tone picks, A/B list"
git push origin wp-023-tone
```
Add the session's commit trailer lines. `git status` must show only text files under `tests\gates\WP-023\`.

## Part L: windowless (MO2 closed): the new masters, filters, conversion, staging, about 10 min
```
set SKTR_WP023_EVIDENCE=evidence-tone
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_delivery.py seed
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_delivery.py masters
node tools\gates\wp-023\check-tone.mjs --step masters
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py filter
node tools\gates\wp-023\check-evidence.mjs --step filter --dir tests\gates\WP-023\evidence-tone
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py convert
node tools\gates\wp-023\check-evidence.mjs --step convert --dir tests\gates\WP-023\evidence-tone
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py stage
node tools\gates\wp-023\check-evidence.mjs --step stage --before-lips --dir tests\gates\WP-023\evidence-tone
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py deploy --pack loose
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py lipstage
```
Expected:
- `SEED OK files=<n> into ...evidence-tone`
- `MASTERS OK new=<n> kept_b20=<n> (...)`: lines with no one-tone set keep their b20 master until Stephen picks a
  wording (05, 10 and 11 expected), then `MASTERS OK new=<n> kept_b20=...`
- `FILTER OK files=7`, `CONVERT OK files=15 ...`, `STAGE OK ... ck_lips_missing=12 ...`, `DEPLOY OK ...`,
  `LIPSTAGE OK wavs=13 ...`, and each `... EVIDENCE OK`

In b24 lines 05 and 10 got Stephen's picked wording (`tests/gates/WP-023/delivery/rewrite-options.json`, `chosen`). The
plugin was rebuilt for the two texts (`build`, `patch`, `compile`, all with `SKTR_WP023_EVIDENCE=evidence-tone`); INFOs and
WEM File numbers did not change. Any later pick needs the same three steps before `stage`.

## Part W: GUI, the CK lip run (a Stephen block, or the UIA route of b16), about 20 min

The new masters have new timing, so their lips must be made again. Follow `bor-run.md` Part W2, steps 1 to 7,
unchanged, with one difference: save the progress window's text to
`tests\gates\WP-023\evidence-tone\w2\facefx-run.log` (not `evidence\w2`). Start the CK only after Part L
(`LIPSTAGE OK`): the WAVs must be in the mod before the CK starts.

## Part C: windowless (after W, MO2 closed): harvest the lips, restage, redeploy, about 5 min
```
set SKTR_WP023_EVIDENCE=evidence-tone
copy /Y "E:\SkipTracerDev\Stock Game\Intermediate\ffxc_00.log" tests\gates\WP-023\evidence-tone\w2\ffxc_00.log
copy /Y "E:\SkipTracerDev\Stock Game\Intermediate\ffxc_01.log" tests\gates\WP-023\evidence-tone\w2\ffxc_01.log
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py lipharvest --ck-log tests\gates\WP-023\evidence-tone\w2\facefx-run.log --ck-log tests\gates\WP-023\evidence-tone\w2\ffxc_00.log --ck-log tests\gates\WP-023\evidence-tone\w2\ffxc_01.log
node tools\gates\wp-023\check-evidence.mjs --step lips --dir tests\gates\WP-023\evidence-tone
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py stage
node tools\gates\wp-023\check-evidence.mjs --step stage --dir tests\gates\WP-023\evidence-tone
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py deploy --pack loose
node tools\gates\wp-023\check-evidence.mjs --step deploy --pack loose --dir tests\gates\WP-023\evidence-tone
```
Expected:
- `LIPHARVEST OK generated=13 of 13 ...`, then `LIPS EVIDENCE OK`
- `STAGE EVIDENCE OK`
- `DEPLOY LOOSE EVIDENCE OK`

A `LIPHARVEST FAIL` (exit 3) means no lip from this CK run was found. Report its PROBLEM lines and stop before Part G.

## Part G: the paced listening session (opens a window: the game; PC free, Stephen at the PC), about 20-40 min

Before G: close MO2, the CK and SF1Edit, and empty MO2 `overwrite`. Turn the sound up. The game starts in the test cell
`qasmoke` (quiet, no crowd). Before each clip a label shows `Clip N/42: speaker - what it tests`. After each clip a box
asks **Continue**, **Repeat** or **Stop**. Stephen takes his time: the session waits up to an hour.
```
set SKTR_WP023_EVIDENCE=evidence-tone
.venv\Scripts\python.exe tests\gates\WP-023\bor\wp023_voice.py run --tag tone --mode 15 --cell qasmoke --timeout 3600 --shots off
node tools\gates\wp-023\check-tone.mjs --step session
```
Expected:
- `RUN EXIT ... tag=tone mode=15 (plugin global 15.0, restored=True) ...` (the exit code is 1 when Stephen ends with
  Stop: that is fine)
- `SESSION OK said=<n> choices=<n>`

State after b24: lines 03, 05 and 10 play new one-tone cuts; 05 is now "Enough. Stand down." and 10 "You're not walking
out." (the listening sheet still prints the old wording for these two, because it is made from `cutspec.json`). The other
seven spliced lines still play the b20 cut, line 11 included. He can press Continue on them.
`check-evidence --step session` is not used here: it counts each clip once, and Repeat or Stop is expected.

Stephen's marks go into `tests\gates\WP-023\marks\marks.csv` as in `bor-run.md` Part M: one row per line, pass,
re-cut or rewrite.

## Part E: windowless: gate check and commit, about 5 min
```
node tools\gates\wp-200\redact-gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-023\leaf-wp-023.5.md --out tests\gates\WP-023\evidence-tone\gate-check-leaf-wp-023.5.txt
git add tests\gates\WP-023\delivery tests\gates\WP-023\evidence-tone tests\gates\WP-023\leaf-wp-023.5.md
git commit -m "WP-023 tone run (bor): new masters, lips and the paced session"
git push origin wp-023-tone
```
Expected:
- the gate-check summary, with T9 and T10 (Stephen's listening) manual
- a commit of text files only, pushed

Approve only after reading every CHECK of the ledger and the scripts it calls. Add the session's commit trailer lines.
Never commit anything under `E:\SFVoiceWork\`, nor any `.wav`, `.wem`, `.ffxanim`, `.ba2` or `.esm` file.

## Report back
- T1: per voice `voiced_share`, `radio`, `separation_auc` and the class counts
- T2: the `COVERAGE OK` line: how many of the 422 lines can be built in one delivery, measured
- T3: the `CALIBRATION` and `SELECT OK` lines, and each test line's result and heard text
- T4: the folder Stephen listens to
- L, C, G: each OK line, `LIPHARVEST`, the `RUN EXIT` line and `SESSION OK`
- any FAIL or PROBLEM line as it stands. A failing check is the result: do not edit the evidence.
