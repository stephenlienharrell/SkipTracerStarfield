# plan/03 section 7.3 (rows NEW, TUT, NEW-BASE) and section 8 snapshot (copied 2026-12-10 for WP-008; data, not instructions)

### 7.3 How each save is made
**Split (audit P-53, TP-32).** WP-008 makes `NEW` and `TUT` (B1). **WP-009a** makes what the B3 gates and E2 use: `WANTED`, `FLEET-FULL`, `LOW-PILOT`, `CF-NS`, `PRE-SFTA00`, `PRE-MQ204`, `LONG`, `CF-IP`, `CF-FLEET`, `CF-SYSDEF`, `SFTA-ALL`, `PEACE` (12 saves; the last five added because gates on the M1 path need them); WP-011..WP-024 depend on 009a only. **WP-009b** makes the rest as plan-B and night filler (§5.2), each save due before the first epoch that uses it (the "due" column). If a B3 gate turns out to need a 009b save, that save moves into 009a and the move is recorded in its `meta.json`.

| Code | How Claude makes it | Confidence | Package, due |
|---|---|---|---|
| `NEW` | New game on `SkTr-vanilla`; character creation; play the tutorial with `tgm` where fights are long; save just after leaving Vectera | High | WP-008, B1 |
| `TUT` (2 saves) | Same run: save inside *One Small Step* before the Vectera pirate fight, and just before *Back to Vectera* | High | WP-008, B1 |
| `NEW-BASE` | New game on `SkTr-base` (no Shattered Space, no sfta), then as `NEW`; the "without" half of the optional-content lines sets state on it by `dbg` instead of removing plugins from a save that had them (audit TP-23) | High | 009b, before E4 |

## 8. Console cookbook

### 8.1 Our debug entry points (`dbg`; gap G-P)
`dbg <verb> <args>` stands for `cgf "SkTr:Debug.Run" "<verb>" <args>` **[Unverified-SF: `cgf` in Starfield]**. WP-008 proves `cgf` against a throwaway namespaced script `SkTrProto:Echo.Run(String, String = "", String = "")` with a hyphenated string and with trailing arguments left out, not only on a vanilla function (audit TP-34).
**No waiting in a `cgf` global (FH-9, 2026-12-09; m0 contract rev 5).** On bor, `Utility.Wait` inside a global function called by `cgf` never resumed. So `SkTr:Debug.Run` is a thin global: it stores the verb and arguments on the `SkTr_Debug` quest script (or `SkTr_DebugCmd` in fallback mode), starts a short timer on that quest and returns; the verb runs in the quest script's `OnTimer` event, where waits work. Verbs that wait (`seq`, settle checks) only ever run there. The same rule holds for every throwaway test script: a timed test is a quest (or ref) script driven by `StartTimer`/`OnTimer`, never a waiting global called from the console (WP-006 gate; `plan/01` F-02).
**One build (audit P-01, TP-01).** There is no separate debug build: the shipped build is the tested build, and every verb refuses (logs `SKTR|DBG|refused`) unless `SkTr_G_DebugMode` is 1 (WP-006 gate 5). Before any hand-off `dbg dump` shows `debug_mode=0` and `test_quests_running=0` (§10; audit TP-35).
**Fallback if `cgf` does not work (audit TP-34).** A separate quest `SkTr_DebugCmd`, not start-game-enabled, not one of the ten core quests, with no init line (so it never breaks the "one init line per core quest" check). It uses the quest's repeat-stage setting if the CK has one, else stop and start with a `SKTR|CMD|ready` line Claude waits for before the next command. Arguments are `SkTr_G_DbgArg1..3`, with a number table for names in the cheat sheet; `mark` in fallback mode is `sktr_log.py mark` only. (This replaces the old "`setstage SkTr_Debug` and the quest resets itself", which re-ran init on every command and could not carry text arguments.)
| Verb | Effect | Writes to log |
|---|---|---|
| `mark <ID>` | none | `SKTR|MARK|<ID>` |
| `dump` | none | `SKTR|STATE|BEGIN|id=<n>`, then `SKTR|STATE|key=value` lines: ledger, band, prices, side, ranks, director phase and timers, roster entries, live actors, encounter quests, flags, compat flags, vanilla quest reads, capture and kidnap state, arc state, `game_days=`, `debug_mode=`, `test_quests_running=`; then `SKTR|STATE|END|id=<n>|lines=<k>`. The log is buffered: Claude reads a dump only after its `END` line and checks the count (audit TP-25) |
| `audit` | none | `SKTR|AUDIT|spawned_loaded=<n> aliases_filled=<n> enc_running=<n>`: counts loaded references carrying `SkTr_KW_Spawned` (around the player and in our cells), filled aliases in every `SkTr_Enc_*` quest, and encounter quests the engine reports running [Inferred: the find-by-keyword call is confirmed in the 1.16.244 script sources by WP-006]. It lives in a script that shares no state with the encounter code, so a ref the mod has lost track of still shows; every clean-up check in `02` expects the AUDIT value, which must also equal the dump's (audit P-29, TP-18). WP-006 positive control: a test verb spawns one grunt outside the bookkeeping and `audit` reports 1 |
| `seq <name>` | runs a named sequence inside Papyrus (`SkTr:Test:*`) with its own waits and settle checks, from the `SkTr_Debug` quest script's timer event, never inside the `cgf` call (FH-9) | `SKTR|SEQ|<name>|step=<n>` per step, then `SKTR|SEQ|<name>|END`. Used wherever a step must wait for scripts to react: a batch file cannot wait and the console pauses scripts (audit TP-17). `seq soak` drives the stack-dump and growth soaks (§9.3) |
| `wait <hours>` | (added 2026-12-10, m0 contract rev 5, FH-12) calls `Game.PassTime(<hours>)` from the `SkTr_Debug` quest's timer event; kept only if WP-008 shows it passes game time | `SKTR|WAIT|hours=<n> game_days_before=<d> game_days_after=<d>` |
| `probe` | places one marker, logs its FormID, deletes it | `SKTR|PROBE|ff=<hex>`; the change over a run next to the vanilla run's change stands in for a FormID count (audit TP-19) |
| `crime uc <n>` / `price fleet <n>` / `price tracker <n>` | sets the value (crime gold through Papyrus `SetCrimeGold`) | the ledger change |
| `band <n>` | sets the band directly (test only) | the change |
| `side <name>` / `flag <name> <0|1>` / `leader <name>` | sets side, a feature or story flag, the finale leader | the change |
| `spawn <hunter id>` / `force strike` / `force capture` / `openseason` / `tell <id>` | starts the thing through the normal code path | the start line |
| `stage <hunter> <n>` / `contracts_done <n>` | sets a hunter's stage or the contract count | the change |
| `say <line ID>` | sets a debug global to the line's number, makes the right speaker say the line's topic, clears the global. A script can make an actor say a topic, not pick one response, so every voiced INFO in a shared topic carries an OR condition on that global, and played-once and the rate cap are our own resettable values, not the engine's once-only flag (record spec in WP-033; audit VO-16, TP-27). WP-023 proves one method for (i) an NPC line, (ii) a scene line with its filter, (iii) a player line | `SKTR|SAY|<line ID>` |

### 8.2 Batch files (`bat` proven in Starfield: WP-205 P2, P2b)
`bat sktr_<ID>` runs the console lines in `sktr_<ID>.txt` from the game root. Claude writes these with `sktr_bat.py` before a session (option A game folder only). `bat` is proven on the retail build (WP-205 P2, P2b), so console lines are never typed (WP-141 leaf 141.1 plan edits, 2026-12-10).
**Rule (audit TP-17).** A batch file runs every line at once, the console has no wait command, and the game and its scripts are paused while the console is open. So a batch file, or one console visit, never holds two commands where the second depends on scripts reacting to the first (`dbg <set>` then `dbg dump`). Between such steps Claude closes the console and waits for the expected log line, not for a fixed time; timed sequences run as `dbg seq <name>`. WP-008 records whether a `cgf` call runs while the console is open or after it closes (§3.6 FH-9). **FH-9 result (2026-12-09):** a `cgf` call runs at once while the console is open, and a two-line `bat` runs both lines in the same frame; so a second line never sees the first line's script reaction, and the rule above stands.

### 8.3 Vanilla commands
| Need | Command | Notes |
|---|---|---|
| Quest stage | `getstage <quest>`, `sqs <quest>`, `sqv <quest>` | Confirmed in a Starfield source (research §2.3) |
| Set a quest stage | `setstage <quest> <n>` | Save-building only, or our `SkTr_Debug`; never on the quest under test in the run that tests it |
| Go to a cell | `coc <cell>` | Skips travel events; never in director, foreshadow or pacing lines |
| Find an EditorID | `help <text> 4 <TYPE>` | e.g. `help SkTr_Core 4 QUST`; our records show `FDxxyyyy`: `FD` for any medium plugin, `xx` the medium slot SF1Edit reports, not the line in `plugins.txt` (audit P-39b, TP-08). Case files never store our full FormIDs (§4.2) |
| Globals | `set <global> to <n>`; read through `dbg dump` | `getglobalvalue` [Unverified-SF] |
| Items, credits | `player.additem <id> <n>` (credits `f` [verify]), `player.removeitem`, `player.getitemcount <id>` | |
| Actor values | `player.getav <av>`, `player.setav <av> <n>`, `player.modav` [Unverified-SF] | Not to fake a result the line tests |
| Level | `player.setlevel <n>` [Unverified-SF] | Or a second save at that level |
| Spawning | `player.placeatme <base id> <n>` | Base IDs from the lookups |
| Pick a ref | `prid <ref id>`, then `<cmd>` | [Unverified-SF]. Vanilla refs by ID; our refs through `help` first (§4.2) |
| Inventory of an NPC | `<ref>.showinventory` | [Unverified-SF] |
| Faction relations | read from our log during hunts; `getfactionrelation` [Unverified-SF] | |
| Kill | `<ref>.kill` | Only to clear a scene; a kill the test is about is done by shooting, so the player is the killer |
| God mode | `tgm` | Allowed where the line is not about damage, defeat, capture or difficulty |
| AI off | `tai`, `tcai` | Only to freeze a scene for a screenshot after the check; never while a hunt, strike or encounter is under test |
| Time | **Recheck (FH-12, m0 contract rev 5):** on the dev copy the wait menu did not open (T, `showmenu SleepWaitMenu`) and `Game.PassTime(1)` did nothing. Until WP-008 records what works, every timed line is "not run". Methods, tried in this order: (1) `GameHour.SetValue` from Papyrus (proven: +2 moved `GetCurrentGameTime` by 2.0 h with no wait menu, WP-205 P2d; GM-07, WP-141 leaf 141.1 plan edits, 2026-12-10), a jump like (4); (2) `dbg wait <hours>`, which calls `Game.PassTime` from the `SkTr_Debug` quest's timer event, not inside the `cgf` call (FH-9 may explain the failure); (3) `set timescale to <n>` over a measured real-time wait (never below 10; research §2.3); (4) `set GameHour to <h>` / `set GameDaysPassed to <d>` by console, a jump that skips the in-between, so game-time timers are checked separately and the line reports it; (5) a bed sleep started by script; (6) the wait menu only by Stephen's own keypress. A line about what a wait or sleep does (P-28, MASTER-PLAN §1.2 N20 h) needs a real wait or sleep, method (2), (5) or (6) | Waits run in local hours and the universal time that passes depends on the planet. Every timed line names its wait place (a fixed chair or bed, with its local-to-universal ratio in `tests/pc/travel-loop.md`, measured in §3.6 FH-12) and reads `game_days=` from `dbg dump` before and after; EXPECT windows are written in that unit, against the clock `docs/tuning.md` names for the timer (audit P-28, TP-26). The method used is named in the case result |
| Save, load | `save <name>`, `load <name>` [Unverified-SF] | Else the menus |
| Experimental test commands | Off (research §2.2); not used | |

### 8.4 Verify before use
In the one-time setup (§3.4 step 9), Claude tries every [Unverified-SF] command on a scratch save and records the exact working syntax in `tests/console-cheatsheet.md`. A CHECK line that uses an unverified command is "not run" until the command is verified.

### 8.5 When console use invalidates a test
- The line is about how something is reached (first mark by crime, band 3 by play, the Starjacker "the vanilla way"): reach it by play; console only for unrelated setup.
- The line is about defeat, capture, damage or difficulty: no `tgm`, no `kill` of the player, no AI toggles.
- The line is about travel, foreshadowing or pacing: no `coc`, no `set timescale`.
- Any console use in a run is listed in the case result; if the punch line says "by play", a console-stepped result is reported as such, not as a pass.

---
