# WP-008 console cheat sheet (part for `tests/console-cheatsheet.md`)

Status: **skeleton, nothing run yet** (2026-12-10). Every row says `not run` until the bor session of
`docs/parts/WP-008/bor-run.md` has run; then Claude fills Works, Exact syntax, Result and Evidence from the run
evidence, and `tools/gates/wp-008/check-cheatsheet.mjs --mode results` checks each row against the logs.
The orchestrator merges this part into `tests/console-cheatsheet.md` after WP-008's node is verified.

How each command is tried (plan/03 §3.4 step 9, §8.2): the commands run from the startup bat of a dev-game run
(`sStartingConsoleCommand=bat sktr_<run>`, proven in WP-205 P2/P2b) on a scratch save made with `coc QASmoke` from the
main menu, or, for commands whose only output is the console overlay, from one console visit typed while Stephen is
at the PC (run `W08-C`). Console output never reaches a file without SFSE, so the throwaway harness
`SkTrProto:W08Main` reads the effect of each line with native Papyrus calls and logs it; the console-only reads are
judged from shell captures of the game window (`sktr_shot.py --window`, WP-205 P3; files stay on bor, hashes in
`run.json`).

Columns: **Works** is `yes`, `no`, `partial` or `not run`. **Evidence** holds backticked paths under
`tests/gates/WP-008/evidence/` or `shot:<capture name>` for a capture that a `run.json` records with its SHA-256.

| Key | Command | Exact syntax | Works | How tried | Result | Evidence |
|---|---|---|---|---|---|---|
| `bat` | bat | `bat sktr_<run>` (from `sStartingConsoleCommand`) | not run | every run's startup bat | proven by WP-205 P2, P2b; rechecked by every W08 run | `tests/gates/WP-008/evidence/runs/W08-MAIN/run.json` |
| `coc` | coc | `coc QASmoke` | not run | W08-MAIN startup bat, then the harness reads the cell | - | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `bat-after-start` | lines after `coc`/`load` in one startup bat | `coc QASmoke` then `set SkTr_Proto_W08_G_PostStart to 1` | not run | W08-MAIN: does the line after `coc` land after the cell load (the harness reads 1) or before it (0)? | - | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `cgf-vanilla` | cgf with a vanilla global function | `cgf "Debug.Trace" "SKTR-CGF-vanilla-post-coc"` | not run | W08-MAIN startup bat (before and after `coc`), W08-C console visit | - | `tests/gates/WP-008/evidence/runs/W08-MAIN/papyrus-sktr.log` |
| `cgf-namespaced` | cgf on the throwaway `SkTrProto:Echo.Run(String, String = "", String = "")` | `cgf "SkTrProto:Echo.Run" "hy-phen-ated"` | not run | W08-MAIN: hyphenated one-argument call (trailing two left out), an unquoted hyphenated call, two and three arguments; the flat twin `SkTrProto_EchoFlat.Run` | - | `tests/gates/WP-008/evidence/runs/W08-MAIN/papyrus-sktr.log` |
| `cgf-timing` | does a cgf call run while the console is open or after it closes | `cgf "SkTrProto:Echo.Run" "console-open"` then `set SkTr_Proto_W08_G_Order to 2` | not run | W08-C visit 1: Echo logs the global's value (0: ran at once, before the next line; 2: ran after the visit); FH-9 (2026-12-09) saw "at once" | - | `tests/gates/WP-008/evidence/runs/W08-C/papyrus-sktr.log` |
| `getglobalvalue` | getglobalvalue | `getglobalvalue SkTr_Proto_W08_G_Marker` (harness set it to 4242) | not run | W08-C visit 1, read from the window capture | - | `shot:W08-C-console-end` |
| `player.additem-f` | player.additem, credits `f` | `player.additem f 111` | not run | W08-MAIN bat (credits minus the W-run baseline), W08-C visit 1 (before/after), W08-LOAD bat (222) | - | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `player.modav` | player.modav | `player.modav CarryWeight 7` | not run | W08-MAIN bat and W08-C visit 1; the harness reads CarryWeight | - | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `player.setlevel` | player.setlevel | `player.setlevel 7` | not run | W08-MAIN bat (7) and W08-C visit 1 (9); the harness reads GetLevel | - | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `prid` | prid, then a command without `player.` | `prid <ref id>` then `additem f 5000` | not run | W08-MAIN bat (`prid 14`, the player) and W08-C visit 1 (a placed NPC; the harness reads its credits) | - | `tests/gates/WP-008/evidence/runs/W08-C/game/SkTr_W08.user.log` |
| `showinventory` | showinventory | `prid <ref id>` then `showinventory`; `player.showinventory` | not run | W08-C visit 1, read from the window capture | - | `shot:W08-C-console-end` |
| `getfactionrelation` | getfactionrelation | `getfactionrelation player` with the NPC picked; `player.getfactionrelation <ref id>` | not run | W08-C visit 1, read from the window capture | - | `shot:W08-C-console-end` |
| `save` | console save | `save SkTr_WP008_Scratch` | not run | W08-MAIN bat right after `coc` (else W08-C visit 1); the run lists new saves in the profile | - | `tests/gates/WP-008/evidence/runs/W08-MAIN/saves-new.txt` |
| `load` | console load | `load SkTr_WP008_Scratch` | not run | W08-LOAD startup bat; the harness starts from OnPlayerLoadGame | - | `tests/gates/WP-008/evidence/runs/W08-LOAD/game/SkTr_W08.user.log` |
| `scof` | scof (console output to a file) | `scof sktr_W08-MAIN_scof.txt` | not run | W08-MAIN bat, first line; the run searches the game root, Data, My Games and MO2 overwrite | research says it does not work in Starfield (REPORTED) | `tests/gates/WP-008/evidence/runs/W08-MAIN/run.json` |
| `dumppapyrusstacks` | DumpPapyrusStacks | `DumpPapyrusStacks` | not run | W08-MAIN bat (before and after `coc`) and W08-C visit 1 | - | `tests/gates/WP-008/evidence/runs/W08-MAIN/dumpstacks.txt` |
| `benableprofiling` | `[Papyrus] bEnableProfiling=1` | `StarfieldCustom.ini` `[Papyrus] bEnableProfiling=1` (per run, `--ini`) with `Debug.StartScriptProfiling("SkTrProto:W08Main")` | not run | W08-MAIN; the run lists what the game wrote under `Logs\Script\` | - | `tests/gates/WP-008/evidence/runs/W08-MAIN/script-logs.txt` |
| `time` | passing game time (the methods that work, plan/03 §8.3 order) | (filled on bor: the working methods, in plan order, joined by " > ") | not run | the Time methods table below | - | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |

## Time methods

Each method is tried on a scratch start and recorded with the universal game days before and after
(`Utility.GetCurrentGameTime()`) and whether a `StartTimerGameTime` timer armed just before it fired (m0 contract
rev 5, FH-12 recheck). Order = plan/03 §8.3. `waitmenu-stephen` is `not run` when Stephen is not at the PC.

| Method | How | game_days before | game_days after | Hours passed | Timer fired | Works | Evidence |
|---|---|---|---|---|---|---|---|
| `papyrus-gamehour` | `GameHour.SetValue(GameHour.GetValue() + 2)` from the quest script (WP-205 P2d) | - | - | - | - | not run | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `passtime-ontimer` | `Game.PassTime(2)` called in the quest script's `OnTimer` event (not a cgf global) | - | - | - | - | not run | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `console-timescale` | `set timescale to 300` in the startup bat, then a timed 10 s real wait | - | - | - | - | not run | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `console-gamehour` | `set GameHour to <hour + 3>` in console visit 1 | - | - | - | - | not run | `tests/gates/WP-008/evidence/runs/W08-C/game/SkTr_W08.user.log` |
| `console-gamedays` | `set GameDaysPassed to <days + 1>` in console visit 2 | - | - | - | - | not run | `tests/gates/WP-008/evidence/runs/W08-C/game/SkTr_W08.user.log` |
| `bed-script` | a bed placed by script and `Activate(player)` | - | - | - | - | not run | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `waitmenu-stephen` | the wait menu, opened and confirmed by Stephen's own keypress | - | - | - | - | not run | `tests/gates/WP-008/evidence/runs/W08-C/game/SkTr_W08.user.log` |

The extra line `passtime-direct` (the same call straight from the case function) is logged for comparison only.
