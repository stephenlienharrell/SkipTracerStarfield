# WP-205 dev-launch bookkeeping (dot-source after probe-lib.ps1).
# Before/after hash listings of ContentCatalog.txt, the profile's lists + INIs and the real My Games INIs;
# overwrite listing after; launches.json for tools/gates/wp-205/check-restore.mjs.
# Listings go to tests/gates/WP-002/evidence/contentcatalog-<id>-{before,after}.txt (WP-002 sign-off asks for them).
$Wp002Ev = Join-Path $ProbeRepo 'tests\gates\WP-002\evidence'
$RestoreEv = Join-Path $ProbeEv 'restore'
New-Item -ItemType Directory -Force $RestoreEv | Out-Null
$MyGames = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'My Games\Starfield'

function Get-WatchedFiles([string]$Profile) {
    $p = "E:\SkipTracerDev\MO2\profiles\$Profile"
    $l = @("$env:LOCALAPPDATA\Starfield\ContentCatalog.txt")
    foreach ($n in 'modlist.txt', 'plugins.txt', 'loadorder.txt', 'StarfieldCustom.ini', 'StarfieldPrefs.ini') { $l += Join-Path $p $n }
    $l += Join-Path $MyGames 'StarfieldCustom.ini'; $l += Join-Path $MyGames 'StarfieldPrefs.ini'
    return $l
}
function Redact([string]$s) { $s -replace [regex]::Escape(($env:USERPROFILE -replace '\\', '/')), 'C:/Users/USER' }

function Write-LaunchListing([string]$Id, [string]$When, [string]$Profile) {
    $files = @(Get-WatchedFiles $Profile | Select-Object -Unique)
    $txt = "# WP-205 dev launch $Id, $When, profile $Profile, $((Get-Date).ToUniversalTime().ToString('s'))Z`n" + (Redact (Get-HashListing $files)) + "`n"
    $pc = "$env:LOCALAPPDATA\Starfield\Pipeline.cache"
    if (Test-Path $pc) { $i = Get-Item $pc; $txt += "# Pipeline.cache (not compared; shader cache, expected to change): $($i.Length) bytes, written $($i.LastWriteTimeUtc.ToString('s'))Z, sha256 $((Get-FileHash $pc).Hash.ToLower())`n" }
    if ($When -eq 'before') { Copy-Item "$env:LOCALAPPDATA\Starfield\ContentCatalog.txt" "E:\SkipTracerDev\scratch\WP205\contentcatalog-$Id-before.txt" -Force }
    $f = Join-Path $Wp002Ev "contentcatalog-$Id-$When.txt"
    Write-Utf8 $f $txt
    return $f
}

# ContentCatalog.txt: a launch that loads a save rewrites its "Timestamp" line (P2b runs, 2026-12-10). The "after"
# listing is taken BEFORE any restore, so the gate still sees the change; then the copy taken by Write-LaunchListing
# (when "before") is put back and its hash recorded in restore\contentcatalog-<id>-restored.txt.
# $env:SKTR_CC_OUTER_RESTORE = '1' (WP-002 rev 5 session, docs/parts/WP-002/pc-followup-2.md): the caller backs
# ContentCatalog.txt up to E:\SkipTracerBackup\ and restores it itself, so this launch writes its before/after
# listings only: no restore here and no entry in the WP-205 launches.json.
function Complete-Launch([string]$Id, [string]$Profile) {
    $after = Write-LaunchListing $Id 'after' $Profile
    if ($env:SKTR_CC_OUTER_RESTORE -eq '1') { return }
    $cc = "$env:LOCALAPPDATA\Starfield\ContentCatalog.txt"
    $ccb = "E:\SkipTracerDev\scratch\WP205\contentcatalog-$Id-before.txt"
    if ((Test-Path $ccb) -and ((Get-FileHash $ccb).Hash -ne (Get-FileHash $cc).Hash)) {
        Copy-Item $cc "E:\SkipTracerDev\scratch\WP205\contentcatalog-$Id-changed.txt" -Force; Copy-Item $ccb $cc -Force
        Write-Utf8 (Join-Path $RestoreEv "contentcatalog-$Id-restored.txt") ("# $Id ContentCatalog.txt changed during the launch and was put back from the before-copy, $((Get-Date).ToUniversalTime().ToString('s'))Z`n" + (Redact (Get-HashListing @($cc))) + "`n")
    }
    $ow = @(Get-ChildItem 'E:\SkipTracerDev\MO2\overwrite' -Recurse -File -ErrorAction SilentlyContinue)
    $owTxt = if ($ow.Count -eq 0) { 'EMPTY' } else { ($ow | ForEach-Object { $_.FullName.Substring(29) }) -join "`n" }
    Write-Utf8 (Join-Path $RestoreEv "overwrite-$Id-after.txt") "$owTxt`n"
    $lj = Join-Path $RestoreEv 'launches.json'
    $list = @(); if (Test-Path $lj) { (Get-Content $lj -Raw | ConvertFrom-Json) | ForEach-Object { $list += $_ } }
    $list = @($list | Where-Object { $_.id -ne $Id })
    $list += [pscustomobject]@{ id = $Id; profile = $Profile; before = "../../../WP-002/evidence/contentcatalog-$Id-before.txt"; after = "../../../WP-002/evidence/contentcatalog-$Id-after.txt"; overwrite_after = "overwrite-$Id-after.txt" }
    Write-Utf8 $lj ((ConvertTo-Json @($list) -Depth 4) + "`n")
}

# Visible top-level windows of a process (title + class), for "did a window wait for input?"
Add-Type -Namespace W2 -Name Win -MemberDefinition @'
public delegate bool EnumProc(System.IntPtr h, System.IntPtr l);
[System.Runtime.InteropServices.DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, System.IntPtr l);
[System.Runtime.InteropServices.DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(System.IntPtr h, out uint pid);
[System.Runtime.InteropServices.DllImport("user32.dll")] public static extern bool IsWindowVisible(System.IntPtr h);
[System.Runtime.InteropServices.DllImport("user32.dll", CharSet=System.Runtime.InteropServices.CharSet.Unicode)] public static extern int GetWindowText(System.IntPtr h, System.Text.StringBuilder s, int n);
[System.Runtime.InteropServices.DllImport("user32.dll", CharSet=System.Runtime.InteropServices.CharSet.Unicode)] public static extern int GetClassName(System.IntPtr h, System.Text.StringBuilder s, int n);
'@ -ErrorAction SilentlyContinue
function Get-ProcWindows([int[]]$Pids) {
    $out = New-Object System.Collections.ArrayList
    $cb = [W2.Win+EnumProc]{ param($h, $l)
        [uint32]$p = 0; [void][W2.Win]::GetWindowThreadProcessId($h, [ref]$p)
        if ($Pids -contains [int]$p -and [W2.Win]::IsWindowVisible($h)) {
            $t = New-Object Text.StringBuilder 256; $c = New-Object Text.StringBuilder 128
            [void][W2.Win]::GetWindowText($h, $t, 256); [void][W2.Win]::GetClassName($h, $c, 128)
            [void]$out.Add("pid=$p class=$c title=$t") }
        return $true }
    [void][W2.Win]::EnumWindows($cb, [IntPtr]::Zero)
    return $out
}
