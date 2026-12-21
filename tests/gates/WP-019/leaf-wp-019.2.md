# Gates: leaf-wp-019.2 cruise exit and PCM overlays on bor (PC shell, one CK block, one piloted game session)

OWNS: tests/gates/WP-019/leaf-wp-019.2.md, tests/gates/WP-019/evidence/**, tests/gates/WP-019/proto/**

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo, per docs/parts/WP-019/bor-run.md: build the dev-only harness plugin SkTr_Proto_WP019.esm with the records generator; read the vanilla Planet Content Manager tree and the Free Lanes interdiction quests with a read-only SF1Edit script over the full load order; compile the harness and the overlay probe (never -release) and deploy them; in one CK block (GUI, unavoidable: overlay worldspace, location and PCM node are editor content the generator cannot write) make the dev-only overlay plugin SkTr_Proto_WP019_PCM.esm; collect and dump it (no vanilla override allowed, D26); then one game session with a pilot (computer use or Stephen; no Papyrus call starts cruise) in which the harness waits for cruise, ends it from script (layer, then far-travel dependency, then a teleport in place), brings in a grav-jump arrival, restores the controls, sees a re-entry, and counts five landings while the probe in our overlay logs if the PCM placed it. Windowless except B1 (CK) and B3 (game).

WP-019 acceptance -> gate: "our quest forces a cruise exit like the Starborn interdiction" -> B8 (G-18 answer from the session log; the arrival and re-entry facts in the same line) with B1, B3, B4, B7 as its mechanics; "a PCM overlay test location appears on a planet" -> B9 (G-30 answer) with B2 (how vanilla and the official add-ons hang PCM nodes), B5, B6 (our plugin adds a node under a vanilla branch with no override); "fallbacks per gate table" -> B10 (answers and branches recorded in evidence/answer.json from the evidence alone). A well-evidenced No meets B8 or B9 (gate WP rule: the answer is the deliverable). Positive controls for every absence check run in the cloud on fixtures (leaf-wp-019.1 G7c, G8c, G9c, G10c, G12, G13c); in the session, the hold line (cruise still on before any method runs) is the control that a "cruise ended" reading means our call ended it.

- [ ] B0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-019/leaf-wp-019.2.md
  EXPECT: LEDGER LINT OK manual=0

- [ ] B1: the harness plugin was built by the generator from tests/gates/WP-019/bor/proto (frozen lock): BUILD OK and VERIFY OK in the log, its hash recorded in tests/gates/WP-019/proto/SkTr_Proto_WP019.esm.sha256
  CHECK: node tools/gates/wp-019/check-bor-evidence.mjs --build
  EXPECT: BUILD EVIDENCE OK

- [ ] B2: the SF1Edit lookups over the full load order are whole and recorded: PCM trees, branches and content nodes of Starfield.esm, the Free Lanes interdiction quests read, SFBGS00D.esm loaded, and the route by which other files hang PCM nodes under Starfield.esm branches (prtn-only, parent-list, mixed or none) with the InterdictionSat alias target
  CHECK: node tools/gates/wp-019/check-lookups.mjs
  EXPECT: LOOKUPS RECORDED

- [ ] B3: the harness and the overlay probe compiled with the CK's PapyrusCompiler.exe, without -release or -final
  CHECK: node tools/gates/wp-019/check-bor-evidence.mjs --compile
  EXPECT: COMPILE EVIDENCE OK

- [ ] B4: the MO2 mod SkTr-Proto-WP019 holds the recorded plugin and the compiled harness, and SkTr-Proto-WP019-PCM the compiled probe
  CHECK: node tools/gates/wp-019/check-bor-evidence.mjs --deploy
  EXPECT: DEPLOY EVIDENCE OK

- [ ] B5: the CK-made plugin SkTr_Proto_WP019_PCM.esm was collected into its MO2 mod with its hash recorded, and nothing was left in MO2 overwrite
  CHECK: node tools/gates/wp-019/check-bor-evidence.mjs --collect
  EXPECT: COLLECT EVIDENCE OK

- [ ] B6: the CK plugin's dump holds a new content node under a vanilla PCM branch with an overlay or pack-in as content, our overlay location (LocTypeOverlay and SkTr_Proto019_OverlayKW) and the probe activator, masters only Starfield.esm and SFBGS003.esm, and no override of any vanilla record (D26)
  CHECK: node tools/gates/wp-019/check-pcm-dump.mjs
  EXPECT: PCM PLUGIN OK

- [ ] B7: the piloted game session ran to the harness DONE line with the PCM plugin loaded and quit by itself; sktr_game.py restored the profile and LOCALAPPDATA files and found MO2 overwrite empty (exit 0); no Papyrus error from the WP-019 scripts
  CHECK: node tools/gates/wp-019/check-bor-evidence.mjs --session --pcm
  EXPECT: SESSION EVIDENCE OK

- [ ] B8: G-18 answered from the session log (WP-019 acceptance "our quest forces a cruise exit like the Starborn interdiction"): cruise was seen and still on after the hold, and the first method that ended it, the restored controls, the re-entry and the grav-jump arrival decide Yes, Partial or No (tools/gates/wp-019/lib.mjs decideG18)
  CHECK: node tools/gates/wp-019/check-session.mjs --g18 --out tests/gates/WP-019/evidence/g18-result.txt
  EXPECT: G18 ANSWER

- [ ] B9: G-30 answered from the session log (WP-019 acceptance "a PCM overlay test location appears on a planet"): the probe in our overlay loaded during a landing, in our location, or not after at least 5 landings (decideG30)
  CHECK: node tools/gates/wp-019/check-session.mjs --g30 --out tests/gates/WP-019/evidence/g30-result.txt
  EXPECT: G30 ANSWER

- [ ] B10: the G-18 and G-30 answers, their branches (fallbacks per the gate table) and the vanilla PCM route are recorded in tests/gates/WP-019/evidence/answer.json and equal what the evidence gives
  CHECK: node tools/gates/wp-019/record-answer.mjs --check
  EXPECT: ANSWER RECORDED
