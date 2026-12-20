# WP-018 block (MASTER-PLAN lines 730-734, copied 2026-12-20 for leaf-wp-018.1)

**WP-018 Gates G-07, G-24, G-25: security, scanner, bounty script**
- F/D: F-37, F-36, F-52 · D50, D59, D65
- Depends: 006, 010 · Runs: PC-CK, PC-G (B3)
- Outputs (added 2026-12-09, pre-build review H3): `tests/gates/WP-018/**` (ledger copy, evidence files, the prototype's SF1Edit text dump and hash under `proto/`), `tools/gates/wp-018/**`, `docs/parts/WP-018/gate-results.md` (merged into `docs/gate-results.md` by the orchestrator); throwaway plugin `SkTr_Proto_WP018.esm` on bor only, never committed (§1.1 rule 4).
- Acceptance: a runtime faction alliance makes New Atlantis UC security and Akila security fight beside a test hunter faction and stop after restore; a test actor shows the scanner red silhouette; a test contract using `SFBGS003_SQ_Bounty_QuestScript` handles surrender. Fallbacks per gate table.
