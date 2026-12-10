# WP-205 P8: LipGenerator.exe (+ ffxc.exe if needed) make an .ffxanim for one line from the shell.
. "$PSScriptRoot\probe-lib.ps1"
$d = Get-ProbeDir 'P8'
$lgDir = Join-Path $Game 'Tools\LipGenerator'; $lg = Join-Path $lgDir 'LipGenerator.exe'
$fxDir = Join-Path $Game 'Tools\FaceFX'; $fx = Join-Path $fxDir 'ffxc.exe'
$w = 'E:\SkipTracerDev\scratch\WP205\lips'; New-Item -ItemType Directory -Force $w | Out-Null
$wav = 'E:\SkipTracerDev\scratch\WP205\wwise\wav\sktr_wp205_001.wav'
$line = 'Skip tracer probe line 1. The text only toolchain converts this file.'
Write-Utf8 "$w\line.txt" $line
$actor = Join-Path $fxDir 'StarfieldHumanMale.facefx'
$cmds = @(); $ev = @(); $log = ''
$r = Invoke-Timed $lg '' 30 $lgDir; Write-Utf8 "$d\lipgenerator-usage.txt" ("EXIT=$($r.Exit)`n" + $r.Out + $r.Err); $ev += 'lipgenerator-usage.txt'
$r = Invoke-Timed $fx '--help' 30 $fxDir; Write-Utf8 "$d\ffxc-usage.txt" ("EXIT=$($r.Exit)`n" + $r.Out + $r.Err); $ev += 'ffxc-usage.txt'
$tries = @(
  @{ n = 'a-textfile'; a = "`"$wav`" `"$w\line.txt`" `"$actor`" `"$actor`" -OutputFileName:`"$w\a.ffxanim`"" ; o = "$w\a.ffxanim" },
  @{ n = 'b-textinline'; a = "`"$wav`" `"$line`" `"$actor`" `"$actor`" -OutputFileName:`"$w\b.ffxanim`"" ; o = "$w\b.ffxanim" }
)
foreach ($t in $tries) {
    Remove-Item $t.o -ErrorAction SilentlyContinue
    $before = @(Get-ChildItem $w, $lgDir -File | ForEach-Object FullName)
    $r = Invoke-Timed $lg $t.a 120 $lgDir
    $new = @(Get-ChildItem $w, $lgDir -File | Where-Object { $before -notcontains $_.FullName } | ForEach-Object { "{0}  {1}" -f $_.FullName, $_.Length })
    $cmds += "LipGenerator.exe $($t.a)"
    $log += "=== $($t.n): LipGenerator.exe $($t.a)`nEXIT=$($r.Exit)`n$($r.Out)$($r.Err)`nnew files:`n$($new -join "`n")`n"
}
Write-Utf8 "$d\lipgenerator-runs.txt" $log; $ev += 'lipgenerator-runs.txt'
$listing = (Get-ChildItem $w -File -Filter *.ffxanim | ForEach-Object { "{0}.ffxanim {1}" -f $_.BaseName, $_.Length }) -join "`n"
$van = 'E:\SkipTracerDev\MO2\mods\SkTr-FH08B\sound\voice\SkTr_Proto_FH08B.esm\npcmbarrett'
$hdr = ''
foreach ($f in @(Get-ChildItem $w -File -Filter *.ffxanim) + @(Get-ChildItem $van -Filter *.ffxanim -ErrorAction SilentlyContinue | Select-Object -First 1)) {
    $b = [IO.File]::ReadAllBytes($f.FullName); $hdr += "{0} {1} bytes, first 32: {2}`n" -f $f.Name, $b.Length, (($b[0..([Math]::Min(31, $b.Length - 1))] | ForEach-Object { $_.ToString('x2') }) -join ' ')
}
Write-Utf8 "$d\ffxanim-listing.txt" ("generated:`n$listing`n`nheaders (generated vs FH-8b's vanilla-copied .ffxanim):`n$hdr")
$ev += 'ffxanim-listing.txt'
Get-ChildItem $w -File -Filter *.ffxanim | Select-Object -First 1 | ForEach-Object { Copy-Item $_.FullName "$d\$($_.Name)" -Force; $ev += $_.Name }
$script:P8Commands = $cmds; $script:P8Evidence = $ev
Get-Content "$d\lipgenerator-runs.txt"; Get-Content "$d\ffxanim-listing.txt"
