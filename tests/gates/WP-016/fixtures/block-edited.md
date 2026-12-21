**WP-016 Gates G-03, G-05, G-21, G-22: ship state reads**
- F/D: F-16, F-33, F-59 · D44, D45, D57, D58
- Depends: 006, 010 · Runs: PC-CK, PC-G (B3)
- Inputs (added 2026-12-09): `research/xedit-lookups/README.md` §2 (marker AV 00057F53, Razorleaf 0002CC6C); CK `SpaceshipReference.psc`; `research/ships/ship-building.md`.
- Outputs (added 2026-12-09, pre-build review H3): `tests/gates/WP-016/**` (ledger copy, evidence files, the prototype's SF1Edit text dump and hash under `proto/`), `tools/gates/wp-016/**`, `docs/parts/WP-016/gate-results.md` (merged into `docs/gate-results.md` by the orchestrator); throwaway plugin `SkTr_Proto_WP016.esm` on bor only, never committed (§1.1 rule 4).
- Acceptance: Papyrus reads `MS04_MantisShip_PartCount` on the home ship (Razorleaf = >=2, other ship = 0); reads ship speed and engine power allocation (or proves it cannot); detects a home-ship change and a stolen/unregistered ship; a test ship module carries an AV readable on the home ship. Fallbacks per gate table.
