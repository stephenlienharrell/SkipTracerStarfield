# WP-205 P4: CK automation switches through MO2 (profile SkTr-ck), MO2 closed, each run timeout-wrapped.
# The throwaway SkTr_Proto_WP205M.esm sits in a temporary MO2 mod; profile lists are restored after.
# No input is ever sent: a window that waits is recorded and the run killed at the timeout.
param([string[]]$Only = @(), [int]$Timeout = 300)
. "$PSScriptRoot\probe-lib.ps1"; . "$PSScriptRoot\launch-lib.ps1"
$d = Get-ProbeDir 'P4'
$mo2 = 'E:\SkipTracerDev\MO2\ModOrganizer.exe'; $prof = 'E:\SkipTracerDev\MO2\profiles\SkTr-ck'
$esm = 'SkTr_Proto_WP205M.esm'; $mod = 'E:\SkipTracerDev\MO2\mods\SkTr-WP205-Probe'
if (Get-Process ModOrganizer, CreationKit -ErrorAction SilentlyContinue) { throw 'MO2 or CK already running; not starting' }
$runs = [ordered]@{
  'ExportFaceGenData-usage'   = "-ExportFaceGenData:$esm SkTrNoSuchMode"
  'ExportFaceGenData'         = "-ExportFaceGenData:$esm Geometry PC"
  'UpdateNavmeshGeneration'   = "-UpdateNavmeshGeneration:$esm -Mode ints -NoCheckIn"
  'FinalizeNavmeshes'         = "-FinalizeNavmeshes:$esm -Mode ints -NoCheckIn"
  'CompileFaceFXAnims'        = "-CompileFaceFXAnims:$esm"
  'RunValidationSuite'        = "-RunValidationSuite:$esm SkTrNoSuchSuite"
  'DumpValidationSuiteRegistry' = "-DumpValidationSuiteRegistry"
  # retry forms (PC-free block 2026-12-10 16:30Z): other platform words / no mode, and navmesh with no -Mode and a long limit
  'ExportFaceGenData-W32'     = "-ExportFaceGenData:$esm W32"
  'ExportFaceGenData-nomode'  = "-ExportFaceGenData:$esm"
  'CompileFaceFXAnims-W32'    = "-CompileFaceFXAnims:$esm W32"
  'UpdateNavmeshGeneration-nomode' = "-UpdateNavmeshGeneration:$esm"
  # the CK's own parse error (ExportFaceGenData-W32 run) names the modes: Geometry, NPCEditorJSONData
  'ExportFaceGenData-Geometry'  = "-ExportFaceGenData:$esm Geometry"
  'ExportFaceGenData-JSON'      = "-ExportFaceGenData:$esm NPCEditorJSONData"
}
if ($Only.Count) { $keys = @($runs.Keys | Where-Object { $Only -contains $_ }) } else { $keys = @($runs.Keys) }
$id = 'p4-' + (Get-Date).ToUniversalTime().ToString('HHmm')
[void](Write-LaunchListing $id 'before' 'SkTr-ck')
$bk = "E:\SkipTracerDev\scratch\WP205\sktr-ck-lists-$id"; New-Item -ItemType Directory -Force $bk | Out-Null
Copy-Item "$prof\modlist.txt", "$prof\plugins.txt", "$prof\loadorder.txt" $bk -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force $mod | Out-Null; Copy-Item "E:\SkipTracerDev\scratch\WP205\mutagen-out\$esm" $mod -Force
$ml = Get-Content "$prof\modlist.txt"; Write-Utf8 "$prof\modlist.txt" (((@($ml[0], '+SkTr-WP205-Probe') + @($ml | Select-Object -Skip 1)) -join "`r`n") + "`r`n")
Write-Utf8 "$prof\plugins.txt" (((@(Get-Content "$prof\plugins.txt") + "*$esm") -join "`r`n") + "`r`n")
$watch = @('E:\SkipTracerDev\MO2\overwrite', (Join-Path $Game 'Logs'), $Game, (Join-Path $Game 'Data'))
function Snap { $h = @{}; foreach ($w in $watch) { Get-ChildItem $w -File -ErrorAction SilentlyContinue -Recurse:($w -like '*overwrite') | ForEach-Object { $h[$_.FullName] = "$($_.Length)|$($_.LastWriteTimeUtc.Ticks)" } }; $h }
try {
  foreach ($k in $keys) {
    $a = $runs[$k]
    $s0 = Snap; $t0 = Get-Date
    $argl = "-p SkTr-ck run -e `"Creation Kit (dev)`" -a `"$a`""
    $m = Start-Process $mo2 -ArgumentList $argl -PassThru
    $ck = $null; $wins = @(); $deadline = $t0.AddSeconds($Timeout)
    while ((Get-Date) -lt $deadline) {
      Start-Sleep 5
      if (-not $ck) { $ck = Get-Process CreationKit -ErrorAction SilentlyContinue | Select-Object -First 1; if ($ck) { $null = $ck.Handle } }
      $pids = @($m.Id); if ($ck) { $pids += $ck.Id }
      foreach ($wl in (Get-ProcWindows $pids)) { $wins += ('+{0,4}s {1}' -f [int]((Get-Date) - $t0).TotalSeconds, $wl) }
      if ($ck -and $ck.HasExited -and $m.HasExited) { break }
      if (-not $ck -and $m.HasExited -and ((Get-Date) - $t0).TotalSeconds -gt 30) { break }
    }
    $timedOut = (Get-Date) -ge $deadline
    $exit = if ($ck -and $ck.HasExited) { $ck.ExitCode } elseif ($ck) { 'TIMEOUT' } else { 'NO_CK_PROCESS' }
    if ($timedOut) { Get-Process CreationKit, ModOrganizer -ErrorAction SilentlyContinue | ForEach-Object { & taskkill.exe /PID $_.Id /T /F | Out-Null } }
    Start-Sleep 3
    $s1 = Snap
    $changed = @($s1.Keys | Where-Object { $s0[$_] -ne $s1[$_] } | Sort-Object | ForEach-Object { "{0}  {1}" -f ($_ -replace 'E:\\SkipTracerDev\\', ''), ($s1[$_] -split '\|')[0] })
    $logs = ''
    foreach ($f in $changed) { $p = 'E:\SkipTracerDev\' + ($f -split '  ')[0]; if ($p -match '\.(txt|log|csv)$') { if ((Get-Item $p).Length -lt 200000) { $logs += "----- $p -----`n" + (Get-Content $p -Raw) + "`n" } else { $logs += "----- $p (large; lines matching DEFAULT/SkTr/face/navmesh/valid/ffx/error, max 300) -----`n" + ((Get-Content $p | Where-Object { $_ -match 'DEFAULT:|SkTr|FACE|Face|NAVMESH|Navmesh|Valid|ffx|FaceFX|ERROR|error' } | Select-Object -First 300) -join "`n") + "`n" } } }
    $txt = "SWITCH=$k`nCOMMAND=ModOrganizer.exe $argl`nEXIT=$exit`nTIMED_OUT=$timedOut`nSECONDS=$([int]((Get-Date) - $t0).TotalSeconds)`n`nWINDOWS SEEN (visible, sampled every 5 s):`n$(($wins | Select-Object -Unique) -join "`n")`n`nFILES WRITTEN OR CHANGED (overwrite, Stock Game top, Logs, Data):`n$($changed -join "`n")`n`nTEXT OF CHANGED LOGS:`n$logs"
    $n = ($k -split '-')[0]; $file = if ($k -like '*-usage' -or $k -like 'Dump*' -or $k -match '-(W32|nomode|Geometry|JSON)$') { "switch-$k.txt" } else { "switch-$n.txt" }
    Write-Utf8 (Join-Path $d $file) (Redact $txt)
    "$k exit=$exit timedOut=$timedOut changed=$($changed.Count) windows=$(@($wins | Select-Object -Unique).Count)"
    # move anything the CK wrote to overwrite out of it (kept as evidence material in scratch)
    $ow = Get-ChildItem 'E:\SkipTracerDev\MO2\overwrite' -Force -ErrorAction SilentlyContinue
    if ($ow) { $h = "E:\SkipTracerDev\scratch\WP205\ck-harvest\$k"; New-Item -ItemType Directory -Force $h | Out-Null; $ow | Move-Item -Destination $h -Force }
  }
} finally {
  Get-Process CreationKit, ModOrganizer -ErrorAction SilentlyContinue | ForEach-Object { & taskkill.exe /PID $_.Id /T /F | Out-Null }
  Start-Sleep 2
  Copy-Item "$bk\*" $prof -Force
  Complete-Launch $id 'SkTr-ck'
}
