# Toolchain pins found on bor (WP-002, B1)

recorded_utc: 2026-12-10T04:44:04Z

| Tool | Target | Pinned | Source and notes |
|---|---|---|---|
| Starfield (dev copy) | 1.16.244, or the newer build current on the day WP-002 runs (§1.2 N9) | 1.16.244.0 | Steam; copied once into `E:\SkipTracerDev\Stock Game\` (option A, §1.2 A2). Research confirms 1.16.244 as the latest known build; anything newer is [Unverified] until recorded. |
| Creation Kit | the build that matches the pinned game | 1.16.244.0 | Steam app 2722710; installed or updated in the Steam folder first, then copied with the game so the two match (§1.2 O4, N6) |
| Papyrus compiler, Archive2 | shipped with the pinned CK | PapyrusCompiler 4.7.0.5, Archive2 1.2.0.1 | never updated separately |
| CKPE | latest release for the pinned CK | 0.6 build 360 (asset ckpe-sf-master-a2abacd8.zip), for CK 1.16.244.0; AllowSaveESM on | approved (§1.2 O4, D220). WP-002 records its patch list, incl. `AllowSaveESM`, which authoring mode A of §2.2 needs (final audit P-04) |
| SF1Edit | 4.1.5s (the xEdit Discord build used in Stephen's modlist sessions; the 2026-12-08 voice run recorded file version 4.1.5.0) | 4.1.5.0, SHA-256 146d0265d561a92c96c7c65f57ea7cd8f169f4b86004d015c8b7321b04d507af | source: the one file Stephen names (§1.2 N11). The research also mentions 4.1.5o and a possible 4.1.6, and 4.1.5r exists (November 2026, final audit P-04); none is used unless WP-002 finds 4.1.5s cannot load the pinned game. Known 4.1.5s gaps: GPOF, GPOG, RELA unknown; TMLM parse errors (skip TMLM): terminal text is reviewed from a CK export and linted from its source sheet until a build parses TMLM (final audit P-07, RT-29). |
| Spriggit CLI | newest release that passes WP-004's round-trip gate (0.41.x as of the final audit, P-04) | 0.41.0 | research has only release titles [T]; one-way (plugin to text) until it passes; if no version passes, the §2.2 fallback stays the mode |
| MO2 | 2.5.2 portable, or the current stable release if WP-002 finds 2.5.2 outdated, plus the drvictorvs Starfield plugin fix | 2.5.2 portable; drvictorvs plugin fix NOT installed | fresh download from the official release pages (§1.2 O7, D220) |
| Node.js | 22 LTS (16 or newer works for unlazy) | v22.24.0 | the cloud has Node 22 |
| Python | 3.12 or newer, `py` launcher, venv `E:\SkipTracerDev\repo\.venv\` | 3.12.10 (py -3; venv E:\SkipTracerDev\repo\.venv\) | §1.2 N7; packages pinned in `tools/pc/requirements.txt` |
| git (no git-lfs, §1.2 O3) | current release | 2.56.1.windows.2 (PortableGit, git-lfs absent) | §1.2 N7 (D220) |
| OBS portable | 28 or newer (built-in websocket) | 33.0.3 | §1.2 A3 |
| PresentMon CLI | current release | 2.6.1 | §1.2 A3 |
| unlazy | commit `16671491f6679ad9378f52604d3bc2415b4120c7` | 16671491f6679ad9378f52604d3bc2415b4120c7 | MIT; vendored by WP-003 |
| Wwise (added by the final audit, P-47, VO-10) | the version WP-023 confirms (community practice: 2021.1.14.8108 with the CK's own Wwise project) | 2021.1.10.7883 (WwiseConsole, C:\Audiokinetic); registration not finished | Audiokinetic account and launcher (§1.2 N18, N14); conversion settings in `docs/voice-conversion.md` |
| FaceFX compiler (P-47) | ships with the pinned CK (`Audio > Run FaceFX Compiler`) | with the CK, 1.16.244.0 | no CK command-line switch was found [Src], so batch lip generation is unproven until WP-023 |
| `.wem` decoder, Starfield Voice Tool (P-47, TP-10) | vgmstream r2168 and Starfield Voice Tool 0.10.1, as in the 2026-12-08 voice run | vgmstream r2168; Starfield Voice Tool 0.10.1 | already on bor under `E:\SFVoiceWork\tools\` (§1.2 O6) |
| Audio packages for the splice builder (P-45) | pinned in `tools/voice/requirements.txt` (plain signal processing, no ML) | deferred to WP-114 | §1.2 A3 covers Python packages |
| Archive2 options (TP-10, P-09) | per archive, as `tools/build.ps1` calls them | deferred to WP-007 | set by WP-007 after WP-023's packed-voice result |

## Recorded shell and launchers on bor

| Item | Value | Recorded by | Date |
|---|---|---|---|
| Shell for gate-check (`--shell`, default cmd.exe) | powershell: C:\WINDOWS\System32\WindowsPowerShell\v1.0\powershell.exe (Windows PowerShell 5.1.26100.9818) | WP-002 | 2026-12-09 |
| PATH digest (SHA-256 of the PATH string the approvals are bound to) | 2a4821f77b01014e8bafa4320ca25e04e3f0066885f4d805fa7f40309c93f0a2 | WP-002 | 2026-12-09 |
| Node (`node --version`, full path) | v22.24.0, E:\SkipTracerDev\Tools\node\node.exe | WP-002 | 2026-12-09 |
| Python launcher (venv `E:\SkipTracerDev\repo\.venv\Scripts\python.exe` or `py -3`) | py -3 (Python 3.12.10); venv E:\SkipTracerDev\repo\.venv\Scripts\python.exe | WP-002 | 2026-12-09 |
| git (`git --version`, full path) | 2.56.1.windows.2, E:\SkipTracerDev\Tools\PortableGit\cmd\git.exe | WP-002 | 2026-12-09 |
| Steam install path (source of the game copy, §1.2 O6) | E:\SteamLibrary\steamapps\common\Starfield (Steam client C:\Program Files (x86)\Steam) | WP-002 | 2026-12-09 |
| Dev MO2 instance (`E:\SkipTracerDev\`) | E:\SkipTracerDev\MO2 (portable, profiles SkTr-dev, SkTr-vanilla, SkTr-fresh, SkTr-ck, SkTr-base) | WP-002 | 2026-12-09 |
| Night-run settings (sleep, lock, Windows Update, crash dumps, audio output; §1.2 N15) | sleep/display/hibernate never on AC, screen lock off, Windows Update paused to 2027-01-13, LocalDumps for Starfield.exe and CreationKit.exe to E:\SkipTracerDev\crashdumps, audio = default playback device | WP-002 | 2026-12-09 |

## CreationKitCustom.ini (E:\SkipTracerDev\Stock Game\CreationKitCustom.ini)

```ini
; CreationKitCustom.ini for the dev copy (written exception, plan/03 3.3). Written by Claude 2026-12-09. Keys marked [Inferred] are verified by FH-2/FH-3.
[General]
bAllowMultipleMasterLoads=1
bAllowMultipleEditors=0
[Papyrus]
sScriptSourceFolder=Data/Scripts/Source/
sScriptCompiledFolder=Data/Scripts/
```
