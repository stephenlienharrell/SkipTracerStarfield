# WP-008 save library rows (merged into tests/save-library.md by the orchestrator)

One row per WP-008 save. `NEW`, `TUT-1`, `TUT-2` (profile `SkTr-vanilla`) and `NEW-BASE` (profile `SkTr-base`) are made by Stephen at the PC by play (MASTER-PLAN §1.2 N25; plan/03 §7.3);
until he has made one its row says `not made` and has no hash. No console-built save ever takes these names.
Rows are written by `node tests/gates/WP-008/bor/wp008.mjs library-doc` from each folder's `meta.json`;
`tools/gates/wp-008/check-save-index.mjs` compares every hash with a listing of `E:\SkipTracerDev\SaveLibrary\`.

| Code | File | File hash (SHA-256) | Game version | Plugin list | How made | Made by | Console lines | Status |
|---|---|---|---|---|---|---|---|---|
| NEW | Save1_FIXTURE.sfs | 166fbeeef13ae364d87b77ebca9f1b1ab7f199d1c826e3785bf421b232ab6444 | 1.15.216.0 | Starfield.esm, SFBGS003.esm | natural on SkTr-vanilla: just after leaving Vectera | Stephen | none | made |
| TUT-1 | - | - | - | - | natural on SkTr-vanilla (by play, Stephen) | Stephen | none | not made |
| TUT-2 | - | - | - | - | natural on SkTr-vanilla (by play, Stephen) | Stephen | none | not made |
| NEW-BASE | - | - | - | - | natural on SkTr-base (by play, Stephen) | Stephen | none | not made |
