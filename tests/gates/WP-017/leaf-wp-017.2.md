# Gates: leaf-wp-017.2 boards, poster script and runtime placement on bor (two throwaway plugins, SF1Edit header gate, three self-quitting game sessions)

OWNS: tests/gates/WP-017/leaf-wp-017.2.md, tests/gates/WP-017/evidence/**

Scope: on bor, in cmd.exe from E:\SkipTracerDev\repo, per docs/parts/WP-017/bor-run.md: hash the CK's vanilla sources the G-35 summary read, build the two throwaway prototype plugins SkTr_Proto_WP017.esm and SkTr_Proto_WP017b.esm with the records generator and the game Data folder (never committed), compile and deploy the dev-only harness, then (PC free) one SF1Edit header-gate run and three self-quitting game sessions (S1 fresh start at Trackers Alliance HQ, plugins A then B; S2 the S1 save loaded; S3 fresh start, plugins B then A) whose harness log answers G-01, G-02 and G-29. No Creation Kit, no computer use; only window captures by PrintWindow.

WP-017 acceptance -> gate (MASTER-PLAN WP-017 block, copied whole into leaf-wp-017.1): "G-35 poster script sources read and summarised" -> cloud G1 and here B1 (the installed game's sources are the ones read); "test quest with SFBGS003_WantedPosterQuestScript shows test poster on HQ display with zero overrides on save where SFTA00 done (not before)" -> B2, B5 (zero overrides), B8 (count 0 before SFTA00, >= 1 after; window captures for Stephen's look); "test SMQN under MissionBranch_TA and under MissionBranch (MB_PlayerInTheKey) appear on boards with zero parent overrides, vanilla jobs still appear over 20 refreshes" -> B2, B5, B9, B10; "object placed by PlaceAtMe at Akila HQ and The Key persists across save/load and cell reset" -> B11, B14, B18 (Akila HQ = the Trackers Alliance HQ cell, docs/parts/WP-017/gate-results.md). Added clauses: "does it need runtime registration in MissionParentScript data, does it survive save/load" -> B15 (the fact) with B16/B17 (works after re-registration); "our nodes last child of each branch, no sibling touched (SF1Edit)" -> B2 (read-back rules) and B5 (SF1Edit: no override); "second test plugin appending to both branches, both plugins' jobs appear in either load order over 20 refreshes" -> B9, B10 (A then B) and B21, B22 (B then A); "placement routine run twice leaves one object; anchor disabled -> nothing placed" -> B11; "card in home ship ... OR item route taken" -> the item route (docs/parts/WP-017/gate-results.md G-29, no gate here); "Key display copy container + both buttons placed, linked at runtime, survive save/load, cycling works" -> B11, B14, B18. Positive controls of every checker run in the cloud (leaf-wp-017.1).

- [ ] B0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-017/leaf-wp-017.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: pending

- [ ] B1: G-35 on the installed game: every vanilla source the summary quotes is in the CK's extracted sources and hashes (LF) exactly as the summary's table (bor-run A1)
  CHECK: node tools/gates/wp-017/check-bor-evidence.mjs --sources
  EXPECT: SOURCES MATCH files=7
  EVIDENCE: pending

- [ ] B2: both prototype plugins built with the game Data folder and frozen locks (BUILD OK, two VERIFY OK, HEADER OK, own == records: zero overrides); their Mutagen read-backs keep every node a last child of its branch (or after our own node), starting only our quests, A and B after the same vanilla node (bor-run A2)
  CHECK: node tools/gates/wp-017/check-bor-evidence.mjs --build
  EXPECT: BUILD EVIDENCE OK A=17 B=6 readback=clean
  EVIDENCE: pending

- [ ] B3: the harness script compiled without -release or -final (bor-run A3)
  CHECK: node tools/gates/wp-017/check-bor-evidence.mjs --compile
  EXPECT: COMPILE EVIDENCE OK
  EVIDENCE: pending

- [ ] B4: the MO2 mod SkTr-Proto017 holds exactly the two built plugins and the compiled harness, and no prototype plugin was listed in the profile before (bor-run A4)
  CHECK: node tools/gates/wp-017/check-bor-evidence.mjs --deploy
  EXPECT: DEPLOY EVIDENCE OK files=3
  EVIDENCE: pending

- [ ] B5: SF1Edit reads both plugins with masters exactly Starfield.esm,SFBGS003.esm, every record their own (OVERRIDES=0, no HITME, nothing out of range, own IDs inside 001300-0013FF) and SMQN 4 and 2, and the profile's modlist.txt was restored (bor-run B1)
  CHECK: node tools/gates/wp-017/check-bor-evidence.mjs --xedit
  EXPECT: XEDIT EVIDENCE OK overrides=0 smqn=4,2
  EVIDENCE: pending

- [ ] B6: session S1 (fresh start, A then B) quit by itself after DONE, the profile was restored, MO2 overwrite stayed empty, all four window captures were taken and the save was written (bor-run B2)
  CHECK: node tools/gates/wp-017/check-bor-evidence.mjs --session s1
  EXPECT: SESSION EVIDENCE OK s1 exit=SELF restore=yes shots=4 save=yes
  EVIDENCE: pending

- [ ] B7: S1 ran to its end: START and DONE phase=fresh, the player's 3D loaded, plugin B loaded, every form of both plugins resolved, the save line
  CHECK: node tools/gates/wp-017/check-session.mjs --session s1 --part fresh
  EXPECT: SESSION S1 FRESH DONE
  EVIDENCE: pending

- [ ] B8: G-01: before SFTA00 is done no poster quest starts and the HQ display holds none of our poster; after SFTA00 is completed our quest (vanilla poster script, zero overrides) sets AddPosterStage and the HQ display holds at least one of our poster
  CHECK: node tools/gates/wp-017/check-session.mjs --session s1 --part poster
  EXPECT: POSTER OK pre=0
  EVIDENCE: pending

- [ ] B9: G-02 Trackers board, load order A then B: our entry, B's and the vanilla one registered; over 20 refreshes a vanilla job is ready at every refresh and our own-keyword job and B's are each ready at least once
  CHECK: node tools/gates/wp-017/check-session.mjs --session s1 --part board-ta
  EXPECT: BOARD TA OK s1 refreshes=20 vanilla_every=yes
  EVIDENCE: pending

- [ ] B10: G-02 Key board (MissionBranch, MB_PlayerInTheKey), load order A then B: the same over 20 refreshes at The Key
  CHECK: node tools/gates/wp-017/check-session.mjs --session s1 --part board-key
  EXPECT: BOARD KEY OK s1 refreshes=20 vanilla_every=yes
  EVIDENCE: pending

- [ ] B11: G-29 placement: run twice, the routine leaves one display copy at HQ and one at The Key; both buttons placed and linked to the Key display at runtime, three posters in it, each button cycles once; with the anchor disabled nothing is placed; both reset probes placed; two window captures of the Key display
  CHECK: node tools/gates/wp-017/check-session.mjs --session s1 --part place
  EXPECT: PLACEMENT OK once=hq,key
  EVIDENCE: pending

- [ ] B12: session S2 (the S1 save loaded, A then B) quit by itself after DONE with the profile restored (bor-run B3)
  CHECK: node tools/gates/wp-017/check-bor-evidence.mjs --session s2
  EXPECT: SESSION EVIDENCE OK s2 exit=SELF restore=yes
  EVIDENCE: pending

- [ ] B13: S2 ran from the load event (OnPlayerLoadGame, not the fallback timer) to DONE phase=loaded
  CHECK: node tools/gates/wp-017/check-session.mjs --session s2 --part loaded
  EXPECT: SESSION S2 LOADED DONE
  EVIDENCE: pending

- [ ] B14: G-29 after save/load: every placed object is there, not deleted or disabled, in its cell and in place; the buttons keep their links, the Key display its three posters; one display near each anchor and two buttons; a button activation still cycles; the HQ poster is still on the display
  CHECK: node tools/gates/wp-017/check-session.mjs --session s2 --part persist
  EXPECT: PERSIST OK slots=4 links=2 cycling=yes poster=yes
  EVIDENCE: pending

- [ ] B15: G-02 fact: right after the load, before any re-registration, the harness read both boards' MissionTypes/missionQuests (the token says whether our entries were kept or lost; docs/parts/WP-017/gate-results.md answers the question from it)
  CHECK: node tools/gates/wp-017/check-session.mjs --session s2 --part registration
  EXPECT: REGISTRATION AFTER LOAD ta=
  EVIDENCE: pending

- [ ] B16: G-02 Trackers board after the load and a re-registration: 5 refreshes, a vanilla job ready at every one, ours and B's each at least once
  CHECK: node tools/gates/wp-017/check-session.mjs --session s2 --part board-ta
  EXPECT: BOARD TA OK s2 refreshes=5 vanilla_every=yes
  EVIDENCE: pending

- [ ] B17: G-02 Key board after the load and a re-registration: the same
  CHECK: node tools/gates/wp-017/check-session.mjs --session s2 --part board-key
  EXPECT: BOARD KEY OK s2 refreshes=5 vanilla_every=yes
  EVIDENCE: pending

- [ ] B18: G-29 after a cell reset: with the player away 31 game days from The Key and then from HQ, each cell reset (its non-persistent probe is gone) and every placed object, link and the cycling are still there
  CHECK: node tools/gates/wp-017/check-session.mjs --session s2 --part reset
  EXPECT: RESET OK probes=gone slots=kept cycling=yes
  EVIDENCE: pending

- [ ] B19: session S3 (fresh start, B then A) quit by itself after DONE with the profile restored (bor-run B4)
  CHECK: node tools/gates/wp-017/check-bor-evidence.mjs --session s3
  EXPECT: SESSION EVIDENCE OK s3 exit=SELF restore=yes
  EVIDENCE: pending

- [ ] B20: S3 ran to its end with both plugins loaded and every form resolved
  CHECK: node tools/gates/wp-017/check-session.mjs --session s3 --part fresh
  EXPECT: SESSION S3 FRESH DONE
  EVIDENCE: pending

- [ ] B21: G-02 Trackers board, load order B then A: a vanilla job at every one of 20 refreshes, ours and B's each at least once
  CHECK: node tools/gates/wp-017/check-session.mjs --session s3 --part board-ta
  EXPECT: BOARD TA OK s3 refreshes=20 vanilla_every=yes
  EVIDENCE: pending

- [ ] B22: G-02 Key board, load order B then A: the same
  CHECK: node tools/gates/wp-017/check-session.mjs --session s3 --part board-key
  EXPECT: BOARD KEY OK s3 refreshes=20 vanilla_every=yes
  EVIDENCE: pending

- [ ] B23: the committed evidence holds no Windows user folder, e-mail, Steam ID, banned word or binary
  CHECK: node tools/gates/wp-017/check-hygiene.mjs --paths tests/gates/WP-017/evidence
  EXPECT: HYGIENE OK
  EVIDENCE: pending
