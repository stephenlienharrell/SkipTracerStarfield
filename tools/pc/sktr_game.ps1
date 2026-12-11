<#
.SYNOPSIS
  sktr_game.ps1 - one dev-game session from the shell with no window input: MO2 closed check, session backup of
  ContentCatalog.txt to E:\SkipTracerBackup\, INI and list edits, startup bat, ModOrganizer.exe run -e, wait for the
  harness DONE line, self quit (kill only at the timeout), logs collected, everything restored
  (WP-141 leaf 141.2; WP-205 P2, P2b; plan/03 sections 2 rule 11, 6.1-6.4, 8.2, 11).
.DESCRIPTION
  A thin PowerShell 5.1 wrapper: the logic lives in tools\pc\sktr_game.py, run through the repo venv
  (E:\SkipTracerDev\repo\.venv\Scripts\python.exe, the path WP-002 records); never a bare python3.
  Exit codes are the Python tool's: 0 DONE and no FAIL line and a self quit, 1 no DONE or a FAIL line, 3 MO2
  overwrite not empty, 4 ContentCatalog.txt restore hash differs, 5 the game never started, 6 MO2, the game, the
  CK or SF1Edit already running (nothing written), 7 killed at the timeout, 9 safety refusal.
.NOTES
  Extra sktr Python flags go after -- so PowerShell passes them through unchanged, e.g.
  ... -- --quit-grace 120 --ini Papyrus:bEnableTrace=1
.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_game.ps1 -Id E1-F02 -BatLine "load E1-F02-NEW" -Mod SkTr-Harness -Plugin SkTr_Harness.esm
#>
[CmdletBinding(PositionalBinding = $false)]  # extra args after -- go to $Rest, never to a named parameter
param(
    [Parameter(Mandatory = $true)][string]$Id,
    [Alias('Profile')][string]$ProfileName = 'SkTr-dev',
    [string[]]$BatLine,
    [string]$BatFile,
    [string]$Done,
    [string]$UserLog,
    [int]$Timeout = 600,
    [string[]]$Mod,
    [string[]]$Plugin,
    [string]$Out,
    [string]$Records,
    [Parameter(ValueFromRemainingArguments = $true)][string[]]$Rest
)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$py = Join-Path $repo '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $py)) {
    [Console]::Error.WriteLine("No venv Python at " + $py + " (WP-002 creates it; never use a bare python3).")
    exit 2
}
$pyArgs = @((Join-Path $PSScriptRoot 'sktr_game.py'), 'run', '--id', $Id, '--profile', $ProfileName,
    '--timeout', [string]$Timeout)
foreach ($b in @($BatLine)) { if ($b) { $pyArgs += @('--bat-line', $b) } }
if ($BatFile) { $pyArgs += @('--bat-file', $BatFile) }
if ($Done) { $pyArgs += @('--done', $Done) }
if ($UserLog) { $pyArgs += @('--user-log', $UserLog) }
# Under powershell -File a list arrives as one "a,b" string, and a bare "--plugin" after -- is read as an
# (ambiguous) parameter name, so -Mod/-Plugin take comma lists and are split here.
foreach ($m in @($Mod)) { foreach ($m1 in ([string]$m -split ',')) { if ($m1.Trim()) { $pyArgs += @('--mod', $m1.Trim()) } } }
foreach ($p in @($Plugin)) { foreach ($p1 in ([string]$p -split ',')) { if ($p1.Trim()) { $pyArgs += @('--plugin', $p1.Trim()) } } }
if ($Out) { $pyArgs += @('--out', $Out) }
if ($Records) { $pyArgs += @('--records', $Records) }
foreach ($r in @($Rest)) { if ($r -and $r -ne '--') { $pyArgs += $r } }
# Python writes its own errors to stderr; they must not become terminating PowerShell errors.
$ErrorActionPreference = 'Continue'
& $py @pyArgs
exit $LASTEXITCODE
