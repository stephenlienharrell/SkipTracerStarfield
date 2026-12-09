# Snapshot: plan/01-technical-features.md F-69 (copied 2026-12-09 for leaf-wp-037.1:G29)

### F-69 Test program
- **Decisions:** D38, D88, D205
- **Technically:** test matrices for PC only (D88 amended, D205: no Xbox or PS5 testing; the console-safety lint in F-05 is the only console check), save tests (new game, mid-save install, CF states, NG+, update with DataVersion bump, removal), compatibility (sfta owned/not, Shattered Space, Terran Armada, a transponder-moving ship mod, TA HQ mods), soak, playtest bar.
- **Punch list:**
  - [ ] `tests/matrix.md`, save library (tagged test saves on Stephen's PC). Save cases added by the audit live in `plan/02`: New Game from the menu with the mod on (P-15), save and load mid-encounter and mid-capture (P-14), an update applied mid-strike (P-14), the update matrix (P-13), a load-order shift (P-39b).
  - [ ] Playtest script for D38 (can testers name a hunter and who/why).
  - [ ] Console-safety lint result in every release candidate's evidence pack (D205).
- **Depends on:** F-05, F-06.
- **Size / risk:** M / med
