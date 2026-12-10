# Toolchain part (WP-002 fixture)
recorded_utc: 2026-12-10T12:30:00Z

| Tool | Target | Pinned | Source and notes |
|---|---|---|---|
| Starfield (dev copy) | 1.16.244, or the newer build current on the day WP-002 runs (§1.2 N9) | Starfield 1.16.244.0 | Steam; copied once into `E:\SkipTracerDev\Stock Game\` (option A, §1.2 A2). Research confirms 1.16.244 as the latest known build; anything newer is [Unverified] until recorded. |
| Creation Kit | the build that matches the pinned game | Creation Kit 1.16.244.0 | Steam app 2722710; installed or updated in the Steam folder first, then copied with the game so the two match (§1.2 O4, N6) |
| Papyrus compiler, Archive2 | shipped with the pinned CK | Papyrus compiler 1.16.244.0; Archive2 1.1.0.4 | never updated separately |
| CKPE | latest release for the pinned CK | CKPE 0.6.214 | approved (§1.2 O4, D220). WP-002 records its patch list, incl. `AllowSaveESM`, which authoring mode A of §2.2 needs (final audit P-04) |
| SF1Edit | 4.1.5s (the xEdit Discord build used in Stephen's modlist sessions; the 2026-12-08 voice run recorded file version 4.1.5.0) | SF1Edit 4.1.5.0 (SHA-256 3ba00537124ec016893eab8963133245cf0b8a9ea1dbdc4b83c590136386d645) | source: the one file Stephen names (§1.2 N11). The research also mentions 4.1.5o and a possible 4.1.6, and 4.1.5r exists (November 2026, final audit P-04); none is used unless WP-002 finds 4.1.5s cannot load the pinned game. Known 4.1.5s gaps: GPOF, GPOG, RELA unknown; TMLM parse errors (skip TMLM): terminal text is reviewed from a CK export and linted from its source sheet until a build parses TMLM (final audit P-07, RT-29). |
| Spriggit CLI | newest release that passes WP-004's round-trip gate (0.41.x as of the final audit, P-04) | Spriggit CLI 0.41.2 | research has only release titles [T]; one-way (plugin to text) until it passes; if no version passes, the §2.2 fallback stays the mode |
| MO2 | 2.5.2 portable, or the current stable release if WP-002 finds 2.5.2 outdated, plus the drvictorvs Starfield plugin fix | MO2 2.5.2.0; MO2 Starfield plugin fix (drvictorvs) skipped (option a) | fresh download from the official release pages (§1.2 O7, D220) |
| Node.js | 22 LTS (16 or newer works for unlazy) | Node.js v22.12.0 | the cloud has Node 22 |
| Python | 3.12 or newer, `py` launcher, venv `E:\SkipTracerDev\repo\.venv\` | Python 3.12.8 | §1.2 N7; packages pinned in `tools/pc/requirements.txt` |
| git (no git-lfs, §1.2 O3) | current release | git 2.47.1.windows.1 | §1.2 N7 (D220) |
| OBS portable | 28 or newer (built-in websocket) | OBS portable 31.0.2 | §1.2 A3 |
| PresentMon CLI | current release | PresentMon CLI 2.3.0 | §1.2 A3 |
| unlazy | commit `16671491f6679ad9378f52604d3bc2415b4120c7` | unlazy 16671491f6679ad9378f52604d3bc2415b4120c7 | MIT; vendored by WP-003 |
| Wwise (added by the final audit, P-47, VO-10) | the version WP-023 confirms (community practice: 2021.1.14.8108 with the CK's own Wwise project) | Wwise 2021.1.14.8108 | Audiokinetic account and launcher (§1.2 N18, N14); conversion settings in `docs/voice-conversion.md` |
| FaceFX compiler (P-47) | ships with the pinned CK (`Audio > Run FaceFX Compiler`) | FaceFX compiler 1.16.244.0 | no CK command-line switch was found [Src], so batch lip generation is unproven until WP-023 |
| `.wem` decoder, Starfield Voice Tool (P-47, TP-10) | vgmstream r2168 and Starfield Voice Tool 0.10.1, as in the 2026-12-08 voice run | vgmstream r2168; Starfield Voice Tool 0.10.1 | already on bor under `E:\SFVoiceWork\tools\` (§1.2 O6) |
| Audio packages for the splice builder (P-45) | pinned in `tools/voice/requirements.txt` (plain signal processing, no ML) | deferred to WP-114 | §1.2 A3 covers Python packages |
| Archive2 options (TP-10, P-09) | per archive, as `tools/build.ps1` calls them | deferred to WP-007 | set by WP-007 after WP-023's packed-voice result |

| Item | Value | Recorded by | Date |
|---|---|---|---|
| Shell for gate-check (`--shell`, default cmd.exe) | cmd.exe (C:\Windows\System32\cmd.exe); gate-check --shell default | WP-002 | 2026-12-10 |
| PATH digest (SHA-256 of the PATH string the approvals are bound to) | dccbca05acf694936136e5d55f7ae2614b568eda5bd0053ffe3a1fd7fa9e94a7 (SHA-256 of %PATH%, tools/gates/wp-002/print-path-digest.mjs) | WP-002 | 2026-12-10 |
| Node (`node --version`, full path) | v22.12.0 C:\Users\bor\AppData\Local\Programs\node\node.exe | WP-002 | 2026-12-10 |
| Python launcher (venv `E:\SkipTracerDev\repo\.venv\Scripts\python.exe` or `py -3`) | py -3 (venv E:\SkipTracerDev\repo\.venv\Scripts\python.exe for tools) | WP-002 | 2026-12-10 |
| git (`git --version`, full path) | git version 2.47.1.windows.1 E:\SkipTracerDev\Tools\PortableGit\cmd\git.exe | WP-002 | 2026-12-10 |
| Steam install path (source of the game copy, §1.2 O6) | D:\SteamLibrary\steamapps\common\Starfield | WP-002 | 2026-12-10 |
| Dev MO2 instance (`E:\SkipTracerDev\`) | E:\SkipTracerDev\MO2 (portable, 2.5.2) | WP-002 | 2026-12-10 |
| Night-run settings (sleep, lock, Windows Update, crash dumps, audio output; §1.2 N15) | set 2026-12-10, see evidence night-settings.md | WP-002 | 2026-12-10 |

CreationKitCustom.ini, in `E:\SkipTracerDev\Stock Game\CreationKitCustom.ini`:

```ini
[General]
bAllowMultipleMasterLoads=1
bAllowMultipleEditors=1

[Papyrus]
sScriptSourceFolder=.\Data\Scripts\Source
sScriptCompiledFolder=.\Data\Scripts\
sAdditionalImports=$(source)

[CreationKit_FaceGen]
bExportFaceGenOnSave=1
```
