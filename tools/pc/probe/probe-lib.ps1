# WP-205 probe helpers (dot-source). Shell only: no input is sent to any window.
$ProbeRepo = 'E:\SkipTracerDev\repo'
$ProbeEv   = Join-Path $ProbeRepo 'tests\gates\WP-205\evidence'
$DevRoot   = 'E:\SkipTracerDev'
$Game      = Join-Path $DevRoot 'Stock Game'

function Get-ProbeDir([string]$Probe) {
    $d = Join-Path $ProbeEv $Probe
    New-Item -ItemType Directory -Force $d | Out-Null
    return $d
}

function Write-Utf8([string]$Path, [string]$Text) {
    [IO.File]::WriteAllText($Path, $Text, (New-Object Text.UTF8Encoding $false))
}

# Writes <probe>/result.json. Evidence paths are relative to the probe folder.
function Save-ProbeResult {
    param([string]$Probe, [ValidateSet('PROVEN','PARTIAL','FAILED','NEEDS-EYES')][string]$Result,
          [string[]]$Commands, [string[]]$Evidence, [string]$Fallback = '', [string]$Notes = '')
    $d = Get-ProbeDir $Probe
    $o = [ordered]@{ probe = $Probe; result = $Result; commands = @($Commands); evidence = @($Evidence);
                     fallback = $Fallback; notes = $Notes; recorded_utc = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ') }
    Write-Utf8 (Join-Path $d 'result.json') (($o | ConvertTo-Json -Depth 5) + "`n")
}

# Runs an exe with a timeout; returns @{Exit; TimedOut; Out; Err}. Kills the process tree on timeout.
function Invoke-Timed {
    param([string]$Exe, [string]$ArgLine, [int]$Seconds = 120, [string]$WorkDir = $null)
    $psi = New-Object Diagnostics.ProcessStartInfo
    $psi.FileName = $Exe; $psi.Arguments = $ArgLine; $psi.UseShellExecute = $false
    $psi.RedirectStandardOutput = $true; $psi.RedirectStandardError = $true; $psi.CreateNoWindow = $true
    if ($WorkDir) { $psi.WorkingDirectory = $WorkDir }
    $p = [Diagnostics.Process]::Start($psi)
    $so = $p.StandardOutput.ReadToEndAsync(); $se = $p.StandardError.ReadToEndAsync()
    $done = $p.WaitForExit($Seconds * 1000)
    if (-not $done) { & taskkill.exe /PID $p.Id /T /F | Out-Null; $p.WaitForExit(5000) | Out-Null }
    return @{ Exit = $(if ($done) { $p.ExitCode } else { 'TIMEOUT' }); TimedOut = -not $done; Out = $so.Result; Err = $se.Result; Pid = $p.Id }
}

# sha256 listing "<hash>  <path>" for the given files (missing files listed as MISSING).
function Get-HashListing([string[]]$Paths) {
    ($Paths | ForEach-Object {
        if (Test-Path -LiteralPath $_) { "{0}  {1}" -f (Get-FileHash -LiteralPath $_ -Algorithm SHA256).Hash.ToLower(), ($_ -replace '\\','/') }
        else { "MISSING  $($_ -replace '\\','/')" }
    }) -join "`n"
}
