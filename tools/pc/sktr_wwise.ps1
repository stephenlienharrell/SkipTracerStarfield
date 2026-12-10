<#
.SYNOPSIS
  sktr_wwise.ps1 - WAV to .wem with WwiseConsole convert-external-source, no Launcher, then a check that every WAV
  gave one .wem in the vanilla voice format (Wwise Vorbis 0xFFFF, mono, 44100 Hz) (WP-141 leaf 141.2; WP-205 P7).
.DESCRIPTION
  A thin PowerShell 5.1 wrapper: the logic lives in tools\pc\sktr_wwise.py, run through the repo venv
  (E:\SkipTracerDev\repo\.venv\Scripts\python.exe, the path WP-002 records); never a bare python3.
  -Action convert | check | info. Exit codes are the Python tool's: 0 ok, 2 usage, 3 no WAV or no WwiseConsole,
  5 WwiseConsole failed or timed out, 8 output check failed, 9 safety refusal.
.NOTES
  Extra sktr Python flags go after -- so PowerShell passes them through unchanged, e.g. ... -- --timeout 600
  For -Action check give the folder as -Target; for -Action info give the files after --.
.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_wwise.ps1 -Action convert -WavDir E:\SFVoiceWork\wave1 -Out E:\SkipTracerDev\scratch\wwise\wave1
#>
[CmdletBinding(PositionalBinding = $false)]  # extra args after -- go to $Rest, never to a named parameter
param(
    [Parameter(Mandatory = $true)][ValidateSet('convert', 'check', 'info')][string]$Action,
    [string]$Target,
    [string]$WavDir,
    [string]$Out,
    [string]$Project,
    [string]$Conversion,
    [string]$WwiseConsole,
    [string]$NameMap,
    [string]$Dest,
    [int]$Expect = -1,
    [Parameter(ValueFromRemainingArguments = $true)][string[]]$Rest
)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$py = Join-Path $repo '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $py)) {
    [Console]::Error.WriteLine("No venv Python at " + $py + " (WP-002 creates it; never use a bare python3).")
    exit 2
}
$pyArgs = @((Join-Path $PSScriptRoot 'sktr_wwise.py'), $Action)
if ($Target) { $pyArgs += $Target }
if ($WavDir) { $pyArgs += @('--wav-dir', $WavDir) }
if ($Out) { $pyArgs += @('--out', $Out) }
if ($Project) { $pyArgs += @('--project', $Project) }
if ($Conversion) { $pyArgs += @('--conversion', $Conversion) }
if ($WwiseConsole) { $pyArgs += @('--wwise-console', $WwiseConsole) }
if ($NameMap) { $pyArgs += @('--name-map', $NameMap) }
if ($Dest) { $pyArgs += @('--dest', $Dest) }
if ($Expect -ge 0) { $pyArgs += @('--expect', [string]$Expect) }
foreach ($r in @($Rest)) { if ($r -and $r -ne '--') { $pyArgs += $r } }
# Python writes its own errors to stderr; they must not become terminating PowerShell errors.
$ErrorActionPreference = 'Continue'
& $py @pyArgs
exit $LASTEXITCODE
