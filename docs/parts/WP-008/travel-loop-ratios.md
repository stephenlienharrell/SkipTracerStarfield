# WP-008: local to universal time ratios at the travel-loop wait places

Status: **measured** on bor, runs W08-W1 and W08-W2 of session W (2026-12-10), filled 2026-12-11. **Doubt:** both
ratios are about 105.7 times day length / 24 (W1: 220.10 vs 2.08; W2: 123.45 vs 1.17). Universal time moved the
expected ~1 h, but `local` moved only 0.0046 h and 0.0082 h. So either FH-12 `local` is not in hours, or setting GameHour
does not move the planet clock as assumed. Read these numbers as raw log values until the orchestrator rules.

How it is measured: the harness quest `SkTrProto:W08Ratio` (only with `SkTr_Proto_WP008_W.esm`) calls the WP-002
FH-12 global `SkTr_FH12.Dump` before and after `GameHour.SetValue(GameHour + 1)`. Ratio = universal hours passed
(change of `game_days` x 24) / local hours passed (change of `local`). It should be close to day length / 24.
`tools/gates/wp-008/check-evidence.mjs --mode ratio` checks that the numbers here match the logs (within 0.01).

| Wait place | Cell | Planet day length (h) | Local hours | Universal hours | Ratio | Evidence |
|---|---|---|---|---|---|---|
| W1 | CityNewAtlantisLodgeInt (0006BB29) | 50 | 0.004587 | 1.009584 | 220.0968 | runs/W08-W1/papyrus-sktr.log (FH12 W1-before / W1-after lines) |
| W2 | CityAkilaCityTheRock (00227BA5) | 28 | 0.008178 | 1.009584 | 123.4512 | runs/W08-W2/papyrus-sktr.log (FH12 W2-before / W2-after lines) |

W1 is the Lodge (New Atlantis, Jemison). W2 is the Akila City bar (Akila). Cells are picked from the read-only
SF1Edit lookup (`wp008.mjs lookup-pick`); the exact EditorIDs go in the Cell column.
