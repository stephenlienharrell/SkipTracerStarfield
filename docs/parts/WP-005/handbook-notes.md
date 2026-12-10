# Handbook notes from WP-005 (Core shells, logging, settings, DataVersion)

For the orchestrator to merge into `general/bethesda-modding-handbook.md`. General lessons only (no story, no
personal paths). Evidence: PROVEN (run and seen), READ (read in source or docs), REPORTED (others' finding),
INFERRED (reasoned, not yet run). Nothing in-game from WP-005 itself has run yet (leaf-wp-005.2 is pending on the PC),
so every in-game item below is READ, REPORTED or INFERRED until that run.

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
- A start-game-enabled quest starts on a `coc` from the main menu as on a new game; a `coc` start skips the opening
  quest, so anything that waits for the player's home ship may wait forever there. Log the home-ship state in test
  runs and keep the real new game as its own test case. [READ: vanilla MQ101 sets the home ship through
  SQ_PlayerShip; INFERRED for coc starts until the WP-005 scratch session]
- `Debug.ExecuteConsole` does nothing in retail Starfield, so a test that needs console commands puts them in the
  startup bat (`sStartingConsoleCommand=bat <file>`), which runs once at the main menu; after that only native script
  calls work. A "reload" test is therefore a fresh launch with `load <save>` in the bat. [REPORTED: WP-205 P2/P2c]
- A HUD message (no buttons) is the safe form for a notice shown on every load: a message box waits for a button and
  blocks unattended test runs. Pair any on-load notice with a log line, so a text-only run can see it was shown.
  [INFERRED]
- Saving is refused in QASmoke ("No save created"); use a normal cell such as a city spaceport for scripted saves.
  [REPORTED: WP-002 dev-session notes]
