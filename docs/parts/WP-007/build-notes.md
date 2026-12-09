# WP-007 draft hand-off: build and packaging pipeline v0 (leaf-prep-b1-tooling, cloud, 2026-12-09)

Cloud drafts for WP-007, ready for the WP-007 leaves to adopt. Proven here on generated fixtures only (ledger `tests/gates/PREP-B1/leaf-prep-b1-tooling.md`); nothing here has run PowerShell, the Papyrus compiler, Archive2 or SF1Edit.

## Files

| Path | What |
|---|---|
| `tools/build.ps1` | the one-command build (PowerShell 5.1, ASCII, CRLF): input hashes, compile without `-release`/`-final` (refuses both from switches, arguments and config), ESM check, SF1Edit report gate, lint, script closure, staging, Archive2 per archive, package lint, manifest, deterministic zip from a tag only and only once. Exit codes in its header |
| `tools/build.config.example.json` | every key `build.ps1` reads; bor copies it to `E:\SkipTracerDev\build.config.json` (outside the repo) and fills the paths from `docs/toolchain.md` |
| `tools/build/verify-inputs.mjs` | binary inputs against `assets/manifest.sha256` (missing, changed, unlisted) and the plugin against the harvest manifest (WP-037's `plugin/harvest-manifest.json`) |
| `tools/build/esm-check.mjs`, `esm.mjs` | the independent Node check of the ESM's record headers (§2.3, P-07): masters exact, ESM and medium flags, not localized, every FormID in our own range, own object IDs at most FFFF; walks nested groups and skips compressed records by size |
| `tools/build/closure.mjs` | script closure (P-03) from the SF1Edit dump (stream or split folder) against `scripts/Source/` and the compiled `.pex` |
| `tools/build/manifest.mjs` | package manifest (SHA-256 of ESM and BA2s) and the `.pex` hash list (P-01 compare between zips) |
| `tools/build/zip.mjs` | deterministic zip (sorted entries, forward slashes, fixed 1980 date, deflate) with `--refuse-existing` |
| `tools/build/ba2.mjs`, `dds.mjs` | BA2 name-table reader; DDS block-compression test |
| `tools/lint/console-safe.mjs`, `console-safe-rules.json` | the console-safety lint (D205): Papyrus rules on `scripts/Source/` (all of it, P-03), staging rules, package rules; rule ids in its header |
| `tools/lint/fixtures/clean`, `tools/lint/fixtures/bad` | positive and negative script fixtures; `bad/expected.json` names the exact rule ids per file |
| `tests/patch-watch.md` | patch-watch list v0 |
| `tools/gates/wp-007/patch-watch-run.mjs` | runs one patch-watch row: re-verifies the owner WP's committed ledgers that name the gate |

## Lint rules that are conventions for later WPs (adopt into `docs/save-rules.md` via the orchestrator)

- **Menu functions (LockGuard rule d):** a function a menu calls is one named `Menu*`/`OnMenu*`, or marked with a `; @menu` comment on the line before `Function`, or one that calls `.Show(`; such a function may use only `TryLockGuard`. WP-005 should write this convention into `docs/save-rules.md` so later builders mark terminal and Message-menu handlers.
- **Lock order (rule b):** nested guards must be named so they contain Ledger, Memory, Roster or Director (for example `LedgerGuard`), in that order; any other nested guard is flagged; one `LockGuard a, b` statement is always accepted.
- **Rule c (copy out, unlock, act)** is enforced through rule a: inside a guard only own-variable reads and writes, array methods on the script's own arrays and `Math.*`; any call on another object, any `SkTr:` reference and any latent or acting call (Wait, MoveTo, Enable, Disable, Start, Stop, Show, SetStage, PlaceAtMe, ...) is flagged. A call to the script's own function inside a guard is allowed; the lint does not follow it (a known limit).
- **Encounter scripts (RT-34):** scripts under `scripts/Source/SkTr/Encounters/` or named `SkTr:Enc*` / `SkTr:Encounters:*` may hold no script-level `Actor`, `ObjectReference` or `SpaceshipReference` variable or property, a `PlayerRef` property included (use `Game.GetPlayer()`); function-local refs are fine.
- **Log text (P-01):** text built with `+` for `SkTr:Log.*` or `Debug.Trace` must sit inside an `If` on the log-level check. The pattern of that check, `logGuardPattern` in `console-safe-rules.json`, is a placeholder (`SkTr:Log.IsOn(...)` and similar) until WP-005 names the real function; update the pattern then.

## [Unverified] assumptions (bor confirms in WP-007's PC leaf)

1. PapyrusCompiler argument form: `PapyrusCompiler.exe <script path relative to scripts\Source> -f=<flags file> -i=<import folders;...> -o=<output folder>`, run from `scripts\Source`, one script per call; it writes `<output>\SkTr\X.pex` for `SkTr:X` (namespace folders). First-hour test FH-1 compiles one script and settles it.
2. The flags file is `Starfield_Papyrus_Flags.flg` and the vanilla sources sit in `Data\Scripts\Source\Base` after Scripts.zip is unpacked on bor; the CK tools sit in `<game>\Tools\Papyrus Compiler\` and `<game>\Tools\Archive2\` (config values only).
3. Archive2 options `-create=`, `-root=`, `-format=General|DDS`, `-compression=Default|None` with the source folder as the first argument; every command line is logged in `logs\archive2-commands.txt` (§2.11 "Archive2 options" row).
4. BA2 header: magic `BTDX`, version, type `GNRL`/`DX10`, file count and the name-table offset at byte 16; Starfield archives are versions 2 or 3. Check on bor: `node -e "import('./tools/build/ba2.mjs').then(m=>{const a=m.readBa2(process.argv[1]);console.log(a.version,a.type,a.count,a.names.slice(0,5))})" "E:\SkipTracerDev\Stock Game\Data\SFBGS003 - Main.ba2"` lists sensible paths.
5. Plugin header: record and group headers of 24 bytes, MAST subrecords, flag bits ESM 0x1, Localized 0x80, Medium 0x400. Check on bor: `node tools/build/esm-check.mjs "E:\SkipTracerDev\Stock Game\Data\SFBGS003.esm" --masters Starfield.esm` must walk the whole file with no `cannot read` error and print `flags=0x...` with bit 0x400 set (override lines are expected there: SFBGS003 edits vanilla records, which our plugin never may).
6. Voice lip files sit beside the `.wem` with the same stem and the extension `.ffxanim` under `Sound\Voice\SkipTracer.esm\<voice type>\` (voice-closure rule); WP-023 confirms.
7. A separate voice archive would be named `SkipTracer - Voices_en.ba2` and load automatically with the plugin; only used if WP-023 picks it.
8. `SetLinkedRef`'s third parameter is the promote flag (`abPromoteParentRefr`), and Starfield Papyrus closes `TryLockGuard` with `EndTryLockGuard` or `EndLockGuard` (the lint accepts both).
9. PowerShell `exit` inside `try` runs the `finally` that removes the tag worktree; `build.ps1` also runs `git worktree prune` at start in case it did not.

## What the bor session runs to finish WP-007 (PC leaf, batch B1, after WP-005)

1. `copy tools\build.config.example.json E:\SkipTracerDev\build.config.json`, fill every path from `docs/toolchain.md`, then `node tools/gates/wp-007/check-build-config.mjs E:\SkipTracerDev\build.config.json tools/build.ps1` (must print BUILD CONFIG OK).
2. Assumption checks 4 and 5 above (read-only on vanilla files).
3. Refusal: `powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1 -release` and `... -final` and `... /release` must each exit 3 with nothing built.
4. Dev build from a clean checkout: `powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1` must end with `BUILD OK dev-<sha>`; keep `logs\` as evidence (compile log, archive2-commands.txt, SkTr_Report.txt).
5. Failing build on purpose: a throwaway override record in a copy of the plugin (SkTr_Proto_WP007.esm in its own MO2 mod, never committed) must stop the build at the ESM check and the SF1Edit gate.
6. Tag build: tag `m0-build-1` (orchestrator), `tools\build.ps1 -Tag m0-build-1` writes the zip once; a second run must exit 9.
7. Install the zip through MO2 into `SkTr-fresh` (plan/03 §6.6) and load: no missing-master or archive warning, log clean.
8. The lint on the real `scripts/Source/` after WP-005: `node tools/lint/console-safe.mjs --scripts scripts/Source` must print LINT OK.
9. Run the WP-007 ledger gates on bor with `--reverify` in the recorded shell.

Not drafted here (left to the WP-007 leaves): FaceGen closure (needs the list of non-template NPCs from the dump), the release gate for debug records (§2.6, TP-35), the BlueprintShips companion rows (only if WP-015 needs it; the package rules already take a per-plugin master list), and the "zip installed through MO2 loads" gate.
