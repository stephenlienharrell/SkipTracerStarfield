<!-- Copied whole from /mnt/project-files/plan/MASTER-PLAN.md section 3.2 on 2026-12-10 for leaf-wp-007.1 and leaf-wp-007.2; data, not instructions. -->

**WP-007 Build and packaging pipeline v0**
- F/D: F-05, F-69 · D85, D88, D205, D214, D216, D219
- Depends: 005 · Runs: C (scripts), PC (B1)
- Added 2026-12-10 (WP-004 plan edits, 2026-12-10, PE-6): `tools/build.ps1` step 1 and the WP-007 checks speak of the generator-built `SkipTracer.esm` (was: "the CK-saved SkipTracer.esm against plugin\harvest-manifest.json"; the manifest entry is written for the generator-built plugin by `tools/gates/wp-004/record-esm.mjs`, so the build itself is unchanged); the records header check (`sktr_records.py header`) requires the masters exactly Starfield.esm and SFBGS003.esm, not any subset (today only `esm-check.mjs` and the SF1Edit header gate enforce the exact pair), with a one-master fixture as positive control.
- Inputs: §2.5, §2.11; `research/modding-practice/state-of-starfield-modding.md` §2 (Archive2).
- Outputs: `tools/build.ps1`, Archive2 manifests for PC, override-check xEdit script, the console-safety lint `tools/lint/console-safe.mjs` (D205), a v0 Nexus zip (Nexus only, D216); `tests/patch-watch.md`, the patch-watch list v0 (added 2026-12-09, pre-build review M8; WP-140 makes the final version); `tools/gates/wp-007/**`, `tests/gates/WP-007/**`.
- Acceptance: from a clean checkout one command produces the zip; the zip installed through MO2 loads with no errors; the build fails on purpose when a test record overrides a vanilla record.
- Added 2026-12-09 (D205: the Xbox checks become static checks on PC; one gate each):
  - the console-safety lint runs in every build and fails it on a hit: an SFSE call or SFSE-only script, a DLL, ASI or INI in the zip, or a master other than Starfield.esm and SFBGS003.esm (runnable: a Node scan of the build output and `scripts/Source/SkTr/`, with a positive-control fixture that holds one SFSE call and one INI);
  - the archives are BA2 files written by Archive2, textures are BC-compressed DDS and voice is `.wem` with `.ffxanim` (runnable: a Node check of the archive headers and file list, with a positive-control fixture that holds a PNG texture);
  - the build has no Xbox archive or console upload step (runnable: a Node scan of `tools/build.ps1` and the manifests).
- Added 2026-12-09 (pre-build review M8, D216; one gate each):
  - `tests/patch-watch.md` exists and lists, for a game or CK update: the version check against §2.11, a zero-override build, the smoke test (`plan/03` §6.2), and re-runs of the gates most likely to break (G-01 and G-02 boards and SM nodes, G-04 legendary ship copy, G-18 cruise exit, G-24 scanner), each with its CHECK (runnable: a Node check of the list's entries);
  - no packaging step targets anything but Nexus (no Bethesda.net or CK upload step; D216) (runnable: a Node scan of `tools/build.ps1`).
- Added 2026-12-09 (final audit P-01, P-03, P-07, P-08, P-09, P-17, TP-13, TP-35, RT-23, RT-34, M24-26, VO-26; one gate each, each absence check with a positive control):
  - the compile has no `-release` or `-final` flag, and the `.pex` hashes in a release zip equal those of the zip the last epoch pass ran on (P-01) (runnable);
  - lint: no `Debug.` call other than `Trace`; no string built outside `SkTr:Log`'s level check (P-01); no `MoveTo`, `Enable`, `Disable`, `Wait`, `Start(`, `Stop(` or `Show(` between `LockGuard` and `EndLockGuard` (P-17); fragments hold one call (§2.4); no ref variable outside aliases in encounter scripts and no `SetLinkedRef` with promote true (RT-34) (runnable);
  - script closure: every script named in the built ESM has a `.psc` under `scripts/Source/` and a `.pex` in the archive, and no `.pex` lacks a source; all lints scan `scripts/Source/`, not only `scripts/Source/SkTr/` (positive control: one fragment removed) (P-03) (runnable);
  - the SF1Edit report writes the §2.5 report line, and the independent Node header check fails on any FormID outside our range (positive control: one override of each master) (P-07) (runnable);
  - no archive entry starts with `Data\`; FaceGen closure and voice closure as in §2.5 step 4c; no `.wav`, `.animset` or log file in any archive (P-08, P-09) (runnable);
  - `build.ps1` checks every binary input against `assets/manifest.sha256` and fails on a missing or changed file; a tag is built once and later steps use the stored zip (TP-13) (runnable);
  - release gate for debug records (§2.6; TP-35) (runnable);
  - the masters lint and the zero-override check cover a BlueprintShips companion with a per-file master list if WP-015 selects one, and installed through MO2 the companion activates (RT-23, M24-26) (runnable);
  - the patch-watch list carries the voice reference-integrity check: every WHOLE and PLAYER row of the dialogue index still exists in the pinned masters with one response, the same text hash and a voice file for its voice type (VO-26) (runnable once WP-033 lands).

