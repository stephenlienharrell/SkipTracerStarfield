# WP-205 P7: WwiseConsole convert-external-source, 1 then 250 WAVs, on a copy of the CK's Starfield.wproj.
# Registration state is whatever bor has now (recorded); the conversion never opens the Launcher.
param([string]$Conversion = 'VOC_VoiceCompressionTest_D_Vorbis_01')
. "$PSScriptRoot\probe-lib.ps1"
$d = Get-ProbeDir 'P7'
$wc = 'C:\Audiokinetic\Wwise2021.1.10.7883\Authoring\x64\Release\bin\WwiseConsole.exe'
$root = 'E:\SkipTracerDev\scratch\WP205\wwise'
$proj = Join-Path $root 'Starfield'
if (-not (Test-Path "$proj\Starfield.wproj")) { New-Item -ItemType Directory -Force $root | Out-Null; robocopy (Join-Path $Game 'Tools\wwise\Starfield') $proj /E /NFL /NDL /NJH /NJS /NP | Out-Null }
$wav = Join-Path $root 'wav'; New-Item -ItemType Directory -Force $wav | Out-Null
# 250 short spoken WAVs, 44.1 kHz mono 16-bit (the vanilla voice rate/channels), from Windows TTS: throwaway content
Add-Type -AssemblyName System.Speech
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo 44100, ([System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen), ([System.Speech.AudioFormat.AudioChannel]::Mono)
for ($i = 1; $i -le 250; $i++) {
    $f = Join-Path $wav ('sktr_wp205_{0:D3}.wav' -f $i)
    if (Test-Path $f) { continue }
    $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
    $s.SetOutputToWaveFile($f, $fmt); $s.Speak("Skip tracer probe line $i. The text only toolchain converts this file."); $s.Dispose()
}
Write-Utf8 (Join-Path $d 'wwise-help.txt') ((& $wc --help 2>&1 | Out-String) + "`n----- convert-external-source --help -----`n" + (& $wc convert-external-source --help 2>&1 | Out-String))
function New-WSources([string]$path, [string[]]$files) {
    $x = @('<?xml version="1.0" encoding="UTF-8"?>', "<ExternalSourcesList SchemaVersion=`"1`" Root=`"$wav`">")
    $x += $files | ForEach-Object { "  <Source Path=`"$_`" Conversion=`"$Conversion`"/>" }
    $x += '</ExternalSourcesList>'
    Write-Utf8 $path ($x -join "`r`n")
}
$cmds = @('WwiseConsole.exe --help', 'WwiseConsole.exe convert-external-source --help')
$res = @{}
foreach ($n in 1, 250) {
    $ws = Join-Path $root "list-$n.wsources"; $out = Join-Path $root "out-$n"
    if (Test-Path $out) { Remove-Item $out -Recurse -Force }
    New-WSources $ws ((1..$n) | ForEach-Object { 'sktr_wp205_{0:D3}.wav' -f $_ })
    $argl = "convert-external-source `"$proj\Starfield.wproj`" --source-file `"$ws`" --output Windows `"$out`" --platform Windows --no-wwise-dat"
    $cmds += "WwiseConsole.exe $argl"
    $t = Measure-Command { $r = Invoke-Timed $wc $argl 1800 }
    $res[$n] = $r
    Write-Utf8 (Join-Path $d "convert-$n.txt") ("EXIT=$($r.Exit) seconds=$([int]$t.TotalSeconds)`n" + $r.Out + "`n--- stderr ---`n" + $r.Err)
    $wems = @(Get-ChildItem $out -Recurse -Filter *.wem -ErrorAction SilentlyContinue)
    Write-Utf8 (Join-Path $d "out-$n-listing.txt") ((($wems | Sort-Object Name | ForEach-Object { "{0}  {1}" -f ($_.FullName.Substring($out.Length + 1) -replace '\\','/'), $_.Length }) -join "`n") + "`nCOUNT=$($wems.Count)`n")
}
$first = Get-ChildItem (Join-Path $root 'out-1') -Recurse -Filter *.wem -ErrorAction SilentlyContinue | Select-Object -First 1
$cmp = "vanilla (000c13ca bytes):`n" + (& "$PSScriptRoot\wem-info.ps1" 'E:\SkipTracerDev\scratch\FH\fh08b\parked\00080802.wem') + "`nsource wav:`n" + (& "$PSScriptRoot\wem-info.ps1" (Join-Path $wav 'sktr_wp205_001.wav'))
if ($first) { $cmp += "`nconverted:`n" + (& "$PSScriptRoot\wem-info.ps1" $first.FullName); Copy-Item $first.FullName (Join-Path $d 'sktr_wp205_001.wem') -Force }
Write-Utf8 (Join-Path $d 'format-compare.txt') ($cmp + "`n")
$lic = Get-ChildItem "$env:APPDATA\Audiokinetic" -Recurse -ErrorAction SilentlyContinue | Where-Object { $_.Name -match 'licen' } | Select-Object -First 5 | ForEach-Object { $_.FullName -replace [regex]::Escape($env:USERPROFILE), '%USERPROFILE%' }
Write-Utf8 (Join-Path $d 'registration-state.txt') ("Wwise Launcher processes at run: $(@(Get-Process 'Wwise Launcher' -ErrorAction SilentlyContinue).Count)`nlicense-like files under %APPDATA%\Audiokinetic:`n$($lic -join "`n")`n")
$res
