# WP-010 api-confirm (bor, batch b10, 2026-12-11)

Run sheet step C-two: each [Unverified] row of `docs/parts/WP-010/xedit-api.md`, read against the final reports of
this run (the third clean run; earlier tries kept in `try1/` and `try2/`).

| Row | Result | Report line that shows it |
|---|---|---|
| `ElementByName` (Cell of a REFR / ACHR) | held | `SkTr_WP010Refs.txt:1035` `REF KEY-SHINYA-CHAIR anchor 0022EEE3 ACHR ... 0029A8E6 StationTheKeyInterior`; `SkTr_WP010Refs.txt:54` `REF KIOSK-TRACKERS-REFS match 000482F7 REFR ... 002BF4E4 CityNeonEuphorika`; all 172 REF lines carry a cell FormID and EditorID (0 empty) |
| `ChildrenOf` (persistent-reference fallback of `CellOf`) | not exercised | `ElementByName` gave the cell for every one of the 172 REF lines, so the fallback never ran; no report line shows it either way. Stays [Unverified]. |
| `ReferencedByCount` | held | `SkTr_WP010RefBy.txt:28` `HIT KEY-BOARD-WRITERS GLOB 00368BF1 ... referencedby=1` (run with `--build-refs`) |
| `ReferencedByIndex` | held | `SkTr_WP010RefBy.txt:29` `BY KEY-BOARD-WRITERS 00368BF1 ... CNDF 00368BEF ... MB_PlayerCanAccessCFMissionBoard`; 841 BY lines in the report |
| `Delete` (TStringList, hit counters) | held | `SkTr_WP010Records.txt:92655` `DONE CRIME-FACTIONS 300 1`; 49 DONE lines with a count above 1 |
| `Insert` (TStringList, hit counters) | held | as for `Delete` (the counter goes past 1 only if the delete-insert pair works) |
| `#9`, `#13`, `#10` character literals | held | every report line is TAB-separated and parsed: `parse.txt` `PARSED` (rows=2135 stages=5653); `SkTr_WP010Records.txt:92763` `SKTR_WP010_END ... queries=108 hits=1007` |
| Data-shape assumption 1 (QUST child groups: HAIL-SCENES finds SCEN) | failed | `SkTr_WP010Records.txt:92761` `DONE HAIL-SCENES 0 0`, while the quest exists: `SkTr_WP010Records.txt:47430` `HIT Q-WANTED-SE QUST 000EA112 ... SE_Player_KT_Trait_Wanted`. There are 0 SCEN hits in the whole report. Either `ScanGroup` does not walk into the quest's child groups, or the scenes are not named with the quest prefix. Not fixed in the generator on bor (no way to tell the two apart from this report without a new probe). |

B7 stays unmet. One assumption failed and the `ChildrenOf` row was not exercised. The run sheet asks for a generator fix and a repeat run before B7 counts. Needed next: a probe that lists the SCEN records of QUST 000EA112, from its child group, with their EditorIDs.
