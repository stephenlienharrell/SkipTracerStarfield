# WP-002 PC follow-up for bor (G3, G15, G22, G24, G25)

Written 2026-12-10 in the cloud. Run on bor in Windows PowerShell 5.1 (the shell in `shell.txt`), from
`E:\SkipTracerDev\repo`. Paths and formats: `tests/gates/WP-002/EVIDENCE-SPEC.md`. Why each item changed:
`docs/parts/WP-002/gate-decisions.md`. Keep the evidence copies in `E:\SkipTracerDev\evidence\WP-002\` and
`tests\gates\WP-002\evidence\` equal (write to the first, copy to the second, as before).

Order matters for G22: the Wabbajack "after" listing must be taken after the CK session of step 2.

## 0. Get the fixed gate scripts and the rev 6/7 ledger

```powershell
cd E:\SkipTracerDev\repo
git fetch origin
git checkout wp-002-pc
git pull --ff-only origin wp-002-pc            # ledger text rev 6 + 7 (commit 63ed90c or later)
git merge --no-edit origin/wp-002-gatefix      # fixed check-mo2-fresh, check-wabbajack-unchanged, check-tool-versions, check-ck-ini-ckpe
node tools\unlazy\scripts\gate-lint.mjs tests\gates\WP-002\leaf-wp-002.2.md   # expect LINT OK (4 warnings)
$EV  = 'E:\SkipTracerDev\evidence\WP-002'
$REV = 'E:\SkipTracerDev\repo\tests\gates\WP-002\evidence'
```

(If the orchestrator has already merged `wp-002-gatefix` into `claude/project-thread-ali0ob`, merging that branch
instead gives the same scripts.)

## 1. G15: mo2-download.md from the recorded download

The MO2 archive was downloaded 2026-12-09 into `downloads-tools\mo2\` (`raw\downloads.tsv`: URL, size, SHA-256;
`dev-listing.txt`: written 2026-12-09T15:55:35.364Z, after `shell.txt` at 15:22:15Z). Re-hash the archive rather than
trusting the tsv, and take the time from the file itself.

```powershell
$a   = 'E:\SkipTracerDev\downloads-tools\mo2\Mod.Organizer-2.5.2.7z'
$row = (Get-Content "$REV\raw\downloads.tsv" -Encoding UTF8 | Where-Object { $_ -like "$a`t*" }) -split "`t"
$sha = (Get-FileHash -Algorithm SHA256 $a).Hash.ToLower()
if ($sha -ne $row[2].ToLower()) { throw "archive hash $sha differs from downloads.tsv $($row[2])" }
$t   = (Get-Item $a).LastWriteTimeUtc.ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
$now = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
$txt = "recorded_utc: $now`nmo2_url: $($row[4])`nmo2_archive: $a`nmo2_archive_sha256: $sha`nmo2_downloaded_utc: $t`nplugin_fix: skipped (option a)`n"
[IO.File]::WriteAllText("$EV\mo2-download.md", $txt)
Copy-Item "$EV\mo2-download.md" "$REV\mo2-download.md"
node tools\gates\wp-002\check-mo2-fresh.mjs --evidence tests\gates\WP-002\evidence   # expect MO2 FRESH DOWNLOAD
```

(Checked in the cloud with these values on a copy of the evidence: prints `MO2 FRESH DOWNLOAD`.)

## 2. G24: the throwaway plugin as SkTr_Proto_WP002 (CK session, computer use)

The check wants the plugin named `SkTr_Proto_WP002.esp` (or `.esm`, §1.1 rule 4); the 2026-12-10 rerun saved
`SkTr_Proto_G24.esp`. Re-saving under a new name would not compile a fragment in that session, so redo the 04:23-04:30Z
rerun with the new name:

1. Check `MO2\overwrite` is empty (it was at 04:30Z): `Get-ChildItem E:\SkipTracerDev\MO2\overwrite -Recurse`.
2. Request computer use for MO2 and `CreationKit.exe` (dev paths), start "Creation Kit (dev)" from MO2 with profile
   `SkTr-ck`, load `Starfield.esm` + `SFBGS003.esm` (no active plugin).
3. New quest, editor ID `SkTr_Proto_WP002`; stage 10 with a fragment (one `Debug.Trace("SkTr_Proto_WP002 stage 10")`
   line); compile; File > Save as `SkTr_Proto_WP002.esp`. Close the CK.
4. Before any harvest, list `overwrite` and record where each file landed:

```powershell
node tools\gates\wp-002\list-tree.mjs --root E:\SkipTracerDev\MO2\overwrite --out "$EV\overwrite-after-ck.txt"
Copy-Item "$EV\overwrite-after-ck.txt" "$REV\overwrite-after-ck.txt"
Get-Content "$EV\overwrite-after-ck.txt"   # read the QF_SkTr_Proto_WP002_<FormID>.pex/.psc names from here
```

5. Edit `ck-paths.md` (both `docs\parts\WP-002\ck-paths.md` and `$REV\ck-paths.md`): `recorded_utc` now, `plugin:
   E:\SkipTracerDev\MO2\overwrite\SkTr_Proto_WP002.esp`, `pex:` and `fragment_psc:` the two paths from the listing; the
   heading line names this session; `facegen`, `voice`, `ck_start_via_mo2` and their bases stay as they are unless this
   session showed otherwise.
6. Run the check, then harvest per plan/03 §6.5 so `overwrite` is empty again (move the throwaway plugin and fragments
   out of `overwrite`, not into `SkipTracer-work`'s shipped files):

```powershell
node tools\gates\wp-002\check-ck-paths.mjs --evidence tests\gates\WP-002\evidence --doc docs\parts\WP-002\ck-paths.md   # expect CK PATHS RECORDED
```

## 3. G22: Wabbajack after-listing (after step 2)

Stephen's own MO2 must not have run since the before listing (2026-12-09 15:23:50Z); if it has, record that and the
gate fails honestly. No `--hash` (plan/03 §2 rule 1). Remove the old-scope top-level copy first so the check reads the
new one (the 2026-12-09 listings stay in `raw\`).

```powershell
node tools\gates\wp-002\list-tree.mjs --root "E:\Wabbajack\My Starfield List" --max-depth 2 --full MO2\profiles --out "$EV\wabbajack-listing-after.txt"
Copy-Item "$EV\wabbajack-listing-after.txt" "$REV\wabbajack-listing-after.txt" -Force
node tools\gates\wp-002\check-wabbajack-unchanged.mjs --evidence tests\gates\WP-002\evidence   # expect WABBAJACK UNCHANGED
```

The check compares this with `raw\wabbajack-listing-before.txt` (old format, read by the rev 6 script) on the folders
both cover. If it reports `E_CHANGED`, do not retake anything: copy the lines it prints into the session report.

## 4. G3 and G25 (no game needed)

G3: add the skipped plugin-fix object to `tool-versions.json` (same wording as G15):

```powershell
$p = "$EV\tool-versions.json"
$j = Get-Content $p -Raw -Encoding UTF8 | ConvertFrom-Json
if (-not ($j.tools | Where-Object { $_.row -eq 'MO2' -and $_.name -match 'fix' })) {
  $j.tools += [pscustomobject]@{ row = 'MO2'; name = 'MO2 Starfield plugin fix (drvictorvs)'; status = 'skipped (option a)'; note = 'Stephen option a, 2026-12-09: plugins.txt restored from a template instead' }
}
[IO.File]::WriteAllText($p, ($j | ConvertTo-Json -Depth 6))
Copy-Item $p "$REV\tool-versions.json" -Force
node tools\gates\wp-002\check-tool-versions.mjs --evidence tests\gates\WP-002\evidence --live   # expect TOOL VERSIONS MATCH 2.11
```

G25: search every CK ini on bor for a FaceGen key, then record (a) or (b):

```powershell
$inis = @(Get-ChildItem 'E:\SkipTracerDev\Stock Game' -Filter *.ini -File) +
        @(Get-ChildItem "$env:USERPROFILE\Documents\My Games\Starfield" -Filter 'CreationKit*.ini' -File -ErrorAction SilentlyContinue)
$inis | Select-String -Pattern 'facegen' | Format-Table Path, LineNumber, Line -AutoSize
```

- (a) A hit: copy that exact key (and its section header) into `E:\SkipTracerDev\Stock Game\CreationKitCustom.ini`
  (back up first), then copy the file to `$EV\creationkitcustom-ini.txt` and `$REV\`, and replace the fenced ini block
  in `docs\parts\WP-002\toolchain.md` (and `$REV\toolchain.md`) with the new text. Do not invent a key.
- (b) No hit: append the finding to `ckpe.md`, naming the files searched:

```powershell
$list = ($inis | ForEach-Object FullName) -join ', '
Add-Content "$EV\ckpe.md" "facegen_ini_key: none (searched: $list)" -Encoding UTF8
Copy-Item "$EV\ckpe.md" "$REV\ckpe.md" -Force
node tools\gates\wp-002\check-ck-ini-ckpe.mjs --evidence tests\gates\WP-002\evidence --toolchain docs\parts\WP-002\toolchain.md   # expect CK INI AND CKPE RECORDED
```

(`ckpe.md` is ASCII with CRLF; `Add-Content` appends one CRLF line and writes no BOM to an existing file.)

## 5. Re-verify and commit

```powershell
node tools\unlazy\scripts\gate-check.mjs --root . --cwd . --timeout 1800 --reverify --approve tests\gates\WP-002\leaf-wp-002.2.md
git add -A tests\gates\WP-002 docs\parts\WP-002
git commit -m "WP-002 PC leaf (bor, B1): G3, G15, G22, G24, G25 evidence per pc-followup.md"
git push origin wp-002-pc
```

Run it the same way as the earlier re-verifies of this ledger: their EVIDENCE lines show
`shell=C:\WINDOWS\system32\cmd.exe`, i.e. no `--shell`, although `shell.txt` gives `gate_check_shell` as
PowerShell and the ledger's scope line says to pass it. Whichever the orchestrator settles on, re-verify every gate in
one call with it, or G38's PATH digest will not match. G28-G30 stay
manual (the orchestrator's review is in gate-decisions.md).
