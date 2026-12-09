# Part of `tests/regression.md` from WP-037 (skeleton; the orchestrator merges it)

The regression list carried forward (`plan/02` §1.6). Each epoch adds its lines marked ⟳ in `plan/02` §3
and one line per fixed S1 or S2 bug. Every later epoch re-runs the whole smoke test (`plan/03` §6.2) and the
lines for the systems it touched (risk-first); E8 re-runs all of them on PC. All lines are [Claude-PC]
unless the original line was [Stephen]; each line's CHECK and EXPECT live in its case file so a re-run is
scripted (`tests/pc/cases/`, written by leaf-wp-037.2 for E1 and by each feature's WP later).

Columns: **R-ID** `R-<epoch>-<nn>`, never reused; **Action** one action; **Expected** one observable
result; **From** the plan/02 line or the bug ID; **Systems** for risk-first selection; **Case file**;
**Last run** `pass | fail | not run` with the build tag.

| R-ID | Action | Expected | From | Systems | Case file | Last run |
|---|---|---|---|---|---|---|
| R-E1-01 | SF1Edit read-only report on the build (`SkTr_Report.pas`, short list); `help SkTr_Core 4 QUST` in game | masters exactly Starfield.esm and SFBGS003.esm, MEDIUM=1, LOCALIZED=0, 0 overrides, ITM, deleted, HITME and errors; overwrite empty; the quest's FormID is `FD` plus the reported slot | E1-F01 | plugin, build | `tests/pc/cases/E1-F01.txt` | - |
| R-E1-02 | Mid-save install on `NEW`; save and reload five times; quit and load | one `[Core] init` line per core quest; one `[Core] version check` line per load and nothing else; zero SkTr errors | E1-F02 | Core, save | `tests/pc/cases/E1-F02.txt` | - |
| R-E1-03 | As R-E1-02 on `LONG` | as R-E1-02 | E1-F02b | Core, save | `tests/pc/cases/E1-F02b.txt` | - |
| R-E1-04 | `coc SkTr_TestCell`; every DT action once; `SkTr_ListHoldingCellLinks.pas` | one `[Debug] action=<name>` line per click; 0 links into `SkTr_HoldingCell` outside debug records | E1-F04 | Debug, cells | `tests/pc/cases/E1-F04.txt` | - |
| R-E1-05 | Add the plugin to a `LONG` copy; 5 minutes | ten init lines; zero SkTr errors | E1-S01 | Core, save | `tests/pc/cases/E1-S01.txt` | - |
