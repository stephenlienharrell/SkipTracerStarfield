# CKPE on the dev copy (WP-002; plan/03 3.3; MASTER-PLAN 2.11), recorded 2026-12-09

## Version
- Download: github.com/Perchik71/Creation-Kit-Platform-Extended, release tag `release` (2026-10-26), asset `ckpe-sf-master-a2abacd8.zip`, SHA-256 C265A9DA7781D8922ED03E87067EB6164FB49BE7DE296AD3F14357EF623E45D9 (downloads.tsv).
- ckpe.log on start: `CKPE Runtime: 0.6 build 267`, `CKPE Common Library: 0.6 build 1183`, `CKPE Game Library: 0.6 build 360`, `CK: 1.16 build 244`. The CK menu bar shows `[CKPE: v0.6 build 360]`.
- Installed into `E:\SkipTracerDev\Stock Game\` (written exception): CKPE.dll, CKPE.Common.dll, CKPE.PluginAPI.dll, CKPE.Starfield.dll, ckpe_loader.exe, CreationKitPlatformExtended.toml, CreationKitPlatformExtendedMessagesBlacklist.txt, CreationKitPlatformExtended_SF_{Databases,Dialogs,QResources}.pak. Not installed: CKPE.Installer.exe, vortex_override_instructions.json. `winhttp.dll` is switched (below).
- CKPE writes: `Stock Game\ckpe.log`, `Stock Game\Logs\CKPE\CreationKitPlatformExtended.log`.

## Patch list relevant to the plan (CreationKitPlatformExtended.toml, defaults kept)
- `bAllowSaveESM=true` (authoring mode A of MASTER-PLAN 2.2 needs this; FH-3 tests it)
- `bAllowMasterESP=true`, `bSkipTopicInfoValidation=true`, `bThreads=true`, `bGenerateCrashdumps=true`, `bDisableAssertions=false`, `bUnicode=false`, `bVersionControlMergeWorkaround=false`
- Runtime: "CKPE::Common::RuntimeOptimization::Apply: 1626804 patches applied in 367ms".

## How it loads (finding)
1. `ckpe_loader.exe` (MO2 entry "Creation Kit (dev)") started CreationKit.exe **without** CKPE: no CKPE module in the CK process and no ckpe.log, both through MO2 and when run directly. [Runtime-evidenced]
2. With CKPE's `winhttp.dll` proxy in the game root, the CK started through MO2 loads `Stock Game\WINHTTP.dll`, CKPE.dll, CKPE.Starfield.dll, CKPE.PluginAPI.dll, CKPE.Common.dll. [Runtime-evidenced]
3. **Gate: with the proxy in the game root, Starfield.exe also loads `Stock Game\WINHTTP.dll` and `CKPE.dll`** (starfield-modules-with-ckpe-proxy-present.txt). The gate "Starfield.exe loads no CKPE module" fails in that state.
4. Fix used: `E:\SkipTracerDev\admin\ckpe-switch.ps1 on|off`. The proxy is copied in only for a CK session and removed before any game run (the script refuses while the other program runs). With it off, Starfield.exe (dev, via MO2, SkTr-vanilla) loads 148 modules, none CKPE; WINHTTP comes from C:\WINDOWS\SYSTEM32 (starfield-modules-ckpe-off.txt). **Gate met in the "off" state.**
5. Consequence for the plan: plan/03 3.3 says CKPE "sits beside CreationKit.exe". That stays true for its DLLs, but the proxy is per CK session. The MO2 entry "Creation Kit (dev)" should point at CreationKit.exe (not ckpe_loader.exe). Every CK session wrapper and the 6.1 preflight check that `Stock Game\winhttp.dll` is absent before the game starts. This is a plan change for the orchestrator.
