# Gates: leaf-wp-015.3 signature-ship lifecycle, landing, ship records' file, companion plugin, hail on bor (plan leaf 2: G-60, G-61, RT-23, RT-33)

OWNS: tests/gates/WP-015/leaf-wp-015.3.md, tests/gates/WP-015/evidence/**

Scope: on bor, after Part A of docs/parts/WP-015/bor-run.md (built, compiled and deployed for leaf-wp-015.2) and its ships session: the game sessions of the programs g60 (G-60, twenty sessions with save and load between), g61 (G-61, one session over the landing sites) and hail (the Message-form hail, RT-33; Stephen presses one of its three buttons), then the recorded answers. The ship records' file and the companion plugin are answered from the ships session of leaf-wp-015.2 and the build report. The dialogue hail of the WP-015 block (scene, text-only line, three player replies) cannot be written by the records generator (scenes and dialogue branches are E_UNSUPPORTED): it needs the Creation Kit or the RT-33 fallback, which C8 tests (a question for Stephen in docs/parts/WP-015/bor-run.md).

WP-015 acceptance -> gate (block in tests/gates/WP-015/wp-015-block.md): G-60 "park, bring in, escape as Essential at low hull, return, stage swap, 20 times with save and load between; the named captain is the one found aboard; whether a vanilla boarding quest populates the ship and what killing the captain aboard writes are recorded" -> C1, C6; G-61 "lands 150-300 m from the player at a spot our script chooses at runtime, on 3 planets (flat, hilly, near water) and beside a settlement; failures recorded; takes off and is released" -> C2, C7 (water is not decided by the harness: Partial at best, recorded); "ship records' file: which file each record goes to and which masters it adds; pass = full design with masters Starfield.esm and SFBGS003.esm (plus our main plugin for a companion); BlueprintShips-Starfield.esm as a master goes to Stephen (RT-23)" -> leaf-wp-015.2 B3/B3p and C4; "the companion plugin" -> C5; "the hail ... fallback a Message-form hail (RT-33)" -> C3, C8.

- [x] C0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-015/leaf-wp-015.3.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=9204920f687034183960f4ac172b6ff4168685ae214bb8e9ddb937b4fb662d48; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp015; path=a4f09f077df5/19 entries

- [x] C1: the twenty g60 sessions ran, each from the save the one before named
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --sessions g60
  EXPECT: SESSIONS OK g60 sessions=20
  EVIDENCE: automatic-evidence=v1; definition-sha256=8b5e2ac19d7a943c2d43369c0cd2586f4cc84bd87e60988c86c70efb7a466e0d; exit=0; EXPECT=matched; output-sha256=853d75c3b218f0336636831bd1d6d290a249d11e9553e48fadad62b4cae6e016; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp015; path=a4f09f077df5/19 entries

- [x] C2: the g61 session ran to its DONE line and quit by itself
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --sessions g61
  EXPECT: SESSIONS OK g61 sessions=1
  EVIDENCE: automatic-evidence=v1; definition-sha256=779c83dbda52d23adcfa0b5462154d4ac25b7501e43c9c8614a47004f17c71fd; exit=0; EXPECT=matched; output-sha256=e76824bbd013cde5ab5b875a10bb1eb1707218783ae2e80ae7c68b6d798bcc68; output-bytes=27; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp015; path=a4f09f077df5/19 entries

- [ ] C3: the hail session ran to its DONE line (a reply button was pressed) and quit by itself
  CHECK: node tools/gates/wp-015/check-bor-evidence.mjs --sessions hail
  EXPECT: SESSIONS OK hail sessions=1

- [x] C4: the ship records' file answered: which plugin (A plain medium master, or B BlueprintShips- companion) holds working ships and with which masters; a needed BlueprintShips-Starfield.esm master is answered Partial and goes to Stephen as RT-23
  CHECK: node tools/gates/wp-015/record-answer.mjs --question records --check
  EXPECT: ANSWER RECORDED records=
  EVIDENCE: automatic-evidence=v1; definition-sha256=6bd2b88d622befef88b6b052463699457d95c3f76463739ac467edc0f97b51da; exit=0; EXPECT=matched; output-sha256=993af1f9a1d598f7a1658c3790011fc7a5ef3ab0c707399d8c4da343ffea3d7a; output-bytes=28; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp015; path=a4f09f077df5/19 entries

- [x] C5: the companion plugin answered: does BlueprintShips-SkTr_Proto_WP015.esm load with its parent when plugins.txt does not list it
  CHECK: node tools/gates/wp-015/record-answer.mjs --question companion --check
  EXPECT: ANSWER RECORDED companion=
  EVIDENCE: automatic-evidence=v1; definition-sha256=07036e77eacbc94d10c3aabc3bd26e51ac73c61a2f0045b8bda14e8437761e67; exit=0; EXPECT=matched; output-sha256=79d0a85a8692a26b7df4d8e565494505c282ae5c6c9ad615e5a012f95758ebd8; output-bytes=30; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp015; path=a4f09f077df5/19 entries

- [x] C6: G-60 answered: twenty lifecycle rounds with the same persistent refs after every load, arrive, bleed out, escape, the stage swap at round 11, the end releasing both; who is aboard, our captain in the cockpit and killing the captain recorded
  CHECK: node tools/gates/wp-015/record-answer.mjs --question g60 --check
  EXPECT: ANSWER RECORDED g60=
  EVIDENCE: automatic-evidence=v1; definition-sha256=27477332545286004988f107f3b105f334ee231755f9feb8203954e6fdc696fd; exit=0; EXPECT=matched; output-sha256=0de09d7ac49e5818642baf9f93ba180cd19c126003f94d198cbc6aab86b46303; output-bytes=23; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp015; path=a4f09f077df5/19 entries

- [x] C7: G-61 answered: landings 150-300 m from the player (metres from the player's height, logged), crew walking out and closing in, take-off, per site with its worldspace and relief; flat, hilly and settlement sites named
  CHECK: node tools/gates/wp-015/record-answer.mjs --question g61 --check
  EXPECT: ANSWER RECORDED g61=
  EVIDENCE: automatic-evidence=v1; definition-sha256=a53828ffdfb97e3a4050cbc8dbea5beb591c7704c7d40fd874141b627dae30fa; exit=0; EXPECT=matched; output-sha256=ae18f5ce1cfb2ef43883d645a32118fa8c4b6e7363af180869a9a8282bb141c8; output-bytes=23; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp015; path=a4f09f077df5/19 entries

- [ ] C8: the hail answered: the Message-form hail (RT-33) is shown in space and its reply reaches the script
  CHECK: node tools/gates/wp-015/record-answer.mjs --question hail --check
  EXPECT: ANSWER RECORDED hail=

- [x] C9: the evidence holds no banned word, no Windows user folder and no binary
  CHECK: node tools/gates/wp-015/check-hygiene.mjs
  EXPECT: HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=f6020e4e7ccca9dfa240d98b4c81a219c8b83b75fbb58c517fe242b05cae6ce8; exit=0; EXPECT=matched; output-sha256=499b5eee77fa8dd6e09c2f5dd2c06b6114cb9ad843eeee93f6991550bcdc2671; output-bytes=21; shell=C:\WINDOWS\system32\cmd.exe; cwd=E:\SkipTracerDev\wt-wp015; path=a4f09f077df5/19 entries
