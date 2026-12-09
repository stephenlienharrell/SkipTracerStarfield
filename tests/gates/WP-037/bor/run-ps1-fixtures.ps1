<#
.SYNOPSIS
  run-ps1-fixtures.ps1 - run the two PowerShell wrappers of tools\pc on the WP-037 fixtures, on bor
  (Windows PowerShell 5.1). Handoff from leaf-wp-037.1: pwsh was not available in the cloud container, so
  gate G8 there is a static check; this script is the run-time half. It is NOT a gate of leaf-wp-037.1.
.DESCRIPTION
  Works only in a temp folder under $env:TEMP (never under E:\SkipTracerDev\MO2 or any modlist folder).
  Needs the repo venv (E:\SkipTracerDev\repo\.venv\Scripts\python.exe), which the wrappers use themselves.
  Checks, by exit code and by the files left behind:
    1. sktr_xedit.ps1 with the fake SF1Edit and an empty overwrite: exit 0, report copied to -Out.
    2. sktr_xedit.ps1 when the fake SF1Edit leaves a plugin in overwrite: exit 3, the file is still there.
    3. sktr_xedit.ps1 with a failing header report and -Gate: exit 8.
    4. sktr_ck_harvest.ps1 on the clean harvest fixture: exit 0, overwrite empty, manifest written.
    5. sktr_ck_harvest.ps1 with one unknown file: exit 5, nothing moved.
  Prints PS1 FIXTURES OK when all five hold; otherwise lists what failed and exits 1.
.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File tests\gates\WP-037\bor\run-ps1-fixtures.ps1
#>
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..')).Path
$fix = Join-Path $repo 'tests\gates\WP-037\fixtures'
$xeditPs1 = Join-Path $repo 'tools\pc\sktr_xedit.ps1'
$harvestPs1 = Join-Path $repo 'tools\pc\sktr_ck_harvest.ps1'
$failures = New-Object System.Collections.ArrayList

function New-TempDir {
    $d = Join-Path $env:TEMP ('sktr-ps1-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $d | Out-Null
    return $d
}

function Write-Fixture([string]$Path, [string]$Text) {
    $parent = Split-Path -Parent $Path
    if (-not (Test-Path -LiteralPath $parent)) { New-Item -ItemType Directory -Path $parent -Force | Out-Null }
    [System.IO.File]::WriteAllText($Path, $Text, (New-Object System.Text.UTF8Encoding($false)))
}

function Get-FileCount([string]$Dir) {
    if (-not (Test-Path -LiteralPath $Dir)) { return 0 }
    return @(Get-ChildItem -LiteralPath $Dir -Recurse -File).Count
}

function Check([bool]$Ok, [string]$Message) {
    if (-not $Ok) { [void]$failures.Add($Message) }
}

function New-XeditLayout {
    $d = New-TempDir
    $tools = Join-Path $d 'Tools\SF1Edit'
    New-Item -ItemType Directory -Path $tools -Force | Out-Null
    Copy-Item -LiteralPath (Join-Path $fix 'xedit\fake_sf1edit.py') -Destination (Join-Path $tools 'fake_sf1edit.py')
    New-Item -ItemType Directory -Path (Join-Path $d 'overwrite') | Out-Null
    New-Item -ItemType Directory -Path (Join-Path $d 'Data') | Out-Null
    Write-Fixture (Join-Path $d 'plugins.txt') "*Starfield.esm`r`n"
    return $d
}

function Invoke-Xedit([string]$D, [switch]$Gate) {
    $fake = Join-Path $D 'Tools\SF1Edit\fake_sf1edit.py'
    $out = Join-Path $D 'out\r.txt'
    if ($Gate) {
        & $xeditPs1 SkTr_Report.pas -Launch direct -SF1Edit $fake -Out $out -Timeout 60 -Gate -- --overwrite (Join-Path $D 'overwrite') --data (Join-Path $D 'Data') --plugins (Join-Path $D 'plugins.txt') --work (Join-Path $D 'work')
    } else {
        & $xeditPs1 SkTr_Report.pas -Launch direct -SF1Edit $fake -Out $out -Timeout 60 -- --overwrite (Join-Path $D 'overwrite') --data (Join-Path $D 'Data') --plugins (Join-Path $D 'plugins.txt') --work (Join-Path $D 'work')
    }
    return $LASTEXITCODE
}

# 1. clean xEdit run
$d = New-XeditLayout
try {
    $code = Invoke-Xedit $d -Gate
    Check ($code -eq 0) ("1. clean xEdit run: exit " + $code + ", want 0")
    Check (Test-Path -LiteralPath (Join-Path $d 'out\r.txt')) '1. report not copied to -Out'
} finally { Remove-Item -LiteralPath $d -Recurse -Force }

# 2. a plugin left in overwrite
$d = New-XeditLayout
try {
    $env:FAKE_XEDIT_OVERWRITE = Join-Path $d 'overwrite'
    $code = Invoke-Xedit $d
    Check ($code -eq 3) ("2. overwrite left dirty: exit " + $code + ", want 3")
    Check (Test-Path -LiteralPath (Join-Path $d 'overwrite\SkipTracer.esm')) '2. the leftover plugin was deleted'
} finally {
    Remove-Item Env:\FAKE_XEDIT_OVERWRITE -ErrorAction SilentlyContinue
    Remove-Item -LiteralPath $d -Recurse -Force
}

# 3. failing header gate
$d = New-XeditLayout
try {
    $env:FAKE_XEDIT_REPORT = Join-Path $fix 'xedit\bad-report.txt'
    $code = Invoke-Xedit $d -Gate
    Check ($code -eq 8) ("3. failing header gate: exit " + $code + ", want 8")
} finally {
    Remove-Item Env:\FAKE_XEDIT_REPORT -ErrorAction SilentlyContinue
    Remove-Item -LiteralPath $d -Recurse -Force
}

function New-HarvestLayout([bool]$WithUnknown) {
    $d = New-TempDir
    $spec = Get-Content -LiteralPath (Join-Path $fix 'harvest\clean.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    foreach ($p in $spec.overwrite.PSObject.Properties) { Write-Fixture (Join-Path (Join-Path $d 'overwrite') $p.Name) ([string]$p.Value) }
    foreach ($p in $spec.work.PSObject.Properties) { Write-Fixture (Join-Path (Join-Path $d 'mods\SkipTracer-work') $p.Name) ([string]$p.Value) }
    if ($WithUnknown) {
        $u = Get-Content -LiteralPath (Join-Path $fix 'harvest\unknown.json') -Raw -Encoding UTF8 | ConvertFrom-Json
        Write-Fixture (Join-Path (Join-Path $d 'overwrite') $u.unknownFile) ([string]$u.unknownContent)
    }
    New-Item -ItemType Directory -Path (Join-Path $d 'repo') | Out-Null
    return $d
}

function Invoke-Harvest([string]$D) {
    & $harvestPs1 -SkipDump -HeaderReport (Join-Path $fix 'xedit\good-report.txt') -- --overwrite (Join-Path $D 'overwrite') --mods (Join-Path $D 'mods') --repo (Join-Path $D 'repo')
    return $LASTEXITCODE
}

# 4. clean harvest
$d = New-HarvestLayout $false
try {
    $code = Invoke-Harvest $d
    Check ($code -eq 0) ("4. clean harvest: exit " + $code + ", want 0")
    Check ((Get-FileCount (Join-Path $d 'overwrite')) -eq 0) '4. overwrite not empty after the harvest'
    Check (Test-Path -LiteralPath (Join-Path $d 'repo\plugin\harvest-manifest.json')) '4. no manifest'
} finally { Remove-Item -LiteralPath $d -Recurse -Force }

# 5. unknown path stops everything
$d = New-HarvestLayout $true
try {
    $before = Get-FileCount (Join-Path $d 'overwrite')
    $code = Invoke-Harvest $d
    Check ($code -eq 5) ("5. unknown path: exit " + $code + ", want 5")
    Check ((Get-FileCount (Join-Path $d 'overwrite')) -eq $before) '5. files were moved out of overwrite'
    Check ((Get-FileCount (Join-Path $d 'repo')) -eq 0) '5. the repo was written'
} finally { Remove-Item -LiteralPath $d -Recurse -Force }

if ($failures.Count -gt 0) {
    foreach ($f in $failures) { [Console]::Error.WriteLine('FAIL: ' + $f) }
    exit 1
}
Write-Output 'PS1 FIXTURES OK'
exit 0
