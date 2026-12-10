# Text-only replacements for screen control (GUI steps on bor)

Draft v1, 2026-12-10. Research only: nothing was run on bor and no plan file was changed. Asked by Stephen ("favor text-only work for all parts of the build process").

**Evidence levels:** READ = official doc or source code read directly. REPORTED = forum, wiki, another project's notes, or search results. INFERRED = our reasoning. Section 4 lists the cheap checks that would promote each row.

**bor copy (WP-205, 2026-12-10):** the probes have now run on bor. Each covered row in section 2 carries a bold `bor: RESULT (probe)` note and each section-4 check a `[bor WP-205: ...]` tag, written by `tools/pc/probe/tag-research.mjs` from `tests/gates/WP-205/evidence/<probe>/result.json`. Summary and fallbacks: `docs/parts/WP-205/text-only-results.md`.

**Detail files** (sources and command examples live there):
- `parts/00-gui-step-inventory.md`: the 35 GUI steps, from the orchestrator's `plan/reviews/2026-12-10-gui-steps.md` plus plan citations.
- `parts/01-creation-kit.md`: CK switches, CKPE, Papyrus CLI, Spriggit/Mutagen, FaceGen, lip sync.
- `parts/02-xedit-mo2-archives-voice.md`: xEdit headless switches (from source), MO2 command line (from source), Archive2/BSArch, voice lookup without StarfieldVT.
- `parts/03-in-game-testing.md`: SFSE-free in-game test loop (INI, bat, harness quest, Papyrus log, quit).
- `parts/04-wwise-audio-lipsync.md`: WwiseConsole, portable Wwise, license, lip sync, ffmpeg/whisper QA.
- `parts/05-windows-shell-automation.md`: driving leftover GUIs from the shell with UI Automation (no computer-use card).

---

## 1. The short answer

1. **Most of the screen work can go.** Of 35 GUI steps, about 24 have a text-only route (CLI, file edit, or a log), 5 more can be driven from the shell with UI Automation instead of computer use, and about 6 genuinely need eyes or Stephen (face design, visual and lip checks, art pass, legal/sign-in/UAC).
2. **The game itself: no keyboard needed for tests.** Start it with `sStartingConsoleCommand=bat sktr_test` plus a dev-only harness quest that writes PASS/FAIL with `Debug.TraceUser` to `Logs\Script\User\*.log`, then quits; PowerShell reads the log. Add `bAlwaysActive=1` and `bPauseOnAltTab=0` (official Papyrus-debugging guide recommends both; READ), which likely also explains why the dev game ignored input at the title screen (INFERRED). Console output can't be captured without SFSE (`scof` reported broken), so all checks must live in Papyrus.
3. **Creation Kit: stop using it as the record writer.** Author records as Spriggit YAML or with Mutagen (C#), keep the YAML in Git, compile scripts with `PapyrusCompiler.exe`, validate with xEdit `-script` runs. Mutagen.Bethesda.Starfield 0.54.4 has typed Quest, DialogTopic/INFO, Scene, StoryManager, Npc, Terminal, LeveledNpc records (READ), but several INFO/NPC/Scene fields are still raw bytes, so scenes and voiced dialogue need a first proof.
4. **Lip sync can probably run headless.** The CK ships `Tools\LipGenerator\LipGenerator.exe` and `Tools\FaceFX\ffxc.exe`; two outside projects (fo4sf, transynth) report running them from the command line and getting game-format `.ffxanim` byte-identical to the CK (REPORTED; in-game playback not yet confirmed). There is no `-GenerateLips` in the Starfield CK, but `-CompileFaceFXAnims` exists (REPORTED from string dumps).
5. **Wwise: no Launcher needed after install.** `WwiseConsole.exe convert-external-source <proj.wproj> --source-file list.wsources --output <dir>` converts WAV to .wem headlessly (REPORTED). It may not even need the license registration Stephen was stuck on: the 200-item trial cap is a SoundBank limit (REPORTED), and converter scripts never register (INFERRED). Test with 1 then 250 files.
6. **For whatever GUI remains, use UI Automation from the Remote Control shell, not computer use.** Python + pywinauto (`uia` backend) calls `invoke()`, `select()`, `set_edit_text()` through UIA patterns, needs no focus, moves no cursor, and has no approval card to expire (READ, pywinauto docs). It needs the shell to run in Stephen's logged-in desktop session and the PC unlocked (already set for night runs). Works on Qt (MO2, likely parts of the CK) and Electron; not on the game.

---

## 2. Per GUI step

Columns: **Best text-only route**, **Evidence**, **Still needs the screen?** IDs match `parts/00`.

### Creation Kit

| ID | Step | Best text-only route | Evidence | Still needs the screen? |
|---|---|---|---|---|
| CK-01 | Launch CK, load masters, dismiss warnings | Mostly avoided by CK-02. When the CK must run: `ModOrganizer.exe -p SkTr-ck run -e "Creation Kit"`, CKPE `bDisableAssertions`, `bSkipTopicInfoValidation` to cut modals, then pywinauto for the Data dialog | MO2 run: READ (source). CKPE options: READ (source). UIA on CK: INFERRED | Only for the steps below that keep the CK |
| CK-02 | Non-dialogue records (QUST, GLOB, MESG, NPC_, FACT, LVLI, PERK, OMOD, COBJ, packages, ships) | Mutagen.Bethesda.Starfield generator (C#) or hand-written Spriggit YAML -> `spriggit deserialize`; YAML is the diffable source in Git; xEdit `-script` as validator | Record types present in Mutagen: READ. Round-trip safety for every field: not proven **bor: PROVEN (P5): Mutagen wrote QUST/MESG/NPC_/CELL/ACHR, Spriggit round trip byte-identical, SF1Edit read them, quest ran in game** | No, after a one-time "open in CK, no errors" check per record type |
| CK-03 | Quest stage/script fragments, VMAD properties | Write fragment `.psc` by hand (`QF_`/`TIF_` naming), compile with `PapyrusCompiler.exe -i=... -o=... -f=Starfield_Papyrus_Flags.flg`; set VMAD in Mutagen/Spriggit | Compiler + flags file: READ. VMAD fragments in Mutagen: READ (types exist) **bor: PROVEN (P6): PapyrusCompiler from the shell with the flags file compiled the harness and a QF_ fragment** | No |
| CK-04 | Dialogue topics, INFO, scenes, conditions, WEM File number | Mutagen DialogTopic/INFO/Scene; WEM File number is the INFO Response Data field (READ, xEdit defs) | Medium-low for scenes (unknown fields); medium for topics **bor: PROVEN (P5): Mutagen DIAL + INFO with WEM File 0x0031BBE8 written and found in game; scenes untested** | Not by plan, but scenes are the riskiest; keep CK as fallback |
| CK-05 | Terminals (TMLM) | Mutagen `Terminal` (xEdit can't parse TMLM) | READ (type exists), round-trip unproven **bor: PROVEN (P5): Mutagen TMLM terminal written, read by SF1Edit and found in game** | No, after first proof |
| CK-06 | Cell layout from a spec | Refs are data: positions written in Mutagen/YAML from the spec | INFERRED | Yes for art pass and by-eye placement (V) |
| CK-07 | Navmesh generate/finalize | Try `-UpdateNavmeshGeneration` / `-FinalizeNavmeshes` / `-Part` switches | Switches exist in strings: REPORTED; never run **bor: PARTIAL (P4): both navmesh switches accepted but never exited (killed at 305 s)** | Yes until the switches are proven; hand cleanup is V |
| CK-08 | NPC face design | None | n/a | **Yes (V)**. Cheaper option: Use Traits templates or vanilla presets need no design and no bake (REPORTED) |
| CK-09 | FaceGen export | Try `-ExportFaceGenData:SkipTracer.esm <mode> [Platform]`; or templated NPCs that need no bake | Switch exists: REPORTED; never run **bor: PARTIAL (P4): -ExportFaceGenData ran and exited 0 but wrote no FaceGen files** | Yes until proven (bake is also crash-prone) |
| CK-10 | FaceFX lip files | `LipGenerator.exe` + `ffxc.exe` (argv from transynth source), or `CreationKit.exe -CompileFaceFXAnims` | REPORTED headless and byte-identical; in-game playback unconfirmed **bor: FAILED (P8): LipGenerator.exe wrote a .ffxanim headless; -CompileFaceFXAnims wrote nothing; in-game playback untested** | No if the first line plays in game |
| CK-11 | Save .esp, convert to medium .esm | Set the header flag in Mutagen (or Spriggit YAML) and write `.esm` directly. xEdit **cannot** change small/medium flags (READ) | INFERRED for Mutagen **bor: PROVEN (P5): Mutagen wrote a medium master .esm directly (header Master, Medium)** | No |
| CK-12 | Read values the CK shows | SF1Edit `-script` dumps (already used for TRDA) | READ (xEdit) **bor: PROVEN (P11): SF1Edit -script readback, exit 0, no input** | No |

### Starfield (dev game)

| ID | Step | Best text-only route | Evidence | Still needs the screen? |
|---|---|---|---|---|
| GM-01 | Title screen, New Game | `sStartingConsoleCommand=bat sktr_x` (one bat file, not chained), `sIntroSequence=`, `uMainMenuDelayBeforeAllowSkip=0`, `bAlwaysActive=1`, `bPauseOnAltTab=0`; `load <save>` inside the bat for saved states | Keys exist: READ (INI dump). `load` from startup: INFERRED **bor: PROVEN (P2): sStartingConsoleCommand=bat started the cell with no input; load of a save still queued (P2b)** | New Game + character creation stays Stephen-only (N25); console-built saves avoid it |
| GM-02 | Console commands | Put them in `Data\sktr_<case>.txt` and run via the startup bat, or call from Papyrus (`Debug.ExecuteConsole` unproven in retail) | READ (bat), INFERRED (ExecuteConsole) **bor: FAILED (P2c): Debug.ExecuteConsole did nothing in retail; use bat files** | No. Don't put `setstage`/`cgf` after `coc`/`load` in the same bat; the harness waits for 3D itself |
| GM-03 | Per-session smoke test | Harness quest runs the checks on load, writes PASS/FAIL to user log, `Debug.QuitGame()`, PowerShell `Stop-Process` fallback | INFERRED design on READ functions **bor: PROVEN (P2): harness PASS line in the user log, game quit by itself** | No |
| GM-04 | Menus, terminals, dialogue choices, vendor, jail | Trigger the result directly (setstage, Papyrus calls, `cqf`) and assert on state; the choice UI itself is not exercised | INFERRED | UI flow checks stay with Stephen's playtest |
| GM-05 | Movement, travel, docking | `coc`/`MoveTo`/`cow`, Papyrus travel to destination markers; time-skip soaks via harness | INFERRED | Piloting, dogfights, docking feel: yes |
| GM-06 | Combat | Spawn with `placeatme`, `kill`, Papyrus `Kill()`/damage, assert on events | INFERRED | Combat feel: yes |
| GM-07 | Passing game time | `set GameHour to`, `GameDaysPassed` advance from Papyrus | REPORTED/INFERRED **bor: PROVEN (P2d): GameHour +2 from Papyrus moved game time +2.0 h** | No |
| GM-08 | Reading on-screen text | Assert on records instead (terminal text via Mutagen dump, message text via xEdit); for true on-screen text: PrintWindow/screen capture + Windows OCR from the shell | Capture + OCR: READ (APIs); D3D capture may be black: REPORTED **bor: PROVEN (P3): PrintWindow capture of the windowed game is a real frame (OCR not tried)** | Rarely |
| GM-09 | Visual checks (faces, purple textures, flicker) | Shell screen capture to PNG (no input, no card), then Claude looks at the image or Stephen gets it in `glance/` | INFERRED **bor: PROVEN (P3): PrintWindow capture of the windowed game is a real frame, no card** | **Yes (V)**, but capture no longer needs computer use |
| GM-10 | Lip-sync check | Shell-recorded clip (OBS `--startrecording` + websocket stop, already scripted) | REPORTED | **Yes (V)** |
| GM-11 | Keep-alive screenshots | Not needed once computer use is gone | n/a | No |
| GM-12 | Quit by menu | `qqq` in bat, `Debug.QuitGame()`, `Stop-Process` | READ/INFERRED **bor: PROVEN (P2): Debug.QuitGame() quit the retail game** | No |
| (perf) | Frame times | PresentMon CLI `--process_name Starfield.exe --output_file x.csv --timed 60 --terminate_after_timed` (already planned) | READ | No |

### Mod Organizer 2, SF1Edit, archives, voice

| ID | Step | Best text-only route | Evidence | Still needs the screen? |
|---|---|---|---|---|
| MO-01 | Packed-clean install per epoch | Unzip the release into `mods\<name>\` with `Expand-Archive`, write `modlist.txt` (`+name`, highest priority on top, CRLF) and `plugins.txt` with MO2 closed, then `ModOrganizer.exe -p SkTr-fresh run -e Starfield`. Read warnings from MO2 logs (`--logs`) | READ (source) **bor: PROVEN (P10): packed install + load-order compare queued (needs PC free)** | No (the GUI install wizard is not what players' load order depends on) |
| MO-02 | Plugin toggles, MO2 dialogs | Edit profile files with MO2 closed (existing skill rule) | READ **bor: PROVEN (P10): file edits with MO2 closed used for every P2/P4 launch; compare queued** | No |
| MO-03 | Launch tools via MO2 | `ModOrganizer.exe -p <profile> run -e <title> -a "<args>"`. MO2 must be closed first (else the command goes to the open window and returns at once); always exits 0, so read the tool's own log | READ (source) **bor: PROVEN (P10): run -e with MO2 closed started game and CK under the profile (P2, P4)** | No; a small "waiting" window appears but needs no input |
| XE-01 | xEdit dialogs | `-sf1 -autoload -autoexit -nobuildrefs -script:x.pas -R:log -D: -P:` never shows the save dialog; wrap in timeout + kill for the rare MessageBox. Consider upgrading 4.1.5s -> 4.1.5t (more Starfield copy fixes) | READ (xEdit source f18e880) **bor: PROVEN (P11): -autoexit exited 0 in 28 s, -R log written, timeout wrapper not needed** | No |
| (archives) | BA2 pack/extract | `Archive2.exe` (`-create`, `-extract`, `-format=General`, `-compression`) or BSArch `-sf1` | Archive2: REPORTED; BSArch: READ | No |
| (voice) | StarfieldVT lookups | SF1Edit export script for INFO + voice type, `baunpack`/Archive2 extract, `vgmstream-cli` decode | READ/REPORTED | No |

### Wwise, OBS, Windows

| ID | Step | Best text-only route | Evidence | Still needs the screen? |
|---|---|---|---|---|
| WW-01 | License registration | Possibly skip: test `convert-external-source` unregistered with 1 then 250 files; if it caps at 200, batch in groups of 200 per run | REPORTED cap applies to SoundBanks; INFERRED for conversion **bor: PROVEN (P7): convert-external-source worked unregistered, 250 files, no cap** | Only if conversion refuses unregistered (then **H**: Stephen ticks the agreement) |
| WW-02 | WAV -> .wem | `WwiseConsole.exe convert-external-source` against the CK's `Tools\wwise\Starfield\Starfield.wproj` with its Vorbis preset; match vanilla rate/channels from `vgmstream-cli -m`; delete `wwise.dat` to force reconvert | REPORTED (scripts); check `--help` on bor **bor: PROVEN (P7): 1 and 250 WAVs converted; Vorbis mono 44100 Hz like vanilla** | No |
| (install) | Future Wwise installs | Copy an installed Wwise folder (Audiokinetic: "Wwise is portable") plus runtimes | READ (staff answer) | No |
| OB-01 | OBS scene setup | One-time; recording already scripted via obs-websocket | READ | Once |
| OS-01 | File Explorer | PowerShell `Get-ChildItem`, `robocopy`, `Get-Content` | trivial | No |
| OS-02 | Web sign-ins | none | n/a | **H** (once) |
| OS-03 | UAC prompts | Per-user installs avoid them | n/a | **H** when unavoidable; also blocks UIA automation until answered |
| OS-04 | Computer-use approval card | Gone if the above is adopted | n/a | Only for the remaining V steps |

---

## 3. What genuinely still needs the screen or Stephen

- **Visual judgement:** NPC face design (CK-08), the art pass on cells (CK-06), navmesh hand cleanup (CK-07), in-game visual checks (GM-09), lip-sync look (GM-10), game feel (piloting, combat, menus). Captures and clips can be taken from the shell; only the judging needs eyes.
- **Until a switch is proven:** navmesh generation, FaceGen bake (avoid with templated NPCs), Generate Precombined Visibility (probably not needed for small interiors).
- **Human-only:** license agreements, web sign-ins, UAC prompts, New Game character creation.
- **Fallback for any mechanical GUI step that still has no CLI:** pywinauto `uia` from the RC shell. It doesn't need computer use but does need an unlocked desktop, non-elevated target apps, and nobody using the PC at the time (gate on a "user absent" marker file).

---

## 4. Cheap checks on bor that would turn REPORTED into PROVEN

All text-only, from the Remote Control shell, throwaway plugin, about 1-2 hours total:
1. Session check: `(Get-Process -Id $PID).SessionId` equals Explorer's; `query session`. [bor WP-205: P1 PROVEN]
2. `strings` dump of `CreationKit.exe` for every `-Switch`; then try `-ExportFaceGenData`, `-UpdateNavmeshGeneration`, `-CompileFaceFXAnims`, `-RunValidationSuite` on a one-NPC/one-cell plugin. [bor WP-205: P4 PARTIAL]
3. Game loop: INI keys above + a 5-line harness quest that writes `DONE pass=1` and quits; confirm `Debug.QuitGame` works in retail. [bor WP-205: P2 PROVEN, P2d PROVEN]
4. `WwiseConsole.exe --help`; convert 1 file, then 250, unregistered; compare with a vanilla .wem via `vgmstream-cli -m`. [bor WP-205: P7 PROVEN]
5. `LipGenerator.exe` + `ffxc.exe` on one stitched line; play it in game (one clip for Stephen). [bor WP-205: P8 FAILED]
6. Spriggit (needs .NET 10 per-user, already identified) round-trip of the current work plugin; open the result in the CK once. [bor WP-205: P5 PROVEN]
7. Mutagen: write one quest with a stage fragment and one INFO with a WEM number; load in game via the harness. [bor WP-205: P5 PROVEN]
8. pywinauto: dump the CK's and MO2's control tree to text to confirm UIA can see their menus. [bor WP-205: P9 PARTIAL]

## 5. Changes this implies for the plan (not made; for the build thread)

- Make "records as code" (Spriggit YAML / Mutagen) the default authoring mode, CK as viewer/validator and for navmesh/FaceGen only.
- Replace clipboard console typing with per-case bat files + a dev-only harness plugin and log parsing.
- Drop keep-alive screenshots; use shell captures for visual evidence.
- Use WwiseConsole and the LipGenerator/ffxc chain in WP-023 and WP-125.
- Keep computer use only for the visual-judgement list in section 3.
