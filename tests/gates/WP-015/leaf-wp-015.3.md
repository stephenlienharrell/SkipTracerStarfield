# Gates: leaf-wp-015.3 signature-ship lifecycle, landing, ship records' file, companion plugin, hail on bor (plan leaf 2: G-60, G-61, RT-23, RT-33)

OWNS: tests/gates/WP-015/leaf-wp-015.3.md, tests/gates/WP-015/evidence/**

Scope: on bor, after Part A of docs/parts/WP-015/bor-run.md (built, compiled and deployed for leaf-wp-015.2) and its ships session: the game sessions of the programs g60 (G-60, twenty sessions with save and load between), g61 (G-61, one session over the landing sites) and hail (the Message-form hail, RT-33; Stephen presses one of its three buttons), then the recorded answers. The ship records' file and the companion plugin are answered from the ships session of leaf-wp-015.2 and the build report. The dialogue hail of the WP-015 block (scene, text-only line, three player replies) cannot be written by the records generator (scenes and dialogue branches are E_UNSUPPORTED): it needs the Creation Kit or the RT-33 fallback, which C8 tests (a question for Stephen in docs/parts/WP-015/bor-run.md).

WP-015 acceptance -> gate (block in tests/gates/WP-015/wp-015-block.md): G-60 "park, bring in, escape as Essential at low hull, return, stage swap, 20 times with save and load between; the named captain is the one found aboard; whether a vanilla boarding quest populates the ship and what killing the captain aboard writes are recorded" -> C1, C6; G-61 "lands 150-300 m from the player at a spot our script chooses at runtime, on 3 planets (flat, hilly, near water) and beside a settlement; failures recorded; takes off and is released" -> C2, C7 (water is not decided by the harness: Partial at best, recorded); "ship records' file: which file each record goes to and which masters it adds; pass = full design with masters Starfield.esm and SFBGS003.esm (plus our main plugin for a companion); BlueprintShips-Starfield.esm as a master goes to Stephen (RT-23)" -> leaf-wp-015.2 B3/B3p and C4; "the companion plugin" -> C5; "the hail ... fallback a Message-form hail (RT-33)" -> C3, C8.

- [ ] C0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-015/leaf-wp-015.3.md
  EXPECT: LEDGER LINT OK manual=0

- [ ] C1: the twenty g60 sessions ran, each from the save the one before named
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --sessions g60
  EXPECT: SESSIONS OK g60 sessions=20

- [ ] C2: the g61 session ran to its DONE line and quit by itself
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --sessions g61
  EXPECT: SESSIONS OK g61 sessions=1

- [ ] C3: the hail session ran to its DONE line (a reply button was pressed) and quit by itself
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --sessions hail
  EXPECT: SESSIONS OK hail sessions=1

- [ ] C4: the ship records' file answered: which plugin (A plain medium master, or B BlueprintShips- companion) holds working ships and with which masters; a needed BlueprintShips-Starfield.esm master is answered Partial and goes to Stephen as RT-23
  CHECK: node tools/gates/wp-015/record-answer.mjs --question records --check
  EXPECT: ANSWER RECORDED records=

- [ ] C5: the companion plugin answered: does BlueprintShips-SkTr_Proto_WP015.esm load with its parent when plugins.txt does not list it
  CHECK: node tools/gates/wp-015/record-answer.mjs --question companion --check
  EXPECT: ANSWER RECORDED companion=

- [ ] C6: G-60 answered: twenty lifecycle rounds with the same persistent refs after every load, arrive, bleed out, escape, the stage swap at round 11, the end releasing both; who is aboard, our captain in the cockpit and killing the captain recorded
  CHECK: node tools/gates/wp-015/record-answer.mjs --question g60 --check
  EXPECT: ANSWER RECORDED g60=

- [ ] C7: G-61 answered: landings 150-300 m from the player (metres from the player's height, logged), crew walking out and closing in, take-off, per site with its worldspace and relief; flat, hilly and settlement sites named
  CHECK: node tools/gates/wp-015/record-answer.mjs --question g61 --check
  EXPECT: ANSWER RECORDED g61=

- [ ] C8: the hail answered: the Message-form hail (RT-33) is shown in space and its reply reaches the script
  CHECK: node tools/gates/wp-015/record-answer.mjs --question hail --check
  EXPECT: ANSWER RECORDED hail=

- [ ] C9: the evidence holds no banned word, no Windows user folder and no binary
  CHECK: node tools/gates/wp-015/check-hygiene.mjs
  EXPECT: HYGIENE OK
