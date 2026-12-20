**WP-019 Gates G-18, G-30: cruise exit, PCM overlays (G-08 retired by D162)**
- F/D: F-34, F-27, F-68 · D73, D60, D162
- Depends: 006, 010 · Runs: PC-CK, PC-G (B3)
- Outputs (added 2026-12-09, pre-build review H3): `tests/gates/WP-019/**` (ledger copy, evidence files, the prototype's SF1Edit text dump and hash under `proto/`), `tools/gates/wp-019/**`, `docs/parts/WP-019/gate-results.md` (merged into `docs/gate-results.md` by the orchestrator); throwaway plugin `SkTr_Proto_WP019.esm` on bor only, never committed (§1.1 rule 4).
- Acceptance: our quest forces a cruise exit like the Starborn interdiction; a PCM overlay test location appears on a planet. Fallbacks per gate table. (The Wanted-encounter global test is dropped: D162 leaves vanilla Wanted encounters alone; removal detection is G-46 in WP-034.)
