# WP-141 handbook notes (general lessons for any Starfield / Bethesda mod)

General techniques from leaves 141.1 and 141.2, for the orchestrator to merge into the general modding
handbook. Each note: `- [leaf] [LEVEL] text`, LEVEL one of PROVEN, READ, REPORTED, INFERRED. PROVEN notes rest on a
live run recorded in this repo's probe evidence or on a test run here.

## Leaf 141.1 (GUI-step map)

- [141.1] [PROVEN] A startup console batch replaces most in-game console typing: put `sStartingConsoleCommand=bat <name>` in the profile's `StarfieldCustom.ini` and a `<name>.txt` of console lines in the game root; `load <save>` and `coc <cell>` in it run with no input.
- [141.1] [PROVEN] `Debug.ExecuteConsole` does nothing in retail Starfield. Console commands belong in the startup batch; after start, a script uses native calls (SetStage, MoveTo, PlaceAtMe).
- [141.1] [PROVEN] `Debug.QuitGame()` from a Papyrus quest script closes Starfield cleanly, so a scripted test can end its own session; pair it with `Debug.OpenUserLog`/`Debug.TraceUser` and a final DONE line the shell waits for.
- [141.1] [PROVEN] `ModOrganizer.exe -p <profile> run -e "<executable title>"` (or `run "<exe>" -a "<args>"`) starts a program under MO2's virtual file system with no window input.
- [141.1] [INFERRED] Close MO2 before editing profile files or sending `run`: a running MO2 rewrites its lists on exit and takes the command itself.
- [141.1] [PROVEN] Starfield loads the core masters (Starfield.esm, ShatteredSpace.esm, the SFBGS* masters) first in a fixed order whether `plugins.txt` lists them or not, then the other active plugins in list order, then BlueprintShips-Starfield.esm and every other BlueprintShips-* plugin last. A plugins.txt order is therefore only the relative order of the rest.
- [141.1] [INFERRED] Map every manual step to a route with a reason tag, and call a step text-only only when every probe it cites passed; a partial probe gives a mixed route, a failed one keeps the step on screen. A short "still on screen" list with an owner per row keeps the remaining manual work visible.

## Leaf 141.2 (text-only tool wrappers)

- [141.2] [PROVEN] `PrintWindow` with `PW_RENDERFULLCONTENT` (flag 2) captures a windowed DirectX game window without focusing or raising it. Measure the non-black fraction of the PNG: a minimised window gives a black frame. Full-screen mode was not tested.
- [141.2] [PROVEN] `WwiseConsole.exe convert-external-source <project.wproj> --source-file <list.wsources> --output Windows <dir> --platform Windows --no-wwise-dat` converts WAV to .wem with no Launcher or GUI; check each output's RIFF fmt tag (0xFFFF for Wwise Vorbis), channel count and sample rate against a vanilla voice file.
- [141.2] [PROVEN] pywinauto's `uia` backend reads Qt applications such as MO2 well: controls carry stable automation ids built from the Qt object names (for example `...startGroup.startButton` for the Run button). A read-only dump takes about a second.
- [141.2] [READ] Electron applications expose an empty accessibility tree unless started with `--force-renderer-accessibility`.
- [141.2] [PROVEN] Python's `Path.read_text` turns CRLF into LF. Compare line endings of Windows tool files with `read_bytes().decode()` or `open(..., newline="")`.
- [141.2] [PROVEN] `xml.sax.saxutils.quoteattr` switches to single quotes when the value holds a double quote. Pass `{'"': "&quot;"}` as entities to always get a double-quoted attribute for tools that parse XML loosely.
- [141.2] [READ] For a game session run from a script, back up `%LOCALAPPDATA%\Starfield\ContentCatalog.txt` before launch and restore that copy afterwards, recording both hashes: the game rewrites the file on every start.
