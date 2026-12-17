# MASTER-PLAN WP-044 block (snapshot, copied 2026-12-17 from plan/MASTER-PLAN.md by the leaf-wp-044.1 builder)

**WP-044 Hunter factions and grunt templates (tiers 1-2)**
- F/D: F-22, F-23 · D07, D24, D78
- Depends: 005 · Runs: PC-CK (B4)
- Outputs (added 2026-12-09, pre-build review H3): records `SkTr_Fac_*`, `SkTr_LL_*` (leveled lists), `SkTr_Grunt_*` and their outfits; `scripts/Source/SkTr/Encounters/GruntSlot*.psc`; `tools/gates/wp-044/**`, `tests/gates/WP-044/**`.
- Acceptance: our factions and LVLN lists exist with zero vanilla list edits; tier-1 and tier-2 grunts spawn into alias slots with recoloured vanilla outfits and are deleted at cleanup. Added 2026-12-09 (final audit P-29): every spawned template carries `SkTr_KW_Spawned`, so `dbg audit` can count them (runnable: a Node scan of the templates, with a positive-control fixture).

Register row: `| WP-044 | Hunter factions and grunt templates (tiers 1-2) | M1 | M | 005 | C + PC shell | Not started |  |`
