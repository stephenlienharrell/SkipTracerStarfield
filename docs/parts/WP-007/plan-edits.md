# WP-007 proposed plan edits (for the orchestrator; plan/ is not edited by builders)

Written by leaf-wp-007.1 (cloud, 2026-12-10). Each proposal names the plan text it changes, the finding and the
change.

## P7-1 MASTER-PLAN section 2.5 step 4: the archive layout lives in the repo

Finding: the draft build read the archive names, formats, compression and folders from bor's config (keys `archives`,
`voiceArchive`), so the layout of a build depended on a file outside git. Change: "Archive2 packs the staged folders
per `packaging/archive2-manifest.json` (versioned with the code: plugins with their exact masters, medium masters,
archives with format, BA2 type, compression and folders, the voice archive, the FaceGen and voice closure rules)".
`build.ps1` ignores the two old config keys with a note.

## P7-2 MASTER-PLAN section 2.5 step 1 and the WP-007 block (PE-6): generator ESM by default

Finding: the build takes `SkipTracer.esm` from the records generator (frozen lock) by default (`esmFrom generator`);
`esmFrom folder` with an explicit `harvestManifest` is kept for deliberate test builds (the override build of
leaf-wp-007.2). Change: section 2.5 step 1 reads "builds SkipTracer.esm with the records generator from plugin/records
(frozen lock) and checks its hash against plugin/harvest-manifest.json". PE-6's exact-masters rule is done:
`tools/records/records.config.json` has `"mastersExact": true` and `sktr_records.py header`/`convert` refuse any other
master list (E_MASTERS_EXACT).

## P7-3 MASTER-PLAN section 2.6 and section 2.5: name of the release gate step

Finding: `build.ps1` must not hold the word of the refused compiler flag in a step label or script name (the static
refusal scan cannot tell them apart). Change: section 2.6's "release gate for debug records" is run by
`tools/build/debug-gate.mjs` and logged as "debug records gate"; the plan's wording may stay, but references to a
`release-gate.mjs` script become `debug-gate.mjs`.

## P7-4 WP-007 block, P-01 clause: compare `.pex` hashes between zips

Finding: a `.pex` is not reproducible across compiles [INFERRED]; the clause "the .pex hashes in a release zip equal
those of the zip the last epoch pass ran on" is met by comparing the `<plugin>-<version>-pex.sha256` lists the build
writes for each zip (`tools/build/pex-compare.mjs`), never by recompiling. Change: add "(lists written by the build of
each zip; tools/build/pex-compare.mjs)" to the clause.

## P7-5 plan/03 section 6.6: template and smoke session of the packed-clean install

Finding: plan/03 section 6.6 says "Recreate SkTr-fresh from its template" without naming the template, and the smoke
test needs a home ship (a coc start has none, WP-005). Change: "Recreate SkTr-fresh from SkTr-vanilla
(`tests/gates/WP-007/bor/wp007_fresh.py profile`: lists and settings.ini copied, StarfieldCustom.ini written with the
three [Papyrus] lines, refused if the template enables a dev mod or a SkipTracer plugin or if overwrite is not empty)";
step 3's smoke session for WP-007 is one coc session with the WP-005 harness (mod `SkTr-Harness005` on for that
session only) that gives the home ship and quits the game; WP-037's E<n>-F00 keeps the full smoke test.

## P7-6 WP-007 block, VO-26 clause and tests/patch-watch.md row PW-VO26: runnable now

Finding: WP-033's index has landed (`docs/dialogue-index.csv`, 392 WHOLE and PLAYER rows, 335 distinct INFOs).
WP-007 adds the read-only SF1Edit export `tools/xedit/SkTr_InfoExport.pas` (generated from the index by
`tools/build/make-info-export.mjs`), `tools/build/ba2-list.mjs` for the voice listing and
`tools/build/voice-integrity.mjs` with a baseline of text hashes. Change: the clause loses "(runnable once WP-033
lands)"; the PW-VO26 row's owner is WP-007 (check and export) with WP-033 (index), runnable from WP-007 Done; the WP-114
export is no longer needed for this row.

## P7-7 docs/parts/WP-004/xedit-api.md (WP-004's file): stale MasterCount row

Finding: its `MasterCount` row says "also the master index own records carry", the rule proven wrong on bor
(own records carry the number of FULL masters, 01; superseded by FID: Starfield counts masters per style
and the shipped .esm now writes own records as FD + the number of medium masters, FD01, docs/parts/FID/research.md). WP-007 fixed the same statement in the comments of
`SkTr_DumpRecords.pas`, `SkTr_HeaderGate.pas` and `tools/pc/xedit/SkTr_Report.pas` (comment-only, gate G28). Change:
the row reads as FID left it (MasterCount is the count of all masters; own records of a medium plugin are FD +
the number of medium masters, FixedFormID gives the canonical form). Its data-shape assumption 4 ("A record whose own master index is MasterCount ... is ours")
changes the same way.

## P7-8 MASTER-PLAN section 2.5 step 6: test tags on bor

Finding: the tag-once rule makes every tag name single-use; WP-007's bor run needs a real tag build to prove the zip
step, the stored-zip install and the second-build refusal. Change: "WP-007's bor run builds a local test tag
`wp007-build-test-1` (never pushed); `m0-build-1` and later release tags are made by the orchestrator only".

## P7-9 MASTER-PLAN section 2.5 step 4c: Archive2 command log and read-back

Finding: the build now reads every BA2 back (`tools/build/ba2-verify.mjs`: header type and the name table equal to the
staged files) and keeps each archive's file list as `<archive>.ba2.files.txt`; every Archive2 command line goes to
`logs/archive2-commands.txt`. Change: add "each archive is read back and its file list kept" to step 4.
