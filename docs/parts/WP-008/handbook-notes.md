# WP-008 handbook notes (general lessons for any Bethesda mod)

Evidence levels: PROVEN (run here, output seen), READ (seen in a recorded log or result of an earlier package),
REPORTED (others say so; not checked here), INFERRED (reasoned, not yet run). Notes marked "bor pending" are
INFERRED until `docs/parts/WP-008/bor-run.md` has run; the orchestrator raises the level from the evidence.

## Console and Papyrus

- **A global function called by `cgf` must not wait.** In Starfield, `Utility.Wait` inside a global function that the
  console called never resumed (FH-9). Pattern: the global only reads/sets globals and returns; a running quest
  polls a global (or gets a timer) and does the timed work in `OnTimer`. READ (WP-002 FH-9 log).
- **Do not start a quest from a console-called global.** `Quest.Start` is latent (it waits for the quest to
  start), which is the same trap as a wait. Have an always-running quest poll a "request" global instead.
  INFERRED.
- **`Debug.ExecuteConsole` does nothing in retail Starfield.** Use native Papyrus calls after start
  (`GameHour.SetValue`, `AddItem`, `SetValue` on actor values), and console lines only from a startup bat.
  READ (WP-205 P2c).
- **The startup bat is the reliable console.** `[General] sStartingConsoleCommand=bat <file>` in the profile's
  custom INI runs `<Game root>\<file>.txt` at the main menu, with no input; `load <save>` from it works. Write the
  bat CRLF with no blank lines. READ (WP-205 P2, P2b). Whether the lines after a `coc` or `load` in the same bat
  run after the cell has loaded is what WP-008's MAIN run records. INFERRED (bor pending).
- **Console output does not reach disk without a script extender.** `scof` is reported not to write a file in
  Starfield. Design console tests so that Papyrus reads each effect back into a log (an item-count or actor-value
  delta, a global's value), and keep screenshots only for reads that exist only on screen (`getglobalvalue`,
  `showinventory`, `getfactionrelation`). REPORTED (scof); INFERRED (the design).
- **A global script has no properties.** A console-callable global finds its forms by
  `Game.GetFormFromFile(<local id>, "<plugin>")`; freeze those IDs with the generator's lock file and gate that the
  script's hex literals, the lock and the shared table agree. PROVEN (cloud gate `check-specs.mjs`).
- **Order test for "does `cgf` run while the console is open".** In one console visit: `cgf` a global that logs a
  global's value, then `set <that global> to 2` on the next line. Logged 0 means the call ran at once; 2 means it
  ran after the visit. INFERRED (bor pending).
- **Case selection without input.** One harness plugin can serve many cases: empty selector plugins (a single
  global each) are enabled per run, and the harness branches on `Game.IsPluginInstalled("<selector>.esm")`. The
  per-run plugin list is the only thing that changes. INFERRED (bor pending).
- **`OnPlayerLoadGame` for load cases.** A harness that must also run after `load` registers for the player's
  `OnPlayerLoadGame` remote event in `OnQuestInit` and restarts its case from a short timer; a stack resumed from
  the save stops itself at its next pause when its mode or load count no longer match. INFERRED (bor pending).
- **Throwaway scripts outside the shipped source tree.** Keep test-only Papyrus (namespace `<Prefix>Proto:`) in a
  test folder, never under `Scripts\Source\`, and compile it into a dev-only mod folder; a gate checks that nothing
  of it reached the shipped tree. PROVEN (cloud gate `check-papyrus.mjs`).

## Time

- **Local-to-universal time ratio at a place.** Read `GameDaysPassed` and the local `GameHour` before and after
  `GameHour.SetValue(GameHour + 1)`; ratio = change of `GameDaysPassed` x 24 / change of local hours, which should be
  close to the planet's day length / 24 (Jemison, 50 h: about 2.08). READ (WP-002 FH-12 log).
- **Time-passing methods to try, each with a game-time timer.** `GameHour.SetValue` from Papyrus, `Game.PassTime`
  from a quest's `OnTimer` (never from a console global), `set timescale` over a real-time wait (read the global
  back: the console may not change it), `set GameHour` / `set GameDaysPassed` by console, a bed activated by script,
  and the wait menu by the player's own key. Record days before/after and whether `StartTimerGameTime` fired.
  INFERRED (bor pending for all but `GameHour.SetValue`, which WP-205 P2d PROVED).
- **Put tests that may open a menu last.** Activating a bed by script may open the sleep menu, which blocks an
  unattended self-quit. Run it after the harness's DONE line so the runner can kill the game after its grace period
  and the earlier results are already on disk. INFERRED.

## Tools and shell

- **PowerShell `-File` collapses repeated array arguments.** Several `-Plugin` values passed through
  `powershell -File` arrive as one string; pass extra values after `--` to the Python behind it. READ (WP-141).
- **xEdit lookups against a vanilla-only load list.** For a read-only lookup in the base master, give SF1Edit a
  plugins file holding only `*Starfield.esm` (`-P:<file>`), so a short list that names a not-yet-built plugin
  cannot fail the load. INFERRED (bor pending).
- **xEdit CELL walks.** In a Pascal lookup over interior cells, walk the CELL top group's block and sub-block groups
  and skip each cell's Children group (the references), which is most of the records. INFERRED (bor pending).
- **ContentCatalog.txt per session.** Hash `%LOCALAPPDATA%\Starfield\ContentCatalog.txt` at the start and end of
  every session that opens a game window, in addition to the per-run backup and restore; equal hashes prove the
  session left it as it was. READ (WP-002 rule; the per-run part PROVEN by its fixtures).
- **Library saves: one `.sfs` per folder.** An index tool that hashes "the save" of a folder needs one save per
  folder, so a two-save code becomes two codes (`TUT-1`, `TUT-2`). READ (`sktr_save.py index`).

## Gates

- **Every absence check needs a planted control.** For each "nothing bad here" check, keep a fixture that has the
  bad thing and require the check to flag it (`--must-flag CODE`). For a word that must never be written, build the
  word from character codes inside the checker and self-test the matcher on a built sample. PROVEN (cloud).
- **Test the PC tool end to end in the cloud with a fake game.** A fake `sktr_game` that writes the same files
  (user log, Papyrus lines, exit.txt, profile saves) lets the whole bor tool run on Linux, and its output becomes
  the "good" evidence fixture for the evidence gates. PROVEN (cloud, `check-runner.mjs`: 5 runs in about 11 s).
- **Markdown tables in gates.** A cell parser must ignore `|` inside backticks and `\|`, or console lines and log
  formats in cells split the row. PROVEN (cloud).
- **Papyrus may not print a string literal in the casing it was written in.** `Snap("init")` and `Snap("end")` were
  logged as `tag=Init` and `tag=End`. Papyrus strings are case-insensitive shared strings, so the engine can print
  another casing of the same letters. A log parser must compare keys and tags without case. PROVEN (bor, W08-MAIN
  user log against W08Main.psc).
- **Keep re-run history, but let gates read only the latest run.** When a runner keeps a superseded run by renaming
  its folder (`<ID>` to `<ID>-<epoch ms>`), the evidence checks must group folders by run id and read only the exact
  `<ID>` folder. If that folder is incomplete, the run counts as incomplete: an older good run must not stand in
  for it. Add a positive-control fixture with a bad latest run next to a good superseded run, which must be
  flagged. PROVEN (cloud, against the bor evidence and the fixture).
