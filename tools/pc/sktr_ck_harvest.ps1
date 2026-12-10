<#
.SYNOPSIS
  sktr_ck_harvest.ps1 - after every Creation Kit session, move MO2 overwrite into SkipTracer-work and the
  repo, run the header gate, export text, record hashes, commit, and leave overwrite empty
  (plan/03 section 6.5; MASTER-PLAN section 2.2; audit P-02; WP-037).
.DESCRIPTION
  A thin PowerShell 5.1 wrapper: the logic lives in tools\pc\sktr_ck_harvest.py, run through the repo venv
  (E:\SkipTracerDev\repo\.venv\Scripts\python.exe, the path WP-002 records); never a bare python3.
  Run with MO2 and the CK closed. Stops on any unknown path in overwrite without moving or deleting
  anything. Exit codes are the Python tool's: 0 ok, 3 overwrite not empty at the end, 5 unknown path,
  6 MO2 or the CK running, 7 text export missing or failed, 8 header gate failed, 9 safety refusal.
.NOTES
  Extra sktr Python flags go after -- so PowerShell passes them through unchanged, e.g.
  ... -- --overwrite D:\x\overwrite
.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_ck_harvest.ps1 -Commit
#>
[CmdletBinding(PositionalBinding = $false)]  # extra args after -- go to $Rest, never to a named parameter
param(
    [switch]$Commit,
    [switch]$SkipDump,
    [switch]$AllowDecrease,
    [switch]$DryRun,
    [string]$HeaderReport,
    [string]$Spriggit,
    [Parameter(ValueFromRemainingArguments = $true)][string[]]$Rest
)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$py = Join-Path $repo '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $py)) {
    [Console]::Error.WriteLine("No venv Python at " + $py + " (WP-002 creates it; never use a bare python3).")
    exit 2
}
$pyArgs = @((Join-Path $PSScriptRoot 'sktr_ck_harvest.py'))
if ($Commit) { $pyArgs += '--commit' }
if ($SkipDump) { $pyArgs += '--skip-dump' }
if ($AllowDecrease) { $pyArgs += '--allow-decrease' }
if ($DryRun) { $pyArgs += '--dry-run' }
if ($HeaderReport) { $pyArgs += @('--header-report', $HeaderReport) }
if ($Spriggit) { $pyArgs += @('--spriggit', $Spriggit) }
foreach ($r in @($Rest)) { if ($r -and $r -ne '--') { $pyArgs += $r } }
# Python writes its own errors to stderr; they must not become terminating PowerShell errors.
$ErrorActionPreference = 'Continue'
& $py @pyArgs
exit $LASTEXITCODE
