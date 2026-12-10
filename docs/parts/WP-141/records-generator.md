# WP-141 leaf 141.3: records-as-code generator

Built 2026-12-10 in the cloud from the WP-205 P5 probe (`tools/pc/probe/mutagen/`, evidence
`tests/gates/WP-205/evidence/P5/`). Ledger: `tests/gates/WP-141/leaf-wp-141.3.md`. Usage and the full list of
supported and unsupported features: `tools/records/README.md`.

## What was built

| Part | Where | Tested in the cloud |
|---|---|---|
| Spec loader, validator, FormID lock, plan | `tools/records/recordslib/planner.py`, `schema/*.json` | yes (unit tests, G2-G5, G9) |
| C# Mutagen writer and dumper (.NET 10, Mutagen.Bethesda.Starfield 0.54.4) | `tools/records/SkTrRecords/` | no .NET SDK here: static parity (G12); build and tests on a .NET host (G10) |
| C# in-memory round-trip tests | `tools/records/SkTrRecords.Tests/` | runs with G10 |
| Mode-B convert and header rule | `tools/records/recordslib/esp.py` | yes (G6) |
| Diff check (plan vs readback dump) | `tools/records/recordslib/verify.py` | yes (G7) |
| Stage-fragment Papyrus sources | `tools/records/recordslib/fragments.py` | text only; compile on bor (H6) |
| Spriggit export step | `tools/records/recordslib/spriggit.py` | against a fake CLI (G8); real CLI on bor (H4) |
| CLI | `tools/records/sktr_records.py` (`plan`, `write`, `dump`, `verify`, `convert`, `header`, `fragments`, `spriggit`, `build`) | yes |

## Design choices (for the orchestrator's plan edits, leaf 141.4)

- **Two halves.** Python does everything that needs no Mutagen (specs, validation, FormIDs, convert, verify,
  Spriggit driving), so most of the generator is testable in the cloud without .NET; C# only maps the plan onto
  Mutagen types and reads plugins back. The plan JSON is the contract (`schema/fields.json`).
- **Mode B kept.** The generator writes the work file `SkipTracer.esp`, and the build converts it to
  `SkipTracer.esm` by setting the Master and Medium header flags; nothing else changes (FormIDs in a plugin are
  stored relative to its master list, and the file name is not inside the file). This keeps MASTER-PLAN §2.2's
  mode B as the one rule for both the CK and the generator. P5 wrote an `.esm` directly; the converted file
  reading back in Mutagen is a C# test, and its load in SF1Edit and the game is H3/H5 below.
- **FormIDs in a lock file**, never in specs: a spec cannot override or pick a FormID, a retired FormID is never
  reused, a FormID never changes kind, and `--frozen` makes a release build fail instead of moving an ID.
- **Master styles** come from the config when no game data is given: Starfield.esm full, SFBGS003.esm medium
  [READ: research/trackers-alliance/03-faction-lockout-technical.md, and the FD-prefixed 4-hex-digit IDs in
  research/rewards/02-reward-implementation-tech.md]. With `--data` Mutagen reads them from the files.
- **Templated NPCs need no game data**: `template` sets DefaultTemplate and the template flags (default: all 13).
  The TPTA per-flag template list is left empty [INFERRED: the vanilla NPC P5 copied had a DefaultTemplate and only a
  FactionsTemplate entry]; whether the game fills everything from DefaultTemplate is H7.
- **Fragments**: VMAD fields exactly as P5 (`Fragments:Quests:QF_<EditorID>_<local FormID 8 hex>`,
  `Fragment_Stage_<stage 4 digits>_Item_00`, StageIndex 0, Unknown2 1); the `.psc` uses the CK's AUTOCAST shape
  with one `kmyQuest.<call>` line [INFERRED from Fallout 4 CK output; compile check is H6].

## Deviations from the brief

- The cloud has no .NET SDK: the SDK download host is refused by this session's network policy, so the C# code was
  written against the Mutagen 0.54.4 source (cloned at the tag) and checked statically, not compiled. G10 stays
  unmet until `run_dotnet_tests.py` runs on a .NET 10 host. This is the first thing leaf 141.5 does.
- Scenes and a voiced INFO were the brief's "first unproven cases": the generator writes the voiced INFO's WEM
  File number (P5 proved the field) but scenes are rejected (`scenes` in the README table); a scene needs a bor
  proof first.
- Cells and placed references, which P5 also wrote, are rejected (E_PLACED_REF): the task scope lists no cell
  records and D26 forbids refs in vanilla cells; the holding cell stays a CK step until a leaf decides otherwise.
- The project spec folder `plugin/records/` holds only a README; no real records were written (no story content
  invented). Examples live in `tools/records/examples/` with `SkTr_Example_` IDs.

## Handoff to leaf-wp-141.5

Live runs on bor, shell only (anything that opens a window waits until Stephen says the PC is free). Use the repo
venv's Python with `tools/records/requirements.txt` installed. Each item's evidence goes under
`tests/gates/WP-141/evidence/records/`.

- **H1 dotnet build and tests.** Command: `python tools/records/run_dotnet_tests.py` (writes `tests/gates/WP-141/records/evidence/dotnet-test.json`; commit it). Pass: `DOTNET TESTS PASSED`, then leaf-wp-141.3 G10 re-verified met.
- **H2 generator build of the examples.** Command: `python tools/records/sktr_records.py build --specs tools/records/examples --lock <scratch>\examples.lock.json --out <scratch>\records --fragments <scratch>\Source` (game data found from the config, so the copyFrom NPC is included). Pass: `BUILD OK`; `VERIFY OK` with the copied NPC; header masters `Starfield.esm` only.
- **H3 SF1Edit readback of the built esm.** Command: SF1Edit `-autoexit -R:<log>` with a read-only script listing every record of `SkipTracer.esm` (as WP-205 P11, `tools/pc/probe/p11-xedit.ps1`). Pass: exit 0, every planned EditorID and FormID listed, no new errors beyond the known 4.1.5s medium-master warning.
- **H4 Spriggit round trip on the generated plugin.** Command: `python tools/records/sktr_records.py spriggit --plugin <scratch>\records\SkipTracer.esm --work <scratch>\spriggit` (real Spriggit.CLI 0.41.0). Pass: `SPRIGGIT OK` (YAML trees identical, rebuilt plugin byte-identical).
- **H5 harness FormID lookup in game.** Command: the WP-205 P2 loop (bat start, harness quest, `Debug.QuitGame`) with the built `SkipTracer.esm` enabled in the dev profile, the harness looking up each record by FormID with `Game.GetFormFromFile`. Pass: one `SKTR|RECORDS|<FormID>|PASS` line per record type and the example quest at stage 10 (its fragment ran).
- **H6 PapyrusCompiler on the emitted fragments.** Command: the WP-205 P6 command line on `<scratch>\Source\Fragments\Quests\QF_*.psc` with a stub `SkTr:Example:ExampleQuest` script defining `OnStage10()` and `OnDone()`. Pass: exit 0, one `.pex` per fragment script.
- **H7 templated NPC loads in game.** Command: in the H5 run, `PlaceAtMe` the templated example NPC next to the player and log its name, race and faction rank. Pass: the actor spawns with the template's look, `GetRace` equals HumanCrowdRace, and it is in the example faction at rank 1 (a capture by `sktr_shot.py` for Stephen's glance).
- **H8 voiced INFO plays.** Command: WP-023's voice route with a WEM placed under our own voice folder for the example INFO's WEM File number, line triggered by the harness. Pass: subtitle shown and audio peak above ambient in the capture; no lips required (P8).
