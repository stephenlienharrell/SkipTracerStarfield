# Gates: leaf-wp-044.1 hunter factions and grunt templates, tiers 1-2 (cloud: generator kinds, records, slot script, harness, checkers, bor run sheet)

OWNS: tools/records/recordslib/planner.py, tools/records/schema/fields.json, tools/records/schema/enums.json, tools/records/schema/extract_enums.py, tools/records/schema/unsupported.json, tools/records/SkTrRecords/RecordWriter.cs, tools/records/SkTrRecords/RecordDumper.cs, tools/records/SkTrRecords.Tests/RoundTripTests.cs, tools/records/SkTrRecords.Tests/LeveledTests.cs, tools/records/README.md, tools/records/records.config.json, tools/records/examples/wp044_leveled.yaml, tools/records/tests/test_leveled.py, tools/records/tests/test_blocks.py, tests/gates/WP-141/records/fixtures/verify/plan.json, tests/gates/WP-141/records/fixtures/verify/dump-good.json, tests/gates/WP-141/records/fixtures/verify/dump-missing-vmad-prop.json, tests/gates/WP-141/records/fixtures/plan-no-faction.json, tests/gates/WP-141/records/fixtures/fields-extra.json, tests/gates/WP-141/records/evidence/dotnet-test.json, plugin/records/wp044-grunts.yaml, plugin/records/wp006-kw-spawned.yaml, plugin/records/formids.lock.json, scripts/Source/SkTr/Encounters/GruntSlots.psc, tools/gates/wp-044/**, tests/gates/WP-044/**, docs/parts/WP-044/**

Scope: the cloud half of WP-044: the records generator learns leveled NPC lists and outfits (and NPC templates on a leveled list); records-as-code for our five hunter factions, two tier keywords, four grunt leveled lists over vanilla leveled actors (no vanilla list edited), four tier-1/2 grunt templates carrying SkTr_KW_Spawned (P-29), two faction-suit outfits and a four-slot test quest; the slot script SkTr:Encounters:GruntSlots (fixed alias slots, fresh spawns from fixed templates only, delete at cleanup); a dev-only harness plugin and script; the Node checkers (each negative check with a positive control) that decide the records, the script, the harness, the session log and the bor evidence; the bor runner, the bor run sheet docs/parts/WP-044/bor-run.md and the draft ledger tests/gates/WP-044/leaf-wp-044.2.md.

Fix pass (2026-12-17, after bor run 1 of leaf-wp-044.2 met 16/19): B11 (the Crimson Fleet grunts did not wear their suit) and B14/B15 (slot 3's grunt left in the world after cleanup) are fixed in the slot script and the harness; G9, G9c, G11, G11c and G14c now gate the fixed behaviour, each with a positive control that reproduces the bug (the slot script and the harness log exactly as bor run 1 ran them). Root causes: docs/parts/WP-044/grunts.md "Bor run 1 findings".

Fix pass 2 (2026-12-17, after bor run 2 of leaf-wp-044.2 met 18/19, B15 unmet with audit after count=1 and no detail): the harness held slot 3's grunt in Run()'s loop-local and temp variables at the after audit (cause hypothesis, INFERRED from the compiled locals); the grunt work moved into Exercise(), which releases every reference before the after audit, and every audit now lists its references and splits the count into live/pending/kept. G11/G11c gate it (E_AUDIT, E_RELEASE, with the run-2 harness as a control), G14/G14c decide the new lines (the run-2 log and a live=0 pending=1 log flagged). B15 keeps the raw-count rule (not loosened to live=0): docs/parts/WP-044/gate-decisions.md, grunts.md "Bor run 2 finding".

Fix pass b21 (2026-12-21, leaf-fix-b21.1, after the WP-006 integration run on bor met 25/30 with G10/G13 failing on a bare python): G13's CHECK runs the planner through tools/gates/common/run-python.mjs and G10's check-release-gate.mjs uses the same resolver (SKTR_PYTHON, else the repo venv; never a bare python on Windows); no gate was removed or softened. G0, G8 and G12 stay cloud-only (the .unlazy copy and the Linux Papyrus checker).

WP-044 block (MASTER-PLAN, copied 2026-12-17; snapshot tests/gates/WP-044/wp-044-block.md):

> **WP-044 Hunter factions and grunt templates (tiers 1-2)**
> - F/D: F-22, F-23 · D07, D24, D78
> - Depends: 005 · Runs: PC-CK (B4)
> - Outputs (added 2026-12-09, pre-build review H3): records `SkTr_Fac_*`, `SkTr_LL_*` (leveled lists), `SkTr_Grunt_*` and their outfits; `scripts/Source/SkTr/Encounters/GruntSlot*.psc`; `tools/gates/wp-044/**`, `tests/gates/WP-044/**`.
> - Acceptance: our factions and LVLN lists exist with zero vanilla list edits; tier-1 and tier-2 grunts spawn into alias slots with recoloured vanilla outfits and are deleted at cleanup. Added 2026-12-09 (final audit P-29): every spawned template carries `SkTr_KW_Spawned`, so `dbg audit` can count them (runnable: a Node scan of the templates, with a positive-control fixture).

(Register row: Runs "C + PC shell"; the brief replaces PC-CK with the records generator, text only.)

F/D read: F-22 (grunt tier templates and pools, own LVLN lists, PlaceActorAtMe into fixed alias slots, not persistent and delete-when-able, SkTr_KW_Spawned on every template, cleanup per P-21/RT-06), F-23 (our factions, relations to vanilla factions only at run time, never PlayerFaction), D07 (tier names Opportunist, Professional), D24 (patent rule: fresh spawns from fixed tiers, no promotion, no NPC-to-NPC ripple), D64 (Tracker and Fleet hunters fight each other), D78 (factions are recoloured vanilla suits).

Acceptance clause -> gate: "our factions and LVLN lists exist with zero vanilla list edits" -> G1 (planned records), G2 (built .esm: own = records, LVLN/FACT counts, read-back rules), G2c (an override is refused), bor B2/B6/B8; "tier-1 and tier-2 grunts spawn into alias slots" -> G1 (templates, lists, slots), G8-G9c (slot script), G11-G13 (harness), G14 (session decision), bor B10; "with recoloured vanilla outfits" -> G1 (E_OUTFIT, outfit properties) and bor B11 for the vanilla suits; the recolour itself needs art assets (docs/parts/WP-044/grunts.md "Recolour", an open item, not a gate here); "deleted at cleanup" -> G9 (S_CLEANUP), bor B14/B15; P-29 "every spawned template carries SkTr_KW_Spawned (a Node scan of the templates with a positive-control fixture)" -> G1 (the scan, every NPC of the plan) and G1c (fixture p29-no-spawned-kw first among the controls), G2 (the same on the .esm read back), G2c. Brief items: generator writes the new kinds -> G3, G4, G4c, G5, G6, G7; aliases carry ALFG/VTCK -> G2; Papyrus rules and checker -> G8, G10, G12; D24 -> G1c (list-own-entry), G9/G9c (S_SPAWN, S_D24, S_OVERWRITE), bor B13; bor run sheet and draft ledger -> G15-G18; redacted gate-check -> G17 (sheet) and G19; public repo hygiene and the banned word -> G20, G20c.

- [x] G0: this ledger passes strict lint (no manual gates)
  CHECK: node tools/gates/wp-004/lint-ledger.mjs .unlazy/m0/gates/leaf-wp-044.1.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=98d3b5922134960299197bb69d81139a9488389a691b57a15d59715e23f3ce69; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G1: the grunt records as the planner reads them (frozen lock): the P-29 scan finds SkTr_KW_Spawned on every NPC template of the plan; templates keep their own factions and keywords, carry exactly their tier keyword and pool faction, are templated on our own list of the same tier and pool; tiers 1 and 2 exist for both pools; our lists hold only vanilla FormKeys; the five F-23 factions exist with relations only between our factions and Tracker/Fleet mutual enemies (D64); the slot quest is not start-game enabled, its four aliases are Optional vanilla-layout reference slots matching SlotCount, and its script properties are in name order, equal the script's declared properties and point at the templates, outfits and keyword
  CHECK: node tools/gates/wp-044/check-spec.mjs
  EXPECT: GRUNT SPEC OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=6a14ebaa2a76dd09f16bedeeb9135aa0ac6fc8f62a98f56da6ded32678bcdb79; exit=0; EXPECT=matched; output-sha256=e291eed4ad942a1338489a0f6fdcab0b2835be8cedee32da1577ca9573788bf1; output-bytes=83; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G1c: positive controls: every committed one-line mutation of the real specs (P-29 missing keyword first, then template flags, tier keyword, pool faction, template list, an own record in a list, a missing tier, a missing faction, a PlayerFaction relation, D64 friends, start-game test quest, a non-Optional slot, SlotCount, keyword property, an undeclared script property, a missing outfit) is flagged with its own code, and a comment-only edit passes
  CHECK: node tools/gates/wp-044/check-spec.mjs --controls
  EXPECT: clean=pass
  EVIDENCE: automatic-evidence=v1; definition-sha256=d981fc20deb7e3918cfc6af99b07af31d4d987cf631959f14317ea241db21acf; exit=0; EXPECT=matched; output-sha256=379dc6d9b6bf168a729da40720ad594de169dc3fa68006bd4250a6ee30956c1b; output-bytes=989; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G2: the real plugin built in the cloud with the frozen lock (BUILD OK, two VERIFY OK, HEADER OK); the Node header check passes with own = records (zero vanilla overrides) and LVLN 4, NPC_ 4, OTFT 2, FACT 5; the .esm read back by Mutagen passes the G1 rules; the slot quest's aliases carry ALFG and VTCK in the vanilla layout (WP-206 checker) (since the WP-006 integration the cloud build reads a temp copy of the specs and frozen lock without the debug terminal's copyFrom, the one field that needs game data; the real plugin with it and the CK navmesh is built on bor, docs/parts/WP-006/integration-bor.md)
  CHECK: node tools/gates/wp-044/check-build.mjs
  EXPECT: GRUNT BUILD OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=68e4493e7358cc500ced325b565bfb6f3ab9710efa86050fd9742a26dbd2541b; exit=0; EXPECT=matched; output-sha256=5317bc08c99997593929c841cee74240f886d94dacb0e547d8edf6630136d3db; output-bytes=116; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G2c: positive control: the same build with one LVLN record's FormID rewritten to a Starfield.esm FormID is refused by the header check as an override, and a read-back grunt without SkTr_KW_Spawned is flagged
  CHECK: node tools/gates/wp-044/check-build.mjs --control
  EXPECT: BUILD CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=8182a0f3ef6617510060525aa24523f79d3f3d6bb87ffe751cefd3167d1abd38; exit=0; EXPECT=matched; output-sha256=6993c4b184006a5c42bf3124dd9adca9bc35d0be06c2544248bddd7710849df8; output-bytes=67; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G3: the generator's Python tests pass with no skips, the new leveled-list/outfit tests included (count measured from the run)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tools/records/tests --min 140
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=c71a47d02e4b6d2931fca06011a9ffaf83937ecd228a1197810f2f9346d390f3; exit=0; EXPECT=matched; output-sha256=0c58ed77012cea0e6baecd21f79c22eec13f3c2a594ca0477ba0d65563efd0d2; output-bytes=28; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G4: the C# generator builds and its whole xunit suite passed on .NET 10 for the current C# source, with LeveledTests (LVLN/LLCT/LVLO, nested list, NPC TPLT on an LVLN, OTFT INAM) listed as passed
  CHECK: node tools/gates/wp-141/records/check-dotnet-evidence.mjs --evidence tests/gates/WP-141/records/evidence/dotnet-test.json --root tools/records && node tools/gates/wp-044/check-dotnet-leveled.mjs
  EXPECT: DOTNET LEVELED TESTS PASSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=6e9fff46ad9bfacff80d93f7edb51411a393231ed39727f1981fbc1f542de030; exit=0; EXPECT=matched; output-sha256=1680bc994ae78cacb32b9e924dff0e5e82e3f2a94f59c036d1653b86ae69534e; output-bytes=65; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G4c: positive control: the .NET evidence from before WP-044 (no LeveledTests) is flagged
  CHECK: node tools/gates/wp-044/check-dotnet-leveled.mjs --evidence tests/gates/WP-044/fixtures/dotnet-test-before-wp044.json --must-flag
  EXPECT: DOTNET LEVELED CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=bf65023386cc4fb691ca56575ad6ac7ea15855ca177dfd4dd9660a6a72dbc958; exit=0; EXPECT=matched; output-sha256=c7e6c67e3df805c92824b6881927c2f6ade899a560eed69ba7cb401e3b134331; output-bytes=42; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G5: regression: every plan field of every kind (LeveledNpc and Outfit included) is read by the C# writer and written by the dumper, and the regenerated WP-141 fixture dump still passes the diff check
  CHECK: node tools/gates/wp-141/records/check-parity.mjs --root tools/records && node tools/gates/wp-141/records/check-verify.mjs --plan tests/gates/WP-141/records/fixtures/verify/plan.json --dump tests/gates/WP-141/records/fixtures/verify/dump-good.json
  EXPECT: RECORDS VERIFY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=093ce95d958c39102b570a0b986f18f1ed394066e83f4a0070bf4e6625eab558; exit=0; EXPECT=matched; output-sha256=d165aabae9a91f44ce9a62d57c8567deaad3b5c030d838018d8045d182260c28; output-bytes=55; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G5c: regression control: the regenerated parity fixture naming a field the writer never reads is still flagged
  CHECK: node tools/gates/wp-141/records/check-parity.mjs --root tools/records --fields tests/gates/WP-141/records/fixtures/fields-extra.json --must-flag E_FIELD_NOT_WRITTEN
  EXPECT: CONTROL FLAGGED E_FIELD_NOT_WRITTEN
  EVIDENCE: automatic-evidence=v1; definition-sha256=cf5690c74547c5cbc79da60d5d96a63fbed48d491414d3810efe2912e5076eeb; exit=0; EXPECT=matched; output-sha256=5a99067b30c0c73de853af8fa2884dc32e9984b7cdd59f8f36c8f60cc62f2dfe; output-bytes=36; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G6: regression: the example plan covers every record kind (LeveledNpc and Outfit included) in the writer, dumper and README, and every unsupported feature is documented and rejected
  CHECK: node tools/gates/wp-141/records/check-coverage.mjs --specs tools/records/examples --root tools/records && node tools/gates/wp-141/records/check-unsupported.mjs --root tools/records
  EXPECT: RECORDS UNSUPPORTED DOCUMENTED
  EVIDENCE: automatic-evidence=v1; definition-sha256=f5a26cdba7c51dfbc41ea684485cb76423649a20a0f71dc2cbd680e6a2093fb4; exit=0; EXPECT=matched; output-sha256=c520c4e840020f458002cbcc491cf1c833efba2b4ca2795d00f335bb5eb99588; output-bytes=60; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G7: regression: the WP-004 record-type list is still fresh against the design and the generator's support
  CHECK: node tools/gates/wp-004/record-list.mjs --check tests/gates/WP-004/proto/record-list.json
  EXPECT: RECORD LIST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3fa755c37c8e7d414eac2f5b34bde68033a5174bafe926c6872991cbdde23da4; exit=0; EXPECT=matched; output-sha256=d0bfc8687bcca3e99ff63349e691b31f0a4824cf9797e4f59d883146591dbd2b; output-bytes=45; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G8: the cloud Papyrus checker passes the slot script
  CHECK: node tools/papyrus-check/check.mjs scripts/Source/SkTr/Encounters/GruntSlots.psc
  EXPECT: PAPYRUS CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=4d633513b032b5630bea34a6b9d50265f0f19054c5855fbd0cd5d70f032cf397; exit=0; EXPECT=matched; output-sha256=111897f45e35864213daa916399a8157d9f5aae3a7fb5b0fe9ce0fc6400baa58; output-bytes=76; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G9: the slot script's rules: one placement, PlaceActorAtMe of a fixed template property (D24), no read of another actor's base and no promotion call, not persistent/disabled/delete-when-able, refusal of a template without SkTr_KW_Spawned and of a filled slot before placing, reference read into a local before Clear and never from the alias after it, then Disable and Delete each read back and retried (bor run 1 B14/B15), the pool suit set as both the default and the space outfit before ForceRefTo and Enable (bor run 1 B11), no slot reserved while CleanupAll runs and a spawn that overlapped a clear of its slot removed again instead of enabled, one-time setup in OnQuestInit with arrays of at most 128, no Actor held in a script variable, no Debug call
  CHECK: node tools/gates/wp-044/check-slots.mjs
  EXPECT: SLOT SCRIPT OK rules=11
  EVIDENCE: automatic-evidence=v1; definition-sha256=0b8d5bcd24b6004cb6a516ed3d4c1ddd7450bc1652bf2a546bafb1aa766fbaee; exit=0; EXPECT=matched; output-sha256=9be61140cc55bd686bbd80bf416e046de9cb7fac8534db5b765a9f85351de6e8; output-bytes=24; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G9c: positive controls: each committed one-line edit of the script breaking one rule (second placement, another template, an actor's base read, persistent spawn, no keyword check, overwrite of a filled slot, no Delete, setup outside OnQuestInit, an Actor variable, a Debug call, only the default outfit set, the one-argument SetOutfit, the alias read after Clear, no Disable or Delete read-back, CleanupAll without bCleaning, TryReserve ignoring bCleaning, an overlapping spawn enabled anyway, no clear count) is flagged with its code; a comment edit passes; and the slot script exactly as bor run 1 ran it (fixtures/GruntSlots-bor-run1.psc.txt) is flagged S_OUTFIT, S_OVERLAP and S_CLEANUP
  CHECK: node tools/gates/wp-044/check-slots.mjs --controls
  EXPECT: clean=pass bor1=flagged
  EVIDENCE: automatic-evidence=v1; definition-sha256=ab60cb4d783c5a29f4d90b843a907bd788b7bbb9e0f4788b1ff895516ebc121b; exit=0; EXPECT=matched; output-sha256=fad458240eb4b99e765b074cb77d3c204f43d54f95a7f87def7891290ca8ef70; output-bytes=1159; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G10: regression over all of scripts/Source: the project Papyrus lint, the console-safety lint and the release gate for debug records (real plan, committed dump, real scripts) pass with the slot script and the test quest added
  CHECK: node tools/gates/wp-005/lint-papyrus.mjs scripts/Source && node tools/lint/console-safe.mjs --scripts scripts/Source && node tools/gates/wp-007/check-release-gate.mjs
  EXPECT: RELEASE GATE REAL OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=5f4ce32ec236252e44dd5fed97aabddfd082aa0bb0a3d7929617472084486385; exit=0; EXPECT=matched; output-sha256=85267061840294c01b95d2fea458101eb4f6318b75a787f93c620ee3b61398e2; output-bytes=335; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G11: the harness and its spec agree: every *Id property equals the lock's local FormID of its record, the suit ids are the outfits' first items, properties are in name order and equal the script's, the harness plugin has Starfield.esm as its only master and a start-game quest, the user log name matches the runner, the script spawns tier 1 and 2 of both pools through GruntSlots and checks keyword, faction, suit, slot, refill, cleanup, disabled, deleted and the keyword audit, makes every spawned grunt essential and logs IsDead in the look and gone lines (bor run 1: a grunt killed in the D64 fight is left to the engine by design), the Fleet helmet id is the outfit's second item, every audit lists each reference it finds (ref, base, disabled, deleted, dead, distance) with a live/pending/kept split (bor run 2), no harness variable holds a grunt at the after audit (Run() holds only the player, Exercise() releases a, inSlot, again and spawned before it returns; bor run 2), with no Notification/MessageBox and no FAIL literal
  CHECK: node tools/gates/wp-044/check-harness.mjs
  EXPECT: HARNESS STATIC OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=56634a73bae9c2b45ba40f2106cb73bc9c50ca0196b89a85646e55090a6fb041; exit=0; EXPECT=matched; output-sha256=9725d04395d5547894510a46422b543bbf8e0014249e57ad334eadb27dd2574d; output-bytes=42; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G11c: positive controls: each committed edit of the harness spec or script (an id off the lock, a wrong suit id, an undeclared property, the quest not start-game, no cleanup, slot 3 not tier 2 Fleet, a Notification, a FAIL literal, a changed DONE line, a wrong helmet id, mortal grunts, a gone line without IsDead, an auditref line without IsDeleted, an audit line without the live/pending/kept split, a grunt kept in a Run() variable, spawned[] or the loop-local not released) is flagged with its code; the harness exactly as bor run 2 ran it (fixtures/SkTr_Harness044-bor-run2.psc.txt) is flagged E_AUDIT and E_RELEASE; a comment edit passes
  CHECK: node tools/gates/wp-044/check-harness.mjs --controls
  EXPECT: clean=pass
  EVIDENCE: automatic-evidence=v1; definition-sha256=c9507241996de0b9a237c2c95ae7128e948310b3a36fd080d4ee0bef0c7d3ee6; exit=0; EXPECT=matched; output-sha256=311193431e2fbfac700d92742072e181046864b21bf42f065fd6d0ff74662558; output-bytes=961; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G12: the cloud Papyrus checker passes the harness script
  CHECK: node tools/papyrus-check/check.mjs tests/gates/WP-044/bor/harness/SkTr_Harness044.psc
  EXPECT: PAPYRUS CHECK OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=e5501b688aa8975bb0795b9c316b7801acd849e288ee909231002133185fe7b6; exit=0; EXPECT=matched; output-sha256=34d042364c163b89a319c02938464bf3df26544245fec0741fec19b9b2e4c78b; output-bytes=81; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G13: the harness plugin's spec plans with its frozen lock under its dev-only config (no FormID would change); the planner runs through tools/gates/common/run-python.mjs (the repo venv, never a bare python: on bor python3 was the Microsoft Store alias, b21 fix 6)
  CHECK: node tools/gates/common/run-python.mjs tools/records/sktr_records.py --config tests/gates/WP-044/bor/harness/records.config.json plan --frozen --no-lock-write --out tools/records/out/harness044/plan.json
  EXPECT: lockChanged=false
  EVIDENCE: automatic-evidence=v1; definition-sha256=d876edc6ff85fa2d2d46860f965b24ab61b6271be1bd88d4432f0afd0141ae6a; exit=0; EXPECT=matched; output-sha256=13d61b32aed9d708c95f1f05c96204d96d6bea05e0a315e32df36243e3dd3612; output-bytes=66; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G14: the session checker passes the good fixture log on every part (spawns, suits, audit, refill, cleanup, after, the after part with the live/pending/kept split and auditref detail)
  CHECK: node tools/gates/wp-044/check-session.mjs --log tests/gates/WP-044/fixtures/session/good.user.log
  EXPECT: AUDIT AFTER OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=1ca85a68d0a0702667428c76d4bb1840ca6534d90196e6a8d2871c41fca27d67; exit=0; EXPECT=matched; output-sha256=b20614bcc3a3dccf5c4c823aba07ebd089f44908dbff0ecee0d7b4139fd984df; output-bytes=222; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G14c: positive controls: each bad-<part> fixture log is flagged in its part (bad-after: one grunt still live), the good log passes every part, the log without cleanup or DONE is flagged in every part, the real harness log of bor run 1 is flagged in exactly suits, cleanup and after, and the real harness log of bor run 2 (after count=1 with no detail) and a log with live=0 but one deleted grunt still counted are each flagged in exactly after
  CHECK: node tools/gates/wp-044/check-session.mjs --controls
  EXPECT: incomplete=flagged bor1=suits,cleanup,after bor2=after pending=after
  EVIDENCE: automatic-evidence=v1; definition-sha256=ad1ca6d1b2ee376d28077ce4730a68b7a1b7914bee5397cfb2f3a54576a20076; exit=0; EXPECT=matched; output-sha256=a6e1858196e6ab028c1640ad1f09a0b6a9df03df417fcee3cae9e8a36272a50f; output-bytes=1757; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G15: the bor evidence checker passes the good evidence fixtures in every mode and flags the bad ones (an override, no archive read-back, a -release compile, loose scripts left, an LVLN missing in SF1Edit, a timed-out session)
  CHECK: node tools/gates/wp-044/check-bor-evidence.mjs --controls
  EXPECT: good=pass
  EVIDENCE: automatic-evidence=v1; definition-sha256=3986ae81d97fd99ba35fb2fb252c54ce1a5e65d103b459e0a06f8e8b7f12d82d; exit=0; EXPECT=matched; output-sha256=3f8b0f8804b3e7419ae7e54f1e0b27d9e2a798393934ec26555f4b5a3de26e34; output-bytes=510; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G16: the bor runner's pure parts pass their unit tests (session enables both mods and plugins for the session only, compile never -release, harness build frozen without game data, the newest package is picked and holds the Main archive, the DONE pattern matches the harness, no FAIL literal, redaction)
  CHECK: node tools/gates/wp-141/records/run-py-tests.mjs --dir tests/gates/WP-044/bor --min 9
  EXPECT: RECORDS PY TESTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=0c21b7678cbd19de32d80b2ed0a1bcae51ffac4ded29fc2a4cff435516d2c61c; exit=0; EXPECT=matched; output-sha256=cc189187ea16875267db1056a98401b8c6812a1e3b9db008ebcac1e83a601565; output-bytes=26; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G17: the bor run sheet names every leaf-wp-044.2 gate, every script, runner command, evidence mode and session part it uses exists, the chain generator -> build.ps1 (PapyrusCompiler, Archive2) -> SF1Edit gates -> session is complete, SF1Edit and the game are only in the PC-free Part B, gate-check runs only through the redacting wrapper, and no command uses grep/tail/findstr, a bare python or an optimising flag
  CHECK: node tools/gates/wp-044/check-runsheet.mjs
  EXPECT: RUNSHEET OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=56ea8590bcfd8477a4f38f57b9a68b9e7e099235ab8f8b1aac2b91c30b067cd2; exit=0; EXPECT=matched; output-sha256=474cf17136eed72ba08ccfcbfce3f463ee189cfb6659b0b7c8edeb1ba36fb74b; output-bytes=33; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G17c: positive control: a run sheet with findstr, a direct gate-check, build.ps1 -Release and the session in Part A is flagged
  CHECK: node tools/gates/wp-044/check-runsheet.mjs --sheet tests/gates/WP-044/fixtures/bad-bor-run.md --must-flag
  EXPECT: RUNSHEET CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=2675795860c7bdf7f783f1b37b9ed92914761361268e56067c57026d7963711c; exit=0; EXPECT=matched; output-sha256=d4d739cc5b2ac230d8c9617661da443c35c9c190ad2ec23e6588cee1c8f2d461; output-bytes=36; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G18: the draft ledger of leaf-wp-044.2 passes strict lint with no manual gates
  CHECK: node tools/gates/wp-004/lint-ledger.mjs tests/gates/WP-044/leaf-wp-044.2.md
  EXPECT: LEDGER LINT OK manual=0
  EVIDENCE: automatic-evidence=v1; definition-sha256=a29cc201947f33900d9a3b26b1e6efdb7dfea3a6ca71116f762f4ab0efe952ee; exit=0; EXPECT=matched; output-sha256=c149a60212c8393ba9c59aa91d7f084d1b271398bbb7c1d7d79c26c55318f227; output-bytes=24; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G19: the redacting gate-check wrapper the run sheet uses removes the Windows user folder and login name (its self-test, with its positive control)
  CHECK: node tools/gates/wp-200/redact-gate-check.mjs --self-test
  EXPECT: REDACT SELF-TEST OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3cc3ac6c3f016d5cef2c3803bc9a18c295ce7342eb8397112d3a8973c4462968; exit=0; EXPECT=matched; output-sha256=a4940d1ac781db35761421e4dfbf92aaed5032e24f7f6079a2ac7a3ee85d775e; output-bytes=28; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G20: no file this leaf writes holds the banned word (D131), a Windows user folder, an e-mail address or a Steam ID, and none is a plugin, compiled script or archive
  CHECK: node tools/gates/wp-044/check-hygiene.mjs
  EXPECT: HYGIENE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=87898e80d4263c6a6c3db1c0bd7a657e0d760a5e83735266ddf87365597c1e5a; exit=0; EXPECT=matched; output-sha256=a6ef26e4bfabefa708c4f859288fa3cbc1337a8b7847af653411ba77410f1892; output-bytes=21; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries

- [x] G20c: positive control: temp files with the banned word, a .esp, a user folder and an e-mail address are flagged and a clean one is not
  CHECK: node tools/gates/wp-044/check-hygiene.mjs --control
  EXPECT: HYGIENE CONTROL FLAGGED 4/4
  EVIDENCE: automatic-evidence=v1; definition-sha256=0a0287c5c36b96630acd21d3d800b078aa37ed2524c906570669e85489dd2999; exit=0; EXPECT=matched; output-sha256=0eddf25551c2b913b82662970d4898772873e1a2a4cf32b99eae1f759f046953; output-bytes=28; shell=/bin/sh; cwd=/root/wfix21; path=92240483d9cb/17 entries
