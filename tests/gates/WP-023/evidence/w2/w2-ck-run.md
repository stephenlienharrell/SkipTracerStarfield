# WP-023 Part W2 on bor (b16, 2026-12-17): CK lip run driven by pywinauto UIA

Driven from the shell with pywinauto 0.6.9 (UIA backend, text only, no screenshots). Times UTC.

## Method (menu path)
1. 21:31:10 `tools\pc\sktr_mo2.py run --profile SkTr-ck --exe-title "Creation Kit (dev)"` (mod `SkTr-Proto-WP023` and
   plugin `SkTr_Proto_WP023.esm` enabled in SkTr-ck for the block; the profile lists were backed up first and restored
   after). CK 1.16.244.0 main window is Qt (`CreationKitMainWindow`); menu bar items: File, Edit, View, Docks, Galaxy,
   World, Terrain, NavMesh, Character, Gameplay, Audio, Help.
2. Toolbar `Data` -> Win32 dialog `Data` (#32770). Select `SkTr_Proto_WP023.esm`, double-click the row (checks it; the
   check is the item image index), `Set as Active File`, `OK`. Load about 1 min.
3. **Audio** menu items: `Animation Sound Tag Overrides...`, `Process Local Voice WAVs`, `Build Soundbank for Active
   File`, `Reload Wwise Data`, `Run FaceFX Compiler`. Menus open only with a real click on the menu-bar item (UIA
   Invoke on the QAction does not open the popup).
4. **`Audio > Run FaceFX Compiler`** opens `DialogRunFaceFXCompiler` ("Loaded Files" list: Starfield.esm, SFBGS003.esm,
   SkTr_Proto_WP023.esm). Select `SkTr_Proto_WP023.esm`, button `Compile`. A progress window
   (`DialogRunFaceFXCompiler_Progress`) shows the log in a QPlainTextEdit (read through UIA Value) and ends `Done!`.
   This is the batch: one run per plugin, over every dialogue response of that plugin.

## What happened
- 21:36:28 `Audio > Process Local Voice WAVs` (tried first): converted the 12 non-empty WAVs to .wem in place in the mod
  (overwrote the WwiseConsole .wem files; `deploy --pack loose` in C1 restored them), wrote `Wwise.dat` per voice
  folder and a 0-byte `00239901.wem` into MO2 overwrite. No .ffxanim. (Those overwrite files were moved out to
  `E:\SFVoiceWork\WP023\ck-out-b16\`.)
- 21:37:46 run 1 of the FaceFX compiler: `Skipped 48 responses with missing audio files`, `0 ffxanim files`. The
  compiler looks for every response's WAV under `Data\Sound\Voice\SkTr_Proto_WP023.esm\GenericMaleEvenToned\` and
  `...\GenericFemaleEvenToned\` only, never under the speaker voice types (`crimsonfleetfemale01`, ...): it does not
  resolve the speaker of the proto INFOs (the harness speaks them by `Say` from script), so it falls back to the two
  default voice types. Run 2 (21:45) the same: WAVs copied into those two folders after the CK started are not seen
  through MO2's VFS.
- CK closed (File > Exit) and restarted with the WAV copies in `GenericMaleEvenToned` / `GenericFemaleEvenToned` in the
  mod. **21:50:09-21:50:27 run 3: `26 ffxanim files successfully copied`** (13 WAVs x 2 voice types, actors
  `StarfieldHumanMale.facefx` / `StarfieldHumanFemale.facefx`, 2 workers, about 18 s; `Skipped 22 responses` = the
  non-ck rows with no WAV). Output went to MO2 `overwrite\Sound\Voice\SkTr_Proto_WP023.esm\Generic*EvenToned\`.
- The gender-matched file (female: crimsonfleetfemale01, eclipticfemale01, genericfemale10; male: the rest, Agent No. 1
  speaker template is a man) was copied next to each staged WAV in the mod, the Generic* outputs and WAV copies moved
  to `E:\SFVoiceWork\WP023\ck-out-b16\`, then C1 `lipharvest` ran. Male and female outputs differ for every line.
- **The empty control `00239901` did not fail**: ffxc compiled it (`Build: 1 succeeded, 0 failed`, 2220/2256-byte
  .ffxanim). B13's control expectation is not met.

## Logs
- The CK writes no CreationKit.log here (no CKPE log for this run). The compiler log is the progress window text:
  `facefx-run3.log` (this folder). The FaceFX compiler's own logs are `E:\SkipTracerDev\Stock Game\Intermediate\ffxc_00.log`
  (male) and `ffxc_01.log` (female), copied here, with `Slice_0n.bat` / `.ffxcproj` and `.animset` files beside them.
- Runs 1 and 2 logs: `E:\SFVoiceWork\WP023\ck-logs\facefx-run1-uia.txt`, `facefx-run2-uia.txt` (not committed: their
  "Could not find" lines would read as a control failure in `lipharvest`).
