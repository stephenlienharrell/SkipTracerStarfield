# Dev game stuck at "PRESS ANY BUTTON TO START" (2026-12-09)

## Symptom
The dev Starfield.exe 1.16.244 (via MO2, any dev profile) reaches the title screen and never leaves it. Neither Claude's input (tapped or held Enter, Space, E, mouse click) nor Stephen's own physical Enter works (Stephen, 16:43Z: "it didn't move when I pressed enter"). The game stays responding, about 60% of one core, 8.3 GB working set. The window is the foreground window, and a held key changes no CPU, I/O or memory.

## Ruled out (each tested, no change)
- Synthetic-input filtering: Stephen's physical key failed too.
- Plugin set: SkTr-base (official masters only) and SkTr-vanilla (+DLC, owned Creations).
- INIs: StarfieldPrefs.ini empty with Papyrus-only StarfieldCustom.ini; `SIntroSequence=0` and `uMainMenuDelayBeforeAllowSkip=0` (from the modlist test profile).
- Shader compile: Pipeline.cache unchanged and CPU flat over 4 minutes.
- Creations listed in the shared ContentCatalog.txt missing from Data: 141 files copied into MO2 mod `Catalog-Creations-2026-12-09` (plugins unticked), no change. The mod is kept (catalog-creations-hashes.csv).
- MO2 local-save keys missing: added `sLocalSavePath=__MO_Saves\`, `bUseMyGamesDirectory=1`, `[Archive] bInvalidateOlderFiles=1`, `sResourceDataDirsFinal=`, no change on the title screen. They stay, because the profile-local saves rule needs them.
- Official BA2/ESM set: complete compared with the Steam folder.
- CKPE proxy: absent (ckpe-switch off).

## What works [Runtime-evidenced]
With `sStartingConsoleCommand=coc qasmoke` in the profile's StarfieldCustom.ini, the game skips the main menu and loads QASmoke. In game, held W walks, the console opens with the grave key, and the "console commands will disable achievements" notice shows. Input works everywhere except the title screen. The modlist sessions tested the same way (their profile "Test - auto-load QASmoke" uses `sStartingConsoleCommand=coc NAMastStation01`).

## Cause
Unknown [Unverified]. It is specific to the title screen of this copied install; the engine, data and input are otherwise fine.

## Fix used / plan impact
Every game test starts through `sStartingConsoleCommand` (coc to a test cell, or a `load <save>` / bat via the console once in game) instead of the main menu. Main-menu-only steps (New Game from the menu, Load from the menu) are not available on the dev copy until the cause is found. The orchestrator should check that against plan/03 test flows.
