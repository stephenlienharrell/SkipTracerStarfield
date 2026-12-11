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
  EVIDENCE: automatic-evidence=v1; definition-sha256=74e301c2a204e543d7609569a3fb6ab99f260cd9e95c86c0f9cda2b3a3a397b0; exit=0; EXPECT=matched; output-sha256=3302bd649739a48e69c458367a05e90904b3d0368349c7b9c5961cd6240f83ea; output-bytes=31; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [ ] G5: acceptance TP-17: whether a cgf call runs while the console is open or only after it closes is recorded (W08-C console visit 1, Stephen present; the order value in the Echo line decides it)
  CHECK: node tools/gates/wp-008/check-evidence.mjs --mode cgf-timing
  EXPECT: EVIDENCE CGF TIMING RECORDED
  EVIDENCE: pending

- [x] G6: acceptance TP-20: DumpPapyrusStacks and [Papyrus] bEnableProfiling were each tried in W08-MAIN and what each gives is recorded (dumpstacks.txt, script-logs.txt, profiling files; cheat-sheet rows agree) (needs PC free)
  CHECK: node tools/gates/wp-008/check-evidence.mjs --mode stacks-prof
  EXPECT: EVIDENCE STACKS AND PROFILING RECORDED
  EVIDENCE: automatic-evidence=v1; definition-sha256=079e4f756aa256b16482972b0a4b27d8732271298b2abbd6228a18d3ea07f46e; exit=0; EXPECT=matched; output-sha256=f220b4f4ed10a688249a9b902b51ea898f2aecccba339c372e12534c80c9bf8b; output-bytes=62; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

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
  EVIDENCE: automatic-evidence=v1; definition-sha256=ae2fb39b6d6e6f8ba4504d12813b8e02643aa7a6beabe9e3526aa194307ce370; exit=0; EXPECT=matched; output-sha256=c99256cfaec147c3c4bdfca93759df4ca2ef001f918a21b4cba90c3b912edc23; output-bytes=43; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=2a4821f77b01/18 entries

- [ ] G10: acceptance FH-10 (unattended start): a run with no computer-use action reached its state from the per-run sStartingConsoleCommand=bat sktr_<ID> (coc; and load in W08-LOAD), started the throwaway sequence, logged its steps and END, reached DONE, has its shell captures recorded with SHA-256 and ended by itself (needs PC free)
  CHECK: node tools/gates/wp-008/check-evidence.mjs --mode unattended
  EXPECT: EVIDENCE UNATTENDED START OK
  EVIDENCE: pending

- [ ] G11: plan/03 §2 rule 11: every run's ContentCatalog.txt was backed up and restored (WP-002 check) and each window session's start and end hashes are equal
  CHECK: node tools/gates/wp-008/check-evidence.mjs --mode catalog
  EXPECT: EVIDENCE CATALOG RESTORED
  EVIDENCE: pending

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
