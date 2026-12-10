# WP-205 P5 (Spriggit half): serialize -> deserialize -> serialize the Mutagen-written plugin; copy both YAML trees
# into evidence (yaml-a, yaml-b); the gate compares them byte for byte.
param([string]$Esm = 'E:\SkipTracerDev\scratch\WP205\mutagen-out\SkTr_Proto_WP205M.esm')
. "$PSScriptRoot\probe-lib.ps1"
$d = Get-ProbeDir 'P5'
$env:DOTNET_ROOT = 'E:\SkipTracerDev\Tools\dotnet'; $env:PATH = "E:\SkipTracerDev\Tools\dotnet;$env:PATH"
$sp = 'E:\SkipTracerDev\Tools\Spriggit\Spriggit.CLI.exe'
$w = 'E:\SkipTracerDev\scratch\WP205\spriggit'; if (Test-Path $w) { Remove-Item $w -Recurse -Force }
New-Item -ItemType Directory -Force "$w\in", "$w\rt" | Out-Null
$name = Split-Path $Esm -Leaf
Copy-Item $Esm "$w\in\$name"
$data = Join-Path $Game 'Data'
$steps = @(
  @{ n = 'serialize-1';   a = "serialize -i `"$w\in\$name`" -o `"$w\yaml-a`" -g Starfield -p Spriggit.Yaml.Starfield -v 0.41.0 -d `"$data`"" },
  @{ n = 'deserialize-1'; a = "deserialize -i `"$w\yaml-a`" -o `"$w\rt\$name`" -p Spriggit.Yaml.Starfield -v 0.41.0 -d `"$data`"" },
  @{ n = 'serialize-2';   a = "serialize -i `"$w\rt\$name`" -o `"$w\yaml-b`" -g Starfield -p Spriggit.Yaml.Starfield -v 0.41.0 -d `"$data`"" }
)
$log = ''; $cmds = @()
foreach ($s in $steps) { $r = Invoke-Timed $sp $s.a 600; $cmds += "Spriggit.CLI.exe $($s.a)"; $log += "=== $($s.n) EXIT=$($r.Exit)`nSpriggit.CLI.exe $($s.a)`n$($r.Out)$($r.Err)`n" }
Write-Utf8 "$d\spriggit-log.txt" ($log -replace [regex]::Escape($env:USERPROFILE), '%USERPROFILE%')
foreach ($y in 'yaml-a', 'yaml-b') { if (Test-Path "$d\$y") { Remove-Item "$d\$y" -Recurse -Force }; if (Test-Path "$w\$y") { Copy-Item "$w\$y" "$d\$y" -Recurse } }
$ha = (Get-FileHash "$w\in\$name").Hash; $hb = if (Test-Path "$w\rt\$name") { (Get-FileHash "$w\rt\$name").Hash } else { 'MISSING' }
$diff = & 'E:\SkipTracerDev\Tools\PortableGit\cmd\git.exe' diff --no-index --stat "$w\yaml-a" "$w\yaml-b" 2>&1 | Out-String
Write-Utf8 "$d\roundtrip.txt" ("esm in  sha256=$ha $((Get-Item "$w\in\$name").Length) bytes`nesm out sha256=$hb $(if (Test-Path "$w\rt\$name") {(Get-Item "$w\rt\$name").Length}) bytes`nyaml diff (git diff --no-index --stat yaml-a yaml-b; empty = none):`n$diff`n")
$script:P5SpriggitCommands = $cmds
Get-Content "$d\roundtrip.txt"; Select-String -Path "$d\spriggit-log.txt" -Pattern '=== |ERR|Exception' | % Line
