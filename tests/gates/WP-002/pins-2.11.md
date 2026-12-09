# Snapshot: plan/MASTER-PLAN.md §2.11 (table and its lead paragraph)

Cut by tools/gates/wp-002/check-snapshots.mjs for leaf-wp-002.1; the WP-002 gate scripts read their targets from here. Do not edit by hand.

### 2.11 Toolchain pins and the game-update freeze (added 2026-12-09, pre-build review H5)
One table for every tool version. (AgentCreationKit is not used: dropped by §1.2 N8, D220; SF1Edit reports through `tools/pc/sktr_xedit.ps1` do its checks.) WP-002 fills the "Pinned" column with the exact build found on bor (file version or `--version` output) and writes the same table to `docs/toolchain.md`; its gate compares what is installed with this table. A tool changes only by a logged re-pin: update, record, re-run the patch-watch list (WP-007), then the orchestrator updates this table and the change log.

| Tool | Target | Pinned (WP-002) | Source and notes |
|---|---|---|---|
| Starfield (dev copy) | 1.16.244, or the newer build current on the day WP-002 runs (§1.2 N9) | exe file version | Steam; copied once into `E:\SkipTracerDev\Stock Game\` (option A, §1.2 A2). Research confirms 1.16.244 as the latest known build; anything newer is [Unverified] until recorded. |
| Creation Kit | the build that matches the pinned game | `CreationKit.exe` file version | Steam app 2722710; installed or updated in the Steam folder first, then copied with the game so the two match (§1.2 O4, N6) |
| Papyrus compiler, Archive2 | shipped with the pinned CK | file versions | never updated separately |
| CKPE | latest release for the pinned CK | version | approved (§1.2 O4, D220). WP-002 records its patch list, incl. `AllowSaveESM`, which authoring mode A of §2.2 needs (final audit P-04) |
| SF1Edit | 4.1.5s (the xEdit Discord build used in Stephen's modlist sessions; the 2026-12-08 voice run recorded file version 4.1.5.0) | file version and SHA-256 | source: the one file Stephen names (§1.2 N11). The research also mentions 4.1.5o and a possible 4.1.6, and 4.1.5r exists (November 2026, final audit P-04); none is used unless WP-002 finds 4.1.5s cannot load the pinned game. Known 4.1.5s gaps: GPOF, GPOG, RELA unknown; TMLM parse errors (skip TMLM): terminal text is reviewed from a CK export and linted from its source sheet until a build parses TMLM (final audit P-07, RT-29). |
| Spriggit CLI | newest release that passes WP-004's round-trip gate (0.41.x as of the final audit, P-04) | version | research has only release titles [T]; one-way (plugin to text) until it passes; if no version passes, the §2.2 fallback stays the mode |
| MO2 | 2.5.2 portable, or the current stable release if WP-002 finds 2.5.2 outdated, plus the drvictorvs Starfield plugin fix | version | fresh download from the official release pages (§1.2 O7, D220) |
| Node.js | 22 LTS (16 or newer works for unlazy) | `node --version` on bor | the cloud has Node 22 |
| Python | 3.12 or newer, `py` launcher, venv `E:\SkipTracerDev\repo\.venv\` | `py -3 --version` | §1.2 N7; packages pinned in `tools/pc/requirements.txt` |
| git (no git-lfs, §1.2 O3) | current release | `git --version` | §1.2 N7 (D220) |
| OBS portable | 28 or newer (built-in websocket) | version | §1.2 A3 |
| PresentMon CLI | current release | version | §1.2 A3 |
| unlazy | commit `16671491f6679ad9378f52604d3bc2415b4120c7` | SHA-256 list in `tools/unlazy/UPSTREAM` | MIT; vendored by WP-003 |
| Wwise (added by the final audit, P-47, VO-10) | the version WP-023 confirms (community practice: 2021.1.14.8108 with the CK's own Wwise project) | version | Audiokinetic account and launcher (§1.2 N18, N14); conversion settings in `docs/voice-conversion.md` |
| FaceFX compiler (P-47) | ships with the pinned CK (`Audio > Run FaceFX Compiler`) | CK version | no CK command-line switch was found [Src], so batch lip generation is unproven until WP-023 |
| `.wem` decoder, Starfield Voice Tool (P-47, TP-10) | vgmstream r2168 and Starfield Voice Tool 0.10.1, as in the 2026-12-08 voice run | version | already on bor under `E:\SFVoiceWork\tools\` (§1.2 O6) |
| Audio packages for the splice builder (P-45) | pinned in `tools/voice/requirements.txt` (plain signal processing, no ML) | version | §1.2 A3 covers Python packages |
| Archive2 options (TP-10, P-09) | per archive, as `tools/build.ps1` calls them | recorded command lines | set by WP-007 after WP-023's packed-voice result |
