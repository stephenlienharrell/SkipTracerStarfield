# WP-019 on bor: the run for leaf-wp-019.2 (G-18 cruise exit, G-30 PCM overlays)

Written by leaf-wp-019.1 (cloud, 2026-12-20). Ledger: `tests/gates/WP-019/leaf-wp-019.2.md`. Background and the
reasons for each step: `docs/parts/WP-019/research.md`. Every command runs in **cmd.exe** (the shell WP-002
recorded) from `E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`.

| Part | What | Window | Who | Time |
|---|---|---|---|---|
| A | build, SF1Edit lookups, compile, deploy | windowless (Stephen may use the PC) | Claude | about 25 min |
| B1 | the overlay test plugin in the Creation Kit | **needs the screen**: CK GUI | computer-use block or Stephen | about 40 min |
| B2 | collect and dump the CK plugin | windowless | Claude | about 5 min |
| B3 | one game session with a pilot | **needs the screen**: flying | computer-use block or Stephen, "PC free" | about 30-45 min |
| C | decide, record, commit | windowless | Claude | about 10 min |

Why the screen (MASTER-PLAN text-only rule, `docs/parts/WP-141/gui-step-map.md` row WP-019 "CU block"): no Papyrus
call starts cruise mode (READ, `research.md` §1), so a pilot must engage it; and the PCM overlay is editor content
(an overlay worldspace, its location and a Planet Content Manager node) that the records generator cannot write yet
(§2), so it is made in the CK window. Everything else is text only.

Rules: binaries never enter git (only hashes); `Starfield.esm` and the official masters are only read; MO2 must be
closed for `deploy`, `collect-pcm` and `run`; the dev-only plugins `SkTr_Proto_WP019.esm` (MO2 mod
`SkTr-Proto-WP019`) and `SkTr_Proto_WP019_PCM.esm` (MO2 mod `SkTr-Proto-WP019-PCM`) are enabled only for the session
(sktr_game.py turns them on and restores the lists) and in the profile `SkTr-ck` during B1-B2; every gate's evidence is
under `tests\gates\WP-019\evidence\`. Gate-check output goes into the repo only through the redacting wrapper (C3).
The pilot never opens the console during B3 (a console command would not be the Planet Content Manager placing our
content, and the timers pause while it is open).

## Part A: windowless (start at once), about 25 min

### A0 Branch and ledger
```
git fetch origin
git checkout wp-019-cruise-pcm
git pull --ff-only
if not exist tests\gates\WP-019\evidence mkdir tests\gates\WP-019\evidence
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-019\leaf-wp-019.2.md
```
Must print `LEDGER LINT OK manual=0`. Gates: B0

### A1 Build the harness plugin (frozen lock, no game data)
```
.venv\Scripts\python.exe tests\gates\WP-019\bor\wp019_runs.py build
node tools\gates\wp-019\check-bor-evidence.mjs --build
```
`BUILD OK SkTr_Proto_WP019.esm <sha256>` (plugin in `E:\SkipTracerDev\scratch\WP019\out\`, hash in
`tests\gates\WP-019\proto\SkTr_Proto_WP019.esm.sha256`), then `BUILD EVIDENCE OK`. Gates: B1

### A2 SF1Edit lookups: the vanilla PCM tree and the interdiction quests (full load order, read-only)
```
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\pc\xedit\SkTr_WP019Lookups.pas -ProfileName SkTr-dev -Timeout 3600 -Out tests\gates\WP-019\evidence\lookups.txt
node tools\gates\wp-019\check-lookups.mjs --out tests\gates\WP-019\evidence\lookups-summary.txt
```
No `-Short`: the Free Lanes records are in the official `SFBGS00D.esm`, which the engine always loads (we only read
it, never master it, D214). The script walks every record once for the `NAMED` lines (EditorIDs with Cruise or
Interdict), so allow up to an hour. The checker prints up to five `EXAMPLE` lines and
`LOOKUPS RECORDED nodes=... route=<prtn-only|parent-list|mixed|none> ... sat=...`. **Write down for B1**: the route,
and the vanilla branch (PCBN) that the vanilla overlay content nodes (content `WRLD:...`) hang under, from
`lookups.txt` (`NODE sig=PCCN ... content=WRLD:...` lines; their `parent=` field); prefer a branch with no conditions
such as `PCM_BlockCreation_OEWorlds_Natural` if it is there. If the checker fails on an element name, report the
line; do not edit the script on bor. If it says `SFBGS00D.esm was not loaded`, the profile's `plugins.txt` does not
list the official add-on masters for SF1Edit: report it, do not change the profile. Gates: B2

### A3 Compile the harness and the overlay probe (the build's compiler, never -release)
```
.venv\Scripts\python.exe tests\gates\WP-019\bor\wp019_runs.py compile
node tools\gates\wp-019\check-bor-evidence.mjs --compile
```
`COMPILE OK scripts=2`, then `COMPILE EVIDENCE OK`. A compile error is reported with
`tests\gates\WP-019\evidence\compile.txt`, not fixed here (the cloud checker passed both). Gates: B3

### A4 Deploy (MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-019\bor\wp019_runs.py deploy
node tools\gates\wp-019\check-bor-evidence.mjs --deploy
```
`DEPLOY OK SkTr-Proto-WP019 SkTr-Proto-WP019-PCM`, then `DEPLOY EVIDENCE OK`. The PCM mod now holds the probe script
(`Scripts\SkTr_Proto019_OverlayProbe.pex` and its source) for the CK. Gates: B4

## Part B: needs the screen (computer-use block or Stephen)

### B1 The overlay test plugin in the Creation Kit (CK GUI), about 40 min
The only CK step of WP-019. Name every new record exactly as below (the B2 checker looks for these EditorIDs).
1. In MO2 enable the mod `SkTr-Proto-WP019-PCM` in the profile `SkTr-ck`; keep `SkTr-Proto-WP019` off there.
2. Start the CK through MO2 (profile `SkTr-ck`). File > Data: tick `Starfield.esm` (and `SFBGS003.esm` if it is
   listed), no active file, OK. Write the load warnings into the run notes.
3. Keyword `SkTr_Proto019_OverlayKW` (new, type None).
4. Activator `SkTr_Proto019_OverlayProbeAct`: a new activator with any small vanilla model (a beacon or a crate);
   Scripts: add `SkTr_Proto019_OverlayProbe`; properties `LocTypeOverlay` = the vanilla keyword `LocTypeOverlay`,
   `TestKeyword` = `SkTr_Proto019_OverlayKW` (`LogName` keeps its default).
5. Location `SkTr_Proto019_OverlayLoc`: keywords `LocTypeOE_Keyword`, `LocTypeOverlay`, `SkTr_Proto019_OverlayKW`
   (the community PCM tutorial, `research.md` §2).
6. The overlay: a new overlay worldspace `SkTr_Proto019_OverlayWorld` cut the way the tutorial describes (a small
   terrain overlay), its Location `SkTr_Proto019_OverlayLoc`, with the component
   `BGSPlanetContentManagerContentProperties_Component` (minimum density chance 1.0, number of times allowed as high
   as the CK lets it). Place one `SkTr_Proto019_OverlayProbeAct` near the overlay centre. If the CK cannot make the
   overlay worldspace, use a Pack-In `SkTr_Proto019_OverlayPackIn` holding the probe reference instead, with
   `SkTr_Proto019_OverlayLoc` as its forced location, and say so in the run notes (G-30 may then answer Partial).
7. Planet Content Manager: under the vanilla branch written down in A2, add a content node
   `SkTr_Proto019_OverlayNode` whose content is `SkTr_Proto019_OverlayWorld` (or the pack-in). Do not edit any
   vanilla node.
8. File > Save as `SkTr_Proto_WP019_PCM.esm`; close the CK. Keep MO2 closed afterwards.
If the CK offers no way to add a content node under a vanilla branch, stop and write what it showed into the run
notes (B5-B6, B9 stay unmet; G-30 takes the question to WP-038).

### B2 Collect and dump the CK plugin (windowless), about 5 min
```
.venv\Scripts\python.exe tests\gates\WP-019\bor\wp019_runs.py collect-pcm
node tools\gates\wp-019\check-bor-evidence.mjs --collect
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_DumpRecords.pas -ProfileName SkTr-ck -Out tests\gates\WP-019\evidence\pcm-dump.txt
node tools\gates\wp-019\check-pcm-dump.mjs
```
`COLLECT OK SkTr_Proto_WP019_PCM.esm <sha256>` (exit 3 lists files the CK left in `overwrite`: report them and move
our own leftovers into the PCM mod, nothing else), then `COLLECT EVIDENCE OK`; the dump covers every `SkTr*` plugin of
the profile; the last must print `PCM PLUGIN OK own=... overrides=0 ...`. **If it lists an override** (the CK wrote
the vanilla branch with our node in its list): open SF1Edit (GUI, same block, profile `SkTr-ck`), remove only the
override records from `SkTr_Proto_WP019_PCM.esm`, save, and run B2 again; record in the run notes that the CK wrote
the override (that is a finding for the handbook). Then disable `SkTr-Proto-WP019-PCM` in `SkTr-ck` again.
Gates: B5, B6

### B3 The game session with a pilot (PC free), about 30-45 min
Before B3: MO2, the game, the CK and SF1Edit closed; MO2 `overwrite` empty. `<SAVE>` is a library save in which the
player owns a home ship and the cruise tutorial is done (past the Lodge in MQ101); Stephen names it (see "What needs
Stephen").
```
.venv\Scripts\python.exe tests\gates\WP-019\bor\wp019_runs.py run --save <SAVE> --with-pcm
```
The pilot, in the game window:
1. Board the home ship and take off to orbit (skip if the save is in space).
2. **Cruise**: open the in-system cruise (Free Lanes cruise mode) towards any body in the system and keep it on. The
   harness waits up to 20 minutes for it. Within about 15 seconds of the cruise starting, the ship should drop out of
   cruise and a copy of your own ship should grav-jump in about 300 m ahead and jump away about 15 seconds later
   (the interdiction pattern; it does not attack).
3. **Re-entry**: within 3 minutes, engage cruise once more (this checks that cruise works again after our exit);
   then end it normally.
4. **Overlays**: land at 5 new sites (5 landings from orbit; new landing spots on a planet with plain wilderness are
   best), and on each walk or look around for about a minute. If you see an unfamiliar small structure with the
   probe activator, walk up to it. The harness counts the landings and quits the game by itself after the fifth.
5. Never open the console. If the game crashes, report it and restart B3 once.
The run must end `RUN EXIT 0`. Evidence: `tests\gates\WP-019\evidence\session\` (user log `SkTr_Harness019.user.log`,
Papyrus SkTr lines, exit.txt, LOCALAPPDATA records) and `tests\gates\WP-019\evidence\run-console.txt`. Exit 1 with a
DONE line is still a result; exit 5 or 7 is reported, not retried more than once. If B1 could not be done, run B3
without `--with-pcm` (cruise only; G-30 stays open) and say so. Gates: B7

## Part C: windowless, about 10 min

### C1 Decide G-18 and G-30
```
node tools\gates\wp-019\check-bor-evidence.mjs --session --pcm
node tools\gates\wp-019\check-session.mjs --g18 --out tests\gates\WP-019\evidence\g18-result.txt
node tools\gates\wp-019\check-session.mjs --g30 --out tests\gates\WP-019\evidence\g30-result.txt
```
`SESSION EVIDENCE OK`; then `G18 ANSWER <Yes|Partial|No> method=...` and `G30 ANSWER <Yes|Partial|No> landings=...`.
A `NO ANSWER` line means the session did not test the question (cruise never engaged, fewer than 5 landings with no
overlay): repeat B3 once, then report. Any answer, No included, is a result: do not edit the evidence or the
checkers. Gates: B7, B8, B9

### C2 Record the answers
```
node tools\gates\wp-019\record-answer.mjs
node tools\gates\wp-019\record-answer.mjs --check
```
Writes `tests\gates\WP-019\evidence\answer.json` (G-18 and G-30 answers, their branches, the vanilla PCM route) and
prints `ANSWER RECORDED G18=... G30=... route=...` twice. Gates: B10

### C3 Gate check (redacted), commit, push
```
node tools\gates\wp-200\redact-gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-019\leaf-wp-019.2.md --out tests\gates\WP-019\evidence\gate-check-leaf-wp-019.2.txt
git add tests\gates\WP-019 docs\parts\WP-019
git commit -m "WP-019 bor: cruise exit and PCM overlay evidence"
git push origin wp-019-cruise-pcm
```
The gate check must print `ALL MET`. Tell Stephen the PC is his again (the game, MO2, the CK and SF1Edit closed;
`overwrite` empty). Gates: B0

## What needs Stephen

- **A save** for B3: the name of a library save with a home ship and cruise unlocked (or 5 minutes to make one: load
  any save past the Lodge, board the ship, `save WP019-SHIP` in the console, quit).
- **"PC free"** for B1 and B3, and the computer-use access card for the block (or he flies B3 himself: about 30
  minutes, steps above).
- Nothing to decide now. If G-18 or G-30 answers No or Partial, the fallback goes to WP-038 under its gate row; the
  G-30 fallback (hideouts as interiors from our own map markers) is the gate table's, and G-61's fallback (ship
  landings only at PCM overlay sites) depends on this answer.
