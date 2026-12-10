# WP-205 P6: PapyrusCompiler.exe from the shell, flags file, no -release.
. "$PSScriptRoot\probe-lib.ps1"
$d = Get-ProbeDir 'P6'
$pc = Join-Path $Game 'Tools\Papyrus Compiler\PapyrusCompiler.exe'
$src = 'E:\SkipTracerDev\MO2\mods\Vanilla-Script-Sources\Scripts\Source'
$flg = Join-Path $src 'Starfield_Papyrus_Flags.flg'
$work = 'E:\SkipTracerDev\scratch\WP205\pex'; New-Item -ItemType Directory -Force $work | Out-Null
$h = Invoke-Timed $pc '-?' 60
Write-Utf8 (Join-Path $d 'compiler-help.txt') ("EXIT=$($h.Exit)`n" + $h.Out + $h.Err)
$cmds = @("PapyrusCompiler.exe -?")
$ev = @('compiler-help.txt'); $ok = $true; $i = 0
$hd = "$PSScriptRoot\harness"
foreach ($psc in Get-ChildItem $hd -Recurse -Filter *.psc) {
    $rel = $psc.FullName.Substring($hd.Length + 1)
    $i++
    $argl = "`"$rel`" -i=`"$hd;$src`" -o=`"$work`" -f=`"$flg`""
    $cmds += "PapyrusCompiler.exe $argl"
    $r = Invoke-Timed $pc $argl 180 $hd
    $log = "compile-$($psc.BaseName).txt"
    Write-Utf8 (Join-Path $d $log) ("EXIT=$($r.Exit)`n" + $r.Out + $r.Err)
    $ev += $log
    $pex = Join-Path $work ([IO.Path]::ChangeExtension($rel, '.pex'))
    if ($r.Exit -eq 0 -and (Test-Path $pex)) { Copy-Item $pex $d -Force; $ev += ($psc.BaseName + '.pex') } else { $ok = $false }
}
Save-ProbeResult -Probe P6 -Result $(if ($ok -and $i -gt 0) {'PROVEN'} else {'FAILED'}) -Commands $cmds -Evidence $ev `
  -Fallback $(if ($ok) {''} else {'CK Papyrus Manager compile (GUI) or UIA (P9)'}) `
  -Notes "Compiled $i script(s) without -release (debug build keeps Debug.Trace; plan section 2.11). Output kept in scratch\WP205\pex."
Get-Content (Join-Path $d 'compile-SkTr_WP205Harness.txt')
