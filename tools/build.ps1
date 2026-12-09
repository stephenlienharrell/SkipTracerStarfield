<#
.SYNOPSIS
  build.ps1 - one-command build of Skip Tracer: Settled Systems for PC (MASTER-PLAN section 2.5, F-05, WP-007).
.DESCRIPTION
  Windows PowerShell 5.1. Runs on bor from a clean checkout (or from a tag, through a temporary git worktree):
    1. checks every binary input: the CK-saved SkipTracer.esm against plugin\harvest-manifest.json (the
       harvest tool's hashes, WP-037) and every asset under the asset root against assets\manifest.sha256
       (fails on a missing, changed or unlisted file; final audit TP-13);
    2. compiles every .psc under scripts\Source\ (SkTr\ and Fragments\) with the CK's PapyrusCompiler.exe and
       the flags file from the config, WITHOUT -release and -final (final audit P-01, P-03): the .pex that is
       tested is the .pex that ships. This script refuses to run when -Release or -Final is given, when any
       argument is -release or -final, or when the config asks for either;
    3. checks: the independent Node ESM header check (tools\build\esm-check.mjs), the SF1Edit report with the
       header gate (tools\pc\sktr_xedit.ps1 SkTr_Report.pas -Gate), the console-safety lint of scripts\Source\
       (tools\lint\console-safe.mjs) and the script closure against the committed SF1Edit text dump
       (tools\build\closure.mjs, plugin\dump\SkipTracer.esm\);
    4. stages the assets, lints the staging folders (BC-compressed DDS, banned file types), packs one BA2 per
       archive with Archive2.exe: "SkipTracer - Main.ba2" (scripts, meshes, sound) and, when there are
       textures, "SkipTracer - Textures.ba2"; voice goes in Main or in its own archive as the config says
       (WP-023 decides). The plugin file name is frozen as SkipTracer.esm (WP-039) and the archive names are
       built from it. Every Archive2 command line is written to logs\archive2-commands.txt;
    5. lints the package folder and writes the package manifest (SHA-256 of the ESM and each BA2) and the
       .pex hash list (P-01: compared with the last epoch's zip);
    6. with -Tag only: writes a deterministic zip for Nexus (the only release venue, D216) into
       <distDir>\<tag>\, once: if that zip exists the build stops (a tag is built once; later tests and the
       upload use the stored zip, TP-13), plus its SHA-256 and a changelog entry text for the orchestrator.
  Paths come from a config file (default <repo>\..\build.config.json, i.e. E:\SkipTracerDev\build.config.json,
  outside the repo so it is never committed; copied from tools\build.config.example.json and filled on bor
  from docs\toolchain.md). Node.js runs the checks (node on PATH, or the config's "node").
  Exit codes: 0 ok, 2 usage or config, 3 refused (-release/-final), 4 inputs, 5 compile, 6 checks,
  7 Archive2, 8 package lint, 9 zip.
.NOTES
  [Unverified, bor (WP-007 PC leaf)]: the PapyrusCompiler argument form (<script path relative to an import
  folder> -f= -i= -o=), the Archive2 options (-create= -root= -format= -compression=), the CK's tool and flags
  file paths. Each is a config value or one function below, so a correction is local.
.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1
.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1 -Tag m0-build-1
#>
[CmdletBinding(PositionalBinding = $false)]
param(
    [string]$Config = '',
    [string]$Tag = '',
    [switch]$SkipXEdit,
    [switch]$Release,
    [switch]$Final,
    [Parameter(ValueFromRemainingArguments = $true)][string[]]$Rest
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version 2.0

$Plugin = 'SkipTracer.esm'
$PluginStem = 'SkipTracer'
$RefusedFlag = '^[-/]+(release|final)$'

function Stop-Build([string]$Message, [int]$Code) {
    [Console]::Error.WriteLine('BUILD STOPPED: ' + $Message)
    exit $Code
}

# ---- refusal: one build, never -release or -final (P-01)
if ($Release -or $Final) { Stop-Build 'refused: -release and -final are never used (MASTER-PLAN 2.5 step 2, P-01)' 3 }
foreach ($r in @($Rest)) {
    if ($r -and ($r -match $RefusedFlag)) { Stop-Build ('refused argument ' + $r + ': -release and -final are never used (P-01)') 3 }
}
if (@($Rest | Where-Object { $_ }).Count -gt 0) { Stop-Build ('unknown argument(s): ' + (($Rest | Where-Object { $_ }) -join ' ')) 2 }

$Repo = Split-Path -Parent $PSScriptRoot
if (-not $Config) { $Config = Join-Path (Split-Path -Parent $Repo) 'build.config.json' }
if (-not (Test-Path -LiteralPath $Config)) { Stop-Build ('no config ' + $Config + ' (copy tools\build.config.example.json there and fill it from docs\toolchain.md)') 2 }
$cfg = Get-Content -LiteralPath $Config -Raw | ConvertFrom-Json

function Get-Cfg([string]$Name) {
    $p = $cfg.PSObject.Properties[$Name]
    if ($null -eq $p -or $null -eq $p.Value -or ([string]$p.Value) -eq '') { Stop-Build ('config has no value for "' + $Name + '"') 2 }
    return $p.Value
}

# optional list keys (may be empty); strict mode would throw on a missing property, so read through PSObject.
# A function returns an empty list as nothing: callers wrap the call in @() (also for .Count under strict mode).
function Get-CfgList([string]$Name) {
    $p = $cfg.PSObject.Properties[$Name]
    if ($null -eq $p -or $null -eq $p.Value) { return @() }
    return @($p.Value | Where-Object { $_ })
}

$CfgPlugin = Get-Cfg 'plugin'
if ($CfgPlugin -ne $Plugin) { Stop-Build ('config plugin is ' + $CfgPlugin + '; the file name is frozen as ' + $Plugin + ' (WP-039)') 2 }
$CompilerArgs = @(Get-CfgList 'compilerExtraArgs')
foreach ($a in $CompilerArgs) {
    if ([string]$a -match '(release|final)') { Stop-Build ('refused: compilerExtraArgs holds ' + $a + ' (P-01)') 3 }
}
$Archive2Extra = @(Get-CfgList 'archive2ExtraArgs')
$Node = Get-Cfg 'node'
$EsmSource = Get-Cfg 'esmSource'
$AssetRoot = Get-Cfg 'assetRoot'
$Compiler = Get-Cfg 'papyrusCompiler'
$FlagsFile = Get-Cfg 'papyrusFlags'
$VanillaSources = @(Get-CfgList 'vanillaSourceDirs')
$Archive2 = Get-Cfg 'archive2'
$WorkRoot = Get-Cfg 'workDir'
$DistRoot = Get-Cfg 'distDir'
$RefMaster = Get-Cfg 'referenceMediumMaster'
$VoiceArchive = Get-Cfg 'voiceArchive'
$Archives = Get-Cfg 'archives'
$XEditProfile = Get-Cfg 'xeditProfile'
$XEditCheck = [bool](Get-Cfg 'sf1editCheck')
foreach ($p in @($Compiler, $FlagsFile, $Archive2, $EsmSource, $RefMaster) + $VanillaSources) {
    if (-not (Test-Path -LiteralPath $p)) { Stop-Build ('config path not found: ' + $p) 2 }
}
if ($null -eq $Archives.PSObject.Properties['Main']) { Stop-Build 'config archives has no "Main" entry' 2 }
if ($null -eq $Archives.PSObject.Properties[$VoiceArchive]) { Stop-Build ('voiceArchive ' + $VoiceArchive + ' is not one of the config archives') 2 }

function Invoke-Native([string]$Exe, [string[]]$ArgList, [string]$Log) {
    $old = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    $out = & $Exe @ArgList 2>&1
    $code = $LASTEXITCODE
    $ErrorActionPreference = $old
    $text = ($out | ForEach-Object { [string]$_ }) -join "`r`n"
    if ($Log) { Add-Content -LiteralPath $Log -Value ($Exe + ' ' + ($ArgList -join ' ') + "`r`n" + $text + "`r`n") -Encoding ASCII }
    return @{ Code = $code; Text = $text }
}

function Invoke-Step([string]$Name, [string]$Exe, [string[]]$ArgList, [int]$FailCode) {
    Write-Host ('== ' + $Name)
    $r = Invoke-Native $Exe $ArgList $script:BuildLog
    Write-Host $r.Text
    if ($r.Code -ne 0) { Stop-Build ($Name + ' failed (exit ' + $r.Code + ')') $FailCode }
}

function Get-RelativeFiles([string]$Root, [string]$Filter) {
    if (-not (Test-Path -LiteralPath $Root)) { return @() }
    $full = (Resolve-Path -LiteralPath $Root).Path.TrimEnd('\')
    return @(Get-ChildItem -LiteralPath $full -Recurse -File -Filter $Filter | Sort-Object FullName | ForEach-Object { $_.FullName.Substring($full.Length + 1) })
}

function Reset-Folder([string]$Path) {
    if (Test-Path -LiteralPath $Path) { Remove-Item -LiteralPath $Path -Recurse -Force }
    New-Item -ItemType Directory -Path $Path -Force | Out-Null
}

# ---- source tree: the checkout itself, or a clean worktree of the tag
$null = Invoke-Native 'git' @('-C', $Repo, 'worktree', 'prune') ''
$Src = $Repo
$Worktree = ''
$Version = ''
$DistDir = ''
if ($Tag) {
    $tagCheck = Invoke-Native 'git' @('-C', $Repo, 'rev-parse', '--verify', '--quiet', ('refs/tags/' + $Tag)) ''
    if ($tagCheck.Code -ne 0) { Stop-Build ('no tag ' + $Tag) 2 }
    $DistDir = Join-Path $DistRoot $Tag
    $ZipPath = Join-Path $DistDir ($PluginStem + '-' + $Tag + '.zip')
    if (Test-Path -LiteralPath $ZipPath) { Stop-Build ($ZipPath + ' exists: a tag is built once; use the stored zip (TP-13)') 9 }
    $Version = $Tag
} else {
    $sha = Invoke-Native 'git' @('-C', $Repo, 'rev-parse', '--short', 'HEAD') ''
    $Version = 'dev-' + $sha.Text.Trim()
}

$Work = Join-Path $WorkRoot $Version
Reset-Folder $Work
$Logs = Join-Path $Work 'logs'
New-Item -ItemType Directory -Path $Logs -Force | Out-Null
$script:BuildLog = Join-Path $Logs 'build.log'
Write-Host ('Skip Tracer build ' + $Version + ' work=' + $Work)

try {
    if ($Tag) {
        $Worktree = Join-Path $Work 'src'
        $wt = Invoke-Native 'git' @('-C', $Repo, 'worktree', 'add', '--detach', $Worktree, $Tag) $script:BuildLog
        if ($wt.Code -ne 0) { Stop-Build ('git worktree for ' + $Tag + ' failed') 2 }
        $Src = $Worktree
    }
    $Stage = Join-Path $Work 'stage'
    $Package = Join-Path $Work 'package'
    $Out = Join-Path $Work 'out'
    Reset-Folder $Stage
    Reset-Folder $Package
    Reset-Folder $Out

    # 1. binary inputs
    Invoke-Step 'input hashes' $Node @((Join-Path $Src 'tools\build\verify-inputs.mjs'),
        '--manifest', (Join-Path $Src 'assets\manifest.sha256'), '--root', $AssetRoot,
        '--harvest', (Join-Path $Src 'plugin\harvest-manifest.json'), '--harvest-root', $EsmSource, '--only', $Plugin) 4
    Copy-Item -LiteralPath (Join-Path $EsmSource $Plugin) -Destination (Join-Path $Package $Plugin)

    # 2. compile, one script at a time, never -release or -final
    $SourceRoot = Join-Path $Src 'scripts\Source'
    $PexOut = Join-Path $Stage 'Main\Scripts'
    New-Item -ItemType Directory -Path $PexOut -Force | Out-Null
    $Imports = (@($SourceRoot) + $VanillaSources) -join ';'
    $Scripts = @(Get-RelativeFiles $SourceRoot '*.psc')
    if ($Scripts.Count -eq 0) { Stop-Build ('no .psc under ' + $SourceRoot) 5 }
    $CompileLog = Join-Path $Logs 'compile.log'
    Write-Host ('== compile ' + $Scripts.Count + ' script(s)')
    foreach ($s in $Scripts) {
        $compileArgs = @($s, ('-f=' + $FlagsFile), ('-i=' + $Imports), ('-o=' + $PexOut)) + $CompilerArgs
        foreach ($a in $compileArgs) { if ($a -match $RefusedFlag) { Stop-Build 'refused: a compile argument is -release or -final (P-01)' 3 } }
        Push-Location $SourceRoot
        try { $c = Invoke-Native $Compiler $compileArgs $CompileLog } finally { Pop-Location }
        if ($c.Code -ne 0) { Write-Host $c.Text; Stop-Build ('compile failed: ' + $s + ' (see ' + $CompileLog + ')') 5 }
    }

    # 3. checks
    Invoke-Step 'ESM header check (Node)' $Node @((Join-Path $Src 'tools\build\esm-check.mjs'), (Join-Path $Package $Plugin), '--reference', $RefMaster) 6
    if ((-not $SkipXEdit) -and $XEditCheck) {
        Invoke-Step 'SF1Edit report and header gate' 'powershell' @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File',
            (Join-Path $Src 'tools\pc\sktr_xedit.ps1'), 'SkTr_Report.pas', '-ProfileName', $XEditProfile, '-Short', '-Gate',
            '-Out', (Join-Path $Logs 'SkTr_Report.txt')) 6
    }
    Invoke-Step 'console-safety lint (scripts)' $Node @((Join-Path $Src 'tools\lint\console-safe.mjs'), '--scripts', $SourceRoot) 6
    Invoke-Step 'script closure' $Node @((Join-Path $Src 'tools\build\closure.mjs'), '--dump', (Join-Path $Src ('plugin\dump\' + $Plugin)),
        '--sources', $SourceRoot, '--pex', $PexOut) 6

    # 4. stage assets and pack
    foreach ($prop in $Archives.PSObject.Properties) {
        foreach ($folder in @($prop.Value.folders)) {
            $from = Join-Path $AssetRoot $folder
            if (-not (Test-Path -LiteralPath $from)) { continue }
            $to = Join-Path (Join-Path $Stage $prop.Name) $folder
            New-Item -ItemType Directory -Path (Split-Path -Parent $to) -Force | Out-Null
            Copy-Item -LiteralPath $from -Destination $to -Recurse -Force
        }
    }
    $VoiceFrom = Join-Path $Stage 'Main\Sound\Voice'
    if (($VoiceArchive -ne 'Main') -and (Test-Path -LiteralPath $VoiceFrom)) {
        $VoiceTo = Join-Path $Stage ($VoiceArchive + '\Sound\Voice')
        New-Item -ItemType Directory -Path (Split-Path -Parent $VoiceTo) -Force | Out-Null
        Move-Item -LiteralPath $VoiceFrom -Destination $VoiceTo
    }
    Invoke-Step 'console-safety lint (staging)' $Node @((Join-Path $Src 'tools\lint\console-safe.mjs'), '--stage', $Stage) 6
    $CommandLog = Join-Path $Logs 'archive2-commands.txt'
    foreach ($prop in $Archives.PSObject.Properties) {
        $root = Join-Path $Stage $prop.Name
        if (@(Get-RelativeFiles $root '*').Count -eq 0) { continue }
        $ba2 = Join-Path $Package ($PluginStem + ' - ' + $prop.Name + '.ba2')
        $packArgs = @($root, ('-create=' + $ba2), ('-root=' + $root), ('-format=' + $prop.Value.format), ('-compression=' + $prop.Value.compression)) + $Archive2Extra
        Add-Content -LiteralPath $CommandLog -Value ('"' + $Archive2 + '" ' + (($packArgs | ForEach-Object { '"' + $_ + '"' }) -join ' ')) -Encoding ASCII
        Invoke-Step ('Archive2 ' + $prop.Name) $Archive2 $packArgs 7
    }

    # 5. package lint and manifest
    Invoke-Step 'console-safety lint (package)' $Node @((Join-Path $Src 'tools\lint\console-safe.mjs'), '--package', $Package) 8
    $Manifest = Join-Path $Out ($PluginStem + '-' + $Version + '.sha256')
    Invoke-Step 'package manifest' $Node @((Join-Path $Src 'tools\build\manifest.mjs'), '--dir', $Package, '--out', $Manifest,
        '--pex', $PexOut, '--pex-out', (Join-Path $Out ($PluginStem + '-' + $Version + '-pex.sha256'))) 8

    # 6. zip, from a tag only, once
    if ($Tag) {
        New-Item -ItemType Directory -Path $DistDir -Force | Out-Null
        Invoke-Step 'zip' $Node @((Join-Path $Src 'tools\build\zip.mjs'), '--dir', $Package, '--out', $ZipPath, '--refuse-existing') 9
        $zipHash = (Get-FileHash -LiteralPath $ZipPath -Algorithm SHA256).Hash.ToLowerInvariant()
        Set-Content -LiteralPath ($ZipPath + '.sha256') -Value ($zipHash + '  ' + (Split-Path -Leaf $ZipPath)) -Encoding ASCII
        Copy-Item -LiteralPath $Manifest -Destination $DistDir
        Copy-Item -LiteralPath (Join-Path $Out ($PluginStem + '-' + $Version + '-pex.sha256')) -Destination $DistDir
        $entry = @('## ' + $Tag, '', '- zip: ' + (Split-Path -Leaf $ZipPath) + ' sha256 ' + $zipHash,
            '- plugin: ' + $Plugin + ', ' + $Scripts.Count + ' script(s) compiled with the one compiler setting of section 2.5 (P-01)',
            '- built: ' + (Get-Date -Format 'yyyy-MM-dd') + ' by tools\build.ps1 (orchestrator merges this into CHANGELOG.md)')
        Set-Content -LiteralPath (Join-Path $DistDir 'changelog-entry.md') -Value $entry -Encoding ASCII
        Write-Host ('BUILD OK ' + $Tag + ' zip=' + $ZipPath + ' sha256=' + $zipHash)
    } else {
        Write-Host ('BUILD OK ' + $Version + ' (dev build: no zip; zips come from a tag) package=' + $Package)
    }
} finally {
    if ($Worktree -and (Test-Path -LiteralPath $Worktree)) {
        $null = Invoke-Native 'git' @('-C', $Repo, 'worktree', 'remove', '--force', $Worktree) ''
    }
    Write-Host ('work folder (kept for evidence): ' + $Work)
}
exit 0
