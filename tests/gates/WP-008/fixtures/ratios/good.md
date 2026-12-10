# WP-008: local to universal time ratios at the travel-loop wait places

Status: **not measured yet** (skeleton). `docs/parts/WP-008/bor-run.md` session W fills it from the runs
W08-W1 and W08-W2.

How it is measured: the harness quest `SkTrProto:W08Ratio` (only with `SkTr_Proto_WP008_W.esm`) calls the WP-002
FH-12 global `SkTr_FH12.Dump` before and after `GameHour.SetValue(GameHour + 1)`. Ratio = universal hours passed
(change of `game_days` x 24) / local hours passed (change of `local`). It should be close to day length / 24.
`tools/gates/wp-008/check-evidence.mjs --mode ratio` checks that the numbers here match the logs (within 0.01).

| Wait place | Cell | Planet day length (h) | Local hours | Universal hours | Ratio | Evidence |
|---|---|---|---|---|---|---|
| W1 | FixtureLodge01 | 50 | 0.48 | 1 | 2.0833 | `tests/gates/WP-008/evidence/runs/W08-W1/papyrus-sktr.log` |
| W2 | FixtureAkilaRock01 | 46 | 0.5217 | 1 | 1.9167 | `tests/gates/WP-008/evidence/runs/W08-W2/papyrus-sktr.log` |

W1 is the Lodge (New Atlantis, Jemison). W2 is the Akila City bar (Akila). Cells are picked from the read-only
SF1Edit lookup (`wp008.mjs lookup-pick`); the exact EditorIDs go in the Cell column.
