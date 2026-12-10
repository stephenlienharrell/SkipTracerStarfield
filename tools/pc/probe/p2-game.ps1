# WP-205 P2/P2b-d/P3/P5-in-game: one headless dev-game run.
# MO2 closed -> profile SkTr-dev lists + INIs backed up and edited -> ModOrganizer.exe run -e "Starfield (dev)"
# -> startup bat -> harness quest logs SKTR| lines and quits -> logs copied -> everything restored.
# The game runs in a 1280x720 window (not full screen). No key, click or text is ever sent to it.
# P3: PrintWindow(PW_RENDERFULLCONTENT) of the game's own window only (never a screen-region copy, which
# could pick up whatever else is on Stephen's screen).
# -LipsMod (P8): adds the throwaway mod SkTr-WP205-Lips = SkTr_Proto_FH08B.esm (no BA2) + loose
#   sound\voice\SkTr_Proto_FH08B.esm\npcmbarrett\0031bbe8.wem (P7 WwiseConsole output) and 0031bbe8.ffxanim
#   (P8 LipGenerator output); the harness then has Barrett say the line, and the shell takes a burst of
#   PrintWindow frames (P8/frames-<id>) plus an output-peak CSV on each SKTR|P8|SAY line.
param([string]$Id = 'p2-run1', [string[]]$BatLines = @('coc qasmoke'), [int]$Timeout = 420, [switch]$WithMutagenPlugin, [switch]$LipsMod)
. "$PSScriptRoot\probe-lib.ps1"; . "$PSScriptRoot\launch-lib.ps1"
$mo2 = 'E:\SkipTracerDev\MO2\ModOrganizer.exe'; $prof = 'E:\SkipTracerDev\MO2\profiles\SkTr-dev'
$runDir = Join-Path $ProbeEv "P2\runs\$Id"; New-Item -ItemType Directory -Force $runDir | Out-Null
if (Get-Process ModOrganizer, Starfield, CreationKit -ErrorAction SilentlyContinue) { throw 'MO2, game or CK already running; not starting' }
[void](Write-LaunchListing $Id 'before' 'SkTr-dev')
$bk = "E:\SkipTracerDev\scratch\WP205\sktr-dev-backup-$Id"; New-Item -ItemType Directory -Force $bk | Out-Null
$files = 'modlist.txt', 'plugins.txt', 'loadorder.txt', 'StarfieldCustom.ini', 'StarfieldPrefs.ini'
foreach ($f in $files) { if (Test-Path "$prof\$f") { Copy-Item "$prof\$f" $bk -Force } }
$batName = 'sktr_probe'; $bat = Join-Path $Game "$batName.txt"
$userLogDir = Join-Path $MyGames 'Logs\Script\User'; $papLog = Join-Path $MyGames 'Logs\Script\Papyrus.0.log'
$P = [ordered]@{}
try {
    # mods: harness (always) and the Mutagen sample (optional)
    $hm = 'E:\SkipTracerDev\MO2\mods\SkTr-WP205-Harness'; New-Item -ItemType Directory -Force "$hm\Scripts" | Out-Null
    Copy-Item 'E:\SkipTracerDev\scratch\WP205\harness-out\SkTr_Proto_WP205.esm' $hm -Force
    Copy-Item 'E:\SkipTracerDev\scratch\WP205\pex\SkTr_WP205Harness.pex' "$hm\Scripts" -Force
    $mods = @('+SkTr-WP205-Harness'); $plugs = @('*SkTr_Proto_WP205.esm')
    if ($WithMutagenPlugin) {
        $pm = 'E:\SkipTracerDev\MO2\mods\SkTr-WP205-Probe'; New-Item -ItemType Directory -Force "$pm\Scripts\Fragments\Quests" | Out-Null
        Copy-Item 'E:\SkipTracerDev\scratch\WP205\mutagen-out\SkTr_Proto_WP205M.esm' $pm -Force
        Copy-Item 'E:\SkipTracerDev\scratch\WP205\pex\SkTr_WP205MQuest.pex' "$pm\Scripts" -Force
        Copy-Item 'E:\SkipTracerDev\scratch\WP205\pex\Fragments\Quests\QF_SkTr_Proto_WP205M_Quest_00000800.pex' "$pm\Scripts\Fragments\Quests" -Force
        $mods += '+SkTr-WP205-Probe'; $plugs += '*SkTr_Proto_WP205M.esm'
    }
    if ($LipsMod) {
        $lm = 'E:\SkipTracerDev\MO2\mods\SkTr-WP205-Lips'; $vd = "$lm\sound\voice\SkTr_Proto_FH08B.esm\npcmbarrett"
        if (Test-Path $lm) { Remove-Item $lm -Recurse -Force }
        New-Item -ItemType Directory -Force $vd | Out-Null
        Copy-Item 'E:\SkipTracerDev\MO2\mods\SkTr-FH08B\SkTr_Proto_FH08B.esm' $lm -Force
        Copy-Item 'E:\SkipTracerDev\scratch\WP205\wwise\out-1\sktr_wp205_001.wem' "$vd\0031bbe8.wem" -Force
        Copy-Item 'E:\SkipTracerDev\scratch\WP205\lips\a.ffxanim' "$vd\0031bbe8.ffxanim" -Force
        $P.lips_mod = (Get-ChildItem $lm -Recurse -File | ForEach-Object { '{0} {1} {2}' -f $_.FullName.Substring($lm.Length + 1), $_.Length, (Get-FileHash $_.FullName).Hash.Substring(0, 16).ToLower() }) -join ' ; '
        $mods += '+SkTr-WP205-Lips'; $plugs += '*SkTr_Proto_FH08B.esm'
        $p8Dir = Join-Path (Get-ProbeDir 'P8') "frames-$Id"; New-Item -ItemType Directory -Force $p8Dir | Out-Null
        # full frames stay in scratch (large); crops + timings + peak CSVs go to the evidence folder
        $p8Frames = "E:\SkipTracerDev\scratch\WP205\p8-frames\$Id"; New-Item -ItemType Directory -Force $p8Frames | Out-Null
    }
    $saysSeen = 0
    $ml = @(Get-Content "$bk\modlist.txt"); Write-Utf8 "$prof\modlist.txt" (((@($ml[0]) + $mods + @($ml | Select-Object -Skip 1)) -join "`r`n") + "`r`n")
    $pl = @(Get-Content "$bk\plugins.txt"); Write-Utf8 "$prof\plugins.txt" (((@($pl) + $plugs) -join "`r`n") + "`r`n")
    # INIs: startup bat, Papyrus logging, no pause when unfocused, windowed
    $ci = (Get-Content "$bk\StarfieldCustom.ini" -Raw) -replace '(?m)^sStartingConsoleCommand=.*$', "sStartingConsoleCommand=bat $batName"
    if ($ci -notmatch 'bEnableTrace=1') { throw 'expected Papyrus trace on in SkTr-dev' }
    Write-Utf8 "$prof\StarfieldCustom.ini" $ci
    $pi = (Get-Content "$bk\StarfieldPrefs.ini" -Raw) -replace '(?m)^bBorderless=.*$', 'bBorderless=0' -replace '(?m)^bFull Screen=.*$', 'bFull Screen=0' -replace '(?m)^iSize W=.*$', 'iSize W=1280' -replace '(?m)^iSize H=.*$', 'iSize H=720' -replace '(?m)^iLocation X=.*$', 'iLocation X=40' -replace '(?m)^iLocation Y=.*$', 'iLocation Y=40'
    Write-Utf8 "$prof\StarfieldPrefs.ini" $pi
    Write-Utf8 $bat (($BatLines -join "`r`n") + "`r`n")
    $P.bat = $BatLines -join ' | '
    $t0 = Get-Date
    Get-ChildItem $userLogDir -Filter 'SkTr_Probe*.log' -ErrorAction SilentlyContinue | Remove-Item -Force
    $argl = "-p SkTr-dev run -e `"Starfield (dev)`""
    $P.command = "ModOrganizer.exe $argl"
    $m = Start-Process $mo2 -ArgumentList $argl -PassThru
    $g = $null; $pass = $false; $caps = @(); $deadline = $t0.AddSeconds($Timeout); $wins = @()
    while ((Get-Date) -lt $deadline) {
        Start-Sleep $(if ($LipsMod) { 1 } else { 3 })
        if (-not $g) { $g = Get-Process Starfield -ErrorAction SilentlyContinue | Select-Object -First 1; if ($g) { $null = $g.Handle; $P.game_started_s = [int]((Get-Date) - $t0).TotalSeconds } }
        if ($g -and $g.HasExited) { break }
        $ul = Get-ChildItem $userLogDir -Filter 'SkTr_Probe*.log' -ErrorAction SilentlyContinue | Select-Object -First 1
        if (-not $pass -and $ul -and (Select-String -Path $ul.FullName -Pattern 'SKTR\|PROBE\|PASS' -Quiet)) {
            $pass = $true; $P.pass_seen_s = [int]((Get-Date) - $t0).TotalSeconds
            Start-Sleep 4
            foreach ($k in 1, 2) { $png = Join-Path $runDir "capture-$k.png"; $c = & "$PSScriptRoot\capture-window.ps1" -ProcessId $g.Id -Out $png; $caps += "capture-$k.png: $c"; Start-Sleep 6 }
        }
        if ($LipsMod -and $ul -and $g -and -not $g.HasExited) {
            $says = @(Select-String -Path $ul.FullName -Pattern 'SKTR\|P8\|SAY' -ErrorAction SilentlyContinue).Count
            if ($says -gt $saysSeen) {
                $saysSeen = $says; $n8 = $says - 1
                $P["p8_say$($n8)_seen_s"] = [int]((Get-Date) - $t0).TotalSeconds
                $pk = Start-Process powershell.exe -WindowStyle Hidden -PassThru -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File E:\SkipTracerDev\admin\audio-peak.ps1 -Seconds 12 -Csv `"$p8Dir\peak-say$n8.csv`""
                $sw = [Diagnostics.Stopwatch]::StartNew(); $fl = @()
                $f = 0; while ($sw.ElapsedMilliseconds -lt 8000) { $png = Join-Path $p8Frames ('say{0}-{1:000}.png' -f $n8, $f); $c = & "$PSScriptRoot\capture-window.ps1" -ProcessId $g.Id -Out $png -NoStats; $fl += ('{0:000} +{1}ms {2}' -f $f, $sw.ElapsedMilliseconds, $c); $f++ }
                Write-Utf8 (Join-Path $p8Dir "say$n8-frames.txt") (($fl -join "`n") + "`n")
            }
        }
        if ($g -and -not $g.HasExited) { foreach ($wl in (Get-ProcWindows @($g.Id))) { $wins += $wl } }
    }
    if ($g -and $g.HasExited) { $P.exit_reason = 'SELF'; $P.exit_code = $g.ExitCode; $P.exit_s = [int]((Get-Date) - $t0).TotalSeconds }
    elseif ($g) { $P.exit_reason = 'KILLED_AT_TIMEOUT'; & taskkill.exe /PID $g.Id /T /F | Out-Null }
    else { $P.exit_reason = 'GAME_NEVER_STARTED' }
    Start-Sleep 5
    if (Get-Process ModOrganizer -ErrorAction SilentlyContinue) { Start-Sleep 10; Get-Process ModOrganizer -ErrorAction SilentlyContinue | ForEach-Object { & taskkill.exe /PID $_.Id /T /F | Out-Null; $P.mo2_killed = $true } }
    $P.captures = $caps; $P.windows = @($wins | Select-Object -Unique)
} finally {
    Get-Process Starfield -ErrorAction SilentlyContinue | ForEach-Object { & taskkill.exe /PID $_.Id /T /F | Out-Null }
    Start-Sleep 2
    foreach ($f in $files) { if (Test-Path "$bk\$f") { Copy-Item "$bk\$f" "$prof\$f" -Force } }
    Remove-Item $bat -ErrorAction SilentlyContinue
    $ul = Get-ChildItem $userLogDir -Filter 'SkTr_Probe*.log' -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($ul) { Copy-Item $ul.FullName (Join-Path $runDir 'SkTr_Probe.user.log') -Force }
    if (Test-Path $papLog) { $lines = Get-Content $papLog; Write-Utf8 (Join-Path $runDir 'papyrus-sktr-lines.log') ((($lines | Where-Object { $_ -match 'SkTr|SKTR|error|warning' } | Select-Object -Last 300) -join "`n") + "`n") }
    $P.exit_reason_line = "EXIT_REASON=$($P.exit_reason)"
    Write-Utf8 (Join-Path $runDir 'exit.txt') ((($P.GetEnumerator() | ForEach-Object { "{0}={1}" -f $_.Key, ($_.Value -join ' ; ') }) -join "`n") + "`nEXIT_REASON=$($P.exit_reason)`n")
    Complete-Launch $Id 'SkTr-dev'
}
Get-Content (Join-Path $runDir 'exit.txt'); if (Test-Path (Join-Path $runDir 'SkTr_Probe.user.log')) { Get-Content (Join-Path $runDir 'SkTr_Probe.user.log') }
