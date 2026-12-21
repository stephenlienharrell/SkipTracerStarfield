# WP-011 on bor: the run for leaf-wp-011.2 (gate G-10, tracker device terminal)

Written by leaf-wp-011.1 (cloud, 2026-12-20). Ledger: `tests/gates/WP-011/leaf-wp-011.2.md`. Every command runs in
**cmd.exe** from `E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`.

| Part | Who / window | Time |
|---|---|---|
| A | windowless (Stephen may use the PC) | about 20 min (the first .NET restore may take longer) |
| B | **PC free**: one game session, no person, quits itself | about 15 min (timeout 25 min) |
| C | windowless; the screenshot review needs a reviewer (Stephen, or a Claude session on bor that reads the PNGs) | about 10 min |
| D | **needs Stephen** (or Claude in a computer-use block he allows): one game session played by a person | about 30 min |
| E | windowless | about 5 min |

Rules: binaries never enter git (only hashes); `Starfield.esm` is only read; the lookup report
`E:\SkipTracerDev\scratch\WP011\vanilla.json` holds game text and is never committed (only its hash and the tag
shapes); MO2 must be closed for `deploy`, `run-s1` and `run-d`; the dev-only plugins `SkTr_Proto_WP011.esm` and
`SkTr_Proto_WP011_Auto.esm` live only in the MO2 mod `SkTr-Proto-WP011` and are enabled only for a session
(sktr_game.py turns them on and restores the lists); every gate's evidence is under `tests\gates\WP-011\evidence\`.
Gate-check output goes into the repo only through the redacting wrapper (E2). Nothing here starts the Creation Kit
or SF1Edit.

## What is being tested (G-10, leaf-wp-011.1)

The question: does an item the player carries open a hidden terminal (its ref in another, unloaded interior cell) on
foot in a city, in combat, in the pilot seat, in zero-g, while captured and aboard another ship; do 40 dynamic entries
with text replacement render, with paging; and does it open and close 50 times without errors? Yes / Partial / No.

The prototype (dev only): two device items, a weapon-type copy (goes on the favourites wheel) and an aid-type copy
(used from the inventory) of vanilla items picked in A2; both fire `OnItemEquipped`, on which the device quest
rebuilds the dynamic content on a terminal ref that lives in the test cell `SkTr_P011_TermCell` and activates it for
the player. Two terminal bases (a copy of a vanilla desk terminal, and one with no model) and two ways (activate in
place, or move the ref to the player first) are tried; the harness logs which pair opens and which close method
works. Whether a menu is open is measured (a Papyrus timer does not run while a menu is open, handbook, WP-006 b11).

## Part A: windowless (start at once), about 20 min

### A0 Branch and ledger
```
git fetch origin
git checkout wp-011-tracker-terminal
git pull --ff-only
if not exist tests\gates\WP-011\evidence mkdir tests\gates\WP-011\evidence
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-011\leaf-wp-011.2.md
```
Must print `LEDGER LINT OK manual=0`. Gates: B0

### A1 The C# generator tests (.NET 10, no game files)
```
.venv\Scripts\python.exe tools\records\run_dotnet_tests.py
node tools\gates\wp-011\check-dotnet-items.mjs
node tools\gates\wp-011\check-dotnet-items.mjs --evidence tests\gates\WP-011\fixtures\dotnet-test-before-wp011.json --must-flag
node tools\gates\wp-141\records\check-dotnet-evidence.mjs --evidence tests\gates\WP-141\records\evidence\dotnet-test.json --root tools\records
```
`DOTNET TESTS PASSED {... "passed": 35 ...}`, then `DOTNET ITEMS TESTS PASSED facts=5`, `DOTNET ITEMS CONTROL
FLAGGED ...`, `RECORDS DOTNET TESTS PASSED`. If a test fails, stop and report the `testTail` of
`tests\gates\WP-141\records\evidence\dotnet-test.json`. Gates: B1, B1c, B1r

### A2 Vanilla lookup, tag shapes and the item picks (Starfield.esm read-only)
```
.venv\Scripts\python.exe tests\gates\WP-011\bor\wp011_runs.py vanilla
node tools\gates\wp-011\vanilla-tags.mjs --vanilla E:\SkipTracerDev\scratch\WP011\vanilla.json --meta tests\gates\WP-011\evidence\vanilla.json.meta --spec tests\gates\WP-011\bor\proto\records\proto011.yaml --out tests\gates\WP-011\evidence\vanilla-tags.json
node tools\gates\wp-011\check-bor-evidence.mjs --vanilla
node tools\gates\wp-011\vanilla-tags.mjs --vanilla tests\gates\WP-011\fixtures\vanilla-notemplate.json --spec tests\gates\WP-011\bor\proto\records\proto011.yaml --out tests\gates\WP-011\evidence\vanilla-tags-control.json --must-flag
node tools\gates\wp-011\render-items.mjs pick --vanilla E:\SkipTracerDev\scratch\WP011\vanilla.json
node tools\gates\wp-011\render-items.mjs pick --vanilla E:\SkipTracerDev\scratch\WP011\vanilla.json --check
node tools\gates\wp-011\render-items.mjs pick --vanilla tests\gates\WP-011\fixtures\vanilla-nopick.json --must-flag
```
Expected: `VANILLA LOOKUP OK <sha256>`; `VANILLA TAGS OK templateMenus=<n> taggedMenus=<n> shapes=<n> oursSeen=<k>/8`
(n at least 1; write down n and k for the report); `VANILLA EVIDENCE OK`; `TAGS CONTROL FLAGGED E_NO_TEMPLATES`;
`PICKS OK weapon=<EditorID> ... aid=<EditorID> ...` (writes `tests\gates\WP-011\evidence\picks.json`; the preferred
picks are `Cutter` and `MedPack`); `PICKS CURRENT ...`; `PICK CONTROL FLAGGED E_PICK ...`.
If `vanilla-tags.mjs` prints `E_NO_TEMPLATES`, stop: vanilla uses no template menu, which is a finding for Stephen
(the fallback question in E1), not something to fix here. If `pick` prints `E_PICK`, stop and report the counts.
Gates: B2, B3, B3c, B4c

### A3 Build the two test plugins (frozen locks; game data only for the item copies)
```
.venv\Scripts\python.exe tests\gates\WP-011\bor\wp011_runs.py build
node tools\gates\wp-011\render-items.mjs render --check
node tools\gates\wp-011\check-bor-evidence.mjs --build
node tools\gates\wp-011\check-plans.mjs
```
`BUILD OK SkTr_Proto_WP011.esm <sha256>` and `BUILD OK SkTr_Proto_WP011_Auto.esm <sha256>` (plugins in
`E:\SkipTracerDev\scratch\WP011\out-proto\` and `out-auto\`, hashes in `tests\gates\WP-011\proto\`), then
`ITEMS RENDER CURRENT`, `BUILD EVIDENCE OK`, `PLANS CURRENT plugins=2`. If the generator refuses a spec, stop and
report `tests\gates\WP-011\evidence\build-proto.txt` (or `build-auto.txt`). Gates: B4, B4r, B5

### A4 Compile the two dev-only scripts (flags and vanilla imports from E:\SkipTracerDev\build.config.json)
```
.venv\Scripts\python.exe tests\gates\WP-011\bor\wp011_runs.py compile
node tools\gates\wp-011\check-bor-evidence.mjs --compile
```
`COMPILE OK`, then `COMPILE EVIDENCE OK`. A compile error is reported with `tests\gates\WP-011\evidence\compile.txt`,
not fixed here (the cloud checker passed both scripts). Gates: B6

### A5 Deploy (MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-011\bor\wp011_runs.py deploy
node tools\gates\wp-011\check-bor-evidence.mjs --deploy
```
`DEPLOY OK SkTr-Proto-WP011`, then `DEPLOY EVIDENCE OK`. Gates: B7

## Part B: PC free (only after Stephen says "PC free"), about 15 min

Before B1: MO2, the game, the CK and SF1Edit closed; MO2 `overwrite` empty; the game set to **windowed** mode (the
window captures need it; WP-141 P3). The run turns the mod and both plugins on for this session only.

### B1 Session S1 (one launch, no person, quits itself)
```
.venv\Scripts\python.exe tests\gates\WP-011\bor\wp011_runs.py run-s1
findstr DONE tests\gates\WP-011\evidence\s1\SkTr_Harness011.user.log
```
The bat starts with `coc NewAtlantisSpaceport`. The harness waits for the player's 3D and 10 s more, then: P0 opens
each terminal/way pair directly and finds a close method; P1 uses both items in the city; P2 places a hostile and
uses both items in combat (the player is made a ghost, so nobody dies); P3 opens and closes 50 times through the aid
item; P4 moves the player to the zero-g test cell; P5 stores the gear in a locker and turns controls off (the
devices stay with the player); then `SKTR|DONE|H011|...` and the game quits. At every open the runner captures the
game window (`tools\pc\sktr_shot.py --window`, no input) into `E:\SkipTracerDev\evidence\E1\WP011-<name>.png`.
It must end `RUN S1 EXIT 0`. Evidence: `tests\gates\WP-011\evidence\s1\` (user log `SkTr_Harness011.user.log`,
`papyrus-sktr-lines.log`, `exit.txt`), `run-s1-console.txt`, `s1-shots.json`. Exit 1 with a DONE line is still a
result; exit 5 or 7 (never started, killed) is reported and retried at most once. If the harness logs
`SKTR|H011|best|term=none`, no pair opened at all: let it finish (it ends at once) and go on to C1; that is a "No".
Gates: B8

## Part C: windowless, about 10 min (the review needs a reviewer)

### C1 Decide the S1 facts
```
node tools\gates\wp-011\check-bor-evidence.mjs --s1
node tools\gates\wp-011\check-session.mjs --log tests\gates\WP-011\evidence\s1\SkTr_Harness011.user.log --check s1 --out tests\gates\WP-011\evidence\s1-session.txt
node tools\gates\wp-011\check-session.mjs --log tests\gates\WP-011\evidence\s1\SkTr_Harness011.user.log --check scenarios --out tests\gates\WP-011\evidence\s1-scenarios.txt
node tools\gates\wp-011\check-session.mjs --log tests\gates\WP-011\evidence\s1\SkTr_Harness011.user.log --check unloaded --out tests\gates\WP-011\evidence\s1-unloaded.txt
node tools\gates\wp-011\check-session.mjs --log tests\gates\WP-011\evidence\s1\SkTr_Harness011.user.log --check entries --out tests\gates\WP-011\evidence\s1-entries.txt
node tools\gates\wp-011\check-session.mjs --log tests\gates\WP-011\evidence\s1\SkTr_Harness011.user.log --check cycles --papyrus tests\gates\WP-011\evidence\s1\papyrus-sktr-lines.log --out tests\gates\WP-011\evidence\s1-cycles.txt
node tools\gates\wp-011\check-session.mjs --log tests\gates\WP-011\fixtures\sessions\d-no-space.log --check d --must-flag
```
Expected: `S1 EVIDENCE OK shots=<n>`, `S1 SESSION OK`, four `SCENARIO <name> ...` lines and `ITEM OPENS IN EVERY
SCRIPTED SCENARIO`, `TERMINAL OPENED FROM AN UNLOADED CELL`, `DYNAMIC CONTENT BUILT entries=40`, `OPEN CLOSE CYCLES
OK`, and the control `SESSION CONTROL FLAGGED d E_PILOT_SPACE`. Any of them may fail: that is the result; do not edit
the evidence or the checker. If a line format surprises a checker, report the line. Write down the `best=` line of
s1-session.txt (the terminal/way pair and close method that worked). Gates: B8, B9, B9c, B10, B11, B12, B13

### C2 The screenshot review (Stephen, or a Claude session on bor reading the PNGs)
Open `tests\gates\WP-011\evidence\s1-shots.json`; each capture's path is in its `stdout`. Look at the `probe-*` and
`city-*` captures (at least two; more is fine). On the home page, the list rows should read like `A Proto Alpha #0`
and `B Proto Bravo #1` (faction names and numbers), not `A <0.Name> #<1>`; the body lines `Tags A:` to `Tags D:`
should show values (a name, numbers, 18) where they show anything. Then write
`tests\gates\WP-011\evidence\render-review.json` (one entry per capture looked at; hashes copied from s1-shots.json):
```
{"format":"sktr-wp011-render/1","reviewer":"Stephen","verdict":"yes","shots":[{"name":"probe-copy-moveto","sha256":"<from s1-shots.json>","listRows":"names","bodyTags":"values","notes":"what is on screen"}],"notes":"which tag forms showed values and which stayed raw"}
```
`listRows`: `names`, `raw` or `empty`; `bodyTags`: `values`, `raw` or `empty`; `verdict`: `yes` only when every
reviewed capture is names/values, else `partial` or `no`. Note in `notes` which of Tags A-D showed values: that tells
WP-033 which tag form to use. Then:
```
node tools\gates\wp-011\check-render-review.mjs
node tools\gates\wp-011\check-render-review.mjs --review tests\gates\WP-011\fixtures\sessions\render-review-bad.json --shots tests\gates\WP-011\fixtures\sessions\s1-shots.json --must-flag
```
`RENDER REVIEW RECORDED verdict=yes shots=<n>` (another verdict leaves B14 unmet: a finding), then
`RENDER CONTROL FLAGGED E_NOT_S1`. Gates: B14, B14c

## Part D: needs Stephen (or Claude in a computer-use block he allows), about 30 min

A person plays this one; no harness runs. It covers what a script cannot do: the pilot seat, flight, and boarding
another ship. MO2 closed, game windowed or full screen as the person likes.

### D1 Session D
```
.venv\Scripts\python.exe tests\gates\WP-011\bor\wp011_runs.py run-d --minutes 60
```
The game starts in New Atlantis (coc) with both device items in the inventory (Aid: "Tracker Prototype (aid)";
Weapons: "Tracker Prototype (weapon)"). Steps, in this order (each "use the item" = use the aid item from the
inventory, or put the weapon item on the favourites wheel and select it; either counts; the terminal may take up to
about 6 s to appear, because the device tries its terminal/way pairs in turn):
1. Use the item on foot. On the home page open "Paged list (2 x 20)", then "Next page", then "Back" twice; open
   "Dossier page", then "Back". Select "Setup: give me the Frontier" and close the terminal. Within about 30 s the
   Frontier becomes your home ship and lands at the New Atlantis landing pad.
2. Walk (or fast-travel from the map) to the Frontier, board it, sit in the pilot seat. **Use the item** while
   seated; close the terminal.
3. Take off to orbit. **Use the item** in the pilot seat in space; close the terminal.
4. Land at New Atlantis again. Board a landed ship that is **not** yours (an NPC ship at the spaceport whose ramp is
   open; any ship that is not the Frontier). **Use the item** aboard it; close the terminal.
5. Use the item once more, select "End test session" and close the terminal. The game quits by itself.
If a step cannot be done (for example no NPC ship can be boarded), skip it and go on; step 5 must still be done (if
the terminal never opens at all, quit the game normally; the run then ends at its timeout and D1 is reported as is).
It must end `RUN D EXIT 0`. Evidence: `tests\gates\WP-011\evidence\d\`, `run-d-console.txt`.

### D2 Decide the session D facts
```
node tools\gates\wp-011\check-bor-evidence.mjs --d
node tools\gates\wp-011\check-session.mjs --log tests\gates\WP-011\evidence\d\SkTr_Harness011.user.log --check d --out tests\gates\WP-011\evidence\d-session.txt
```
`D EVIDENCE OK`, then one line of counts and `PERSON SESSION OK` (or `E_PILOT_GROUND`, `E_PILOT_SPACE`,
`E_OTHER_SHIP`, `E_PAGES` findings: the result). Gates: B15, B16

## Part E: windowless, about 5 min

### E1 Record the answer
```
node tools\gates\wp-011\record-answer.mjs --s1 tests\gates\WP-011\evidence\s1\SkTr_Harness011.user.log --s1-papyrus tests\gates\WP-011\evidence\s1\papyrus-sktr-lines.log --d tests\gates\WP-011\evidence\d\SkTr_Harness011.user.log --d-papyrus tests\gates\WP-011\evidence\d\papyrus-sktr-lines.log --render tests\gates\WP-011\evidence\render-review.json --out tests\gates\WP-011\evidence\answer.json
node tools\gates\wp-011\record-answer.mjs --s1 tests\gates\WP-011\evidence\s1\SkTr_Harness011.user.log --s1-papyrus tests\gates\WP-011\evidence\s1\papyrus-sktr-lines.log --d tests\gates\WP-011\evidence\d\SkTr_Harness011.user.log --d-papyrus tests\gates\WP-011\evidence\d\papyrus-sktr-lines.log --render tests\gates\WP-011\evidence\render-review.json --out tests\gates\WP-011\evidence\answer.json --check
```
`ANSWER RECORDED answer=<Yes|Partial|No> met=<n>/12 notMet=... notTested=...`, then `ANSWER CURRENT answer=...`.
When the answer is not Yes, `answer.json` holds `forStephen`: the unmet facts and the fallback question (keep the
terminal device and live without the unmet states, switch to chained Message-form menus, or something else). Report
that question to Stephen word for word; do not decide it. Gates: B17, B99

### E2 Gate check (through the redacting wrapper: the repo is public)
```
node tools\unlazy\scripts\gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-011\leaf-wp-011.2.md --out tests\gates\WP-011\evidence\gate-check-leaf-wp-011.2.txt
```
Approve only after reading every CHECK of the ledger and the scripts it calls (`tools\gates\wp-011\*.mjs`,
`tools\gates\wp-141\records\check-dotnet-evidence.mjs`, `tools\gates\wp-004\lint-ledger.mjs`). If Part D has not
been done yet, run E2 anyway: B15-B17 stay unmet and are reported as waiting for Stephen.

### E3 Commit and push the evidence (branch wp-011-tracker-terminal)
```
git add tests\gates\WP-011 tests\gates\WP-141\records\evidence\dotnet-test.json
git commit -m "WP-011 leaf-wp-011.2 (bor): C# item tests, vanilla tag shapes, two test plugins, sessions S1 and D, review, answer"
git push origin wp-011-tracker-terminal
```
(with the commit trailer lines of the session). Never commit the .esm, the .pex, the PNGs or anything under
`E:\SkipTracerDev\scratch\` (the vanilla report holds game text).
