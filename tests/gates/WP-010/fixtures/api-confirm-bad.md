# api-confirm fixture (check-api-confirm control; cites tests/gates/WP-010/fixtures/reports)

| Row | Result | Report line that shows it |
|---|---|---|
| `ElementByName` (Cell of a REFR / ACHR) | held | `records.txt:1` `SKTR_WP010 v1 SkTr_WP010Refs` |
| `ChildrenOf` (persistent-reference fallback of `CellOf`) | not exercised | none |
| `ReferencedByCount` | held | as for the others |
| `ReferencedByIndex` | held | `records.txt:1` `SKTR_WP010 v1 ... SkTr_WP010Records` |
| Data-shape assumption 1 (QUST child groups) | failed | `records.txt:1` `SKTR_WP010 v1` |
