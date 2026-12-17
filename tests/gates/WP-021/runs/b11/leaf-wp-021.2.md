# Gates: leaf-wp-021.2 WP-021 Gate G-15 plugin removal behaviour (bor: compile, build, deploy the v0 zip, SF1Edit dump of the stand-in, the seven-session removal chain, results)

OWNS: tests/gates/WP-021/leaf-wp-021.2.md, tests/gates/WP-021/evidence/**, tests/gates/WP-021/proto/**, docs/parts/WP-021/gate-results.md

Scope: on bor (E:\SkipTracerDev\repo, cmd.exe as WP-002 recorded, Python only through .venv\Scripts\python.exe, branch wp-021-removal), the run of docs/parts/WP-021/bor-run.md: compile the dev-only harness (vanilla imports only) and the stand-in encounter without -release, build the stand-in plugin SkTr_Proto_WP021.esm and seven harness variants, install the stored WP-007 tag zip as the v0 build, dump the stand-in with SF1Edit, run the session chain through tests/gates/WP-021/bor/wp021_runs.py (make-a, keep-a, removed-a, reload-a; make-b with the cleanup stand-in, removed-b, reload-b; the removal is done in the dev MO2 profile's files with MO2 closed), then fill and answer docs/parts/WP-021/gate-results.md. Each gate's description starts with its window class: "windowless" runs from a shell while Stephen uses the PC; "PC free" needs evidence from a session that opens SF1Edit or the game, which runs only after Stephen says "PC free" (the CHECK itself only reads evidence files). G-15 is a gate check: a removal that crashes or hangs is a recorded answer (No or Partial), not an unmet gate, so the removed and reload sessions are checked as measurements (--measured) and the verdict is gate B19's. The running encounter, the cleanup routine and the coc-built saves are stand-ins (gate-results.md says which); the WP-021 block and the clause map are in tests/gates/WP-021/wp-021-block.md. Manual gate: B17.

- [x] B0: (windowless) this ledger passes strict lint with no error and no warning except the manual-gate warning of B17 (bor-run A0)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-021/leaf-wp-021.2.md --manual B17
  EXPECT: LEDGER LINT OK manual=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=d545337ad6a0470b835d3cd22b99e6f71f10c03e23d07860637bd668dc5e62e9; exit=0; EXPECT=matched; output-sha256=955236fc6942146a3d7021742c91b255e69ea67ba9964a04629acb9a7d59a7bd; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=0c0527bc47a1/5 entries

- [x] B1: (windowless) acceptance "with the v0 build": the stored WP-007 tag build's plugin hash equals plugin/SkipTracer.esm.sha256 and no script, record or packaging file changed since its commit (bor-run A1)
  CHECK: node tools/gates/wp-021/check-v0.mjs
  EXPECT: /^V0 IS BASE [0-9a-f]{7} [0-9a-f]{12}/m
  EVIDENCE: automatic-evidence=v1; definition-sha256=438ee83b715d82efb77761e3ab0d51b87296bb5ff50b15295d4af6e6c6d33b4c; exit=0; EXPECT=matched; output-sha256=431a927d1095cdf1ce958f00ee737d4b10e3504135eaf43ca7320277d218e4e6; output-bytes=32; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=0c0527bc47a1/5 entries

- [x] B2: (windowless) the harness compiled against vanilla sources only and the stand-in against scripts/Source, both without -release, exit 0 (bor-run A2)
  CHECK: node tools/gates/wp-021/check-prep.mjs --compile
  EXPECT: PREP OK compile
  EVIDENCE: automatic-evidence=v1; definition-sha256=7e96f4fb64540f52b0c0d28df8ab2b142f5dac30b6024088d335e47369257831; exit=0; EXPECT=matched; output-sha256=22fc8a2a80174eb93b13caef061232f0f9fb9e031269479ca5a8d89c860bb754; output-bytes=16; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=0c0527bc47a1/5 entries

- [x] B3: (windowless) the stand-in plugin and one harness variant per session were built from the frozen locks, each with the mode, save name and hold of wp021_runs.py's session table (bor-run A3)
  CHECK: node tools/gates/wp-021/check-prep.mjs --builds
  EXPECT: PREP OK builds
  EVIDENCE: automatic-evidence=v1; definition-sha256=b38b0c90e5973e621987a4c1734b077cd67f2341f4df5fcde8bff7600e0db842; exit=0; EXPECT=matched; output-sha256=15134bab24b1b7c67d4f967db29c3a7022a28f91949f290bbcfc9964c5c781e1; output-bytes=15; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=0c0527bc47a1/5 entries

- [x] B4: (windowless) acceptance "with the v0 build": the installed zip's SHA-256 equals the WP-007 summary, the installed SkipTracer.esm equals the committed hash, the v0 mod holds no loose script, and the deployed stand-in and harness equal the builds (bor-run A4)
  CHECK: node tools/gates/wp-021/check-prep.mjs --deploy
  EXPECT: PREP OK deploy
  EVIDENCE: automatic-evidence=v1; definition-sha256=f3e2228ed3d11dc9c34122f7d7a45f582acab25a2276a2c3f62fc9f1df2ab0e2; exit=0; EXPECT=matched; output-sha256=df9e95335231f3e062b2484ba8bebda228670db4fbcdc6a40843d7a9abf13b0a; output-bytes=15; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=0c0527bc47a1/5 entries

- [x] B5: (PC free) the SF1Edit text dump of the stand-in plugin is split under tests/gates/WP-021/proto/dump with every record of its lock, and its hash file equals the build (MASTER-PLAN section 1.1 rule 4) (bor-run X1)
  CHECK: node tools/gates/wp-021/check-prep.mjs --dump
  EXPECT: PREP OK dump
  EVIDENCE: automatic-evidence=v1; definition-sha256=c76a9ba68ca991e04296fd2d509912b49881d4b3e72b62299b6a6f899b93d78a; exit=0; EXPECT=matched; output-sha256=ce184ec8129e0f71d05bcd03e9565ea2186e041cb1e02c293a8ec2effc0d6b0f; output-bytes=13; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=0c0527bc47a1/5 entries

- [x] B6: (PC free) the stand-in plugin overrides no vanilla record (bor-run X1)
  CHECK: node tools/gates/wp-004/check-no-overrides.mjs tests/gates/WP-021/evidence/proto-dump.txt --file SkTr_Proto_WP021.esm
  EXPECT: NO VANILLA OVERRIDES
  EVIDENCE: automatic-evidence=v1; definition-sha256=4fa239ef0f6b41e48c71af22b961a1bad37a29f3b6340f9e3eef7613b9d130f0; exit=0; EXPECT=matched; output-sha256=58171d05a42c2c5cbb8138a4f28f9785456e1d97d022bdd8a8a0a2e89a2272b9; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=0c0527bc47a1/5 entries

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

- [x] B16: (PC free) the dev profile's lists and INIs were put back after the chain (hashes before equal after) (bor-run X2)
  CHECK: node tools/gates/wp-021/check-sessions.mjs --profile
  EXPECT: PROFILE RESTORED
  EVIDENCE: automatic-evidence=v1; definition-sha256=bcd0d0202809e6cc4b87bc66790a95ebfaf5e06a78d008b53deef121fc5dc546; exit=0; EXPECT=matched; output-sha256=45e140835ab7be549ebe23a781eedfc2fb86d165235bbfa26a1a1f580ff473ab; output-bytes=17; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=0c0527bc47a1/5 entries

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

- [x] B20: (windowless) the cleanup gap is still current (no Prepare to uninstall or Go to ground routine merged) and recorded in gate-results.md (bor-run C2)
  CHECK: node tools/gates/wp-021/check-gap.mjs
  EXPECT: /^CLEANUP GAP RECORDED/m
  EVIDENCE: automatic-evidence=v1; definition-sha256=d91327e0920d6ab77a5e7393fce312e552bf3f180225aaf4e6eae367c0e886bb; exit=0; EXPECT=matched; output-sha256=6eb0d99226250393e5490b5c24046b9ecf7d0e3ac012e9948f13fc03f712caf8; output-bytes=42; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=0c0527bc47a1/5 entries

- [x] B21: (windowless) no WP-021 file holds the banned word, a user folder other than C:\Users\USER, a Steam ID or an e-mail address (bor-run C2)
  CHECK: node tools/gates/wp-004/check-hygiene.mjs --paths tests/gates/WP-021,tools/gates/wp-021,docs/parts/WP-021
  EXPECT: WP004 HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=35b758252df85f1178eb61cfb94c342fb131e0486bceee7f07d228da02ed3094; exit=0; EXPECT=matched; output-sha256=ab1f4029bf0819fb35e7b112a31db49d8d1ca690d36503a786a369b5d8c15db7; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\repo; path=0c0527bc47a1/5 entries

- [ ] B22: (windowless) every file the branch changes lies under tests/gates/WP-021, tools/gates/wp-021 or docs/parts/WP-021 (bor-run C2)
  CHECK: node tools/gates/wp-021/check-owns.mjs
  EXPECT: /^OWNS OK/m
  EVIDENCE: pending
