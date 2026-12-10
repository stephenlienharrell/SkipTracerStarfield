# WP-141 leaf 141.5 on bor, windowless: PapyrusCompiler (console, no window) on
#   (a) the dev-only harness scripts tools\pc\harness\*.psc (live-141.5.txt step 3), and
#   (b) the stage fragments the records generator emitted for the examples (records-generator.md H6),
#       with a stub SkTr:Example:ExampleQuest defining OnStage10() and OnDone().
# Sources are copied to E:\SkipTracerDev\scratch\WP141\papyrus\src (never into Scripts\Source); .pex go to ...\pex.
# Evidence: tests\gates\WP-141\evidence\compile\ (one log per script, result.json).
# usage: powershell -NoProfile -ExecutionPolicy Bypass -File tests\gates\WP-141\bor\run-141.5-compile.ps1 -Fragments <dir of Fragments\Quests\QF_*.psc root>
param([Parameter(Mandatory = $true)][string]$Fragments)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..\..\..\..\tools\pc\probe\probe-lib.ps1')
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..')).Path
$ev = Join-Path $repo 'tests\gates\WP-141\evidence\compile'
New-Item -ItemType Directory -Force $ev | Out-Null
$pc = Join-Path $Game 'Tools\Papyrus Compiler\PapyrusCompiler.exe'
$vanilla = 'E:\SkipTracerDev\MO2\mods\Vanilla-Script-Sources\Scripts\Source'
$flg = Join-Path $vanilla 'Starfield_Papyrus_Flags.flg'
$work = 'E:\SkipTracerDev\scratch\WP141\papyrus'
if (Test-Path $work) { Remove-Item -Recurse -Force $work }
$src = Join-Path $work 'src'; $pex = Join-Path $work 'pex'
New-Item -ItemType Directory -Force $src, $pex | Out-Null

Copy-Item (Join-Path $repo 'tools\pc\harness\*.psc') $src
Copy-Item -Recurse (Join-Path $Fragments 'Fragments') $src
$stubDir = Join-Path $src 'SkTr\Example'; New-Item -ItemType Directory -Force $stubDir | Out-Null
Write-Utf8 (Join-Path $stubDir 'ExampleQuest.psc') "ScriptName SkTr:Example:ExampleQuest extends Quest`r`n{Stub for records-generator.md H6 only.}`r`n`r`nFunction OnStage10()`r`nEndFunction`r`n`r`nFunction OnDone()`r`nEndFunction`r`n"

$targets = @('SkTr_HarnessCase.psc', 'SkTr_HarnessSmoke.psc', 'SkTr\Example\ExampleQuest.psc') +
    @(Get-ChildItem (Join-Path $src 'Fragments') -Recurse -Filter *.psc | ForEach-Object { $_.FullName.Substring($src.Length + 1) })
$rows = @(); $ok = $true
foreach ($rel in $targets) {
    $argl = "`"$rel`" -i=`"$src;$vanilla`" -o=`"$pex`" -f=`"$flg`""
    $r = Invoke-Timed $pc $argl 180 $src
    $outPex = Join-Path $pex ([IO.Path]::ChangeExtension($rel, '.pex'))
    $pass = ($r.Exit -eq 0) -and (Test-Path $outPex)
    if (-not $pass) { $ok = $false }
    $log = 'compile-' + ([IO.Path]::GetFileNameWithoutExtension($rel)) + '.txt'
    Write-Utf8 (Join-Path $ev $log) ("COMMAND=PapyrusCompiler.exe $argl`nEXIT=$($r.Exit)`n" + $r.Out + $r.Err)
    $hash = if (Test-Path $outPex) { (Get-FileHash $outPex -Algorithm SHA256).Hash.ToLower() } else { 'MISSING' }
    $rows += [ordered]@{ script = ($rel -replace '\\', '/'); exit = $r.Exit; pex = $hash; log = $log; pass = $pass }
}
$o = [ordered]@{ format = 'sktr-141.5-compile/1'; recorded_utc = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ');
    compiler = 'Stock Game\Tools\Papyrus Compiler\PapyrusCompiler.exe'; flags = 'Starfield_Papyrus_Flags.flg (Vanilla-Script-Sources)';
    release = $false; result = $(if ($ok) { 'PASS' } else { 'FAIL' }); scripts = $rows }
$json = ($o | ConvertTo-Json -Depth 5) + "`n"
Write-Utf8 (Join-Path $ev 'result.json') $json
foreach ($f in Get-ChildItem $ev -File) { $t = [IO.File]::ReadAllText($f.FullName).Replace($env:USERPROFILE, 'C:\Users\USER'); Write-Utf8 $f.FullName $t }
$rows | ForEach-Object { '{0}  exit={1}  {2}' -f $_.script, $_.exit, $(if ($_.pass) { 'PASS' } else { 'FAIL' }) }
if ($ok) { 'COMPILE 141.5 OK'; exit 0 } else { 'COMPILE 141.5 FAILED'; exit 1 }
