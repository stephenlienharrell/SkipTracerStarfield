# WP-023 gate results (G-26a, G-26b, G-26c, G-38)

Status: **pending the bor run** (leaf-wp-023.2). The orchestrator merges this file into `docs/gate-results.md` once
the bor evidence and Stephen's marks are in, and re-verifies it. Every value below that says TBD comes from an
evidence file named in its row. Nothing is filled in from memory.

| Gate | Question | Result | Evidence | Branch taken |
|---|---|---|---|---|
| G-26a | Do the stratified test lines splice well enough, by Stephen's marks? | TBD | `tests/gates/WP-023/marks/marks.csv`, `check-marks.mjs` (limit 3 or 2) | in-person cut limit 3 or 2 (rule: more than a quarter of the in-person spliced lines marked rewrite) |
| G-26b | Does a new INFO play a vanilla response without a copy, and one response alone? | TBD | `evidence/g26b-sharedinfo.txt`, `evidence/measure-lines.json`, `check-evidence.mjs --step answers --tag lines` | reference (TROI or DNAM) / byte copy (`docs/parts/WP-023/g26b-plan.md` step 3) |
| G-26c | Is a vanilla player line heard, for both body types? | TBD | `evidence/player-precheck.json`, the `PLAYER-BODY` marks, `measure-lines.json` section R | voiced player lines / every player choice a text prompt (§1.2 N20 e) |
| G-38 | Does each speaker model play, with the right subtitle name, for a WHOLE line by reference and for a splice? Which filter method and chains? | TBD | `measure-lines.json` section S, the G38 and FILTER marks | filter baked into the audio (no engine comms filter found [Src]); fallback in person or text with Stephen's OK (§1.2 N20 f) |
| pipeline | medium-plugin voice digits; unattended conversion; A/B clip; one lip run; packing | TBD | `evidence/convert.json`, `abclip.json`, `lips.json`, `deploy-main.json`, `deploy-voices.json`, sessions `main` and `voices` | §2.5 step 4 packing: Main with default compression or a separate archive with compression None |
| CK-only | scene silent-line hold; combat bark override; ship hail; player choice menu | not run (needs CK authoring) | leaf-wp-023.2 manual gates | open |
