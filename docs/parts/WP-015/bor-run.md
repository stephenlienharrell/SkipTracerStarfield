# WP-015 on bor: the runs for leaf-wp-015.2 and leaf-wp-015.3

Written by leaf-wp-015.1 (cloud, 2026-12-20). Ledgers: `tests/gates/WP-015/leaf-wp-015.2.md` (plan leaf 1: G-13,
G-04, G-20, the release guard, the probe) and `tests/gates/WP-015/leaf-wp-015.3.md` (plan leaf 2: G-60, G-61, the ship
records' file, the companion plugin, the hail). Every command runs in **cmd.exe** (the shell WP-002 recorded) from
`E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`.

| Part | What | Windows | Who | Time |
|---|---|---|---|---|
| A | tests, read the game files, build, compile, deploy | windowless | nobody at the PC | about 25 min (first .NET restore and the placed-ref scan of Starfield.esm are the slow parts) |
| B | game sessions ships, dock, guard, soak, control, g60, g61 | **PC free** (the game runs windowed, quits itself) | nobody at the PC | about 3 h 30 min in all (at most 4 h 30 min); each step can run on its own day |
| C | the hail session | **attended**: Stephen presses one of three buttons in the game | Stephen, about 3 min | about 5 min |
| D | sizes, answers, gate check, commit | windowless | nobody at the PC | about 10 min |
| E | the LONG repeat (B18) | PC free, after WP-009a made the LONG save | nobody at the PC | about 20 min |

Rules: binaries never enter git (only hashes in `tests\gates\WP-015\proto\plugins.sha256`); `Starfield.esm`,
`SFBGS003.esm` and `BlueprintShips-Starfield.esm` are only read; MO2 must be closed for `deploy` and `run`; the three
dev-only plugins live only in the MO2 mod `SkTr-Proto-WP015` (and the one-Global mode plugin in `SkTr-Proto-WP015-Mode`),
and are enabled only for each session (sktr_game.py turns them on and restores the lists); the companion
`BlueprintShips-SkTr_Proto_WP015.esm` is never listed in plugins.txt (the ships session tests whether it loads with its
parent). Saves the harness makes are named `wp015-*` and stay in the profile until `clean-saves` (Part D). Gate-check
output goes into the repo only through the redacting wrapper (D3).

## Why no Creation Kit

The WP-015 block says "one new ship and one legendary copy built in the CK". This WP does it text-only
(MASTER-PLAN 1.1: text first): `tools\gates\wp-015\ships` (Mutagen 0.54.4, as the records generator) copies the
vanilla Camulus (GBFM 054511, whose winning version is in `BlueprintShips-Starfield.esm` and links two blueprint cells
there, research/xedit-lookups/README.md section 3) and the Razorleaf (GBFM 02CC6C, the stand-in for a template hunter
ship) **together with their own childless copies of the two blueprint cell records and the captain NPC**, re-keyed
into the WP-015 block, so no link to `BlueprintShips-Starfield.esm` should remain. b23: the first design copied the
cells whole and stopped with `E_BLOCK_FULL` (the cells hold about 13,000 refs and navmeshes; plugin A has 128 IDs).
WP-016 PROVED on bor (b22) that a copy whose cell links were dropped never finishes `PlaceShipAtMe`, while copies
that own childless copies of the two cell records spawn; this is now the design (about 11 IDs in A, 9 in B). It writes each copy twice: into plugin A (a plain
medium master, the way SkipTracer.esm is) and plugin B (a `BlueprintShips-` companion with the 0x800 bit). The build
report (`evidence\build-ships.json`) lists for each plugin the masters, every link's origin plugin and any stale link:
that is the "which file, which masters" record the block asks of the CK. A truly new ship design (not a copy) still
needs the CK's ship builder; that is a question for Stephen below.

## Part A: windowless (start at once), about 25 min

### A0 Branch and ledgers
```
git fetch origin
git checkout wp-015-ships
git pull --ff-only
if not exist tests\gates\WP-015\evidence mkdir tests\gates\WP-015\evidence
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-015\leaf-wp-015.2.md
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-015\leaf-wp-015.3.md
```
Both print `LEDGER LINT OK manual=0`. Gates: B0, C0

### A1 The ship tool's tests (.NET 10, no game files)
```
node tools\gates\wp-015\run-dotnet-tests.mjs
node tools\gates\wp-015\run-dotnet-tests.mjs --mutant
```
`DOTNET SHIPS TESTS PASSED facts=15`, then `DOTNET SHIPS MUTANT FLAGGED failed=CopyOwnsChildlessBlueprintCellsAndRemapsTheShipLinks,FullCellCopyKeepsEveryChildUnderNewKeysAndRemapsInnerLinks also=...`. If `dotnet`
is not on PATH, run `set DOTNET_ROOT=E:\SkipTracerDev\Tools\dotnet` first (the node script reads it; nothing else
needs it). Gates: B1, B1c

### A2 Read the vanilla ships (read-only)
```
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py inspect
node tools\gates\wp-015\check-bor-evidence.mjs --inspect
```
`INSPECT EXIT 0`, then `INSPECT EVIDENCE OK ships=2 travel=<n> landing=<n> marker=<EditorID>` (expected: travel 5 or
more, landing 8 or more, marker one of `ShipLandingMarker_40m_Small`, `_60m_Medium`, `_80m_Large`). b23: there is no
furniture named `ShipLandingMarker` (landing was 0); the plan now lists the three sized markers, the tool resolves each
in Starfield.esm (`resolved.landingMarker.candidates` in `evidence\inspect.json`; the PC reported 1D6E5E, 17DE66 and
007145, to be confirmed there) and picks for the landing ship (the cutter) the smallest pad at least its measured
footprint plus 10 m (`footprintMetres`, `rule`), else the largest. Landing sites are placed refs of any of the three.
`evidence\inspect.json` says for the Camulus which plugins hold a version, the winner (expected:
BlueprintShips-Starfield.esm), and under `winnerVersion` its components and blueprint cells. Gates: B2

### A3 Write the ship plugins A and B
```
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py build-ships
node tools\gates\wp-015\check-bor-evidence.mjs --build-ships
```
`BUILD SHIPS OK`, then `SHIPS BUILD EVIDENCE OK plugins=2 masters=<list>` (b26: `plugins=3` while `fullCellVariants` is true, see B1c). Expected masters: `Starfield.esm` (maybe
`+SFBGS003.esm`). Each copy in `evidence\build-ships.json` lists its two cell copies (`cells`), `refs=0 navmeshes=0
snapLinks=0`, what the vanilla cells held (`sourceRefs`, about 11,000 for the Camulus and 1,900 for the Razorleaf),
any cleared cell link (`cellLinksCleared`, WP-016 found the location) and `shipCellLinks` read back from the written
file (own, in the file, no children); plugin A uses about 11 IDs, B about 9. If the list holds `BlueprintShips-Starfield.esm`, do not change anything: that is the RT-23 finding
(the copy still links something there; `linkOrigins` and `staleLinks` in the report name it). If the tool stops with
`E_BLOCK_FULL`, report it (it should not: the copies no longer take the cells' refs). Gates: B3

### A4 Build the harness plugin and check the bytes of all three
```
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py build-proto
node tools\gates\wp-015\check-bor-evidence.mjs --build-proto
node tools\gates\wp-206\qust-alias-layout.mjs --plugin E:\SkipTracerDev\scratch\WP015\out\SkTr_Proto_WP015.esm --quest SkTr_Proto015_Harness --min-aliases 10 --check
node tools\gates\wp-015\check-plugins.mjs --dir E:\SkipTracerDev\scratch\WP015\out --only proto,A,B
node tools\gates\wp-015\check-plugins.mjs --self-test
```
`BUILD PROTO OK ...`, `PROTO BUILD EVIDENCE OK`, `QUST ALIAS LAYOUT OK quests=1 aliases=10`,
`PLUGINS OK files=3 masters=... blueprintMaster=no` (yes is the RT-23 finding, not a stop), `PLUGINS SELF-TEST OK
good=pass bad=6/6`. Gates: B3p, B3c, B4, B4a

### A5 Compile the harness (the build's compiler; flags and vanilla imports from E:\SkipTracerDev\build.config.json)
```
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py compile
node tools\gates\wp-015\check-bor-evidence.mjs --compile
```
`COMPILE OK`, then `COMPILE EVIDENCE OK`. A compile error is reported with `tests\gates\WP-015\evidence\compile.txt`,
not fixed here (the cloud checker passed it). Gates: B5

### A6 Deploy (MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py deploy
node tools\gates\wp-015\check-bor-evidence.mjs --deploy
```
`DEPLOY OK SkTr-Proto-WP015`, then `DEPLOY EVIDENCE OK`. Gates: B6

## Part B: PC free (only after Stephen says "PC free"), about 3 h 30 min

Before each step: MO2, the game, the CK and SF1Edit closed; MO2 `overwrite` empty. Each `run` writes the mode plugin
for its program, then runs the program's sessions back to back; every session starts the game through sktr_game.py
(`coc NewAtlantisSpaceport` for the first, `load <the save the harness named>` for the next), and the harness quits
the game itself. The harness puts the player in space as vanilla `DebugGoToSpaceQuest` does, makes the player a ghost
and the home ship essential (never tgm), and prints facts only (never the word of a failing check). A step that ends
`RUN STOPPED` is reported with its `evidence\<program>\session-<k>\` folder and not retried more than once. The steps
may run on different days, in this order (B1 first: it also answers C4 and C5).

### B1 ships: G-04, the ship records' file, the companion (1 session, about 6 min)
```
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py run --program ships
node tools\gates\wp-015\check-bor-evidence.mjs --sessions ships
node tools\gates\wp-015\check-plugins.mjs --dir E:\SkipTracerDev\scratch\WP015\mode-ships --only mode
```
Spawns and describes the vanilla Camulus, the copies in A and B, the vanilla Razorleaf and its copies, then has each
Camulus copy fight a vanilla Razorleaf for up to 60 s. `RUN DONE ships sessions=1`, `SESSIONS OK ships sessions=1`,
`PLUGINS OK files=1`. Gates: B7, B7m

b24: the session ends with the swap control, about 1 to 4 min more: `swapA` (our Camulus copy, vanilla pilot 054512) and
`swapV` (the vanilla Camulus, our captain), each in the same fight. No gate reads it. Read the `swapfight` line's `verdict`
first: only `swap_held` is a swap (the wanted pilot flew in every sample); `swap_lost` means the pilot changed back,
`swap_none` that no try changed it and the ship fought with its own pilot (`swapstep` shows each try).
b24 result: both `swap_none`. No script call changes the pilot, and after the tries even the vanilla Camulus with its own
pilot did not enter combat, so neither fight can be compared with the normal ones.

### B1b pilot-variant run (b25; PC free, about 15 min: build 5-10 min windowless, then one ships session about 6 min)

The swap could not be done at runtime, so the ship tool now writes it as a record (`ships.plan.json`
`"pilotVariants": true`): `camulusVanillaPilot` in plugin A is our Camulus copy (same childless blueprint cells as
`camulus`) whose pilot link still names the vanilla pilot 054512. The ships session fights it as `pilot_vanilla` right
after `cutter_a` (the swap fights are no longer run). Fights now measure movement with `GetDistance` to the home ship
(`moved` = the largest change of that distance; the fighttrace has no positions). The build report also lists, per
copy, every field of the written ship that differs from the vanilla record once our own links are mapped back
(`diffVsSource`), and for the captain against the vanilla pilot (`captainDiffVsPilot`, `captainDroppedScripts`).
Build, compile and deploy are windowless; only `run` needs the PC free. No other program is needed.
```
git fetch origin
git checkout wp-015-ships
git pull --ff-only
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py build-ships
type tests\gates\WP-015\evidence\build-ships.txt
node tools\gates\wp-015\check-bor-evidence.mjs --build-ships
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py compile
node tools\gates\wp-015\check-bor-evidence.mjs --compile
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py deploy
node tools\gates\wp-015\check-bor-evidence.mjs --deploy
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py run --program ships
node tools\gates\wp-015\check-bor-evidence.mjs --sessions ships
node tools\gates\wp-015\check-session.mjs --question g04
```
Expected: `BUILD SHIPS OK (evidence\build-ships.json)`; in build-ships.txt
`PLUGIN SkTr_Proto_WP015_Ships.esm records=14 masters=["Starfield.esm"] stale=0`, `PLUGIN
BlueprintShips-SkTr_Proto_WP015.esm records=9 masters=["Starfield.esm"] stale=0`, one `COPY` line per copy:
`COPY camulus pilot=001106:SkTr_Proto_WP015_Ships.esm diff_other=<n> captain_diff_other=<n> dropped_scripts=<n>` and
`COPY camulusVanillaPilot pilot=054512:Starfield.esm diff_other=<n> captain=none`, then
`BUILD SHIPS OK plugins=2 source=winner` (3 with b26 `fullCellVariants`). `diff_other=0` means the written copy equals the vanilla record apart from
its name (the cloud tests show that for the synthetic ship); any field listed in brackets is a real difference: report
it (a `COPY <key> diff_error=...` line means the comparison failed, the build still counts). Then
`SHIPS BUILD EVIDENCE OK plugins=2 masters=Starfield.esm`, `COMPILE OK`, `COMPILE EVIDENCE OK`,
`DEPLOY OK SkTr-Proto-WP015`, `DEPLOY EVIDENCE OK`, `RUN DONE ships sessions=1`, `SESSIONS OK ships sessions=1`.
The log line to read is `SKTR|H015|fight|tag=pilot_vanilla ran=yes ... pilotbase=00054512 ... captain_ours=yes`
(yes: the vanilla pilot flew it). check-session prints the `fightControls` facts (damage per fight) and the note
`fight controls verdict=<v>`: `captain` (the copy fights with the vanilla pilot, so our captain is the cause),
`ship_record` (no damage with the vanilla pilot either while the vanilla Camulus kills: the copied ship is the cause),
`not_run` (a fight is missing or flew the wrong pilot), `copies_fight` or `unclear`. The g04 answer itself may stay No.

### B1c full-cell copy run (b26; PC free, about 30 min: build 10-15 min windowless, then one ships session about 12 min)

b25 proved the copied ship record is why our copies do no damage (`fight controls verdict=ship_record`): our Camulus
copy flown by the vanilla pilot stays in combat for 60 s and does 0 damage, the vanilla Camulus kills the same target in
6 s. The record diff is clean; what differs is that our copies own **childless** blueprint cells, while the vanilla
cells hold the ship's placed module refs (Camulus 4410 + 6732, Razorleaf 891 + 1007; b25 also shows our Razorleaf
copies with `doors=0 ramps=0` where the vanilla one has 1 and 1, and doors and ramps are refs in those cells). With
`ships.plan.json` `"fullCellVariants": true` the ship tool now also writes the dev-only plugin C
`SkTr_Proto_WP015_FullCell.esm` (its own block 002000-00FFFF, never the shipping ranges) with three copies flown by the
vanilla pilot of their base: `camulusFullCell` and `cutterFullCell` keep every ref, navmesh and snap link of both
cells (new FormIDs, every internal link remapped; a link to a blueprint-plugin record that is not copied is cleared and
counted), `cutterExteriorCell` keeps only the exterior cell's children. The ships session describes them and fights
`vanilla_cutter` (the control of the Razorleaf base), `camulus_full`, `cutter_full` and `cutter_exterior` against the
same vanilla Razorleaf after the b25 fights. Plugin C is enabled for every session while the option is on; A and B
are unchanged. Build, compile and deploy are windowless (MO2 closed for deploy); only `run` needs the PC free.
```
git fetch origin
git checkout wp-015-ships
git pull --ff-only
node tools\gates\wp-015\run-dotnet-tests.mjs
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py build-ships
type tests\gates\WP-015\evidence\build-ships.txt
node tools\gates\wp-015\check-bor-evidence.mjs --build-ships
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py build-proto
node tools\gates\wp-015\check-plugins.mjs --dir E:\SkipTracerDev\scratch\WP015\out --only proto,A,B,C
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py compile
node tools\gates\wp-015\check-bor-evidence.mjs --compile
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py deploy
node tools\gates\wp-015\check-bor-evidence.mjs --deploy
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py run --program ships
node tools\gates\wp-015\check-bor-evidence.mjs --sessions ships
node tools\gates\wp-015\check-session.mjs --question g04
```
Expected: `DOTNET SHIPS TESTS PASSED facts=15`; `BUILD SHIPS OK (evidence\build-ships.json)`; in build-ships.txt the A
and B lines as in B1b (A still says `stale=1`: the pilot variant's deliberate vanilla-pilot link, which g04 now allows
by name), then `PLUGIN SkTr_Proto_WP015_FullCell.esm records=<about 14,000> masters=["Starfield.esm"] stale=0`, three
`COPY` lines whose pilot is `054512:Starfield.esm` (Camulus) or `02CC6D:Starfield.esm` (Razorleaf) with `captain=none`,
and three `CELLS` lines:
`CELLS camulusFullCell children=full refs=<up to 11142> navmeshes=1 snap_links=638 ...`,
`CELLS cutterFullCell children=full refs=<up to 1898> navmeshes=1 snap_links=30 ...`,
`CELLS cutterExteriorCell children=exterior refs=<up to 1007> navmeshes=0 snap_links=30 ...`, each ending
`file_cells=[<interior refs/navmeshes/snaps> <exterior ...>]` read back from the written file (the exterior-only copy
`0/0/0` first). `dropped_base=<n>` counts refs whose base lives in BlueprintShips-Starfield.esm (left out),
`external_cleared=<n>` links to blueprint-plugin records that were not copied (cleared); `weapon_slots=[...]` are the
ship's weapon-binding part IDs and `slot_refs={...}` how many source refs carry each as their Blueprint Part Origin
(XBPO): non-zero numbers there support the hypothesis that the weapons are those refs. Report all three lines. Then
`BUILD SHIPS OK plugins=3 source=winner`, `SHIPS BUILD EVIDENCE OK plugins=3 masters=Starfield.esm`,
`BUILD PROTO OK ...`, `PLUGINS OK files=4 masters=Starfield.esm blueprintMaster=no`, `COMPILE OK`,
`COMPILE EVIDENCE OK`, `DEPLOY OK SkTr-Proto-WP015`, `DEPLOY EVIDENCE OK`, `RUN DONE ships sessions=1`,
`SESSIONS OK ships sessions=1`. If the tool stops with `E_BLOCK_FULL` or any `E_` error, report it and stop (do not
edit the plan). In the user log: `SKTR|H015|formsc|c=<id> c_count=3`, `ship|tag=camulus_full ...`,
`ship|tag=cutter_full ... doors=<n> ramps=<n>` (compare with `vanilla_cutter`), and `fight|tag=` lines for
`vanilla_cutter`, `camulus_full`, `cutter_full`, `cutter_exterior`. A spawn that never returns ends as `RUN STOPPED`
or a watchdog kill: report it with `evidence\ships\session-1\` (the last line names the step).
check-session prints `fight controls verdict=ship_record` (as b25) and the new note
`full cell verdict=<v> camulus=<c> cutter=<c> exterior=<e>`: `cells` (a full-cell copy damages the target while its
childless copy does not: the blueprint cells' children give the ship its weapons), `not_cells` (the full-cell copies
do no damage while the vanilla controls do), `full_fights`, `not_run` (plugin C missing, or a fight flew another pilot)
or `unclear`; `exterior=hurts|no_damage|not_run` says whether the exterior cell's children alone are enough.
b26: g04 now counts a fight only when the target's hull dropped or it died (combat alone is not enough), so with the
b25 numbers the answer is `ANSWER g04 No`; nothing new is needed from Stephen.

### B1d full copy default run (b27; PC free, about 35 min: build 15-20 min windowless, then one ships session about 12 min)

b26 proved that copies whose blueprint cells keep their children fight (`full cell verdict=cells`; camulus_full killed
the target in 7 s) and childless ones do not; Stephen chose full copies with smaller hulls (D235). So the ship tool now
writes **full copies by default** into plugins A and B: `camulus` and `cutter` keep every ref, navmesh and snap link of
both blueprint cells (new FormIDs, links remapped) and each cell's **template location** is copied too (b26 cleared it:
its special-reference list names the pilot seat, doors, crew spawn and land-deck markers). Each copy takes its IDs from
its own range (`ships.plan.json` `shipRanges`): the cutter from shipping slot tier1 `00C000-00C7FF` of the new block
`WP-015-ships` (`00C000-00FFFF`, 8 slots of 2,048 IDs, `check-budget.mjs`), the Camulus from the dev-only
`002000-004FFF` of these test files. `"cells": "childless"` is now only an explicit test option: plugin A's
`cutterChildless` is the negative control. `pilotVariants` and `fullCellVariants` are off (b25 and b26 answered them),
so plugin C is not built or enabled. The ships session adds the childless fight and a **boarding check**
(`boardcheck`) on the vanilla Razorleaf (positive control), our full Razorleaf copy and the childless copy: doors and
ramps, `InstantDock` with the home ship, the dock door (a door linked to the home ship), the player moved aboard
(`MoveTo` the ship), whether the player's location is a ship interior, the pilot seat found and the player moved to it,
then back to the home ship's seat, undock and release through the guard. Build, compile and deploy are windowless (MO2
closed for deploy); only `run` needs the PC free. Gates: B20
```
git fetch origin
git checkout wp-015-ships
git pull --ff-only
node tools\gates\wp-015\run-dotnet-tests.mjs
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py build-ships
type tests\gates\WP-015\evidence\build-ships.txt
node tools\gates\wp-015\check-bor-evidence.mjs --build-ships
node tools\gates\wp-015\check-budget.mjs
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py build-proto
node tools\gates\wp-015\check-plugins.mjs --dir E:\SkipTracerDev\scratch\WP015\out --only proto,A,B
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py compile
node tools\gates\wp-015\check-bor-evidence.mjs --compile
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py deploy
node tools\gates\wp-015\check-bor-evidence.mjs --deploy
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py run --program ships
node tools\gates\wp-015\check-bor-evidence.mjs --sessions ships
node tools\gates\wp-015\check-session.mjs --question g04
node tools\gates\wp-015\check-session.mjs --question board
node tools\gates\wp-015\record-answer.mjs --write
node tools\gates\wp-015\record-answer.mjs --question g04,board --check
```
Expected: `DOTNET SHIPS TESTS PASSED facts=18`; `BUILD SHIPS OK (evidence\build-ships.json)`; in build-ships.txt
`PLUGIN SkTr_Proto_WP015_Ships.esm records=<about 13,061> masters=["Starfield.esm"] stale=0` and
`PLUGIN BlueprintShips-SkTr_Proto_WP015.esm records=<about 13,055> masters=["Starfield.esm"] stale=0` (no plugin C
line), for each full copy a `CELLS` line (`CELLS camulus children=full refs=11142 navmeshes=1 snap_links=638 ...`,
`CELLS cutter children=full refs=1898 navmeshes=1 snap_links=30 ...`, `dropped_base=0`) and an `EXTERNAL` line:
`EXTERNAL camulus cleared=<n> locations_copied=2 by_type={...} targets=<k> ids=<about 11149> range=002000-004FFF` and
`EXTERNAL cutter cleared=<n> locations_copied=2 by_type={...} targets=<k> ids=<about 1905> range=00C000-00C7FF`
(`cleared` should be b26's 584 and 61 minus the location links now copied; `by_type` names what the rest point at:
report the four EXTERNAL lines word for word, they answer the open part of the external-links finding,
`docs\parts\WP-015\external-links.md`), the `COPY` lines (`COPY cutterChildless pilot=<00117x id> ...`, captains
inside their copy's range), then `BUILD SHIPS OK plugins=2 source=winner`, `SHIPS BUILD EVIDENCE OK plugins=2
masters=Starfield.esm`, `SHIP BUDGET OK block=00C000-00FFFF slots=8x2048 razorleaf=1905 headroom=143 camulus=11149
camulus_slots=6 medium_free=43264` (the numbers now read from this build: report them if they differ),
`BUILD PROTO OK ...`, `PLUGINS OK files=3 masters=Starfield.esm blueprintMaster=no`, `COMPILE OK`,
`COMPILE EVIDENCE OK`, `DEPLOY OK SkTr-Proto-WP015`, `DEPLOY EVIDENCE OK`, `RUN DONE ships sessions=1`,
`SESSIONS OK ships sessions=1`. If the tool stops with `E_BLOCK_FULL`, `E_PLAN` or any `E_` error, report it and stop
(do not edit the plan). In the user log: `SKTR|H015|forms|... a_count=17 ...`, `ship|tag=cutter_a ... doors=1 ramps=1`
(b25's childless copy had 0 and 0), `ship|tag=cutter_childless ... doors=0 ramps=0`, `fight|tag=copy_a ...
captain_ours=yes` with `target_hull_end` below `target_hull_start`, `fight|tag=cutter_a` and
`fight|tag=cutter_childless` (expected: no damage), and three lines
`SKTR|H015|boardcheck|tag=<vanilla_cutter|cutter_a|cutter_childless> ran=yes doors=<n> ramps=<n> docked=<yes|no>
docked_ships=<n> dock_door=<yes|no> aboard=<yes|no> loc_ship=<yes|no> seat=<yes|no> at_seat=<yes|no> seat_dist=<f>
back_home=<yes|no> released=<yes|no>`. check-session g04 prints `ANSWER g04 Yes` when our Camulus copy hurt the target
with our captain and plugin A is clean (`No` with facts otherwise; report them), with the notes
`fight controls verdict=copies_fight` and `default copy verdict=full_fights` (the full cutter hurts, the childless one
does not; `childless_fights`, `no_damage` or `not_run` are findings to report). check-session board prints
`ANSWER board Yes` when the full copy matches the vanilla Razorleaf in doors, ramps, dock, dock door, boarding,
ship-interior location and pilot seat while the childless copy fails, `No` with the differing facts, or `Partial` when
a control did not hold (the vanilla ship could not be boarded by script, or the childless copy boarded). Then
`ANSWERS WRITTEN ...` and `ANSWER RECORDED g04=<answer> board=<answer>`. A session that stops early ends
`RUN STOPPED` (or a watchdog kill): report it with `evidence\ships\session-1\` (the last line names the step).
Nothing in B1d needs Stephen.

### B2 dock: G-20 (1 session, about 4 min)
```
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py run --program dock
node tools\gates\wp-015\check-bor-evidence.mjs --sessions dock
```
A hunter Razorleaf copy docks with the home ship (`InstantDock` both ways), the harness waits 20 s for vanilla
boarders, then places four hostile crew at the home ship's side of the dock and logs where they are. Gates: B8

### B3 guard: the release guard (2 sessions, about 8 min)
```
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py run --program guard
node tools\gates\wp-015\check-bor-evidence.mjs --sessions guard
```
Docked only, aboard only, then the player disables, boards and takes the pilot seat of a hunter ship carrying 777
credits; cleanup, watchdog and shutdown each go through `CanReleaseShip`; the harness saves, quits, and the second
session loads and looks at the ship again. Gates: B9

### B4 soak and control: G-13 and the probe (10 sessions, about 1 h 40 min)
```
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py run --program soak
node tools\gates\wp-015\check-bor-evidence.mjs --sessions soak
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py run --program control
node tools\gates\wp-015\check-bor-evidence.mjs --sessions control
```
soak: 5 sessions x 10 cycles (spawn a hunter and a target, fight 20 s, clean up; every 5th cycle dock, board, kill the
crew, leave), then travel to another system's arrival marker, wait 60 s, three measure saves, save, quit; the next
session loads. control: the same sessions and saves with nothing spawned (the vanilla loop). Gates: B10, B11

### B5 g60: G-60 (20 sessions, about 50 min)
```
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py run --program g60
node tools\gates\wp-015\check-bor-evidence.mjs --sessions g60
```
Two persistent parked ships; each session brings one in, makes it essential, damages it into bleedout, lets it escape
with a grav jump and saves; round 5 boards it and seats then kills our captain; round 11 swaps to the stage-2 ship.
Gates: C1

### B6 g61: G-61 (1 session, usually about 25 min, at most 90 min)
```
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py run --program g61
node tools\gates\wp-015\check-bor-evidence.mjs --sessions g61
```
At up to eight vanilla landing sites (one per worldspace, from the build report) the player is moved there, the
harness places a landing marker 160-290 m away (metres from the player's own height), asks `CanLandAtMarker`, lands
a hunter ship with `EnableWithLanding`, sends two crew at the player, takes off and releases. A site stops at its
first real landing or after 4 landings that never touched down (each waits up to 150 s), so a site where every try
fails costs about 10 min. Gates: C2

## Part C: attended (Stephen at the PC), about 5 min

### C1 hail: the Message-form hail (1 session)
```
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py run --program hail
node tools\gates\wp-015\check-bor-evidence.mjs --sessions hail
```
When the box "Incoming hail" shows in space (about a minute after the game starts), Stephen presses any one of its
three buttons; the game then quits itself. Nothing else is needed. Gates: C3

## Part D: windowless, about 10 min

### D1 Save sizes, answers
```
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py sizes
node tools\gates\wp-015\check-bor-evidence.mjs --sizes
node tools\gates\wp-015\record-answer.mjs --write
node tools\gates\wp-015\record-answer.mjs --question g04,g20,guard,g13,probe,board --check
node tools\gates\wp-015\record-answer.mjs --question records,companion,g60,g61,hail --check
node tools\gates\wp-015\check-hygiene.mjs
```
`SIZES soak=5 control=5`, `SIZES RECORDED soak=5 control=5`, one line per question (`g04=Yes`, ... or `missing: ...`),
`ANSWER RECORDED ...` twice, `HYGIENE OK`. Any answer may be No: that is the result (a well-evidenced No meets a
verify gate); never edit the evidence. Read the facts with `node tools\gates\wp-015\check-session.mjs --question g13`
(any question name) when a number is wanted. Gates: B12, B13, B14, B15, B16, B17, C4, C5, C6, C7, C8, B19, C9

### D2 Remove this WP's saves (after D1 has read the sizes)
```
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py clean-saves
```
`CLEAN SAVES removed=<n>` (only files named `wp015-*` in the SkTr-dev profile's saves folder).

### D3 Gate check (through the redacting wrapper: the repo is public)
```
node tools\gates\wp-200\redact-gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-015\leaf-wp-015.2.md --out tests\gates\WP-015\evidence\gate-check-leaf-wp-015.2.txt
node tools\gates\wp-200\redact-gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-015\leaf-wp-015.3.md --out tests\gates\WP-015\evidence\gate-check-leaf-wp-015.3.txt
```
Approve only after reading every CHECK of the ledgers and the scripts they call (`tools\gates\wp-015\*.mjs`,
`tools\gates\wp-206\qust-alias-layout.mjs`, `tools\gates\wp-004\lint-ledger.mjs`). B18 stays unmet until Part E.

### D4 Commit and push the evidence (branch wp-015-ships)
```
git add tests\gates\WP-015
git commit -m "WP-015 leaf-wp-015.2/.3 (bor): ship plugins, sessions, save sizes, answers"
git push origin wp-015-ships
```
(with the commit trailer lines of the session). Never commit a plugin, .pex, save or anything under
`E:\SkipTracerDev\scratch\`.

## Part E: PC free, after WP-009a (the LONG save), about 20 min

```
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py run --program long --start-save LONG
node tools\gates\wp-015\check-bor-evidence.mjs --sessions long
.venv\Scripts\python.exe tests\gates\WP-015\bor\wp015_runs.py sizes
node tools\gates\wp-015\record-answer.mjs --write
node tools\gates\wp-015\record-answer.mjs --question long --check
```
(`LONG` is the save name WP-009a gives; pass its exact name.) Ten cycles from the LONG save with the measure saves
before and after. Then D3 and D4 again. Gates: B18

## Questions for Stephen

1. **The dialogue hail.** The block wants our quest to hail the player in space with a text-only line and three
   replies. The records generator cannot write dialogue branches with player replies (E_UNSUPPORTED; WP-201 showed
   Mutagen writes timer-only scenes, not player topics), so that needs about 30 minutes of Creation Kit work in a
   PC-free block, or a later text-only DIAL/INFO writer. Part C tests the pre-approved-style fallback, a Message-form hail
   with three buttons (RT-33). Do you want the CK dialogue hail built, or is the Message hail the v1 route?
2. **A truly new ship design.** The text-only route copies existing ships (the Razorleaf stands in for a template
   hunter ship). A new design needs the CK's ship builder. Needed for v1, or are copied vanilla designs enough?
3. **RT-23**, only if B3p prints `blueprintMaster=yes`: a ship copy then needs `BlueprintShips-Starfield.esm` as a
   master, a change of D214 (masters Starfield.esm and SFBGS003.esm only). Accept the extra master, or keep legendary
   ships as the vanilla records placed with our captain (the WP-015 fallback)?
4. **G-61 "near water".** Papyrus has no water query, so the harness decides flat, hilly and beside a settlement
   but not near water; a Yes from C7 says "near water untested". Accept that, or name a coastal landing site to add
   to the run (or a few minutes of watching one landing there)?
