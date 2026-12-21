# WP-044 on bor: the run for leaf-wp-044.2 (hunter factions, grunt templates tiers 1-2, grunt slots)

Written by leaf-wp-044.1 (cloud, 2026-12-17). Ledger: `tests/gates/WP-044/leaf-wp-044.2.md`. Every command runs in
**cmd.exe** (the shell WP-002 recorded) from `E:\SkipTracerDev\repo`, Python only through `.venv\Scripts\python.exe`.
Part A and Part C are windowless (Stephen may use the PC). Part B opens SF1Edit three times and starts the game once,
all by script, each closing itself; it runs **only after Stephen says "PC free"**. Nothing here starts the Creation
Kit, and no step needs the screen or computer use. Time: Part A about 25 min (the first .NET restore may take longer),
Part B about 15 min (SF1Edit 3 x 3 min, one game session about 5 min), Part C about 5 min.

## Re-run 3 (after the bor run 2 audit fix): what to run now

Bor run 2 (commit 899817f) met 18/19; only B15 was unmet (`audit phase=after count=1`, no detail). The fix (see
`docs/parts/WP-044/grunts.md` "Bor run 2 finding" and `gate-decisions.md`) changes only the dev-only harness: its
script (the grunts are handled in `Exercise()`, which releases every reference before the after audit; every audit
lists what it finds) and its plugin spec (`GoneTimeout` 60, new `LateTimeout`). The shipped `GruntSlots.psc` and
`plugin\records\` are unchanged, so `SkipTracer.esm`, `SkipTracer - Main.ba2` of run 2 and all A1-A3 and B1 evidence
stay valid: A1, A2, **A3** (`tools\build.ps1 -SkipXEdit`) and B1 are **not** run again. Run, in this order, every
command of:

1. **A0** (fetch and fast-forward `wp-044-grunts`);
2. **A4** (harness plugin rebuilt with the new property, harness script recompiled);
3. **A5** (deploy: the run-2 package again, and the new harness into `SkTr-Harness044`);
4. **B2** only of Part B, after Stephen says "PC free" (one game session, about 6 min; up to 3 min more only if the
   after audit still counts something);
5. **C1, C2, C3** (C3's commit message: `WP-044 leaf-wp-044.2 (bor): re-run 3 after the audit fix`).

Report C3's met/unmet line. Expected: `audit phase=after count=0 live=0 pending=0 kept=0` with no `auditref|phase=after`
line. If B15 is still unmet, report every `SKTR|H044|auditref|phase=after` and `phase=late` line and the `audit`
lines of `tests\gates\WP-044\evidence\session\SkTr_Harness044.user.log` (they name each reference still found, its
base, whether it is disabled, deleted or dead, and its distance; compare its FormID with the four spawn lines).

## Re-run 2 (after the bor run 1 fixes): what to run now

Bor run 1 (commit 0a5a3b3) met 16/19; B11, B14 and B15 were unmet. The fixes (branch `wp-044-grunts`, see
`docs/parts/WP-044/grunts.md` "Bor run 1 findings") change only the shipped slot script
`scripts\Source\SkTr\Encounters\GruntSlots.psc` and the dev-only harness (its script and its plugin spec, which gains
one property). `plugin\records\` is unchanged, so `SkipTracer.esm`, its recorded hash, the .NET evidence and the
SF1Edit evidence of run 1 stay valid and A1, A2 and B1 are **not** run again (C3's gate-check re-verifies B1-B2 and
B6-B8 from the committed evidence). Run, in this order, every command of:

1. **A0** (fetch and fast-forward `wp-044-grunts`);
2. **A3** (`tools\build.ps1 -SkipXEdit`: recompiles `GruntSlots.psc` into a new `SkipTracer - Main.ba2`);
3. **A4** (harness plugin rebuilt with the new property, harness script recompiled);
4. **A5** (deploy: the new archive and harness into the two MO2 mods);
5. **B2** only of Part B, after Stephen says "PC free" (one game session, about 5 min);
6. **C1, C2, C3** (C3's commit message: `WP-044 leaf-wp-044.2 (bor): re-run 2 after the suit and cleanup fixes`).

Report C3's met/unmet line. Expected after the fixes: every grunt's look line `suit=yes`, every gone line
`disabled=yes deleted=yes dead=no`, `audit phase=after count=0`. If B11 is still unmet, report the four look lines
(their `helmet`, `p3d`, `combat` and `dead` fields say which engine state the grunt was in); if B14 is unmet, report
the gone lines and the `[Enc] grunt slot <n> on [SkTr:Encounters:GruntSlots ...] cleared ...` lines of
`tests\gates\WP-044\evidence\session\papyrus-sktr-lines.log` (since the fix every slot line names the quest, so the
evidence filter keeps it; in run 1 they were dropped).

## Full run (run 1; kept for a rebuild from scratch)

The chain is the shell-only build of MASTER-PLAN section 2.5: records generator (A2) -> PapyrusCompiler and Archive2
inside `tools\build.ps1` (A3) -> SF1Edit gates (B1) -> one harness session (B2).

Rules: binaries never enter git (only hashes); `Starfield.esm` and `SFBGS003.esm` are only read; MO2, the game, the CK
and SF1Edit must be closed for `deploy`, `sktr_xedit` and `run`; the dev-only harness plugin `SkTr_Harness044.esm`
lives only in the MO2 mod `SkTr-Harness044` and is enabled only for the session (sktr_game.py turns it on and restores
the lists), so it is **not** active in `SkTr-dev` during the SF1Edit steps. Every gate's evidence is under
`tests\gates\WP-044\evidence\`. Gate-check output goes into the repo only through the redacting wrapper (C3).

## What is tested

- Records (cloud-built, `plugin\records\wp044-grunts.yaml`): five hidden factions `SkTr_Fac_*` (Tracker-side and
  Fleet-side hunters are mutual enemies, D64), four leveled NPC lists `SkTr_LL_Grunt_T<1|2>_<Tracker|Fleet>` over
  vanilla leveled actors (no vanilla list edited), four grunt templates `SkTr_Grunt_T<1|2>_<Tracker|Fleet>` templated
  on those lists that keep their own factions and keywords (`SkTr_KW_Spawned`, P-29, and a tier keyword), two outfits,
  and the test quest `SkTr_Test_GruntSlots` with four Optional alias slots and the shipped script
  `SkTr:Encounters:GruntSlots`. Each grunt gets its pool suit as both its default and its space outfit
  (`SetOutfit(suit)` and `SetOutfit(suit, True)`; run 1 set only the first, and the Crimson Fleet grunts kept their
  vanilla space suit).
- The session: the dev-only harness quest starts on a coc start, starts `SkTr_Test_GruntSlots`, spawns slot 0 tier 1
  Tracker, slot 1 tier 1 Fleet, slot 2 tier 2 Tracker, slot 3 tier 2 Fleet through `GruntSlots.SpawnGrunt`, logs what
  each actor is, makes each grunt essential (the Tracker-side and Fleet-side grunts are enemies, D64, and fight at the
  player; in run 1 one was killed, and a dead grunt is left to the engine by design, P-21, so the living-grunt cleanup
  needs four living grunts), checks the suits, the "dbg audit" count by `SkTr_KW_Spawned`, that a filled slot refuses a second
  spawn, then `CleanupAll()` and logs that every slot is empty and every grunt disabled and deleted, then (holding no
  grunt any more) the audit again, with every reference it finds listed (`auditref`) and split into live, pending
  (deleted) and kept (disabled). It quits the game by itself.

## Part A: windowless, about 25 min

### A0 Branch and folder
```
git fetch origin
git checkout wp-044-grunts
git pull --ff-only
if not exist tests\gates\WP-044\evidence mkdir tests\gates\WP-044\evidence
```

### A1 C# generator tests (xunit; includes the new LeveledTests)
```
.venv\Scripts\python.exe tools\records\run_dotnet_tests.py > tests\gates\WP-044\evidence\dotnet-test.txt 2>&1
node tools\gates\wp-141\records\check-dotnet-evidence.mjs
node tools\gates\wp-044\check-dotnet-leveled.mjs
```
The first must end `DOTNET TESTS PASSED` (it rewrites `tests\gates\WP-141\records\evidence\dotnet-test.json`, bound to
the C# source hash); the second must print `RECORDS DOTNET TESTS PASSED`, the third `DOTNET LEVELED TESTS PASSED`. If a
test fails, stop and report `dotnet-test.txt`. Gates: B1, B1c.

### A2 Generator: SkipTracer.esm from plugin\records (frozen lock), header check, hash
```
.venv\Scripts\python.exe tools\records\sktr_records.py build --frozen --out tools\records\out\wp044 > tests\gates\WP-044\evidence\build-real.txt 2>&1
node tools\build\esm-check.mjs tools\records\out\wp044\SkipTracer.esm --masters Starfield.esm,SFBGS003.esm --reference "E:\SkipTracerDev\Stock Game\Data\SFBGS003.esm" > tests\gates\WP-044\evidence\esm-check.txt 2>&1
node tools\gates\wp-004\record-esm.mjs --esm tools\records\out\wp044\SkipTracer.esm --record plugin\SkipTracer.esm.sha256 --manifest plugin\harvest-manifest.json
copy /Y tools\records\out\wp044\SkipTracer.esm E:\SkipTracerDev\MO2\mods\SkipTracer-work\SkipTracer.esm
node tools\gates\wp-044\check-bor-evidence.mjs --generator
```
`build-real.txt` must end `BUILD OK` (with two `VERIFY OK` and `HEADER OK` before it); `esm-check.txt` must end
`ESM HEADER OK records=47 own=47` (own = records: no vanilla record is edited) with `LVLN:4`, `NPC_:4`, `OTFT:2`,
`FACT:5` in its `sigs=` line. The copy puts the new plugin where `build.ps1` (esmFrom folder) and SF1Edit read it. The
last command must print `GENERATOR EVIDENCE OK`. Gates: B2.

### A3 tools\build.ps1: compile every script (no -release), checks, Archive2, package
```
powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1 -SkipXEdit > tests\gates\WP-044\evidence\build-ps1.txt 2>&1
node tools\gates\wp-044\check-bor-evidence.mjs --package
```
`build-ps1.txt` must end `BUILD OK dev-<sha7>...` (the version may end `-dirty`, because A2 changed the harvest
manifest; that is expected) and show `plugin SkipTracer.esm sha256=<the A2 hash>`, the compile of every script
(`GruntSlots.psc` included), `CLOSURE OK`, `RELEASE GATE OK`, `== Archive2 Main` and the
read-back. The check must print `PACKAGE EVIDENCE OK`. If the compile fails, report the `compile.log` lines it names.
Gates: B3.

### A4 Harness plugin and script (dev-only)
```
.venv\Scripts\python.exe tests\gates\WP-044\bor\wp044_runs.py build
.venv\Scripts\python.exe tests\gates\WP-044\bor\wp044_runs.py compile
node tools\gates\wp-044\check-bor-evidence.mjs --harness
```
`build` must print `BUILD OK SkTr_Harness044.esm <sha256>`, `compile` `COMPILE OK` (never -release; the harness imports
`scripts\Source` for `SkTr:Encounters:GruntSlots`). The check must print `HARNESS EVIDENCE OK`. Gates: B4.

### A5 Deploy (MO2 closed)
```
.venv\Scripts\python.exe tests\gates\WP-044\bor\wp044_runs.py deploy
node tools\gates\wp-044\check-bor-evidence.mjs --deploy
```
Copies `SkipTracer.esm` and every `SkipTracer - *.ba2` from the newest `E:\SkipTracerDev\build\dev-*\package` (A3)
into `SkipTracer-work` and removes that mod's loose `Scripts\` folder (left by earlier runs: loose `.pex` would win over
the archive, and the session must test the archived scripts); the harness plugin and `.pex` go into `SkTr-Harness044`.
To pick another package, add `--package <folder>`. The check must print `DEPLOY EVIDENCE OK`. Gates: B5.

## Part B: PC free only (after Stephen says "PC free"), about 15 min

Before B1: MO2, the game, the CK and SF1Edit closed; MO2 `overwrite` empty; `SkTr_Harness044.esm` not active in
`SkTr-dev`.

### B1 SF1Edit: report line, header gate, record dump (opens SF1Edit three times; each closes itself)
```
.venv\Scripts\python.exe tools\pc\sktr_xedit.py run SkTr_Report.pas --profile SkTr-dev --timeout 900 --launch mo2 --short --gate --out tests\gates\WP-044\evidence\sktr-report.txt
node tools\build\report-line.mjs tests\gates\WP-044\evidence\sktr-report.txt --file SkipTracer.esm --masters Starfield.esm,SFBGS003.esm
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_HeaderGate.pas -ProfileName SkTr-dev -Short -Out tests\gates\WP-044\evidence\headergate.txt
node tools\gates\wp-004\check-header.mjs tests\gates\WP-044\evidence\headergate.txt
node tools\gates\wp-044\check-bor-evidence.mjs --sigs
powershell -NoProfile -ExecutionPolicy Bypass -File tools\pc\sktr_xedit.ps1 tools\xedit\SkTr_DumpRecords.pas -ProfileName SkTr-dev -Short -Out tests\gates\WP-044\evidence\core-dump.txt
node tools\xedit\split-dump.mjs tests\gates\WP-044\evidence\core-dump.txt plugin\dump --file SkipTracer.esm
```
`report-line.mjs` must print `REPORT LINE OK files=1` (OVERRIDES=0 ITM=0 DELETED=0 ERRORS=0); `check-header.mjs`
`HEADER GATE OK`; `--sigs` `XEDIT SIGS OK` (SF1Edit counts LVLN 4, NPC_ 4, OTFT 2, FACT 5 and no override). The dump
refreshes the committed SF1Edit text dump `plugin\dump\SkipTracer.esm\` (input of the build's script closure).
Gates: B6, B7, B8.

### B2 The game session (one start, about 5 min, quits itself)
```
.venv\Scripts\python.exe tests\gates\WP-044\bor\wp044_runs.py run
node tools\gates\wp-044\check-bor-evidence.mjs --session
```
One `sktr_game.py` session: bat `coc NewAtlantisSpaceport`, the mods `SkipTracer-work` and `SkTr-Harness044` and their
plugins on for the session only, Papyrus logging on, done line `SKTR|DONE|H044|`. `run` must print `RUN EXIT 0`; the
check `SESSION EVIDENCE OK`. If the run times out, report `tests\gates\WP-044\evidence\run-console.txt` and the last
lines of `tests\gates\WP-044\evidence\session\SkTr_Harness044.user.log`. Gates: B9.

## Part C: windowless, about 5 min

### C1 Decide the session from the harness log (one part per gate)
```
node tools\gates\wp-044\check-session.mjs --part spawns
node tools\gates\wp-044\check-session.mjs --part suits
node tools\gates\wp-044\check-session.mjs --part audit
node tools\gates\wp-044\check-session.mjs --part refill
node tools\gates\wp-044\check-session.mjs --part cleanup
node tools\gates\wp-044\check-session.mjs --part after
```
Each prints its OK line or `FAIL` lines naming what the log shows. A FAIL is a finding to report, not a reason to edit
anything: `suits` (SetOutfit of both outfits while disabled), `audit` (FindAllReferencesWithKeyword sees keywords of the actor's base)
and `after` (deleted refs leave the loaded set within GoneTimeout, 60 s, once nothing holds them; the after audit lists
every reference it still finds) test engine behaviour the cloud could not read.
Gates: B10, B11, B12, B13, B14, B15.

### C2 Hygiene of the evidence (public repo) and the record rules on bor's planner
```
node tools\gates\wp-044\check-hygiene.mjs --paths tests\gates\WP-044\evidence,plugin\dump\SkipTracer.esm,plugin\SkipTracer.esm.sha256,plugin\harvest-manifest.json
node tools\gates\wp-044\check-spec.mjs
```
The first must print `HYGIENE OK` (a Windows user folder or e-mail in the evidence must be redacted before the
commit); the second `GRUNT SPEC OK ... spawned_kw=4/4 ...` (the P-29 scan, run by the venv Python's planner on bor).
Gates: B16, B17.

### C3 Gate check (redacted) and commit
```
node tools\gates\wp-004\lint-ledger.mjs tests\gates\WP-044\leaf-wp-044.2.md
node tools\gates\wp-200\redact-gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-044\leaf-wp-044.2.md --out tests\gates\WP-044\evidence\gate-check.txt
git add tests\gates\WP-044 tests\gates\WP-141\records\evidence\dotnet-test.json plugin\SkipTracer.esm.sha256 plugin\harvest-manifest.json plugin\dump\SkipTracer.esm
git commit -m "WP-044 leaf-wp-044.2 (bor): grunt records built, packed and gated; grunt slot session"
git push
```
Since the WP-006 b21 fix the wrapper runs gate-check on a temp copy of the ledger, so it never modifies a committed cloud ledger (any ledger not named `leaf-*.2.md`; the output ends with `LEDGER UNCHANGED`); a bor ledger (`leaf-*.2.md`, whose bor ticks are the point of the run) is then replaced by the run's copy, redacted (`LEDGER UPDATED`) (`docs/parts/WP-006/b21-fixes.md`).
Gates: B0. Report the met/unmet line of `gate-check.txt` and, for any unmet gate, its FAIL lines.
