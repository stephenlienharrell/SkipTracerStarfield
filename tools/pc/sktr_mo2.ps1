<#
.SYNOPSIS
  sktr_mo2.ps1 - Mod Organizer 2 by files and command line with MO2 closed: mod and plugin toggles, the
  packed-clean install by unzip, the engine load order, and ModOrganizer.exe run -e (WP-141 leaf 141.2; WP-205 P10;
  plan/03 sections 2 rule 5, 6.6).
.DESCRIPTION
  A thin PowerShell 5.1 wrapper: the logic lives in tools\pc\sktr_mo2.py, run through the repo venv
  (E:\SkipTracerDev\repo\.venv\Scripts\python.exe, the path WP-002 records); never a bare python3.
  -Action enable | disable | enable-plugin | disable-plugin | install-zip | order | run | backup | restore.
  Exit codes are the Python tool's: 0 ok, 2 usage, 3 not found, 4 refused (zip path outside the mod folder, or the
  mod folder exists without -Replace), 6 MO2 running, 9 safety refusal.
.NOTES
  Extra sktr Python flags go after -- so PowerShell passes them through unchanged, e.g. ... -- --plugins-file x.txt
.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_mo2.ps1 -Action install-zip -Target E:\SkipTracerDev\dist\SkipTracer-0.1.0.zip -Name SkipTracer -ProfileName SkTr-fresh
#>
[CmdletBinding(PositionalBinding = $false)]  # extra args after -- go to $Rest, never to a named parameter
param(
    [Parameter(Mandatory = $true)][ValidateSet('enable', 'disable', 'enable-plugin', 'disable-plugin', 'install-zip', 'order', 'run', 'backup', 'restore')][string]$Action,
    [string]$Target,
    [Alias('Profile')][string]$ProfileName = 'SkTr-dev',
    [string]$Name,
    [switch]$Replace,
    [string[]]$Plugin,
    [string]$ExeTitle,
    [string]$Exe,
    [string]$ExeArgs,
    [switch]$Wait,
    [Parameter(ValueFromRemainingArguments = $true)][string[]]$Rest
)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$py = Join-Path $repo '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $py)) {
    [Console]::Error.WriteLine("No venv Python at " + $py + " (WP-002 creates it; never use a bare python3).")
    exit 2
}
$pyArgs = @((Join-Path $PSScriptRoot 'sktr_mo2.py'), $Action, '--profile', $ProfileName)
if ($Target) { $pyArgs += $Target }
if ($Name) { $pyArgs += @('--name', $Name) }
if ($Replace) { $pyArgs += '--replace' }
foreach ($p in @($Plugin)) { if ($p) { $pyArgs += @('--plugin', $p) } }
if ($ExeTitle) { $pyArgs += @('--exe-title', $ExeTitle) }
if ($Exe) { $pyArgs += @('--exe', $Exe) }
if ($ExeArgs) { $pyArgs += @('--args', $ExeArgs) }
if ($Wait) { $pyArgs += '--wait' }
foreach ($r in @($Rest)) { if ($r -and $r -ne '--') { $pyArgs += $r } }
# Python writes its own errors to stderr; they must not become terminating PowerShell errors.
$ErrorActionPreference = 'Continue'
& $py @pyArgs
exit $LASTEXITCODE
