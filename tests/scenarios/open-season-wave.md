# Scenario stub: Open Season wave

Stub written by WP-006 (plan/01 F-06: "a written test checklist per scenario in `tests/`"; scenario list from F-06's
`SkTr_Test_*` punch-list line, snapshot `tests/gates/WP-006/f06-snapshot.md`). The work package that builds this
system writes the steps, the expected lines and its `SkTr_Test_*` quest (never start game enabled, audit TP-35); this stub
fixes only the frame every scenario shares. Nothing below is a design decision about the scenario itself.

## Setup

- Start: `coc SkTr_TestCell` (a coc start gives no home ship; the dev harness gives one, WP-005), or the save the owning
  WP names from `tests/save-library.md`.
- `set SkTr_G_DebugMode to 1`; debug verbs through `cgf "SkTr:Debug.Run" ...`, the test cell's debug terminal, or the
  `SkTr_DebugCmd` fallback (`docs/parts/WP-006/console-cheatsheet.md`).
- `dbg mark <case ID>` before the first step, so the log check starts at the mark.

## Steps

- To be written by the work package that builds this scenario.

## Expected log lines

- To be written by the work package that builds this scenario (machine lines `SKTR|...` only, read after the console is
  closed; plan/03 section 8.2 rule).

## Clean-up

- `dbg audit` reads `spawned_loaded=0 aliases_filled=0 enc_running=0` once the scenario has ended (plan/03 section 8.1:
  every clean-up check expects the AUDIT value, not the mod's own counters).
- `dbg dump` before any hand-off save shows `debug_mode=0` and `test_quests_running=0` after debug mode is set back to 0
  (plan/03 section 10).
