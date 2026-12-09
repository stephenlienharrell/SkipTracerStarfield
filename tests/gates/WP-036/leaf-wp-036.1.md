# Gates: leaf-wp-036.1 rewards build spec and name lint (cloud)

OWNS: docs/rewards.md, docs/parts/WP-036/**, tools/gates/wp-036/**, tests/gates/WP-036/**

Scope: docs/rewards.md, every reward source, amount, unique, perk, rank, room, crew perk, ending bundle, cost, record count and drafted name option of WP-036, checked from the file against story/decisions.md, story/rewards/, story/content/, story/narrative/, research/vanilla-voices/ and the repo's docs/roster.md and docs/tuning.md.

Notes: sources are read at run time from the project files (--project or SKTR_PROJECT_FILES; default /mnt/project-files) and the repo; no expected name or number is held in a gate script. Every control runs the same checker on tests/gates/WP-036/fixtures/rewards-bad.md, which make-fixtures.mjs builds from the real sheet with planted faults (G55 keeps it in step). Brief (orchestrator, 2026-12-09): decision rows D178-D209, D222, D225, D228-D233 win where the spec differs; rewards stay self-only (docs/patent-self-check.md); a name not in item-names-v1.md or a decided row is marked "awaiting name (D217)" with a suggestion (G53); S steps are manual gates left for Stephen. The manual gates G21 and G38 rest on D222 ("your picks", Stephen 2026-12-09), the decided row that records his choice of the four names. G41, G44 and G56 rest on D234 (Stephen, 2026-12-09 11:38 AM CT, project thread: "rewards picks are good"), which decides every §17 suggestion (plan/asks/2026-12-09-rewards-picks.md); continuation 2026-12-09 (branch wp-036-rewards-spec) filled every awaiting cell from D234, cites D234 where used, and moved G42 and G53 from "stays awaiting" to "carries the D234 pick" with new controls G57 and G58. WP-035's results had not landed; nothing depends on them. The acceptance text below quotes the WP with the banned word replaced by "the banned word (D131)".

WP block (MASTER-PLAN.md, copied whole):

> **WP-036 Rewards build spec and name lint** *(added 2026-12-09)*
> - F/D: F-87, F-88, F-89, F-90, F-91, F-92, F-93 · D178-D199, D201-D204, D206-D209, D222, D24, D139
> - Depends: 029, 031 · Runs: C (draft), S (Stephen checks names and numbers)
> - Inputs: `story/rewards/rewards-design-v1.md`, `story/rewards/item-names-v1.md`, `docs/roster.md` and `docs/tuning.md` (WP-031), WP-035 results when they land.
> - Outputs: `docs/rewards.md`: every reward source with its amount at L10, L30 and L60 (vanilla tiers +15%, D183), each unique (hunter, piece, approved name, base, effects, stages, tier method), every perk and rank (effect, numbers, contracts per rank), each room and wall item, each crew perk, each ending bundle and band after, every cost (premium, fee, ransom); a record count; the answers D192-D204 (§6 N20-N33); name options for the Venator perk, Harrow's crew perk and the finish-your-arc Commendation, for Stephen to pick (D196); the fixed list of Brask's backstory codenames (D196); added 2026-12-09 (m0 rev 3): name options for the Elusive contract's unique cosmetic and for the Eleos "unique note", for Stephen to pick (§6 N25; D178: Claude drafts, Stephen picks; WP-111 cites "§6 N25").
> - Acceptance: every D178-D204 row except D200 (release page, WP-138) maps to at least one line; names match `item-names-v1.md` exactly (D191, with Camulus Fire Control); lint pass: no use of the banned word (D131), no name or text that refers to another hunter or to what happened to someone else (D24, D139); every number is a tunable global; Stephen has read the names and the pay table.
> - Added 2026-12-09 (D192-D204; one gate each):
>   - every row D192-D199 and D201-D204 is cited by at least one line of `docs/rewards.md` (runnable: a Node check of the D-IDs in the file against `story/decisions.md`);
>   - the file uses the D222 names: Not Worth the Bounty (Venator perk), Bring 'Em Breathing (Harrow's crew perk), Settled Account (finish-your-arc Commendation) (runnable: a Node clash check, with a positive-control fixture that reuses "Top of the Board"); Stephen's pick for each is recorded (manual: his quoted words) (D196);
>   - Brask's Tally Marks codenames are one fixed list of backstory names, none equal to a name in `docs/roster.md` (runnable: a Node check, with a positive-control fixture that holds one roster name) (D196);
>   - the recruit list names only the 4 tier bosses and the 2 rivals (D192), and no minor has a unique or a legendary roll in the drop table (D193) (runnable: a Node check against the roster's boss, rival and minor rows);
>   - the rank table gives ranks 1-3 by contracts, rank 4 only at your own side's finale, a cap of 3 for a side joined later and rank 3 for a betrayer after probation (D197); the Venator row uses your own band 4 (D194) and caps the payoff at once per in-game day (D198); the escape table gives one pick per escape with the D204 fallbacks (runnable: a Node check of those table rows).
> - Added 2026-12-09 (D206-D209; one gate each):
>   - every row D206-D209 is cited by at least one line of `docs/rewards.md` (runnable: the same D-ID check);
>   - a Death Threat on a minor pays double the purse plus the "Wow" pay and no item (D206) (runnable: a Node check of the challenge table row);
>   - the trophy crate for a lost room with no outpost waits in our own storage cell and appears when the outpost Ledger Wall is first built (D207) (runnable: a Node check of the room-loss row);
>   - the band-4 Commendation is **Six-Figure Head** (D222) and is awarded only when your own price reaches band 4, never from a story floor (D208) (runnable: the D196 clash check plus a check of the award row; manual: Stephen's pick, his quoted words);
>   - the side's room is listed as an ending reward for every ending including betrayers, not as a rank-4 perk, and rank 4 gives a title plus one small drafted perk with 2-3 options for Stephen (D209) (runnable: a Node check of the rank and ending tables; manual: Stephen's pick).
> - Added 2026-12-09 (m0 rev 3, D226-D232; one gate each):
>   - `docs/rewards.md` names the Elusive contract's unique cosmetic and the Eleos "unique note" from Stephen's picks (§6 N25) (runnable: the D196 clash check covers both names; manual: Stephen's quoted words)

- [x] G0: this ledger states outcomes that can fail
  CHECK: node tools/unlazy/scripts/gate-lint.mjs .unlazy/m0/gates/leaf-wp-036.1.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=4420da1c6cc4575d529839d12eedfff35306fbe89a77f3f606a332ac7164819f; exit=0; EXPECT=matched; output-sha256=21cdb212587bba19af792d905f5836a561f7dae967253cda5b1cd72a44cdd2cb; output-bytes=1711; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G1: every decision row D178-D199 and D201-D204 (D200 excluded: release page, WP-138) is cited by at least one line of docs/rewards.md (Acceptance clause 1; added clause D192-D199, D201-D204)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule dids-a
  EXPECT: DIDS D178-D204 CITED
  EVIDENCE: automatic-evidence=v1; definition-sha256=7043926b081b9d7174173425eb0ec074ac64cb9bc094bc84a9ba33e7df9382df; exit=0; EXPECT=matched; output-sha256=cdca88b0931f321b7788c6ca35bb98cd752d31990e36dca7cc16262a4c797f01; output-bytes=21; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G2: the D-ID check flags a sheet that no longer cites D195 (positive control for G1)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule dids-a --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag dids:D195
  EXPECT: CONTROL FLAGGED DIDS
  EVIDENCE: automatic-evidence=v1; definition-sha256=f9d551bb4d40a310d40f7b8c8da6899ac506620ef1dac9c6f4ce2148cd860172; exit=0; EXPECT=matched; output-sha256=990f5a4ec2a5f9dd69b43a0c13965212bd09d1f2addd3f6e5fd2545b01df1b94; output-bytes=100; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G3: every decision row D206-D209 is cited by at least one line of docs/rewards.md
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule dids-b
  EXPECT: DIDS D206-D209 CITED
  EVIDENCE: automatic-evidence=v1; definition-sha256=476975f4b0a3d05c560f50c2ba8de87badd8e4a23ece9813a1e64771bc053d7c; exit=0; EXPECT=matched; output-sha256=65bc1b1f020533fca0d165cc7bf63d42296e1bf18bf79abd8d38888eab7a9f36; output-bytes=21; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G4: the D-ID check flags a sheet that no longer cites D207 (positive control for G3)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule dids-b --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag dids:D207
  EXPECT: CONTROL FLAGGED DIDS
  EVIDENCE: automatic-evidence=v1; definition-sha256=8454dfad78839e8beb3a80ed5006bf42fa821cd7dcbbe251f8d68fb884b1fc0f; exit=0; EXPECT=matched; output-sha256=5db01af8954cd98703144fe79164299294b6b8acb71026958cd2bee13c6255ff; output-bytes=100; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G5: every D-ID docs/rewards.md cites exists in story/decisions.md and is Decided, or the line says superseded
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule cites
  EXPECT: CITATIONS DECIDED AND PRESENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=a1ad118c87abb803e95a73f13ac0c240e0ec2ef75c1d4b3686a8f6ef8541eeaa; exit=0; EXPECT=matched; output-sha256=ac6e94bbdde317eccb0d0b198fa8618dc86fe831680298f1484f0a07d6ccf854; output-bytes=30; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G6: the citation check flags an unknown D-ID and a superseded row cited as current (positive control for G5)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule cites --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag cite:D999,cite:D02
  EXPECT: CONTROL FLAGGED CITATIONS
  EVIDENCE: automatic-evidence=v1; definition-sha256=6288ddb9572fb57ab0b2775c5aaf0cc38a0c82d64c53481c134bf19b62399e54; exit=0; EXPECT=matched; output-sha256=4dccec1851a9256aec67868994203984b582ada9143a0283c6287b53d1e337bb; output-bytes=210; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G7: names match story/rewards/item-names-v1.md exactly: the 18 uniques on the right hunters, every other named reward, every Commendation, and Camulus Fire Control as D191 renames it; no non-awaiting reward name is missing from item-names, D222, D225 or spec §8 (D191)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule names
  EXPECT: NAMES MATCH ITEM NAMES
  EVIDENCE: automatic-evidence=v1; definition-sha256=efa5b80151f6860b7288f9aba9a711b49aaffb24cb8c1e375fcd8dae9ede296a; exit=0; EXPECT=matched; output-sha256=894a7d2d1388c9cdd97bf6c61ee1c6ce7ed7087039509b4b4fe07d451441872e; output-bytes=23; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G8: the name check flags a misspelt unique and an invented trophy name (positive control for G7)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule names --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag "names:Short Leash,names:Mantis Shield,names:Mantis Plaque"
  EXPECT: CONTROL FLAGGED NAMES
  EVIDENCE: automatic-evidence=v1; definition-sha256=b1aa1d91dd6d7a88e28475e02a2c4957c52b77f5d235d26a4f19b717e521e458; exit=0; EXPECT=matched; output-sha256=7a680f3fc4e0c0f442f25fd91b0e877f659492b93deb68467565f1c5f6c9eb9e; output-bytes=730; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G9: no file this leaf owns holds the banned word (D131)
  CHECK: node tools/gates/wp-036/check-banned-word.mjs
  EXPECT: BANNED WORD ABSENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=f3ca61ce48d802bb92213fa12664c8cfb37dae59f1449b25e6035aeb7fabf857; exit=0; EXPECT=matched; output-sha256=8298f048a0a291bfe5dafbe9f70c2aecdf78c4ea3af103d29ddd3e30f207ad7f; output-bytes=36; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G10: the banned-word scan flags a temp file holding the word and passes a clean one (positive control for G9)
  CHECK: node tools/gates/wp-036/check-banned-word.mjs --control
  EXPECT: CONTROL FLAGGED BANNED WORD
  EVIDENCE: automatic-evidence=v1; definition-sha256=8bdf6974843b96e670f5aac14ebcd99217394e9cd08c1df598f8345baa0c6eb3; exit=0; EXPECT=matched; output-sha256=92faa647c5ad225d7cca81a0cf8e2489185a2fe6ce0ff0716547765b737dde75; output-bytes=28; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G11: lint pass: no reward name or player-facing text names another hunter than its own (any docs/roster.md name, surname or codename) or ties the reward to what happened to someone else (D24, D139)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule lint
  EXPECT: NO CROSS-HUNTER TEXT
  EVIDENCE: automatic-evidence=v1; definition-sha256=1ca8a1e712d37c41a5b8b008f75fda8120b4135bea79d12d5dad58ccfc830346; exit=0; EXPECT=matched; output-sha256=08de1afee812fa8ffe22750d1704546ec508f13693d17f5a3147179f13a288b0; output-bytes=21; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G12: the lint flags a unique whose text names another hunter and a Commendation that avenges a fallen hunter (positive control for G11)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule lint --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag lint:uniques:U-01,lint:fate:commendations:CM-04
  EXPECT: CONTROL FLAGGED LINT
  EVIDENCE: automatic-evidence=v1; definition-sha256=274b8abf4a3e8f1c1cdef27df3e91c85bcda2fc61c80e6bf8cdbfefe39a1ab97; exit=0; EXPECT=matched; output-sha256=0ad0358682855d292cb5df5d58dc6f0e0c35652e246067aca48f4bc4164375b4; output-bytes=414; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G13: every number in a value cell of docs/rewards.md is the default of a SkTr_G_ global named on its row and listed in §16, and every listed global is used (F-87: every number is a tunable global)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule globals
  EXPECT: EVERY NUMBER IS A GLOBAL
  EVIDENCE: automatic-evidence=v1; definition-sha256=41ddb4fee9db200cf402b75ee9ce111ed09254f48d70ea21337eee009e38f14b; exit=0; EXPECT=matched; output-sha256=1a2cbbc1e24a1e8b581938be22a2a22eb52e46bc7c48f50df21826e557e18aee; output-bytes=25; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G14: the global check flags a number with no global and a number its global does not hold (positive control for G13)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule globals --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag globals:pay-mods:PM-04,globals:contacts:C-01
  EXPECT: CONTROL FLAGGED GLOBALS
  EVIDENCE: automatic-evidence=v1; definition-sha256=8db876675366bc33d4c36d058cabc345630e46faf8e6da9c0c249e05a4f4876a; exit=0; EXPECT=matched; output-sha256=7218ed672690bdf774d471711954cee20331e51b6e208466f1bbc2599ef06684; output-bytes=788; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G15: every pay source gives its amount at L10, L30 and L60 equal to the spec §2 table times D183's uplift (read from D183), "Wow" pay is the top of the boss row times the uplift, the finale is D183's flat amount, and each row's globals hold exactly those numbers (Outputs: amounts at L10, L30, L60; D183)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule pay
  EXPECT: PAY MATCHES SPEC PLUS UPLIFT
  EVIDENCE: automatic-evidence=v1; definition-sha256=5f104f189c7d3144f92bcccc1994786590bc92ceabaeeb3bcd5d9a26a5636acb; exit=0; EXPECT=matched; output-sha256=dd549498a3a37b70071055e53b3d9b2724672da898a41ef0a0ba715d96041be6; output-bytes=29; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G16: the pay check flags a changed L10 amount (positive control for G15)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule pay --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag pay:PAY-01
  EXPECT: CONTROL FLAGGED PAY
  EVIDENCE: automatic-evidence=v1; definition-sha256=6ccc17a51a3e124b238c0d02c6167fab7bcc384d83754802b11cb4fd4beddbf1; exit=0; EXPECT=matched; output-sha256=b63981197e2ac106902c616510676456fd9ebc2be605155142e1fbae278bcb2c; output-bytes=114; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G17: every cost (premium, buy-off, go-to-ground fee, ransom insurance, paydown, laundering, liability, debt deadline) equals its docs/tuning.md row, Dead Letter's costs equal misc-gaps.md G-2, and the Venator payoff equals tuning CO-03 (Outputs: every cost)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule costs
  EXPECT: COSTS MATCH TUNING
  EVIDENCE: automatic-evidence=v1; definition-sha256=8fe76e627e7600c255c3df13e226aaf460f23190f77df2b59de10c8ee975ddb7; exit=0; EXPECT=matched; output-sha256=4d74533b050c53f231121695aec4bb6e518d3f29b84ddd76af76a928c483be9c; output-bytes=19; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G18: the cost check flags a changed go-to-ground minimum (positive control for G17)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule costs --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag costs:K-09
  EXPECT: CONTROL FLAGGED COSTS
  EVIDENCE: automatic-evidence=v1; definition-sha256=b98e0b1343615b5b926b4a4447b32ac11122f503aa7013ba648bde45a683947c; exit=0; EXPECT=matched; output-sha256=039786b020926dbc6995b0870ce79048cc939c89366c0f2268ee3f939960b256; output-bytes=122; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G19: the sheet uses the D222 names (read from D222): Not Worth the Bounty (Venator perk), Bring 'Em Breathing (Harrow's crew perk), Six-Figure Head and Settled Account (Commendations); no reward name equals a quest or ending title of story/narrative/v1-narrative.md or D196, and no two rewards share a name (D196 clash check)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule clash
  EXPECT: NO NAME CLASH
  EVIDENCE: automatic-evidence=v1; definition-sha256=802bad60f4467575706d900b3cbfbf977d2f64b94bf99af34536c079944371f0; exit=0; EXPECT=matched; output-sha256=815946d118df1d2b4166fa63796d571ca39968318c9cd410c6e8c4fd15c810af; output-bytes=14; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G20: the clash check flags a sheet that reuses "Top of the Board" for the Venator perk and repeats an option name (positive control for G19)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule clash --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag "clash:title:Top of the Board,clash:venator,clash:dup:Last Posting"
  EXPECT: CONTROL FLAGGED CLASH
  EVIDENCE: automatic-evidence=v1; definition-sha256=63dbeba6d4bcbf38b9bfb622ce113441618218c3623d7815c2e6096c11cc6271; exit=0; EXPECT=matched; output-sha256=8648a4eaea17b9c14d4f021c0b9b940b7aa9f736fb314a5723cecb8941af1c6e; output-bytes=616; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G21: Stephen's pick of the Venator perk, Harrow's crew perk and the finish-your-arc Commendation names is recorded (manual: his quoted words) (D196)
  EVIDENCE: manual: story/decisions.md D222 (Decided 2026-12-09): "Final reward names (Stephen, 2026-12-09: "your picks"; completes D196, D208). Venator perk: Not Worth the Bounty. Harrow's crew perk: Bring 'Em Breathing. ... Finish-your-arc Commendation: Settled Account." Stephen's quoted words: "your picks". Builder read the row 2026-12-09; G19 checks the sheet against it.

- [x] G22: Brask's Tally Marks codenames are one fixed list of backstory names, as many as his dossier counts, none equal to a name, surname or codename in docs/roster.md, a vanilla Starjacker callsign, a vanilla named Tracker or a reward name (D196)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule codenames
  EXPECT: CODENAMES FIXED AND CLEAR
  EVIDENCE: automatic-evidence=v1; definition-sha256=eeebdfe804184ec1af8966ef0024111aa34c29e73303c45a787de462352392c4; exit=0; EXPECT=matched; output-sha256=e4d674e1de1003c04510f379390b585b0b632e2b89f3e9e2b9aaef96a5311abf; output-bytes=26; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G23: the codename check flags a list holding a roster codename and a vanilla callsign (positive control for G22)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule codenames --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag codenames:clash:Scrapjack,codenames:clash:Nova
  EXPECT: CONTROL FLAGGED CODENAMES
  EVIDENCE: automatic-evidence=v1; definition-sha256=a4d952ab7659a7f8af7e8c487dab978aa65ef009d0a36d6e7168065ef90c4db0; exit=0; EXPECT=matched; output-sha256=93a3a71090603bc2fb190f904923f722deb264c9178f3cc233df6fb355499754; output-bytes=228; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G24: the recruit list names only the 4 tier bosses and the 2 rivals of docs/roster.md and agrees with its Recruitable column (D192); every named hunter is in the drop table and no minor has a unique, a signature item or a legendary roll (D193)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule recruit
  EXPECT: RECRUIT AND DROPS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=e1f45476a7af31f47baa4a23b4abe736d9541f788907b6017f23de41e43b74e5; exit=0; EXPECT=matched; output-sha256=93bd8679a7e1721542dac49f7def4dbb5fec32bf7c6aaa1f39450aea24fed43b; output-bytes=21; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G25: the recruit check flags Plumb on the recruit list and a minor with a signature weapon and a legendary roll (positive control for G24)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule recruit --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag recruit:list,drops:SkTr_Slot_T1_M01_Callow
  EXPECT: CONTROL FLAGGED RECRUIT
  EVIDENCE: automatic-evidence=v1; definition-sha256=32f9e918d47c64545db39e39797c8aadd0c965ddf63a6176f0d785e5aca408b9; exit=0; EXPECT=matched; output-sha256=c9bb2c9111e0ffe7822b8d4632b0d3ec7a71424fb58fd9ff6cd0bc400a023326; output-bytes=932; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G26: the rank table gives ranks 1-3 by board contracts, rank 4 only at your own side's finale, a cap of 3 for a side joined later and rank 3 for a betrayer after probation; every ending's rank agrees and every rank title is D180's (D197)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule ranks
  EXPECT: RANK TABLE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=a602c5a8ca43c766e27e71e579704cdb3b11183480fa2bfc4df2aad81391ddbc; exit=0; EXPECT=matched; output-sha256=669ffe0adfdeb9cf280fb77a1f25589a3366a5531138abbc68409ebc02aabac6; output-bytes=14; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G27: the rank check flags a later side reaching rank 4 and a betrayer at rank 4 (positive control for G26)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule ranks --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag ranks:later,ranks:ending:T5
  EXPECT: CONTROL FLAGGED RANKS
  EVIDENCE: automatic-evidence=v1; definition-sha256=cba0734b0ef11db7ce6cc5ed3e913a1e2722abb18e119979b2507079750f6dd9; exit=0; EXPECT=matched; output-sha256=6c71fe2121d5b2bd40f2d52552f14cb1a55a66a30279557125977d38bafbc6ec; output-bytes=314; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G28: the Venator rows use your own band 4, never the story floor (D194), and cap the payoff at once per in-game day, only from strikes the director sends anyway, matching docs/tuning.md TM-17 (D198)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule venator
  EXPECT: VENATOR ROW OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=7ceb0708daa4b2c28e4a9abdb0b3af318161c22103181d0ee343d756dd487bcd; exit=0; EXPECT=matched; output-sha256=2e812b3ac6b645368827183e979530956e07142cc9bbd374962b420a1d005e6d; output-bytes=15; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G29: the Venator check flags a trigger that counts the story floor and a doubled cap (positive control for G28)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule venator --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag venator:trigger,venator:cap
  EXPECT: CONTROL FLAGGED VENATOR
  EVIDENCE: automatic-evidence=v1; definition-sha256=6f6b940bf4790679a4d5133c7695f38e60bb7e022a45012451ff7c2ef19e52ec; exit=0; EXPECT=matched; output-sha256=850dd9c439cf705839cb3c4f948be896f85b2836cb3776cdbb7649e13c0d8758; output-bytes=252; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G30: the escape table gives one pick per escape from the four options with the D204 fallbacks: each contact once, the perk to rank 3, no ship with a full fleet, books always, and credits from the captor's purse when none is left (D204)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule escape
  EXPECT: ESCAPE TABLE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=d90399be30c3f01e9c78bf8538873419128ad419ce3dd0d57e70750afe63708b; exit=0; EXPECT=matched; output-sha256=aa041e33811ce53f40a5db00e4b5cdfdef36ba9379c6780cd9c5da2f6a199404; output-bytes=16; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G31: the escape check flags two picks per escape and contacts that never run out (positive control for G30)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule escape --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag escape:one,escape:contact
  EXPECT: CONTROL FLAGGED ESCAPE
  EVIDENCE: automatic-evidence=v1; definition-sha256=143dd929fb5831f5de4bd2a1d2ae39185745206370ba4fd1768533ff2e03aff2; exit=0; EXPECT=matched; output-sha256=b5738e2b829e7f7a2c9683d1d9df3e9d4ad7db4c1e56303d0364eb7030853872; output-bytes=236; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G32: a Death Threat on a minor pays double the purse plus the "Wow" pay and no item (D206)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule deaththreat
  EXPECT: DEATH THREAT MINOR OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=2e0b52807e86669abf6c1457a9211de34f22c36dcfd7d457994df4c763d1977e; exit=0; EXPECT=matched; output-sha256=6000fb1b664cdd842627c3c8db73749756bedb3dc164c2c75fa0d74cf3868de5; output-bytes=22; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G33: the Death Threat check flags a minor that gives a set (positive control for G32)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule deaththreat --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag deaththreat:minor
  EXPECT: CONTROL FLAGGED DEATHTHREAT
  EVIDENCE: automatic-evidence=v1; definition-sha256=7eedaaca3f6d01e0c87062b76d5a030a90c9b87a0bba5c22276942ea3b7d6747; exit=0; EXPECT=matched; output-sha256=0923410309e138a3fa93d87c3c76441f5cf72d1883aa613419392caa8f8e9d9f; output-bytes=127; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G34: the trophy crate for a lost room with no outpost waits in our own storage cell and appears when the outpost Ledger Wall is first built (D207); with an outpost the wall unlocks at once (D199)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule roomloss
  EXPECT: ROOM LOSS ROW OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=5e9e771c1f6bdb7cfa4899e5ffc1d3568af8d015486011a03e5c57e9d183536e; exit=0; EXPECT=matched; output-sha256=4bdfb68aaaab7cc1d349526ffb7055ea7dfee3626446d823d46469b46915b828; output-bytes=17; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G35: the room-loss check flags a crate that waits in the lost room (positive control for G34)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule roomloss --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag roomloss:storage
  EXPECT: CONTROL FLAGGED ROOMLOSS
  EVIDENCE: automatic-evidence=v1; definition-sha256=21ca166626698a3f7cd78c576ff781ce73cbb220084114c2b9c8972c0b7568a1; exit=0; EXPECT=matched; output-sha256=6a46f9135f7d3f21d877a6578b57b973bd02b22cd3a266ce52e847a9e993296f; output-bytes=194; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G36: the band-4 Commendation is the D222 name (Six-Figure Head) and is awarded only when your own price reaches band 4, never from a story floor (D208)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule band4
  EXPECT: BAND-4 COMMENDATION OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=40ac3fb854db125e6a5951bba64b441f73052a8cd1ebaad69800a4546b6b6318; exit=0; EXPECT=matched; output-sha256=f32195c5f92cdcb4355ad36d4cda460d1ad2cd137c0841e33731d6fdae29751a; output-bytes=23; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G37: the band-4 check flags an award that counts the story floor (positive control for G36)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule band4 --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag band4:award,band4:floor
  EXPECT: CONTROL FLAGGED BAND4
  EVIDENCE: automatic-evidence=v1; definition-sha256=67832a3e57897c90f32fa068021bc534848e03dfef2eae225ad238e997cfae80; exit=0; EXPECT=matched; output-sha256=2fc2bd7aa75b68c67758d2f02c3f7a9173e3afa40ccf8882548453e9f3586a57; output-bytes=215; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G38: Stephen's pick of the band-4 Commendation name is recorded (manual: his quoted words) (D208, D222)
  EVIDENCE: manual: story/decisions.md D222 (Decided 2026-12-09): "Band-4 Commendation (your own price): Six-Figure Head", Stephen's quoted words "your picks" (completes D208). G36 checks the sheet's award row against it.

- [x] G39: the side's room is listed as an ending reward for every ending including betrayers (T1-T4, S1-S3, F1-F4, T5), X1 and X2 get none, the room is not a rank-4 service, and rank 4 gives a title plus one small drafted perk with 2-3 options (D209)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule rank4room
  EXPECT: RANK 4 AND ROOM OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=67c8217cec42f1d008fd20e8c34f8010b753ef72351a9d2f43fbe06a6f84af34; exit=0; EXPECT=matched; output-sha256=0f6b86ec5a88493eaf0fabc4ada698f00fc581b897e5e0ecfde3ac86bb31cce7; output-bytes=19; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G40: the rank-4 check flags a betrayer ending with no room and the room listed as a rank-4 service (positive control for G39)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule rank4room --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag rank4room:T5,rank4room:service
  EXPECT: CONTROL FLAGGED RANK4ROOM
  EVIDENCE: automatic-evidence=v1; definition-sha256=98d05e1a4fc0fef80b1d5ce69eaec6752c5ad89af312732795c62ea3a90754c7; exit=0; EXPECT=matched; output-sha256=d2711d6d4c8d74c6a331ea74c0f3d25be4af275e220c4fda8498534b8f681371; output-bytes=257; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G41: Stephen's pick among the rank-4 perk options of docs/rewards.md §7.3 is recorded (manual: his quoted words) (D209)
  EVIDENCE: manual: Stephen, 2026-12-09 11:38 AM CT, project thread: "rewards picks are good"; recorded as story/decisions.md D234 (Decided 2026-12-09): "rank-4 perk *Friends in Accounting*". docs/rewards.md §7.3 records R4-A picked (D234), N-31 and P-07 = Friends in Accounting (SkTr_G_Rank4DiscountPct 5), rank 4 service names it; R4-B and R4-C kept as shown options, not built.

- [x] G42: docs/rewards.md drafts 2-3 name options each for the Elusive contract's unique cosmetic and the Eleos "unique note", every option passes the D196 clash check, and each named row (and the rank-4 perk's named and perk rows) carries Stephen's pick as D234 records it, one of the drafted options (§6 N25, D209, D234)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule clash
  EXPECT: NO NAME CLASH
  EVIDENCE: automatic-evidence=v1; definition-sha256=802bad60f4467575706d900b3cbfbf977d2f64b94bf99af34536c079944371f0; exit=0; EXPECT=matched; output-sha256=815946d118df1d2b4166fa63796d571ca39968318c9cd410c6e8c4fd15c810af; output-bytes=14; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G43: the clash check flags an Elusive option that repeats another option (positive control for G42; same fault key as G20's duplicate)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule clash --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag "clash:dup:Last Posting"
  EXPECT: CONTROL FLAGGED CLASH
  EVIDENCE: automatic-evidence=v1; definition-sha256=0bec1d063cc546c44590c24935342c08e9b4d7c80f2f7519fbc1be2fbdd42313; exit=0; EXPECT=matched; output-sha256=8648a4eaea17b9c14d4f021c0b9b940b7aa9f736fb314a5723cecb8941af1c6e; output-bytes=616; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G44: docs/rewards.md names the Elusive contract's unique cosmetic and the Eleos "unique note" from Stephen's picks (manual: his quoted words) (§6 N25)
  EVIDENCE: manual: Stephen, 2026-12-09 11:38 AM CT, project thread: "rewards picks are good"; recorded as story/decisions.md D234 (Decided 2026-12-09): "Elusive cosmetic *Last Posting*; Eleos note *Letter from Eleos*". docs/rewards.md N-27 = Last Posting, N-28 = Letter from Eleos, §12.1 and CH-03 cite D234; G42 checks the rows against D234 and G57 is its control.

- [x] G45: every output the WP names is in docs/rewards.md and complete: pay at L10/L30/L60, each unique with hunter, piece, approved name, base, effects, stages and tier method, every perk and rank with contracts per rank, rooms and wall items, crew perks, each ending bundle and band after, every cost, a record count, the answers D192-D204 and D206-D209, name options, Brask's codenames and the story rewards
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule outputs
  EXPECT: OUTPUTS PRESENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=0bb78988d7fc94fd8efbafdc5f409fdede0aa06dbb947a37a92c10dc70d9a367; exit=0; EXPECT=matched; output-sha256=8c7233205ebaa8262114f62533f921da1c78453dda632e023ef690aa77a4d143; output-bytes=16; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G46: the output check flags a unique with no effects and a missing answer row (positive control for G45)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule outputs --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag outputs:uniques:U-05,outputs:answers:D199
  EXPECT: CONTROL FLAGGED OUTPUTS
  EVIDENCE: automatic-evidence=v1; definition-sha256=28ba891483612aa2128c3a8affc49323c1dde63325395f09ef856c2014286992; exit=0; EXPECT=matched; output-sha256=d8450fdd9bed602e8e41be728b0b28a661e7863c71944d1e74875de07294b874; output-bytes=322; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G47: the record count adds up and its weapon, set-piece, perk, Commendation and global rows equal the counts measured from the sheet's own tables (Outputs: a record count; D181 9 weapons + 9 sets)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule records
  EXPECT: RECORD COUNT ADDS UP
  EVIDENCE: automatic-evidence=v1; definition-sha256=91bf243587ffa1c966c0265d072fa7bb27070a9f5b67b7c8c8525353f9105b3e; exit=0; EXPECT=matched; output-sha256=7ac9c85da20e4fde894cc120058b875ba3e68d88be3a68ec3f586aec2460189a; output-bytes=21; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G48: the record check flags a total that does not add up (positive control for G47)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule records --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag records:total:Preferred
  EXPECT: CONTROL FLAGGED RECORDS
  EVIDENCE: automatic-evidence=v1; definition-sha256=943aa363ae1d53a4f2e4b8ebaad4ebf2cea6913668adc2890e9aba0a2cb25dcf; exit=0; EXPECT=matched; output-sha256=5e98693308288aa1261661a7455f6b5ab6750da4b407ba8e21329eb1fba74494; output-bytes=117; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G49: band after each ending equals D187 (read from the row) and the D220 higher-band rule is stated (Outputs: each ending bundle and band after)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule bands
  EXPECT: ENDING BANDS MATCH D187
  EVIDENCE: automatic-evidence=v1; definition-sha256=a03ca0a33980b65a7a2f01c0ffa8fb5f0908e308328170577eb3376a0a223453; exit=0; EXPECT=matched; output-sha256=6b7059fdb38093ea1b15685e2486abe601cc94d677f23aaf1dbee9d5d578def1; output-bytes=24; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G50: the band check flags a changed band after F1 (positive control for G49)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule bands --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag bands:F1
  EXPECT: CONTROL FLAGGED BANDS
  EVIDENCE: automatic-evidence=v1; definition-sha256=259211b085315c13dc0cdf7552d74679ef2ed4362e584c587022192389b9e8ee; exit=0; EXPECT=matched; output-sha256=f2b66e138fc329b9673a6a0610d25af68b51ea62a4a3bfd97348e81b3b1deab0; output-bytes=94; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G51: every crew perk, rank-4 option and perk changes only the player, the player's ship or the player's pay (D190, D24; rewards self-only per docs/patent-self-check.md G5, DR-7)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule selfonly
  EXPECT: PERKS SELF-ONLY
  EVIDENCE: automatic-evidence=v1; definition-sha256=1b657537acd00715aea668f3e01349f60c0d0171a7996fa330fb38b0e02dbb16; exit=0; EXPECT=matched; output-sha256=f8c941130944a47892a3f9b611626d3aaa25bcb23cb37849b512a23e0a0f6e6b; output-bytes=16; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G52: the self-only check flags a rank-4 option that changes other hunters (positive control for G51)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule selfonly --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag selfonly:rank4-options:R4-C
  EXPECT: CONTROL FLAGGED SELFONLY
  EVIDENCE: automatic-evidence=v1; definition-sha256=9e2a8a1e76db4df28f93c858df054472103048013f2c505555fabe6719b00794; exit=0; EXPECT=matched; output-sha256=ed8956677316369419accc25ccb4aef1c8de8338f607ff519261af2b60c0e8da; output-bytes=182; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G53: every cell that awaits a name or value (D217) points to a §17 item, every §17 item has a suggestion and a reason, every global that awaits a value is named by an awaiting row, and no cell still awaits a §17 item whose Decided cell cites a Decided row (D234) (brief: no invented names, each gap listed for Stephen)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule awaiting
  EXPECT: AWAITING ITEMS LISTED
  EVIDENCE: automatic-evidence=v1; definition-sha256=343ecf97ce068814444de4dd1165210e88e8ce6d21573377bf105a3ad2ea1491; exit=0; EXPECT=matched; output-sha256=5983e02dfd9d59f1142fec73a50dd996df55a4a5414174118e56b05d1672a028; output-bytes=22; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G54: the awaiting check flags a §17 item with no reason (positive control for G53)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule awaiting --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag awaiting:V-08
  EXPECT: CONTROL FLAGGED AWAITING
  EVIDENCE: automatic-evidence=v1; definition-sha256=504a80859b9be91315791470138a80f6306962599950e64d9f20202fb19b06c5; exit=0; EXPECT=matched; output-sha256=b3d48ef73a2cc4dbf2634c3addd764d8e80d2531b73e59cce899cf2bee1d747b; output-bytes=231; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G55: the positive-control fixture is exactly what make-fixtures.mjs builds from the current docs/rewards.md, so every control runs on the real sheet plus its planted faults
  CHECK: node tests/gates/WP-036/fixtures/make-fixtures.mjs --check
  EXPECT: FIXTURE IN STEP
  EVIDENCE: automatic-evidence=v1; definition-sha256=8846dc34b1d15b0607869f0b96806d92de76cff94781fd78c8b03513e0f9985a; exit=0; EXPECT=matched; output-sha256=903c26ed854e7f0a530e38ea5191d0a150303e3f0e7a125fc61a490f86134391; output-bytes=16; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G56: Stephen has read the names and the pay table of docs/rewards.md, including every §17 item (manual: his quoted words) (WP-036 Acceptance, Runs: S)
  EVIDENCE: manual: Stephen, 2026-12-09 11:38 AM CT, project thread: "rewards picks are good", in answer to plan/asks/2026-12-09-rewards-picks.md, which lists every §17 item (A-01..A-08, V-01..V-08, Q-01..Q-05) and ends "you've read the names and pay table in docs/rewards.md §2, §15, §16"; recorded as story/decisions.md D234 (Decided 2026-12-09), which decides every suggestion and answers Q-01..Q-05. docs/rewards.md §17 is marked decided by D234 with a Decided cell per item; G53 and G58 check no cell still awaits a decided item.

- [x] G57: the clash check flags an Eleos note row and a rank-4 perk row that no longer carry Stephen's D234 picks (positive control for G42)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule clash --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag clash:pick:eleos,clash:pick:rank4
  EXPECT: CONTROL FLAGGED CLASH
  EVIDENCE: automatic-evidence=v1; definition-sha256=1eecddd130c1e29497b08e18a7a3c86f9ed792119e8ba9be2b49488e95f6522b; exit=0; EXPECT=matched; output-sha256=8648a4eaea17b9c14d4f021c0b9b940b7aa9f736fb314a5723cecb8941af1c6e; output-bytes=616; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries

- [x] G58: the awaiting check flags a cell that still awaits A-04 after §17 records it as decided by D234 (positive control for G53)
  CHECK: node tools/gates/wp-036/check-rewards.mjs --rule awaiting --doc tests/gates/WP-036/fixtures/rewards-bad.md --must-flag awaiting:stale:A-04
  EXPECT: CONTROL FLAGGED AWAITING
  EVIDENCE: automatic-evidence=v1; definition-sha256=e428252ce15f37a25bfb925c46fdb0192b83ac4217b00574bfa4d47917f636fd; exit=0; EXPECT=matched; output-sha256=b3d48ef73a2cc4dbf2634c3addd764d8e80d2531b73e59cce899cf2bee1d747b; output-bytes=231; shell=/bin/sh; cwd=/home/user/wp036b; path=87817bc0e3a4/16 entries
