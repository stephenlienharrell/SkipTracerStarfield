# WP-002 evidence spec (what the bor session writes, what the gates read)

Written by leaf-wp-002.1 (cloud, 2026-12-09) for the PC leaf leaf-wp-002.2 (bor, batch B1). The bor session writes
every file below into `E:\SkipTracerDev\evidence\WP-002\`; at the end of the session the whole folder is copied into
the repo at `tests/gates/WP-002/evidence/` (same names, same bytes; `tests/gates/WP-002/.gitattributes` keeps the
bytes as they are, so UTF-16 files survive). The gate scripts are `tools/gates/wp-002/check-*.mjs`; each reads
`tests/gates/WP-002/evidence/` by default (`--evidence DIR` overrides) and prints one success token.
A complete, consistent example of every file is `tests/gates/WP-002/fixtures/good/` (synthetic, not bor data):
when in doubt, copy its shape.

## General rules

- **Encoding.** UTF-8 (with or without BOM) or UTF-16LE with BOM; LF or CRLF. PowerShell 5.1 `>` and `Out-File`
  (UTF-16LE) are fine. Do not hand-edit raw command output.
- **KV files** (most `.md` and `.txt` files below): one `key: value` per line, keys lower-case snake_case at the
  start of the line (`- key: value` is fine), each key once. Other lines (headings, prose) are ignored. Paths are
  Windows paths as they are on bor. Times are ISO 8601 UTC with `Z`, e.g. `2026-12-10T01:00:00Z`
  (PowerShell: `(Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")`).
- **recorded_utc.** Every KV, JSON and listing file carries the time it was recorded (`recorded_utc:`; JSON
  `"recorded_utc"`; listings write it in their header). `shell.txt` is recorded first: every other file's time
  must be later (check-shell).
- **Listings** are written only by `node tools/gates/wp-002/list-tree.mjs` (format `sktr-listing v1`: header lines
  `# format:`, `# root:`, `# recorded_utc:`, `# hashes:`, `# max_depth:`, `# full:`, then
  `F|D<TAB>relative\path<TAB>size<TAB>mtime<TAB>sha256-or-->`). The output may sit inside the listed folder (it
  leaves itself out). Read-only.
- **Paths** below that start `E:\SkipTracerDev\` are the dev folder of plan/03 §3.1 (the scripts read that root from
  the committed §3.1 snapshot, `tests/gates/WP-002/plan03-3.1-3.3.md`).
- **Targets** (versions, sizes, names) are never typed into a script: they are parsed from the committed plan
  snapshots in this folder (`pins-2.11.md`, `approvals-snapshot.md`, `plan03-3.1-3.3.md`, `first-hour-3.7.md`,
  `wp-002-block.md`). Record what you find; the scripts compare.
- **Screenshots and recordings** never go into git (MASTER-PLAN §2.1); name their bor paths in the files, the gates
  do not read them.
- Where the B1 brief already named a file, the name is kept. Files the brief did not name are marked **new**.

## Files

`<ev>` = `E:\SkipTracerDev\evidence\WP-002`. `n` = `node tools/gates/wp-002`. Run everything from the repo
checkout `E:\SkipTracerDev\repo\` in the recorded shell.

| File | Format and content | How to make it | Read by |
|---|---|---|---|
| `shell.txt` | KV: `recorded_utc`, `shell` (one of `cmd.exe`, `powershell`, `pwsh`, `git-bash`), `shell_path` (full path of that exe), `python_launcher` (`py -3`, or the absolute `...\.venv\Scripts\python.exe`), `gate_check_shell` (`default` for cmd.exe, else the `--shell` path the PC gates pass). **First file of the session.** | by hand, before anything else | check-shell, check-node, check-mo2-fresh, check-toolchain-part |
| `node-version.txt` | KV: `recorded_utc`, `shell` (same as shell.txt), `node_path`, `node_version` (`node --version`, e.g. `v22.12.0`), `where_node` (`where node` hits joined with `; `, first one first) | after installing Node, in the recorded shell | check-node |
| `tool-versions.json` | JSON `{ "recorded_utc": ..., "tools": [ {...}, ... ] }`; one object per installed tool: `row` (the §2.11 Tool cell, copied exactly from `pins-2.11.md`), `name`, `path`, `version` (file version or `--version` output), `status` (`installed`), and per row: SF1Edit `sha256`; Creation Kit (version = `CreationKit.exe` file version); CKPE `for_ck` (CK build it is for) and `release_url`; MO2 two objects (MO2, and the drvictorvs plugin fix, name containing "fix"; with the fix skipped, Stephen option a, that object has `status: "skipped (option a)"` and no path or version, contract rev 7); Python `launcher`, `venv` (= `E:\SkipTracerDev\repo\.venv\`); git `lfs: "absent"`; unlazy `commit`; Wwise optional `note` if not the community version; FaceFX compiler `status: "with-ck"`, version = CK's; `.wem` row two objects (vgmstream, Starfield Voice Tool); "Audio packages for the splice builder" and "Archive2 options" `status: "deferred"`, `owner` (`WP-114`, `WP-007`). File versions: `(Get-Item <exe>).VersionInfo.FileVersion`. | by hand / PowerShell | check-tool-versions, check-install-paths, check-spriggit, check-game-build, check-sf1edit-source, check-mo2-fresh, check-no-ack, check-toolchain-part |
| `pip-freeze.txt` **new** | raw `E:\SkipTracerDev\repo\.venv\Scripts\python.exe -m pip freeze` | `... -m pip freeze > <ev>\pip-freeze.txt` | check-tool-versions (every `==` pin of `tools/pc/requirements.txt` present) |
| `freespace-before.txt` | KV: `recorded_utc`, `drive` (`E:`), `free_bytes`, `total_bytes`, `method`. **Before the game copy starts.** | `n/record-freespace.mjs --drive E: --out <ev>\freespace-before.txt` | check-freespace, check-freespace-n10 |
| `game-copy.txt` **new** | KV: `recorded_utc`, `source` (the Steam install), `dest` (`E:\SkipTracerDev\Stock Game`), `started_utc`, `finished_utc`, `bytes_copied`, `method` | by hand around the copy | check-freespace, check-ck-before-copy, check-steam-path |
| `dev-listing.txt` | listing of `E:\SkipTracerDev` (no hashes), taken **after** setup and the CK session (it must show every tool, profile, mod and the CKPE files) | `n/list-tree.mjs --root E:\SkipTracerDev --out <ev>\dev-listing.txt` | almost every check |
| `steam-root-listing.txt` **new** | listing of the Steam Starfield install's top level (the baseline for DLLs in the dev copy's root) | `n/list-tree.mjs --root "<steam install>" --max-depth 1 --out <ev>\steam-root-listing.txt` | check-no-sfse |
| `dev-config/ModOrganizer.ini` **new** | byte copy of `E:\SkipTracerDev\MO2\ModOrganizer.ini` (MO2 closed) | `copy` | check-dev-setup, check-no-sfse, check-no-ack |
| `dev-config/profiles/<profile>/plugins.txt`, `lockedorder.txt`, `settings.ini`, `modlist.txt`, `StarfieldCustom.ini` **new** | byte copies from `MO2\profiles\<profile>\` for SkTr-dev, SkTr-vanilla, SkTr-fresh, SkTr-ck, SkTr-base (SkTr-ck has no StarfieldCustom.ini requirement). plugins.txt and lockedorder.txt must be CRLF (plan/03 §2 rule 5); lockedorder.txt holds every enabled plugin (`Name.esm\|index`) | `copy` (MO2 closed) | check-dev-setup, check-ck-paths |
| `starfield-ccc.txt` **new** | byte copy of `E:\SkipTracerDev\Stock Game\Starfield.ccc` | `copy` | check-ck-paths (plugins the game always loads may appear in SkTr-ck) |
| `ck-launch.md` | KV: `recorded_utc`, `launched_via` (`MO2` or `direct`), `mo2_executable` (`Creation Kit (dev)`), `profile` (`SkTr-ck`), `result` (`loaded` or `failed`), `masters_loaded` (`Starfield.esm, SFBGS003.esm`), `screenshot` (bor path) | by hand | check-ck-launch, check-wabbajack-unchanged |
| `ck-process.txt` **new** | while the CK runs: `Get-CimInstance Win32_Process -Filter "Name='CreationKit.exe'" \| Format-List ProcessId,ParentProcessId,Name,ExecutablePath,CommandLine` followed by the same for its parent (`-Filter "ProcessId=<ParentProcessId>"`) | PowerShell `>> <ev>\ck-process.txt` | check-ck-launch (CK runs from the dev copy, parent is ModOrganizer.exe or usvfs_proxy) |
| `ck-load.log` **new** | text the CK or CKPE wrote while loading Starfield.esm + SFBGS003.esm (the CKPE log file, or the CK log window copied to a file); must name both masters | copy | check-ck-launch |
| `sf1edit-run.md` **new** | KV: `recorded_utc`, `command_line` (the exact SF1Edit64.exe command, `-D:"E:\SkipTracerDev\Stock Game\Data\"`), `plugins_loaded` (`Starfield.esm, SFBGS003.esm`) | by hand | check-sf1edit-readonly |
| `sf1edit-session.log` **new** | SF1Edit's own log of that read-only run (`SF1Edit_log.txt` or the Messages tab saved); must contain `Background Loader: finished`, no `Saving` line | copy | check-sf1edit-readonly |
| `overwrite-after-sf1edit.txt` **new** | listing of `E:\SkipTracerDev\MO2\overwrite` right after the SF1Edit run (must hold no file) | `n/list-tree.mjs --root E:\SkipTracerDev\MO2\overwrite --out ...` | check-sf1edit-readonly |
| `sf1edit-source.md` **new** | KV: `recorded_utc`, `source_path` (`E:\Wabbajack\My Starfield List\tools\xEdit\SF1Edit64.exe`, §1.2 N11), `dest_path` (`E:\SkipTracerDev\Tools\SF1Edit\SF1Edit64.exe`), `source_sha256`, `dest_sha256` (`Get-FileHash -Algorithm SHA256`), `file_version`, `copied_utc`. Copy only that one file. | by hand | check-sf1edit-source, check-wabbajack-unchanged |
| `spriggit-version.txt` **new** | first line `# command: <the exact command>`, then the raw output of the Spriggit CLI's version command (run from `Tools\Spriggit\`) | `(echo # command: ...) & "...\Spriggit.CLI.exe" --version >> <ev>\spriggit-version.txt` | check-spriggit |
| `owned-creations.md` **new** | KV: `recorded_utc`, `mod_folder` (`E:\SkipTracerDev\MO2\mods\Owned-Creations-<YYYY-MM-DD>`), `source_folder` | by hand | check-owned-snapshot, check-terran-armada |
| `owned-creations-hashes.csv` | `path,size,sha256` of every file in the snapshot mod (sfta01-06 plugins and archives, `SFBGS050.esm` and its archives, other Trackers content) | `n/list-tree.mjs --root <mod_folder> --csv --out <ev>\owned-creations-hashes.csv` | check-owned-snapshot (`--live` re-hashes the mod folder on bor), check-terran-armada |
| `rc-idle.md` | KV: `idle_start_utc`, `idle_end_utc` (at least the 2 hours the acceptance names), `result` (`survived` or `expired`), `how_observed` | by hand | check-rc-idle |
| `py-launcher.txt` **new** | raw `py -0p` | `py -0p > <ev>\py-launcher.txt` | check-install-paths |
| `git-lfs.txt` **new** | raw `git lfs version 2>&1` (must say lfs is not a git command). Note: Git for Windows and PortableGit bundle `git-lfs.exe` (`mingw64\bin\`); use MinGit, or leave git-lfs out of the install, so this shows absent (§1.2 O3) | `git lfs version > <ev>\git-lfs.txt 2>&1` | check-install-paths |
| `appmanifest_2722710.acf` **new** | byte copy of `<Steam library>\steamapps\appmanifest_2722710.acf` (the CK) taken before the game copy starts | `copy` | check-ck-before-copy (StateFlags 4, LastUpdated before the copy) |
| `ck-steam.md` **new** | KV: `recorded_utc`, `steam_ck_path`, `steam_ck_sha256`, `dev_ck_sha256` (CreationKit.exe in the Steam folder and in the dev copy) | `Get-FileHash` | check-ck-before-copy |
| `mo2-download.md` **new** | KV: `recorded_utc`, `mo2_url` (the GitHub release page, `https://github.com/ModOrganizer2/modorganizer/releases/tag/v<ver>`), `mo2_archive` (saved under `E:\SkipTracerDev\`), `mo2_archive_sha256`, `mo2_downloaded_utc`, then `plugin_fix: skipped (option a)` (Stephen option a, 2026-12-09: no drvictorvs fix; plugins.txt restored from a template) or, only if the fix was downloaded, `fix_url` (`https://github.com/drvictorvs/<repo>/releases/...`), `fix_archive`, `fix_archive_sha256`, `fix_downloaded_utc` | by hand | check-mo2-fresh |
| `steam-path.txt` | KV: `recorded_utc`, `steam_root`, `starfield_library`, `starfield_install` (`<library>\steamapps\common\Starfield`) | by hand | check-steam-path |
| `steam-libraryfolders.vdf` **new** | byte copy of `<steam_root>\steamapps\libraryfolders.vdf` | `copy` | check-steam-path |
| `game-build.txt` | KV: `recorded_utc`, `starfield_exe` (dev copy), `file_version`, `milestone` (`M0`) | by hand | check-game-build |
| `wabbajack-listing-before.txt`, `wabbajack-listing-after.txt` | listings of `E:\Wabbajack\My Starfield List`, top level plus its profiles folder in full (`MO2\profiles\` on bor; `profiles\` at the top level also accepted); either file may sit in `raw\`, and the older PowerShell listing format of 2026-12-09 is read too (contract rev 6), **without** `--hash` (plan/03 §2 rule 1: no reading of files there; names, sizes and times are enough to show a write). Before: before SF1Edit is copied from there. After: at the end of the session, after the CK launch. Stephen's own MO2 must not run in between (it rewrites `ModOrganizer.ini`) | `n/list-tree.mjs --root "E:\Wabbajack\My Starfield List" --max-depth 2 --full MO2\profiles --out ...` | check-wabbajack-unchanged |
| `ck-paths.md` (also `docs/parts/WP-002/ck-paths.md`) | KV: `recorded_utc`, `plugin`, `pex`, `fragment_psc` (where each landed, in `MO2\overwrite\...`), `facegen`, `voice` (output folders), `facegen_basis`, `voice_basis` (`observed` or `configured`), `ck_start_via_mo2` (`yes`/`no`), `ck_start_basis`. The plugin is `SkTr_Proto_WP002.esm` (or `.esp`) | by hand after the CK session, before the harvest | check-ck-paths |
| `overwrite-after-ck.txt` **new** | listing of `MO2\overwrite` after the CK session, before the harvest | `n/list-tree.mjs --root E:\SkipTracerDev\MO2\overwrite --out ...` | check-ck-paths |
| `creationkitcustom-ini.txt` | byte copy of `E:\SkipTracerDev\Stock Game\CreationKitCustom.ini` (holds the Papyrus source and compiled folders, `\` or `/` separators, multiple-master loading, FaceGen export or the `ckpe.md` `facegen_ini_key` finding); the same text goes into a fenced block of `toolchain.md` | `copy` | check-ck-ini-ckpe |
| `ckpe.md` | KV: `recorded_utc`, `version`, `path` (the CKPE main file in the dev copy's root), `files` (every file CKPE put in the root, comma-separated), `patches` (CKPE patch list, comma-separated), `allowsaveesm` (`on`/`off`/`absent`), `ini_location`; when `CreationKitCustom.ini` has no FaceGen key because no CK ini on bor has one, `facegen_ini_key: none (searched: <files>)` naming at least the dev copy's `CreationKit.ini` (contract rev 7, G25) | by hand | check-ck-ini-ckpe, check-ckpe-not-in-game, check-no-sfse |
| `starfield-modules.txt` **new** | while `Starfield.exe` runs from the dev copy with CKPE installed: one module path per line, `(Get-Process Starfield).Modules \| ForEach-Object FileName` | PowerShell `> <ev>\starfield-modules.txt` | check-ckpe-not-in-game |
| `real-saves-ini-hashes-before.txt`, `real-saves-ini-hashes-after.txt` | listings with hashes of Stephen's `Documents\My Games\Starfield` (top level, so the INIs, plus `Saves\` in full); before the dev session starts, after it ends | `n/list-tree.mjs --root "%USERPROFILE%\Documents\My Games\Starfield" --hash --max-depth 1 --full Saves --out ...` (read-only) | check-real-saves |
| `dev-session.md` **new** | KV: `recorded_utc`, `profile` (`SkTr-dev`), `started_utc`, `finished_utc`, `what` (one full dev session: new game or load, one save, quit) | by hand | check-real-saves |
| `profile-saves-after.txt` **new** | listing of `MO2\profiles\<profile>\saves` after the session (the session's `.sfs` must be there) | `n/list-tree.mjs --root E:\SkipTracerDev\MO2\profiles\SkTr-dev\saves --out ...` | check-real-saves |
| `localappdata-before.txt`, `localappdata-backup.txt`, `localappdata-after.txt`, `localappdata-restored.txt` **new (rev 5)** | listings with hashes (one dev session, plan/03 §6.1 step 11 and §6.4 step 8): `%LOCALAPPDATA%\Starfield` before the backup (both games closed); the backup folder `E:\SkipTracerBackup\localappdata-<date>-<time>` right after copying `ContentCatalog.txt` and `Pipeline.cache` into it; `%LOCALAPPDATA%\Starfield` after the dev game closed, before the restore; and after `ContentCatalog.txt` is copied back from the backup. `Pipeline.cache` is not restored | `n/list-tree.mjs --root "%LOCALAPPDATA%\Starfield" --hash --max-depth 1 --out ...` (and `--root <backup_dir>` for the backup) | check-contentcatalog |
| `localappdata-session.md` **new (rev 5)** | KV: `recorded_utc`, `profile`, `backup_dir` (under `E:\SkipTracerBackup\`), `started_utc`, `finished_utc` (dev game closed), `restored_utc` (ContentCatalog.txt copied back), `pipeline_cache` (`backed up, not restored, not compared`), `what` | by hand | check-contentcatalog; leaf-wp-002.2 Pipeline.cache gate (manual) |
| `night-settings.md` | KV: `recorded_utc`, `screen_lock` (`off`), `screen_lock_basis`, `audio_output` (default playback device), `audio_basis` | by hand | check-night-settings |
| `powercfg-sleep.txt` **new** | raw `powercfg /q SCHEME_CURRENT SUB_SLEEP STANDBYIDLE` (AC index 0) | `powercfg ... > <ev>\powercfg-sleep.txt` | check-night-settings |
| `localdumps-reg.txt` **new** | raw `reg query "HKLM\SOFTWARE\Microsoft\Windows\Windows Error Reporting\LocalDumps" /s` (keys for Starfield.exe and CreationKit.exe with DumpType and DumpFolder) | `reg query ... > ...` | check-night-settings |
| `wu-pause.txt` **new** | raw `reg query HKLM\SOFTWARE\Microsoft\WindowsUpdate\UX\Settings /v PauseUpdatesExpiryTime` | `reg query ... > ...` | check-night-settings |
| `admin-installs.md` | KV `recorded_utc`, `admin_needed` (`none` or `listed`); if listed, a table `\| Item \| Needs admin because \| Done by \| Done (UTC) \|` with every row done by Stephen | by hand | check-admin-installs |
| `approval-tests.md` | the three computer-use tests of plan/03 §11, one section each (`## T1 relaunch`, `## T2 idle clock`, `## T3 crash`): what was done, when (UTC), result, screenshot paths. T3 is filled at the first real crash. **Manual gates: the orchestrator reads it.** | by hand | leaf-wp-002.2 G28-G30 (manual) |
| `first-hour.md` (also `docs/parts/WP-002/first-hour.md`) | `recorded_utc:` line, then the table `\| FH \| Test \| Settles \| Result \| Evidence \| Contradicts plan \|`, one row each for FH-1..FH-12 **numbered as MASTER-PLAN §3.7** (rev 5: FH-8b may be listed or left out, it is not checked; FH-4 may read `blocked: no .NET SDK (§1.2 N24), §2.2 default mode`) (plan/03 §3.6 orders tests 10-12 differently: its 10 is FH-12, its 11 is FH-11, its 12 is FH-10). Settles copies the §3.7 cell. Evidence: one or more paths separated by `;` relative to `<ev>` (e.g. `fh/FH-01-log-compare.txt`), or repo-relative `tests/...`/`docs/...`; each must exist in the copied folder. Contradicts plan: `yes`/`no` | by hand | check-first-hour |
| `fh/...` **new** | the first-hour evidence files the table points at (logs, SF1Edit output, notes). No screenshots or recordings in git. | copy | check-first-hour |
| `toolchain.md` (also `docs/parts/WP-002/toolchain.md`) | the §2.11 table (`\| Tool \| Target \| Pinned \| Source and notes \|`, every Tool cell exactly as in `pins-2.11.md`, every Pinned cell filled with each tool's version and, for SF1Edit, SHA-256; deferred rows say `deferred to WP-nnn`), the recorded-shell table (`\| Item \| Value \| Recorded by \| Date \|`, every Item of the `docs/toolchain.md` skeleton, Shell naming the shell, Python launcher naming the launcher, PATH digest = output of `n/print-path-digest.mjs` in the recorded shell at the end of setup), and a fenced block with the exact CreationKitCustom.ini text and its location | by hand | check-toolchain-part, check-ck-ini-ckpe |

## Order on bor (what the times must show)

1. `shell.txt` (first). 2. `admin-installs.md` list (ask Stephen now). 3. `freespace-before.txt`,
`wabbajack-listing-before.txt`. 4. MO2 and fix downloads (`mo2-download.md`), installs, `steam-path.txt`, CK
update in Steam, `appmanifest_2722710.acf`, `ck-steam.md`. 5. Game copy (`game-copy.txt`), then the rest of the
setup. 6. SF1Edit copy and read-only run. 7. CK under MO2 (`ck-launch.md`, `ck-process.txt`, `ck-paths.md`,
`overwrite-after-ck.txt`). 8. Real-saves before, one dev session, real-saves after, `profile-saves-after.txt`.
9. `dev-listing.txt`, the dev-config copies, `tool-versions.json`, `toolchain.md`. 10. `wabbajack-listing-after.txt`.
11. Step 0 (`first-hour.md`, `fh/`). Rev 5 (2026-12-10): every dev session is bracketed by the `localappdata-*` files (before, backup, session, after the game closes, restored). The 2-hour idle test and the approval tests fit wherever the session allows.

## Gate scripts (all `tools/gates/wp-002/`)

check-shell, check-node, check-tool-versions, check-freespace, check-ck-launch, check-sf1edit-readonly, check-spriggit,
check-owned-snapshot, check-rc-idle, check-no-ack, check-install-paths, check-ck-before-copy, check-mo2-fresh,
check-steam-path, check-freespace-n10, check-game-build, check-dev-setup, check-no-sfse, check-wabbajack-unchanged,
check-ck-paths, check-ck-ini-ckpe, check-ckpe-not-in-game, check-real-saves, check-sf1edit-source, check-terran-armada,
check-night-settings, check-admin-installs, check-first-hour, check-toolchain-part, check-contentcatalog. Collectors: list-tree,
record-freespace, print-path-digest. Every check takes `--evidence DIR` and `--must-flag CODE` (positive control);
a failing check prints `[CODE] message` lines and `FAILED: n problem(s)`.
