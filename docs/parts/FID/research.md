# FID: how a medium Starfield plugin encodes its own FormIDs inside the file

Cloud builder, 2026-12-11, branch `fid-medium-encoding`. Evidence levels: **PROVEN** (run on bor, evidence in the
repo), **READ** (read in a named source at a named revision), **REPORTED** (someone else says so), **INFERRED**
(follows from the above, not tested). Source checkouts used: xEdit `TES5Edit/TES5Edit` at f18e880 (2026-12-09),
Mutagen `Mutagen-Modding/Mutagen` tag 0.54.4 (0188012c, the version the generator pins), esplugin
`Ortham/esplugin` at 407b3e3 (2026-12-06).

## Decision

The shipped `SkipTracer.esm` (flags 0x401; masters Starfield.esm [full], SFBGS003.esm [medium]) stores its own
records as **FD 01 xxxx**: FD, then its own medium index = the number of medium masters (1), then the 4-hex object
ID. A Starfield.esm reference stays `00xxxxxx`; a SFBGS003.esm reference stays `FD00xxxx`. Any other form is invalid.

How: the generator keeps writing the work file `SkipTracer.esp` (a full plugin: own records `01xxxxxx`, which is
right for a full plugin, and the file CK sessions of WP-006 open), then a new C# command `SkTrRecords esm` has
**Mutagen itself** read the `.esp` and write it again as the medium `.esm`, re-encoding every FormID (record headers,
FormID group labels, every FormID field). Mutagen 0.54.4 encodes this way only for plugins in a hard-coded list, so
the command adds our plugin to that list first (`tools/records/SkTrRecords/MediumEncoding.cs`, reflection on
`SeparatedMasterPackage._starfieldMasters`, guarded: if the field is gone the write fails with E_MUTAGEN_MEDIUM).
No byte patching. `recordslib/esp.py check_reencode` then proves, byte by byte, that only the flags and own FormIDs
changed, and that no own FormID was left in the `01` form. The flag-only convert stays only for a work file with no
records (it refuses any other: E_CONVERT_RECORDS).

Why not write the `.esm` straight from the plan: it would need the plan re-keyed to `SkipTracer.esm` and would not
cover a CK-authored work file (navmesh, WP-006). The read-and-rewrite also works on a CK `.esp`, provided Mutagen
round-trips every record type in it (the byte check fails loudly if it does not).

## Findings

### F1. SF1Edit's rule: masters are counted per style; own records use the plugin's own style (READ)

- Only Starfield (`gmSF1`) has the capability `gcComplexFileFileID`:
  [wbInterface.pas L6955-6956](https://github.com/TES5Edit/TES5Edit/blob/f18e880eb062a825b3d7679a517a8bae54e8c01e/Core/wbInterface.pas#L6955-L6956).
- The file's own FileID: `mtMedium: CreateMedium(GetMediumMasterCount)`, `mtFull: CreateFull(GetFullMasterCount)`:
  `TwbFile.GetFileFileID`, [wbImplementation.pas L10438-10451](https://github.com/TES5Edit/TES5Edit/blob/f18e880eb062a825b3d7679a517a8bae54e8c01e/Core/wbImplementation.pas#L10438-L10451).
- A medium FileID is written as `($FD shl 24) or (MediumSlot shl 16)`: `TwbFileID.ToCardinal`,
  [wbInterface.pas L27824](https://github.com/TES5Edit/TES5Edit/blob/f18e880eb062a825b3d7679a517a8bae54e8c01e/Core/wbInterface.pas#L27824).
- A master's FileID in a file: the master's index among the masters **of its own style**
  (`TryLoadOrderFileIDtoFileFileID`, [L11605ff](https://github.com/TES5Edit/TES5Edit/blob/f18e880eb062a825b3d7679a517a8bae54e8c01e/Core/wbImplementation.pas#L11605);
  `GetMasterFileFileID`, L10462ff). So with Starfield.esm + SFBGS003.esm: Starfield.esm = 00, SFBGS003.esm = FD00,
  the plugin itself = FD01.
- "New record" (own) = full index >= full master count, or medium index >= medium master count:
  `TwbFile.IsNewRecord`, [L11584-11597](https://github.com/TES5Edit/TES5Edit/blob/f18e880eb062a825b3d7679a517a8bae54e8c01e/Core/wbImplementation.pas#L11584-L11597).
  `ComputeFixedFormID` ([L17752-17791](https://github.com/TES5Edit/TES5Edit/blob/f18e880eb062a825b3d7679a517a8bae54e8c01e/Core/wbImplementation.pas#L17752-L17791))
  replaces any such FileID with the file's own FileID. That is why SF1Edit reads `01000819` as our own record.
- The warning: `if FormID <> FixedFormID then 'Warning: internal file FormID is a HITME: ... (should be ...)'`,
  [L19718](https://github.com/TES5Edit/TES5Edit/blob/f18e880eb062a825b3d7679a517a8bae54e8c01e/Core/wbImplementation.pas#L19718).
  With the old file: stored `01000819`, fixed `FD010819`, exactly the bor message (tests/gates/WP-007/evidence on
  branch wp-007-build, build-tag.txt and xedit-override-run.txt).
- The scripting API exposes both: `FormID` and `FixedFormID`
  (xEdit/JvI/xejviScriptAdapterRecord.pas L515-516). The SF1Edit report scripts now count HITME as
  `FormID(e) <> FixedFormID(e)`, the same test as the warning.

### F2. The Creation Kit writes FD01 when it saves a medium .esm (PROVEN on bor)

FH-3 mode A (tests/gates/WP-002/evidence/fh/raw/fh03-plugdump.txt, fh03-sf1edit.txt): the CK loaded the converted
`.esm` whose records were `01000800`/`01000807` and saved them as `FD010800`/`FD010807` (file form); SF1Edit shows
file FormID FD010800, load-order FormID FD020800. (Its brand-new records went to `FD004429`, a CK mode-A defect,
not followed.) Mode B (our flag-only convert) kept `01000800`.

### F3. Mutagen 0.54.4 writes FD-own only for a hard-coded list of plugins (READ)

- `SeparatedMasterPackage.Separate` puts the plugin being written into the list of its own style **only if** it is
  in `_starfieldMasters` ("// Hack until this is better understood": OldMars, Constellation, SFBGS003/004/006/007/
  008/00D/047/050); otherwise into the full list:
  [SeparatedMasterPackage.cs L35-47, L230-237](https://github.com/Mutagen-Modding/Mutagen/blob/0.54.4/Mutagen.Bethesda.Core/Plugins/Masters/SeparatedMasterPackage.cs#L35-L47).
  Unchanged on Mutagen's default branch at the time of reading. So a medium-flagged write of `SkipTracer.esm` puts own
  records at full index 1 = `01xxxxxx`. This is the root of the HITME warnings, not the flag-only convert alone.
- Masters are counted per style the same way as xEdit (`FillLookup` per list), `FormID.Factory(Medium, index, id)`
  = `0xFD000000 + index<<16 + (id & 0xFFFF)` ([FormID.cs L167-199](https://github.com/Mutagen-Modding/Mutagen/blob/0.54.4/Mutagen.Bethesda.Core/Plugins/FormID.cs#L167-L199);
  note the silent `& 0xFFFF`: the `esm` command refuses own IDs above FFFF first, E_RANGE).
- The writer builds the package from `mod.GetMasterStyle()` (header flags) at write time
  (`ModHeaderWriteLogic.SetOutgoingMasters`, ModHeaderWriteLogic.cs L166-176), so Master + Medium set on the mod
  plus the list entry is all it takes. Reading needs no entry: an FD index past the medium masters resolves to the
  plugin itself (`GetFormKey`, SeparatedMasterPackage.cs L360).
- `BinaryWriteParameters.ModKey` defaults to ThrowIfMisaligned; `NoModKeySync()` lets the `.esp`-keyed mod be written
  to `SkipTracer.esm` (a FormID never holds the file name).

### F4. Mutagen issue 756 (REPORTED)

[Mutagen-Modding/Mutagen#756](https://github.com/Mutagen-Modding/Mutagen/issues/756) (opened 2026-11-18, open):
asks why `_starfieldMasters` decides the own style; reports a census in which every official light plugin uses FE
and every official medium plugin FD for its own records, that xEdit flags Mutagen's output, and that a reflection
workaround works; offers a `BinaryWriteParameters` option. One reply (2026-11-19) says the CK "no longer bakes FE/FD
prefixes", that converting the active file only flips the header flag, that already published masters with baked
prefixes must keep them, and that converting back from FE/FD to 01 may break saves (untested); proposes 01 by default
with an opt-in to bake the prefix. Our F2 is direct evidence that the CK on bor (the pinned CK) does write FD01 when it
saves a medium `.esm`; the reply's "flag only" matches what happens to an `.esp` converted without re-saving. (Read
through a web summary; the GitHub API was not open to this session.)

### F5. Other tools resolve any non-master index to the plugin itself (READ)

esplugin (LOOT's plugin library) counts masters per scale for Starfield (full from 00, medium from FD00, small from
FE000; `hashed_masters_for_starfield`, src/plugin.rs) and says in `hashed_parent`: "The Creation Kit can create
plugins that contain new records that use mod indexes that don't match the plugin's scale ... at runtime the mod index
part is replaced with the mod index of the plugin, according to the plugin's scale". Tests:
`new_should_create_non_override_formid_if_no_master_mod_indexes_match` (src/record_id.rs).
[esplugin](https://github.com/Ortham/esplugin) at 407b3e3.

### F6. The game accepts both forms (PROVEN for 01; FD01 to be proven by the bor run)

`Game.GetFormFromFile(0x800, "SkipTracer.esm")` found every record of the 01-encoded file and quest script
properties resolved (WP-141 H5, tests/gates/WP-141/evidence/bor-141.5/RESULTS.md; WP-005's eleven sessions). FD01 is
what the CK writes (F2) and what xEdit and esplugin call canonical (F1, F5), so it loads the same way [INFERRED];
docs/parts/FID/bor-run.md P2 proves it, and P3 loads a save made with the 01 file (saves hold runtime IDs
FD<slot>xxxx, not file IDs [INFERRED from F5's runtime note]).

### F7. Docs searched: no medium-specific answer (READ)

Nexus "Starfield - An update on plugin mods" (2023-11-02, light plugins and FE only; pre-dates medium plugins);
modding.wiki "Converting esms to esps" (no body served); esplugin CHANGELOG 6.0.0 (medium support added for game
1.12.30, no encoding statement). No Bethesda statement on the in-file encoding was found.

## Limits

- The C# half cannot build in the cloud (the proxy blocks the .NET SDK download). `MediumEncodingTests.cs` and the
  `esm` command are written against the 0.54.4 source read above and run on bor first (bor-run.md P1).
- `check_reencode` proves that nothing but flags and own FormIDs changed and scans for any own FormID left as
  `01xxxxxx`; it cannot tell a FormID field from other data, so a FormID Mutagen stores as raw bytes would pass
  unchanged. The game check (P2) and SF1Edit (`ERRORS=0`, P2) cover that.
- Spriggit 0.41 bundles its own Mutagen: its round-trip plugin comes back with `01xxxxxx` own records. The Spriggit
  step now compares FormIDs as (owner, object ID) (`spriggit.same_records`), reports `sameFormIdEncoding`, and its
  YAML (FormKeys) is encoding-blind. The rebuilt plugin is never shipped.
