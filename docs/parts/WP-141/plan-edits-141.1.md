# WP-141 proposed plan edits (from leaf 141.1; applied by the orchestrator in leaf 141.4)

Written 2026-12-10 from `docs/parts/WP-141/gui-step-map.md`. MASTER-PLAN and `plan/` are orchestrator-owned and
were **not** edited here; leaf 141.4 applies these edits as one logged contract revision. Section numbers are
MASTER-PLAN v1.5 and `plan/01`-`plan/03` as of 2026-12-10. `tools/gates/wp-141/check-plan-edits.mjs` checks that
every inventory row the map routes text or UIA is named in section 2 with a target.

## 1. Edits by file

### MASTER-PLAN
- **§2.2 Version control rules, "Authoring mode" and "Default mode" bullets.** Replace the CK-saved-ESM default
  with records as code: the generator (leaf 141.3, Mutagen.Bethesda.Starfield) writes `SkipTracer.esm` with the
  medium flag set; Spriggit YAML is the diffable text and round-trips byte-identical (P5); SF1Edit `-script`
  reads back (P11). The CK is used only for navmesh, FaceGen, lips, scenes (until 141.3/141.5 prove them) and a
  final open check. The harvest bullet applies only to those CK sessions.
- **§2.5 step 1.** "The ESM per §2.2" becomes "the generator's ESM"; the chain is generator -> PapyrusCompiler
  (P6) -> Archive2 -> `sktr_xedit.ps1` gate (P11), all shell.
- **§2.6 Release gate for debug records.** Add: the dev-only harness (`SkTr_Harness.esm`, scripts
  `SkTr_Harness*` in `tools/pc/harness/`) is never under `scripts/Source/` and never in a package listing
  (`tools/gates/wp-141/check-harness.mjs`); it is a separate plugin enabled only in dev profiles. Note for the
  record: the brief's name `SkTr_Test*` was not used because `SkTr_TestCell` and `SkTr_Test_<Scenario>` ship.
- **§2.11 pins.** Add rows: WwiseConsole (the CK's Wwise 2021.1.10.7883 on bor, P7; registration not needed);
  Mutagen.Bethesda.Starfield and Spriggit with the .NET SDK (N24; versions from P5's run); pywinauto (the version
  P9 ran; `tools/pc/requirements-uia.txt`, Windows only); xEdit 4.1.5t to try (P11 HITME warning). Change the
  FaceFX row: `-CompileFaceFXAnims` writes nothing and LipGenerator output is editor data (P4, P8), so lips
  stay a CK GUI step.
- **§3.1 Runs column.** `PC-CK` -> `C + PC shell` for the WPs whose map row (part C) is text; mixed rows keep
  `PC-CK` only for the screen part named in the map's part D (navmesh, FaceGen, lips, scenes).
- **§3.7 batch notes and B1 row.** Shell nights through `sktr_game.ps1`; computer-use blocks only for part D.
- **WP-004, WP-006, WP-008, WP-023, WP-037, WP-125 blocks.** As in the brief §2 table; WP-141's own block drops
  `sktr_lip.ps1` (P8 FAILED: no text route makes runtime lip files) and names the harness `SkTr_Harness*`.
- **§1.2 N26.** Re-scope: blocks only for part D rows.

### plan/01
- **F-02** debug harness: the dev-only harness quest and startup bat replace `dbg seq` from the console for
  Claude-run lines; `Debug.ExecuteConsole` is never used (P2c FAILED).
- **F-05** build: the generator chain of §2.5.
- **F-06** test cell and test quests: generator-written; checks by harness log lines.
- **F-76** voice: WwiseConsole conversion (P7) into our own voice folder; lips by the CK GUI or none (P8).
- **Gate checks** that say "in the CK" for a record-only step (G-49 "in the CK and game", ship records in
  `01` l.375 and l.502 stay CK until ship records pass the 141.3 round trip).

### plan/02
- **Punch lines (§3 intro).** CHECK by `SKTR|` log line wherever the state is scriptable; `shot` becomes
  `sktr_shot.py --window` (P3) for R lines; V lines keep Stephen's `glance/`.

### plan/03
- **§1** "Computer use on MO2, SF1Edit, the Creation Kit, the game and OBS" -> computer use only for part D.
- **§3.3, §3.5, §5.1-§5.3** the app list, keys and clipboard shrink to the part D steps; no clipboard typing.
- **§4.1** add `sktr_game.ps1`, `sktr_mo2.ps1`, `sktr_wwise.ps1`, `sktr_uia.py`, `sktr_shot.py --window`.
- **§6.1-§6.4** preflight, smoke, case and teardown by `sktr_game.ps1` and the harness (§6.2 steps 1-6 as in the
  map row P03-6.2); teardown step 1 quits by the harness, step 8 is the tool's restore.
- **§6.6** step 2 by `sktr_mo2.ps1 -Action install-zip`.
- **§8.2** "If `bat` does not work, Claude types each line (clipboard)" -> `bat` is proven (P2, P2b); no typing.
- **§8.3 Time row** method (1) is `GameHour.SetValue` from Papyrus (P2d).
- **§9.3, §11** no keep-alive screenshots; soaks by `dbg seq soak` with `sktr_shot.py --window` evidence.

### plan/unlazy-state/BUILDER-COMMON.md and MASTER-PLAN §1 briefing item 5
- Point builders at `docs/parts/WP-141/gui-step-map.md` (already named in "Text-only first"); a GUI step not in
  the map is reported as a gap.

## 2. Map rows and where they land

Every inventory row the map routes text or UIA, with the plan places that still send it to the screen or to
the CK today.

| ID | Target | Edit |
|---|---|---|
| CK-02 | MASTER-PLAN §2.2, §3.1 Runs; plan/01 F-05 | records by the generator; Runs `C + PC shell` for record-only WPs |
| CK-03 | MASTER-PLAN §2.2, §2.4 fragments bullet; plan/03 §6.5 | fragments and VMAD by the generator; the harvest only after CK sessions |
| CK-04a | MASTER-PLAN WP-088, WP-125 blocks; plan/01 F-76 | DIAL/INFO by the generator; WEM File number from the record |
| CK-05 | MASTER-PLAN WP-006, WP-011, WP-043, WP-051 blocks; plan/01 F-06 | TMLM by the generator |
| CK-06a | MASTER-PLAN WP-006, WP-089, WP-126 blocks; plan/01 F-06 | CELL and refs by the generator from a spec |
| CK-11 | MASTER-PLAN §2.2 authoring mode, §2.5 step 1, WP-004 | no `.esp` convert; the generator writes the `.esm` |
| CK-12 | MASTER-PLAN §3.7 FH-8b note, WP-023 | the voice file name from the generator's INFO |
| GM-01a | plan/03 §6.2 step 1, §9.1; MASTER-PLAN §3.7 | startup bat `coc`/`load`, no title-screen input |
| GM-02 | plan/03 §5.2 clipboard, §6.3 step 2, §8.2 | bat at start, harness after; no clipboard typing |
| GM-03 | plan/03 §6.2 | harness smoke (`SkTr_HarnessSmoke`) through `sktr_game.ps1` |
| GM-07 | plan/03 §8.3 Time row; plan/01 F-02 `dbg wait` | `GameHour.SetValue` from Papyrus |
| GM-08a | plan/02 §3 intro; plan/03 §1 "Reading what is on screen" | state by `SKTR|` log lines |
| GM-08b | plan/02 `shot` lines; plan/03 §4.1 `sktr_shot.py` row | PrintWindow capture of the game window, read from the PNG |
| GM-11 | plan/03 §9.3, §11; MASTER-PLAN §1.2 N26 | keep-alive screenshots removed |
| GM-12 | plan/03 §6.2 step 6, §6.4 step 1 | the harness quits; kill only at the timeout |
| MO-01 | plan/03 §6.6 step 2; plan/02 E1-F05 | unzip + list edits (`sktr_mo2.ps1 -Action install-zip`) |
| MO-02 | plan/03 §2 rules 5-6, §11 plugin toggles | list edits with MO2 closed (`sktr_mo2.ps1`) |
| MO-03 | plan/03 §5.1 step 2, §11 | `ModOrganizer.exe -p <profile> run -e "<title>"` |
| XE-01 | plan/03 §2 rule 6 "look at any unknown dialog (screenshot) before clicking" | `-autoexit` under a timeout; capture on timeout, never click |
| WW-01 | MASTER-PLAN §1.2 N18, §2.11 Wwise row | registration not needed for conversion (P7) |
| WW-02 | MASTER-PLAN §2.11, WP-023, WP-125; plan/01 F-76 | `sktr_wwise.ps1` batch conversion |
| OS-01 | plan/03 §3.5 and §5.2 (File Explorer in the app list) | folder checks by shell; drop explorer.exe from the card |

## 3. What does not change

CK-01 (as the CK session for the steps below), CK-04b, CK-06b, CK-07, CK-08, CK-09, CK-10, GM-01b, GM-04,
GM-05, GM-06, GM-09, GM-10, OB-01, OS-02, OS-03, OS-04: the map's part D. The plan text for these stays, with
the reason from the map added where the plan does not give one (for CK-10: P8's finding that LipGenerator
output is editor data).

## 4. GUI markers for the leaf 141.4 grep gate

The 141.4 gate greps MASTER-PLAN, `plan/01`, `plan/02`, `plan/03` and BUILDER-COMMON for these markers, case
insensitive, and passes when every hit is on a line listed as an exception (a part D step, history, or the
change log):

- markers: `computer use`, `computer-use`, `clipboard`, `keep-alive`, `on screen`, `in the CK`,
  `Install a new mod from archive`, `type each line`, `menu clicks`, `Quit the game to desktop by the menu`
- counts on 2026-12-10 (before the edits; for scale only): MASTER-PLAN `computer use` 13, `computer-use` 20,
  `in the CK` 4, `clipboard` 2, `keep-alive` 2; plan/03 `computer use` 11, `computer-use` 14, `clipboard` 5,
  `keep-alive` 3; plan/02 `computer use` 4, `on screen` 4; plan/01 `in the CK` 8
- exceptions (allowed after the edits): lines about part D rows (faces, art, lips, navmesh, FaceGen, scenes,
  menus, movement, combat, New Game, sign-ins, UAC, the access card), the §8 change logs, `plan/03` §15
  (history), and any line that says a step no longer needs the screen.

## 5. Open points for the orchestrator or Stephen

- **Harness name.** The brief's `SkTr_Test*` names shipped records (`SkTr_TestCell`, `SkTr_Test_<Scenario>`,
  `docs/naming.md`); the harness is `SkTr_Harness*` instead. Confirm, or rename the shipped records.
- **Lips (CK-10).** No text route: either a Stephen CK block per voice wave or lines ship without lip movement
  (Stephen's decision, D143 spirit). WHOLE/TRIM vanilla lines keep their lips.
- **Menus, movement, combat (GM-04..GM-06).** WP-205 did not probe them; they stay in computer-use blocks. A
  later verify package could try UIA or scripted equivalents per case.
