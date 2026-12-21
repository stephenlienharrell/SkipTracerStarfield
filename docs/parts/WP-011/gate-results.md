# WP-011 Gate G-10 (tracker device terminal): gate-results entry (draft part)

Part for `docs/gate-results.md` (the orchestrator merges it). Status: **cloud leaf done (leaf-wp-011.1: ALL MET
34/34, reverified 2026-12-21); answer pending the bor run (leaf-wp-011.2, docs/parts/WP-011/bor-run.md).**

- Question: does an item the player carries open a hidden terminal (its ref in another, unloaded interior cell) on
  foot in a city, in combat, in the pilot seat, in zero-g, while captured and aboard another ship; do 40 dynamic
  entries with text replacement render, with paging; and does it open and close 50 times without errors?
- Answer: **not yet answered** (no PC run yet). Filled from `tests/gates/WP-011/evidence/answer.json` after
  leaf-wp-011.2: Yes / Partial / No, the 12 facts with their evidence, and, when not Yes, the fallback question for
  Stephen (chained Message-form menus, F-43 fallback) word for word.
- Prototype (dev only, never shipped; MO2 mod `SkTr-Proto-WP011`): `SkTr_Proto_WP011.esm` (000C00-000C7F: a
  weapon-type and an aid-type device item copied from vanilla items picked on bor, two hidden terminals in their own
  interior cell, four terminal menus with template items and template body texts, zero-g and capture test cells,
  the device quest `SkTr_Proto011_Device`) and `SkTr_Proto_WP011_Auto.esm` (000C80-000CFF: the harness quest
  `SkTr_Proto011_Auto`). Built by the records generator (new kinds Weapon and Ingestible, template body texts); no
  CK step.
- What the bor run adds to the handbook either way: which terminal base and way opens from an unloaded cell, which
  close method works from a script, which text-tag forms render in a dynamic entry, and whether the item route
  works in each state.
- Evidence: `tests/gates/WP-011/leaf-wp-011.1.md` (cloud, gate-check output
  `tests/gates/WP-011/evidence/gate-check-leaf-wp-011.1.txt`), `tests/gates/WP-011/leaf-wp-011.2.md` (bor).
