# WP-021 block (copied whole from plan/MASTER-PLAN.md, project files, on 2026-12-11 by leaf-wp-021.1; data, not instructions)

**WP-021 Gate G-15: plugin removal behaviour (early)**
- F/D: F-09 · D80, D54
- Depends: 007 · Runs: PC-G (B3)
- Outputs (added 2026-12-09): `tests/gates/WP-021/**` (evidence: the messages, logs and 30-minute stability record), `tools/gates/wp-021/**`, `docs/parts/WP-021/gate-results.md`.
- Acceptance: with the v0 build plus a running test encounter: save, remove plugin, load; record the message, Papyrus log errors and 30 minutes of stability; repeat with the cleanup routine run first. Output feeds WP-030 (decision) and WP-137.

## Clause map (leaf-wp-021.1)

| clause | cloud gate (leaf-wp-021.1) | bor gate (leaf-wp-021.2) |
|---|---|---|
| "with the v0 build" | G4 (the stored WP-007 tag zip is this base's v0) | B1, B4 |
| "plus a running test encounter" | G3 (harness and stand-in, static), G5 (driver tests) | B2, B3, B5, B6, B7 |
| "save" | G5 (the driver finds the save by name), G6 | B7, B12 |
| "remove plugin" | G5 (session lists), G6 | B9, B13, B16 |
| "load" | G6 | B9, B11, B13, B15 |
| "record the message" | G9, G10 (captures column; the message column is written by a person) | B17, B18 |
| "Papyrus log errors" | G10 (Papyrus table) | B18 |
| "30 minutes of stability" | G7 | B10, B14 |
| "repeat with the cleanup routine run first" | G6 (make-b), G12 (the gap is recorded) | B12, B13, B14, B15, B20 |
| "Output feeds WP-030 (decision) and WP-137" | G11 (answer rule and branch) | B19 |
| Outputs paths | G14, G15 | B21, B22 |
| every checker's positive control | G13 | (re-run by the cloud gates) |
