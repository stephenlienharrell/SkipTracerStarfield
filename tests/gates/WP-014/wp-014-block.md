# MASTER-PLAN WP-014 block (snapshot, copied 2026-12-20 from plan/MASTER-PLAN.md by the leaf-wp-014.1 builder)

**WP-014 Gate G-19: player capture transport**
- F/D: F-40 · D17, D99, D94
- Depends: 006 · Runs: PC-CK, PC-G (B3)
- Inputs (added 2026-12-09): `research/hunter-memory/00-synthesis.md` (capture and bleedout notes); CK `Actor.psc` (`SetGhost`, `SetNoBleedoutRecovery`, `OnEnterBleedout`), F-27's bleedout escape pattern; `plan/03` §8.5 (no `tgm` in defeat lines).
- Outputs (added 2026-12-09, pre-build review H3): `tests/gates/WP-014/**` (ledger copy, evidence files, the prototype's SF1Edit text dump and hash under `proto/`), `tools/gates/wp-014/**`, `docs/parts/WP-014/gate-results.md` (merged into `docs/gate-results.md` by the orchestrator); throwaway plugin `SkTr_Proto_WP014.esm` on bor only, never committed (§1.1 rule 4).
- Acceptance: during combat with 3 hostiles, at a health threshold the player is made immune, screen fades, gear moves to a container, player lands in a cell, hostiles are cleaned up, no death screen, works in a ship interior and on a planet; repeat 20 times without a stuck state. Fallback: player-chosen surrender prompt at low health.
- Added 2026-12-09 (final audit P-22, P-24, VO-18; one gate each):
  - two capture methods compared: the player alias Essential only during a live strike with the bleedout event, against a conditioned ability at a health threshold (a threshold cannot catch a one-hit kill); the result picks one (runnable on evidence files; manual: the orchestrator records the branch);
  - extra rows for the chosen method: pilot seat on the ground and in space, mid-dialogue, a menu open, zero-g, with a companion and crew, killed by something that is not a hunter, quest items kept, save or quit during the fade; the control lock is one input layer owned by `SkTr_Core`, released on load when no capture is live and first by the shutdown routine (runnable on evidence files);
  - **G-59 hunter survival** (gate text in `plan/01`): an alias-Essential named hunter enters bleedout, our handler fires and the hunter leaves before anything can kill it: 20 defeats give 20 escapes; 5 with explosives; 5 with a companion landing the last hit; fallback (changes what players see; needs Stephen's pre-approval, §1.2 N20(i)) a health-threshold exit with a short immune window (runnable on evidence files); WP-048 and WP-053 build on the branch through WP-026;
  - can the player open dialogue with a just-yielded hunter while other hostiles are alive? Fallback: the Message-menu route of F-31 (runnable on evidence files).

Register row: `| WP-014 | Gates G-19, G-59: player capture transport, hunter survival | M0 | M | 006 | C + PC shell, PC-G | Not started |  |`
