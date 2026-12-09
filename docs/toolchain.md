# Toolchain

Every tool version the build and the PC gates use, from `plan/MASTER-PLAN.md` §2.11 (project files). WP-002 fills the **Pinned** column with the exact build it finds on bor (file version or `--version` output; SHA-256 where the column says so) and its gate compares what is installed with this table. A tool changes only by a logged re-pin: update, record, re-run the patch-watch list (WP-007), then the orchestrator updates §2.11, this file and the plan change log.

Owner: the orchestrator (MASTER-PLAN §1.1 rule 4). WP-003 created this skeleton on 2026-12-09 with every Pinned cell empty; WP-002 writes its values to `docs/parts/WP-002/toolchain.md` and WP-004 its Spriggit version and folder layout to `docs/parts/WP-004/toolchain.md`, and the orchestrator merges them. AgentCreationKit is not used (§1.2 N8, D220).

## Pins

| Tool | Target | Pinned | What WP-002 records | Source and notes |
|---|---|---|---|---|
| Starfield (dev copy) | 1.16.244, or the newer build current on the day WP-002 runs (§1.2 N9) |  | exe file version | Steam; copied once into `E:\SkipTracerDev\Stock Game\` (option A, §1.2 A2). Research confirms 1.16.244 as the latest known build; anything newer is [Unverified] until recorded. |
| Creation Kit | the build that matches the pinned game |  | `CreationKit.exe` file version | Steam app 2722710; installed or updated in the Steam folder first, then copied with the game so the two match (§1.2 O4, N6) |
| Papyrus compiler, Archive2 | shipped with the pinned CK |  | file versions | never updated separately |
| CKPE | latest release for the pinned CK |  | version | approved (§1.2 O4, D220). WP-002 records its patch list, incl. `AllowSaveESM`, which authoring mode A of §2.2 needs (final audit P-04) |
| SF1Edit | 4.1.5s (the xEdit Discord build used in Stephen's modlist sessions; the 2026-12-08 voice run recorded file version 4.1.5.0) |  | file version and SHA-256 | source: the one file Stephen names (§1.2 N11). The research also mentions 4.1.5o and a possible 4.1.6, and 4.1.5r exists (November 2026, final audit P-04); none is used unless WP-002 finds 4.1.5s cannot load the pinned game. Known 4.1.5s gaps: GPOF, GPOG, RELA unknown; TMLM parse errors (skip TMLM): terminal text is reviewed from a CK export and linted from its source sheet until a build parses TMLM (final audit P-07, RT-29). |
| Spriggit CLI | newest release that passes WP-004's round-trip gate (0.41.x as of the final audit, P-04) |  | version | research has only release titles [T]; one-way (plugin to text) until it passes; if no version passes, the §2.2 fallback stays the mode |
| MO2 | 2.5.2 portable, or the current stable release if WP-002 finds 2.5.2 outdated, plus the drvictorvs Starfield plugin fix |  | version | fresh download from the official release pages (§1.2 O7, D220) |
| Node.js | 22 LTS (16 or newer works for unlazy) |  | `node --version` on bor | the cloud has Node 22 |
| Python | 3.12 or newer, `py` launcher, venv `E:\SkipTracerDev\repo\.venv\` |  | `py -3 --version` | §1.2 N7; packages pinned in `tools/pc/requirements.txt` |
| git (no git-lfs, §1.2 O3) | current release |  | `git --version` | §1.2 N7 (D220) |
| OBS portable | 28 or newer (built-in websocket) |  | version | §1.2 A3 |
| PresentMon CLI | current release |  | version | §1.2 A3 |
| unlazy | commit `16671491f6679ad9378f52604d3bc2415b4120c7` |  | SHA-256 list in `tools/unlazy/UPSTREAM` | MIT; vendored by WP-003 |
| Wwise (added by the final audit, P-47, VO-10) | the version WP-023 confirms (community practice: 2021.1.14.8108 with the CK's own Wwise project) |  | version | Audiokinetic account and launcher (§1.2 N18, N14); conversion settings in `docs/voice-conversion.md` |
| FaceFX compiler (P-47) | ships with the pinned CK (`Audio > Run FaceFX Compiler`) |  | CK version | no CK command-line switch was found [Src], so batch lip generation is unproven until WP-023 |
| `.wem` decoder, Starfield Voice Tool (P-47, TP-10) | vgmstream r2168 and Starfield Voice Tool 0.10.1, as in the 2026-12-08 voice run |  | version | already on bor under `E:\SFVoiceWork\tools\` (§1.2 O6) |
| Audio packages for the splice builder (P-45) | pinned in `tools/voice/requirements.txt` (plain signal processing, no ML) |  | version | §1.2 A3 covers Python packages |
| Archive2 options (TP-10, P-09) | per archive, as `tools/build.ps1` calls them |  | recorded command lines | set by WP-007 after WP-023's packed-voice result |

## Recorded shell and launchers on bor (WP-002, first step)

PC gates run from one recorded shell and PATH; a re-verify from another shell or PATH is a failed verification, not evidence (MASTER-PLAN §1.1 "PC gates and Windows"). Never a bare `python3` on bor (it may be the Microsoft Store stub).

| Item | Value | Recorded by | Date |
|---|---|---|---|
| Shell for gate-check (`--shell`, default cmd.exe) |  | WP-002 |  |
| PATH digest (SHA-256 of the PATH string the approvals are bound to) |  | WP-002 |  |
| Node (`node --version`, full path) |  | WP-002 |  |
| Python launcher (venv `E:\SkipTracerDev\repo\.venv\Scripts\python.exe` or `py -3`) |  | WP-002 |  |
| git (`git --version`, full path) |  | WP-002 |  |
| Steam install path (source of the game copy, §1.2 O6) |  | WP-002 |  |
| Dev MO2 instance (`E:\SkipTracerDev\`) |  | WP-002 |  |
| Night-run settings (sleep, lock, Windows Update, crash dumps, audio output; §1.2 N15) |  | WP-002 |  |

## Game-update freeze policy (from §2.11)

- The dev copy never updates by itself. Stephen's own Steam copy keeps updating; that does not touch the dev copy.
- **Owned Creations.** sfta01-06 and the Trackers content live in `Documents\My Games\Starfield\Data\`, shared with Stephen's normal game, so his own play can update them. WP-002 snapshots their plugins and archives into the dev MO2 as a read-only mod (`Owned-Creations-<date>`) and records their hashes. Every session preflight (`plan/03` §6.1) compares the hashes; a change stops the session like a game update. [Inferred: confirm at setup whether the game also reads `My Games\Starfield\Data\` directly when run through MO2; if it does, the hash check is what protects the run.]
- **Re-pin.** When Bethesda patches the game or the CK, the orchestrator re-pins only between milestones (§1.2 N9, D220), never in the middle of one or of a batch: update the Steam copy and the CK, copy both again, re-run the patch-watch list (WP-007, incl. the voice reference-integrity check, final audit VO-26) and the smoke test (`plan/03` §6.2), load every library save once on the new build and save it under a new name with both builds in its `meta.json`, rebuilding any that fails (final audit P-53, TP-32), then record the new pins here and in `docs/toolchain.md`. Gates that the list marks as likely to break are re-run before any new PC work.
- If the CK will not start from the copied folder (§1.2 N6), fallback: run the CK from the Steam folder with Steam auto-update off for Starfield during PC batches, and check the Steam build against the pin at every preflight.
