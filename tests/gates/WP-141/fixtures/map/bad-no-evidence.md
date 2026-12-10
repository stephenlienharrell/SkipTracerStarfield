# WP-141 GUI-step map: every PC step to its final route (leaf 141.1)

Written 2026-12-10 in the cloud from `docs/parts/WP-205/text-only-results.md` and the evidence under
`tests/gates/WP-205/evidence/` (bor, 10 PROVEN, 2 PARTIAL, 2 FAILED), `docs/parts/WP-141/brief.md`, the GUI-step
inventory (`research/tooling/parts/00-gui-step-inventory.md`), `plan/03-claude-run-playtests.md` and the M0/M1
blocks of `plan/MASTER-PLAN.md` v1.5. The inventory, the plan/03 section list and the M0/M1 register rows are
snapshotted in `tests/gates/WP-141/snapshots/` and checked against the project files by
`tools/gates/wp-141/check-snapshots.mjs`; this map is checked by `tools/gates/wp-141/check-map.mjs`.

This is the tool map builders use from now on (BUILDER-COMMON "Text-only first"). A step a builder meets that is
not in this map is a gap: report it, do not reach for the screen.

## How to read the map

**Route** (the final route, after WP-141):
- **text**: a command line, a file edit, a script or a log, with no window input. Needs a PROVEN WP-205 probe in
  the Evidence column. A window may open (the game, SF1Edit, the CK under MO2) but nothing is clicked or typed.
- **UIA**: pywinauto's UI Automation backend reads (and, once proven, drives) a window by its control tree.
  Needs P9 (PARTIAL: reads proven, invoking a control not yet).
- **screen**: needs eyes or real input: computer use in a block, or Stephen. The Reason column says why.
- **mixed** (parts B and C only): the procedure or WP has text parts (with evidence) and screen parts (with a
  reason); the screen part is listed in part D.

**Reason tags** (screen and mixed rows): **V:** visual judgement (faces, art, lips, "looks right"); **H:** human
only (sign-in, UAC, legal agreement, the computer-use access card, New Game N25); **F:Pn:** WP-205 probe Pn
FAILED or was PARTIAL for this step, and its fallback applies; **U:** no text route was probed for this step
(WP-205 did not cover it); it stays on screen until a later probe proves a route.

**Night rule** (from P2, P2b, P2d, P3): a line whose route is text can run on an unattended night through
`sktr_game.ps1` with no computer-use card; screen rows need a block while Stephen is around (plan/03 §11).

**Tools** (leaf 141.2, `tools/pc/`): `sktr_game.ps1` (one dev-game session: MO2 closed check, INI and list
backup and edit, startup bat, `ModOrganizer.exe -p <profile> run -e "Starfield (dev)"`, wait for the harness
`SKTR|DONE` line, self quit or kill at the timeout, logs collected, everything restored, `ContentCatalog.txt`
backed up to and restored from the `E:\SkipTracerBackup\localappdata-<date>-<time>\` session folder);
`sktr_mo2.ps1` (profile list edits with MO2 closed, packed-clean install by unzip, the engine load-order rule,
`run -e`); `sktr_wwise.ps1` (WwiseConsole batch conversion and format check); `sktr_shot.py --window`
(PrintWindow capture of one window); `sktr_uia.py` (UIA dump and find); the dev-only harness scripts
`tools/pc/harness/SkTr_HarnessCase.psc` and `SkTr_HarnessSmoke.psc` (dev-only plugin `SkTr_Harness.esm`; not `SkTr_Test*`, which names shipped records such as `SkTr_TestCell`). The records-as-code generator is leaf 141.3
(written "generator (141.3)" below); until it exists, record work keeps the plan's current CK procedure.

## A. Inventory steps

One row per inventory id (35 in the snapshot); a step with a text half and a screen half is split into rows
`<id>a`, `<id>b`.

| ID | Step | Nature | Route | Tool / command | Evidence | Reason |
|---|---|---|---|---|---|---|
| CK-01 | Launch the CK through MO2, load files, set the active file, dismiss warnings | M | screen | Launch only by `sktr_mo2.ps1 -Run "Creation Kit (dev)"` (P4 ran the CK under MO2 with no input); the CK session itself is kept for the steps in this table that stay on screen (CK-07, CK-08, CK-09, CK-10, CK-06b), in a block while the PC is free | `tests/gates/WP-205/evidence/P4/` | F:P4 (headless CK switches exit 0 but write nothing, or never exit; every CK run shows the window and takes focus); UIA (P9) reads the CK menu bar only |
| CK-02 | Author non-dialogue records (QUST, GLOB, MESG, NPC_, FACT, LVLI, PERK, OMOD, COBJ, packages, ships) | M | text | generator (141.3) writes the records with Mutagen; Spriggit YAML is the diffable text; `sktr_xedit.ps1 SkTr_Report.pas -Gate` reads them back; record types beyond the eight P5 wrote (QUST, DIAL, INFO, MESG, TMLM, NPC_, CELL, ACHR) are proved by the 141.3 round-trip gate before a WP relies on them | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P11/` | - |
| CK-03 | Quest stage fragments and script properties (VMAD) | M | text | generator (141.3) writes the VMAD script, property and stage fragment; `PapyrusCompiler.exe` from the shell with the flags file, no `-release` (`tools/build.ps1`); no fragment box | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P6/` | - |
| CK-04a | Dialogue records: DIAL, INFO, conditions, response voice type and WEM File number | M | text | generator (141.3); the INFO WEM File number comes from the generator's own record, so the voice file name is known without the CK | `tests/gates/WP-205/evidence/P5/` | - |
| CK-04b | Scenes and voiced playback from a generated INFO | M | screen | CK scene editor in a block until leaf 141.3 adds scenes and a voiced INFO as its first unproven cases and leaf 141.5 plays them in game | - | U: P5 did not cover scenes or voiced playback from a Mutagen INFO |
| CK-05 | Terminals (TMLM): pages and menu items | M | text | generator (141.3); P5 wrote a TMLM terminal that the harness found in game by FormID; terminal text is linted from the source sheet (`text_lint.py`) | `tests/gates/WP-205/evidence/P5/` | - |
| CK-06a | Cell records from a spec: CELL, refs, markers, doors, Location, no-reset flag | M | text | generator (141.3) places CELL and ACHR/REFR records from a coordinate spec (positions in metres, P8 side finding); the result is looked at by GM-09 captures | `tests/gates/WP-205/evidence/P5/` | - |
| CK-06b | Cell art pass, lighting and acoustics ("final art") | V | screen | CK render window, Stephen or a block | - | V: art judgement |
| CK-07 | Navmesh generate and finalize | M | screen | CK GUI in a block while the PC is free (or UIA once invoking is proven) | `tests/gates/WP-205/evidence/P4/` | F:P4 (`-UpdateNavmeshGeneration` and `-FinalizeNavmeshes` never exit; killed at 305 s and 900 s) |
| CK-08 | NPC face design | V | screen | CK face editor; Stephen | - | V: faces |
| CK-09 | FaceGen export for non-template NPCs | M | screen | CK GUI bake in a block, or NPCs built from templates/presets that need no bake; leaf 141.5 retries `-ExportFaceGenData:<esm> Geometry` on an NPC with its own face edits | `tests/gates/WP-205/evidence/P4/` | F:P4 (`-ExportFaceGenData` exited 0 but wrote nothing for a plain copy of a vanilla NPC) |
| CK-10 | FaceFX lip files (`Audio > Run FaceFX Compiler`) | M | screen | CK GUI in a Stephen block (or UIA once proven), or the line ships without lips (decision for Stephen); WHOLE/TRIM vanilla lines keep their vanilla lips | `tests/gates/WP-205/evidence/P8/` | F:P8 (LipGenerator output is FaceFX editor data, bytes equal to the `.facefx`; the mouth did not move in game); F:P4 (`-CompileFaceFXAnims` wrote nothing) |
| CK-11 | Save the work file and convert to the medium `SkipTracer.esm` | M | text | generator (141.3) writes the `.esm` with the medium flag set; Spriggit round trip byte-identical; `sktr_xedit.ps1` header gate | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P11/` | - |
| CK-12 | Read values the CK shows (the voice file name of a response) | R | text | the WEM File number from the generator's INFO record (P5 wrote 0x0031BBE8); SF1Edit `-script` dump (`sktr_xedit.ps1`) | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P11/` | - |
| GM-01a | Title screen: skip it, start in a cell (scratch start) or load a save | M | text | `sktr_game.ps1 -BatLines "coc <cell>"` or `-BatLines "load <save>"`: `sStartingConsoleCommand=bat sktr_<id>` runs at start with no input | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P2b/` | - |
| GM-01b | New Game and character creation | H | screen | Stephen, by the plan's N25 rule | - | H: the dev title screen ignores computer-use input for New Game (FH-5); Stephen's (N25) |
| GM-02 | Console commands (`coc`, `help`, `set`, `setstage`, `additem`, `save`/`load`, `bat`) | M | text | per-case bat at game start (`sktr_bat.py` writes it, `sktr_game.ps1 -BatFile`); everything after start is native Papyrus in the harness (`SetStage`, `SetValue`, `MoveTo`, `PlaceAtMe`); `Debug.ExecuteConsole` is never used (P2c FAILED in retail) | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P2b/` | - |
| GM-03 | Per-session smoke test (plan/03 §6.2) | M | text | `sktr_game.ps1` with `tools/pc/harness/SkTr_HarnessSmoke.psc`: load the save from the bat, core quests running, our quest FormID logged for the `FDxx` slot compare, `MoveTo` the test-cell marker, `SKTR|DONE`, self quit; a second run relaunches and loads; the end-to-end run is leaf 141.5 | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P2b/`, `tests/gates/WP-205/evidence/P5/` | - |
| GM-04 | Menus, terminal pages, dialogue choices, inventory use, vendors, jail choice | M | screen | computer use in a block; the harness replaces a menu where a scripted equivalent exists (the case file says which) | - | U: WP-205 probed no text route into game menus; the game takes menu input from real devices only [INFERRED] |
| GM-05 | Movement and travel (walks, starmap, piloting, docking) | M | screen | computer use in a block; harness `MoveTo`/`PlaceAtMe` stands in where the line is not about the travel itself (plan/03 §8.5); soaks that test only stack dumps and growth use `dbg seq soak` (text) | - | U: no text route for real movement was probed |
| GM-06 | Combat (with and without `tgm`) | M | screen | computer use in a block; harness `StartCombat` and scripted damage where the line allows it | - | U: no text route for player combat was probed |
| GM-07 | Passing game time | M | text | harness `GameHour.SetValue` from Papyrus (`dbg wait` falls back to it); the wait menu is not needed | `tests/gates/WP-205/evidence/P2d/no-such-file.txt` | - |
| GM-08a | Read state the line checks (quest stages, values, counts, `help` output) | R | text | harness `SKTR|...` lines through `Debug.TraceUser` to `Logs\Script\User\`, checked by `sktr_log.py` and `sktr_game.ps1 -Done` | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P2d/` | - |
| GM-08b | Read on-screen text (terminal pages, message boxes, HUD, subtitles) | R | text | `sktr_shot.py <ID> <name> --window Starfield.exe` (PrintWindow of the game window only, windowed mode) and Claude reads the PNG; no computer use; reaching the page is GM-04 | `tests/gates/WP-205/evidence/P3/` | - |
| GM-09 | Visual checks (faces, scars, outfits, purple textures, black faces, flicker) | V | screen | eyes on `sktr_shot.py --window` captures in `glance/` (Stephen) or a computer-use block for a live look | `tests/gates/WP-205/evidence/P3/` | V: visual judgement |
| GM-10 | Lip-sync check | V | screen | Stephen, from a clip or a P3 frame burst | `tests/gates/WP-205/evidence/P8/` | V: lip movement; F:P8 (no text-made lip file drives the mouth) |
| GM-11 | Computer-use keep-alive screenshot every 5 minutes | M | text | removed: shell nights run through `sktr_game.ps1` and need no approval to keep alive; evidence captures are `sktr_shot.py --window` | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P3/` | - |
| GM-12 | Quit to desktop by the menu | M | text | the harness calls `Debug.QuitGame()` after `SKTR|DONE`; `sktr_game.ps1` kills only at the timeout and records `EXIT_REASON` | `tests/gates/WP-205/evidence/P2/` | - |
| MO-01 | Packed-clean install (`SkTr-fresh`, install from archive, enable, lock, read warnings) | M | text | `sktr_mo2.ps1 -Action install-zip` (unzip into `mods\<name>`, `modlist.txt`/`plugins.txt` edits, MO2 closed); the load-order compare uses the engine rule (core masters first, BlueprintShips last) | `tests/gates/WP-205/evidence/P10/` | - |
| MO-02 | Plugin and profile toggles | M | text | `sktr_mo2.ps1 -Action enable` / `disable` with MO2 closed; CRLF kept | `tests/gates/WP-205/evidence/P10/` | - |
| MO-03 | Launch the CK or SF1Edit from MO2's executables list | M | text | `sktr_mo2.ps1 -Action run -Exe "<title>"` builds `ModOrganizer.exe -p <profile> run -e "<title>"` (or `run <exe> -a <args>`) with MO2 closed; the CK under MO2 with no input is the launch half of P4 (PARTIAL for its switches) | `tests/gates/WP-205/evidence/P10/` | - |
| XE-01 | Look at unknown SF1Edit dialogs | R | text | every SF1Edit run is `-autoexit -R:<log>` under a timeout (`sktr_xedit.ps1`); a run that hits the timeout is reported with a `sktr_shot.py --window SF1Edit64.exe` capture, never clicked | `tests/gates/WP-205/evidence/P11/`, `tests/gates/WP-205/evidence/P3/` | - |
| WW-01 | Wwise Launcher sign-in and licence registration | H | text | not needed: WwiseConsole converts with Wwise unregistered (P7); no Launcher step remains | `tests/gates/WP-205/evidence/P7/` | - |
| WW-02 | WAV to `.wem` conversion | M | text | `sktr_wwise.ps1 -WavDir <dir> -Out <dir>`: `WwiseConsole.exe convert-external-source` with a `.wsources` list, then N in = N out, RIFF tag 0xFFFF, mono, 44100 Hz | `tests/gates/WP-205/evidence/P7/` | - |
| OB-01 | Clip recording and review | V | screen | recording is already text (`sktr_rec.py` through obs-websocket); the one-time OBS scene setup and the review are Stephen's | - | V: Stephen judges clips; U: OBS scene setup by file was not probed |
| OS-01 | File Explorer folder checks | M | text | the Remote Control shell runs in Stephen's desktop session and does the same checks | `tests/gates/WP-205/evidence/P1/` | - |
| OS-02 | Browser web forms (Audiokinetic registration, GitHub sign-in on bor) | H | screen | Stephen | - | H: sign-in and legal agreement in Stephen's name |
| OS-03 | UAC prompts | H | screen | Stephen | - | H: computer use cannot answer UAC |
| OS-04 | Approving the computer-use access card | H | screen | Stephen, only at the start of a block that holds screen rows (part D) | - | H: the card is Stephen's |

## B. plan/03 procedures

One row per procedure section of `plan/03` (§1-§14; §15-§16 are history); a section with text and screen
steps is mixed and its screen part is in part D.

| ID | Section | Route | Tool / command | Evidence | Reason |
|---|---|---|---|---|---|
| P03-1 | What Claude does on bor | mixed | shell work as listed, plus the game loop (`sktr_game.ps1`), shell capture (`sktr_shot.py --window`) and records as code; computer use only for part D | `tests/gates/WP-205/evidence/P1/`, `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P3/` | V: judging faces, art, lips; U: menus, movement, combat (GM-04..GM-06) |
| P03-2 | Safety rules | text | `sktr_common.py` guards (modlist tree), `sktr_game.ps1` (MO2 closed check, INI/list restore, `ContentCatalog.txt` backup and restore per rule 11), `sktr_mo2.ps1` (profile files only while MO2 is closed, CRLF) | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/restore/` | - |
| P03-3.1 | Layout | text | folder work in the shell | `tests/gates/WP-205/evidence/P1/` | - |
| P03-3.2 | Game files | text | copy and hash in the shell (done in WP-002) | `tests/gates/WP-205/evidence/P1/` | - |
| P03-3.3 | Profile settings | text | `sktr_mo2.ps1` list edits and `sktr_game.ps1` per-run INI edits (`sStartingConsoleCommand`, windowed mode for P3) with MO2 closed | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P10/` | - |
| P03-3.4 | One-time setup steps | mixed | installs, profiles, SF1Edit test load by shell (`sktr_xedit.ps1`); step 9 console checks by bat (`sktr_game.ps1`); step 10 New Game is Stephen's | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P11/` | H: UAC installs (N14) and New Game (N25) |
| P03-3.5 | Setup permission list | mixed | folder grants and installs in the shell; the computer-use app list shrinks to the part D steps | `tests/gates/WP-205/evidence/P1/` | H: the access card and UAC are Stephen's |
| P03-3.6 | First hour on bor (FH tests) | text | done 2026-12-09/10; the rechecks use `sktr_game.ps1` (FH-5 scratch start, FH-12 time by P2d) | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P2d/` | - |
| P03-4.1 | Scripts in the repo | text | adds `sktr_game.ps1`, `sktr_mo2.ps1`, `sktr_wwise.ps1`, `sktr_uia.py` and `sktr_shot.py --window` to the §4.1 table | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P3/`, `tests/gates/WP-205/evidence/P7/`, `tests/gates/WP-205/evidence/P10/` | - |
| P03-4.2 | Case files | text | case files gain the bat lines and the harness case; `STEP` lines that need menus or movement are the screen part of their line | `tests/gates/WP-205/evidence/P2/` | - |
| P03-4.3 | Recording | mixed | `sktr_rec.py` start and stop (already text) | `tests/gates/WP-205/evidence/P1/` | V: Stephen reviews clips; U: OBS scene setup |
| P03-4.4 | Measurement | text | PresentMon CLI, `sktr_audio.py level`, heartbeat lines, save sizes: all shell; nothing on screen (the P8 run also measured output peaks this way) | `tests/gates/WP-205/evidence/P2/` | - |
| P03-5.1 | Order of app launches for the request | screen | only before a computer-use block (part D steps); shell nights launch nothing for a card | - | H: the access card needs the apps running and Stephen's answer |
| P03-5.2 | What the one request contains | screen | the request lists only the apps the block's screen rows need | - | H: Stephen answers the card |
| P03-5.3 | Keys the game needs | screen | only for GM-04..GM-06 lines in a block | - | U: menus, movement and combat take real input |
| P03-6.1 | Preflight | text | all shell; step 11 is `sktr_game.ps1`'s session backup (`E:\SkipTracerBackup\localappdata-<date>-<time>\`) | `tests/gates/WP-205/evidence/restore/`, `tests/gates/WP-205/evidence/P1/` | - |
| P03-6.2 | Smoke test | text | `sktr_game.ps1` + `SkTr_HarnessSmoke.psc` (steps 1-5 by bat and harness, step 6 by a second session that loads the save); DT menu replaced by calling the same debug verb from the harness | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P2b/`, `tests/gates/WP-205/evidence/P5/` | - |
| P03-6.3 | Running a case | mixed | mark, bat, harness, `sktr_shot.py --window`, `sktr_log.py check`, results CSV: text; `STEP` lines with menus, movement or combat in a block | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P3/` | U: GM-04..GM-06 |
| P03-6.4 | Teardown | text | quit by the harness (`Debug.QuitGame`), `sktr_game.ps1` restores lists, INIs and `ContentCatalog.txt` and copies the logs; `sktr_log.py summary` | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/restore/` | - |
| P03-6.5 | After every CK session (harvest) | text | `sktr_ck_harvest.ps1` (already text); with the generator the plugin is written by the generator, not harvested | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P11/` | - |
| P03-6.6 | Packed-clean install (`E<n>-F00`) | mixed | `sktr_mo2.ps1 -Action install-zip` and the smoke test by `sktr_game.ps1` | `tests/gates/WP-205/evidence/P10/`, `tests/gates/WP-205/evidence/P2/` | V: one capture per new asset class (face, voiced line with lips, mesh, terminal page) is judged by eyes |
| P03-7.1 | Save library storage | text | `sktr_save.py` (already text); the location capture is `sktr_shot.py --window` | `tests/gates/WP-205/evidence/P3/` | - |
| P03-7.2 | Restoring saves | text | `sktr_save.py restore`, then `load <name>` in the startup bat | `tests/gates/WP-205/evidence/P2b/` | - |
| P03-7.3 | How each save is made | mixed | console-built steps by bat and harness (`setstage`, `additem`, `SetStage`, `SetValue`); the played parts (last quest of a questline, buying ships) in a block | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P2b/` | H: New Game saves are Stephen's (N25); U: played quest steps, vendors and dialogue |
| P03-8.1 | Our debug entry points (`dbg`) | text | `dbg` verbs from the startup bat (`cgf` at start) or called by the harness; timed verbs run in quest timers | `tests/gates/WP-205/evidence/P2/` | - |
| P03-8.2 | Batch files | text | `sktr_bat.py` writes `sktr_<ID>.txt`; `sktr_game.ps1` sets `sStartingConsoleCommand=bat sktr_<ID>` | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P2b/` | - |
| P03-8.3 | Vanilla commands | text | in the startup bat; later steps by native Papyrus (P2c: `Debug.ExecuteConsole` does nothing in retail); time by `GameHour` (P2d) | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P2d/` | - |
| P03-8.4 | Verify before use | text | each unverified command tried from a bat with the harness logging the result (WP-008) | `tests/gates/WP-205/evidence/P2/` | - |
| P03-8.5 | When console use invalidates a test | text | rule unchanged; the case result lists the bat lines used | `tests/gates/WP-205/evidence/P2/` | - |
| P03-9.1 | What works by computer use | screen | menus, dialogue, terminals, inventory, starmap, short walks, close fights in a block | - | U: no text route into menus, movement or combat was probed |
| P03-9.2 | Low confidence steps | screen | docking, dogfights, long walks, minigames, faces: block or Stephen | - | V: faces and feel; U: hand-flown docking and fights |
| P03-9.3 | Standard travel loop | mixed | stack-dump and growth soaks by `dbg seq soak` with `sktr_shot.py --window` evidence; the starmap loop for pacing lines in a block | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P3/` | U: starmap travel by real input |
| P03-10 | Stephen's sessions | screen | Claude prepares saves, INI and the shortcut by shell; the session is Stephen playing | - | H: Stephen's experience session |
| P03-11 | Approval expiry and long runs | text | shell nights through `sktr_game.ps1`; no keep-alive screenshots; computer-use blocks only for part D | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P3/` | - |
| P03-12 | Logs | text | `Papyrus.0.log` and the harness user log (`Logs\Script\User\SkTr_Harness.0.log`) read by `sktr_log.py`; `sktr_game.ps1` copies both | `tests/gates/WP-205/evidence/P2/` | - |
| P03-13 | Crash and hang handling | text | `sktr_game.ps1` timeout kill with `EXIT_REASON=KILLED_AT_TIMEOUT`, a `sktr_shot.py --window` capture before the kill, `Get-WinEvent` and log copies | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P3/` | - |
| P03-14 | Evidence and hand-off | text | evidence files and hashes by shell; `glance/` PNGs from `sktr_shot.py --window` | `tests/gates/WP-205/evidence/P3/` | - |

## C. M0/M1 work packages with PC runs

One row per M0/M1 register row whose Runs column names a PC kind. "PC-CK" parts become generator + shell
(text) wherever only records and scripts change; the CK stays for navmesh, FaceGen and lips. "PC-G" parts run
through `sktr_game.ps1` and the harness; lines that need menus, movement, combat or eyes stay on screen.

| ID | PC part | Route | Tool / command | Evidence | Reason |
|---|---|---|---|---|---|
| WP-002 | Toolchain pin and dev setup | mixed | installs, hashes, profiles and first-hour rechecks in the shell; `sktr_game.ps1` session records feed `check-contentcatalog.mjs` | `tests/gates/WP-205/evidence/P1/`, `tests/gates/WP-205/evidence/restore/` | H: UAC installs and sign-ins (N14, N18) |
| WP-004 | Create the plugin | text | generator (141.3) writes `SkipTracer.esm` (medium flag), Spriggit round trip, `sktr_xedit.ps1 SkTr_Report.pas -Gate` | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P11/` | - |
| WP-005 | Core shells: records and compile; init-line counts in game | mixed | generator (141.3) + `PapyrusCompiler.exe`; init counts by `sktr_game.ps1` runs (scratch start, mid-save install, five reloads by five sessions) | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P6/`, `tests/gates/WP-205/evidence/P2b/` | H: the New Game case is Stephen's (N25) |
| WP-006 | Test cell, holding cell, debug terminal | mixed | generator (141.3) for CELL, refs, TMLM and the debug quest; `sktr_game.ps1` checks `coc SkTr_TestCell`; the dev-only harness becomes the test driver | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P2/` | F:P4 (holding-cell navmesh); U: opening terminal pages is a menu (GM-04) |
| WP-007 | Build and packaging pipeline v0 | text | `tools/build.ps1`: PapyrusCompiler, Archive2, `sktr_xedit.ps1` gate; install check by `sktr_mo2.ps1 -Action install-zip` + `sktr_game.ps1`; the harness stays out (it is not under `scripts/Source`) | `tests/gates/WP-205/evidence/P6/`, `tests/gates/WP-205/evidence/P10/`, `tests/gates/WP-205/evidence/P11/` | - |
| WP-008 | Console cookbook check and first `NEW` save | mixed | every unverified command from a bat, results logged by the harness; time by `GameHour` | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P2b/`, `tests/gates/WP-205/evidence/P2d/` | H: `NEW` and `TUT` start with New Game (N25) |
| WP-009a | Save library part a | mixed | console-built steps by bat and harness, saves by `save <name>` in a bat or the harness, restores by `sktr_save.py` | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P2b/` | H: `WANTED` starts with New Game (N25); U: vendor buying for `FLEET-FULL` and played questline ends |
| WP-009b | Save library part b | mixed | as WP-009a | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P2b/` | H: `NEW-BASE` starts with New Game; U: played quest steps, `NGP` entering the Unity |
| WP-010 | Read-only lookup pass | text | `sktr_xedit.ps1` scripts under a timeout | `tests/gates/WP-205/evidence/P11/` | - |
| WP-011 | G-10 tracker device terminal | mixed | generator (141.3) for the TMLM and the item; harness counts open/close errors in the log | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P2/` | U: opening the terminal on foot, in combat, in the pilot seat and in zero-g needs real input; V: entries render |
| WP-012 | G-11, G-06, G-27 persistence, names, text | mixed | generator records; harness sets and reads AVs, keywords, outfits across `sktr_game.ps1` save/load/quit sessions | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P2b/` | V: names on HUD, scanner and dialogue, scars and outfits by eyes on captures |
| WP-013 | G-12 crime gold and events | mixed | harness reads and sets crime gold and logs events; travel events need movement | `tests/gates/WP-205/evidence/P2/` | U: grav jump, landing and dock events need real piloting |
| WP-014 | G-19, G-59 capture transport, hunter survival | mixed | harness drives the threshold, fade, gear move and cleanup and logs each; 20 repeats as sessions | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P2b/` | U: combat with 3 hostiles; V: no death screen |
| WP-015 | G-13, G-04, G-20, G-60, G-61 ships, boarding, landing | mixed | harness spawn, fight-by-script and cleanup cycles, save and size by shell; generator for test records | `tests/gates/WP-205/evidence/P2/`, `tests/gates/WP-205/evidence/P5/` | U: docking, boarding and landing need real piloting |
| WP-016 | G-03, G-05, G-21, G-22 ship state reads | mixed | harness reads the values and logs them | `tests/gates/WP-205/evidence/P2/` | U: changing the home ship and stealing a ship are played |
| WP-017 | G-01, G-02, G-29, G-35 boards and runtime placement | mixed | script-source reading and generator test quests; harness logs placement | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P2b/` | V: the poster on the HQ display; U: mission board menus |
| WP-018 | G-07, G-24, G-25 security, scanner, bounty | mixed | harness sets faction alliances and logs combat state | `tests/gates/WP-205/evidence/P2/` | V: the scanner red silhouette; U: surrender in combat |
| WP-019 | G-18, G-30 cruise exit, PCM overlays | mixed | generator test quest; harness logs | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P2/` | U: cruise needs piloting; V: overlay seen on the planet |
| WP-020 | G-14, G-37 NG+ carry-over, Artifact count | mixed | harness logs perks, AVs, globals and stage tallies on the library saves | `tests/gates/WP-205/evidence/P2b/` | U: entering the Unity is played |
| WP-021 | G-15 plugin removal | text | `sktr_mo2.ps1 -Action disable` with MO2 closed, `load` from the bat, 30 minutes of log by `sktr_game.ps1 -Timeout` | `tests/gates/WP-205/evidence/P10/`, `tests/gates/WP-205/evidence/P2b/` | - |
| WP-022 | G-09, G-16, G-34 companions | mixed | `sktr_xedit.ps1` reads; harness lowers affinity by script and logs | `tests/gates/WP-205/evidence/P11/`, `tests/gates/WP-205/evidence/P2/` | U: companion dialogue checks |
| WP-023 | G-26a/b/c, G-38 voice | mixed | `sktr_wwise.ps1` conversion; generator INFO with the WEM File number; playback and output level by harness + `sktr_audio.py` | `tests/gates/WP-205/evidence/P7/`, `tests/gates/WP-205/evidence/P5/` | F:P8 (lips); V: Stephen hears splices; U: scene-line and player-line playback until 141.3/141.5 prove them |
| WP-024 | G-23, G-36 vanilla state reads | text | harness reads the stages on the four CF saves loaded from the bat and logs them | `tests/gates/WP-205/evidence/P2b/`, `tests/gates/WP-205/evidence/P2/` | - |
| WP-032 | G-32 Key gating prototype | mixed | `sktr_xedit.ps1` reads; generator barriers; harness logs door states | `tests/gates/WP-205/evidence/P11/`, `tests/gates/WP-205/evidence/P5/` | U: *Deep Cover* and *Rook Meets King* are played |
| WP-034 | G-39..G-48 vanilla reads | mixed | `sktr_xedit.ps1` lookups; harness reads stages and catches events on loaded saves | `tests/gates/WP-205/evidence/P11/`, `tests/gates/WP-205/evidence/P2b/` | U: live-save events that need played steps |
| WP-035 | G-49..G-58 reward records | mixed | `sktr_xedit.ps1` origin checks; generator test records; harness save/load checks | `tests/gates/WP-205/evidence/P11/`, `tests/gates/WP-205/evidence/P5/` | U: hand-off menus and ship rooms walked |
| WP-200 | Cloud Papyrus check vs the CK compiler | text | `PapyrusCompiler.exe` from the shell on the 20 samples | `tests/gates/WP-205/evidence/P6/` | - |
| WP-201 | Quest lifecycle | text | harness runs 50 stop/start cycles and logs each item's state | `tests/gates/WP-205/evidence/P2/` | - |
| WP-202 | Leader removal and Deal staging | mixed | harness clears Essential, kills or parks, logs 60 minutes | `tests/gates/WP-205/evidence/P2b/` | U: playing on past SFTA00 |
| WP-203 | Trackers lockout | mixed | harness blocks, tries to start, logs; plugin removal by `sktr_mo2.ps1` | `tests/gates/WP-205/evidence/P2b/`, `tests/gates/WP-205/evidence/P10/` | U: handing in a mission and the display are menus |
| WP-204 | Runtime station in a vanilla orbit | mixed | harness places and logs | `tests/gates/WP-205/evidence/P2/` | U: flying to and docking with the station |
| WP-205 | Text-only toolchain proof | text | done on bor (the evidence of this map) | `tests/gates/WP-205/evidence/P1/` | - |
| WP-141 | This WP's live runs (leaf 141.5) | text | one live run of each 141.2 tool on bor, shell only | `tests/gates/WP-205/evidence/P2/` | - |
| WP-040 | Bounty ledger and bands | text | generator records + PapyrusCompiler; tests by harness | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P6/` | - |
| WP-041 | Price sources | text | generator + compile; harness tests | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P6/` | - |
| WP-042 | First mark and Wanted trait | text | generator + compile; harness tests on the library saves | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P6/` | - |
| WP-043 | Settings terminal page | mixed | generator TMLM + compile | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P6/` | U: using the terminal page is a menu |
| WP-044 | Hunter factions and grunt templates | text | generator FACT, NPC_, LVLI (types beyond P5's eight proved by the 141.3 round trip first) | `tests/gates/WP-205/evidence/P5/` | - |
| WP-045 | Roster quest and self-only memory | text | generator + compile; harness tests | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P6/` | - |
| WP-046 | First 8 named hunters | mixed | generator NPC_ records and placement | `tests/gates/WP-205/evidence/P5/` | V: faces (CK-08); F:P4 (FaceGen export, CK-09) |
| WP-047 | Hunt director | text | generator + compile; harness tests | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P6/` | - |
| WP-048 | Ground encounters and buy-off | mixed | generator + compile | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P6/` | U: the buy-off dialogue choice; F:P4 (navmesh for any new cell) |
| WP-049 | Space encounters and scan sweep | mixed | generator + compile | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P6/` | U: space combat and scanning need piloting |
| WP-050 | Capture and escape | mixed | generator + compile; harness drives capture | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P6/` | F:P4 (navmesh of capture cells); U: escape on foot |
| WP-051 | Tracker device v1 and alerts | mixed | generator TMLM, MESG + compile | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P6/` | U: device menus |
| WP-052 | Slates and dossier v1 | mixed | generator + compile | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P6/` | U: reading a slate from the inventory is a menu (GM-08b captures then read it) |
| WP-053 | Self-only upgrades v1 | text | generator + compile; harness tests | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P6/` | - |
| WP-054 | Signature ships | mixed | generator for the records the 141.3 round trip proves | `tests/gates/WP-205/evidence/P5/` | U: ship records (GBFM, BlueprintShips) are not in P5's eight types; V: ship looks |
| WP-055 | Pay-down kiosk activator | mixed | generator + compile | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P6/` | U: using the kiosk is a menu |
| WP-056 | Optional content detection | text | generator + compile; harness on the profiles with and without the content (`sktr_mo2.ps1`) | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P10/` | - |
| WP-057 | M1 integration build and PC pass | mixed | build by `tools/build.ps1`, `E3-F00` by `sktr_mo2.ps1 -Action install-zip`, harness lines by `sktr_game.ps1` | `tests/gates/WP-205/evidence/P10/`, `tests/gates/WP-205/evidence/P2/` | U: scenario lines with menus, movement or combat; V: asset checks |
| WP-059 | M1 save tests | text | install, update and removal by `sktr_mo2.ps1` and `load` from the bat; harness logs the state | `tests/gates/WP-205/evidence/P10/`, `tests/gates/WP-205/evidence/P2b/` | - |
| WP-060 | M1 playtest against D38 | screen | testers and Stephen play | - | H: human playtest (D38) |
| WP-061 | Prepare to uninstall routine v1 | text | generator + compile; harness runs the routine and logs the cleanup; removal by `sktr_mo2.ps1 -Action disable` and `load` from the bat | `tests/gates/WP-205/evidence/P5/`, `tests/gates/WP-205/evidence/P10/`, `tests/gates/WP-205/evidence/P2b/` | - |

## D. Still on screen

Every row above routed screen or mixed, with who does it. "CU block" = a computer-use block booked while
Stephen is around (plan/03 §11), opened by one access card. This is the draft of Stephen's one-page
"what still needs the screen" summary (leaf 141.4).

| Row | Owner | Why |
|---|---|---|
| CK-01 | CU block | the CK session for CK-07/CK-09/CK-10 and the art pass; F:P4 |
| CK-04b | CU block | scenes and voiced playback until 141.3/141.5 prove them; U |
| CK-06b | Stephen | art pass; V |
| CK-07 | CU block | navmesh switches never exit; F:P4 |
| CK-08 | Stephen | faces; V |
| CK-09 | CU block | FaceGen export wrote nothing headless; F:P4 (retry in 141.5) |
| CK-10 | Stephen | lip files; F:P8 (or ship without lips, Stephen's decision) |
| GM-01b | Stephen | New Game (N25); H |
| GM-04 | CU block | menus, terminal pages, dialogue choices; U |
| GM-05 | CU block | movement, travel, piloting, docking; U |
| GM-06 | CU block | combat; U |
| GM-09 | Stephen | visual checks on captures (`glance/`); V |
| GM-10 | Stephen | lip-sync; V |
| OB-01 | Stephen | clip review and one-time OBS scene; V |
| OS-02 | Stephen | sign-ins and web forms; H |
| OS-03 | Stephen | UAC; H |
| OS-04 | Stephen | the access card at the start of each CU block; H |
| P03-1 | CU block | the screen part of "what Claude does": GM-04..GM-06 |
| P03-3.4 | Stephen | UAC installs and New Game; H |
| P03-3.5 | Stephen | the access card; H |
| P03-4.3 | Stephen | clip review, OBS scene; V |
| P03-5.1 | CU block | app launches before a block's card |
| P03-5.2 | Stephen | answering the card; H |
| P03-5.3 | CU block | keys for GM-04..GM-06 |
| P03-6.3 | CU block | case STEP lines with menus, movement or combat |
| P03-6.6 | Stephen | judging the asset-class captures; V |
| P03-7.3 | Stephen or CU block | New Game saves (Stephen); played quest steps (CU block) |
| P03-9.1 | CU block | menus, dialogue, starmap, walks, fights |
| P03-9.2 | Stephen or CU block | docking, dogfights, faces and feel |
| P03-9.3 | CU block | the starmap loop for pacing lines |
| P03-10 | Stephen | his own sessions |
| WP-002 | Stephen | UAC installs and sign-ins |
| WP-005 | Stephen | the New Game init case |
| WP-006 | CU block | holding-cell navmesh; terminal pages |
| WP-008 | Stephen | `NEW` and `TUT` start with New Game |
| WP-009a | Stephen or CU block | `WANTED` New Game (Stephen); vendor and played steps (CU block) |
| WP-009b | Stephen or CU block | `NEW-BASE` New Game (Stephen); played steps (CU block) |
| WP-011 | CU block | opening the terminal in each situation; render check |
| WP-012 | Stephen or CU block | names and looks on HUD, scanner, dialogue |
| WP-013 | CU block | travel events need piloting |
| WP-014 | CU block | combat with 3 hostiles |
| WP-015 | CU block | docking, boarding, landing |
| WP-016 | CU block | ship change and theft are played |
| WP-017 | CU block | the HQ display and mission board |
| WP-018 | CU block | scanner silhouette, surrender |
| WP-019 | CU block | cruise and overlay |
| WP-020 | CU block | entering the Unity |
| WP-022 | CU block | companion dialogue |
| WP-023 | Stephen | lips and splice listening |
| WP-032 | CU block | played CF quests |
| WP-034 | CU block | played live-save steps |
| WP-035 | CU block | hand-off menus, ship rooms |
| WP-202 | CU block | playing on past SFTA00 |
| WP-203 | CU block | mission hand-in and display |
| WP-204 | CU block | flying to the station |
| WP-043 | CU block | the settings page menu |
| WP-046 | Stephen | faces and FaceGen |
| WP-048 | CU block | buy-off choice; navmesh of new cells |
| WP-049 | CU block | space combat and scanning |
| WP-050 | CU block | escape on foot; capture-cell navmesh |
| WP-051 | CU block | device menus |
| WP-052 | CU block | slate reading from the inventory |
| WP-054 | Stephen or CU block | ship records in the CK; ship looks |
| WP-055 | CU block | the kiosk menu |
| WP-057 | CU block | scenario lines with real input; asset checks |
| WP-060 | Stephen | human playtest |
