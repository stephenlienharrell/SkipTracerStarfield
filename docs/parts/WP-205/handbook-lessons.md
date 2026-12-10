# WP-205 lessons for the handbook (bor, 2026-12-10)

General lessons from the text-only toolchain proof. Each cites the probe whose evidence backs it (tests/gates/WP-205/evidence/<probe>/).

## Running work on Stephen's PC
- P1: The Remote Control shell runs in Stephen's own desktop session (same session id as Explorer, input desktop open), so anything it starts appears on his screen. Shell-started programs are not "background" just because no input is sent.
- P2, P4: Any probe that starts the game, the CK, MO2 or SF1Edit opens a window that takes focus. While Stephen is using the PC, run only windowless work (compilers, converters, file edits, log parsing) and queue window-opening runs until he says the PC is free.
- P2, P2b: Wrap every dev launch in hash-before / restore / hash-after of the profile lists and INIs, the real My Games INIs and ContentCatalog.txt, plus an overwrite listing. A coc start left ContentCatalog.txt byte-identical, but every launch that loaded a save rewrote its "Timestamp" line, so keep a copy before each launch and put it back after (launch-lib.ps1 now does this and records the restore).

## Game testing without input
- P2: A startup bat (sStartingConsoleCommand=bat <file>) plus a dev-only harness quest that writes SKTR| lines with Debug.TraceUser and ends with Debug.QuitGame() is a complete no-input test loop on the retail build: the game started, logged PASS and quit by itself in 80 s.
- P2b: `load <save>` in the startup bat loads a library save with no input, and a start-enabled harness quest that is new to that save still runs its OnQuestInit. Load the save with the same plugins it was made with, so no missing-content prompt can stop the run.
- P2c: Debug.ExecuteConsole does nothing in the retail build without SFSE. Never plan a test step around it; use per-case bat files or native Papyrus calls.
- P2d: Game time can be advanced from Papyrus (GameHour global +2 moved GetCurrentGameTime by 2.0 h) with no wait menu and no keyboard.
- P3: PrintWindow with PW_RENDERFULLCONTENT captures the windowed game as a real frame from the shell, with no focus change and no computer-use card; run the game windowed for captures.

## Records, scripts and the Creation Kit
- P5: Mutagen.Bethesda.Starfield can write a medium-master .esm with quest (VMAD, property, stage fragment), topic, INFO with a WEM File number, message, terminal, NPC, cell and placed NPC; Spriggit round-trips it byte for byte and the game loads it. Records-as-code is a working default; scenes still need their own proof.
- P6: PapyrusCompiler.exe with -i (our sources + vanilla sources) -o and -f Starfield_Papyrus_Flags.flg compiles harness and QF_ fragment scripts from the shell; leave off -release for debug builds so Debug.Trace stays.
- P4: The CK accepts -ExportFaceGenData (its own parse error gives the form `-ExportFaceGenData:<esm> <Geometry|NPCEditorJSONData> [Platform]`), -CompileFaceFXAnims and -RunValidationSuite and exits 0 by itself, but no form wrote an output file for our copied NPC, and both navmesh switches hung until killed (also at 15 minutes). Do not plan on headless CK baking yet; prefer templated NPCs and keep navmesh as a Stephen/GUI step.
- P11: SF1Edit with -autoload -nobuildrefs -script: -autoexit -R: exits by itself with code 0 and a usable log; still wrap it in a timeout + taskkill. The 4.1.5s "HITME" warning on medium masters is expected noise.

## Audio and lips
- P7: WwiseConsole convert-external-source converts WAV to Starfield-format .wem (Vorbis, mono, 44100 Hz) with Wwise unregistered and no 200-file cap (250 in one run). The Wwise Launcher and license registration are not needed for voice conversion.
- P8: The file LipGenerator.exe writes is not runtime lip data: named .ffxanim next to our .wem, the line played with its subtitle but the mouth did not move, while a vanilla line in the same launch did. Its bytes equal the .facefx it also writes, and ffxc.exe will not compile it. Plan lips as a CK GUI step (or ship lines without lips) until a headless route is shown in game. Starfield positions are in metres (MoveTo offsets, GetDistance).

## GUI automation
- P9: pywinauto (UIA) sees the CK's Qt menus and the whole MO2 main window (buttons with stable Qt object-name ids, tabs, mod and plugin rows), but nothing inside the Electron Wwise Launcher by default. Prefer a CLI or file route; use UIA only where it is shown to reach the control needed.
- P10: ModOrganizer.exe -p <profile> run -e <title> (or run "<exe path>" -a "...") with MO2 closed starts the tool under that profile and returns; unzipping a mod into mods\ and editing modlist.txt/plugins.txt with MO2 closed is a working packed install (SF1Edit saw the plugin in the right order). The engine loads the core masters first and every BlueprintShips-* plugin last, whatever plugins.txt says.
