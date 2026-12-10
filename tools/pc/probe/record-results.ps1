# WP-205: write result.json for the probes whose evidence was taken in the 15:16-15:48Z run
# (the run that stopped when Stephen asked for the PC back), and for the probes that are queued.
# Windowless: reads evidence files only. Re-run safely; it overwrites only the result.json files listed here.
. "$PSScriptRoot\probe-lib.ps1"
$run = '../P2/runs/p2-run1'
$p2cmd = 'tools/pc/probe/p2-game.ps1 -Id p2-run1 -BatLines "coc qasmoke" -WithMutagenPlugin  (profile SkTr-dev: StarfieldCustom.ini sStartingConsoleCommand=bat sktr_probe, windowed 1280x720; then ModOrganizer.exe -p SkTr-dev run -e "Starfield (dev)"; harness quest SkTr_WP205Harness writes SKTR| lines with Debug.TraceUser and calls Debug.QuitGame)'
$queued = 'QUEUED: needs PC free (opens the game/MO2 window). Not run in the windowless pass of 2026-12-10.'

# P2: the loop itself
$d = Get-ProbeDir 'P2'
Save-ProbeResult -Probe 'P2' -Result 'PROVEN' -Commands @($p2cmd) `
  -Evidence @('runs/p2-run1/SkTr_Probe.user.log', 'runs/p2-run1/exit.txt', 'runs/p2-run1/papyrus-sktr-lines.log') `
  -Notes 'Game started 3 s after the MO2 command, harness PASS line at 54 s, game quit by itself at 80 s (EXIT_REASON=SELF, exit code 0). No input sent. Retail 1.16.244.0 "Release Final". INIs, lists and ContentCatalog.txt hash the same after (restore/launches.json p2-run1).'

# P2b: load of a library save from the startup bat: not run (run 1 used coc qasmoke)
Save-ProbeResult -Probe 'P2b' -Result 'PARTIAL' `
  -Commands @('tools/pc/probe/p2-game.ps1 -Id p2-run2 -BatLines "load <SaveLibrary save>"  (to run; harness logs SKTR|P2B|PASS when the player has a location)') `
  -Evidence @('../P2/runs/p2-run1/SkTr_Probe.user.log') `
  -Fallback 'Start from coc <cell> in the bat and let the harness quest build the state (items, stages, time) in Papyrus, as P2 run 1 did; a save is only a speed-up.' `
  -Notes ("$queued Run 1 logged SKTR|P2B|NOTLOADED because it started with coc qasmoke, which is the expected value for that start; the save-load case itself is untested.")

# P2c: Debug.ExecuteConsole in retail
Save-ProbeResult -Probe 'P2c' -Result 'FAILED' -Commands @($p2cmd + '; harness calls Debug.ExecuteConsole("set SkTr_WP205_ExecGlobal to 7") and reads the global back') `
  -Evidence @('../P2/runs/p2-run1/SkTr_Probe.user.log') `
  -Fallback 'Put console commands in per-case bat files run by sStartingConsoleCommand, and do everything else with native Papyrus calls (SetStage, SetValue, MoveTo, PlaceAtMe).' `
  -Notes 'SKTR|P2C|FAIL global=0.000000: the call returned and did nothing in the retail build (no SFSE).'

# P2d: game time from Papyrus
Save-ProbeResult -Probe 'P2d' -Result 'PROVEN' -Commands @($p2cmd + '; harness adds 2 to the GameHour global (Starfield.esm 0x38) and reads Utility.GetCurrentGameTime before and after') `
  -Evidence @('../P2/runs/p2-run1/SkTr_Probe.user.log') `
  -Notes 'SKTR|P2D|PASS gamehour 8.019389 -> 10.028201, game time +2.008812 h, no input.'

# P3: shell capture
Save-ProbeResult -Probe 'P3' -Result 'PROVEN' `
  -Commands @('tools/pc/probe/capture-window.ps1 -ProcessId <Starfield pid> -Out capture-N.png  (PrintWindow PW_RENDERFULLCONTENT; no focus, no input), called twice by p2-game.ps1 during the harness hold') `
  -Evidence @('../P2/runs/p2-run1/capture-1.png', '../P2/runs/p2-run1/capture-2.png', '../P2/runs/p2-run1/exit.txt') `
  -Notes 'Both 868x517 captures show the QASmoke cell (not black, about 98% lit pixels); I looked at capture-1.png and it is the real game frame. Windowed mode only (the probe set bFull Screen=0, bBorderless=0); full screen capture untested.'

# P4: CK strings + switches
Save-ProbeResult -Probe 'P4' -Result 'PARTIAL' `
  -Commands @('tools/pc/probe/strings.ps1 on Stock Game\CreationKit.exe (full dump gzipped)',
              'ModOrganizer.exe -p SkTr-ck run -e "Creation Kit (dev)" -a "-ExportFaceGenData:SkTr_Proto_WP205M.esm Geometry PC"',
              'ModOrganizer.exe -p SkTr-ck run -e "Creation Kit (dev)" -a "-CompileFaceFXAnims:SkTr_Proto_WP205M.esm"',
              'ModOrganizer.exe -p SkTr-ck run -e "Creation Kit (dev)" -a "-UpdateNavmeshGeneration:SkTr_Proto_WP205M.esm -Mode ints -NoCheckIn"',
              'ModOrganizer.exe -p SkTr-ck run -e "Creation Kit (dev)" -a "-FinalizeNavmeshes:SkTr_Proto_WP205M.esm -Mode ints -NoCheckIn"',
              'ModOrganizer.exe -p SkTr-ck run -e "Creation Kit (dev)" -a "-RunValidationSuite:SkTr_Proto_WP205M.esm SkTrNoSuchSuite"') `
  -Evidence @('creationkit-strings.txt.gz', 'creationkit-switches.txt', 'switch-ExportFaceGenData.txt', 'switch-ExportFaceGenData-usage.txt', 'switch-CompileFaceFXAnims.txt', 'switch-UpdateNavmeshGeneration.txt', 'switch-FinalizeNavmeshes.txt', 'switch-RunValidationSuite.txt', 'switch-DumpValidationSuiteRegistry.txt') `
  -Fallback 'FaceGen: use templated/preset NPCs that need no bake, or one CK GUI bake by Stephen. Lips: LipGenerator.exe (P8). Navmesh: by hand in the CK GUI in a Stephen block (or UIA, P9). Retry the switches with other argument forms in a PC-free block.' `
  -Notes 'All switches are in the strings dump and the CK accepted them (no usage error). ExportFaceGenData, CompileFaceFXAnims, RunValidationSuite and DumpValidationSuiteRegistry loaded the plugin and exited 0 by themselves (43-144 s), but wrote no FaceGen mesh/texture or .ffxanim file anywhere watched (overwrite, Data, Stock Game top, Logs). Both navmesh switches never exited (killed at 305 s). Every run shows the CK main window (it takes focus), so none of this is usable while Stephen is at the PC.'

# P5: records as code
$d5 = Get-ProbeDir 'P5'
Copy-Item 'E:\SkipTracerDev\scratch\WP205\mutagen-run.txt' "$d5\mutagen-run.txt" -Force
Save-ProbeResult -Probe 'P5' -Result 'PROVEN' `
  -Commands @('dotnet run -c Release --project tools/pc/probe/mutagen  (Mutagen.Bethesda.Starfield writes SkTr_Proto_WP205M.esm, medium master, and reads it back)',
              'tools/pc/probe/p5-spriggit.ps1  (Spriggit.CLI 0.41.0 serialize -> deserialize -> serialize)',
              'tools/pc/probe/p11-xedit.ps1  (SF1Edit -script SkTr_WP205Check.pas readback)') `
  -Evidence @('mutagen-run.txt', 'roundtrip.txt', 'spriggit-log.txt', 'xedit-readback.txt', 'yaml-a', 'yaml-b', '../P2/runs/p2-run1/SkTr_Probe.user.log') `
  -Notes 'Mutagen wrote QUST (VMAD script + property + stage-10 fragment), DIAL, INFO (WEM File 0x0031BBE8), MESG, TMLM terminal, NPC_, CELL and ACHR; its own readback printed MUTAGEN_READBACK_OK. Spriggit round trip: .esm bytes identical (sha256 2413AA34...), YAML trees identical. SF1Edit read all 8 records (only the known 4.1.5s HITME medium-master warning). In game (P2 run 1) the quest ran at stage 10 and the harness found the quest, message, terminal and INFO by FormID. Scenes and voiced playback from a Mutagen INFO are not covered here.'

# P7: Wwise
Save-ProbeResult -Probe 'P7' -Result 'PROVEN' `
  -Commands @('WwiseConsole.exe --help', 'WwiseConsole.exe convert-external-source --help',
              'WwiseConsole.exe convert-external-source "<copy of CK Tools\wwise\Starfield\Starfield.wproj>" --source-file "<1 wav>.wsources" --output Windows "<out>" --platform Windows --no-wwise-dat',
              'same with a 250-WAV .wsources') `
  -Evidence @('wwise-help.txt', 'convert-1.txt', 'convert-250.txt', 'out-1-listing.txt', 'out-250-listing.txt', 'format-compare.txt', 'registration-state.txt', 'sktr_wp205_001.wem') `
  -Notes 'Both runs exited 0 in about 1 s with Wwise unregistered (no license file); 1 and 250 .wem written, no 200-file cap. Output matches the vanilla voice format: RIFF tag 0xFFFF (Vorbis), mono, 44100 Hz. Playback of a converted .wem in game is not part of this probe (FH-8b already proved the file-name rule).'

# P8: lips
Save-ProbeResult -Probe 'P8' -Result 'PARTIAL' `
  -Commands @('LipGenerator.exe "<wav>" "<line.txt>" "Tools\FaceFX\StarfieldHumanMale.facefx" "Tools\FaceFX\StarfieldHumanMale.facefx" -OutputFileName:"a.ffxanim"',
              'LipGenerator.exe "<wav>" "<inline text>" ... -OutputFileName:"b.ffxanim"', 'ffxc.exe (usage)',
              'CreationKit -CompileFaceFXAnims:SkTr_Proto_WP205M.esm (see P4)') `
  -Evidence @('lipgenerator-runs.txt', 'lipgenerator-usage.txt', 'ffxc-usage.txt', 'ffxanim-listing.txt', 'a.ffxanim') `
  -Fallback 'Until a generated .ffxanim is seen moving lips in game: CK GUI lip generation in a Stephen block, or ship the line without lips (audio and subtitle still work, FH-8b).' `
  -Notes ('LipGenerator.exe ran headless (exit 0, no window) and wrote a 25,375-byte .ffxanim with a FACE header, same size from a text file or inline text. -CompileFaceFXAnims wrote nothing (P4). Not yet shown: that the generated file plays in game. ' + $queued)

# P9: UIA
Save-ProbeResult -Probe 'P9' -Result 'PARTIAL' `
  -Commands @('python tools/pc/probe/p9_uia_dump.py  (pywinauto backend=uia, dumps the control tree of the running CK, MO2 and Wwise Launcher; no input)') `
  -Evidence @('uia-creationkit.txt', 'uia-mo2.txt', 'uia-wwise-launcher.txt') `
  -Fallback 'Use the text routes instead: MO2 by files and run -e (P10), Wwise by WwiseConsole (P7), CK records by Mutagen/Spriggit (P5); keep UIA only for the CK menus.' `
  -Notes 'CK: menu bar visible to UIA (MenuItem File, Edit, View, Docks, Galaxy...). MO2: only its "waiting on an application to close" dialog was open, so the main window was not dumped. Wwise Launcher (Electron): only empty Panes, no buttons (Chromium accessibility is off by default). Dumping needs the apps open, so a re-run waits for PC free.'

# P10: MO2 command line + packed install
Save-ProbeResult -Probe 'P10' -Result 'PARTIAL' `
  -Commands @('tools/pc/probe/p10-mo2.ps1  (to run: Expand-Archive the packed mod, edit modlist/plugins with MO2 closed, ModOrganizer.exe -p SkTr-dev run "<SF1Edit64.exe>" -a "... -script:SkTr_WP205Load.pas -autoexit", compare orders)',
              'ModOrganizer.exe -p SkTr-dev run -e "Starfield (dev)"  (ran in P2 run 1)') `
  -Evidence @('../P2/runs/p2-run1/exit.txt') `
  -Fallback 'The run -e half is shown by P2 (MO2 closed, game up in 3 s). Until the load-order compare runs, enable mods by editing modlist.txt/plugins.txt with MO2 closed (existing MO2 rule) and check the order from the harness log.' `
  -Notes ($queued + ' Proven so far: ModOrganizer.exe -p <profile> run -e <title> with MO2 closed starts the tool under the profile and returns (P2, and every P4 CK launch).')

foreach ($p in 'P2','P2b','P2c','P2d','P3','P4','P5','P7','P8','P9','P10') { "{0}: {1}" -f $p, (Get-Content (Join-Path (Get-ProbeDir $p) 'result.json') -Raw | ConvertFrom-Json).result }

# ---------------------------------------------------------------------------------------------------------
# Second pass, PC-free block 2026-12-10 16:07-16:50Z (Stephen's "PC free"): these overwrite the first-pass
# results above for P2b, P8, P9, P10 (P4 is in record-p4-retry below, after the navmesh run).
$p2b = 'tools/pc/probe/p2-game.ps1 -Id p2-run2 -BatLines "load SkTr_G31_devsession" -LipsMod  (SaveLibrary\SkTr_G31_devsession.sfs, same bytes as the copy in the SkTr-dev profile saves, made in New Atlantis during the G31 session)'
Save-ProbeResult -Probe 'P2b' -Result 'PROVEN' -Commands @($p2b, 'same in p2-run3, p2-run4, p2-run5') `
  -Evidence @('../P2/runs/p2-run2/SkTr_Probe.user.log', '../P2/runs/p2-run2/exit.txt', '../P2/runs/p2-run5/SkTr_Probe.user.log') `
  -Notes 'The startup bat "load SkTr_G31_devsession" loaded the save with no input: SKTR|P2B|PASS cell=NewAtlantisSpaceport location=CityNewAtlantisLocation, 3D loaded with 0 waits, harness quest (new in that save) ran OnQuestInit and the game quit by itself (EXIT_REASON=SELF) in all four runs. The save needs the plugins it was made with (SkTr_Proto_FH08B.esm was active then, so the run included it); no missing-content prompt was seen.'

Save-ProbeResult -Probe 'P8' -Result 'FAILED' `
  -Commands @('LipGenerator.exe "<wav>" "<line.txt>" "Tools\FaceFX\StarfieldHumanMale.facefx" "Tools\FaceFX\StarfieldHumanMale.facefx" -OutputFileName:"a.ffxanim"',
              'tools/pc/probe/p2-game.ps1 -Id p2-run5 -BatLines "load SkTr_G31_devsession" -LipsMod  (loose sound\voice\SkTr_Proto_FH08B.esm\npcmbarrett\0031bbe8.wem = P7 WwiseConsole output, 0031bbe8.ffxanim = a.ffxanim; harness places Barrett 1 m in front, restrained, says ours / vanilla 0x33B1A9 / ours / vanilla; 8 s PrintWindow burst per line)',
              'tools/pc/probe/p8-mouth-sheet.ps1 -Run p2-run5 -Block <n>  (tracked mouth crops)',
              'ffxc.exe --platforms=x86 --rebuild --outdir=<out> line.facefx') `
  -Evidence @('lipgenerator-runs.txt', 'ffxanim-listing.txt', 'a.ffxanim', 'mouth-run5-say0-OURS.png', 'mouth-run5-say1-VANILLA.png', 'mouth-run5-say2-OURS.png', 'frame-run5-say0-030.png', 'frame-run5-say1-020.png', 'frames-p2-run5/peak-say0.csv', 'frames-p2-run5/peak-say1.csv', 'ffxc-runs.txt', '../P2/runs/p2-run5/SkTr_Probe.user.log') `
  -Fallback 'CK GUI lip generation in a Stephen block (or by UIA, P9), or ship the line without lips: the generated .wem plays with its subtitle in game (this run), only the mouth stays still.' `
  -Notes 'In game the generated line played (subtitle "SkTr FH-8b own-plugin voice test line." shown, output peak ~1.0 for about 4.5 s against ~0.4 ambient) but Barrett''s mouth kept the same closed smile through both of our lines, while in the same launch the vanilla control line opened his mouth and showed teeth (mouth-run5-say1-VANILLA.png). So a LipGenerator.exe file named .ffxanim does not drive lips. Its bytes equal the a.facefx it also wrote (same sha256), so it is an editor-side FaceFX file, not runtime data; ffxc.exe rejects it as an actor ("type of object in the archive does not match"), and only accepts --platforms=x86. Next thing to try (not done): find the ffxc/LipGenerator step that turns it into a runtime .ffxanim. Side findings: Starfield positions are in metres (run 3 placed him 80 m away), and the P7 .wem plays from an own-plugin voice path.'

Save-ProbeResult -Probe 'P9' -Result 'PARTIAL' `
  -Commands @('python -I tools/pc/probe/p9_uia_dump.py <process> <out> [depth]  (pywinauto backend=uia; no input)', 'ModOrganizer.exe -p SkTr-dev  (main window opened for the dump, closed with WM_CLOSE, exit 0; profile files restored, launches.json p9-*)') `
  -Evidence @('uia-creationkit.txt', 'uia-mo2.txt', 'uia-wwise-launcher.txt') `
  -Fallback 'Wwise: WwiseConsole (P7) instead of the Launcher. MO2: files + run -e (P10) first, UIA only if a GUI step is ever needed.' `
  -Notes 'CK: menu bar visible (MenuItem File, Edit, View, Docks, Galaxy...). MO2 main window (re-run 2026-12-10): 21 Buttons with stable Qt object-name automation ids (e.g. ...startGroup.startButton "Run"), 5 TabItems (Plugins, Archives, Data, Saves, Downloads), 123 TreeItems (mod and plugin rows), menu bar; dump took 1 s. Wwise Launcher (Electron): still only empty Panes, not re-run (Chromium accessibility is off unless the app is started with --force-renderer-accessibility, and the Launcher was left open from the registration work).'

Save-ProbeResult -Probe 'P10' -Result 'PROVEN' `
  -Commands @('tools/pc/probe/p10-mo2.ps1  (zip -> Expand-Archive into mods\SkTr-WP205-Packed, modlist/plugins edited with MO2 closed, ModOrganizer.exe -p SkTr-dev run "<SF1Edit64.exe>" -a "-sf1 ... -script:SkTr_WP205Load.pas -autoexit", order compare)', 'ModOrganizer.exe -p SkTr-dev run -e "Starfield (dev)"  (P2 runs 1-5)') `
  -Evidence @('packed-install.txt', 'sf1edit-R.log', '../P2/runs/p2-run1/exit.txt') `
  -Notes 'SF1Edit started under MO2''s virtual Data, loaded the packed mod''s plugin and exited by itself (exit 0, 33 s). Raw lists differ by engine rule: core masters (Starfield, ShatteredSpace, SFBGS003/004/006/007/008/00D/047/050, BlueprintShips-Starfield) load first whether listed or not, and BlueprintShips-* plugins load last. With that rule: relative order of the other plugins equal (sfta01..06, SkTr_Proto_WP205), blueprint order equal, nothing missing, and plugins.txt == MO2 loadorder.txt: LOADORDER_EQUAL. Load-order lesson: our plugin cannot load before the core masters or after the BlueprintShips files, whatever plugins.txt says.'

# P4 retry (same PC-free block): the CK names the FaceGen modes itself when given a wrong one
Save-ProbeResult -Probe 'P4' -Result 'PARTIAL' `
  -Commands @('tools/pc/probe/strings.ps1 on Stock Game\CreationKit.exe (full dump gzipped)',
              'ModOrganizer.exe -p SkTr-ck run -e "Creation Kit (dev)" -a "-ExportFaceGenData:SkTr_Proto_WP205M.esm <Geometry PC | W32 | (none) | Geometry | NPCEditorJSONData>"',
              'ModOrganizer.exe -p SkTr-ck run -e "Creation Kit (dev)" -a "-CompileFaceFXAnims:SkTr_Proto_WP205M.esm [W32]"',
              'ModOrganizer.exe -p SkTr-ck run -e "Creation Kit (dev)" -a "-UpdateNavmeshGeneration:SkTr_Proto_WP205M.esm [-Mode ints -NoCheckIn]"  (305 s and 900 s limits)',
              'ModOrganizer.exe -p SkTr-ck run -e "Creation Kit (dev)" -a "-FinalizeNavmeshes:SkTr_Proto_WP205M.esm -Mode ints -NoCheckIn"',
              'ModOrganizer.exe -p SkTr-ck run -e "Creation Kit (dev)" -a "-RunValidationSuite:SkTr_Proto_WP205M.esm SkTrNoSuchSuite"') `
  -Evidence @('creationkit-strings.txt.gz', 'creationkit-switches.txt', 'switch-ExportFaceGenData.txt', 'switch-ExportFaceGenData-usage.txt', 'switch-ExportFaceGenData-W32.txt', 'switch-ExportFaceGenData-nomode.txt', 'switch-ExportFaceGenData-Geometry.txt', 'switch-ExportFaceGenData-JSON.txt', 'switch-CompileFaceFXAnims.txt', 'switch-CompileFaceFXAnims-W32.txt', 'switch-UpdateNavmeshGeneration.txt', 'switch-UpdateNavmeshGeneration-nomode.txt', 'switch-FinalizeNavmeshes.txt', 'switch-RunValidationSuite.txt', 'switch-DumpValidationSuiteRegistry.txt') `
  -Fallback 'FaceGen: use templated/preset NPCs that need no bake, or one CK GUI bake by Stephen. Lips: CK GUI (P8 failed headless). Navmesh: by hand in the CK GUI in a Stephen block (or UIA, P9).' `
  -Notes 'All switches are in the strings dump and the CK runs them under MO2 with no input. The CK''s own parse error gives the form: -ExportFaceGenData:<ESMFilename> <TESNPCExportFaceDataMode> [Platform], mode Geometry or NPCEditorJSONData. Every accepted FaceGen and FaceFX form (Geometry, Geometry PC, NPCEditorJSONData, CompileFaceFXAnims with or without W32) loaded the plugin and exited 0 by itself (28-144 s) but wrote no FaceGen, JSON or .ffxanim file anywhere watched (overwrite, Data, Stock Game top, Logs); the warnings log has FACEGEN lines about vanilla NPCs only. Our test NPC is a plain copy of a vanilla NPC, so the export may have had nothing to do: an NPC with its own face edits is still to try. UpdateNavmeshGeneration (with and without -Mode) and FinalizeNavmeshes never exit (killed at 305 s and at 900 s). Every run shows the CK window and takes focus, so these only run when the PC is free.'
foreach ($p in 'P2b','P4','P8','P9','P10') { "{0}: {1}" -f $p, (Get-Content (Join-Path (Get-ProbeDir $p) 'result.json') -Raw | ConvertFrom-Json).result }
