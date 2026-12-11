# Handbook notes from WP-007 (build and packaging pipeline v0, patch-watch list v0)

For the orchestrator to merge into `general/bethesda-modding-handbook.md`. General lessons only (no story, no
personal paths). Evidence: PROVEN (run and seen), READ (read in source or docs), REPORTED (others' finding),
INFERRED (reasoned, not yet run). The cloud leaf (leaf-wp-007.1, 2026-12-10) ran nothing on Windows; bor items are
PROVEN only where they cite a bor run.

## Handbook notes

- A Windows build script for a Bethesda mod can be tested end to end on Linux: run it under PowerShell 7 against a
  scratch git clone, with small fake programs standing in for PapyrusCompiler, Archive2 and the records generator
  (each logs its arguments and writes plausible output), and the real Node checks. Plant one fault per run (an
  override record, a PNG texture, a `-release` flag, a missing source) and assert the documented exit code. Keep the
  script PowerShell 5.1 syntax so the same file runs on the Windows box. [PROVEN: leaf-wp-007.1 G3/G4, 12 planted
  faults]
- The header check of a records generator must require the exact master list, not "a subset of the allowed masters":
  a plugin that lost one master passes a subset rule, and every FormID of records that pointed into the lost master
  is then read against the wrong file. Keep the rule configurable per config so a test harness plugin with fewer
  masters still passes. [PROVEN: tools/records tests, PE-6]
- In a medium-master plugin with masters `Starfield.esm` (full) and `SFBGS003.esm` (medium), masters are counted per
  style: own records are FD + the number of medium masters (FD01xxxx), as the CK writes; the 01xxxxxx the old
  flag-only convert wrote loads but is an SF1Edit HITME. A check built on "own index = MasterCount" (02) flags every
  own record. [READ: xEdit and Mutagen sources; PROVEN on bor for the CK's FD01, docs/parts/FID/research.md]
- SF1Edit's script function `FormID(e)` gave the load-order FormID (top byte = load slot) on bor, not the
  file-relative one; compare object IDs (`FormID and $FFFFFF`) or use `IsMaster` for "own record", never the top
  byte. [REPORTED: WP-004 bor run X3]
- Starfield plays a dialogue line's voice from `sound\voice\<plugin>\<voice type>\<WEM File number as 8 hex>.wem`,
  not from a file named after the INFO FormID. A check that vanilla lines a mod reuses still have voice files must
  read each response's WEM File value and look for that name in the game's voice archives. [REPORTED: WP-002 FH-8,
  PROVEN there by removing names one by one]
- To list the files of a BA2 archive, read only its 24-byte header and the name table (offset at byte 16); never load
  a multi-gigabyte voice archive into memory. Keep only the lines a check uses when you commit evidence.
  [READ: BA2 format; PROVEN on synthetic archives here, bor confirms on the game's archives (B2)]
- Dialogue transcripts and the game's records differ in punctuation and case ("Good, now ..." vs "Good. Now ...").
  When you check that a reused vanilla line is unchanged after a game patch, hash a normalised text (letters and
  digits, lower case, single spaces) and keep the hashes of the first run as the baseline. [PROVEN: two rows of the
  project's dialogue index name one INFO with those two spellings]
- A `.pex` file is not a reproducible build artifact to compare across compiles [INFERRED: the compiled file carries
  compile-time data]; to prove "the scripts in the release are the ones we tested", hash the `.pex` files inside the
  zip that was tested and compare those lists between zips, never between two compiles. [INFERRED]
- cmd.exe expands `%ERRORLEVEL%` when it reads a line, so `cmd > log 2>&1 & echo EXIT=%ERRORLEVEL% >> log` records
  the exit code of the command before it. Capture output and exit code with a small wrapper (here a Node script that
  writes the output and a last `EXIT=<code>` line) or put the echo on its own line. [READ: cmd.exe variable
  expansion rules; INFERRED for the wrapper until the bor run]
- A packed-clean install test needs a profile that starts from a known template every time: copy the template's
  lists and settings, write the INI fresh, refuse when the template enables a dev mod or the mod's own plugin, refuse
  when the mod manager's overwrite folder is not empty, and refuse when the installed mod holds loose scripts (they
  would hide a broken archive). [INFERRED: leaf-wp-007.1 unit tests; bor B12/B13 prove it]
- Never put the word "release" into a build step name or a script name of a build that must refuse the `-release`
  compiler flag: a static scan for the refused flag cannot tell a label from an argument. Name the step for what it
  checks ("debug records gate"). [PROVEN: leaf-wp-007.1, the scan flagged the old step label]
