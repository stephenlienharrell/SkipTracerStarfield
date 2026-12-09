# Gates: leaf-wp-039.1 title clash check and filename freeze (cloud)

OWNS: docs/title-check.md, docs/parts/WP-039/**, tools/gates/wp-039/**, tests/gates/WP-039/**

Scope: docs/title-check.md records Claude's own search-level clash check of "Skip Tracer: Settled Systems" (D131; no attorney, D211; not legal advice) source by source with query, date, result and a plain risk verdict; the filename `SkipTracer.esm` is frozen through the freeze text for docs/toolchain.md and the sentence for MASTER-PLAN §2.3 (both under docs/parts/WP-039/, applied by the orchestrator); a Node gate keeps every place that names the plugin file on the same name, tools/build.ps1 included once WP-007 creates it; Stephen's OK is a manual gate.

WP-039 block (MASTER-PLAN, copied whole):
**WP-039 Title clash check and filename freeze** *(added 2026-12-09 by the final audit, P-05, M24-35, TP-14, VO-23; split from WP-138)*
- F/D: F-70, F-01 · D131, D24, D211, D216
- Depends: 028 · Runs: C (Claude's check), S (Stephen's OK) · due before WP-046's first FaceGen export and before WP-023 names voice files
- Inputs: §2.3; the WP-138 text as it stood before the split.
- Outputs: `docs/title-check.md`; the filename freeze recorded in §2.3 and `docs/toolchain.md`; `tools/gates/wp-039/**`, `tests/gates/WP-039/**`.
- Acceptance (one gate each): the title "Skip Tracer: Settled Systems" (D131) is checked by Claude for clashes (no attorney, D211): a search of public trademark records and of game and mod titles, incl. the old SKIPTRACERS mark and Nexus Starfield mod 3617, checked by hand, with the result and its date in `docs/title-check.md` (runnable: a Node check that the file names each source and a date); Stephen's OK is recorded (manual: his quoted words); the filename `SkipTracer.esm` is frozen from this WP on: the voice folder, lip files, FaceGen paths and archive names are keyed on it (runnable: a Node check that §2.3, `docs/toolchain.md` and `tools/build.ps1` use the same filename). A later rename is a decision change with its own gate: re-export FaceGen, re-path voice, the full E8 regression.

Decision rows cited (all Decided): D131 title, prefix, plugin file, carried "never that word" rule; D24 patent rule; D211 no attorney; D216 Nexus only. Outputs to MASTER-PLAN §2.3 and docs/toolchain.md are shared files: this leaf writes docs/parts/WP-039/plan-2.3.md and docs/parts/WP-039/toolchain.md and the orchestrator applies them (§1.1 rule 4).

- [x] G0: this ledger states outcomes that can fail
  CHECK: node tools/unlazy/scripts/gate-lint.mjs .unlazy/m0/gates/leaf-wp-039.1.md
  EXPECT: LINT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=3f4c8761746d193470fba0bb0d5b06bcb050e3f4c469afa17094d382181c26d7; exit=0; EXPECT=matched; output-sha256=d7a7a1d64525d89f2f1b19da46dfe4c18b5a78ee9fe1fe10bf34a40b0f6f4932; output-bytes=176; shell=/bin/sh; cwd=/home/user/wp-039; path=5fd2dd24cc46/16 entries

- [x] G1: docs/title-check.md has one source row for every required source in tests/gates/WP-039/required-sources.txt (USPTO search, TSDR, the SKIPTRACERS serial 75866053, EUIPO, WIPO, Steam, itch.io, IGDB, MobyGames, Nexus Starfield incl. mod 3617, Bethesda Creations), each with a non-empty query, a real date not after the check date, a reach status, and a finding of at least 6 words; it has a check date line, a Verdict section with a risk level, the words "not legal advice", and a list of what could not be reached
  CHECK: node tools/gates/wp-039/check-title-doc.mjs --sources tests/gates/WP-039/required-sources.txt docs/title-check.md
  EXPECT: TITLE CHECK DOC OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=6d9bd56a25c95c93f77020028dd3779569d2139bd567cf086e3a79d766ea80c2; exit=0; EXPECT=matched; output-sha256=e7429976ce788a5e430a805751632c463ae98905345797a58cca3f83b2d4fdc8; output-bytes=47; shell=/bin/sh; cwd=/home/user/wp-039; path=5fd2dd24cc46/16 entries

- [x] G2: the same check flags a fixture that lacks the mod 3617 row, has a row with no date and has no verdict (positive control for G1)
  CHECK: node tools/gates/wp-039/check-title-doc.mjs --sources tests/gates/WP-039/required-sources.txt --must-flag --expect-flag "no '## Verdict' section" --expect-flag "Steam store search): Date" --expect-flag "'nexus-3617'" tests/gates/WP-039/fixtures/title-check-bad.md
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=94aabae6522c30b682832def496bb8317ac3a895f8801cde92ce4cb9f7c5d281; exit=0; EXPECT=matched; output-sha256=e19a7ab92c1b5ce797fde1dca67b4e17b1f8161bde67c3d3e06bbcb0c277c856; output-bytes=202; shell=/bin/sh; cwd=/home/user/wp-039; path=5fd2dd24cc46/16 entries

- [x] G3: the required-sources list covers every source the WP-039 acceptance and the builder brief name (trademark records incl. SKIPTRACERS, game titles, mod titles incl. Nexus 3617) and the D131 row in story/decisions.md still names SKIPTRACERS and mod 3617 as the loose ends this check closes
  CHECK: node tools/gates/wp-039/check-sources-list.mjs --project-files /mnt/project-files tests/gates/WP-039/required-sources.txt
  EXPECT: SOURCES LIST COVERS ACCEPTANCE
  EVIDENCE: automatic-evidence=v1; definition-sha256=a198e16ad207c10b494c8791648faada19666a3f4f7c20abc5b68e07b879ed0d; exit=0; EXPECT=matched; output-sha256=2347d0452d01dd45c1a932fe5b99910b1577524c4fa8f4b68e5ba6062e518c8d; output-bytes=150; shell=/bin/sh; cwd=/home/user/wp-039; path=5fd2dd24cc46/16 entries

- [x] G4: every place in the repo and in MASTER-PLAN §2.3 that names the plugin file names exactly SkipTracer.esm (no .esp/.esl, no other spelling, archives `SkipTracer - <part>.ba2`, voice folder `Sound\Voice\SkipTracer.esm\`), the two WP-039 freeze parts state it, docs/toolchain.md is checked as soon as it carries the freeze section, and tools/build.ps1 is checked as soon as it exists (until WP-007 the script prints that build.ps1 is absent, so the gate is partial for that file)
  CHECK: node tools/gates/wp-039/check-filename.mjs --project-files /mnt/project-files
  EXPECT: PLUGIN FILENAME CONSISTENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=6aa57fee0c06f3cb76eac2212504c77564b5c3208645760de80eb744a8705045; exit=0; EXPECT=matched; output-sha256=86594215e1f3adba6e390772950cc753ecc16d0401060d586839f0748b6ef211; output-bytes=592; shell=/bin/sh; cwd=/home/user/wp-039; path=5fd2dd24cc46/16 entries

- [x] G5: the filename check flags a fixture tree whose tools/build.ps1 names SkipTracer.esp and a wrong archive name and whose toolchain part names another plugin, each defect by name (positive control for G4, proves build.ps1 is read when present)
  CHECK: node tools/gates/wp-039/check-filename.mjs --root tests/gates/WP-039/fixtures/tree-bad --plan tests/gates/WP-039/fixtures/plan-2.3-good.md --must-flag --expect-flag "tools/build.ps1:2 names plugin 'SkipTracer.esp'" --expect-flag "tools/build.ps1:4 names archive 'SettledSystems - Main.ba2'" --expect-flag "docs/parts/WP-039/toolchain.md does not name SkipTracer.esm" --expect-flag "Skip_Tracer_SettledSystems.esm"
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=6843f15577011f804ee60a2bb6945070be4b14431e2f086152b89d38eda1791f; exit=0; EXPECT=matched; output-sha256=0cb3015512567ac9394f2af7822df138cccbe4cf4f5d513ce9c3f4d21a42118d; output-bytes=535; shell=/bin/sh; cwd=/home/user/wp-039; path=5fd2dd24cc46/16 entries

- [x] G6: the filename check passes a fixture tree with a correct tools/build.ps1 and a merged docs/toolchain.md freeze section and reports both as checked (control that the present-file branch really runs)
  CHECK: node tools/gates/wp-039/check-filename.mjs --root tests/gates/WP-039/fixtures/tree-good --plan tests/gates/WP-039/fixtures/plan-2.3-good.md --require-build --require-merged
  EXPECT: PLUGIN FILENAME CONSISTENT
  EVIDENCE: automatic-evidence=v1; definition-sha256=824b62d6b5e47b1b6904a2987e61b3ad09793f32b153b9f15d96a0994acb9684; exit=0; EXPECT=matched; output-sha256=461249a9b04dedbeb46b556421b92df24afc24042ef3aa131b1ee82aa94592a2; output-bytes=287; shell=/bin/sh; cwd=/home/user/wp-039; path=5fd2dd24cc46/16 entries

- [x] G7: the freeze parts docs/parts/WP-039/toolchain.md and docs/parts/WP-039/plan-2.3.md each state the frozen file SkipTracer.esm, that WP-039 froze it, the keyed paths (voice folder, lip files, FaceGen paths, archive names), and that a later rename is a decision change with its own gate (re-export FaceGen, re-path voice, the full E8 regression)
  CHECK: node tools/gates/wp-039/check-freeze-text.mjs docs/parts/WP-039/toolchain.md docs/parts/WP-039/plan-2.3.md
  EXPECT: FREEZE TEXT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=867f575bb634d38f90354b46241d118d0d10c116c9bb0b79dde6c77cdaf4f34d; exit=0; EXPECT=matched; output-sha256=e7f9b6a02abdd0f02be6dcdbc84a85f400225f843ce324b655b175cef1de7973; output-bytes=15; shell=/bin/sh; cwd=/home/user/wp-039; path=5fd2dd24cc46/16 entries

- [x] G8: the freeze-text check flags a fixture that omits the lip files and the rename clause (positive control for G7)
  CHECK: node tools/gates/wp-039/check-freeze-text.mjs --must-flag --expect-flag "the lip files" --expect-flag "rename is a decision change" --expect-flag "full E8 regression" tests/gates/WP-039/fixtures/freeze-bad.md
  EXPECT: CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=31adf0be464eba42512680bf02d8ed06544ddf454ae07d96d58477ba67e77851; exit=0; EXPECT=matched; output-sha256=6a2e8ffca36693b1800f353183809bb7c4ece7d80b6e5fefaa20f0b876314dfa; output-bytes=450; shell=/bin/sh; cwd=/home/user/wp-039; path=5fd2dd24cc46/16 entries

- [x] G9: no file this leaf owns spells the banned word (D131, carried from D23), with a built-in positive control that the scanner flags it
  CHECK: node tools/gates/wp-039/check-banned-word.mjs
  EXPECT: BANNED WORD CLEAN AND CONTROL FLAGGED
  EVIDENCE: automatic-evidence=v1; definition-sha256=4d0f17c182423cb5470b67133e820d2df32b1415e4a3306370c030f85301bd9f; exit=0; EXPECT=matched; output-sha256=9c0366b12f410aeeed33de02b43215d8451e29114f0910b4ac635ad359dfe797; output-bytes=61; shell=/bin/sh; cwd=/home/user/wp-039; path=5fd2dd24cc46/16 entries

- [ ] G10: Stephen's OK on the title and the frozen filename is recorded (reviewer: orchestrator; evidence: Stephen's quoted words with date, entered in docs/title-check.md "Stephen's OK" and docs/approvals.md by the orchestrator)
  EVIDENCE: pending: awaiting Stephen's OK (the orchestrator shows him the summary from the leaf report and records his quoted words)
