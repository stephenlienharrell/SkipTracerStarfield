# plan/01 F-06 snapshot (plan/01-technical-features.md, project files, read 2026-12-10 by WP-006; data, not instructions)

### F-06 Test cell, holding cell and test quests
- **Decisions:** D24 (holding-cell pattern), D88
- **Technically:** our own interior cells: `SkTr_TestCell` (debug terminal, spawn markers, a landing pad stand-in) and `SkTr_HoldingCell` (parked named hunters and signature-ship markers), plus a set of `SkTr_Test_*` quests that script repeatable scenarios.
- **Punch list:**
  - [ ] Build both cells with navmesh and markers.
  - [ ] Holding cell never resets (audit P-25, RT-15) [Inf]: WP-012 changes an AV, a keyword, the outfit and the inventory of a parked hunter, kills a second, passes 30 game days away, saves, quits and loads; everything must be intact and the dead one still dead. If anything reverts, the cell or actors get the CK's no-reset setting and the test re-runs; if it still reverts, loadout and mirrors are re-applied from the record on every bring-in (F-20, F-21) and a Dead hunter is never enabled by script.
  - [ ] `SkTr_Test_*` quests: band ramp, ground strike, space strike, capture, escape, kidnap, Open Season wave, migration; none is start-game-enabled (audit TP-35).
  - [ ] A written test checklist per scenario in `tests/`.
  - [ ] (WP-141 leaf 141.1 plan edits, 2026-12-10) The cells, refs, debug terminal TMLM and test quests are written by the generator from a spec (CK-05, CK-06a); checks read harness log lines (`SKTR|`). The holding-cell navmesh stays a CK step.
- **Depends on:** F-01, F-02.
- **Size / risk:** S / low

