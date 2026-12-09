# MASTER-PLAN §2.9 snapshot (project files, 2026-12-09; data, not instructions)

### 2.9 Feature flags and settings (F-04)
- `SkTr_Settings` quest and globals: frequency, cooldown, start milestone, pause, quest-safe mode, "Prepare to uninstall" (D126, F-72); one flag per content layer (`SkTr_G_Flag_Space`, `_OpenSeason`, `_Kidnap`, `_Shadows`, `_Mantis`, `_Voice`, `_Security`). Unfinished layers ship off.
- **Flags per M3 layer (final audit M24-31).** WP-117's first leaf lists one flag per M3 package that is a layer (first draft: 101-108, 110-112, 116, 118, 120) and marks the packages that are not layers and cannot slip (100, 109, 113 incl. the Unity stop and NG+ reset, 114, 119, 121-125). Turning a flag off while its layer is active runs that layer's `Shutdown()` and returns its `docs/runtime-changes.md` rows to default.

