# Gates: leaf-wp-021.2 WP-021 Gate G-15 plugin removal behaviour (bor: compile, build, deploy the v0 zip, SF1Edit dump of the stand-in, the seven-session removal chain, results)

OWNS: tests/gates/WP-021/leaf-wp-021.2.md, tests/gates/WP-021/evidence/**, tests/gates/WP-021/proto/**, docs/parts/WP-021/gate-results.md

Scope: on bor (E:\SkipTracerDev\repo, cmd.exe as WP-002 recorded, Python only through .venv\Scripts\python.exe, branch wp-021-removal), the run of docs/parts/WP-021/bor-run.md: compile the dev-only harness (vanilla imports only) and the stand-in encounter without -release, build the stand-in plugin SkTr_Proto_WP021.esm and seven harness variants, install the stored WP-007 tag zip as the v0 build, dump the stand-in with SF1Edit, run the session chain through tests/gates/WP-021/bor/wp021_runs.py (make-a, keep-a, removed-a, reload-a; make-b with the cleanup stand-in, removed-b, reload-b; the removal is done in the dev MO2 profile's files with MO2 closed), then fill and answer docs/parts/WP-021/gate-results.md. Each gate's description starts with its window class: "windowless" runs from a shell while Stephen uses the PC; "PC free" needs evidence from a session that opens SF1Edit or the game, which runs only after Stephen says "PC free" (the CHECK itself only reads evidence files). G-15 is a gate check: a removal that crashes or hangs is a recorded answer (No or Partial), not an unmet gate, so the removed and reload sessions are checked as measurements (--measured) and the verdict is gate B19's. The running encounter, the cleanup routine and the coc-built saves are stand-ins (gate-results.md says which); the WP-021 block and the clause map are in tests/gates/WP-021/wp-021-block.md. Manual gate: B17. Batch b12 (2026-12-11) is a clean re-run of the whole sheet after b11 (its ledger, evidence, dump and results are kept in tests/gates/WP-021/runs/b11/): b11's make sessions could not fill the own-base slot (GetAlias(1) of the encounter quest gave None), so the stand-in now keeps that actor in alias 0 of a second quest SkTr_Proto021_Slot and logs an alias-probe facts line; the stand-in changed, so Part A and X1 run again.

- [ ] B0: (windowless) this ledger passes strict lint with no error and no warning except the manual-gate warning of B17 (bor-run A0)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-021/leaf-wp-021.2.md --manual B17
  EXPECT: LEDGER LINT OK manual=1
  EVIDENCE: pending

- [ ] B1: (windowless) acceptance "with the v0 build": the stored WP-007 tag build's plugin hash equals plugin/SkipTracer.esm.sha256 and no script, record or packaging file changed since its commit (bor-run A1)
  CHECK: node tools/gates/wp-021/check-v0.mjs
  EXPECT: /^V0 IS BASE [0-9a-f]{7} [0-9a-f]{12}/m
  EVIDENCE: pending

- [ ] B2: (windowless) the harness compiled against vanilla sources only and the stand-in against scripts/Source, both without -release, exit 0 (bor-run A2)
  CHECK: node tools/gates/wp-021/check-prep.mjs --compile
  EXPECT: PREP OK compile
  EVIDENCE: pending

- [ ] B3: (windowless) the stand-in plugin and one harness variant per session were built from the frozen locks, each with the mode, save name and hold of wp021_runs.py's session table (bor-run A3)
  CHECK: node tools/gates/wp-021/check-prep.mjs --builds
  EXPECT: PREP OK builds
  EVIDENCE: pending

- [ ] B4: (windowless) acceptance "with the v0 build": the installed zip's SHA-256 equals the WP-007 summary, the installed SkipTracer.esm equals the committed hash, the v0 mod holds no loose script, and the deployed stand-in and harness equal the builds (bor-run A4)
  CHECK: node tools/gates/wp-021/check-prep.mjs --deploy
  EXPECT: PREP OK deploy
  EVIDENCE: pending

- [ ] B5: (PC free) the SF1Edit text dump of the stand-in plugin is split under tests/gates/WP-021/proto/dump with every record of its lock, and its hash file equals the build (MASTER-PLAN section 1.1 rule 4) (bor-run X1)
  CHECK: node tools/gates/wp-021/check-prep.mjs --dump
  EXPECT: PREP OK dump
  EVIDENCE: pending

- [ ] B6: (PC free) the stand-in plugin overrides no vanilla record (bor-run X1)
  CHECK: node tools/gates/wp-004/check-no-overrides.mjs tests/gates/WP-021/evidence/proto-dump.txt --file SkTr_Proto_WP021.esm
  EXPECT: NO VANILLA OVERRIDES
  EVIDENCE: pending

- [ ] B7: (PC free) acceptance "plus a running test encounter: save": make-a came up (home ship, Skip Tracer's quests running, the stand-in live with both actors in its aliases, SkTr:Debug's timer beating), saved SkTr021_A and quit by itself (bor-run X2)
  CHECK: node tools/gates/wp-021/check-sessions.mjs --session make-a
  EXPECT: SESSIONS OK make-a
  EVIDENCE: pending

- [ ] B8: (PC free) the control keep-a loaded SkTr021_A with everything still installed: the encounter still live, the same actors, the stand-in's load registration fired, 5 minutes held (bor-run X2)
  CHECK: node tools/gates/wp-021/check-sessions.mjs --session keep-a
  EXPECT: SESSIONS OK keep-a
  EVIDENCE: pending

- [ ] B9: (PC free) acceptance "remove plugin, load": removed-a loaded SkTr021_A with SkipTracer.esm and the stand-in off in the profile and gone in game (core-absent, proto-absent, forms gone), logs kept, and the game ended in a classified way (bor-run X2)
  CHECK: node tools/gates/wp-021/check-sessions.mjs --session removed-a --measured
  EXPECT: SESSIONS MEASURED removed-a
  EVIDENCE: pending

- [ ] B10: (PC free) acceptance "30 minutes of stability" (no cleanup): removed-a's hold was 1800 s or more and its heartbeat, gaps and exit were measured (stable=yes or no in the output) (bor-run X2)
  CHECK: node tools/gates/wp-021/check-stability.mjs --session removed-a --min-seconds 1800 --measured
  EXPECT: STABILITY MEASURED removed-a min=1800
  EVIDENCE: pending

- [ ] B11: (PC free) the save made after removal (SkTr021_A_after) was loaded again with the plugin still removed (reload-a), or is unreachable because removed-a left no save (bor-run X2)
  CHECK: node tools/gates/wp-021/check-sessions.mjs --session reload-a --measured
  EXPECT: SESSIONS MEASURED reload-a
  EVIDENCE: pending

- [ ] B12: (PC free) acceptance "repeat with the cleanup routine run first": make-b came up as make-a, then the stand-in's stand-down ran (StopSystems, timers, events, actors, every SkTr quest stopped, no SkTr timer after it) before the save SkTr021_B (bor-run X2)
  CHECK: node tools/gates/wp-021/check-sessions.mjs --session make-b
  EXPECT: SESSIONS OK make-b
  EVIDENCE: pending

- [ ] B13: (PC free) removed-b loaded SkTr021_B with the plugin and the stand-in removed, logs kept, and ended in a classified way (bor-run X2)
  CHECK: node tools/gates/wp-021/check-sessions.mjs --session removed-b --measured
  EXPECT: SESSIONS MEASURED removed-b
  EVIDENCE: pending

- [ ] B14: (PC free) acceptance "30 minutes of stability" (after the cleanup routine): removed-b's hold was 1800 s or more and was measured (bor-run X2)
  CHECK: node tools/gates/wp-021/check-stability.mjs --session removed-b --min-seconds 1800 --measured
  EXPECT: STABILITY MEASURED removed-b min=1800
  EVIDENCE: pending

- [ ] B15: (PC free) SkTr021_B_after was loaded again with the plugin still removed (reload-b), or is unreachable because removed-b left no save (bor-run X2)
  CHECK: node tools/gates/wp-021/check-sessions.mjs --session reload-b --measured
  EXPECT: SESSIONS MEASURED reload-b
  EVIDENCE: pending

- [ ] B16: (PC free) the dev profile's lists and INIs were put back after the chain (hashes before equal after) (bor-run X2)
  CHECK: node tools/gates/wp-021/check-sessions.mjs --profile
  EXPECT: PROFILE RESTORED
  EVIDENCE: pending

- [ ] B17: (PC free, manual) acceptance "record the message": a person opened the window captures of keep-a, removed-a, reload-a, removed-b and reload-b and wrote in the Load message table the text of any message the load showed, whether it waited for a click and who clicked, or "none seen" with the capture names (bor-run Part C)
  EVIDENCE: pending

- [ ] B18: (windowless) acceptance "record ... Papyrus log errors and 30 minutes of stability": every measured table of gate-results.md equals what the evidence gives and every load message cell is written (bor-run C1)
  CHECK: node tools/gates/wp-021/check-results.mjs --check
  EXPECT: RESULTS MATCH EVIDENCE
  EVIDENCE: pending

- [ ] B19: (windowless) "Output feeds WP-030 (decision) and WP-137": G-15's answer is recorded Yes, No or Partial as the evidence rule gives it, with the branch (documented uninstall path or revert to a pre-install save) and the evidence named (bor-run C1)
  CHECK: node tools/gates/wp-021/check-results.mjs --answer
  EXPECT: /^G15 ANSWER RECORDED (Yes|No|Partial)/m
  EVIDENCE: pending

- [ ] B20: (windowless) the cleanup gap is still current (no Prepare to uninstall or Go to ground routine merged) and recorded in gate-results.md (bor-run C2)
  CHECK: node tools/gates/wp-021/check-gap.mjs
  EXPECT: /^CLEANUP GAP RECORDED/m
  EVIDENCE: pending

- [ ] B21: (windowless) no WP-021 file holds the banned word, a user folder other than C:\Users\USER, a Steam ID or an e-mail address (bor-run C2)
  CHECK: node tools/gates/wp-004/check-hygiene.mjs --paths tests/gates/WP-021,tools/gates/wp-021,docs/parts/WP-021
  EXPECT: WP004 HYGIENE OK
  EVIDENCE: pending

- [ ] B22: (windowless) every file the branch changes lies under tests/gates/WP-021, tools/gates/wp-021 or docs/parts/WP-021; untracked files outside those paths are not in the branch and are only listed (b11: old WP-002 raw yaml folders in the bor working copy) (bor-run C2)
  CHECK: node tools/gates/wp-021/check-owns.mjs
  EXPECT: /^OWNS OK/m
  EVIDENCE: pending
