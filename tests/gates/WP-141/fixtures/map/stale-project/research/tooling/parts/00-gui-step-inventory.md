# 00: GUI (screen-control) step inventory, Skip Tracer build on bor

As of 2026-12-10. Research only. Primary source: `plan/reviews/2026-12-10-gui-steps.md` (orchestrator, 14 rows); this file splits those rows into distinct steps and adds citations from `MASTER-PLAN.md` (MP), `plan/01` (01), `plan/02` (02), `plan/03` (03), `unlazy-state/pc/state/STATE-2026-12-09.md` (STATE), `CHANGELOG-bor.md` (CL), `RESTART.md`, and the `starfield-mo2-xedit-ops` skill (SKILL).

**Columns.** Freq: once / per-CK-session / per-WP / per-build / per-session / per-case / per-epoch. Nature: **M** = mechanical (fixed inputs, known expected result; only needs a GUI because the tool has no CLI or the game takes only real input), **R** = read-only pixels (reading text or numbers off the screen; OCR or a log could stand in), **V** = genuinely visual or human judgement (faces, art, "looks right", lip movement), **H** = human-only for non-visual reasons (legal consent, UAC, sign-in).

**Why it matters.** Approvals lapse after ~114 idle min and shell screenshots do not keep them alive (STATE FH-10; 03 §11); the game window needs full-screen control (review "Measured constraints"); cards that go unanswered overnight stop CK work (STATE: G24 second CK run, RESTART 05:05Z).

## Creation Kit (CK) — the biggest block; "the CK stays the only writer of records" (MP §2.2)

| ID | Step | Used in (cite) | Freq | Nature |
|---|---|---|---|---|
| CK-01 | Launch CK through MO2 (`SkTr-ck`), load Starfield.esm + SFBGS003.esm, set active file, dismiss load warnings | FH-2 (MP §3.7); WP-002 G5/G24 (STATE); every PC-CK WP; CKPE switched by `ckpe-switch.ps1` (CL 11:03) | per-CK-session | M |
| CK-02 | Author/edit non-dialogue records in CK dialogs: QUST (stages, aliases, SM nodes), GLOB, MESG, NPC_ stats/outfits, FACT, LVLI, PERK/SPEL, OMOD, COBJ, packages, weapons/armour, ship records (GBFM, BlueprintShips) | WP-004/005/006 (B1), WP-011..024, 032, 034, 035, 201-204 (B3), 040-056, 061 (B4), 070-095 (B6), 100-126 (B8), 137 — every row "PC-CK" in MP §3.1 register (~85 WPs); type list MP WP-004 H2 gate | per-WP | M |
| CK-03 | Quest-stage / script fragment entry: typing into the fragment box makes the CK write `QF_`/`TIF_` `.psc` and compile `.pex` into `MO2\overwrite`; script property filling (VMAD) | FH-2 PASS (STATE); WP-002 G24 throwaway quest `SkTr_Proto_G24` (CL 22:23); all quest WPs; harvest 03 §6.5 | per-WP | M |
| CK-04 | Dialogue: DIAL/INFO, scenes, conditions, player topics, response voice-type and WEM File number | WP-088 (story dialogue), 080-084, 090, 109, 120, 121, 124; 01 F-76 (l.1075); G-26b/G-26c/G-38 tests in WP-023 | per-WP | M |
| CK-05 | Terminals (TMLM) pages and menu items; SF1Edit cannot parse TMLM (SKILL "Known gaps"; MP WP-004 l.580) | WP-006 debug terminal, WP-011 tracker device (01 l.615), WP-043 settings page, WP-051, WP-052 | per-WP | M |
| CK-06 | Cell building: interiors from vanilla kits, placing refs, markers, doors, Location, no-reset flag, lighting and acoustics | WP-006 `SkTr_TestCell`/`SkTr_HoldingCell` (MP l.593); WP-050 capture cells, WP-089 story locations (MP l.1194), WP-093 side rooms, WP-115 art polish, WP-126 hideouts (MP l.1432); CK checklist 01 l.970 (M24-12) | per-WP | M for layout from a spec; **V** for art pass (WP-115 "final art") |
| CK-07 | Navmesh generate and finalize; "CK checklist: navmesh finalized" | WP-006 holding cell, WP-089, 093, 115, 126 (MP l.1348, l.1433); 01 l.120, l.791, l.1154, l.1287 | per-WP (per cell) | M for generate/finalize; V for hand cleanup |
| CK-08 | NPC face design (sliders/presets, scars, helmets) | WP-046 8 slice hunters, WP-094 story cast, WP-100 full roster "with looks" (MP l.957, l.1239, l.1255) | per-WP | **V** |
| CK-09 | FaceGen export for every non-template NPC (closure check MP §2.5 step 4c) | WP-046, WP-094 (gate "FaceGen exported and present on disk"), WP-100; filename freeze before first export (MP l.867, l.956) | per-WP + after any NPC edit | M |
| CK-10 | FaceFX lip-file generation, `Audio > Run FaceFX Compiler` (.wav beside .wem); "no CK command-line switch was found, batch lip generation is unproven until WP-023 runs 12 files unattended" | MP §2.11 l.347; 01 l.912, l.1099; WP-023 G-38; WP-125 waves 1-2 (every SPLICE/TRIM line, regenerate on hash change) | per-wave (hundreds of lines) | M |
| CK-11 | Save `.esp` work file and convert to medium `SkipTracer.esm` (authoring mode B, "on every build"); convert tool not stated in sources [Unverified whether CK or xEdit] | MP §2.2 authoring mode; FH-3 (STATE); WP-004; MP §2.5 step 1 | per-build | M |
| CK-12 | Read values the CK shows (e.g. "the file name the CK shows for the response") | FH-8b (MP §3.7); WP-023 naming | occasional | R (WP-125 already uses a SF1Edit dump of TRDA instead, MP l.1425) |

## Starfield (dev game copy) — every Claude-run playtest line

| ID | Step | Used in (cite) | Freq | Nature |
|---|---|---|---|---|
| GM-01 | Title screen / main menu: Enter to skip, Load, **New Game** + character creation. Dev copy ignores computer-use input at title; workaround `sStartingConsoleCommand=coc …`; New Game is Stephen-only (N25) | FH-5 (MP §3.7); 03 §6.2 steps 1-2, §9.1; WP-008 `NEW`/`TUT`, WP-009a `WANTED`, 009b `NEW-BASE` (03 §7.3); CL 10:10, 11:21 | per-session; New Game per save-build | M (char-creation choices trivial) |
| GM-02 | Type console commands via clipboard: `coc`, `help <EDID> 4 QUST`, `cgf`/`dbg …`, `set`, `setstage`/`getstage`, `player.additem`, `placeatme`, `tgm`, `sqv`, `save`/`load`, `bat sktr_<ID>` | 03 §6.3 step 2, §8; every CHECK line in 02 (E1-E8); FH-6/7/9; WP-008 cookbook; WP-009a/b console-built saves | per-case | M (plan §11 already moves timed ones to boot-time `bat` + `dbg seq`) |
| GM-03 | Per-session smoke test: load save, `help SkTr_Core`, read init lines, `coc SkTr_TestCell`, open DT, quit/reload/relaunch | 03 §6.2 | per-session | M |
| GM-04 | Menus, terminal pages, dialogue choices, inventory "use", vendor buying, jail choice | 02 E1-F04, E1-F06, E2-F06, E2-F09 (guard/jail), `FLEET-FULL` (03 §7.3); 03 §9.1 | per-case | M |
| GM-05 | Movement and travel: held WASD short walks, starmap select/land/grav jump, travel loop, piloting, docking/boarding | 03 §9.1-9.3 (E1-P01, E2-F10, E2-F20, `LONG` 3 h loop); 02 E1-F08, E2-F12; MP WP-015 G-61 landing | per-case; soaks | M (low confidence for docking, dogfights, 03 §9.2) |
| GM-06 | Combat with `tgm` (and some without) | 02 E1-F07 capture, E2-F04; 03 §9.1 | per-case | M |
| GM-07 | Passing game time (changed) (wait menu T does not open on dev copy) | FH-12 (MP §3.7); 03 §5.3, §8.3; WP-008 recheck | per-timed-case | M |
| GM-08 | Read on-screen text: terminal pages against source sheets (`E<n>-TXT`, because SF1Edit cannot dump TMLM), message boxes, HUD/scanner names, subtitles, inventory counts, `help` output; typo/hard-rule lint on what is read | 02 §3 intro (l.158), E1-F09; 03 §1 "Reading what is on screen", §6.2 step 3 (`shot`) | per-case; `E<n>-TXT` per-epoch | R |
| GM-09 | MANUAL visual checks: faces/scars/outfits persist, no purple texture or black face, no death screen, no guard hostility, precombine flicker near runtime doors | 02 E1-F07, E1-F09, E2-F00/`E<n>-F00` (03 §6.6 step 3-4), E2-F09; G-55 (01 l.1390); "judging faces" low-confidence 03 §9.2 | per-case / per-epoch | **V** (some go to Stephen as `glance/`, 02 §1.3) |
| GM-10 | Lip-sync check: speaker's face in view while a line plays | FH-8b (STATE l.101 "lips move"); G-26a (01 l.1359); WP-125 "PC playback confirmed"; `E<n>-F00` voiced-line shot | per-voice-test / per-epoch | **V** |
| GM-11 | Computer-use keep-alive screenshot every 5 min inside blocks and computer-use soaks | 03 §9.3, §11 (E3-P01, E7-P01, E8-P01) | per-block | M (exists only because of approval expiry) |
| GM-12 | Quit to desktop by the menu | 03 §6.4 step 1 | per-session | M (shell close message already allowed for night runs, §11) |

## Mod Organizer 2 GUI

| ID | Step | Used in (cite) | Freq | Nature |
|---|---|---|---|---|
| MO-01 | Packed-clean install: recreate `SkTr-fresh`, "Install a new mod from archive" with the tagged zip, enable, lock, read warnings (`shot mo2`) | 02 E1-F05 (l.196-197), `E<n>-F00` every epoch E2-E8; 03 §6.6; MP §2.5 step 7 | per-epoch (+B9b) | M (warning read is R) |
| MO-02 | Ad-hoc plugin/profile toggles and answering MO2 dialogs when not done by file edits | 03 §2 rules 5-6, §11 "plugin toggles"; SKILL "Load order" | rare | M |
| MO-03 | Launching CK/SF1Edit from the MO2 executables list (game already via `moshortcut://`) | CL 09:58, 11:03; 03 §5.1 step 2, §11 | per-session | M |

## SF1Edit (xEdit) GUI

| ID | Step | Used in (cite) | Freq | Nature |
|---|---|---|---|---|
| XE-01 | Look at unknown dialogs (e.g. "Add masters?") before clicking; occasional visual record inspection | SKILL "Running xEdit"; review row 10 | rare | R/M (all planned checks are `-script` runs via `sktr_xedit.ps1`, 03 §4.1) |

## Wwise (Audiokinetic)

| ID | Step | Used in (cite) | Freq | Nature |
|---|---|---|---|---|
| WW-01 | Launcher sign-in and non-commercial license registration (stopped at the Agreement checkbox) | MP §1.2 N18; WP-002; STATE l.64, l.90, l.98, l.107; RESTART l.4, l.30 | once | **H** (legal agreement in Stephen's name) |
| WW-02 | WAV to `.wem` conversion with the CK's Wwise project ("WP-023 shows conversion runs unattended for a folder, or records the per-file manual time"; WwiseConsole unverified on bor) | 01 l.912; MP §2.11 l.346; WP-023, WP-125 waves 1-2 | per-wave | M |

## OBS / recording

| ID | Step | Used in (cite) | Freq | Nature |
|---|---|---|---|---|
| OB-01 | Clip recording. Start/stop is already scripted (`sktr_rec.py` via obs-websocket, 03 §4.3); GUI only for one-time scene setup and the Xbox Game Bar fallback (Win+Alt+R key combo) | 02 `clip` (l.166): E1-F07, E1-F08, E2-F09, E2-F12; WP-119 splice QA clips (MP l.1380); Stephen's session shortcut 03 §10 | once (setup); clips per-case | M to record; **V/aural** for Stephen's review |

## Windows shell, browser, OS prompts

| ID | Step | Used in (cite) | Freq | Nature |
|---|---|---|---|---|
| OS-01 | File Explorer folder checks (requested in every computer-use card) | 03 §3.5, §5.2; STATE l.82, l.86 | rare | M (shell does the same) |
| OS-02 | Browser-pane web forms: Audiokinetic registration, GitHub sign-in on bor for push | STATE l.90, l.118; MP changelog 05:05Z | once | H |
| OS-03 | UAC prompts for system installs (computer use cannot answer them) | MP §1.2 N14; 03 §3.4 step 3 | once per install | H |
| OS-04 | Approving the computer-use access card itself (per block) | 03 §5, §11; STATE l.18, l.111 | per-block | H |

## Already text-only (no GUI step found)
Papyrus compile (PapyrusCompiler, FH-1), Archive2 BA2 packing (MP §2.5 step 4, `tools/build.ps1`), SF1Edit `-script` reports/dumps (`sktr_xedit.ps1`), Spriggit CLI (one-way export; FH-4), PresentMon CLI (03 §4.4), audio level (`sktr_audio.py`, `admin\audio-peak.ps1`), shell screenshots (`sktr_shot.py`), MO2 profile edits with MO2 closed, game launch via `moshortcut://`, `ckpe-switch.ps1`, Papyrus log parsing, hashing. **Not found in any source:** Notepad, StarfieldVT; "Starfield Voice Tool 0.10.1" appears only as an extraction tool (MP l.348, research/vanilla-voices/04), not a build step. Previs/precombine **generation** is not planned (only the G-55 in-game flicker check, GM-09).

## Counts
35 rows: CK 12, Starfield 12, MO2 3, SF1Edit 1, Wwise 2, OBS 1, OS/browser 4. Genuinely visual (V): CK-08, GM-09, GM-10, plus the art part of CK-06/CK-07 and Stephen's clip review (OB-01). Human-only non-visual (H): WW-01, OS-02, OS-03, OS-04. Everything else is mechanical (M) or read-only pixels (R).
