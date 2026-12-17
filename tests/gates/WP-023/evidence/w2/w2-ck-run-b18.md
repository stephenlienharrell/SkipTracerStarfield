# WP-023 S2 (W2) on bor, b18 re-run 3 (2026-12-17): CK lip run with own-voice-type speaker NPCs, pywinauto UIA

Same route as b16 (`w2-ck-run.md`), text only, no screenshots. Times UTC.

- S1 before the CK started: `PATCH OK ops=22`, `LIPSTAGE OK wavs=13 generic_fallback=52
  folders=GenericCrowdFemale04,GenericCrowdMale04,GenericFemaleEvenToned,GenericMaleEvenToned`.
- 23:39:40 `tools\pc\sktr_mo2.py run --profile SkTr-ck --exe-title "Creation Kit (dev)"` (mod and plugin enabled in
  SkTr-ck for the block; lists backed up first and restored after, hashes equal).
- 23:40:55 Data: SkTr_Proto_WP023.esm selected, row double-clicked, Set as Active File, OK. Load about 1.5 min.
- 23:42:49-23:42:53 **Audio > Run FaceFX Compiler**, Loaded Files `Starfield.esm, SFBGS003.esm, SkTr_Proto_WP023.esm`,
  SkTr_Proto_WP023.esm selected, Compile. Progress text saved as `facefx-run.log` (this folder), ends `Done!`.
- The first File > Exit attempt did nothing while the two FaceFX dialogs were open (UIA `close()` did not close them);
  clicking each dialog's Close button, then File > Exit, closed the CK; MO2 exited with it.

## Result
- **`13 ffxanim files successfully copied`**, `Skipped 12 responses with missing audio files`, 8 workers (ffxc_00 to
  ffxc_07 in `Stock Game\Intermediate\`; C1 copies 00 and 01 as written).
- `Could not find` lines now name the speaker folders: `SFBGS003_NPCFInevitable` (5), `EclipticFemale01` (2),
  `NPCMDelgado` (3), and `GenericMaleEvenToned` / `GenericFemaleEvenToned` only for FD230F01 (the player line, not a
  ck row). No GenericCrowd*04 folder is named. None of the 13 staged ck files is missing.
- 12 lips written into the mod's speaker folders (crimsonfleetfemale01, crimsonfleetmale01, eclipticfemale01,
  genericfemale10, genericmale02, genericmale03, genericmalerough, marinemale01, sfbgs003_npcxagentno1), 9168-24000
  bytes; the control 00239901 went to MO2 overwrite `CrimsonFleetMale01\00239901.ffxanim`, 2220 bytes (flat).
