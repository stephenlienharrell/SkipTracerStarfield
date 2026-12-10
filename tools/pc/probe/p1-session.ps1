# WP-205 P1: does this shell run in the interactive desktop session, and can it open the input desktop?
. "$PSScriptRoot\probe-lib.ps1"
$d = Get-ProbeDir 'P1'
Add-Type -Namespace W -Name U -MemberDefinition @'
[DllImport("user32.dll", SetLastError=true)] public static extern IntPtr OpenInputDesktop(uint f, bool inh, uint acc);
[DllImport("user32.dll")] public static extern bool CloseDesktop(IntPtr h);
[DllImport("kernel32.dll")] public static extern uint WTSGetActiveConsoleSessionId();
'@
$shell = (Get-Process -Id $PID).SessionId
$exp = (Get-Process explorer -ErrorAction SilentlyContinue | Select-Object -First 1).SessionId
$console = [W.U]::WTSGetActiveConsoleSessionId()
$h = [W.U]::OpenInputDesktop(0, $false, 0x0100)   # DESKTOP_SWITCHDESKTOP
$open = if ($h -ne [IntPtr]::Zero) { [void][W.U]::CloseDesktop($h); 'OPEN' } else { 'FAILED err=' + [Runtime.InteropServices.Marshal]::GetLastWin32Error() }
$q = (& query.exe session 2>&1 | Out-String)
$txt = @"
TIME_UTC=$((Get-Date).ToUniversalTime().ToString('s'))Z
SHELL_PID=$PID
SHELL_SESSION=$shell
EXPLORER_SESSION=$exp
ACTIVE_CONSOLE_SESSION=$console
INPUT_DESKTOP=$open
--- query session ---
$q
"@
Write-Utf8 (Join-Path $d 'session.txt') $txt
$ok = ($shell -eq $exp) -and ($open -eq 'OPEN')
Save-ProbeResult -Probe P1 -Result $(if ($ok) {'PROVEN'} else {'FAILED'}) `
  -Commands @('(Get-Process -Id $PID).SessionId; (Get-Process explorer).SessionId; user32!OpenInputDesktop(0,false,DESKTOP_SWITCHDESKTOP); query session') `
  -Evidence @('session.txt') -Fallback $(if ($ok) {''} else {'P9 (UI Automation) marked unusable; computer use stays for GUI steps'}) `
  -Notes "Shell session $shell, Explorer session $exp, console session $console, input desktop $open."
$txt
