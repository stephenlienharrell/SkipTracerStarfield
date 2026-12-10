# WP-005 on bor: the run for leaf-wp-005.2

Written by leaf-wp-005.1 (cloud, 2026-12-10). Ledger: `tests/gates/WP-005/leaf-wp-005.2.md`. Every command runs in
**cmd.exe** (the shell WP-002 recorded) from `E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`.
Part A and Part C are windowless (they can run while Stephen uses the PC). Part B opens SF1Edit once (X1, met) and the
game eleven times in a row (X2), all through scripts with no window input; it runs **only after Stephen says "PC free"**,
and everything it opens closes itself (or is closed) before it ends. Nothing here starts the Creation Kit. Stephen's own
step (S1, a New Game from the menu) is separate and runs whenever he likes.

Time: Part A about 15 min, Part B about 40 min (the game chain; SF1Edit and the optional journal session are extra),
Part C about 10 min. Stephen's S1 is his own play time (to the point the Frontier is his ship).

## Where it stands (fix of 2026-12-10, after the first bor run) and what to run next

The first run (commits ccfded8 and b053677) met B0, B1, B2, B4-B10, B17, B25, B26 (13 of 27). It stopped in the game
chain: every dev start is a `coc` start, a coc start skips MQ101, so the player had **no home ship**; SkTr_Core waits for
one (MASTER-PLAN 2.10), the harness logged `homeship=None` and `core-ready|FAIL` after 5 minutes in scratch and in
midsave, and every later session loads saves made from that start. B3 (and through build.ps1, B23/B24) was blocked by
the old own-FormID rule of `tools\build\esm.mjs`.

Fixed in the repo (branch wp-005-core):
- `esm.mjs` takes the own FormID index from the number of FULL masters (01 with Starfield.esm + medium SFBGS003.esm),
  the rule the CK, the generator, SF1Edit and the game agree on. B3 and build.ps1's Node header check (B23/B24) use it.
- The dev harness gives every coc session the vanilla Frontier as home ship through the vanilla quest SQ_PlayerShip
  (`ResetHomeShip`, the way MQ101 hands the Frontier over; `GiveShip` in `SkTr_Harness005.psc` cites the vanilla lines,
  excerpt in `tests\gates\WP-005\vanilla-homeship-excerpt.md`). The vanilla session does it before it makes the base
  save `SkTr005_vanilla`, so midsave, reload1-5, quitb, shot and journal inherit the ship; scratch and flagsrel get it
  in their own session. Nothing of this ships (the harness never enters `scripts\Source` or the package). Evidence level
  READ until this run proves it: the user log must show `SKTR|H005|homeship-given|PASS` in vanilla, scratch and flagsrel.
- Core's wait itself stays: it is what MASTER-PLAN 2.10 asks ("retrying on a short timer until the player and the home
  ship exist", P-12), and it is right for a real player who installs before MQ101 hands over the Frontier: Core logs
  the wait once, polls on its own 5-second timer (no loop, no wait, nothing else blocked), keeps waiting across saves
  and loads, and initialises the moment the ship exists.

**Next sitting, in this order** (one windowless block, then one "PC free" block of about 40 min, then windowless again):
1. Windowless (Stephen may use the PC): A0; the second command of A2 (B3); A4 compile, A5 variants, A6 deploy (the
   harness changed; the plugin did not: A1, A3 and the first command of A2 need not run again).
2. PC free, about 40 min: X2 only (X1 is met and the plugin is unchanged). It starts by rebuilding the base save with
   the ship (session vanilla) and then runs every other session of the chain.
3. Windowless: C1 (B20), C2 (B23, B24, the real build.ps1), C3, C4.

Rules carried from the plan and WP-004: binaries never enter git (only hashes); MO2 must be closed for every
`sktr_mo2.ps1`, `sktr_game` and `wp005_runs.py deploy/run` call; the dev-only harness plugin `SkTr_Harness005.esm` lives
only in the MO2 mod `SkTr-Harness005` and is enabled only for each session (sktr_game.py turns it on and restores the
lists); the evidence of every gate is under `tests\gates\WP-005\evidence\`.

## Part A: windowless (start at once), about 15 min

### A0 Branch and folders
```
git fetch origin
git checkout wp-005-core
git pull --ff-only
if not exist tests\gates\WP-005\evidence mkdir tests\gates\WP-005\evidence
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-005\leaf-wp-005.2.md --manual B19
```
Gates: B0

### A1 Build SkipTracer.esm from plugin\records (frozen lock, WP-005 FormID block)
```
.venv\Scripts\python.exe tools\records\sktr_records.py build --frozen --out tools\records\out\wp005 > tests\gates\WP-005\evidence\build-core.txt 2>&1
```
`build-core.txt` must end `BUILD OK ...SkipTracer.esm` with `PLAN OK records=28 masters=Starfield.esm,SFBGS003.esm`
and `VERIFY OK`. If the C# writer refuses a field of `plugin\records\core.yaml`, stop and report the line.
Gates: B1

### A2 Record the hash, independent header check
```
node tools\gates\wp-004\record-esm.mjs --esm tools\records\out\wp005\SkipTracer.esm --record plugin\SkipTracer.esm.sha256 --manifest plugin\harvest-manifest.json
node tools\build\esm-check.mjs tools\records\out\wp005\SkipTracer.esm --masters Starfield.esm,SFBGS003.esm --reference "E:\SkipTracerDev\Stock Game\Data\SFBGS003.esm" > tests\gates\WP-005\evidence\esm-check-core.txt 2>&1
```
The second command must end `ESM HEADER OK records=28 own=28 ...` (own index 01 under the esm.mjs rule of
2026-12-10). It reads only the built file: re-run it after pulling the fix, without rebuilding.
Gates: B2, B3

### A3 Spriggit export, committed under plugin\SkipTracer (replaces the empty plugin's export)
```
.venv\Scripts\python.exe tools\records\sktr_records.py spriggit --plugin tools\records\out\wp005\SkipTracer.esm --work tools\records\out\wp005\spriggit --compare plugin\SkipTracer --update > tests\gates\WP-005\evidence\spriggit-core.txt 2>&1
.venv\Scripts\python.exe tools\records\sktr_records.py spriggit --plugin tools\records\out\wp005\SkipTracer.esm --work tools\records\out\wp005\spriggit --compare plugin\SkipTracer > tests\gates\WP-005\evidence\spriggit-core-compare.txt 2>&1
copy /Y tools\records\out\wp005\spriggit\spriggit-log.txt tests\gates\WP-005\evidence\spriggit-core-log.txt
node tools\gates\wp-005\check-memory-aliases.mjs --spriggit plugin\SkipTracer
```
The second must print `"exportDiff": []`; the last must print `MEMORY HAS NO ALIASES source=spriggit`. If it cannot
find `SkTr_Memory` in the export, report the folder names under `plugin\SkipTracer\Quests\` (the scan expects
`SkTr_Memory - 000804_SkipTracer.esm\RecordData.yaml`, the layout Spriggit 0.41 wrote in WP-141 run 141.5).
Gates: B4, B5, B6

### A4 Compile (the build's compiler, flags and imports from E:\SkipTracerDev\build.config.json)
```
.venv\Scripts\python.exe tests\gates\WP-005\bor\wp005_runs.py compile
```
Compiles every `.psc` under `scripts\Source` without `-release` (one call each), `SkTr\Log.psc` again with `-release`,
and the harness (which now names the vanilla `SQ_PlayerShipScript`, so it needs the vanilla sources of
`vanillaSourceDirs`; if its compile fails, report `evidence\compile\harness-SkTr_Harness005.psc.txt`).
Then, in seconds, check that the vanilla lines the harness relies on are the ones of the game on bor (give the
folder of `vanillaSourceDirs` that holds `SQ_PlayerShipScript.psc`):
```
node tools\gates\wp-005\check-homeship.mjs --vanilla "<that folder>" > tests\gates\WP-005\evidence\homeship-vanilla-lines.txt 2>&1
```
It must end `HOMESHIP OK ... vanilla=39 lines matched`; a mismatch means the PC's scripts differ from the cited
1.16.244 sources: report it before Part B (the harness may then call a function that is not there). Must end `COMPILE OK`. A compile error is reported with its log under `evidence\compile\`, not fixed here.

### A5 Harness plugin variants (one per session, same FormIDs)
```
.venv\Scripts\python.exe tests\gates\WP-005\bor\wp005_runs.py variants
```
Must end `VARIANTS OK` (thirteen builds of `SkTr_Harness005.esm` into `E:\SkipTracerDev\scratch\WP005\variants\`).

### A6 Deploy (MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-005\bor\wp005_runs.py deploy --esm tools\records\out\wp005\SkipTracer.esm
node tools\unlazy\scripts\gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-005\leaf-wp-005.2.md > tests\gates\WP-005\evidence\gate-check-partA.txt 2>&1
```
Copies the plugin and the dev `.pex` into the MO2 mod `SkipTracer-work` (WP-004's work mod; only its plugin and
`Scripts\` folder are replaced) and the harness `.pex` into `SkTr-Harness005`. The gate-check meets the Part A gates now.
Gates: B7

## Part B: PC free (the game chain; only after Stephen says "PC free"), about 40 min

Before X1: MO2, the game, the CK and SF1Edit closed; MO2 `overwrite` empty. The profile `SkTr-dev` must not have
`SkTr_Harness005.esm` active (the run refuses otherwise); `SkipTracer.esm` may be active.

### X1 SF1Edit readback (header gate, dump, split), about 5 min (met at b053677; run again only if the plugin changed)
```
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_HeaderGate.pas -ProfileName SkTr-dev -Short -Out tests\gates\WP-005\evidence\core-headergate.txt
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_DumpRecords.pas -ProfileName SkTr-dev -Short -Out tests\gates\WP-005\evidence\core-dump.txt
node tools\xedit\split-dump.mjs tests\gates\WP-005\evidence\core-dump.txt plugin\dump --file SkipTracer.esm
```
Gates: B8, B9, B10

### X2 The game sessions, about 40 min (eleven launches in a row, each quits itself)
```
.venv\Scripts\python.exe tests\gates\WP-005\bor\wp005_runs.py run > tests\gates\WP-005\evidence\runs-console.txt 2>&1
.venv\Scripts\python.exe tests\gates\WP-005\bor\wp005_runs.py status
```
The chain (wp005_runs.py docstring): vanilla (coc NewAtlantisSpaceport, plugin off, the harness gives the home ship,
then saves: the base save), scratch (coc, plugin on, home ship given),
midsave (load the vanilla save, plugin on, save), reload1-reload5 (each loads that save; reload5 saves), quitb (loads
reload5's save, turns debug mode on, saves), shot (loads that save: the debug notice shows on load; ten window
captures, no input), flagsrel (coc again with the `-release` Log.pex, home ship given). Each is one `sktr_game.py` session (bat start,
harness log, self quit, ContentCatalog backup and restore). It stops at the first failed session; `status` shows which.
- A save is missing (exit 8): `Game.RequestSaveByName` may do nothing in retail. Rebuild the variants with the other
  save call and go on from that session: `wp005_runs.py variants --save-method request`, then
  `wp005_runs.py run --from <session>`.
- Check the home ship first: `findstr /C:"homeship-given" tests\gates\WP-005\evidence\sessions\vanilla\SkTr_Harness005.user.log`
  must show `|PASS`. If vanilla stops with `homeship-given|FAIL` or `homeship-quest|FAIL` (the harness then makes no
  base save), do not retry or improvise: the fallback base save is a save of Stephen's own New Game past the point
  the Frontier is his ship (open item N25; the WP-008 `NEW` save once it exists), made with SkipTracer.esm off. Copy it
  into the profile's saves folder, then run the chain on it (its file name without `.sfs`):
  `wp005_runs.py run --base-save <save name> --keep-going > tests\gates\WP-005\evidence\runs-console.txt 2>&1`.
  The vanilla session then loads that save instead of a coc start and saves it again as the base save. scratch and
  flagsrel stay coc starts: if they fail `homeship-given` too, B12 and B20 stay unmet and are reported (no substitute).
- scratch or flagsrel fails `core-ready` although `homeship-given|PASS`: report it with the user log and the Papyrus
  log (Core's `[Core]` lines); do not work around it.
Then, from the evidence (the gate-check of C4 re-runs them):
```
node tools\gates\wp-005\check-sessions.mjs --sessions vanilla,scratch,midsave,reload1,reload2,reload3,reload4,reload5,quitb,shot,flagsrel
```
B19 (manual): open the PNGs that `evidence\sessions\shot\shots.txt` lists (they stay on bor under
`E:\SkipTracerDev\evidence\E1\`) and say whether one shows the "Skip Tracer debug" HUD notice; record the file name
and the answer in B19's EVIDENCE line (`manual-review: <who> <date>, <png>, <what it shows>`).
Gates: B11, B12, B13, B14, B15, B16, B17, B18, B19

### X3 Journal (optional now; about 5 min; needs one person or a computer-use session at the PC)
```
.venv\Scripts\python.exe tests\gates\WP-005\bor\wp005_runs.py run --only journal
```
The harness holds the loaded game for four minutes after `hold-now`. In that time open the journal (Quests) and take
one screenshot of the quest list (`tools\pc\sktr_shot.py WP005 journal --epoch E1 --window Starfield.exe`). No Skip
Tracer entry may show. The game quits itself afterwards. Record the PNG name and what it shows in WP-008 carried gate WP005-B21. If nobody can
open the journal now, leave WP-008 carried gate WP005-B21 pending for Stephen's S1 sitting.
Gates: none here (carried to WP-008)

### Then
Tell Stephen the PC is his again (the game, MO2 and SF1Edit closed).

## Stephen's step S1 (the menu New Game, open item N25; whenever he likes)

```
.venv\Scripts\python.exe tests\gates\WP-005\bor\wp005_runs.py run --only newgame
```
The game starts at the main menu through MO2 with the plugin and the harness on. Stephen clicks New Game and plays
until the Frontier is his ship (Core waits for the player's home ship before it initialises anything). The harness
waits up to 50 minutes for Core, checks it, and quits the game by itself, which ends the session. Then Claude (or
anyone) checks the log and records WP-008 carried gate WP005-B22's EVIDENCE with the two outputs:
```
node tools\gates\wp-005\check-sessions.mjs --sessions newgame --mode newgame:FIRST
node tools\gates\wp-005\check-init-log.mjs tests\gates\WP-005\evidence\sessions\newgame\papyrus.log
```
Until then WP-008 carried gate WP005-B22 stays pending ("not run"). A coc start never stands in for it.
Gates: none here (carried to WP-008)

## Part C: windowless, after Part B, about 10 min

### C1 Record the compile-flags pair
```
node tools\gates\wp-005\check-compile-flags.mjs --emit
```
Paste the two printed table rows unchanged under "Results" in `docs\parts\WP-005\compile-flags.md`, replace the "Not
run yet" sentence, and write the "What it means" paragraph from the numbers (which lines the `-release` build dropped).
Run the command again: it must end `COMPILE FLAGS RECORDED`.
Gates: B20

### C2 A real dev build and its package listing
`tools\build.ps1` reads `E:\SkipTracerDev\build.config.json` (WP-004 C2 made it); `esmSource` is
`E:\SkipTracerDev\MO2\mods\SkipTracer-work`, where A6 put the plugin whose hash A2 recorded. `-SkipXEdit` because X1
ran the SF1Edit header gate. The closure check reads the dump X1 split into `plugin\dump\SkipTracer.esm\`.
```
for /f %i in ('git rev-parse --short HEAD') do set SKTR_SHA=%i
powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1 -SkipXEdit > tests\gates\WP-005\evidence\release-build.txt 2>&1
node tools\gates\wp-002\list-tree.mjs --root E:\SkipTracerDev\build\dev-%SKTR_SHA%\package --out tests\gates\WP-005\evidence\release-listing.txt
```
(In a .cmd file write `%%i`.) A failure is reported with the log, not fixed here.
Gates: B23, B24

### C3 Hygiene of everything this run commits
```
node tools\gates\wp-004\check-hygiene.mjs --paths tests\gates\WP-005\evidence,plugin\SkipTracer,plugin\dump\SkipTracer.esm,plugin\SkipTracer.esm.sha256,plugin\harvest-manifest.json,docs\parts\WP-005\compile-flags.md
```
A user folder other than `C:\Users\USER` in a log: replace it with `C:\Users\USER` in that evidence file first.
Gates: B25

### C4 Re-verify, commit, push
```
node tools\unlazy\scripts\gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-005\leaf-wp-005.1.md > tests\gates\WP-005\evidence\gate-check-leaf-wp-005.1-bor.txt 2>&1
git add tests\gates\WP-005 plugin\SkipTracer.esm.sha256 plugin\harvest-manifest.json docs\parts\WP-005\compile-flags.md
git add -f plugin\SkipTracer plugin\dump\SkipTracer.esm
node tools\gates\wp-005\check-tracked.mjs --paths plugin/SkipTracer,plugin/dump/SkipTracer.esm
node tools\unlazy\scripts\gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-005\leaf-wp-005.2.md > tests\gates\WP-005\evidence\gate-check-leaf-wp-005.2.txt 2>&1
git add tests\gates\WP-005
git commit -m "WP-005 leaf-wp-005.2 (bor): build, export, SF1Edit readback, compile, in-game init runs"
git push origin wp-005-core
```
`git add -f` is needed because the repo's `*.esm` ignore rule also matches folders named `*.esm`: Spriggit's record
folders (`Quests\SkTr_Core - 000800_SkipTracer.esm\`) and the split dump `plugin\dump\SkipTracer.esm\`; the export
and the dump hold only text. `check-tracked.mjs` must print `TRACKED OK` before the commit.
Gates: B26

Use the commit trailers of the session brief. B19 is manual (the journal and New Game checks moved to WP-008 session S): their EVIDENCE lines are written by the
person who looked (the New Game check after Stephen's S1, in WP-008). B2, B3 read `tools\records\out\wp005\SkipTracer.esm`, which exists only on
bor: they re-verify on bor, not in the cloud.
