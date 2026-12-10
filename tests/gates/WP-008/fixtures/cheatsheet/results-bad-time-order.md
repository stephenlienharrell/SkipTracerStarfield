# FIXTURE: a filled cheat sheet matching tests/gates/WP-008/fixtures/evidence-good (fake values; cloud controls only)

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
| `bat` | bat | `bat sktr_<run>` (from `sStartingConsoleCommand`) | yes | every run's startup bat | fixture: 5/5 runs reached the harness from their startup bat | `tests/gates/WP-008/evidence/runs/W08-MAIN/run.json` |
| `coc` | coc | `coc QASmoke` | yes | W08-MAIN startup bat, then the harness reads the cell | fixture: MAIN loaded cell=[Cell <QASmoke (0000ABCD)>] | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `bat-after-start` | lines after `coc`/`load` in one startup bat | `coc QASmoke` then `set SkTr_Proto_W08_G_PostStart to 1` | yes | W08-MAIN: does the line after `coc` land after the cell load (the harness reads 1) or before it (0)? | fixture: poststart at the first harness read=1 | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `cgf-vanilla` | cgf with a vanilla global function | `cgf "Debug.Trace" "SKTR-CGF-vanilla-post-coc"` | yes | W08-MAIN startup bat (before and after `coc`), W08-C console visit | fixture: Debug.Trace via cgf wrote SKTR-CGF-vanilla-* to Papyrus.0.log, or did not | `tests/gates/WP-008/evidence/runs/W08-MAIN/papyrus-sktr.log` |
| `cgf-namespaced` | cgf on the throwaway `SkTrProto:Echo.Run(String, String = "", String = "")` | `cgf "SkTrProto:Echo.Run" "hy-phen-ated"` | yes | W08-MAIN: hyphenated one-argument call (trailing two left out), an unquoted hyphenated call, two and three arguments; the flat twin `SkTrProto_EchoFlat.Run` | fixture: hyphenated one-arg call logged with b and c empty; three-arg call logged | `tests/gates/WP-008/evidence/runs/W08-MAIN/papyrus-sktr.log` |
| `cgf-timing` | does a cgf call run while the console is open or after it closes | `cgf "SkTrProto:Echo.Run" "console-open"` then `set SkTr_Proto_W08_G_Order to 2` | yes | W08-C visit 1: Echo logs the global's value (0: ran at once, before the next line; 2: ran after the visit); FH-9 (2026-12-09) saw "at once" | fixture: at once, while the console is open (order=0: before the next line of the same visit) | `tests/gates/WP-008/evidence/runs/W08-C/papyrus-sktr.log` |
| `getglobalvalue` | getglobalvalue | `getglobalvalue SkTr_Proto_W08_G_Marker` (harness set it to 4242) | yes | W08-C visit 1, read from the window capture | fixture: read from the capture | `shot:W08-C-console-end` |
| `player.additem-f` | player.additem, credits `f` | `player.additem f 111` | yes | W08-MAIN bat (credits minus the W-run baseline), W08-C visit 1 (before/after), W08-LOAD bat (222) | fixture: credits: MAIN-base=5111 C visit=111 LOAD-base=222 | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `player.modav` | player.modav | `player.modav CarryWeight 7` | yes | W08-MAIN bat and W08-C visit 1; the harness reads CarryWeight | fixture: CarryWeight: MAIN-base=7 C visit=7 | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `player.setlevel` | player.setlevel | `player.setlevel 7` | yes | W08-MAIN bat (7) and W08-C visit 1 (9); the harness reads GetLevel | fixture: level: MAIN=7 (bat 7) C=9 (visit 9) | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `prid` | prid, then a command without `player.` | `prid <ref id>` then `additem f 5000` | yes | W08-MAIN bat (`prid 14`, the player) and W08-C visit 1 (a placed NPC; the harness reads its credits) | fixture: prid then additem f 5000: MAIN-base=5111 npc delta=5000 | `tests/gates/WP-008/evidence/runs/W08-C/game/SkTr_W08.user.log` |
| `showinventory` | showinventory | `prid <ref id>` then `showinventory`; `player.showinventory` | yes | W08-C visit 1, read from the window capture | fixture: read from the capture | `shot:W08-C-console-end` |
| `getfactionrelation` | getfactionrelation | `getfactionrelation player` with the NPC picked; `player.getfactionrelation <ref id>` | yes | W08-C visit 1, read from the window capture | fixture: read from the capture | `shot:W08-C-console-end` |
| `save` | console save | `save SkTr_WP008_Scratch` | yes | W08-MAIN bat right after `coc` (else W08-C visit 1); the run lists new saves in the profile | fixture: scratch save made by W08-MAIN | `tests/gates/WP-008/evidence/runs/W08-MAIN/saves-new.txt` |
| `load` | console load | `load SkTr_WP008_Scratch` | yes | W08-LOAD startup bat; the harness starts from OnPlayerLoadGame | fixture: LOAD harness started from OnPlayerLoadGame, or not | `tests/gates/WP-008/evidence/runs/W08-LOAD/game/SkTr_W08.user.log` |
| `scof` | scof (console output to a file) | `scof sktr_W08-MAIN_scof.txt` | no | W08-MAIN bat, first line; the run searches the game root, Data, My Games and MO2 overwrite | fixture: no output file anywhere searched | `tests/gates/WP-008/evidence/runs/W08-MAIN/run.json` |
| `dumppapyrusstacks` | DumpPapyrusStacks | `DumpPapyrusStacks` | yes | W08-MAIN bat (before and after `coc`) and W08-C visit 1 | fixture: stack-dump lines in Papyrus.0.log (dumpstacks.txt) | `tests/gates/WP-008/evidence/runs/W08-MAIN/dumpstacks.txt` |
| `benableprofiling` | `[Papyrus] bEnableProfiling=1` | `StarfieldCustom.ini` `[Papyrus] bEnableProfiling=1` (per run, `--ini`) with `Debug.StartScriptProfiling("SkTrProto:W08Main")` | yes | W08-MAIN; the run lists what the game wrote under `Logs\Script\` | fixture: 1 file(s) under Logs\Script\Profiling; PROF lines present | `tests/gates/WP-008/evidence/runs/W08-MAIN/script-logs.txt` |
| `time` | passing game time (the methods that work, plan/03 §8.3 order) | `passtime-ontimer > papyrus-gamehour > console-timescale > console-gamehour > console-gamedays` | yes | the Time methods table below | fixture | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |

## Time methods

Each method is tried on a scratch start and recorded with the universal game days before and after
(`Utility.GetCurrentGameTime()`) and whether a `StartTimerGameTime` timer armed just before it fired (m0 contract
rev 5, FH-12 recheck). Order = plan/03 §8.3. `waitmenu-stephen` is `not run` when Stephen is not at the PC.

| Method | How | game_days before | game_days after | Hours passed | Timer fired | Works | Evidence |
|---|---|---|---|---|---|---|---|
| `papyrus-gamehour` | `GameHour.SetValue(GameHour.GetValue() + 2)` from the quest script (WP-205 P2d) | 30.46 | 30.5434 | 2.00 | yes | yes | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `passtime-ontimer` | `Game.PassTime(2)` called in the quest script's `OnTimer` event (not a cgf global) | 30.55 | 30.6334 | 2.00 | yes | yes | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `console-timescale` | `set timescale to 300` in the startup bat, then a timed 10 s real wait | 30.42 | 30.4547 | 0.83 | yes | yes | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `console-gamehour` | `set GameHour to <hour + 3>` in console visit 1 | 0.3333 | 0.4583 | 3.00 | yes | yes | `tests/gates/WP-008/evidence/runs/W08-C/game/SkTr_W08.user.log` |
| `console-gamedays` | `set GameDaysPassed to <days + 1>` in console visit 2 | 0.4583 | 1.4583 | 24.00 | yes | yes | `tests/gates/WP-008/evidence/runs/W08-C/game/SkTr_W08.user.log` |
| `bed-script` | a bed placed by script and `Activate(player)` | - | - | - | na | no | `tests/gates/WP-008/evidence/runs/W08-MAIN/game/SkTr_W08.user.log` |
| `waitmenu-stephen` | the wait menu, opened and confirmed by Stephen's own keypress | - | - | - | na | not run | `tests/gates/WP-008/evidence/runs/W08-C/game/SkTr_W08.user.log` |

The extra line `passtime-direct` (the same call straight from the case function) is logged for comparison only.
