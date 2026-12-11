# WP-010 api-confirm (bor, batch b11 Part D, 2026-12-11)

Run sheet step D7: each [Unverified] row of `docs/parts/WP-010/xedit-api.md`, read against the reports of this run:
the new probe `SkTr_WP010ProbeScen.txt`, the re-run `SkTr_WP010Records.txt` (HAIL-SCENES as kind `childof`), and the
b10 `SkTr_WP010Refs.txt` / `SkTr_WP010RefBy.txt` (not re-run). The b10 version of this file is kept in `try3/`.

| Row | Result | Report line that shows it |
|---|---|---|
| `ElementByName` (Cell of a REFR / ACHR) | held | `SkTr_WP010Refs.txt:1035` `REF KEY-SHINYA-CHAIR anchor 0022EEE3 ACHR ... 0029A8E6 StationTheKeyInterior`; `SkTr_WP010Refs.txt:54` `REF KIOSK-TRACKERS-REFS match 000482F7 REFR ... 002BF4E4 CityNeonEuphorika`; all 172 REF lines carry a cell FormID and EditorID (0 empty) |
| `ChildrenOf` (persistent-reference fallback of `CellOf`) | held | `SkTr_WP010ProbeScen.txt:24` `PARENT Starfield.esm 000EA112 ... 000EA112 SE_Player_KT_Trait_Wanted`; the four CELLOF lines are all found with same 1: `SkTr_WP010ProbeScen.txt:222` `CELLOF 0022EEE3 1 ACHR 0 0029A8E6 0029A8E6 1`, `SkTr_WP010ProbeScen.txt:223` `CELLOF 000482F7 1 REFR 0 002BF4E4 002BF4E4 1`, `SkTr_WP010ProbeScen.txt:224` `CELLOF 0006185D 1 REFR 0 00017BD6 00017BD6 1`, `SkTr_WP010ProbeScen.txt:225` `CELLOF 000D4615 1 REFR 0 00037E84 00037E84 1` |
| `ReferencedByCount` | held | `SkTr_WP010RefBy.txt:28` `HIT KEY-BOARD-WRITERS GLOB 00368BF1 ... referencedby=1` (run with `--build-refs`) |
| `ReferencedByIndex` | held | `SkTr_WP010RefBy.txt:29` `BY KEY-BOARD-WRITERS 00368BF1 ... CNDF 00368BEF ... MB_PlayerCanAccessCFMissionBoard`; 841 BY lines in the report |
| `Delete` (TStringList, hit counters) | held | `SkTr_WP010Records.txt:93271` `DONE CRIME-FACTIONS 300 1`; `SkTr_WP010Records.txt:93377` `DONE HAIL-SCENES 5 0` |
| `Insert` (TStringList, hit counters) | held | `SkTr_WP010Records.txt:93271` `DONE CRIME-FACTIONS 300 1` (the counter goes past 1 only if the delete-insert pair works) |
| `#9`, `#13`, `#10` character literals | held | every report line is TAB-separated and parsed: `parse.txt` `PARSED` (rows=2139 stages=5653); `SkTr_WP010Records.txt:93379` `SKTR_WP010_END SkTr_WP010Records queries=108 hits=1012` |
| Data-shape assumption 1 (QUST child groups: HAIL-SCENES finds SCEN) | held | `SkTr_WP010ProbeScen.txt:22` `QUEST Starfield.esm 000EA112 SE_Player_KT_Trait_Wanted 1 993 1`; `SkTr_WP010ProbeScen.txt:221` `CHILD Starfield.esm 000EA112 1 REC SCEN 000EA0C2 Starfield.esm 1 SE_Player_Trait_Wanted_HailStart`; `SkTr_WP010Records.txt:90187` `HIT HAIL-SCENES SCEN 000EA0C2 Starfield.esm Starfield.esm SE_Player_Trait_Wanted_HailStart`. The probe lists 5 SCEN children (`scen=5`) and the `childof` walk finds the same 5 (`DONE HAIL-SCENES 5 0`). The b10 miss was the name prefix: the scenes are `SE_Player_Trait_Wanted_*` with no `KT_`. |

All rows held. Part D closes B7.
