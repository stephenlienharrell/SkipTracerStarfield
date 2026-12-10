# WP-002 toolchain on bor (2026-12-09)

Versions, paths and SHA-256: `tool-versions.json`. Download URLs, sizes and hashes: `downloads.tsv`. Shell: `shell.txt`.

| Tool | Version | Where | Status |
|---|---|---|---|
| Starfield (dev copy) | 1.16.244.0 | `E:\SkipTracerDev\Stock Game\Starfield.exe` | copied (allow-list, `stock-game-*.txt`); starts via MO2; **stuck at "Press any button" (open)** |
| Creation Kit | 1.16.244.0 | `Stock Game\CreationKit.exe` | starts via MO2 (SkTr-ck), loads Starfield.esm + SFBGS003.esm (`ck-launch.md`) |
| CreationKitCustom.ini | written exception | `Stock Game\CreationKitCustom.ini` | written (`creationkitcustom-ini.txt`); keys verified by FH-2/FH-3 |
| CKPE | a2abacd8 / Game lib 0.6.360 | `Stock Game\CKPE*.dll` | works only via the winhttp.dll proxy; proxy switched on only for CK sessions (`ckpe.md`, `admin\ckpe-switch.ps1`) |
| Papyrus compiler | 4.7.0.5 | `Stock Game\Tools\Papyrus Compiler\` | present; vanilla sources (5,038 files) in MO2 mod `Vanilla-Script-Sources` (local only) |
| Archive2 | 1.2.0.1 | `Stock Game\Tools\Archive2\` | present |
| SF1Edit | 4.1.5.0 (4.1.5s) | `E:\SkipTracerDev\Tools\SF1Edit\` (read-only copy) | read-only load test passed (`sf1edit.txt`, `sf1edit-loadcheck.txt`) |
| MO2 portable | 2.5.2 (no drvictorvs fix, option a) | `E:\SkipTracerDev\MO2\` | 5 profiles; lists restored from `profiles-canonical` after each run (`admin\restore-profile-lists.ps1`) |
| Spriggit CLI | 0.41.0 | `Tools\Spriggit\` | installed |
| Node.js | 22.24.0 | `Tools\node\` | installed (`node-version.txt`) |
| Python | 3.12.10 + venv | `repo\.venv` | mss, pillow, numpy, soundfile, SoundCard |
| git (no LFS) | 2.56.1 | `Tools\PortableGit\` | git-lfs moved to `Tools\_removed-from-PortableGit\` |
| OBS portable | 33.0.3 | `Tools\OBS\` | installed |
| PresentMon | 2.6.1 | `Tools\PresentMon\` | installed; user is in Performance Log Users (`admin-run.txt`) |
| Wwise | 2021.1.10.7883 | `C:\Audiokinetic\Wwise2021.1.10.7883\` | installed; **free non-commercial license registration not done yet** |

MO2 executables: Starfield (dev), SF1Edit (dev), Creation Kit (dev) → CreationKit.exe, SF1Edit loadcheck (dev).

Safety checks: no SFSE, ASI or proxy DLL in the dev copy or MO2 mods (`dev-listing.txt`). Wabbajack folder unchanged (`wabbajack-listing-before/after.txt`). Stephen's saves and INIs unchanged: 463 of 464 files are the same. The one change is `%LOCALAPPDATA%\Starfield\Pipeline.cache`, a shared shader cache that any Starfield.exe run updates. It is not a save or an INI (`real-saves-ini-hashes-after.txt`).
