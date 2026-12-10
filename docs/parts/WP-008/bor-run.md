# WP-008 bor runbook: console cookbook check and first NEW save

Every command below runs in PowerShell on bor from `E:\SkipTracerDev\repo` (branch `wp-008-console` checked out),
with the Node and the venv WP-002 recorded. Nothing here needs SFSE, and no step types into the game except the two
console visits of run W08-C (computer use, Stephen present) and Stephen's own play.

Rules that hold for the whole runbook:
- plan/03 §2 rule 11: `%LOCALAPPDATA%\Starfield\ContentCatalog.txt` is hashed at the start and at the end of each
  session that opens a game window (`wp008.mjs catalog`), and `sktr_game.ps1` backs it up and restores it around
  every run. The two session hashes must be equal (`check-evidence.mjs --mode catalog`).
- Each game run opens the game window: it **needs PC free** (Stephen not using the PC). SF1Edit opens a window too.
- A run is never overwritten (`wp008.mjs run` refuses; `--again` keeps the old one). A library save is never
  overwritten (`library-add` refuses).
- Stop on any exit code other than 0 and report it. Exit codes 3 (MO2 overwrite not empty), 4 (catalog restore hash
  differs) and 6 (a program is running) mean: stop the session, do not retry.
- `$PC`, `$VAN`, `$FLG`, `$SRC`, `$FH`, `$MOD` and `$WORK` are set in session P step 1; set them again in every new
  PowerShell window before a later session.
- No `Debug.Notification` or message boxes appear: every result is in `Logs\Script\User\SkTr_W08.0.log`,
  `Papyrus.0.log` and the window captures `sktr_shot.py --window Starfield.exe` takes (no input sent).

## Run table

The planned minutes of game window time per run (tools/gates/wp-008/lib08.mjs `RUNS`; check-runbook.mjs compares the
two). Budget: under 20 minutes of windows in all.

| Run | Session | Window | Input | Minutes | Command |
|---|---|---|---|---|---|
| SF1Edit lookup | W | yes, needs PC free | none | 1 | `.venv\Scripts\python.exe tools\pc\sktr_xedit.py run tests\gates\WP-008\bor\xedit\SkTr_W08Lookup.pas --plugins E:\SkipTracerDev\scratch\WP008\starfield-only-plugins.txt --out E:\SkipTracerDev\scratch\WP008\SkTr_W08Lookup.txt` |
| W08-MAIN | W | yes, needs PC free | none | 3 | `node tests\gates\WP-008\bor\wp008.mjs run --run W08-MAIN --bats E:\SkipTracerDev\scratch\WP008\bats --ev tests\gates\WP-008\evidence` |
| W08-W1 | W | yes, needs PC free | none | 2 | `node tests\gates\WP-008\bor\wp008.mjs run --run W08-W1 --bats E:\SkipTracerDev\scratch\WP008\bats --ev tests\gates\WP-008\evidence` |
| W08-W2 | W | yes, needs PC free | none | 2 | `node tests\gates\WP-008\bor\wp008.mjs run --run W08-W2 --bats E:\SkipTracerDev\scratch\WP008\bats --ev tests\gates\WP-008\evidence` |
| W08-LOAD | W | yes, needs PC free | none | 2 | `node tests\gates\WP-008\bor\wp008.mjs run --run W08-LOAD --bats E:\SkipTracerDev\scratch\WP008\bats --ev tests\gates\WP-008\evidence` |
| W08-C | S | yes, Stephen present | computer-use console visits (2) and Stephen's wait-menu keypress | 6 | `node tests\gates\WP-008\bor\wp008.mjs run --run W08-C --bats E:\SkipTracerDev\scratch\WP008\bats --ev tests\gates\WP-008\evidence` |

Total: 16 minutes of game and SF1Edit windows (session W: 10, session S: 6), plus Stephen's own play for the saves in
session S, which is his time, not a test window.

Windowless (no game window, PC can be in use): session P (compile, records build, mod folder), `lookup-pick`,
`make-spec`, `make-bats`, `catalog`, `library-add`, `library-doc`, `sktr_save.py index`, the listings and every
`tools/gates/wp-008/check-*.mjs`.

## Session P: compile and build (windowless)

1. Paths for this shell (the compiler and flags file are the ones WP-205 P6 proved; if `$PC` is not at this path,
   take the PapyrusCompiler path that `docs/toolchain.md` records):
   ```powershell
   $PC   = "E:\SkipTracerDev\Stock Game\Tools\Papyrus Compiler\PapyrusCompiler.exe"
   $VAN  = "E:\SkipTracerDev\MO2\mods\Vanilla-Script-Sources\Scripts\Source"
   $FLG  = "$VAN\Starfield_Papyrus_Flags.flg"
   $SRC  = "E:\SkipTracerDev\repo\tests\gates\WP-008\bor\papyrus"
   $FH   = "E:\SkipTracerDev\repo\tests\gates\WP-008\bor\fh"   # versioned copy of scratch\FH\src\SkTr_FH12.psc (bor-m0b, same SHA-256)
   $MOD  = "E:\SkipTracerDev\MO2\mods\SkTr-Proto-WP008"
   $WORK = "E:\SkipTracerDev\scratch\WP008"
   New-Item -ItemType Directory -Force "$MOD\Scripts", "$WORK\bats", "$WORK\pex-log" | Out-Null
   ```
2. The FH-12 dump function the ratio quest calls must be the one WP-002 used. Print its signature; it must read
   `Function Dump(String asTag) Global` (any parameter name). If it differs, stop and report (do not edit it):
   ```powershell
   Select-String -Path "$FH\SkTr_FH12.psc" -Pattern '^\s*Function\s+Dump'
   ```
3. Compile, no `-release` (Debug.Trace must stay; plan/03 §2.11). One command per script; each output goes to
   `$WORK\pex-log\<name>.txt`:
   ```powershell
   Push-Location $SRC   # the compiler takes the script path relative to the working folder, as in WP-205 P6
   foreach ($s in 'SkTrProto\Echo.psc','SkTrProto_EchoFlat.psc','SkTrProto\W08Seq.psc','SkTrProto\W08Main.psc','SkTrProto\W08Prof.psc','SkTrProto\W08Ratio.psc') {
     & $PC $s "-i=$SRC;$FH;$VAN" "-o=$MOD\Scripts" "-f=$FLG" *> "$WORK\pex-log\$($s -replace '[\\:]','_').txt"
     "$s exit=$LASTEXITCODE"
   }
   Pop-Location
   Push-Location $FH
   & $PC 'SkTr_FH12.psc' "-i=$FH;$VAN" "-o=$MOD\Scripts" "-f=$FLG" *> "$WORK\pex-log\SkTr_FH12.txt"; "SkTr_FH12 exit=$LASTEXITCODE"
   Pop-Location
   Get-ChildItem -Recurse "$MOD\Scripts" -Filter *.pex | Select-Object FullName, Length
   ```
   Pass: every exit 0; `SkTrProto\Echo.pex`, `W08Seq.pex`, `W08Main.pex`, `W08Prof.pex`, `W08Ratio.pex` under
   `$MOD\Scripts\SkTrProto\`, and `SkTrProto_EchoFlat.pex`, `SkTr_FH12.pex` in `$MOD\Scripts\`.
4. Copy the pex logs to the evidence: `Copy-Item -Recurse $WORK\pex-log tests\gates\WP-008\evidence\compile`.

## Session W: no-input runs (needs PC free; 10 minutes of windows)

1. Catalog at the start (before any window):
   ```powershell
   node tests\gates\WP-008\bor\wp008.mjs catalog --out tests\gates\WP-008\evidence\session-catalog-W.txt --phase start
   ```
2. SF1Edit lookup (window, 1 minute), read-only script, load list holding Starfield.esm alone (not `--short`, which
   names a SkipTracer.esm that may not exist yet):
   ```powershell
   Set-Content -Encoding ascii "$WORK\starfield-only-plugins.txt" "*Starfield.esm"
   .venv\Scripts\python.exe tools\pc\sktr_xedit.py run tests\gates\WP-008\bor\xedit\SkTr_W08Lookup.pas --plugins "$WORK\starfield-only-plugins.txt" --out "$WORK\SkTr_W08Lookup.txt"
   Copy-Item "$WORK\SkTr_W08Lookup.txt" tests\gates\WP-008\evidence\
   ```
3. Pick, specs, build, bats (windowless):
   ```powershell
   node tests\gates\WP-008\bor\wp008.mjs lookup-pick --report "$WORK\SkTr_W08Lookup.txt" --out tests\gates\WP-008\evidence\lookups.json
   node tests\gates\WP-008\bor\wp008.mjs make-spec --lookups tests\gates\WP-008\evidence\lookups.json --out "$WORK\specs"
   .venv\Scripts\python.exe tools\records\sktr_records.py build --specs "$WORK\specs\main" --lock tests\gates\WP-008\bor\records\main\formids.lock.json --out "$WORK\build-main" --frozen
   .venv\Scripts\python.exe tools\records\sktr_records.py build --specs "$WORK\specs\selector" --lock tests\gates\WP-008\bor\records\selector\formids.lock.json --out "$WORK\build-selector" --frozen
   Copy-Item "$WORK\build-main\SkipTracer.esm" "$MOD\SkTr_Proto_WP008.esm"
   foreach ($k in 'W','LOAD','C') { Copy-Item "$WORK\build-selector\SkipTracer.esm" "$MOD\SkTr_Proto_WP008_$k.esm" }
   node tests\gates\WP-008\bor\wp008.mjs make-bats --lookups tests\gates\WP-008\evidence\lookups.json --out "$WORK\bats"
   ```
   `lookup-pick` must print `LOOKUPS OK`. If it prints `LOOKUPS INCOMPLETE`, read the report and rerun it with
   `--bed`, `--w1` or `--w2` set to an EditorID from the report (W1 is the Lodge in New Atlantis, W2 the Akila City
   bar, tests/pc/travel-loop.md). `--frozen` refuses any FormID move: the scripts read 0x801, 0x805, 0x806, 0x809.
   The mod folder is not enabled in the profile; `sktr_game.ps1 -Mod SkTr-Proto-WP008` enables it for each run
   and restores the lists after.
4. The four no-input runs, in this order (MAIN makes the scratch save that LOAD loads):
   ```powershell
   node tests\gates\WP-008\bor\wp008.mjs run --run W08-MAIN --bats E:\SkipTracerDev\scratch\WP008\bats --ev tests\gates\WP-008\evidence
   node tests\gates\WP-008\bor\wp008.mjs run --run W08-W1 --bats E:\SkipTracerDev\scratch\WP008\bats --ev tests\gates\WP-008\evidence
   node tests\gates\WP-008\bor\wp008.mjs run --run W08-W2 --bats E:\SkipTracerDev\scratch\WP008\bats --ev tests\gates\WP-008\evidence
   node tests\gates\WP-008\bor\wp008.mjs run --run W08-LOAD --bats E:\SkipTracerDev\scratch\WP008\bats --ev tests\gates\WP-008\evidence
   ```
   If W08-MAIN prints `scratch=false`, skip W08-LOAD here: the C run makes the scratch save in its first console
   visit (`--make-scratch`), and W08-LOAD runs after it in session S.
   W08-MAIN ends with the bed test after DONE (the harness activates a bed; if the sleep menu opens it stays open and
   `sktr_game` kills the game after the quit grace: exit 7 with `EXIT_REASON=KILLED_AFTER_DONE` is the expected
   ending for this one run and is recorded, not retried).
5. Catalog at the end (after the last window):
   ```powershell
   node tests\gates\WP-008\bor\wp008.mjs catalog --out tests\gates\WP-008\evidence\session-catalog-W.txt --phase end
   ```

## Session S: Stephen at the PC (the N25 sitting; 6 minutes of test window plus his play)

1. Catalog at the start:
   ```powershell
   node tests\gates\WP-008\bor\wp008.mjs catalog --out tests\gates\WP-008\evidence\session-catalog-S.txt --phase start
   ```
2. Run W08-C (add `--make-scratch` if session W made no scratch save, and rerun `make-bats --scratch-exists` first
   if it did):
   ```powershell
   node tests\gates\WP-008\bor\wp008.mjs run --run W08-C --bats E:\SkipTracerDev\scratch\WP008\bats --ev tests\gates\WP-008\evidence
   ```
   When the tool prints `console visit 1 ready`, computer use (screen needed: console output is only on screen,
   and `scof` is reported not to write a file) does exactly this: open the console with the tilde key, type
   `bat sktr_W08-C1`, press Enter, take a capture of the console, scroll the console with Page Up and capture
   again until the first line of the visit shows, close the console. Record each action:
   ```powershell
   node tests\gates\WP-008\bor\wp008.mjs note --run W08-C --ev tests\gates\WP-008\evidence --text "visit 1: opened console, typed bat sktr_W08-C1, 2 captures, closed"
   ```
   The same for `console visit 2` with `bat sktr_W08-C2`. Then the harness logs `READY3`: Stephen opens the wait
   menu (T), waits 2 hours and confirms; the harness logs the time line. If Stephen is not there for this step the
   harness logs `NOTRUN` after 3 minutes and the row stays "not run".
3. If W08-LOAD was skipped in session W, run it now (same command as in session W).
4. Stephen makes the library saves by play (MASTER-PLAN §1.2 N25; plan/03 §3.4 step 10, §7.3), launching the game
   through MO2 himself (`ModOrganizer.exe -p SkTr-vanilla`, then Run); no harness, no bat, no WP-008 plugin:
   - `TUT-1`: in the `SkTr-vanilla` profile, a new character, saved inside *One Small Step* before the Vectera
     pirate fight.
   - `TUT-2`: the same run, saved just before *Back to Vectera*.
   - `NEW`: the same run, saved just after leaving Vectera.
   - `NEW-BASE`: in the `SkTr-base` profile (base game and SFBGS003 only), a new game played as for `NEW` and saved
     at the same point.
   `TUT` is two folders, `TUT-1` and `TUT-2`, because `sktr_save.py index` takes one `.sfs` per library folder.
   Claude does not make, edit or rename these saves and never builds one with the console.
5. After each save Stephen names, Claude adds it (windowless):
   ```powershell
   node tests\gates\WP-008\bor\wp008.mjs library-add --code NEW --save "<the .sfs Stephen names>" --profile SkTr-vanilla --how natural --made-by Stephen --what "<where in the game, in Stephen's words>"
   ```
   (`TUT-1`, `TUT-2` the same with `--profile SkTr-vanilla`; `NEW-BASE` with `--profile SkTr-base`; `library-add`
   refuses another profile), then, after the last one:
   ```powershell
   node tests\gates\WP-008\bor\wp008.mjs library-doc
   .venv\Scripts\python.exe tools\pc\sktr_save.py index
   node tools\gates\wp-002\list-tree.mjs --root E:\SkipTracerDev\SaveLibrary --out tests\gates\WP-008\evidence\savelibrary-listing.txt --hash
   ```
6. Catalog at the end:
   ```powershell
   node tests\gates\WP-008\bor\wp008.mjs catalog --out tests\gates\WP-008\evidence\session-catalog-S.txt --phase end
   ```

## After the sessions (windowless)

1. Fill `docs/parts/WP-008/console-cheatsheet.md` from the evidence (Works, How tried, Result, Evidence for every
   row; console-only results cite the capture as `shot:<run>-<name>` that run.json records with its SHA-256), and
   `docs/parts/WP-008/travel-loop-ratios.md` from the W1 and W2 runs.
2. Run the bor gates (ledger `tests/gates/WP-008/leaf-wp-008.2.md`):
   ```powershell
   node tools\unlazy\scripts\gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-008\leaf-wp-008.2.md
   ```
3. Commit `tests\gates\WP-008\evidence\` (logs, run.json, listings; captures stay on bor, their hashes are in
   run.json) and the two filled docs on `wp-008-console`.

## Game crash (G30, carried from WP-002)

A crash is never forced (plan/03 §3.6, §11). If the game crashes in any WP-008 session (exit 5 or 7 with no DONE
line and a crash in `Logs\Script\Papyrus.0.log` or the Windows event log), record it in a `crash` section of
`tests\gates\WP-008\evidence\approval-tests.md`: what crashed (run ID), the UTC time, whether the computer-use
grants for Starfield and MO2 still worked after the relaunch (session S only; session W uses none), and the capture
paths. If no crash happens by the end of WP-008, the same section says "no crash in WP-008" and the check becomes a
standing step of plan/03 §13 for later PC packages (`docs/parts/WP-002/gate-decisions.md`, G30 proposal). The
orchestrator reads it (manual gate leaf-wp-008.2:G30).

## What Stephen does himself

- Keeps the PC free during session W (about 10 minutes of windows) or says when.
- Sits at the PC for session S: says yes to the two console visits (computer use), presses T for the wait-menu test
  when `READY3` shows, and plays to make `NEW`, `TUT-1`, `TUT-2` and `NEW-BASE` (N25), naming each `.sfs`.
