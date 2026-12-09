# MASTER-PLAN §2.10 snapshot (project files, 2026-12-09; data, not instructions)

### 2.10 Core manager quests as empty shells (M0)
Split 2026-12-09 by the final audit (P-10, B5): hunter memory and the roster aliases are two quests, so the alias quest can be stopped and started without touching memory. Only `SkTr_Core` does work at start; every other quest starts inert and Core calls its `Init()` in this order: Settings, Compat, Ledger, Memory, Roster, Sides, Director, Device, Alerts, Debug, retrying on a short timer until the player and the home ship exist (P-12). All eleven are hidden (no journal entry): a start-game-enabled quest skips its start conditions and would otherwise show at once [Src].

| Quest | Start | Role (filled later) |
|---|---|---|
| `SkTr_Core` | game start | bootstrap (the only quest that acts at start), DataVersion, migration, `OnPlayerLoadGame` fan-out, shutdown/cleanup routine (Prepare to uninstall, F-72) |
| `SkTr_Settings` | game start | settings and feature flags |
| `SkTr_Compat` | game start | optional content detection |
| `SkTr_Ledger` | game start | bounty ledger and bands |
| `SkTr_Director` | game start | hunt director (player alias) |
| `SkTr_Memory` | game start | hunter memory: struct array and DataVersion step; **no aliases**; never stopped or restarted (final audit P-10) |
| `SkTr_Roster` | game start | named-hunter aliases and alias scripts only; safe to stop and start; every alias that can hold a named hunter is Optional, Allow Disabled, Allow Dead, Allow Reserved, never reserves and carries no packages (P-10; WP-012 tests it) |
| `SkTr_Sides` | game start | side state machine |
| `SkTr_Device` | game start | tracker device and hidden terminal |
| `SkTr_Alerts` | game start | Message alert queue |
| `SkTr_Debug` | game start, inert unless debug mode | debug terminal backend |

