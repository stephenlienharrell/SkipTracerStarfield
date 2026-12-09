# Naming rules

Source: `plan/MASTER-PLAN.md` §1.1, §2.1-§2.4 and §2.10 (project files), decisions D131 (title, prefix, plugin name), D24 and D26. Written by WP-003 on 2026-12-09 (F-01). A WP that needs a new kind of name adds it through `docs/parts/WP-NNN/naming.md`; the orchestrator merges it.

## The mod

| What | Name | Rule |
|---|---|---|
| Title | Skip Tracer: Settled Systems | D131. Later chapters keep the series name and add their own subtitle ("Skip Tracer: Born of the Stars"). |
| Plugin | `SkipTracer.esm` | Medium master. Series-level, never a chapter subtitle. Frozen when WP-039 is Done (M0): voice folders (`Sound\Voice\SkipTracer.esm\<voice type>\`), lip files, FaceGen paths and archive names are all keyed on it. |
| Archives | `SkipTracer - Main.ba2`, `SkipTracer - Textures.ba2` | `<plugin> - <part>.ba2`, PC only (§2.5 step 4; voice may get its own archive, WP-023). |
| Code prefix | `SkTr_` (EditorIDs), `SkTr:` (Papyrus namespace) | Every record and every script. Papyrus script names are global, so a three-letter prefix is too collision-prone (D131). |
| Banned word | (see AGENTS.md) | The name of the patented system is never used in any name, EditorID, script, file, store text or marketing (D131, carried from D23; design-around log DA-05). |

## Records (EditorIDs)

Every record we create starts with `SkTr_`. We never override a vanilla record (D26): no record in `SkipTracer.esm` may carry a vanilla FormID.

| Record kind | Pattern | Example (illustrative unless the plan names it) |
|---|---|---|
| Manager quests (§2.10) | `SkTr_<System>` | `SkTr_Core`, `SkTr_Settings`, `SkTr_Compat`, `SkTr_Ledger`, `SkTr_Director`, `SkTr_Memory`, `SkTr_Roster`, `SkTr_Sides`, `SkTr_Device`, `SkTr_Alerts`, `SkTr_Debug` |
| Encounter quests | `SkTr_Enc_<Ground\|Space>_T<n>` | `SkTr_Enc_Ground_T1` |
| Test quests | `SkTr_Test_<Scenario>` | `SkTr_Test_Capture` (never start-game-enabled, §2.6) |
| Globals | `SkTr_G_<Name>` | `SkTr_G_DebugMode`, `SkTr_G_Flag_Space` |
| Actor values | `SkTr_AV_<Name>` | `SkTr_AV_HunterScar` |
| Keywords | `SkTr_KW_<Name>` | `SkTr_KW_HunterNamed` |
| Messages | `SkTr_MSG_<Name>` | `SkTr_MSG_UninstallReady` |
| Factions | `SkTr_Fac_<Name>` | `SkTr_Fac_FleetMarked` |
| Cells | `SkTr_<Name>Cell` | `SkTr_TestCell`, `SkTr_HoldingCell` |
| Other records | `SkTr_<Kind>_<Name>`, with a short kind tag chosen by the WP that first needs it and added here | |

## Papyrus scripts

- Namespace `SkTr:`. One script per responsibility. Quest scripts are named after their quest (`SkTr:CoreQuest`, `SkTr:LedgerQuest`); alias scripts `SkTr:<System>Alias_<Role>`.
- **The file path follows the script name.** The Papyrus compiler maps each namespace level to a folder: `SkTr:CoreQuest` is `scripts/Source/SkTr/CoreQuest.psc`, and a script in the system folder `scripts/Source/SkTr/Core/` is named `SkTr:Core:<Name>`. [Src: Papyrus namespaces as introduced with Fallout 4 and kept in Starfield; WP-005 confirms with the pinned compiler.] §2.1 asks for one folder per system and §2.4 gives names like `SkTr:CoreQuest` with no system level; until WP-005 settles which form is used (and records it here), both are valid, and no two scripts may differ only by that level. Raised with the orchestrator in `docs/parts/WP-003/questions.md`.
- CK fragments live under `scripts/Source/Fragments/` with the names the CK gives them, which carry our EditorID: `Fragments:Quests:QF_SkTr_<Quest>_<FormID>`, `Fragments:TopicInfos:TIF_SkTr_...`, `Fragments:Scenes:SF_SkTr_...` [Inferred from Fallout 4 CK practice; the harvest tool of WP-037 records the exact prefixes the Starfield CK writes]. A fragment holds one call into a non-fragment script (§2.4).
- Never a vanilla script name and never a source under `scripts/Source/Vanilla/` (vanilla sources stay on bor, §1.2 O5, D220; gate `leaf-wp-003.1:G4`).

## Repo, branches and pipeline

| What | Pattern | Example |
|---|---|---|
| WP branch | `wp-NNN-<short-name>` (one per WP; only the orchestrator merges to `main`, §2.2) | `wp-040-ledger` |
| Build tags | `m<k>-build-N`, `m<k>-rc-N`, `vX.Y.Z` | `m0-build-1`, `m1-rc-2`, `v1.0.0` |
| Gate scripts | `tools/gates/wp-NNN/<check>.mjs` (lower-case `wp`) | `tools/gates/wp-003/check-layout.mjs` |
| Gate fixtures and evidence | `tests/gates/WP-NNN/` (upper-case `WP`), evidence in `tests/gates/WP-NNN/evidence/` | `tests/gates/WP-005/evidence/newsave.log` |
| Ledgers | `.unlazy/m<k>/gates/leaf-wp-NNN.<k>.md`, `node-wp-NNN.md` (untracked); final copy committed to `tests/gates/WP-NNN/` | `leaf-wp-003.1` |
| Gate ids | qualified with the ledger stem in reports | `leaf-wp-005.2:G3` |
| Shared-doc parts | `docs/parts/WP-NNN/<file>` | `docs/parts/WP-004/toolchain.md` |
| Throwaway test plugins | `SkTr_Proto_WPNNN.esm`, MO2 mod `SkTr-Proto-WPNNN`, on bor only, never in the repo (§1.1 rule 4) | `SkTr_Proto_WP004.esm` |
| MO2 profiles | `SkTr-dev`, `SkTr-fresh`, `SkTr-compat` | |
| Owner lists (Spriggit fallback) | `plugin/owners/WP-NNN.txt` | |
| PC case files | `tests/pc/cases/<punch-line id>.md` (WP-037) | |
| Console log lines | `SKTR\|STATE\|key=value` (WP-006) | |

Case matters: bor runs NTFS (case-insensitive) and the cloud runs Linux (case-sensitive), so two paths that differ only by case are never allowed.
