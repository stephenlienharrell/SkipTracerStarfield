# WP-205 P10: MO2 by command line and files, MO2 closed.
# 1. "Packed-clean" install without the GUI: zip the harness mod, Expand-Archive it into mods\<name>\, enable it
#    by editing modlist.txt / plugins.txt (profile SkTr-fresh copy of lists backed up and restored).
# 2. ModOrganizer.exe -p SkTr-dev run "<SF1Edit64.exe>" -a "..." (binary path, not a title) runs SF1Edit inside
#    MO2's virtual Data; a read-only script lists the load order it saw.
# 3. Compare: our plugins.txt order == the order SF1Edit loaded == MO2's own loadorder.txt  -> LOADORDER_EQUAL.
# The game half of "run -e" is proven by the P2 runs (same command form).
. "$PSScriptRoot\probe-lib.ps1"; . "$PSScriptRoot\launch-lib.ps1"
$d = Get-ProbeDir 'P10'
$mo2 = 'E:\SkipTracerDev\MO2\ModOrganizer.exe'; $profName = 'SkTr-dev'; $prof = "E:\SkipTracerDev\MO2\profiles\$profName"
if (Get-Process ModOrganizer, Starfield, CreationKit, SF1Edit64 -ErrorAction SilentlyContinue) { throw 'MO2/game/CK/SF1Edit running; not starting' }
$id = 'p10-' + (Get-Date).ToUniversalTime().ToString('HHmm')
[void](Write-LaunchListing $id 'before' $profName)
$bk = "E:\SkipTracerDev\scratch\WP205\sktr-dev-backup-$id"; New-Item -ItemType Directory -Force $bk | Out-Null
$files = 'modlist.txt', 'plugins.txt', 'loadorder.txt'
foreach ($f in $files) { Copy-Item "$prof\$f" $bk -Force }
$name = 'SkTr-WP205-Packed'; $modDir = "E:\SkipTracerDev\MO2\mods\$name"
$pk = 'E:\SkipTracerDev\scratch\WP205\packed'; if (Test-Path $pk) { Remove-Item $pk -Recurse -Force }
New-Item -ItemType Directory -Force "$pk\src\Scripts" | Out-Null
Copy-Item 'E:\SkipTracerDev\scratch\WP205\harness-out\SkTr_Proto_WP205.esm' "$pk\src"; Copy-Item 'E:\SkipTracerDev\scratch\WP205\pex\SkTr_WP205Harness.pex' "$pk\src\Scripts"
Compress-Archive -Path "$pk\src\*" -DestinationPath "$pk\$name.zip" -Force
$log = "ZIP $pk\$name.zip $((Get-Item "$pk\$name.zip").Length) bytes`n"
try {
    if (Test-Path $modDir) { Remove-Item $modDir -Recurse -Force }
    Expand-Archive "$pk\$name.zip" -DestinationPath $modDir
    $log += "EXPANDED:`n" + ((Get-ChildItem $modDir -Recurse -File | ForEach-Object { "  " + $_.FullName.Substring($modDir.Length + 1) + "  " + $_.Length }) -join "`n") + "`n"
    $ml = @(Get-Content "$bk\modlist.txt"); Write-Utf8 "$prof\modlist.txt" (((@($ml[0], "+$name") + @($ml | Select-Object -Skip 1)) -join "`r`n") + "`r`n")
    $pl = @(Get-Content "$bk\plugins.txt"); Write-Utf8 "$prof\plugins.txt" (((@($pl) + '*SkTr_Proto_WP205.esm') -join "`r`n") + "`r`n")
    $wanted = @('Starfield.esm') + @(Get-Content "$prof\plugins.txt" | Where-Object { $_ -match '^\*' } | ForEach-Object { $_.Substring(1) })
    $xe = 'E:\SkipTracerDev\Tools\SF1Edit'
    $outF = 'E:\SkipTracerDev\scratch\WP205\p10-loadorder-sf1edit.txt'; Remove-Item $outF -ErrorAction SilentlyContinue
    Copy-Item "$PSScriptRoot\xedit\SkTr_WP205Load.pas" "$xe\Edit Scripts\" -Force
    Write-Utf8 "$xe\SkTr_WP205LoadOut.txt" "$outF`r`n"
    $rlog = 'E:\SkipTracerDev\scratch\WP205\p10-sf1edit-R.log'
    $xargs = "-sf1 -D:\`"E:\SkipTracerDev\Stock Game\Data\\\`" -P:\`"$prof\plugins.txt\`" -autoload -nobuildrefs -script:SkTr_WP205Load.pas -autoexit -R:\`"$rlog\`""
    $argl = "-p $profName run `"$xe\SF1Edit64.exe`" -a `"$xargs`""
    $log += "COMMAND=ModOrganizer.exe $argl`n"
    $t0 = Get-Date; $m = Start-Process $mo2 -ArgumentList $argl -PassThru
    $x = $null
    while (((Get-Date) - $t0).TotalSeconds -lt 600) { Start-Sleep 3; if (-not $x) { $x = Get-Process SF1Edit64 -ErrorAction SilentlyContinue | Select-Object -First 1; if ($x) { $null = $x.Handle } }; if ($x -and $x.HasExited) { break }; if (-not $x -and $m.HasExited -and ((Get-Date) - $t0).TotalSeconds -gt 40) { break } }
    $log += "SF1EDIT_EXIT=$(if ($x -and $x.HasExited) { $x.ExitCode } elseif ($x) { 'TIMEOUT' } else { 'NOT_STARTED' }) seconds=$([int]((Get-Date) - $t0).TotalSeconds)`n"
    Start-Sleep 8
    Get-Process ModOrganizer, SF1Edit64 -ErrorAction SilentlyContinue | ForEach-Object { & taskkill.exe /PID $_.Id /T /F | Out-Null; $log += "killed $($_.Name)`n" }
    $seen = @(); if (Test-Path $outF) { $seen = @(Get-Content $outF | Where-Object { $_ -match '^\d+\t' } | ForEach-Object { ($_ -split "`t")[1] } | Where-Object { $_ -notmatch '\.exe$' }) }
    $mo2lo = @(Get-Content "$prof\loadorder.txt" | Where-Object { $_ -and $_ -notmatch '^#' })
    $mo2Active = @($mo2lo | Where-Object { $wanted -contains $_ })
    $eq1 = (($wanted -join '|') -eq ($seen -join '|')); $eq2 = (($wanted -join '|') -eq ($mo2Active -join '|'))
    $log += "`nWANTED (plugins.txt, active, in order):`n  " + ($wanted -join "`n  ") + "`nSF1EDIT LOADED (under MO2 VFS):`n  " + ($seen -join "`n  ") + "`nMO2 loadorder.txt (active entries):`n  " + ($mo2Active -join "`n  ") + "`n"
    # The engine (and SF1Edit) loads the core masters first whether listed or not, and every BlueprintShips-* plugin
    # last, so the raw lists differ by rule. Compare what we control: the relative order of the other plugins, and of
    # the blueprint plugins among themselves; and that nothing we listed is missing.
    $core = @('Starfield.esm', 'ShatteredSpace.esm', 'SFBGS003.esm', 'SFBGS004.esm', 'SFBGS006.esm', 'SFBGS007.esm', 'SFBGS008.esm', 'SFBGS00D.esm', 'SFBGS047.esm', 'SFBGS050.esm', 'BlueprintShips-Starfield.esm')
    $rest = { param($l) @($l | Where-Object { ($core -notcontains $_) -and ($_ -notlike 'blueprintships-*') }) }
    $bps = { param($l) @($l | Where-Object { ($core -notcontains $_) -and ($_ -like 'blueprintships-*') }) }
    $missing = @($wanted | Where-Object { $seen -notcontains $_ })
    $eqR = ((& $rest $wanted) -join '|') -eq ((& $rest $seen) -join '|'); $eqB = ((& $bps $wanted) -join '|') -eq ((& $bps $seen) -join '|')
    $log += "PLUGINS_EQ_SF1EDIT_RAW=$eq1 (expected False: core masters first, BlueprintShips last)`nPLUGINS_EQ_MO2_LOADORDER=$eq2`n"
    $log += "RELATIVE_ORDER_EQUAL=$eqR ($((& $rest $seen) -join ', '))`nBLUEPRINT_ORDER_EQUAL=$eqB`nWANTED_MISSING=$($missing.Count)`n"
    if ($eqR -and $eqB -and $eq2 -and $missing.Count -eq 0) { $log += "LOADORDER_EQUAL`n" }
    if (Test-Path $rlog) { Copy-Item $rlog "$d\sf1edit-R.log" -Force }
} finally {
    Get-Process ModOrganizer, SF1Edit64 -ErrorAction SilentlyContinue | ForEach-Object { & taskkill.exe /PID $_.Id /T /F | Out-Null }
    foreach ($f in $files) { Copy-Item "$bk\$f" "$prof\$f" -Force }
    Write-Utf8 "$d\packed-install.txt" (Redact $log)
    Complete-Launch $id $profName
}
Get-Content "$d\packed-install.txt"
