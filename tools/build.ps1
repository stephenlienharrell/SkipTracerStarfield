<#
.SYNOPSIS
  build.ps1 - one-command build of Skip Tracer: Settled Systems for PC (MASTER-PLAN section 2.5, F-05, WP-007).
.DESCRIPTION
  Windows PowerShell 5.1 (also runs under PowerShell 7, which the cloud test uses with fake tools). Runs on bor
  from a clean checkout, or from a tag through a temporary git worktree. The chain is generator -> PapyrusCompiler
  -> checks -> Archive2 -> package checks -> zip (section 2.5, WP-141 plan edits):
    1. the plugin: with esmFrom "generator" (default) tools\records\sktr_records.py builds SkipTracer.esm from
       plugin\records with the frozen FormID lock (with navmeshFrom/navmeshBlock set, the build carries the cells'
       Creation Kit navmeshes from that CK-saved copy of the work .esp: --navmesh-from/--navmesh-block, WP-006 b21;
       without them, while the lock reserves navmesh FormIDs, a NAVMESH NOTE says the plugin is built without them);
       with esmFrom "folder" it is taken from esmSource (navmeshFrom must then be empty). Either way its
       SHA-256 must equal plugin\harvest-manifest.json (written by tools\gates\wp-004\record-esm.mjs for the
       generator-built plugin, PE-6), and every asset under assetRoot must match assets\manifest.sha256 (missing,
       changed or unlisted files stop the build; final audit TP-13);
    2. compiles every .psc under scripts\Source\ (SkTr\ and Fragments\) with the CK's PapyrusCompiler.exe, one
       script per call, WITHOUT the two optimising flags of P-01 (section 2.5 step 2): the .pex that is tested is
       the .pex that ships, and SkTr:Log's Debug.Trace calls stay in (docs\parts\WP-005\compile-flags.md measured
       that the optimised compile drops every Skip Tracer log line). This script refuses to run when -Release or
       -Final is given, when any argument is one of them, or when the config asks for either;
    3. checks: the independent Node ESM header check per plugin (tools\build\esm-check.mjs, masters exactly as
       packaging\archive2-manifest.json lists them); the SF1Edit report with the header gate
       (tools\pc\sktr_xedit.ps1 SkTr_Report.pas -Gate; it opens an SF1Edit window, so -SkipXEdit leaves it out
       while Stephen uses the PC) and the section 2.5 report-line check (tools\build\report-line.mjs); the
       console-safety lint of all of scripts\Source; the script closure from the committed SF1Edit dump and the
       generator plan; the release gate for debug records (tools\build\debug-gate.mjs, section 2.6, TP-35);
    4. stages the assets per packaging\archive2-manifest.json (the committed Archive2 manifest for PC: archives,
       their format, compression and folders, the voice archive WP-023 picks), lints the staging folders, runs the
       FaceGen and voice closures (section 2.5 step 4c), packs one BA2 per archive with Archive2.exe and reads each
       archive back (tools\build\ba2-verify.mjs): its type and name table must equal the staged files; the file
       list is kept as "<archive>.files.txt". Every Archive2 command line goes to logs\archive2-commands.txt;
    5. lints the package folder and writes the package manifest (SHA-256 of each plugin and BA2) and the .pex hash
       list (P-01: tools\build\pex-compare.mjs compares it with the last epoch's zip);
    6. with -Tag only: writes a deterministic zip for Nexus (the only release venue, D216) into <distDir>\<tag>\,
       once: if that zip exists the build stops (a tag is built once; later tests and the upload use the stored
       zip, TP-13), plus its SHA-256, the manifests, the Archive2 file lists, build-summary.json and a changelog
       entry text for the orchestrator.
  Paths come from a config file (default <repo>\..\build.config.json, i.e. E:\SkipTracerDev\build.config.json,
  outside the repo so it is never committed; copied from tools\build.config.example.json and filled on bor from
  docs\toolchain.md). Node.js runs the checks; the venv Python runs the generator (never a bare python3).
  Exit codes: 0 ok, 2 usage or config, 3 refused (optimising compile flags), 4 inputs (generator, hashes),
  5 compile, 6 checks, 7 Archive2 or archive read-back, 8 package lint, 9 zip (incl. a tag built before).
.NOTES
  The PapyrusCompiler argument form and the Archive2 options were proven on bor by WP-004 C2 and WP-005 C2
  (build.ps1 -SkipXEdit, BUILD OK). Paths are joined with the platform separator (function J), so the same
  script runs on Windows and, for the cloud test, on Linux.
.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1 -SkipXEdit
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
$Sep = [string][IO.Path]::DirectorySeparatorChar

function Stop-Build([string]$Message, [int]$Code) {
    [Console]::Error.WriteLine('BUILD STOPPED: ' + $Message)
    exit $Code
}

# Join a base path and a relative path written with / or \, using this platform's separator.
function J([string]$Base, [string]$Rel) {
    return [IO.Path]::Combine($Base, ($Rel -replace '[\\/]', $Sep))
}

# ---- refusal: one build, never the optimising compile flags (P-01)
if ($Release -or $Final) { Stop-Build 'refused: -release and -final are never used (MASTER-PLAN 2.5 step 2, P-01)' 3 }
foreach ($r in @($Rest)) {
    if ($r -and ($r -match $RefusedFlag)) { Stop-Build ('refused argument ' + $r + ': -release and -final are never used (P-01)') 3 }
}
if (@($Rest | Where-Object { $_ }).Count -gt 0) { Stop-Build ('unknown argument(s): ' + (($Rest | Where-Object { $_ }) -join ' ')) 2 }

$Repo = Split-Path -Parent $PSScriptRoot
if (-not $Config) { $Config = J (Split-Path -Parent $Repo) 'build.config.json' }
if (-not (Test-Path -LiteralPath $Config)) { Stop-Build ('no config ' + $Config + ' (copy tools\build.config.example.json there and fill it from docs\toolchain.md)') 2 }
$cfg = Get-Content -LiteralPath $Config -Raw | ConvertFrom-Json

function Get-Cfg([string]$Name) {
    $p = $cfg.PSObject.Properties[$Name]
    if ($null -eq $p -or $null -eq $p.Value -or ([string]$p.Value) -eq '') { Stop-Build ('config has no value for "' + $Name + '"') 2 }
    return $p.Value
}

# optional keys; strict mode would throw on a missing property, so read through PSObject.
function Get-CfgOpt([string]$Name, [string]$Default) {
    $p = $cfg.PSObject.Properties[$Name]
    if ($null -eq $p -or $null -eq $p.Value -or ([string]$p.Value) -eq '') { return $Default }
    return [string]$p.Value
}

# optional list keys (may be empty). A function returns an empty list as nothing: callers wrap the call in @().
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
foreach ($old in @('archives', 'voiceArchive')) {
    if ($null -ne $cfg.PSObject.Properties[$old]) { Write-Host ('config: key "' + $old + '" is obsolete and ignored (the archive layout is packaging\archive2-manifest.json)') }
}
$Archive2Extra = @(Get-CfgList 'archive2ExtraArgs')
$Node = Get-Cfg 'node'
$Python = Get-Cfg 'python'
$EsmFrom = Get-CfgOpt 'esmFrom' 'generator'
if (($EsmFrom -ne 'generator') -and ($EsmFrom -ne 'folder')) { Stop-Build ('config esmFrom is "' + $EsmFrom + '"; use "generator" or "folder"') 2 }
$EsmSource = Get-Cfg 'esmSource'
$AssetRoot = Get-Cfg 'assetRoot'
$Compiler = Get-Cfg 'papyrusCompiler'
$FlagsFile = Get-Cfg 'papyrusFlags'
$VanillaSources = @(Get-CfgList 'vanillaSourceDirs')
$Archive2 = Get-Cfg 'archive2'
$WorkRoot = Get-Cfg 'workDir'
$DistRoot = Get-Cfg 'distDir'
$RefMaster = Get-Cfg 'referenceMediumMaster'
$XEditProfile = Get-Cfg 'xeditProfile'
$XEditCheck = [bool](Get-Cfg 'sf1editCheck')
$HarvestOverride = Get-CfgOpt 'harvestManifest' ''
# the cells' CK navmeshes (WP-006 b21): a CK-saved copy of the work .esp (absolute, or relative to the repo) and the
# FormID block the carried navmeshes must lie in; generator builds only
$NavmeshFrom = Get-CfgOpt 'navmeshFrom' ''
$NavmeshBlock = Get-CfgOpt 'navmeshBlock' ''
if ($NavmeshFrom) {
    if ($EsmFrom -ne 'generator') { Stop-Build ('config navmeshFrom is set but esmFrom is "' + $EsmFrom + '": the navmesh is carried by the generator build only (esmFrom "folder" takes the plugin from esmSource as it is)') 2 }
    if (-not $NavmeshBlock) { Stop-Build 'config navmeshFrom needs navmeshBlock (the FormID block of the cells, e.g. WP-006)' 2 }
    if (-not [IO.Path]::IsPathRooted($NavmeshFrom)) { $NavmeshFrom = J $Repo $NavmeshFrom }
    if (-not (Test-Path -LiteralPath $NavmeshFrom)) { Stop-Build ('config path not found: ' + $NavmeshFrom + ' (navmeshFrom: the CK-saved copy of the work .esp)') 2 }
}
foreach ($p in @($Compiler, $FlagsFile, $Archive2, $RefMaster, $Python) + $VanillaSources) {
    if (-not (Test-Path -LiteralPath $p)) { Stop-Build ('config path not found: ' + $p) 2 }
}
if (($EsmFrom -eq 'folder') -and (-not (Test-Path -LiteralPath $EsmSource))) { Stop-Build ('config path not found: ' + $EsmSource) 2 }
# the PowerShell that runs this script (powershell.exe on bor) also runs the SF1Edit wrapper
$PsExe = (Get-Process -Id $PID).Path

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
    return $r.Text
}

function Get-RelativeFiles([string]$Root, [string]$Filter) {
    if (-not (Test-Path -LiteralPath $Root)) { return @() }
    $full = (Resolve-Path -LiteralPath $Root).Path.TrimEnd('\', '/')
    return @(Get-ChildItem -LiteralPath $full -Recurse -File -Filter $Filter | Sort-Object FullName | ForEach-Object { $_.FullName.Substring($full.Length + 1) })
}

function Reset-Folder([string]$Path) {
    if (Test-Path -LiteralPath $Path) { Remove-Item -LiteralPath $Path -Recurse -Force }
    New-Item -ItemType Directory -Path $Path -Force | Out-Null
}

function Get-Sha256([string]$Path) {
    return (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant()
}

# ---- source tree: the checkout itself, or a clean worktree of the tag
$null = Invoke-Native 'git' @('-C', $Repo, 'worktree', 'prune') ''
$Src = $Repo
$Worktree = ''
$Version = ''
$DistDir = ''
$ZipPath = ''
$sha = Invoke-Native 'git' @('-C', $Repo, 'rev-parse', 'HEAD') ''
$Commit = $sha.Text.Trim()
if ($Tag) {
    $tagCheck = Invoke-Native 'git' @('-C', $Repo, 'rev-parse', '--verify', '--quiet', ('refs/tags/' + $Tag)) ''
    if ($tagCheck.Code -ne 0) { Stop-Build ('no tag ' + $Tag) 2 }
    $DistDir = J $DistRoot $Tag
    $ZipPath = J $DistDir ($PluginStem + '-' + $Tag + '.zip')
    if (Test-Path -LiteralPath $ZipPath) { Stop-Build ($ZipPath + ' exists: a tag is built once; use the stored zip (TP-13)') 9 }
    $Version = $Tag
    $Commit = (Invoke-Native 'git' @('-C', $Repo, 'rev-list', '-n', '1', $Tag) '').Text.Trim()
} else {
    $Version = 'dev-' + $Commit.Substring(0, 7)
    $dirty = Invoke-Native 'git' @('-C', $Repo, 'status', '--porcelain', '--untracked-files=no') ''
    if ($dirty.Text.Trim()) { $Version = $Version + '-dirty' }
}

$Work = J $WorkRoot $Version
Reset-Folder $Work
$Logs = J $Work 'logs'
New-Item -ItemType Directory -Path $Logs -Force | Out-Null
$script:BuildLog = J $Logs 'build.log'
Write-Host ('Skip Tracer build ' + $Version + ' commit=' + $Commit + ' esmFrom=' + $EsmFrom + ' work=' + $Work)

try {
    if ($Tag) {
        $Worktree = J $Work 'src'
        $wt = Invoke-Native 'git' @('-C', $Repo, 'worktree', 'add', '--detach', $Worktree, $Tag) $script:BuildLog
        if ($wt.Code -ne 0) { Stop-Build ('git worktree for ' + $Tag + ' failed') 2 }
        $Src = $Worktree
    }
    $Stage = J $Work 'stage'
    $Package = J $Work 'package'
    $Out = J $Work 'out'
    $RecOut = J $Work 'records'
    Reset-Folder $Stage
    Reset-Folder $Package
    Reset-Folder $Out
    Reset-Folder $RecOut

    # the committed Archive2 manifest for PC (archives, plugins and their masters), from the tree being built
    $PackFile = J $Src 'packaging/archive2-manifest.json'
    if (-not (Test-Path -LiteralPath $PackFile)) { Stop-Build ('no ' + $PackFile) 2 }
    $Pack = Get-Content -LiteralPath $PackFile -Raw | ConvertFrom-Json
    $PluginNames = @($Pack.plugins.PSObject.Properties | ForEach-Object { $_.Name })
    if ($PluginNames.Count -lt 1 -or $PluginNames[0] -ne $Plugin) { Stop-Build ('packaging manifest must list ' + $Plugin + ' first') 2 }
    $MediumMasters = (@($Pack.mediumMasters) -join ',')
    $ArchiveNames = @($Pack.archives.PSObject.Properties | ForEach-Object { $_.Name })
    if ($ArchiveNames -notcontains 'Main') { Stop-Build 'packaging manifest archives has no "Main" entry' 2 }
    $VoiceArchive = [string]$Pack.voiceArchive
    if ($ArchiveNames -notcontains $VoiceArchive) { Stop-Build ('voiceArchive ' + $VoiceArchive + ' is not one of the packaging manifest archives') 2 }
    if (@($Pack.archives.Main.folders) -notcontains 'Scripts') { Stop-Build 'the Main archive must hold the Scripts folder' 2 }

    # 1. the plugin and the binary inputs
    $Records = J $Src 'tools/records/sktr_records.py'
    $Plan = J $RecOut 'plan.json'
    if ($EsmFrom -eq 'generator') {
        $NavArgs = @()
        if ($NavmeshFrom) {
            $NavArgs = @('--navmesh-from', $NavmeshFrom, '--navmesh-block', $NavmeshBlock)
            Write-Host ('NAVMESH carried from ' + $NavmeshFrom + ' block=' + $NavmeshBlock)
        } else {
            $LockFile = J $Src 'plugin/records/formids.lock.json'
            $navIds = @()
            if (Test-Path -LiteralPath $LockFile) {
                $lockJson = Get-Content -LiteralPath $LockFile -Raw | ConvertFrom-Json
                $res = $lockJson.PSObject.Properties['reserved']
                if ($null -ne $res -and $null -ne $res.Value) {
                    $navIds = @($res.Value.PSObject.Properties | Where-Object { ([string]$_.Value) -like 'NavigationMesh of *' } | ForEach-Object { $_.Name })
                }
            }
            if ($navIds.Count -gt 0) {
                Write-Host ('NAVMESH NOTE: the lock reserves navmesh FormID(s) ' + ($navIds -join ',') + ' but navmeshFrom is empty, so this plugin is built without the CK navmesh and its hash will not match a harvest manifest recorded from the navmesh build; set navmeshFrom and navmeshBlock (docs\parts\WP-006\b21-fixes.md) or use esmFrom folder')
            }
        }
        $null = Invoke-Step 'generator (records as code, frozen lock)' $Python @($Records, 'build', '--frozen', '--out', $RecOut; $NavArgs) 4
        $EsmDir = $RecOut
    } else {
        $null = Invoke-Step 'generator plan (frozen lock; input of the closure and the debug records gate)' $Python @($Records, 'plan', '--frozen', '--no-lock-write', '--out', $Plan) 4
        $EsmDir = $EsmSource
    }
    $Harvest = J $Src 'plugin/harvest-manifest.json'
    if ($HarvestOverride) { $Harvest = $HarvestOverride }
    $inputArgs = @((J $Src 'tools/build/verify-inputs.mjs'), '--manifest', (J $Src 'assets/manifest.sha256'), '--root', $AssetRoot,
        '--harvest', $Harvest, '--harvest-root', $EsmDir)
    foreach ($pn in $PluginNames) { $inputArgs += @('--only', $pn) }
    $null = Invoke-Step 'input hashes' $Node $inputArgs 4
    $PluginHashes = @{}
    foreach ($pn in $PluginNames) {
        Copy-Item -LiteralPath (J $EsmDir $pn) -Destination (J $Package $pn)
        $PluginHashes[$pn] = Get-Sha256 (J $Package $pn)
        Write-Host ('plugin ' + $pn + ' sha256=' + $PluginHashes[$pn] + ' from=' + $EsmFrom)
    }

    # 2. compile, one script at a time, never with the optimising flags
    $SourceRoot = J $Src 'scripts/Source'
    $PexOut = J $Stage 'Main/Scripts'
    New-Item -ItemType Directory -Path $PexOut -Force | Out-Null
    $Imports = (@($SourceRoot) + $VanillaSources) -join ';'
    $Scripts = @(Get-RelativeFiles $SourceRoot '*.psc')
    if ($Scripts.Count -eq 0) { Stop-Build ('no .psc under ' + $SourceRoot) 5 }
    $CompileLog = J $Logs 'compile.log'
    Write-Host ('== compile ' + $Scripts.Count + ' script(s)')
    foreach ($s in $Scripts) {
        $compileArgs = @($s, ('-f=' + $FlagsFile), ('-i=' + $Imports), ('-o=' + $PexOut)) + $CompilerArgs
        foreach ($a in $compileArgs) { if ($a -match $RefusedFlag) { Stop-Build 'refused: a compile argument is -release or -final (P-01)' 3 } }
        Push-Location $SourceRoot
        try { $c = Invoke-Native $Compiler $compileArgs $CompileLog } finally { Pop-Location }
        if ($c.Code -ne 0) { Write-Host $c.Text; Stop-Build ('compile failed: ' + $s + ' (see ' + $CompileLog + ')') 5 }
    }

    # 3. checks
    foreach ($pn in $PluginNames) {
        $masters = (@($Pack.plugins.$pn) -join ',')
        $null = Invoke-Step ('ESM header check (Node) ' + $pn) $Node @((J $Src 'tools/build/esm-check.mjs'), (J $Package $pn), '--masters', $masters,
            '--medium', $MediumMasters, '--reference', $RefMaster) 6
    }
    if ((-not $SkipXEdit) -and $XEditCheck) {
        if (-not (Test-Path -LiteralPath $EsmSource)) { Stop-Build ('config path not found: ' + $EsmSource) 2 }
        foreach ($pn in $PluginNames) {
            $modCopy = J $EsmSource $pn
            if ((-not (Test-Path -LiteralPath $modCopy)) -or ((Get-Sha256 $modCopy) -ne $PluginHashes[$pn])) {
                Copy-Item -LiteralPath (J $Package $pn) -Destination $modCopy -Force
                Write-Host ('synced ' + $pn + ' into ' + $EsmSource + ' so SF1Edit reads the plugin being built')
            }
        }
        $XReport = J $Logs 'SkTr_Report.txt'
        # The config's venv Python runs the worktree's sktr_xedit.py: sktr_xedit.ps1 looks for .venv inside the
        # checkout it sits in, and a tag build's worktree has none (bor 2026-12-10, build-tag.txt exit 2).
        $null = Invoke-Step 'SF1Edit report and header gate' $Python @((J $Src 'tools/pc/sktr_xedit.py'), 'run',
            'SkTr_Report.pas', '--profile', $XEditProfile, '--timeout', '900', '--launch', 'mo2', '--short', '--gate',
            '--out', $XReport) 6
        $lineArgs = @((J $Src 'tools/build/report-line.mjs'), $XReport)
        foreach ($pn in $PluginNames) { $lineArgs += @('--file', $pn, '--masters', (@($Pack.plugins.$pn) -join ',')) }
        $null = Invoke-Step 'SF1Edit report line (section 2.5)' $Node $lineArgs 6
    } else {
        Write-Host '== SF1Edit report: not run in this build (-SkipXEdit or sf1editCheck false); the tag build runs it'
    }
    $Dump = J $Src ('plugin/dump/' + $Plugin)
    $null = Invoke-Step 'console-safety lint (scripts)' $Node @((J $Src 'tools/lint/console-safe.mjs'), '--scripts', $SourceRoot) 6
    $null = Invoke-Step 'script closure' $Node @((J $Src 'tools/build/closure.mjs'), '--dump', $Dump, '--plan', $Plan,
        '--sources', $SourceRoot, '--pex', $PexOut) 6
    $null = Invoke-Step 'debug records gate (section 2.6, TP-35)' $Node @((J $Src 'tools/build/debug-gate.mjs'), '--plan', $Plan, '--dump', $Dump,
        '--sources', $SourceRoot) 6

    # 4. stage assets, closures, pack and read back
    foreach ($an in $ArchiveNames) {
        foreach ($folder in @($Pack.archives.$an.folders)) {
            $from = J $AssetRoot $folder
            if (-not (Test-Path -LiteralPath $from)) { continue }
            $to = J (J $Stage $an) $folder
            New-Item -ItemType Directory -Path (Split-Path -Parent $to) -Force | Out-Null
            Copy-Item -LiteralPath $from -Destination $to -Recurse -Force
        }
    }
    $VoiceFrom = J $Stage 'Main/Sound/Voice'
    if (($VoiceArchive -ne 'Main') -and (Test-Path -LiteralPath $VoiceFrom)) {
        $VoiceTo = J $Stage ($VoiceArchive + '/Sound/Voice')
        New-Item -ItemType Directory -Path (Split-Path -Parent $VoiceTo) -Force | Out-Null
        Move-Item -LiteralPath $VoiceFrom -Destination $VoiceTo
    }
    $null = Invoke-Step 'console-safety lint (staging)' $Node @((J $Src 'tools/lint/console-safe.mjs'), '--stage', $Stage) 6
    $null = Invoke-Step 'FaceGen and voice closures' $Node @((J $Src 'tools/build/closure.mjs'), '--assets', '--dump', $Dump, '--stage', $Stage,
        '--pack', $PackFile) 6
    $CommandLog = J $Logs 'archive2-commands.txt'
    $ArchiveCounts = @{}
    foreach ($an in $ArchiveNames) {
        $root = J $Stage $an
        if (@(Get-RelativeFiles $root '*').Count -eq 0) { continue }
        $spec = $Pack.archives.$an
        $ba2 = J $Package ($PluginStem + ' - ' + $an + '.ba2')
        $packArgs = @($root, ('-create=' + $ba2), ('-root=' + $root), ('-format=' + $spec.format), ('-compression=' + $spec.compression)) + $Archive2Extra
        Add-Content -LiteralPath $CommandLog -Value ('"' + $Archive2 + '" ' + (($packArgs | ForEach-Object { '"' + $_ + '"' }) -join ' ')) -Encoding ASCII
        $null = Invoke-Step ('Archive2 ' + $an) $Archive2 $packArgs 7
        $listOut = J $Out ($PluginStem + ' - ' + $an + '.ba2.files.txt')
        $verify = Invoke-Step ('archive read-back ' + $an) $Node @((J $Src 'tools/build/ba2-verify.mjs'), '--ba2', $ba2, '--stage', $root,
            '--format', $spec.format, '--list-out', $listOut) 7
        $ArchiveCounts[$an] = @(Get-RelativeFiles $root '*').Count
    }

    # 5. package lint and manifest
    $null = Invoke-Step 'console-safety lint (package)' $Node @((J $Src 'tools/lint/console-safe.mjs'), '--package', $Package, '--pack', $PackFile) 8
    $Manifest = J $Out ($PluginStem + '-' + $Version + '.sha256')
    $PexList = J $Out ($PluginStem + '-' + $Version + '-pex.sha256')
    $null = Invoke-Step 'package manifest' $Node @((J $Src 'tools/build/manifest.mjs'), '--dir', $Package, '--out', $Manifest,
        '--pex', $PexOut, '--pex-out', $PexList) 8

    $summary = [ordered]@{
        format = 'sktr-build-summary/1'; version = $Version; tag = $Tag; commit = $Commit; esmFrom = $EsmFrom
        plugins = $PluginHashes; scripts = $Scripts.Count; archives = $ArchiveCounts; sf1edit = [bool]((-not $SkipXEdit) -and $XEditCheck)
        zip = ''; zipSha256 = ''
    }

    # 6. zip, from a tag only, once
    if ($Tag) {
        New-Item -ItemType Directory -Path $DistDir -Force | Out-Null
        $null = Invoke-Step 'zip' $Node @((J $Src 'tools/build/zip.mjs'), '--dir', $Package, '--out', $ZipPath, '--refuse-existing') 9
        $zipHash = Get-Sha256 $ZipPath
        Set-Content -LiteralPath ($ZipPath + '.sha256') -Value ($zipHash + '  ' + (Split-Path -Leaf $ZipPath)) -Encoding ASCII
        foreach ($f in @(Get-ChildItem -LiteralPath $Out -File)) { Copy-Item -LiteralPath $f.FullName -Destination $DistDir }
        $summary.zip = (Split-Path -Leaf $ZipPath)
        $summary.zipSha256 = $zipHash
        $entry = @('## ' + $Tag, '', '- zip: ' + (Split-Path -Leaf $ZipPath) + ' sha256 ' + $zipHash,
            '- commit: ' + $Commit + '; plugin ' + $Plugin + ' sha256 ' + $PluginHashes[$Plugin] + ' (' + $EsmFrom + ')',
            '- ' + $Scripts.Count + ' script(s) compiled with the one compiler setting of section 2.5 (P-01); SF1Edit report: ' + $summary.sf1edit,
            '- built: ' + (Get-Date -Format 'yyyy-MM-dd') + ' by tools\build.ps1 (the orchestrator merges this into CHANGELOG.md)')
        Set-Content -LiteralPath (J $DistDir 'changelog-entry.md') -Value $entry -Encoding ASCII
        ($summary | ConvertTo-Json -Depth 4) | Set-Content -LiteralPath (J $DistDir 'build-summary.json') -Encoding ASCII
        ($summary | ConvertTo-Json -Depth 4) | Set-Content -LiteralPath (J $Out 'build-summary.json') -Encoding ASCII
        Write-Host ('BUILD OK ' + $Tag + ' zip=' + $ZipPath + ' sha256=' + $zipHash)
    } else {
        ($summary | ConvertTo-Json -Depth 4) | Set-Content -LiteralPath (J $Out 'build-summary.json') -Encoding ASCII
        Write-Host ('BUILD OK ' + $Version + ' (dev build: no zip; zips come from a tag) package=' + $Package)
    }
} finally {
    if ($Worktree -and (Test-Path -LiteralPath $Worktree)) {
        $null = Invoke-Native 'git' @('-C', $Repo, 'worktree', 'remove', '--force', $Worktree) ''
    }
    Write-Host ('work folder (kept for evidence): ' + $Work)
}
exit 0
