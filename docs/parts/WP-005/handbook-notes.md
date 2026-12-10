# Handbook notes from WP-005 (Core shells, logging, settings, DataVersion)

For the orchestrator to merge into `general/bethesda-modding-handbook.md`. General lessons only (no story, no
personal paths). Evidence: PROVEN (run and seen), READ (read in source or docs), REPORTED (others' finding),
INFERRED (reasoned, not yet run). The first bor run of leaf-wp-005.2 (2026-12-10) stopped in the game chain at the
missing home ship; in-game items below are PROVEN only where they say so, the rest are READ, REPORTED or INFERRED.

## Handbook notes

- Papyrus `Debug` is declared `Scriptname Debug Native DebugOnly Hidden`, so a `-release` compile drops every
  `Debug.*` call, including `Debug.Trace`. If your logging goes through `Debug.Trace`, ship a build compiled without
  `-release` (or route logs some other way) and test one script both ways before you rely on it. [READ: vanilla
  Debug.psc; the measured difference is leaf-wp-005.2 B20]
- `Game.RequestSaveByName(string)` is `native global DebugOnly`; `Game.RequestSave()` and `Game.RequestAutoSave()` are
  not. A test harness that saves by name must be compiled without `-release`, and whether the retail game honours the
  name is unproven: have the test driver find "the newest save written during this session" as a fallback. [READ:
  vanilla Game.psc; INFERRED fallback]
- A save keeps every running Papyrus stack. If a test script saves while it is inside a function (for example during a
  `Utility.Wait` after the save request), loading that save resumes the old function where it stopped, and it will go
  on to log and quit as if it were the new session. Give each test session an id that the plugin supplies (a Const
  property, read from the plugin, not the save) and have the resumed function compare it after every wait and stop.
  [READ: Papyrus saves running stacks (engine docs); INFERRED for the harness pattern]
- Const script properties are read from the plugin, not stored in the save, so a dev-only test plugin can change a
  test's mode between launches by swapping the plugin file while the plugin list stays the same (no missing-content
  prompt). [READ: Creation Kit property docs for Fallout 4; INFERRED for Starfield until the WP-005 runs]
- Retail Starfield writes `Papyrus.0.log` lines as `[hh:mm:ss] text`, not the older `[MM/DD/YYYY - hh:mm:ssPM] text`
  form; a log parser built for the date form treats every line after the first as a continuation. Accept both.
  [PROVEN: WP-141 run 141.5 and WP-205 P2 logs]
- The Papyrus string table is case-insensitive and keeps the first spelling it saw, so a string you log may come out
  in another case ("SMOKE" logged as "Smoke"). Compare log text case-insensitively. [PROVEN: WP-141 run 141.5]
- `.gitignore` patterns without a slash match folders too: `*.esm` (meant for plugin binaries) also hides Spriggit's
  record folders (`Quests/<EditorID> - <FormID>_<Plugin>.esm/`) and any dump folder named after the plugin, and
  `git add` skips them without a warning. Add `!*.esm/` after the rule, or `git add -f` those trees and check with
  `git ls-files` that every file on disk is known. [PROVEN: `git check-ignore` on a Spriggit-shaped path; READ:
  a split dump folder that never reached git]
- With records as code and parallel work streams, give each stream a FormID block and make the planner refuse IDs
  outside the file's block (and refuse a spec file without a block in the real spec folder), so two branches can add
  records at once and still merge without collisions. Retired IDs stay reserved inside their block. [PROVEN: the
  planner tests of this WP, two-branch merge case]
- A start-game-enabled quest starts on a `coc` from the main menu as on a new game, but a `coc` start skips MQ101, so
  the player has **no home ship** (`Game.GetPlayerHomeSpaceShip()` returns None) and anything that waits for one waits
  forever; every save made from that start inherits the gap. [PROVEN: WP-005 bor run 2026-12-10, the harness logged
  `homeship=None` in the coc session and in the session that loaded the coc-made save; Core's wait timed out]
- To give a `coc` start a home ship in a test, do what MQ101 does: wait until the vanilla quest `SQ_PlayerShip`
  (Starfield.esm `QUST:000174A2`, script `SQ_PlayerShipScript`) is running, then call its `ResetHomeShip(ship)` with
  the Frontier (`SQ_PlayerShipScript.Frontier_ModularREF`, autofilled, `REFR:0003F7E8`). `ResetHomeShip` fills the
  PlayerShip alias when it is empty (`ResetPlayerShip`) and calls `Game.TrySetPlayerHomeSpaceShip`; the quest's
  `Actor.OnHomeShipSet` handler fills the HomeShip aliases, so go through the quest, not the native call alone. The
  vanilla dev helper `DebugCreateHomeShipLanded` does the same and then moves the ship to
  `NewAtlantisShipLandingMarker` with `debugMovePlayerShip` (MoveTo, SetLinkedRef, Enable); do those two steps
  yourself, because the helper goes through `DebugGetHomeShip`, which opens a `Debug.MessageBox` when the alias is
  still empty, and a box that waits for a click stalls an unattended run. With no previous home ship the quest's
  `OnHomeShipSet` handler shows no message either: its new-home-ship messages and tutorial stage sit in the branch for
  a previous home ship. Do it in a dev-only test plugin, never in
  shipped code. Sources: `rux616/modding-sf1-scripts-vanilla` tag `Starfield-v1.16.244.0-23518663`, `Source/`:
  MQ101Script.psc:144-145 (the Frontier hand-over: `SQ_PlayerShip.ResetHomeShip(FrontierShipREF)`), MQ101Script.psc:119
  (it waits for `SQ_PlayerShip.IsRunning()`), SQ_PlayerShipScript.psc:455-469 (`ResetHomeShip`),
  SQ_PlayerShipScript.psc:148 and SQ_PlayerShipScript.psc:154 (the two autofill properties),
  SQ_PlayerShipScript.psc:1209-1223 (`DebugCreateHomeShipLanded`), SQ_PlayerShipScript.psc:1244-1249
  (`debugMovePlayerShip`), SQ_PlayerShipScript.psc:1167 (the MessageBox in `DebugGetHomeShip`),
  SQ_PlayerShipScript.psc:1227-1232 (`debugInitializeHomeShip`, the same guard-then-ResetHomeShip),
  Game.psc:483 and Game.psc:486 (the native calls). Excerpt with blob hashes: `tests/gates/WP-005/vanilla-homeship-excerpt.md`.
  [READ: vanilla sources; the WP-005 harness `GiveShip` does this, not yet run on the PC]
- A mod that needs the player's ship should not block on it: poll on a short script timer (vanilla MQ101Script polls
  `SQ_PlayerShip.IsRunning()` every second), log the wait once, and let a save made during the wait carry on from where
  it stopped. A player who installs before the opening quest hands over the Frontier then simply starts later; nothing
  else waits on the mod. [READ: vanilla MQ101Script.psc:117-121; INFERRED for the pattern]
- `Debug.ExecuteConsole` does nothing in retail Starfield, so a test that needs console commands puts them in the
  startup bat (`sStartingConsoleCommand=bat <file>`), which runs once at the main menu; after that only native script
  calls work. A "reload" test is therefore a fresh launch with `load <save>` in the bat. [REPORTED: WP-205 P2/P2c]
- A HUD message (no buttons) is the safe form for a notice shown on every load: a message box waits for a button and
  blocks unattended test runs. Pair any on-load notice with a log line, so a text-only run can see it was shown.
  [INFERRED]
- Saving is refused in QASmoke ("No save created"); use a normal cell such as a city spaceport for scripted saves.
  [REPORTED: WP-002 dev-session notes]
