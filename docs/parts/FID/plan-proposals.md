# FID: plan proposals and handbook notes

Written by leaf-fid.1 (cloud, 2026-12-11). The plan folder is not edited by builders; the orchestrator decides what
moves there. Evidence levels: PROVEN (run and seen), READ (source code read at a pinned commit or tag), REPORTED
(a maintainer or user said so), INFERRED (reasoned, not run).

## Plan proposals

1. MASTER-PLAN section 2.2 (records as code): replace "convert: Master + Medium flags only" with "the shipped .esm is
   written by Mutagen with the plugin registered as a medium master, so own records are FD01xxxx as the CK writes
   them; the .esp stays the work file". Reason: research.md F1-F3.
2. Section 1.1 FormID rule: state the per-style rule once, for every leaf that reads FormIDs from bytes: a full
   master's index counts full masters (00..), a medium master's is FD + its index among medium masters, and this
   plugin's own records are FD + the number of medium masters (FD01 with SFBGS003.esm as the only medium master).
   Papyrus `GetFormFromFile` takes the plugin-local object ID and is not affected.
3. Pin Mutagen: `MediumEncoding.cs` reads a private field of Mutagen 0.54.4. Any Mutagen bump must run
   `MutagenStillHasTheMediumListField` first (leaf-fid.2 B1); drop the reflection once Mutagen issue 756 is fixed.
4. WP-007 (branch wp-007-build, not yet merged): its G28 wording asks the xEdit scripts to state the "own index = full
   masters" rule and its G9 names own index 01; both need the FD01 wording when it merges (see the hand-back report).

## Handbook notes

- A medium (0x400) plugin's own records are FD + (number of medium masters) + a 16-bit object ID. With no medium
  masters that is FD00xxxx. (READ: xEdit wbImplementation.pas at f18e880; PROVEN on bor for the CK's FD01 save, F2.)
- SF1Edit's "HITME" warning means FormID <> FixedFormID: the file index is not the canonical one for the record's
  file. It is a warning about encoding, not a broken reference. (READ: xEdit.)
- Mutagen 0.54.4 writes FD-own only for plugins in a hard-coded list; every other medium plugin gets the full-style
  own index. (READ: SeparatedMasterPackage.cs at 0.54.4; REPORTED: issue 756.)
- `FormID.Factory(Medium, ...)` in Mutagen masks the object ID to 16 bits without an error, so an own ID above FFFF
  silently becomes another record. The build refuses it (E_RANGE). (READ.)
- Spriggit 0.41 bundles its own Mutagen, so a Spriggit rebuild of the .esm writes 01xxxxxx again; compare by owner and
  object ID, never by raw FormID. (INFERRED from F3 and the bundled version; to be shown by leaf-fid.2 B5.)
- Saves store load-order FormIDs, so a save made with the 01 file should load with the FD01 file. (INFERRED;
  leaf-fid.2 B9 tests it.)
