# WP-023 R3 (W2) on bor, b17 re-run 2 (2026-12-17): CK lip run with the speaker-named plugin, pywinauto UIA

Same route as b16 (`w2-ck-run.md`), text only, no screenshots. Times UTC.

- R2 before the CK started: `LIPSTAGE OK wavs=13 generic_fallback=13` (26 WAVs in the mod: the speaker folders and
  GenericMale/FemaleEvenToned).
- 22:41:43 `tools\pc\sktr_mo2.py run --profile SkTr-ck --exe-title "Creation Kit (dev)"` (mod and plugin enabled in
  SkTr-ck for the block; lists backed up first and restored after, hashes equal).
- 22:42:58 Data: SkTr_Proto_WP023.esm selected, row double-clicked, Set as Active File, OK. Load about 1 min.
- 22:44:35-22:44:39 **Audio > Run FaceFX Compiler**, Loaded Files `Starfield.esm, SFBGS003.esm, SkTr_Proto_WP023.esm`,
  SkTr_Proto_WP023.esm selected, Compile. Progress text saved as `facefx-run.log` (this folder), ends `Done!`.
- CK closed with File > Exit (pid 21408); MO2 exited with it. MO2 overwrite empty after.

## Result
- **`Skipped 25 responses with missing audio files`, `0 ffxanim files`.** With the INFOs naming their speaker (ANAM),
  the compiler no longer looks in `GenericMaleEvenToned` / `GenericFemaleEvenToned` for the ck rows, and not in the
  speaker voice folders either: it looks in **`GenericCrowdMale04`** and **`GenericCrowdFemale04`**
  (e.g. `...\SkTr_Proto_WP023.esm\GenericCrowdFemale04\00230101.wav` for FD230101, `...\GenericCrowdMale04\00230c01`
  for the Agent No. 1 trim, `...\GenericCrowdMale04\00239901.wav` for the control). Only FD230F01 (not a ck row)
  still names GenericMale/FemaleEvenToned. The log names no speaker folder (`crimsonfleetfemale01` etc.).
- No ffxc run: `Stock Game\Intermediate\` was cleared by the CK and left empty, so there are no new `ffxc_00.log` /
  `ffxc_01.log` (the C1 `copy` lines failed; the b16 copies in this folder are unchanged and were what `lipharvest`
  read as `--ck-log`).
- C1 `lipharvest` then found **the b16 lips** that b16 had copied by hand beside each staged WAV in the mod's speaker
  folders (mtimes 21:50:19-21:50:20Z, b16 run 3), so `lips.json` reports `generated=12 routes=speaker:12` and
  `control=rejected` (the control's "Could not find ...00239901.wav" line). **No lip was made in this run**; the
  `LIPS EVIDENCE OK` is a false pass. The sessions ran with the b16 lips.
