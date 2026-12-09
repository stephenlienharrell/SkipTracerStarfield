# Fixture build script (leaf-wp-039.1:G6): names the frozen plugin and archives correctly.
param([string]$Tag = "dev")
$Plugin     = "SkipTracer.esm"
$PluginBase = [System.IO.Path]::GetFileNameWithoutExtension($Plugin)
$Masters    = @("Starfield.esm", "SFBGS003.esm")
$Archives   = @("SkipTracer - Main.ba2", "SkipTracer - Textures.ba2")
$VoiceDir   = "Sound\Voice\SkipTracer.esm"
$Proto      = "SkTr_Proto_WP012.esm"
& Archive2.exe "Data\Scripts" "-create=$PluginBase - Main.ba2" -format=General
Write-Output "built $Plugin ($Tag)"
