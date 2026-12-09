<#
.SYNOPSIS
  sktr_xedit.ps1 - run one read-only SF1Edit script unattended through MO2 and fail if MO2 overwrite is
  not empty afterwards (plan/03 section 2 rule 3, section 4.1; WP-037).
.DESCRIPTION
  A thin PowerShell 5.1 wrapper: every check lives in tools\pc\sktr_xedit.py, run through the repo venv
  (E:\SkipTracerDev\repo\.venv\Scripts\python.exe, the path WP-002 records); never a bare python3.
  Exit codes are the Python tool's: 0 ok, 3 overwrite not empty after the run, 4 overwrite not empty
  before, 5 no report, 6 read-only rule broken, 7 timeout, 8 header gate failed, 9 safety refusal.
.NOTES
  Extra sktr Python flags go after -- so PowerShell passes them through unchanged, e.g.
  ... -- --overwrite D:\x\overwrite
.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 SkTr_Report.pas -Short -Gate
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true, Position = 0)][string]$Script,
    [Alias('Profile')][string]$ProfileName = 'SkTr-dev',
    [switch]$Short,
    [switch]$Gate,
    [int]$Timeout = 900,
    [string]$Out,
    [ValidateSet('mo2', 'direct')][string]$Launch = 'mo2',
    [string]$SF1Edit,
    [string[]]$Extra,
    [Parameter(ValueFromRemainingArguments = $true)][string[]]$Rest
)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$py = Join-Path $repo '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $py)) {
    [Console]::Error.WriteLine("No venv Python at " + $py + " (WP-002 creates it; never use a bare python3).")
    exit 2
}
$pyArgs = @((Join-Path $PSScriptRoot 'sktr_xedit.py'), 'run', $Script, '--profile', $ProfileName,
    '--timeout', [string]$Timeout, '--launch', $Launch)
if ($Short) { $pyArgs += '--short' }
if ($Gate) { $pyArgs += '--gate' }
if ($Out) { $pyArgs += @('--out', $Out) }
if ($SF1Edit) { $pyArgs += @('--sf1edit', $SF1Edit) }
foreach ($e in @($Extra)) { if ($e) { $pyArgs += @('--extra', $e) } }
foreach ($r in @($Rest)) { if ($r -and $r -ne '--') { $pyArgs += $r } }
# Python writes its own errors to stderr; they must not become terminating PowerShell errors.
$ErrorActionPreference = 'Continue'
& $py @pyArgs
exit $LASTEXITCODE
