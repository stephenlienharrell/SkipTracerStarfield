# WP-002 / WP-205 PC follow-up 2 for bor (rev 5 ContentCatalog rule; G18 of WP-205)

Written 2026-12-10 in the cloud on branch `wp-002-205-close` (WP-205 `c16494d` + WP-002 close-out `33a78d1` + the
rev 5 gates). Shell only, no window is touched and no computer use (AGENTS.md 2026-12-10): the dev game runs from the
startup bat and quits itself (WP-205 P2/P2b, PROVEN). Paths and formats: `tests/gates/WP-002/EVIDENCE-SPEC.md`
(rows `localappdata-*`). Rule: `plan/03` §2 rule 11, §6.1 step 11, §6.4 step 8; MASTER-PLAN WP-002 block, "Added
2026-12-10 (m0 contract rev 5)".

What is still open after the cloud run, and only bor can close:

| Ledger | Gate | Why open | Closed by |
|---|---|---|---|
| leaf-wp-002.2 | G39 | new (rev 5): no evidence yet that `ContentCatalog.txt` was copied to `E:\SkipTracerBackup\` before a dev session and restored after it with an equal hash | steps 1-3 |
| leaf-wp-002.2 | G40 | new positive control for G39, never run on bor | step 4 |
| leaf-wp-002.2 | G41 | new manual gate (Pipeline.cache backed up, not restored, not compared) | steps 1-3; then the orchestrator reviews |
| leaf-wp-205.1 | G18 | stale: its CHECK was redacted to `USER` after it ran on bor; the second path now uses `%USERPROFILE%` | step 4 |

Why the WP-205 evidence is not enough for G39 (checked 2026-12-10): the WP-205 launches do show the rule working for
the 16:07-16:47Z session (catalog rewritten by the four save loads, restored at 16:48:02Z from
`E:\SkipTracerBackup\wp205-window-probes-2026-12-10-1607Z`, restored hash `e9cc9870...` equal to the pre-session hash;
leaf-wp-205.1 G16 now passes on it), but there is no hash listing of the `E:\SkipTracerBackup\` copy (the copy is named
only in prose), `Pipeline.cache` was hashed but not copied to `E:\SkipTracerBackup\`, and the 15:28-15:47Z session's
before-copies went to `E:\SkipTracerDev\scratch\WP205\`, not to `E:\SkipTracerBackup\`. So one more session is run by
the rule, end to end.

Every other gate of leaf-wp-002.2 (G0-G38) and leaf-wp-205.1 is met; step 4 re-verifies them all in the same call
(G37's script now applies the rev 5 first-hour rules; it passes on the committed table in the cloud).

## 0. Branch and the outer-restore switch

Fresh Windows PowerShell 5.1, Stephen's own game closed:

```powershell
cd E:\SkipTracerDev\repo
git fetch origin
git checkout -B wp-002-205-close origin/wp-002-205-close
node tools\unlazy\scripts\gate-lint.mjs tests\gates\WP-002\leaf-wp-002.2.md     # LINT OK (5 warnings: manual G28, G29, G41)
if (Get-Process Starfield, ModOrganizer, CreationKit -ErrorAction SilentlyContinue) { throw 'a game, MO2 or the CK is running: stop' }
$EV  = 'E:\SkipTracerDev\evidence\WP-002'
$REV = 'E:\SkipTracerDev\repo\tests\gates\WP-002\evidence'
$LAD = Join-Path $env:LOCALAPPDATA 'Starfield'
$now = { (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ss.fffZ') }   # ms: the listings carry ms, so whole seconds fail E_ORDER (bor run 1)
$BK  = 'E:\SkipTracerBackup\localappdata-' + (Get-Date).ToUniversalTime().ToString('yyyy-MM-dd-HHmm') + 'Z'
function Save-Redacted([string]$f) {   # public repo: no Windows user folder name
  $t = [IO.File]::ReadAllText($f).Replace($env:USERPROFILE, 'C:\Users\USER')
  [IO.File]::WriteAllText($f, $t, (New-Object Text.UTF8Encoding $false)) }
```

`tools/pc/probe/launch-lib.ps1` has a new switch (this branch): with `$env:SKTR_CC_OUTER_RESTORE = '1'` its
`Complete-Launch` writes the launch's before/after listings only and does not restore the catalog itself, so the
restore below is the one the rule asks for.

## 1. Before the session: listing, backup, backup listing

```powershell
node tools\gates\wp-002\list-tree.mjs --root $LAD --hash --max-depth 1 --out "$EV\localappdata-before.txt"
New-Item -ItemType Directory $BK | Out-Null
Copy-Item "$LAD\ContentCatalog.txt", "$LAD\Pipeline.cache" $BK
node tools\gates\wp-002\list-tree.mjs --root $BK --hash --max-depth 1 --out "$EV\localappdata-backup.txt"
$started = & $now
```

## 2. One dev session, windowless (P2b loop: load a library save, harness PASS, self quit)

Loading a save is what rewrites the catalog's Timestamp line, so the restore is exercised for real.

```powershell
$env:SKTR_CC_OUTER_RESTORE = '1'
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\probe\p2-game.ps1 -Id wp002-cc1 -BatLines 'load SkTr_G31_devsession' -LipsMod
Remove-Item Env:\SKTR_CC_OUTER_RESTORE
if (Get-Process Starfield -ErrorAction SilentlyContinue) { throw 'dev game still running' }
$finished = & $now
node tools\gates\wp-002\list-tree.mjs --root $LAD --hash --max-depth 1 --out "$EV\localappdata-after.txt"
```

`exit.txt` must say `EXIT_REASON=SELF`; if not, stop and report (do not restore over a running game).

## 3. Teardown: restore ContentCatalog.txt only, then the restored listing and the session record

```powershell
Copy-Item "$BK\ContentCatalog.txt" "$LAD\ContentCatalog.txt" -Force     # Pipeline.cache is not restored
$restored = & $now
node tools\gates\wp-002\list-tree.mjs --root $LAD --hash --max-depth 1 --out "$EV\localappdata-restored.txt"
$s = "recorded_utc: $(& $now)`nprofile: SkTr-dev`nbackup_dir: $BK`nstarted_utc: $started`nfinished_utc: $finished`nrestored_utc: $restored`n" +
     "pipeline_cache: backed up, not restored, not compared (both installs rebuild it)`n" +
     "what: one dev session from the startup bat (p2-game.ps1 -Id wp002-cc1, load SkTr_G31_devsession), harness PASS, self quit`n"
[IO.File]::WriteAllText("$EV\localappdata-session.md", $s, (New-Object Text.UTF8Encoding $false))
foreach ($n in 'before', 'backup', 'after', 'restored') { Save-Redacted "$EV\localappdata-$n.txt" }
Copy-Item "$EV\localappdata-*" $REV -Force
node tools\gates\wp-002\check-contentcatalog.mjs --evidence tests\gates\WP-002\evidence    # expect CONTENTCATALOG BACKED UP AND RESTORED
# p2-game.ps1 also wrote WP-205 probe files (P2\runs\wp002-cc1, P8 frames); they are not WP-205 evidence: drop them.
git checkout -- tests\gates\WP-205
git clean -fd tests\gates\WP-205
git status --short     # expect only tests/gates/WP-002/evidence/localappdata-* and contentcatalog-wp002-cc1-*.txt
Select-String -Path "$REV\localappdata-*", "$REV\contentcatalog-wp002-cc1-*" -SimpleMatch $env:USERNAME   # expect no output
```

If the check prints `[E_CHANGED]`, the restore did not give back the pre-session file: stop, report, and leave the
backup folder as it is.

## 4. Re-verify both ledgers in one call, commit

In a fresh `cmd` shell, the same PATH as every earlier re-verify (their EVIDENCE lines: `shell=C:\WINDOWS\system32\cmd.exe`,
`path=2a4821f77b01/18 entries`), so G38's PATH digest still matches:

```bat
cd /d E:\SkipTracerDev\repo
set "PATH=E:\SkipTracerDev\Tools\node;E:\SkipTracerDev\Tools\PortableGit\cmd;%PATH%"&& node tools/unlazy/scripts/gate-check.mjs --root . --cwd E:\SkipTracerDev\repo --timeout 1800 --reverify --approve tests/gates/WP-002/leaf-wp-002.2.md tests/gates/WP-205/leaf-wp-205.1.md
```

Expected: leaf-wp-002.2 41 gates (G30 moved to WP-008), 40 met, G41 open (manual, the orchestrator's review); leaf-wp-205.1 34 gates all met (G18 reads the two WP-205 transcripts under
`%USERPROFILE%\.claude\projects\E--SFVoiceWork\`; if either is gone, report it, do not edit the CHECK).

```bat
git add -A tests/gates/WP-002 tests/gates/WP-205/leaf-wp-205.1.md
git commit -m "WP-002 rev 5 (bor): ContentCatalog backup/restore session wp002-cc1; re-verify leaf-wp-002.2 and leaf-wp-205.1"
git bundle create E:\SkipTracerDev\wp-002-205-close.bundle origin/wp-002-205-close..wp-002-205-close
```

(No GitHub credentials on bor: the orchestrator pushes from the bundle, as before.) Then the orchestrator reviews G41
(reads `localappdata-session.md`, `localappdata-backup.txt`, `localappdata-after.txt`) and merges
`wp-002-205-close` once every gate of leaf-wp-002.1, leaf-wp-002.2 and leaf-wp-205.1 is met.
