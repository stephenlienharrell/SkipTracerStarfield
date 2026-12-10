# WP-205 P11 (+ P5 xEdit readback): SF1Edit headless under a timeout wrapper, read-only dump of the
# Mutagen plugin from a hard-linked mini Data folder (never the dev copy's Data), exit code + -R: log captured.
param([string]$Esm = 'E:\SkipTracerDev\scratch\WP205\mutagen-out\SkTr_Proto_WP205M.esm')
. "$PSScriptRoot\probe-lib.ps1"
$d = Get-ProbeDir 'P11'
$xe = 'E:\SkipTracerDev\Tools\SF1Edit'; $exe = Join-Path $xe 'SF1Edit64.exe'
$w = 'E:\SkipTracerDev\scratch\WP205\xedit'; $data = "$w\data"
if (Test-Path $data) { Remove-Item $data -Recurse -Force }   # hard links only: removing them leaves Stock Game untouched
New-Item -ItemType Directory -Force $data | Out-Null
New-Item -ItemType HardLink -Path "$data\Starfield.esm" -Target (Join-Path $Game 'Data\Starfield.esm') | Out-Null
Copy-Item $Esm $data
$name = Split-Path $Esm -Leaf
Write-Utf8 "$w\plugins.txt" "*$name`r`n"
Copy-Item "$PSScriptRoot\xedit\SkTr_WP205Check.pas" (Join-Path $xe 'Edit Scripts\SkTr_WP205Check.pas') -Force
$out = "$w\wp205-check.txt"; Remove-Item $out -ErrorAction SilentlyContinue
Write-Utf8 (Join-Path $xe 'SkTr_WP205Out.txt') "$out`r`n"
$rlog = "$w\sf1edit-R.log"; Remove-Item $rlog -ErrorAction SilentlyContinue
$argl = "-sf1 -D:`"$data\`" -P:`"$w\plugins.txt`" -autoload -nobuildrefs -script:SkTr_WP205Check.pas -autoexit -R:`"$rlog`""
$t = Measure-Command { $r = Invoke-Timed $exe $argl 600 $xe }
$before = Get-FileHash "$data\$name"; $esmSame = ((Get-FileHash $Esm).Hash -eq $before.Hash)
Write-Utf8 "$d\run.txt" ("COMMAND=SF1Edit64.exe $argl`nEXIT=$($r.Exit)`nTIMED_OUT=$($r.TimedOut)`nSECONDS=$([int]$t.TotalSeconds)`nPLUGIN_UNCHANGED=$esmSame`nSF1EDIT_VERSION=$((Get-Item $exe).VersionInfo.FileVersion)`n")
$ev = @('run.txt')
if (Test-Path $rlog) { Copy-Item $rlog "$d\sf1edit-R.log" -Force; $ev += 'sf1edit-R.log' }
if (Test-Path $out) { Copy-Item $out "$d\wp205-check.txt" -Force; $ev += 'wp205-check.txt'; Copy-Item $out (Join-Path (Get-ProbeDir 'P5') 'xedit-readback.txt') -Force }
$script:P11Evidence = $ev; $script:P11Command = "SF1Edit64.exe $argl"
Get-Content "$d\run.txt"; if (Test-Path $out) { Get-Content $out | Select-Object -First 12; Get-Content $out -Tail 2 }
