# WP-012 Gates G-11, G-06, G-27 (runtime persistence and alias names): results

Status: NO RESULT YET (bor batch b22 stopped at Part C "picks"; the answers come from the bor run per bor-run.md).

- 2026-12-21, b22: Starfield.esm has no scar head part (0 of 230 HDPT; scars are AVMD material records under
  ComplexGroup_Scars 008743, which Papyrus cannot set), so the ChangeHeadPart test uses a visible vanilla stand-in named
  in `tests/gates/WP-012/bor/headpart012.json` (1F7EF3 Human_Female_Jewelry_Bridge_01_F; gate B3 reworded to confirm
  it). Real hunter scars come from authored NPC face variants.
