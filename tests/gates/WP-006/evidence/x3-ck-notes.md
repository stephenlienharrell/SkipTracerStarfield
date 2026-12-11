# WP-006 X3 run notes (bor, batch b10, 2026-12-11 06:49-07:19Z)

Driven from the shell with pywinauto (UIA for the Qt parts, Win32 messages for the legacy Cell View, Object Window and
dialogs); no person at the PC. CK 1.16.244.0 started through MO2 (`ModOrganizer.exe -p SkTr-ck run -e "Creation Kit (dev)"`).

1. `tools\records\out\wp006-work\SkipTracer.esp` (15212 bytes) copied into the new MO2 mod `SkTr-Navmesh006`; mod on in
   `SkTr-ck`, `SkipTracer-work` off, `*SkipTracer.esp` in plugins.txt (sktr_mo2.py; profile lists backed up first).
2. File > Data: Starfield.esm, SFBGS003.esm and SkipTracer.esp ticked, SkipTracer.esp set active. Title after load:
   `[SkipTracer.esp] <Small Master Capable- 4040 IDs remaining>`. No load-warning dialog appeared. The Warnings dock
   listed only `MODELS` rows with no form (`--`).
3. Cell View, Interiors: the cells are listed as `SkTrHoldingCell` (01000A0D) and `SkTrTestCell` (01000A02).
   - NavMesh > Generate Current Cell (Recast dialog, Default Settings, OK) first refused both cells:
     `ERROR: Missing NavMeshSeedMarker in the following cells: 'SkTrHoldingCell' (01000A0D)`, and the same for
     `'SkTrTestCell' (01000A02)`. The Starfield CK's Recast generation needs a `NavMeshSeedMarker` (STAT) reference
     in the cell. The run sheet does not mention this.
   - So one `NavMeshSeedMarker` reference was dropped into each cell from the Object Window: 01000A22 in the holding
     cell, and the next free ID in the test cell. These are extra REFRs in the CK work file only. X4's
     `--navmesh-from` carries only the NAVM records of the two cells, so they do not reach the build. Deviation from
     "nothing else is edited in the CK".
   - A first drag picked the wrong row and dropped `LLS_Resource_Org_Part_Toxin_Seed_75` (LVLI marker, 01000A21) into
     the holding cell. It was selected and deleted again (a Delete confirm was answered later). It is also not carried
     by the build.
   - After the seed markers: holding cell NavMeshCount 2, test cell NavMeshCount 1. "Finalize current cell's navmeshes
     (Ctrl-1)" was run for each cell, and the status bar showed `Finalize Cell Complete`. Screenshots are kept on bor
     (E:\SkipTracerDev\scratch\b10\ck\s21.png holding, s25.png test).
4. Save Plugin. The CK wrote `MO2\mods\SkTr-Navmesh006\SkipTracer.esp` (482661 bytes, 01:17 local), and MO2
   `overwrite` stayed empty. The CK was closed. The file was moved to `tools\records\out\wp006-ck\SkipTracer.esp`
   (sha256 92659B7C4ACC10D6A366D537069225F73F7415B7E4013A2BE03D544081577BFC). SkTr-ck lists were restored from the
   backup, so SkTr-Navmesh006 is off and SkipTracer-work is on again. ContentCatalog 4094BFC2 before and after.

Proposal for the run sheet / builder: say that each cell needs a NavMeshSeedMarker before generation. Better, have
the builder place one in each generated cell, so the CK step needs no Object Window drag.
