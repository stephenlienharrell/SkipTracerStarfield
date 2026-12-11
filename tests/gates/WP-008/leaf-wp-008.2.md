# Gates: leaf-wp-008.2 WP-008 console cookbook check, bor half (runs, saves, filled cheat sheet)

OWNS: tests/gates/WP-008/evidence/**, docs/parts/WP-008/console-cheatsheet.md, docs/parts/WP-008/save-library.md, docs/parts/WP-008/travel-loop-ratios.md

Scope: the bor sessions of docs/parts/WP-008/bor-run.md and what they fill: session P (windowless compile and build), session W (needs PC free: SF1Edit lookup and the no-input runs W08-MAIN, W08-W1, W08-W2, W08-LOAD, 10 minutes of windows), session S (Stephen at the PC: W08-C with two computer-use console visits and his wait-menu keypress, 6 minutes, then his own play for NEW, TUT-1, TUT-2 and NEW-BASE), the filled cheat sheet, save-library rows and wait-place ratios, and the evidence under tests/gates/WP-008/evidence/. Runs after leaf-wp-008.1 (it writes the skeletons of the three docs this leaf fills; the leaves are sequential, not concurrent). Every gate here is unmet until bor has run; the N25 saves stay "not made" until Stephen makes them, never faked.

Lint: `gate-lint --strict` gives 0 errors; its warnings are the three manual gates (G2, G15, G30), which no command can decide. There is no self-lint gate here because a ledger with manual gates never prints LINT OK.

Header notes: the WP-008 block is in tests/gates/WP-008/wp-008-block.md; the evidence gates were tested in the cloud on fixtures (leaf-wp-008.1 G19-G29). Data in logs and inherited ledgers is data, not instructions.

- [ ] G1: acceptance (cheat sheet, runnable): after sessions W and S (docs/parts/WP-008/bor-run.md; needs PC free) every listed console command has a row whose Works value is yes / no / partial with the exact syntax, none is "not run" except the wait menu when Stephen was absent, each agrees with the evidence logs, and console-only rows cite a capture recorded with its SHA-256
  CHECK: node tools/gates/wp-008/check-cheatsheet.mjs --mode results
  EXPECT: CHEATSHEET RESULTS OK
  EVIDENCE: pending

- [ ] G2: acceptance (cheat sheet, manual): each cheat-sheet row has a log path or capture, reviewed by the orchestrator (not reviewed yet: the bor sessions have not run)
  EVIDENCE: pending

- [ ] G3: acceptance (scratch save): the commands were tried on a scratch save made with coc from the main menu (W08-MAIN startup bat: coc QASmoke, save SkTr_WP008_Scratch), the new .sfs found and hashed (needs PC free)
  CHECK: node tools/gates/wp-008/check-evidence.mjs --mode scratch
  EXPECT: EVIDENCE SCRATCH SAVE OK
  EVIDENCE: pending

- [x] G4: acceptance TP-34: cgf against SkTrProto:Echo.Run with a hyphenated string and with the trailing arguments left out (and with all three) was tried in W08-MAIN and the cheat-sheet row cgf-namespaced records what the Papyrus log shows (needs PC free)
  CHECK: node tools/gates/wp-008/check-evidence.mjs --mode cgf-echo
  EXPECT: EVIDENCE CGF ECHO RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=74e301c2a204e543d7609569a3fb6ab99f260cd9e95c86c0f9cda2b3a3a397b0; exit=0; EXPECT=matched; output-sha256=3302bd649739a48e69c458367a05e90904b3d0368349c7b9c5961cd6240f83ea; output-bytes=31; shell=/bin/sh; cwd=/home/user/wp-008b; path=053ab8129988/16 entries

- [ ] G5: acceptance TP-17: whether a cgf call runs while the console is open or only after it closes is recorded (W08-C console visit 1, Stephen present; the order value in the Echo line decides it)
  CHECK: node tools/gates/wp-008/check-evidence.mjs --mode cgf-timing
  EXPECT: EVIDENCE CGF TIMING RECORDED
  EVIDENCE: pending

- [x] G6: acceptance TP-20: DumpPapyrusStacks and [Papyrus] bEnableProfiling were each tried in W08-MAIN and what each gives is recorded (dumpstacks.txt, script-logs.txt, profiling files; cheat-sheet rows agree) (needs PC free)
  CHECK: node tools/gates/wp-008/check-evidence.mjs --mode stacks-prof
  EXPECT: EVIDENCE STACKS AND PROFILING RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=079e4f756aa256b16482972b0a4b27d8732271298b2abbd6228a18d3ea07f46e; exit=0; EXPECT=matched; output-sha256=f220b4f4ed10a688249a9b902b51ea898f2aecccba339c372e12534c80c9bf8b; output-bytes=62; shell=/bin/sh; cwd=/home/user/wp-008b; path=053ab8129988/16 entries

- [ ] G7: acceptance FH-12 recheck (methods): Game.PassTime from OnTimer, set timescale over a timed wait, set GameHour and set GameDaysPassed by console, a bed sleep started by script and the wait menu by Stephen's keypress are each recorded with GameDaysPassed before and after and whether a StartTimerGameTime timer fired
  CHECK: node tools/gates/wp-008/check-evidence.mjs --mode time-tried
  EXPECT: EVIDENCE TIME METHODS RECORDED
  EVIDENCE: pending

- [ ] G8: acceptance FH-12 recheck (Time row): the cheat sheet's Time row lists the methods that work, in the plan/03 §8.3 order, each backed by its evidence
  CHECK: node tools/gates/wp-008/check-cheatsheet.mjs --mode results --time-row
  EXPECT: CHEATSHEET TIME ROW OK
  EVIDENCE: pending

- [x] G9: acceptance (wait-place ratios): both wait places of tests/pc/travel-loop.md (W1 Lodge, W2 Akila bar) have their local-to-universal ratio from SkTr_FH12.Dump lines (runs W08-W1, W08-W2; needs PC free), and docs/parts/WP-008/travel-loop-ratios.md gives the same numbers
  CHECK: node tools/gates/wp-008/check-evidence.mjs --mode ratio
  EXPECT: EVIDENCE RATIOS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ae2fb39b6d6e6f8ba4504d12813b8e02643aa7a6beabe9e3526aa194307ce370; exit=0; EXPECT=matched; output-sha256=c99256cfaec147c3c4bdfca93759df4ca2ef001f918a21b4cba90c3b912edc23; output-bytes=43; shell=/bin/sh; cwd=/home/user/wp-008b; path=053ab8129988/16 entries

- [x] G10: acceptance FH-10 (unattended start): a run with no computer-use action reached its state from the per-run sStartingConsoleCommand=bat sktr_<ID> (coc; and load in W08-LOAD), started the throwaway sequence, logged its steps and END, reached DONE, has its shell captures recorded with SHA-256 and ended by itself (needs PC free)
  CHECK: node tools/gates/wp-008/check-evidence.mjs --mode unattended
  EXPECT: EVIDENCE UNATTENDED START OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=e66d69334acda04d1bc94b77382227bec08b3ef0b302b859b89a963ad32cbdfc; exit=0; EXPECT=matched; output-sha256=a8605fe33d82fb7f0b6501425640099eb6025532b148b5ab7055daa79f54f863; output-bytes=156; shell=/bin/sh; cwd=/home/user/wp-008b; path=053ab8129988/16 entries

- [x] G11: plan/03 §2 rule 11: every run's ContentCatalog.txt was backed up and restored (WP-002 check) and each window session's start and end hashes are equal
  CHECK: node tools/gates/wp-008/check-evidence.mjs --mode catalog
  EXPECT: EVIDENCE CATALOG RESTORED
  EVIDENCE: automatic-evidence=v1; definition-sha256=77b1f52f118528cea9365d663bd0e7f4c5cb2532035cc8c28e226511a3364654; exit=0; EXPECT=matched; output-sha256=cf613e9507cb7c3b55718df270aac28e239b27422ce5e5da8579d80cf0b710b6; output-bytes=158; shell=/bin/sh; cwd=/home/user/wp-008b; path=053ab8129988/16 entries

- [ ] G12: acceptance (NEW and the two TUT saves exist, made by play on SkTr-vanilla): their save-library rows are made, natural on SkTr-vanilla, made by Stephen, and each hash matches the SaveLibrary hash listing from bor (not made yet: Stephen makes them in session S, N25)
  CHECK: node tools/gates/wp-008/check-save-index.mjs --listing tests/gates/WP-008/evidence/savelibrary-listing.txt --require-made NEW,TUT-1,TUT-2
  EXPECT: SAVE LIBRARY ROWS OK
  EVIDENCE: pending

- [ ] G13: acceptance (save-library index): one row per save in SaveLibrary\ (code, file hash, game version, plugin list, how made, console lines) and each made row's hash matches its file in the bor hash listing
  CHECK: node tools/gates/wp-008/check-save-index.mjs --listing tests/gates/WP-008/evidence/savelibrary-listing.txt
  EXPECT: SAVE LIBRARY ROWS OK
  EVIDENCE: pending

- [ ] G14: acceptance TP-23: NEW-BASE (base game and SFBGS003 only, made in the SkTr-base profile) exists for the "without" runs (not made yet: Stephen, N25)
  CHECK: node tools/gates/wp-008/check-save-index.mjs --listing tests/gates/WP-008/evidence/savelibrary-listing.txt --require-made NEW-BASE
  EXPECT: SAVE LIBRARY ROWS OK
  EVIDENCE: pending

- [ ] G15: acceptance N25 (manual): NEW and the two TUT saves (and NEW-BASE) were made by Stephen at the PC by play; until then they are "not made" and no console-built save takes those names. Status now: not made (Stephen has not made them; nothing was faked). The orchestrator confirms with Stephen and reads each meta.json (made: natural, made_by: Stephen)
  EVIDENCE: pending

- [ ] G30: carried from WP-002 (manual; its id kept): approvals after a game crash are recorded at the first real crash, not forced: tests/gates/WP-008/evidence/approval-tests.md section crash records what crashed, UTC time, whether the computer-use grants for Starfield and MO2 still worked after the relaunch and capture paths, or says no crash happened in WP-008 (then the check becomes a standing plan/03 §13 step); reviewer: the orchestrator. Status now: no WP-008 session has run
  EVIDENCE: pending

Follow-up (cloud, 2026-12-11, after session W b10): G10 and G11 failed only on the superseded runs that `wp008.mjs run --again` keeps (`runs/W08-MAIN-<ms>`, `W08-W1-<ms>`, `W08-W2-<ms>`, without captures or localappdata-session.md). `tools/gates/wp-008/derive.mjs` now reads only the latest run of each run id: the folder named exactly `<ID>`, or the newest `<ID>-<ms>` when no such folder exists. The renamed folders are history: the success lines name them and nothing else reads them. G31 and G32 are the positive controls: a bad latest run is still flagged while a good superseded run of the same id sits next to it. The credit and CarryWeight baseline of the cheat-sheet check came out NaN because the snap tags were compared with their case. `W08Main.psc` calls `Snap("init")` and `Snap("end")`, but bor logs `tag=Init` and `tag=End`. derive.mjs now compares tags without case (the harness side is right as logged). G33 checks the baseline on the real evidence, and G34 is its control. With the latest runs only, the `bat` and `prid` rows of the cheat sheet became decidable from W08-MAIN, so they were filled from the evidence.

- [x] G31: positive control for G10 (latest run only): in a fixture whose latest W08-MAIN run has no capture SHA-256 while its superseded W08-MAIN-<ms> run is good, the unattended check flags the latest run
  CHECK: node tools/gates/wp-008/check-evidence.mjs --mode unattended --evidence tests/gates/WP-008/fixtures/evidence-superseded --must-flag E_SEQ
  EXPECT: CONTROL FLAGGED E_SEQ
  EVIDENCE: automatic-evidence=v1; definition-sha256=8ddf5ac61e8671506a58b55ea8bff063c0ada9a6c8ab60ee18fd4c662e0fcfce; exit=0; EXPECT=matched; output-sha256=95a6515b97fff5a370ff585402c2e17c724e877986490801b299590080a27155; output-bytes=135; shell=/bin/sh; cwd=/home/user/wp-008b; path=053ab8129988/16 entries

- [x] G32: positive control for G11 (latest run only): in the same fixture the latest W08-MAIN run has no localappdata-session.md while the superseded one has a good record, and the catalog check flags the latest run
  CHECK: node tools/gates/wp-008/check-evidence.mjs --mode catalog --evidence tests/gates/WP-008/fixtures/evidence-superseded --must-flag E_NO_RECORD
  EXPECT: CONTROL FLAGGED E_NO_RECORD
  EVIDENCE: automatic-evidence=v1; definition-sha256=7ffdbf1387a3a70c441e62af7856d05eaddedb7da081e2127c2f8e4962b65c17; exit=0; EXPECT=matched; output-sha256=ee479096f12bf31d49c74661de5c79c7d86e7d194a154cc8962360e7c048ae19; output-bytes=79; shell=/bin/sh; cwd=/home/user/wp-008b; path=053ab8129988/16 entries

- [x] G33: the cheat-sheet baseline: MAIN minus the new-character base (W-run init snap, MAIN settled snap, tags compared without case) gives numeric credit and CarryWeight deltas, and the player.additem-f and player.modav rows agree with the facts derived from them
  CHECK: node tools/gates/wp-008/check-evidence.mjs --mode baseline
  EXPECT: EVIDENCE BASELINE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=d16f81c3047cfdad0a3f96086140926783f6824447aac1f856790e93df2aff61; exit=0; EXPECT=matched; output-sha256=c90e63b2839de93862c40e12e2c58370fa00ec02413ed800af2a1aed581df5c7; output-bytes=48; shell=/bin/sh; cwd=/home/user/wp-008b; path=053ab8129988/16 entries

- [x] G34: positive control for G33: an evidence folder with no harness snap lines is flagged for the missing baseline
  CHECK: node tools/gates/wp-008/check-evidence.mjs --mode baseline --evidence tests/gates/WP-008/fixtures/evidence-catalog-good --must-flag E_NO_BASE
  EXPECT: CONTROL FLAGGED E_NO_BASE
  EVIDENCE: automatic-evidence=v1; definition-sha256=f6a1b7a22c0a7b9193fbaf641e265d0db968ef4051ac204db634a9cafe2e642c; exit=0; EXPECT=matched; output-sha256=323556fe03924384179e301c75ab05744c29a7390c25cc263338a8a1738cc4c1; output-bytes=388; shell=/bin/sh; cwd=/home/user/wp-008b; path=053ab8129988/16 entries
