# Gates: leaf-wp-031.1 roster sheet and tuning sheet (cloud)

OWNS: docs/roster.md, docs/tuning.md, tools/gates/wp-031/**, tests/gates/WP-031/**

Scope: docs/roster.md (every named hunter and Juno Sayle) and docs/tuning.md (prices, bands, quiet windows, buy-offs, Open Season, every timer with its clock), each acceptance clause of WP-031 checked from the files against story/content, story/dialogue/README.md, story/decisions.md, plan/01-technical-features.md and docs/dialogue-index.csv.

Notes: sources are read at run time from the project files (--project or SKTR_PROJECT_FILES; default /mnt/project-files) and the repo; no expected name, voice or number is held in a gate script. Every control runs the same checker on tests/gates/WP-031/fixtures/*-bad.md, which make-fixtures.mjs builds from the real sheets with planted faults (G47 keeps them in step). Brief additions (orchestrator, 2026-12-09): the price table carries both models behind a named switch (G41); every named hunter has a fixed slot ID, no priority order (G45); voice types cross-checked against docs/dialogue-index.csv and the README (G5); D226 independent band (G43). Second builder pass (2026-12-09, after D226-D233): the 28 cells that awaited a D217 draft are filled from story/content/tuning-and-ship-drafts.md, decided as D233 with Stephen's two changes (per-mission prices doubled, buy-off 50% of the band total); D228 settles the price model (default per mission, per kill behind SkTr_G_PriceModel = 1, named-hunter kills 0 in both), so G41 now asserts the decided default and still fails when a later decision row that mentions the model is not cited; D229 fixes slots and seats, so docs/roster.md §1a carries the seat map (G50); D02 and D70 are cited only as superseded. The m0 rev 3 clause of the WP block adds G48/G49 (per-mission rows) and G50/G51 (slots and seat map). G7/G8 and G9/G10 now bind each D233-sourced value to the draft row of the same ID or slot (value, model and clock).

WP block (MASTER-PLAN.md, copied whole):

> **WP-031 Roster sheet and tuning sheet**
> - F/D: F-20, F-10, F-11, F-15, F-39, F-84 · D31, D55, D81, D91, D103, D110, D124, D49, D129, D134, D135, D136, D138, D145, D156, D166, D168, D192, D212, D217, D220, D228, D229
> - Depends: 030 · Runs: C
> - Inputs: `story/narrative/v1-narrative.md` §2 (cast), `story/dialogue/README.md` (voice table), `story/content/` (D217: the 16 minor hunters' names, voice types, dossiers and fixed weaknesses, closing beats and Juno Sayle's writing, as approved by Stephen), `research/vanilla-voices/07-character-voice-casting.md`, `research/npcs/02-faction-styles.md`.
> - Outputs: `docs/roster.md` (every named hunter: name, tier, minor/boss, archetype, pool, voice type, weakness, ship, client/reason, which story role) and `docs/tuning.md` (prices per kill/heist, band hysteresis, quiet windows per band, bribe formula, Open Season timers).
> - Acceptance: 20 roster hunters (tier bosses Tick Tolliver, Ines Harrow, Augustin Pell, Lasko Rhee + 16 minors) plus the D129 extras (Patience, Brask, Marrick, Plumb, Mags Coyle, Merriday) and Captain Juno Sayle (an authored character who always leads the regrouped Fleet on SysDef saves, D212; not a hunter and not a placeholder) all listed with voice types from the dialogue README or `story/content/`; nothing in the sheets is invented: a row missing from `story/content/` is marked "awaiting D217 draft" and the WP stays open; first-slice 8 marked; no name or text uses the banned word (D131); every boss has exactly one authored weakness; every named hunter has a closing beat (D156) and the story-protected ones are marked (D145); recruitable hunters marked per D192 (the 4 tier bosses and the 2 rivals; never Plumb, Mags or Marrick, D166); Merriday buyable (D168). Added 2026-12-09 (D220): the 16 minors use 8 shared vanilla face presets (one male and one female per tier) while bosses and story characters keep their unique faces (D78); no minor is in the Mantis pool (Spacer crews plus Marrick only); Juno Sayle's voice type is `crimsonfleetfemale03`, whole lines only; Repo (Lazlo Ardanza, tier 3) is marked as the Fleet-side kidnapper (WP-110). Added 2026-12-09 (final audit P-28): `docs/tuning.md` names the clock of every timer (universal game time, local time or play time) (runnable: a Node check that every timer row has a clock).
> - Added 2026-12-09 (m0 rev 3, D226-D232; one gate each):
>   - `docs/tuning.md` gives the per-mission price steps (board contract, side job, heist, arc stage) as the default model and keeps the per-kill table only for the `SkTr_G_PriceModel` = 1 switch; a named-hunter kill is 0 in both (D228) (runnable: a Node check of the tuning rows)
>   - `docs/roster.md` gives every named hunter one fixed director slot and one Open Season seat per band (authored seat map, rotated only by a player-side counter); no row orders hunters by priority (D229, DR-1) (runnable: a Node check that every hunter has a slot and that no two hunters share a slot or seat in one band's map)

- [x] G0: this ledger states outcomes that can fail
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict .unlazy/m0/gates/leaf-wp-031.1.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=c65a6f228d0c5649f68bc0de6f579507a2c44b888002410645265cd35686ec00; exit=0; EXPECT=matched; output-sha256=48630b7361dd44ee870917b12c3d19b9d7bdea738aaca16bb04d4cab83b772d2; output-bytes=8; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G1: docs/roster.md lists the 20 roster hunters: per tier one tier boss and the minors of story/content/minor-hunters.md, each boss matching its dossiers.md heading and tier, each minor its name, codename and tier, and nothing unsourced (D91)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule count
  EXPECT: ROSTER COUNT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=6c6e71c213aa94b26f92153f051debca3a863e4e67c4981daa263820e5925c73; exit=0; EXPECT=matched; output-sha256=24e8d77a8cfbd4f2fdbc26ddb2833f32cfd23cc1d6af5a1a71ba92b4be7f3b8f; output-bytes=81; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G2: the count rule flags a roster with one minor dropped (positive control for G1)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule count --roster tests/gates/WP-031/fixtures/roster-bad.md --must-flag count:minor:Odalys_Grey,count:tier4,count:total
  EXPECT: CONTROL FLAGGED COUNT
  EVIDENCE: automatic-evidence=v1; definition-sha256=eb5d41351753f40dcfce4f9a9defb376e5fbf831d66cc70041234b817b2b5be2; exit=0; EXPECT=matched; output-sha256=b6f2fafa318b80fa2a25b7ba2e7dcedca21e8c5937787243131fbe09107aee04; output-bytes=374; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G3: the D129 extras (the rivals and story hunters of dossiers.md) are listed outside the 20 with their kind, and Captain Juno Sayle is listed once as a leader, not a hunter and not a placeholder (D212)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule extras
  EXPECT: ROSTER EXTRAS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=036e8ba032fd43b9e6ff73dae72ddc9b138b25950bfe829c61d968b6f3ade55f; exit=0; EXPECT=matched; output-sha256=52fde05d24a9ca2cb691c3000fca8b3fa05a1f9360eb2e0fbb6538d6936d9812; output-bytes=60; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G4: the extras rule flags a rival filed as a story hunter and Juno called a placeholder (positive control for G3)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule extras --roster tests/gates/WP-031/fixtures/roster-bad.md --must-flag extras:Captain_Teodor_Tally_Brask_Fleet_side_rival_Tracker_arc,extras:juno
  EXPECT: CONTROL FLAGGED EXTRAS
  EVIDENCE: automatic-evidence=v1; definition-sha256=970a20f3c45534bb29daa2618ae5e081e299f8784ed550d7175bbb1eb6aa9655; exit=0; EXPECT=matched; output-sha256=1ff0b64dfb9bd4bad3ff6dc38dea3072994975d1204ccaf8996efc32110d9b9d; output-bytes=309; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G5: every listed character's voice type equals the dialogue README voice table (named) or minor-hunters.md (minors), equals the voice type docs/dialogue-index.csv gives the same speaker, and no two characters share one (D136)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule voices
  EXPECT: ROSTER VOICES MATCH SOURCES
  EVIDENCE: automatic-evidence=v1; definition-sha256=c8a35d8eb949c24ae02bfbefe652f04336166f84f067e8c619f69570a5652b51; exit=0; EXPECT=matched; output-sha256=ccf28a49af023c513052fb2f3e408e89a9d8b28c38c2037fd157176c08d5ad87; output-bytes=106; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G6: the voice rule flags a minor given another minor's voice (positive control for G5)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule voices --roster tests/gates/WP-031/fixtures/roster-bad.md --must-flag voices:SkTr_Slot_T1_M01_Callow,voices-dup:spacermale04,voices-index:SkTr_Slot_T1_M01_Callow
  EXPECT: CONTROL FLAGGED VOICES
  EVIDENCE: automatic-evidence=v1; definition-sha256=73165ed48e68d8166d7cacd11d0857c090b5f854e1f8aa3b048235c56150c449; exit=0; EXPECT=matched; output-sha256=72c9e6736939221ec26bf55ee37946ec5a4f36714ad5abaf1fd85ac9df06b2e4; output-bytes=454; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G7: nothing in the roster is invented: codename, tier, ship, reason, client text and tactic match story/content and broker.md; a ship dossiers.md leaves open matches the decided D233 draft row for that slot (name first, every design phrase in the draft, D233 cited); a cell reads awaiting D217 draft only where no decided source has a value
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule sources
  EXPECT: ROSTER MATCHES SOURCES
  EVIDENCE: automatic-evidence=v1; definition-sha256=1f801014609d5b1c2038022e0ee6c7033497e304ad3ba2d3472a06fcd0f3154a; exit=0; EXPECT=matched; output-sha256=7ce0f32c5a86c00b1a59539204c1351bd791dc145e0d41969445b20023bb717d; output-bytes=23; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G8: the roster source rule flags a renamed ship, a padded reason, a paraphrased tactic, an awaiting cell where the source has a value, Plumb's D233 ship renamed and Mags's D233 ship given design text the draft lacks (positive control for G7)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule sources --roster tests/gates/WP-031/fixtures/roster-bad.md --must-flag sources:SkTr_Slot_T1_Boss_Tolliver:ship,sources:SkTr_Slot_T3_Boss_Pell:ship,sources:SkTr_Slot_T4_Boss_Rhee:reason,sources:SkTr_Slot_T3_M12_Sorel:archetype,sources:SkTr_Slot_Betrayed_Plumb:ship,sources:SkTr_Slot_Betrayed_Coyle:ship
  EXPECT: CONTROL FLAGGED SOURCES
  EVIDENCE: automatic-evidence=v1; definition-sha256=9eead0c4ea719f2095b58d7a581c22b3ed2b43eb4151c222d8bd0c2eff832c86; exit=0; EXPECT=matched; output-sha256=d669967a4526ae7530bf12036b0d9fc08048d93d89cf477f935001712f294489; output-bytes=836; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G9: nothing in the tuning sheet is invented: every row's quote is in its cited source, every cited D-ID is Decided, every story/content source has a decided status, every number in a value cell is a number of its quote, and a row sourced from the D233 draft quotes that draft row's value cell (same ID) with the same model and clock
  CHECK: node tools/gates/wp-031/check-tuning.mjs --rule sources
  EXPECT: TUNING MATCHES SOURCES
  EVIDENCE: automatic-evidence=v1; definition-sha256=da84fcb4f9b6be71049d4be3926d94971873f7f772c13dcb8c38015a016fb195; exit=0; EXPECT=matched; output-sha256=cb6ffdc49ace1869f2456d42fffe09b3a8af1d931f7b9b0f6e4ad311f4e0c792; output-bytes=48; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G10: the tuning source rule flags a quote not in its source, a superseded source, a changed number, a quote taken from another draft row, a clock and a model that differ from the draft (positive control for G9)
  CHECK: node tools/gates/wp-031/check-tuning.mjs --rule sources --tuning tests/gates/WP-031/fixtures/tuning-bad.md --must-flag sources:CO-07,sources:TM-08,sources:TM-10,sources:PR-04,sources:TM-02,sources:PR-01
  EXPECT: CONTROL FLAGGED SOURCES
  EVIDENCE: automatic-evidence=v1; definition-sha256=915cf3ad0ec1a446227057141543ccaab575afd01524b18602dc5022ab9a5e3b; exit=0; EXPECT=matched; output-sha256=c41e3194089f054bcd055e4c105196a562ded53d7beda78110fa871a444c0a55; output-bytes=868; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G11: every D-ID either sheet cites is in decisions.md and Decided (or cited as superseded), and every cited F-ID exists
  CHECK: node tools/gates/wp-031/check-citations.mjs
  EXPECT: CITATIONS DECIDED AND PRESENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=3ca87d6c0b62ff59faf8545c3ea6d8bb833498f7b54e8ba4b61c5a528c070c05; exit=0; EXPECT=matched; output-sha256=7057d628936a41b784b90d0a83f8cd5382b2f2772e364f71bddef3890b24f259; output-bytes=70; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G12: the citation check flags an unknown D-ID and a superseded one cited as current (positive control for G11)
  CHECK: node tools/gates/wp-031/check-citations.mjs --roster tests/gates/WP-031/fixtures/roster-bad.md --tuning tests/gates/WP-031/fixtures/tuning-bad.md --must-flag cite:D999,cite:D09
  EXPECT: CONTROL FLAGGED CITATIONS
  EVIDENCE: automatic-evidence=v1; definition-sha256=08c3ea24b1b262258ece9d7e1c191ebb9eccf07f1e0a995c4ce1f45fedd6efa0; exit=0; EXPECT=matched; output-sha256=8ba8998112b1dd4079b4a96148432cb1f8535eda2b4d166c8c3e139bc0548937; output-bytes=335; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G13: no row of either sheet awaits a D217 draft (while one does, the WP stays open, MASTER-PLAN WP-031 Acceptance)
  CHECK: node tools/gates/wp-031/check-awaiting.mjs
  EXPECT: NO ROW AWAITS A D217 DRAFT
  EVIDENCE: automatic-evidence=v1; definition-sha256=f1083c5d597b758c67e9eb44df1ba456bb3fb9213a1f0aae090d5286c4c2465a; exit=0; EXPECT=matched; output-sha256=20280b8f9805e0035fb8729944f04a32b377d41335ccf26e97622267be314222; output-bytes=60; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G14: the awaiting check flags planted awaiting cells in both sheets (positive control for G13)
  CHECK: node tools/gates/wp-031/check-awaiting.mjs --roster tests/gates/WP-031/fixtures/roster-bad.md --tuning tests/gates/WP-031/fixtures/tuning-bad.md --must-flag awaiting:SkTr_Slot_T1_Boss_Tolliver,awaiting:TM-05
  EXPECT: CONTROL FLAGGED AWAITING
  EVIDENCE: automatic-evidence=v1; definition-sha256=bcc677d1bbed5193125a3be663341235c574a1f592a3b7c2bd91ca552153943d; exit=0; EXPECT=matched; output-sha256=48cce233fe9a0f6d104d77650f300f7e305d7dc91a9bdb893faa366034293a2d; output-bytes=459; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G15: the first slice is marked: exactly one tier boss and one minor per tier and nobody else (D91)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule slice
  EXPECT: FIRST SLICE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=e1f29138063a664880fc9ffe22cd78163f18917f72faa01bae54f655429f8d42; exit=0; EXPECT=matched; output-sha256=ed58ee62ffa5eeace0f4f0483ff4643e0a6f8ede805bb575f3f0d7d486d2d28e; output-bytes=137; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G16: the slice rule flags a second tier-1 minor in the slice (positive control for G15)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule slice --roster tests/gates/WP-031/fixtures/roster-bad.md --must-flag slice:tier1,slice:count
  EXPECT: CONTROL FLAGGED SLICE
  EVIDENCE: automatic-evidence=v1; definition-sha256=0cc46c559a6ef713cea11307d75a49e0cc16731d3c27745695684bd35a490530; exit=0; EXPECT=matched; output-sha256=7a5ffe0200b187b099352415a3488c24dc6c522b1944f806281085ec4d4cb2ee; output-bytes=375; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G17: no file this leaf owns holds the banned word (D131)
  CHECK: node tools/gates/wp-031/check-banned-word.mjs
  EXPECT: BANNED WORD ABSENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=99bb4fc729d64f06046a76868225475894ad66d71210d61e9a493d60409b84b0; exit=0; EXPECT=matched; output-sha256=72717b452e55b777112de5742b6cc5d52a0ebee5e34a88d82e87f29057cf2c20; output-bytes=37; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G18: the banned-word scan flags a temp file holding the word and passes a clean one (positive control for G17)
  CHECK: node tools/gates/wp-031/check-banned-word.mjs --control
  EXPECT: CONTROL FLAGGED BANNED WORD
  EVIDENCE: automatic-evidence=v1; definition-sha256=66b82827680f0009cae5b3889c7954b711b26501444951b7007b35e86255eb56; exit=0; EXPECT=matched; output-sha256=92faa647c5ad225d7cca81a0cf8e2489185a2fe6ce0ff0716547765b737dde75; output-bytes=28; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G19: every boss and every other named hunter has exactly one authored weakness, equal to the one weakness its source holds (D55)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule weakness
  EXPECT: ONE WEAKNESS EACH
  EVIDENCE: automatic-evidence=v1; definition-sha256=421871fee8512f5b593ad846af1007c2721483aa82b05512d651bdd67be31ace; exit=0; EXPECT=matched; output-sha256=54e35ca168484731f8a64465c51b44c1a25678fba0b31464b2c1a0b1cb4d6127; output-bytes=61; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G20: the weakness rule flags a boss given a second weakness (positive control for G19)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule weakness --roster tests/gates/WP-031/fixtures/roster-bad.md --must-flag weakness:SkTr_Slot_T1_Boss_Tolliver
  EXPECT: CONTROL FLAGGED WEAKNESS
  EVIDENCE: automatic-evidence=v1; definition-sha256=cad86ebdff5be4a1d7257eaacf34ec43a25dd666a89fa3acdb0c22d7df96d5e9; exit=0; EXPECT=matched; output-sha256=03ca931172b4d0db3b4c50c58616013eabb23eeb4cec23d24786cb373f7503a9; output-bytes=184; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G21: every named hunter has a closing beat equal to closing-beats.md (summary row) or minor-hunters.md (D156)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule closing
  EXPECT: CLOSING BEAT EACH
  EVIDENCE: automatic-evidence=v1; definition-sha256=08336149acf50db27deabcd5aa905ad61a7430d576497c6d6c998fd3f2e60f0f; exit=0; EXPECT=matched; output-sha256=5570245697b4dbcd9cbf62127056bbabe58f996385115088b71812e3cdd0f6e6; output-bytes=62; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G22: the closing rule flags a changed raid site (positive control for G21)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule closing --roster tests/gates/WP-031/fixtures/roster-bad.md --must-flag closing:SkTr_Slot_T2_Boss_Harrow
  EXPECT: CONTROL FLAGGED CLOSING
  EVIDENCE: automatic-evidence=v1; definition-sha256=77891ffaca2a225fccf34ba8c732b180bafac0460ff9235f9242a610903b7fad; exit=0; EXPECT=matched; output-sha256=8708828279ce7622a99b17a4cc4741703b1b982e406c6661ea4781f1654a4d66; output-bytes=367; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G23: exactly the characters D145 names (the rivals, Plumb and Mags) are marked story-protected
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule protected
  EXPECT: PROTECTED MARKED
  EVIDENCE: automatic-evidence=v1; definition-sha256=25a82523bccb53b4cac42d1daba7cd5e3bb4ef2bc62da4a9bd77865c5377df77; exit=0; EXPECT=matched; output-sha256=1494a0dfc168da0c5adaa42134dd4df62b22aa3984af1cc55926ec247b57c3e7; output-bytes=93; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G24: the protection rule flags an unmarked rival (positive control for G23)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule protected --roster tests/gates/WP-031/fixtures/roster-bad.md --must-flag protected:SkTr_Slot_Rival_Varrick
  EXPECT: CONTROL FLAGGED PROTECTED
  EVIDENCE: automatic-evidence=v1; definition-sha256=72df7107f104081ecdfa532aef3a6ca0c073fc5bfaa7f75b4c8b8524b13b11b6; exit=0; EXPECT=matched; output-sha256=27792e021c034b296a23bf1b08cf68ea09be064aaa93be81272a63833ac8eac7; output-bytes=295; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G25: recruitable is yes exactly for the 4 tier bosses and the 2 rivals and no for everyone D192 names as never (Plumb, Mags, Marrick)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule recruit
  EXPECT: RECRUITABLE MARKED
  EVIDENCE: automatic-evidence=v1; definition-sha256=ae9fc3de6ea730c28f1cb1ef73fab35edc3818c4ed1ef2a4459621695ebc89ae; exit=0; EXPECT=matched; output-sha256=6a1843874327cccd2a7b085e75bf7f9977849c552014a4eeba40a246d54902d2; output-bytes=179; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G26: the recruit rule flags Marrick marked recruitable (positive control for G25)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule recruit --roster tests/gates/WP-031/fixtures/roster-bad.md --must-flag recruit:SkTr_Slot_Mantis_Marrick
  EXPECT: CONTROL FLAGGED RECRUIT
  EVIDENCE: automatic-evidence=v1; definition-sha256=e1a2d95062a9cde2a912e154f11cb875d0bffafc7463da65b10382c745e6c584; exit=0; EXPECT=matched; output-sha256=5d4ca50f3aa6ae362d60e3010d1d5836e24c519183e7306e7b749ebe5bf6875f; output-bytes=504; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G27: Merriday is marked buyable, citing D168
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule buyoff
  EXPECT: MERRIDAY BUYABLE
  EVIDENCE: automatic-evidence=v1; definition-sha256=96f88677db16acc208bc6a15de4a3707802d32806aa1d15e4a2ba3d5df9a5cf8; exit=0; EXPECT=matched; output-sha256=df7581e461b445db7fe9bfdb75097dbc1a2e75b2946942c60d6097fd73e68c76; output-bytes=51; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G28: the buy-off rule flags Merriday marked not buyable (positive control for G27)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule buyoff --roster tests/gates/WP-031/fixtures/roster-bad.md --must-flag buyoff:SkTr_Slot_Starborn_Merriday
  EXPECT: CONTROL FLAGGED BUYOFF
  EVIDENCE: automatic-evidence=v1; definition-sha256=ae1962be6680833b2da4fd141fdcad2ba7ec0115d7b4bf958b399795a387bede; exit=0; EXPECT=matched; output-sha256=033cd4ebfbe3cba1eec655460702b3881b5ef310dff88613e52c3eb18aa59923; output-bytes=179; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G29: the 16 minors use the 8 shared presets of minor-hunters.md, one male and one female per tier, each worn by two minors of matching sex; bosses, story characters and Juno keep unique faces (D78, D220)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule faces
  EXPECT: FACES OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=2e1aeb055d602e1a19b1dba11a75f58c5e3eb8d84532ab0a6b751fba929d702f; exit=0; EXPECT=matched; output-sha256=c5ec54d79d442d383a37a2f59fe6fbccc4d03bd7dd5bebf97758cf9913fd9b94; output-bytes=115; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G30: the face rule flags a minor wearing the other sex's preset (positive control for G29)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule faces --roster tests/gates/WP-031/fixtures/roster-bad.md --must-flag faces:SkTr_Slot_T2_M05_Quell,faces:tier2female,faces:tier2male
  EXPECT: CONTROL FLAGGED FACES
  EVIDENCE: automatic-evidence=v1; definition-sha256=b185fed569128c603ee705564726e9078eea107f87161357c49b9d4e7833c90f; exit=0; EXPECT=matched; output-sha256=faeb518ebd5e2eaa3e9c89d3120d7e407f61a9e22d0c8aaf0e5fdb26b14ce30d; output-bytes=613; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G31: no minor (and no tier boss) is in the Mantis pool; only the owner minor-hunters.md names (Marrick) is (D220, Q-M3)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule mantis
  EXPECT: MANTIS POOL OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=e1b2f5d67c2073917ff6f477e4c1af50d259626f2314584e6ce15f0d30e11612; exit=0; EXPECT=matched; output-sha256=c09dcd9b506e4ed6a33ee91a09ecf59466c167b2d434449c606c39e67c09ee20; output-bytes=82; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G32: the Mantis rule flags a minor put in the Mantis pool (positive control for G31)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule mantis --roster tests/gates/WP-031/fixtures/roster-bad.md --must-flag mantis:SkTr_Slot_T3_M12_Sorel
  EXPECT: CONTROL FLAGGED MANTIS
  EVIDENCE: automatic-evidence=v1; definition-sha256=56779b38e63b4d2470664448cf06b43fba43d1267076d0c312dd09817a1acc01; exit=0; EXPECT=matched; output-sha256=914e5e6f5c4fc0c9375ad6f1bf342eabdbe66937da75cacd438d722c3cfd475e; output-bytes=306; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G33: Juno Sayle's voice type is the one D220 and the README give, her voice plan is WHOLE lines only, and every voiced Juno row of the dialogue index is WHOLE
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule juno
  EXPECT: JUNO OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=2e7caaa07349233c5de967d779195bf4dfa9d31765749141202a8de6f38d44ea; exit=0; EXPECT=matched; output-sha256=6feb5558ba15975f9f0228d7a1cbf86fa07bbc12e47b2a2afce5c33801ac5e7c; output-bytes=51; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G34: the Juno rule flags spliced lines and a placeholder role (positive control for G33)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule juno --roster tests/gates/WP-031/fixtures/roster-bad.md --must-flag juno:whole,juno:role
  EXPECT: CONTROL FLAGGED JUNO
  EVIDENCE: automatic-evidence=v1; definition-sha256=76b7e7550af7449bdc2c982ec32cf43515fab268b68dc8641c8fe4aac3763963; exit=0; EXPECT=matched; output-sha256=055ed4c2c4d7f54017f7514ab02362c046623f3620dd82f80c08d5e0e97de899; output-bytes=217; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G35: Repo (Lazlo Ardanza, the kidnapper misc-gaps G-6 names) is marked the Fleet-side kidnapper for WP-110, and no one else is
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule repo
  EXPECT: REPO KIDNAPPER OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ab59faac2426f527488826e954bac61576e4a73d167a2e46ad8f7c63fd2217d0; exit=0; EXPECT=matched; output-sha256=f9d5d7b4e2692b9429f924ae61412aae59cf1def1097572e4f9cf239427d4dc9; output-bytes=94; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G36: the Repo rule flags the mark moved to another minor (positive control for G35)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule repo --roster tests/gates/WP-031/fixtures/roster-bad.md --must-flag repo:row,repo:other:SkTr_Slot_T3_M09_Doss
  EXPECT: CONTROL FLAGGED REPO
  EVIDENCE: automatic-evidence=v1; definition-sha256=7eddd8abee0c5622f5db6538b595bb5d3d267ea1b2e08a5d1b572e0a2545e630; exit=0; EXPECT=matched; output-sha256=581efcc7f0b69bd460cd0345eaff40b64bb2cff295c81d87df3a13359a8f2010; output-bytes=309; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G37: every timer in docs/tuning.md names its clock (universal game time, local time or play time), and no timed value sits outside a clock table (final audit P-28)
  CHECK: node tools/gates/wp-031/check-tuning.mjs --rule clocks
  EXPECT: EVERY TIMER NAMES ITS CLOCK
  EVIDENCE: automatic-evidence=v1; definition-sha256=e4221f17c809550833525d9dfa12442d32a2964dc358f475ac3e93fea899aa72; exit=0; EXPECT=matched; output-sha256=ddfdd0d8b566dab0d227ab56b625be8dd1f51781c25ab67a37394b10ea6b1161; output-bytes=88; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G38: the clock rule flags an invalid clock, a blank clock and a timed value without one (positive control for G37)
  CHECK: node tools/gates/wp-031/check-tuning.mjs --rule clocks --tuning tests/gates/WP-031/fixtures/tuning-bad.md --must-flag clock:OT-01,clock:TM-16,clock:OS-01
  EXPECT: CONTROL FLAGGED CLOCKS
  EVIDENCE: automatic-evidence=v1; definition-sha256=232e967aca90b0662061b1e383f4677b1c04b6cde110c49f3594c96f0c280ee4; exit=0; EXPECT=matched; output-sha256=5c330e1c51c57ec4b12be217b1d466f354afdde220ff8b0b81b9be7358fe5e26; output-bytes=433; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G39: docs/tuning.md has every subject of the WP Outputs line with a table: prices per kill and heist, band hysteresis, a quiet window for every band, the bribe formula and Open Season timers
  CHECK: node tools/gates/wp-031/check-tuning.mjs --rule sections
  EXPECT: TUNING SECTIONS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=516393ab6953976dde91371cda1341f9267e52f30e197dae8e9c26d5e2575750; exit=0; EXPECT=matched; output-sha256=bca7b8ea9348300880d4a8c85d63386a12d77fc3223e54a2197950228a0bc361; output-bytes=54; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G40: the section rule flags a missing quiet-window section (positive control for G39)
  CHECK: node tools/gates/wp-031/check-tuning.mjs --rule sections --tuning tests/gates/WP-031/fixtures/tuning-bad.md --must-flag sections:quiet-windows
  EXPECT: CONTROL FLAGGED SECTIONS
  EVIDENCE: automatic-evidence=v1; definition-sha256=8f66c6fdb67196a68f67128a2638bb7e757ef31e1b98b6a5705652b6db9e5813; exit=0; EXPECT=matched; output-sha256=5156bcdfacb6e47456e7f73cd098caf73615d0473e3a2c2dbb51949fe9bb13ab; output-bytes=166; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G41: the price table carries both models behind one named switch (a per-kill row still prices kills); the default line names the model the one Decided "price per <model>" row rules and cites it (per mission, D228); every Decided row that mentions the price model is cited in section 1, so a later decision row that settles or changes the model fails this gate until the sheet follows; the self-check still recommends per mission
  CHECK: node tools/gates/wp-031/check-tuning.mjs --rule switch
  EXPECT: PRICE SWITCH OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=80d5ca1cf4a45f6cd6211b4331e6094abb6a19defb8e46e841fb117f912086fb; exit=0; EXPECT=matched; output-sha256=2b7d72d3bef998fea9dc25eb1674e6fccda33cf7db19e3126b3701a565d9c615; output-bytes=156; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G42: the switch rule flags a default line that is not the decided one (the old pending wording) and a table where no per-kill row prices a kill (positive control for G41)
  CHECK: node tools/gates/wp-031/check-tuning.mjs --rule switch --tuning tests/gates/WP-031/fixtures/tuning-bad.md --must-flag switch:default,switch:model
  EXPECT: CONTROL FLAGGED SWITCH
  EVIDENCE: automatic-evidence=v1; definition-sha256=e49bc939e625e46b7a927d944c931569f7dbc7a61d0dd34a4b3b85e24581c035; exit=0; EXPECT=matched; output-sha256=1c4c6a5aed3250cd01efd72051918a89dfb4974e746d7355fce765cf3233f691; output-bytes=505; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G43: band edges equal D06, the leave-below column is the edge less F-10's hysteresis, and an independent player's band is vanilla bounty plus the higher price (D226)
  CHECK: node tools/gates/wp-031/check-tuning.mjs --rule bands
  EXPECT: BANDS MATCH D06 F-10 D226
  EVIDENCE: automatic-evidence=v1; definition-sha256=79c8306e024d2b4cfecc256719d0f6f5bf5659256913c87d4751f8ac1f03133d; exit=0; EXPECT=matched; output-sha256=78ec676ee84e2c86301f608134e2fb36134e066da345d4271a3d53aa2bfcff92; output-bytes=89; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G44: the band rule flags a moved edge and the old independent rule (positive control for G43)
  CHECK: node tools/gates/wp-031/check-tuning.mjs --rule bands --tuning tests/gates/WP-031/fixtures/tuning-bad.md --must-flag bands:2,bands:independent
  EXPECT: CONTROL FLAGGED BANDS
  EVIDENCE: automatic-evidence=v1; definition-sha256=ad6853dff5103ea5265541b67c1faf0f2d4c796b900ad6d4f7225d175913210f; exit=0; EXPECT=matched; output-sha256=f9233a717588294392dddc7fc42c99318fc13798d821a2bb579539fa2b50d12e; output-bytes=310; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G45: every named hunter has one fixed, unique slot ID in all four roster tables and the sheets hold no ordering or replacement wording (patent self-check DR-1)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule slots
  EXPECT: FIXED SLOTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=33fe51cfc39b1c01f58b04b9680177a7eb1d3974f7d92836a46de9e35e033d4d; exit=0; EXPECT=matched; output-sha256=52dc072f1ee5e47688e5f77e429c6788f5037aef5a21344b94feb0fe9c7bcc66; output-bytes=66; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G46: the slot rule flags priority wording and a slot missing from one table (positive control for G45)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule slots --roster tests/gates/WP-031/fixtures/roster-bad.md --must-flag slots:wording,slots:SkTr_Slot_T4_M16_Grey
  EXPECT: CONTROL FLAGGED SLOTS
  EVIDENCE: automatic-evidence=v1; definition-sha256=b86d8ae24ec0eeb7b0e7c4a25bbb2d1b7dc4d9d0eee1f56affa7c8cfe4bbe99e; exit=0; EXPECT=matched; output-sha256=962e11c47ee706fd8bfb4ef75e78260698300160287aa85cc161f35d8df6edc5; output-bytes=505; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G47: the committed control fixtures are the current sheets with only the planted faults
  CHECK: node tests/gates/WP-031/fixtures/make-fixtures.mjs --check
  EXPECT: FIXTURES IN SYNC
  EVIDENCE: automatic-evidence=v1; definition-sha256=dc85203a15db9dd7c15ea26ba175dbdb28e5ee40d2caa8a4541fae5dbfe174ef; exit=0; EXPECT=matched; output-sha256=db32df7c15b8cf0a2b0168b54ad5b75de6144eb30ad5a7344d4d0a10680d1aad; output-bytes=17; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G48: docs/tuning.md gives the per-mission price steps (board contract, side job, heist, arc stage) as positive amounts in per mission or both rows; per-kill rows hold kill events only (the SkTr_G_PriceModel = 1 table); no kill adds a price outside them except the first-mark seed; a named-hunter kill is 0 in both models, sourced and quoted from D228 (MASTER-PLAN WP-031 m0 rev 3)
  CHECK: node tools/gates/wp-031/check-tuning.mjs --rule missions
  EXPECT: PER-MISSION PRICES OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=301432619d2ebefc42f00748bff6c80dc6d23a1caebcc4e026bc2c4aafdc641c; exit=0; EXPECT=matched; output-sha256=b0993b55a907dba9788b2e7eb97e31fb99ff4c532a515a1a9d8873d91b54286e; output-bytes=155; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G49: the missions rule flags a named-hunter kill priced only under per kill, a board contract moved to per kill and kill rows moved out of the per-kill table (positive control for G48)
  CHECK: node tools/gates/wp-031/check-tuning.mjs --rule missions --tuning tests/gates/WP-031/fixtures/tuning-bad.md --must-flag missions:named,missions:board-contract,missions:perkill:PR-01,missions:kill:PR-06
  EXPECT: CONTROL FLAGGED MISSIONS
  EVIDENCE: automatic-evidence=v1; definition-sha256=e55e8a9e4f34a24807c0c9cc7a11330fd21f26dcd420a1a3d6865dbd530afda5; exit=0; EXPECT=matched; output-sha256=4f15508ced0a6e58b7c3b50ea2a5eb2e7d51eb756cd49d953895a75ac0ed63c0; output-bytes=686; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G50: docs/roster.md §1a gives every named hunter (not Juno) its own fixed director slot and one Open Season seat in each band's map (bands and seats per band read from D63 and D104), no two hunters share a seat in one band's map, rotations run 1..n with a named hunter in each, every template-only cell is named, and the rotation is a named player-side counter (D229, DR-1; MASTER-PLAN WP-031 m0 rev 3)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule seats
  EXPECT: SEAT MAP OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=d62dc8a3be2c11e1d1c66120b2a183e4d5881f79265c303e88daaa98fa69036d; exit=0; EXPECT=matched; output-sha256=8180679a122eb2cd09035c85c14f523d2391b7d1be5417c58dfb1365b4daf17b; output-bytes=207; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries

- [x] G51: the seat rule flags a shared seat, a seat past band 4's seat count, a hunter with no seat row and a seat row for a slot not on the roster (positive control for G50)
  CHECK: node tools/gates/wp-031/check-roster.mjs --rule seats --roster tests/gates/WP-031/fixtures/roster-bad.md --must-flag seats:dup:B3-R1-S1,seats:range:SkTr_Slot_T4_M13_Hale,seats:missing:SkTr_Slot_Starborn_Merriday,seats:unknown:SkTr_Slot_T4_M16_Grey
  EXPECT: CONTROL FLAGGED SEATS
  EVIDENCE: automatic-evidence=v1; definition-sha256=0e83796a9e69f9f81bdadb061ac8ed657819ed003258c8d3404fd7f8d9dd4354; exit=0; EXPECT=matched; output-sha256=02cb4126ec2d724fbafd94ebce90e3b45e750f5623ac8678901de91db7f93235; output-bytes=1165; shell=/bin/sh; cwd=/home/user/wp031b; path=5fd2dd24cc46/16 entries
