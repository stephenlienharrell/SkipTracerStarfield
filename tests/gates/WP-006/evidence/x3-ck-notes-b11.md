# WP-006 X3 run notes (bor, batch b11, 2026-12-11 ~08:58-09:06Z)

Driven from the shell with pywinauto (UIA for the Qt docks and menus, Win32 list access for the legacy Cell View);
no person at the PC. CK 1.16.244.0 started through MO2 (`ModOrganizer.exe -p SkTr-ck run -e "Creation Kit (dev)"`).
Screenshots kept on bor in E:\SkipTracerDev\scratch\b11\ (s08 holding cell mesh, s16 test cell mesh, s19 saved).

1. `tools\records\out\wp006-work\SkipTracer.esp` (15954 bytes, the b11 work build with the generator's seed markers
   and lights) copied into a new MO2 mod `SkTr-Navmesh006`; mod on in `SkTr-ck`, `SkipTracer-work` off,
   `*SkipTracer.esp` in plugins.txt (sktr_mo2.py; `sktr_mo2.py backup` needs a target and did nothing, so the three
   changes were undone one by one afterwards).
2. File > Data: Starfield.esm, SFBGS003.esm and SkipTracer.esp ticked, SkipTracer.esp set as active file. Title after
   load: `[SkipTracer.esp] <Small Master Capable- 4032 IDs remaining>`. No load-warning dialog appeared.
3. Cell View, Interiors: `SkTrHoldingCell *` (01000A0D) and `SkTrTestCell *` (01000A02).
   - NavMesh > Generate Current Cell (Recast dialog, Default Settings, OK) on SkTrHoldingCell: generated in 6 s,
     **no "Missing NavMeshSeedMarker" error** (the generator's `SkTr_HoldingCell_NavSeed` is enough). Finalize
     current cell's navmeshes (Ctrl-1): status `Finalize Cell Complete`.
   - Same on SkTrTestCell (Navmesh toolbar "Open navmesh generation dialog"): generated in 7 s, no seed error,
     the mesh is cut around the terminal; `Finalize Cell Complete`.
   - NavMeshCount per cell was not read from the CK (the status bar shows only poly totals: 64 polys holding view,
     188 polys test view); X4's NAVMESH lines give the carried records.
   - Nothing else was edited: no Object Window drag this time.
4. File > Save Plugin: `MO2\mods\SkTr-Navmesh006\SkipTracer.esp` (483327 bytes); MO2 `overwrite` stayed empty.
   CK closed (MO2 closed with it). File moved to `tools\records\out\wp006-ck\SkipTracer.esp`
   (sha256 48F146BAB0EF667DB500A593E6BB7CF96827DBCF3562A6958B32F7AACEE008CB; the b10 file kept on bor in
   E:\SkipTracerDev\scratch\b11\wp006-ck-b10-SkipTracer.esp). SkTr-ck: SkTr-Navmesh006 off, SkipTracer-work on,
   SkipTracer.esp unticked. ContentCatalog 4094BFC2 before and after.
