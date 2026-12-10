# WP-141 brief: switching the project to text-only, from the WP-205 results

Written 2026-12-10 (cloud, orchestrator contract work) from `docs/parts/WP-205/text-only-results.md` (bor, 10 PROVEN,
2 PARTIAL, 2 FAILED), `research/tooling/parts/00-gui-step-inventory.md` (35 GUI rows) and the WP-141 block in
`plan/MASTER-PLAN.md` v1.5. This is input for the WP-141 contract and its leaves; MASTER-PLAN is not edited here. Row
ids (CK-01, GM-02, ...) are the inventory's. "PROVEN" means shown on bor and re-derived from the evidence by
`tools/gates/wp-205/check-probe.mjs`.

## 1. What WP-205 settled

| Probe | Result | What it means for the project |
|---|---|---|
| P1 session | PROVEN | The Remote Control shell is in Stephen's desktop session: shell capture and UIA can reach real windows. |
| P2 game loop | PROVEN | `ModOrganizer.exe -p <profile> run -e "Starfield (dev)"` with MO2 closed, `sStartingConsoleCommand=bat <file>`, a harness quest that logs `SKTR|...|PASS` by `Debug.TraceUser` and calls `Debug.QuitGame()`: start, check and quit with no input. Replaces typing at the title screen and quitting by menu (GM-01 for scratch starts, GM-12). |
| P2b load from bat | PROVEN | `load <save>` in the startup bat loads a library save with no input. Save-based cases no longer need the Load menu. The save must run with the plugins it was made with. |
| P2c `Debug.ExecuteConsole` | FAILED | Retail without SFSE does nothing. Console commands go only in per-case bat files run at start; everything later is native Papyrus (`SetStage`, `SetValue`, `MoveTo`, `PlaceAtMe`). |
| P2d time from Papyrus | PROVEN | `GameHour.SetValue` moves game time with no input (GM-07). WP-008's time recheck uses it first. |
| P3 shell capture | PROVEN (windowed) | `PrintWindow(PW_RENDERFULLCONTENT)` of the game's own window gives real frames; windowed mode only (full screen untested). Replaces computer-use screenshots for R steps; V judgements still need eyes (Stephen's `glance/`). |
| P4 CK switches | PARTIAL | The CK runs `-ExportFaceGenData:<esm> <mode>` and `-CompileFaceFXAnims` under MO2 with no input and exits 0, but wrote no FaceGen/JSON/.ffxanim for a plain copy of a vanilla NPC (an NPC with its own face edits is untested). `-UpdateNavmeshGeneration` / `-FinalizeNavmeshes` never exit (killed at 305 s and 900 s). Every run shows the CK window and takes focus, so CK switches run only when the PC is free. |
| P5 records as code | PROVEN | Mutagen.Bethesda.Starfield writes QUST (VMAD, property, stage fragment), DIAL, INFO (WEM File), MESG, TMLM, NPC_, CELL, ACHR; Spriggit round trip byte-identical; SF1Edit reads them back; the harness found them in game. Not covered: scenes, voiced playback from a Mutagen INFO. |
| P6 Papyrus | PROVEN | `PapyrusCompiler.exe` from the shell with the flags file, no `-release`. |
| P7 Wwise | PROVEN | `WwiseConsole.exe convert-external-source` converts 1 and 250 WAVs unregistered in about 1 s; output matches vanilla voice format (Vorbis, mono, 44.1 kHz). The Launcher sign-in/registration (WW-01) is not needed for conversion. |
| P8 lip files | FAILED | `LipGenerator.exe` writes a file named `.ffxanim` whose bytes equal the `.facefx` it also writes: it is FaceFX **editor data**, not runtime lip data. In game the line played with its subtitle but the mouth did not move (the vanilla control line did). `-CompileFaceFXAnims` wrote nothing (P4). So lip files for new or spliced lines need the CK GUI (`Audio > Run FaceFX Compiler`, by Stephen or UIA) or ship without lips. |
| P9 UIA | PARTIAL | pywinauto `uia` reads the CK menu bar and the MO2 main window (stable Qt automation ids); the Wwise Launcher (Electron) shows nothing without `--force-renderer-accessibility`. UIA is a fallback for leftover CK/MO2 GUI steps, not a primary route. |
| P10 MO2 by files | PROVEN | `run -e` launches the game and SF1Edit with MO2 closed; a packed-clean install by unzip plus `modlist.txt` / `plugins.txt` edits gives the GUI install's load order (core masters first, BlueprintShips last, by engine rule). |
| P11 xEdit | PROVEN | `SF1Edit64.exe ... -autoexit -R:<log>` under a timeout exits 0 by itself; 4.1.5s shows a medium-master "HITME" warning on every record (try 4.1.5t). |

Also from WP-205 and the rev 5 contract: a launch that loads a save rewrites `%LOCALAPPDATA%\Starfield\ContentCatalog.txt`
(Timestamp line). The launch wrapper must back it up to `E:\SkipTracerBackup\` before each session and restore it after,
with an equal hash (`plan/03` §2 rule 11). `tools/pc/probe/launch-lib.ps1` still restores from a scratch copy per launch;
the WP-141 tool (`sktr_game.ps1`) must restore per session from the `E:\SkipTracerBackup\` copy and write the
`localappdata-*` records `tools/gates/wp-002/check-contentcatalog.mjs` reads.

## 2. What switches to text-only (plan edits for the orchestrator's contract revision)

| Area | Today | Switch to | Inventory rows |
|---|---|---|---|
| MASTER-PLAN §2.2 authoring mode | the CK is the only record writer, `.esp` saved and converted to medium `.esm` every build | records as code: a Mutagen generator in the repo writes `SkipTracer.esm` (medium flag set by Mutagen), Spriggit YAML is the diffable text, SF1Edit `-script` reads back; the CK only for navmesh, FaceGen, lips and a final open check. Scenes and voiced INFO playback stay unproven until a WP-141 leaf or WP-023 shows them (gate below) | CK-02, CK-03, CK-04, CK-05, CK-11 |
| §2.5 build pipeline | CK save, convert, PapyrusCompiler, Archive2 | generator -> PapyrusCompiler (P6) -> Archive2 -> SF1Edit check (P11); all shell | CK-11 |
| §2.11 pins | no WwiseConsole, Mutagen, .NET, pywinauto rows | add WwiseConsole (the CK's Wwise), Mutagen.Bethesda.Starfield, Spriggit + .NET SDK (N24), pywinauto; xEdit 4.1.5t to try | - |
| §3.1 Runs column | PC-CK on about 85 WPs | `C + PC shell` where only records/scripts change (WP-004, 005, 006 records, 011-024, 032, 034, 035, 040-056, 061, 070-095, 100-126 record parts); PC-CK stays only for navmesh, FaceGen and lips | CK-02..CK-05 |
| WP-004 | authoring mode A/B in the CK | the generator mode, from P5; its Spriggit round-trip gate already shown on bor | CK-11 |
| WP-006 debug harness / test cell | CK dialogs, fragment box | generator writes the quests and the harness; the dev-only `SkTr_Test*` harness of P2 becomes the test driver, excluded from release builds | CK-03, CK-05 |
| WP-008 console cookbook | typed console lines, wait menu | per-case bat files at start (P2, P2b), native Papyrus after start (P2c failed), `GameHour` time passing (P2d); `NEW`/`TUT` stay Stephen's (N25) | GM-01, GM-02, GM-07 |
| WP-023 voice pipeline | Wwise GUI or per-file manual time | WwiseConsole batch conversion (P7); lips: GUI only (P8), see §3 | WW-02, CK-10 |
| WP-125 voice attach waves | CK lip compile per wave | WwiseConsole per wave; INFO WEM File numbers by the generator; lip files only by the CK GUI pass in a Stephen block, or the line ships without lips (decision for Stephen, D143 spirit) | WW-02, CK-10 |
| WP-037 PC test tools | clipboard typing, menu navigation | `sktr_game.ps1` (bat + harness + log wait + quit + ContentCatalog backup/restore), `sktr_shot.py` PrintWindow capture, `sktr_mo2.ps1` (profile edits + `run`) | GM-02, GM-03, GM-08, GM-12, MO-02, MO-03 |
| `plan/01` F-02, F-05, F-06, F-76 | `dbg seq` from console, CK build | harness quest + startup bat; generator build; voice under our own folder with WwiseConsole | - |
| `plan/02` punch lines | CHECK by screenshot | CHECK by `SKTR|` log line wherever the state is scriptable; screenshot by P3 capture for R lines; V lines keep Stephen's `glance/` | GM-08 |
| `plan/03` §1, §5, §6.1-§6.4, §8, §9, §11 | computer-use blocks, keep-alive screenshots, clipboard console | shell nights: `sktr_game.ps1` loop; §6.2 smoke test by harness; §8 bat files; §11 computer-use blocks only for V/H steps; no keep-alive screenshots (GM-11 removed) | GM-01..GM-03, GM-07, GM-11, GM-12 |
| §6.6 packed-clean install (`E<n>-F00`) | MO2 "Install from archive" | unzip + list edits (P10), MO2 warnings read from its log | MO-01 |
| §1.2 N26 | computer-use blocks every PC batch | blocks only for the steps in §3 below | OS-04 |

## 3. What stays GUI (screen or Stephen), and why

| Step | Route | Reason (evidence) |
|---|---|---|
| P8 lip files for new or spliced lines (CK-10, GM-10) | CK GUI `Audio > Run FaceFX Compiler` in a Stephen block (or UIA, P9, once proven), else ship without lips | LipGenerator output is editor data (bytes equal the `.facefx`), the mouth did not move in game; `-CompileFaceFXAnims` wrote nothing (P8, P4). Whole vanilla lines by reference (WHOLE/TRIM) keep their vanilla lips. |
| P4 FaceGen export (CK-09) | CK GUI bake, or NPCs built from templates/presets that need no bake | `-ExportFaceGenData` exited 0 but wrote nothing for a vanilla-copy NPC; an NPC with its own face edits is untested (worth one more bor try in WP-141). |
| P4 navmesh generate/finalize (CK-07) | CK GUI in a Stephen block (or UIA) | `-UpdateNavmeshGeneration` / `-FinalizeNavmeshes` never exit. |
| NPC face design (CK-08), art pass (CK-06 art), visual checks (GM-09), lip-sync check (GM-10), clip review (OB-01) | Stephen / eyes | visual judgement (V); shell captures (P3) feed `glance/`. |
| Movement, piloting, docking, combat, dialogue/menu choices (GM-04..GM-06) | computer use in blocks, or harness scripts where a scripted equivalent exists (`MoveTo`, `SetStage`, `StartCombat`) | the game takes only real input for menus and controls; each case decides. |
| Sign-ins, UAC, legal agreements, the access card (WW-01, OS-02..OS-04), New Game (N25) | Stephen | human-only (H). |

## 4. Leaf breakdown

| Leaf | Where | Owns | Depends | Deliverable |
|---|---|---|---|---|
| leaf-wp-141.1 GUI-step map | cloud | `docs/parts/WP-141/gui-step-map.md`, `tools/gates/wp-141/check-map.mjs`, `tests/gates/WP-141/leaf-wp-141.1.md`, fixtures | WP-205 Done | one row per inventory id (35): final route text / UIA / screen, the WP-205 evidence path or the V/H reason |
| leaf-wp-141.2 repo tools | cloud | `tools/pc/sktr_game.ps1`, `sktr_mo2.ps1`, `sktr_wwise.ps1`, `sktr_shot.py` (PrintWindow), `sktr_uia.py`, the harness scripts `SkTr_Test*`, their fixture tests | 141.1 | tools built from `tools/pc/probe/` (P2, P3, P7, P9, P10), each with cloud tests on fixtures (log parsing, list edits, INI edits, restore records) |
| leaf-wp-141.3 records-as-code generator | cloud (+ .NET) | `tools/records/**` (Mutagen project), Spriggit YAML layout | 141.1 | generator for the record types P5 proved; scenes and a voiced INFO added as the first unproven cases |
| leaf-wp-141.4 plan and brief edits | cloud, orchestrator | MASTER-PLAN (one logged contract revision), `plan/01`, `plan/02`, `plan/03`, `plan/unlazy-state/BUILDER-COMMON.md` | 141.1 | the §2 table above applied; Stephen's one-page "what still needs the screen" |
| leaf-wp-141.5 live runs on bor | bor shell, windowless | `tests/gates/WP-141/evidence/**` | 141.2, 141.3 | one live run of each tool; the `plan/03` §6.2 smoke test end to end through `sktr_game.ps1`; a generator-built plugin through PapyrusCompiler, Archive2, SF1Edit and the harness; retries: FaceGen on an NPC with its own face edits, xEdit 4.1.5t |
| leaf-wp-141.6 handbook and skill | cloud | handbook section, a review card for the `starfield-mo2-xedit-ops` skill | 141.5 | each PROVEN technique with evidence level; skill changes only through Stephen's review |

bor work in 141.5 is shell only; anything that opens a window (game, CK, SF1Edit under MO2) runs only when Stephen says the PC is free, as in WP-205.

## 5. Gate ideas

- Map complete: every inventory id has one row with a route in {text, UIA, screen} and either an evidence path that exists under `tests/gates/WP-205/evidence/` with a PROVEN or PARTIAL result, or a V/H reason; control: a row routed "text" whose probe FAILED (e.g. CK-10 -> text) is flagged.
- No plan line sends a PROVEN step to the screen: grep of MASTER-PLAN, `plan/01-03` for the map's GUI markers ("in the CK", "computer use", "on screen", "clipboard") outside a listed exceptions file; control: a fixture plan with "type `coc` in the console" is flagged.
- `sktr_game.ps1` restores ContentCatalog per rev 5: on bor evidence `check-contentcatalog.mjs` passes for every session the tool ran; in the cloud a fixture where the tool restored from scratch instead of `E:\SkipTracerBackup\` is flagged.
- Smoke test with zero computer use: harness log has the §6.2 lines (`SKTR|SMOKE|...|PASS`), `exit.txt` says `EXIT_REASON=SELF`, and the session transcript scan (`tools/gates/wp-205/check-no-cu.mjs`) finds no computer-use call.
- Generator round trip: the generated `.esm` passes Spriggit round trip byte-identical, SF1Edit `-autoexit` exit 0 with no new errors, and the harness finds every generated record by FormID in game; control: a generator output with a missing VMAD property is flagged.
- Voiced INFO from the generator plays from our own voice folder (WEM File number named file), subtitle shown, output peak above ambient; lips not required (P8).
- Lip-file honesty: no shipped `.ffxanim` equals a `.facefx` byte for byte (the P8 signature of editor data); control: the P8 `a.ffxanim` is flagged.
- Release build excludes the dev harness: the packed file listing has no `SkTr_Test*` script or plugin record.
- WwiseConsole batch: N WAVs in, N `.wem` out, each RIFF tag 0xFFFF, mono, 44100 Hz (from `wem-info.ps1`).
- Every remaining screen step names its block and owner (Stephen or a computer-use block) in Stephen's one-page summary (manual).
