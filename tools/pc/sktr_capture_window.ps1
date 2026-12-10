# sktr_capture_window.ps1 -ProcessId <pid> -Out <png> [-NoStats]  (WP-141 leaf 141.2; from tools\pc\probe\capture-window.ps1, WP-205 P3)
# Called by sktr_shot.py --window. PrintWindow(PW_RENDERFULLCONTENT) of that process's main window only: reads the window's
# own content, sends no input, does not raise or focus it. Proven on bor for the game in windowed mode (P3); a full-screen
# or minimised game gives a black or empty frame, which sktr_shot.py reports. Prints "WxH printwindow=<bool> nonblack~<f>",
# or NO_MAIN_WINDOW / EMPTY_RECT. The process is made DPI-aware so the PNG has the window's real pixel size.
param([int]$ProcessId, [string]$Out, [switch]$NoStats)
Add-Type -AssemblyName System.Drawing
Add-Type -Namespace W3 -Name Cap -MemberDefinition @'
[System.Runtime.InteropServices.DllImport("user32.dll")] public static extern bool PrintWindow(System.IntPtr h, System.IntPtr hdc, uint flags);
[System.Runtime.InteropServices.DllImport("user32.dll")] public static extern bool GetClientRect(System.IntPtr h, out RECT r);
[System.Runtime.InteropServices.DllImport("user32.dll")] public static extern bool GetWindowRect(System.IntPtr h, out RECT r);
public struct RECT { public int L, T, R, B; }
[System.Runtime.InteropServices.DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
'@ -ErrorAction SilentlyContinue
[void][W3.Cap]::SetProcessDPIAware()
$p = Get-Process -Id $ProcessId -ErrorAction Stop
$h = $p.MainWindowHandle
if ($h -eq [IntPtr]::Zero) { 'NO_MAIN_WINDOW'; return }
$r = New-Object W3.Cap+RECT; [void][W3.Cap]::GetWindowRect($h, [ref]$r)
$w = $r.R - $r.L; $ht = $r.B - $r.T
if ($w -le 0 -or $ht -le 0) { "EMPTY_RECT $w x $ht"; return }
$bmp = New-Object Drawing.Bitmap $w, $ht
$gfx = [Drawing.Graphics]::FromImage($bmp); $hdc = $gfx.GetHdc()
$ok = [W3.Cap]::PrintWindow($h, $hdc, 2)
$gfx.ReleaseHdc($hdc); $gfx.Dispose()
# quick non-black estimate on a grid (the gate re-decodes the PNG itself)
if ($NoStats) { $bmp.Save($Out, [Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose(); "{0}x{1} printwindow={2}" -f $w, $ht, $ok; return }
$lit = 0; $n = 0
for ($y = 0; $y -lt $ht; $y += 8) { for ($x = 0; $x -lt $w; $x += 8) { $c = $bmp.GetPixel($x, $y); $n++; if ((0.299 * $c.R + 0.587 * $c.G + 0.114 * $c.B) -gt 16) { $lit++ } } }
$bmp.Save($Out, [Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
"{0}x{1} printwindow={2} nonblack~{3:N3}" -f $w, $ht, $ok, ($lit / [Math]::Max(1, $n))
