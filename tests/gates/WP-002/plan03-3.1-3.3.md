# Snapshot: plan/03-claude-run-playtests.md §3.1-§3.3

Cut by tools/gates/wp-002/check-snapshots.mjs for leaf-wp-002.1; the WP-002 gate scripts read their targets from here. Do not edit by hand.

### 3.1 Layout (approved by Stephen 2026-12-09, §15.1; MASTER-PLAN §1.2 A1; profiles `SkTr-ck` and `SkTr-base` and the mod `SkipTracer-work` added inside the approved folder by the final engine audit)
```
E:\SkipTracerDev\
  MO2\                      portable MO2 (version pinned in MASTER-PLAN §2.11) + the drvictorvs Starfield plugin fix
    profiles\SkTr-dev\      vanilla + DLC + SFBGS003 + owned Creations + SkipTracer (installed from the tagged zip); local saves and local INIs on
    profiles\SkTr-vanilla\  same without SkipTracer (A/B baseline; also the vanilla log baseline and the vanilla save-size runs, §4.4)
    profiles\SkTr-fresh\    packed-clean install: recreated from its template at the start of every epoch for `E<n>-F00` (§6.6; was E1-F05 only; audit P-08, TP-04)
    profiles\SkTr-ck\       Creation Kit only: plugins.txt holds Starfield.esm, SFBGS003.esm and SkipTracer.esm (plus a BlueprintShips file only if a gate says so); mod SkipTracer-work enabled here only (audit P-02, TP-02)
    profiles\SkTr-base\     base game and SFBGS003 only (no Shattered Space, no sfta): the "without" half of the optional-content lines and the save NEW-BASE (audit TP-23)
    profiles\SkTr-compat\   E8 only, plus the E3 community-patch smoke: compatibility set (Creation-safe, no SFSE)
    mods\  overwrite\  downloads\   (mods\ holds Owned-Creations-<date>, the hashed snapshot of sfta01-06 and the Trackers content, §3.2; and SkipTracer-work, the CK's working files: loose ESM, Scripts\, Scripts\Source\ incl. fragments, FaceGen, voice; never enabled in a test profile)
  Stock Game\               game files and the CK for this instance (option A, chosen; §3.2)
  Tools\SF1Edit\            SF1Edit64.exe (xEdit 4.1.5s; Stephen places it or names the one file Claude may copy, MASTER-PLAN §1.2 N11; its SHA-256 goes in §2.11)
  Tools\Spriggit\           Spriggit CLI (pinned; approved, MASTER-PLAN §1.2 O4, D220)
  Tools\OBS\                OBS portable (approved 2026-12-09, §4.3)
  Tools\PresentMon\         PresentMon CLI (approved 2026-12-09, §4.4)
  repo\                     the project repo checkout (tools\pc\, tests\)
  SaveLibrary\<code>\       library saves + meta.json (§7)
  evidence\                 working copy; packs are copied to repo tests\evidence\
  backup\                   save and profile backups
  CHANGELOG-bor.md
```

### 3.2 Game files (Stephen chose option A, a separate copy, 2026-12-09)
- **Option A, own copy (chosen).** Copy the Steam install to `E:\SkipTracerDev\Stock Game\` once (about 130-150 GB with Shattered Space [Inferred: size not measured]). Steam updates cannot touch it, and nothing is shared with the Wabbajack instance. The CK is installed or updated in the Steam folder first and copied with the game so the two builds match (MASTER-PLAN §2.11; §1.2 O4, N6). WP-002 measures free space first (§1.2 N10).
- **Option B, point at the Steam install, read-only use** (not chosen; the fallback only if the CK will not run from the copy, MASTER-PLAN §2.11). No disk cost; MO2's virtual file system keeps mods out of the game folder. Risk: a Steam update changes the game mid-cycle, so auto-update must stay off.
- Never use the Wabbajack list's own Stock Game folder.
- Creations bought in game (sfta01-06, Trackers Alliance content) live under `Documents\My Games\Starfield\Data\` and are shared with Stephen's normal game. Claude only reads them there. WP-002 copies their plugins and archives into the dev MO2 as a read-only mod (`Owned-Creations-<date>`) and records their hashes, so Stephen's own play cannot change them under a test cycle; every preflight compares the hashes (§6.1). The dev profile enables or disables them in its own `plugins.txt` (E4-S02, E8-S02).

### 3.3 Profile settings
- Local saves on (saves go to `MO2\profiles\<profile>\saves\`, away from Stephen's own saves) and local INIs on. [Inferred: WP-002 confirms the drvictorvs Starfield plugin supports profile-local `StarfieldCustom.ini` and saves.] **If profile-local saves or INIs do not work, WP-002 stops and reports; Stephen's own saves and INIs are never swapped or restored around a session** (§2 rule 11; audit P-55, TP-33; the old backup-and-restore fallback is removed).
- `StarfieldCustom.ini` (dev profiles only):
  ```
  [Papyrus]
  bEnableLogging=1
  bEnableTrace=1
  bLoadDebugInformation=1
  [General]
  bAlwaysActive=1
  bPauseOnAltTab=0
  sStartingConsoleCommand=
  ```
  `sStartingConsoleCommand` is set per run: `coc SkTr_TestCell` for test-cell runs, `bat sktr_boot` for runs that start from a batch file (§8.2), empty for save-based runs and always empty for Stephen's sessions. It is also the way an unattended run starts with no computer use (FH-10, §11): the dev title screen ignores computer-use input (FH-5), and `sStartingConsoleCommand=bat sktr_<ID>` reaches the test state by itself; WP-008 verifies what such a batch file can do (`coc`, `load`, then starting a `dbg seq`).
  `SkTr-fresh` gets a `StarfieldCustom.ini` holding only the three `[Papyrus]` lines above, so the packed-clean install runs as close to a player's setup as logging allows (audit P-08, TP-04).
- Loose files: WP-002 records whether loose files load without `[Archive] bInvalidateOlderFiles=1` and `sResourceDataDirsFinal=`. If those lines are needed, they go in `SkTr-ck` only; test profiles never carry them (audit TP-04).
- In-game settings for every Claude session: dialogue and general subtitles on (subtitles are how a silent or placeholder line is seen; audit VO-20). For voice lines (`sktr_audio.py level`): music 0, effects 0, voice 100 (audit TP-27).
- Display: borderless windowed at a fixed resolution, so screenshots work and are the same size every time.
- `lockedorder.txt` for every plugin; CRLF.
- An MO2 executable entry "Starfield (dev)" pointing at `Starfield.exe` (never `sfse_loader.exe`), and "SF1Edit (dev)" with `-D:"E:\SkipTracerDev\Stock Game\Data\"` and `-P:"E:\SkipTracerDev\MO2\profiles\SkTr-dev\plugins.txt"`.
- **Creation Kit (audit P-02, TP-02).** An MO2 executable entry "Creation Kit (dev)": `Stock Game\CreationKit.exe`, Steam AppID override 2722710, used with profile `SkTr-ck` only. One community page says not to launch the CK from MO2; WP-002 settles it and records the answer in `docs/toolchain.md` (if MO2 launch fails, the CK runs from the dev copy directly against the same work mod, and the harvest in §6.5 still applies). CK settings block, written into `docs/toolchain.md` by WP-002 with the exact text and file location: `CreationKitCustom.ini` with the Papyrus script source folder and compiled folder, multiple-master loading, FaceGen export, and `[Materials] bUseCompiledDB=0` only if WP-002 finds it needed [Inferred: exact keys confirmed by WP-002 on bor]. CKPE (MASTER-PLAN §1.2 O4) sits beside `CreationKit.exe` in the dev copy's root [Inferred: confirmed by WP-002], a written exception to §2 rule 3; WP-002 gate: with CKPE installed, `Starfield.exe` started from the dev copy loads no CKPE module (module list of the running process).
- Papyrus compile: the CK's compiler, **without** `-release` and `-final` (MASTER-PLAN §2.5; audit P-01). The `.pex` that is tested is the `.pex` that ships.
