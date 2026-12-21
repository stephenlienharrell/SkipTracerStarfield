# Gates: leaf-wp-011.2 tracker device terminal on bor (PC shell, one PC-free session, one session with a person)

OWNS: tests/gates/WP-011/leaf-wp-011.2.md, tests/gates/WP-011/evidence/**, tests/gates/WP-011/proto/**, tests/gates/WP-141/records/evidence/dotnet-test.json

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo (Python only through .venv\Scripts\python.exe), per docs/parts/WP-011/bor-run.md: the C# generator tests (new Weapon/Ingestible copies, template body texts, the vanilla lookup); the read-only Mutagen lookup of Starfield.esm (terminal menus with template items and text tags, weapons, aid items; the report holds game text and stays in E:\SkipTracerDev\scratch\WP011\, only tag shapes and hashes are committed); the pick of the two vanilla items the device items copy; the build of the two dev-only test plugins SkTr_Proto_WP011.esm (device items, hidden terminals in an interior cell of their own, four terminal menus, the zero-g and capture cells, the device quest) and SkTr_Proto_WP011_Auto.esm (the harness quest) in the WP-011 block 000C00-000CFF; the compile (never -release) and deploy of the two dev-only scripts; session S1 (PC free, about 10 minutes, no person, quits itself): the harness uses the items in a city on foot, in combat, in zero-g and while captured, opens and closes the terminal 50 times and captures the game window at each open; session D (a person: Stephen, or Claude in a computer-use block): the item in the pilot seat landed and in space, aboard a ship that is not the player's, the paged list and the dossier; the screenshot review; the answer. Each gate's description starts with its window class: "windowless" runs while Stephen uses the PC; "PC free" needs the S1 evidence; "person" needs the session D evidence. Every CHECK only reads files.

WP-011 acceptance -> gate (MASTER-PLAN WP-011 block, snapshot tests/gates/WP-011/wp-011-block.md): item opens the terminal on foot (in a city) -> B10; in combat -> B10; in zero-g -> B10; in the pilot seat -> B16 (landed and in space); while captured (RT-29) -> B10; aboard a hunter ship (RT-29; a ship that is not the player's) -> B16; terminal ref in a different, unloaded interior cell (RT-29) -> B11; 25 dynamic entries with text replacement render (RT-29: 40, with paging) -> B12 (built), B14 (on screen), B16 (both pages entered); open/close 50 times without errors -> B13; tag syntax read from vanilla TMLM (RT-29) -> B2, B3; the yes/no answer and the fallback as a question for Stephen -> B17. Positive controls: B1c (stale .NET evidence), B3c (a lookup without template menus), B4c (a lookup without candidates), B9c (the session checks refuse the bad fixture logs), B14c (a review not tied to S1 captures).

- [ ] B0: (windowless) this ledger passes strict lint with no manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-011/leaf-wp-011.2.md
  EXPECT: LEDGER LINT OK manual=0

- [ ] B1: (windowless) the C# generator builds and every [Fact] of tools/records/SkTrRecords.Tests/ItemTerminalTests.cs passed on the .NET 10 host, for the current C# source (run_dotnet_tests.py evidence; the whole-suite rule of WP-141 G10 included)
  CHECK: node tools/gates/wp-011/check-dotnet-items.mjs
  EXPECT: DOTNET ITEMS TESTS PASSED facts=5

- [ ] B1c: (windowless) control: the .NET evidence of the source before WP-011 is flagged (stale source, no item tests)
  CHECK: node tools/gates/wp-011/check-dotnet-items.mjs --evidence tests/gates/WP-011/fixtures/dotnet-test-before-wp011.json --must-flag
  EXPECT: DOTNET ITEMS CONTROL FLAGGED

- [ ] B1r: (windowless) regression: the WP-141 generator's .NET gate (leaf-wp-141.3 G10) passes for the changed C# source
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs --evidence tests/gates/WP-141/records/evidence/dotnet-test.json --root tools/records
  EXPECT: RECORDS DOTNET TESTS PASSED

- [ ] B2: (windowless) RT-29 "tag syntax read from vanilla TMLM": the read-only Mutagen lookup of Starfield.esm ran (exit 0, its hash recorded, the report kept out of git) and the tag shapes were derived from that same report, with at least one vanilla menu that uses template items or texts
  CHECK: node tools/gates/wp-011/check-bor-evidence.mjs --vanilla
  EXPECT: VANILLA EVIDENCE OK

- [ ] B3: (windowless) the vanilla tag shapes are re-derived from the lookup on bor (its hash equal to the recorded one); the line names how many vanilla template menus there are and how many of the tag shapes our test menus use occur in vanilla (the rest are tried in game and judged in B14)
  CHECK: node tools/gates/wp-011/vanilla-tags.mjs --vanilla E:/SkipTracerDev/scratch/WP011/vanilla.json --meta tests/gates/WP-011/evidence/vanilla.json.meta --spec tests/gates/WP-011/bor/proto/records/proto011.yaml --out tests/gates/WP-011/evidence/vanilla-tags.json
  EXPECT: VANILLA TAGS OK

- [ ] B3c: (windowless) control: a lookup without any template menu is refused (the cloud fixture)
  CHECK: node tools/gates/wp-011/vanilla-tags.mjs --vanilla tests/gates/WP-011/fixtures/vanilla-notemplate.json --spec tests/gates/WP-011/bor/proto/records/proto011.yaml --out tests/gates/WP-011/evidence/vanilla-tags-control.json --must-flag
  EXPECT: TAGS CONTROL FLAGGED E_NO_TEMPLATES

- [ ] B4: (windowless) the two vanilla items the device items copy were picked from the bor lookup by the fixed rules (unscripted, preferred EditorIDs first), and the committed picks file is exactly that pick
  CHECK: node tools/gates/wp-011/render-items.mjs pick --vanilla E:/SkipTracerDev/scratch/WP011/vanilla.json --check
  EXPECT: PICKS CURRENT

- [ ] B4r: (windowless) the device item spec tests/gates/WP-011/bor/proto/records/proto011-items.json is the render of those picks
  CHECK: node tools/gates/wp-011/render-items.mjs render --check
  EXPECT: ITEMS RENDER CURRENT

- [ ] B4c: (windowless) control: a lookup without any candidate weapon is refused
  CHECK: node tools/gates/wp-011/render-items.mjs pick --vanilla tests/gates/WP-011/fixtures/vanilla-nopick.json --must-flag
  EXPECT: PICK CONTROL FLAGGED E_PICK

- [ ] B5: (windowless) both test plugins were built by the records generator with frozen locks (BUILD OK and VERIFY OK in each log, hashes recorded in tests/gates/WP-011/proto/), and the specs still plan to the committed plans (device item bases aside)
  CHECK: node tools/gates/wp-011/check-bor-evidence.mjs --build && node tools/gates/wp-011/check-plans.mjs
  EXPECT: PLANS CURRENT plugins=2

- [ ] B6: (windowless) both dev-only scripts compiled with the bor compiler, without -release or -final
  CHECK: node tools/gates/wp-011/check-bor-evidence.mjs --compile
  EXPECT: COMPILE EVIDENCE OK

- [ ] B7: (windowless) the MO2 mod SkTr-Proto-WP011 holds exactly the recorded plugins and the compiled scripts
  CHECK: node tools/gates/wp-011/check-bor-evidence.mjs --deploy
  EXPECT: DEPLOY EVIDENCE OK

- [ ] B8: (PC free) session S1 ran to the harness DONE line and quit by itself; sktr_game.py restored the profile and LOCALAPPDATA files and found MO2's overwrite empty (exit 0); at least one window capture was taken at an open terminal
  CHECK: node tools/gates/wp-011/check-bor-evidence.mjs --s1
  EXPECT: S1 EVIDENCE OK

- [ ] B9: (PC free) the S1 log shows the harness started, found the device quest of the other plugin and finished
  CHECK: node tools/gates/wp-011/check-session.mjs --log tests/gates/WP-011/evidence/s1/SkTr_Harness011.user.log --check s1 --out tests/gates/WP-011/evidence/s1-session.txt
  EXPECT: S1 SESSION OK

- [ ] B9c: (windowless) control: the session checks refuse the bad fixture logs (no combat state, a loaded terminal cell, 25 entries, 49 cycles, a Papyrus error in our script, no space opening)
  CHECK: node tools/gates/wp-011/check-session.mjs --log tests/gates/WP-011/fixtures/sessions/s1-no-combat.log --check scenarios --must-flag && node tools/gates/wp-011/check-session.mjs --log tests/gates/WP-011/fixtures/sessions/s1-loaded.log --check unloaded --must-flag && node tools/gates/wp-011/check-session.mjs --log tests/gates/WP-011/fixtures/sessions/s1-short.log --check entries --must-flag && node tools/gates/wp-011/check-session.mjs --log tests/gates/WP-011/fixtures/sessions/s1-few-cycles.log --check cycles --papyrus tests/gates/WP-011/fixtures/sessions/papyrus-good.log --must-flag && node tools/gates/wp-011/check-session.mjs --log tests/gates/WP-011/fixtures/sessions/s1-good.log --check cycles --papyrus tests/gates/WP-011/fixtures/sessions/papyrus-errors.log --must-flag && node tools/gates/wp-011/check-session.mjs --log tests/gates/WP-011/fixtures/sessions/d-no-space.log --check d --must-flag
  EXPECT: SESSION CONTROL FLAGGED d E_PILOT_SPACE

- [ ] B10: (PC free) WP-011 acceptance: in each scripted state an item the player carries (the aid-type or the weapon-type device, used through EquipItem as from the favourites) opened the terminal, logged in that state, and a script closed it: on foot in New Atlantis (not in an interior), in combat (IsInCombat), in zero-g (gravity under 0.05) and captured (player controls off, gear in a locker)
  CHECK: node tools/gates/wp-011/check-session.mjs --log tests/gates/WP-011/evidence/s1/SkTr_Harness011.user.log --check scenarios --out tests/gates/WP-011/evidence/s1-scenarios.txt
  EXPECT: ITEM OPENS IN EVERY SCRIPTED SCENARIO

- [ ] B11: (PC free) RT-29: every terminal that opened started with its ref in the test plugin's own interior cell, not loaded and not the player's cell
  CHECK: node tools/gates/wp-011/check-session.mjs --log tests/gates/WP-011/evidence/s1/SkTr_Harness011.user.log --check unloaded --out tests/gates/WP-011/evidence/s1-unloaded.txt
  EXPECT: TERMINAL OPENED FROM AN UNLOADED CELL

- [ ] B12: (PC free) RT-29: before every open the device built 40 dynamic entries (pages of 20 and 20) and 4 dynamic body texts with text replacement data
  CHECK: node tools/gates/wp-011/check-session.mjs --log tests/gates/WP-011/evidence/s1/SkTr_Harness011.user.log --check entries --out tests/gates/WP-011/evidence/s1-entries.txt
  EXPECT: DYNAMIC CONTENT BUILT entries=40

- [ ] B13: (PC free) WP-011 acceptance: 50 open/close cycles through an item, each opened and closed, with no Papyrus error naming the test scripts
  CHECK: node tools/gates/wp-011/check-session.mjs --log tests/gates/WP-011/evidence/s1/SkTr_Harness011.user.log --check cycles --papyrus tests/gates/WP-011/evidence/s1/papyrus-sktr-lines.log --out tests/gates/WP-011/evidence/s1-cycles.txt
  EXPECT: OPEN CLOSE CYCLES OK

- [ ] B14: (windowless, reviewer) WP-011 acceptance "dynamic entries with text replacement render": the reviewer (Stephen, or a Claude session on bor reading the PNGs) recorded in tests/gates/WP-011/evidence/render-review.json, for S1 captures named by their hashes, that the list rows show faction names and numbers and the template body texts show values, verdict yes
  CHECK: node tools/gates/wp-011/check-render-review.mjs
  EXPECT: RENDER REVIEW RECORDED verdict=yes

- [ ] B14c: (windowless) control: a review that names a capture S1 did not take and says yes over raw tags is refused
  CHECK: node tools/gates/wp-011/check-render-review.mjs --review tests/gates/WP-011/fixtures/sessions/render-review-bad.json --shots tests/gates/WP-011/fixtures/sessions/s1-shots.json --must-flag
  EXPECT: RENDER CONTROL FLAGGED E_NOT_S1

- [ ] B15: (person) session D ran to the DONE line written after "End test session" and the game quit by itself; sktr_game.py restored everything (exit 0)
  CHECK: node tools/gates/wp-011/check-bor-evidence.mjs --d
  EXPECT: D EVIDENCE OK

- [ ] B16: (person) WP-011 acceptance "pilot seat" and RT-29 "aboard a hunter ship": a person used a device item and the terminal opened in the pilot seat landed and in the pilot seat in space, and aboard a ship that is not the player's home ship; the paged list (both pages) and the dossier were entered; every such open started from the unloaded cell
  CHECK: node tools/gates/wp-011/check-session.mjs --log tests/gates/WP-011/evidence/d/SkTr_Harness011.user.log --check d --out tests/gates/WP-011/evidence/d-session.txt
  EXPECT: PERSON SESSION OK

- [ ] B17: (windowless) gate G-10's answer (Yes, Partial or No), every fact with its evidence, and, when not Yes, the fallback question for Stephen are recorded in tests/gates/WP-011/evidence/answer.json from the two session logs, their Papyrus lines and the review
  CHECK: node tools/gates/wp-011/record-answer.mjs --s1 tests/gates/WP-011/evidence/s1/SkTr_Harness011.user.log --s1-papyrus tests/gates/WP-011/evidence/s1/papyrus-sktr-lines.log --d tests/gates/WP-011/evidence/d/SkTr_Harness011.user.log --d-papyrus tests/gates/WP-011/evidence/d/papyrus-sktr-lines.log --render tests/gates/WP-011/evidence/render-review.json --out tests/gates/WP-011/evidence/answer.json --check
  EXPECT: ANSWER CURRENT answer=
