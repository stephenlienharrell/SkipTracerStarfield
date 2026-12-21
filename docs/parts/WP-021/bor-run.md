# WP-021 on bor: the run for leaf-wp-021.2 (Gate G-15, plugin removal behaviour, early)

Written by leaf-wp-021.1 (cloud, 2026-12-11). Ledger: `tests/gates/WP-021/leaf-wp-021.2.md`. Results:
`docs/parts/WP-021/gate-results.md`. Every command runs in **cmd.exe** (the shell WP-002 recorded) from
`E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`, on branch `wp-021-removal`.

Part A and Part C are **windowless**: they can run while Stephen uses the PC. Part B is **PC free**: it opens SF1Edit
once and the game seven times in a row, all through scripts with no window input; it runs **only after Stephen says
"PC free"**, and everything it opens closes itself (or is closed) before it ends. Nothing here starts the Creation Kit.
MO2 must be closed for every `sktr_mo2`, `sktr_xedit`, `wp021_runs.py deploy` and `wp021_runs.py run` call.

## Batch b12: a clean full re-run after b11 (written 2026-12-11, cloud)

b11 passed Part A and X1, but make-a and make-b stopped at setup: `SKTR|P021|spawn-1|FAIL base=[ActorBase < (FD090801)>]
alias=None`. The check that failed runs **before** PlaceActorAtMe: `GetAlias(1) as ReferenceAlias` on the stand-in's
encounter quest gave None, while `GetAlias(0)` on the same quest worked (spawn-0 PASS) and the SF1Edit dump shows both
aliases (ALST 0 and ALST 1, ANAM 2). So the own NPC was never placed; nothing says PlaceActorAtMe of the templated
NPC fails. What changed for b12:
- the own-base actor now sits in alias 0 of a second stand-in quest `SkTr_Proto021_Slot` (local 000805, started by
  the encounter's setup, stopped by its stand-down): alias 0 of a generated quest is the one shape b11 proved;
- the stand-in logs one facts line `SKTR|P021|alias-probe| enc0=... enc1=... enc2=... slot0=...` (what GetAlias
  returns for IDs 0, 1, 2 of the encounter quest and 0 of the slot quest), so this run also records whether a second
  generated alias is reachable at all (alias 1 stays in the record as the probe `ProbeSecondAlias`);
- the harness reads the own-base actor from the slot quest (`ProtoOwnQuestId` 2053, `ProtoAliasOwnId` 0);
- check-owns (B22) lists untracked files outside the WP-021 paths instead of failing on them; gate-check output goes
  through `tools\gates\wp-021\gate-check-redacted.mjs` (C3), which writes C:\Users\USER for the user folder.
  Since the WP-006 b21 fix the wrapper runs gate-check on a temp copy of the ledger, so it never modifies a committed cloud ledger (any ledger not named `leaf-*.2.md`; the output ends with `LEDGER UNCHANGED`); a bor ledger (`leaf-*.2.md`, whose bor ticks are the point of the run) is then replaced by the run's copy, redacted (`LEDGER UPDATED`) (`docs/parts/WP-006/b21-fixes.md`).
b11's ledger, evidence, stand-in dump and filled results are kept under `tests\gates\WP-021\runs\b11\`; the
results doc is the skeleton again. **The stand-in plugin changed, so run everything from A0** (A2-A4 rebuild and
redeploy it, X1 dumps it again). Same rules as before: report, do not work around.

## After b12 (cloud, 2026-12-11)

b12 ran the whole sheet; Part C stopped at the batch time limit and was finished in the cloud from the committed
evidence. Two checker changes, no harness or stand-in change (so no game session has to run again):
- keep-a's harness `aliases-same|FAIL` compares the alias refs' FormIDs with the ones stored before the save, but
  created (FF) references get new runtime FormIDs on load (FF020545 became FF016F93). `check-sessions.mjs` now judges
  KEEP by `aliases-persist` from the evidence (aliases hold created refs after the load and the stand-in's load line
  names the same refs; the stand-in's setup did not run again; its beat counter came back from the save; every beat
  of the hold names the same refs), with planted controls `bad-keep-respawn`, `bad-keep-empty`, `bad-keep-drift`.
- the alias-probe line always held `slot0=`; a display cut at about 300 characters hid it. `check-sessions.mjs` now
  requires all four fields (E_PROBE, control `bad-probe`) and prints them in a `PROBE` line.
Left for bor: gate B17 only (a person opens the ten load captures under `E:\SkipTracerDev\evidence\E1\`, about 10
min, no game launch). If the chain is ever re-run, `wp021_runs.py run --stop-on-fail` would stop at keep-a (its exit
code is 1 while the harness logs that FAIL); the plain `run` of X2 is unaffected.

Time: Part A about 15 min; Part B about 100 min (SF1Edit about 5 min, then the chain: two 30-minute holds, one
5-minute control, two 2-minute reloads, two make sessions, plus loading); Part C about 20 min.

## What the run does

The question (plan/01, G-15): does removing the plugin after cleanup leave a stable save? Two removals:

- **A, no cleanup:** `make-a` (coc NewAtlantisSpaceport, v0 build and the stand-in encounter on, the harness gives the
  home ship, the encounter goes live, 60 s, save `SkTr021_A`), `keep-a` (load it with everything still on: the control,
  5 min), `removed-a` (load it with SkipTracer.esm and the stand-in **removed** through the dev profile's MO2 files;
  30 min heartbeat; save `SkTr021_A_after`), `reload-a` (load that save, still removed, 2 min).
- **B, cleanup routine run first:** `make-b` (as make-a, then the stand-in's stand-down runs before the save
  `SkTr021_B`), `removed-b` (removed, 30 min, save `SkTr021_B_after`), `reload-b` (2 min).

What is real and what is a stand-in is in gate-results.md ("What was tested, and what is a stand-in"; "Gaps"). In
short: the v0 build is the stored WP-007 tag zip; the running encounter is the dev-only plugin `SkTr_Proto_WP021.esm`
(MASTER-PLAN section 1.1 rule 4), removed with SkipTracer.esm; the cleanup routine is the merged
`SkTr:CoreQuest.StopSystems()` plus stand-ins for the unbuilt Prepare to uninstall steps (F-72, WP-061).

The save call is `Game.RequestSaveByName` (DebugOnly, so the harness is compiled without `-release`): proven on bor by
WP-005 on 2026-12-10 (its vanilla session saved `SkTr005_vanilla` by name and later sessions loaded it).

## Part A: windowless (start at once), about 15 min

### A0 Branch, folders, ledger lint
```
git fetch origin
git checkout wp-021-removal
git pull --ff-only
if not exist tests\gates\WP-021\evidence mkdir tests\gates\WP-021\evidence
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-021\leaf-wp-021.2.md --manual B17
```
Gates: B0

### A1 The stored tag zip is the v0 build of this branch
```
node tools\gates\wp-021\check-v0.mjs
```
Must print `V0 IS BASE 18bfb95 ...`. The zip itself must exist at `E:\SkipTracerDev\dist\wp007-build-test-1\SkipTracer-wp007-build-test-1.zip`
(A4 checks its hash). If it is gone, stop and report: do not rebuild it (a rebuild is another zip; WP-007 owns it).
Gates: B1

### A2 Compile the harness and the stand-in (no `-release`)
```
.venv\Scripts\python.exe tests\gates\WP-021\bor\wp021_runs.py compile > tests\gates\WP-021\evidence\compile-console.txt 2>&1
node tools\gates\wp-021\check-prep.mjs --compile
```
The harness compiles with imports = its own folder + the vanilla sources only. A compile error that names a SkTr type
in the harness is a harness bug (it must run after Skip Tracer is gone): report the line, do not add scripts\Source.
Gates: B2

### A3 Build the stand-in plugin and the seven harness variants (frozen locks)
```
.venv\Scripts\python.exe tests\gates\WP-021\bor\wp021_runs.py build > tests\gates\WP-021\evidence\build-console.txt 2>&1
node tools\gates\wp-021\check-prep.mjs --builds
```
Gates: B3

### A4 Deploy into MO2 (MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-021\bor\wp021_runs.py deploy > tests\gates\WP-021\evidence\deploy-console.txt 2>&1
node tools\gates\wp-021\check-prep.mjs --deploy
```
Installs the zip into the MO2 mod `SkipTracer-v0` (plugin + BA2, no loose script), the stand-in into
`SkTr-Proto-WP021`, the harness into `SkTr-Harness021`; the profile's lists are put back as they were. If the zip's
hash differs from the WP-007 summary, stop and report.
Gates: B4

## Part B: PC free (only after Stephen says "PC free"), about 100 min

### X1 SF1Edit text dump of the stand-in plugin, about 5 min
```
.venv\Scripts\python.exe tools\pc\sktr_mo2.py enable SkTr-Proto-WP021 --profile SkTr-dev
.venv\Scripts\python.exe tools\pc\sktr_xedit.py run tools\xedit\SkTr_DumpRecords.pas --profile SkTr-dev --short --extra SkTr_Proto_WP021.esm --out tests\gates\WP-021\evidence\proto-dump.txt
.venv\Scripts\python.exe tools\pc\sktr_mo2.py disable SkTr-Proto-WP021 --profile SkTr-dev
node tools\xedit\split-dump.mjs tests\gates\WP-021\evidence\proto-dump.txt tests\gates\WP-021\proto\dump --file SkTr_Proto_WP021.esm
node tools\gates\wp-021\check-prep.mjs --dump
node tools\gates\wp-004\check-no-overrides.mjs tests\gates\WP-021\evidence\proto-dump.txt --file SkTr_Proto_WP021.esm
```
The repo keeps the dump and the hash (`tests\gates\WP-021\proto\`), never the .esm (MASTER-PLAN section 1.1 rule 4).
Gates: B5, B6

### X2 The session chain, about 95 min unattended (seven launches, each quits itself)
```
.venv\Scripts\python.exe tests\gates\WP-021\bor\wp021_runs.py run > tests\gates\WP-021\evidence\runs-console.txt 2>&1
.venv\Scripts\python.exe tests\gates\WP-021\bor\wp021_runs.py status
```
Nobody touches the PC while it runs. In make-a and make-b the Papyrus log must now show, in this order,
`SKTR|P021|slot-start|PASS`, the `SKTR|P021|alias-probe|` line, `spawn-0|PASS` and `spawn-1|PASS ... alias=0`. If
spawn-1 fails again, quote the alias-probe line and the spawn-1 line in the report: `alias=None` with `slot0=None`
means GetAlias is not reaching generated aliases at all, `PlaceActorAtMe gave None` means the templated NPC cannot
be placed (then the next step is a `copyFrom` NPC, not this sheet). A crash, a hang or a skipped session is a **result**, not a reason to stop: the
chain goes on (the B chain does not depend on the A chain). Per session the driver keeps, under
`tests\gates\WP-021\evidence\sessions\<id>\`: the harness user log, the full Papyrus log, exit.txt, watch.json (the
heartbeat as it arrived), shots.txt (window captures; the PNGs stay under `E:\SkipTracerDev\evidence\E1\`),
lists-during.txt, and on a crash or kill winevents.txt and crashdumps.txt.

Branches:
- **A save is missing** (exit 8 in make-a or make-b): `RequestSaveByName` did nothing. Rebuild with the other call and
  repeat from that session: `wp021_runs.py build --save-method request`, then
  `wp021_runs.py run --from make-a --save-method request` (or `--from make-b`).
- **make-a or make-b fails** `core-running`, `encounter-live` or `homeship-given`: the test setup did not come up.
  Report the user log and the Papyrus log; do not work around it (B7 or B12 stays unmet).
- **A load waits on a message box** (removed-a/removed-b/reload: no START, the session is killed at its timeout,
  outcome HANG_KILLED, and a capture in shots.txt shows a box such as "This save relies on content that is no longer
  available"): that is not a hang. Open the captures, write the text in the results' Load message table, then rerun
  that session **attended** (PC free, one person at the PC who clicks the default answer once and notes which):
  `wp021_runs.py run --only removed-a` (then `--only reload-a`; the same for b). The answer can then be no better than
  Partial (a click was needed).
- **A removed session crashes or hangs during the hold**: that is G-15's answer. Do not rerun it to get a better
  result. Keep the evidence; Part C records it.

Then, from the evidence (Part C's gate-check re-runs them):
```
node tools\gates\wp-021\check-sessions.mjs --session make-a
node tools\gates\wp-021\check-sessions.mjs --session keep-a
node tools\gates\wp-021\check-sessions.mjs --session removed-a --measured
node tools\gates\wp-021\check-stability.mjs --session removed-a --min-seconds 1800 --measured
node tools\gates\wp-021\check-sessions.mjs --session reload-a --measured
node tools\gates\wp-021\check-sessions.mjs --session make-b
node tools\gates\wp-021\check-sessions.mjs --session removed-b --measured
node tools\gates\wp-021\check-stability.mjs --session removed-b --min-seconds 1800 --measured
node tools\gates\wp-021\check-sessions.mjs --session reload-b --measured
node tools\gates\wp-021\check-sessions.mjs --profile
```
`--measured` passes when the session is a valid measurement whatever its result (the removal was real and the game
ended in a classified way); `stable=yes|no` in its output is the result. The strict form (no `--measured`) holds for
make-a, keep-a and make-b, because those set the test up.
Gates: B7, B8, B9, B10, B11, B12, B13, B14, B15, B16

### Then
Tell Stephen the PC is his again (the game, MO2 and SF1Edit closed).

## Part C: windowless, about 20 min

### C1 Fill the measured tables, then write what only a person can
```
node tools\gates\wp-021\check-results.mjs --fill
```
This writes the Sessions, Papyrus, Stability, Spawned actors and Cleanup tables and the `captures` column of Load
message from the evidence (never type those by hand: B18 re-derives them). Then, in `docs\parts\WP-021\gate-results.md`:
- **Load message** (B17, manual): open the PNGs each session's `shots.txt` lists. In each `TO WRITE` cell write the
  text of any message the load showed, whether it waited for a click and who clicked, or `none seen (<first and last
  capture names>)`.
- **Answer:** set `G15-ANSWER:` to the word the rule gives (Yes, No or Partial; `check-results.mjs --answer` names the
  rule's word if it disagrees), `G15-BRANCH:` to `documented uninstall path` or `revert to a pre-install save`, and
  `G15-EVIDENCE:` to the session folders and the lines read (for example the stability rows and the Papyrus counts).
- **Status** line: `RESULT (bor run <date>, commit <sha>)`. **Notes:** anything the tables do not show (a Papyrus line
  worth quoting with session and line number, a message only seen on screen).
```
node tools\gates\wp-021\check-results.mjs --check
node tools\gates\wp-021\check-results.mjs --answer
```
Gates: B17, B18, B19

### C2 The gap is still current, hygiene, ownership
```
node tools\gates\wp-021\check-gap.mjs
node tools\gates\wp-004\check-hygiene.mjs --paths tests/gates/WP-021,tools/gates/wp-021,docs/parts/WP-021
node tools\gates\wp-021\check-owns.mjs
```
B22 and untracked files: on bor the working copy keeps old untracked output of other WPs (b11 failed B22 only on
`tests\gates\WP-002\evidence\fh\raw\*-yaml\` folders). Those files are not in the branch and C3's `git add` names
only the WP-021 paths, so check-owns lists them in a `NOTE ... untracked file(s) outside the OWNS paths ignored` line
and passes; do not delete or stash them (they are WP-002's raw output). An untracked file **inside** the WP-021 paths
still counts, and any committed or staged change outside them still fails (E_OUTSIDE).
If `check-gap.mjs` fails with E_GAP_STALE, a real uninstall routine has been merged since this branch: report it (the
B chain then tested the stand-in, not the routine; WP-137 repeats it with the real one).
Gates: B20, B21, B22

### C3 Re-verify the ledger, commit, push
Copy `tests\gates\WP-021\leaf-wp-021.2.md` to `.unlazy\m0\gates\leaf-wp-021.2.md`, record B17's EVIDENCE line by hand
(`manual-review: <who> <date>, <png names>, <what they show>`), then:
```
node tools\gates\wp-021\gate-check-redacted.mjs --out tests\gates\WP-021\evidence\gate-check-leaf-wp-021.2.txt -- --root . --cwd . --reverify --approve .unlazy\m0\gates\leaf-wp-021.2.md
copy /Y .unlazy\m0\gates\leaf-wp-021.2.md tests\gates\WP-021\leaf-wp-021.2.md
git add tests\gates\WP-021 docs\parts\WP-021
git commit -m "WP-021: G-15 bor run (leaf-wp-021.2)"
git push -u origin wp-021-removal
```
The wrapper runs the vendored gate-check unchanged and writes its output (console and the --out file, and the
ledger if gate-check wrote a user folder into it) with every `C:\Users\<name>` turned into `C:\Users\USER`
(the repo is public; B21 fails on any other user folder). Its last line is `GATE-CHECK REDACTED exit=<n>`, n being
gate-check's own exit code. Do not redirect gate-check's raw output into the repo.
Never commit a save, a PNG, an .esm or a .pex (only their hashes and text dumps). Report the answer, the three counts
and every unmet gate by id.
