# WP-006 CK build sheet: test cell, holding cell, debug terminal, console fallback

> **Superseded (WP-006, 2026-12-10).** Records are code now (MASTER-PLAN section 2.2, PE-8): the source of truth for
> these records is `plugin/records/wp006-debug.yaml` (globals, keyword, terminal menus, `SkTr_DebugCmd`) and
> `plugin/records/wp006-cells.json` (terminal, audit probe, both cells and their refs), the latter rendered by
> `tools/gates/wp-006/render-cells.mjs` from `tools/gates/wp-006/cells/cells-template.json` and the vanilla bases that
> bor's read-only SF1Edit lookup picks. `SkTr:Debug`'s properties are on `SkTr_Debug` in `plugin/records/core.yaml`.
> FormIDs come from the WP-006 block 000A00-000AFF (`plugin/records/formids.lock.json`); the checks are
> `tools/gates/wp-006/check-spec006.mjs`, `check-cells.mjs`, `check-reach.mjs` and `check-verbs.mjs`. The only CK step
> left is the navmesh of the two cells (`docs/parts/WP-006/bor-run.md` X3); the generator carries it into the build.
> Where this sheet and the specs differ, the specs win, for example: the debug helpers (`SkTr:Test:*`) sit on
> `SkTr_DebugCmd`, not `SkTr_Debug`; the audit probe is an NPC templated on a vanilla crowd NPC, not an activator;
> the terminal has four pages with 27 items (codes 1-27; 27 is the new `wait` verb); `SkTr_DebugCmd` uses the quest flag
> `AllowRepeatedStages`; `SkTr:Debug.Run` queues the verb and runs it from a timer (FH-9), while the terminal and the `SkTr_DebugCmd` stages run it at once (`RunNow`; the latent-work codes 4, 19, 20, 23, 27 stay queued; WP-006 b11); the test cell has no
> landing-pad stand-in (WP-015 decides if one is any use). This sheet stays as the prep record of leaf-prep-b1.1.

Draft by the cloud prep for PC batch B1 (branch `prep-b1-papyrus`, 2026-12-09). The WP-006 PC-CK leaf builds these records after WP-005's (docs/parts/WP-005/records.md), then compiles. Sources: MASTER-PLAN §2.6, §2.7; F-02, F-06; plan/03 §8.1 (snapshot in `tests/gates/WP-006/plan03-8.1-snapshot.md`); WP-006 block (copied in `tests/gates/WP-006/wp-006-block.md`); docs/dialogue-records.md §4 (`SkTr_G_DebugSay`). Same reading rules and marks as the WP-005 sheet. No ref is placed in a vanilla cell (D26): both cells are ours and have no door to the game world.

## 0. Order

1. Globals and the keyword (section 1), the audit probe (section 2).
2. Edit our own `SkTr_Debug` quest from WP-005 (section 3): attach the three `SkTr:Test:*` helpers, fill the remaining `SkTr:Debug` properties. Read its FormID, put the low four hex digits into `SkTr:Debug.DebugQuestLocalID()` (`scripts/Source/SkTr/Debug.psc`, the line marked CK-FILL), recompile `SkTr:Debug`, commit that one-line change. (A global function has no properties; this is the debug-only exception to F-01's "no GetFormFromFile on our own plugin", flagged for the orchestrator in section 7.)
3. `SkTr_DebugCmd` (section 4) with its stage fragments.
4. The terminal menu and terminal (section 5) with their fragments.
5. The cells and their refs (section 6), navmesh both, then `tools/pc/sktr_ck_harvest.ps1`.

## 1. Globals and keyword

### SkTr_G_DbgArg1 (GLOB)
| Field | Value |
|---|---|
| Value type | Long |
| Value | 0 |
| Constant | no |
| Purpose | First argument of the debug terminal items and of the `SkTr_DebugCmd` fallback (plan/03 §8.1; TP-34). Set from the console. |

### SkTr_G_DbgArg2 (GLOB)
| Field | Value |
|---|---|
| Value type | Long |
| Value | 0 |
| Constant | no |
| Purpose | Second argument (same use). |

### SkTr_G_DbgArg3 (GLOB)
| Field | Value |
|---|---|
| Value type | Long |
| Value | 0 |
| Constant | no |
| Purpose | Third argument (same use). |

### SkTr_G_DebugSay (GLOB)
| Field | Value |
|---|---|
| Value type | Long |
| Value | 0 |
| Constant | no |
| Purpose | `dbg say`: the line's `debug_say_id` while it plays, 0 when idle; every voiced INFO ORs `GetGlobalValue SkTr_G_DebugSay == <id>` (docs/dialogue-records.md §4, VO-16). Long, because the ids reach seven digits. |

### SkTr_KW_Spawned (KYWD)
| Field | Value |
|---|---|
| Type | none (plain keyword) |
| Purpose | Carried by every ref we spawn (E-10); `dbg audit` counts loaded refs with it. Encounter WPs put it on their spawn templates. |

## 2. Audit probe

### SkTr_Debug_AuditProbe (ACTI)
| Field | Value |
|---|---|
| Model | any small vanilla marker-sized model, invisible in game if the CK offers one [pick in the CK; record the model path here] |
| Name | (none) |
| Keywords | SkTr_KW_Spawned |
| Purpose | The positive control of `dbg audit` (P-29, TP-18): `dbg audit-control` places one at the player outside every bookkeeping list, `dbg audit` must then count it, `dbg audit-clear` deletes it [Unverified: `FindAllReferencesWithKeyword` matches a keyword on the base object; if not, give the probe a script-free ref keyword some other way and record how]. |

## 3. SkTr_Debug (edit of our WP-005 record)

### SkTr_Debug (QUST)
| Field | Value |
|---|---|
| Start Game Enabled | yes |
| Hidden | yes |
| Aliases | none |
| Change in this session | attach `SkTr:Test:Audit`, `SkTr:Test:Sequences`, `SkTr:Test:SayTable`; fill the `SkTr:Debug` rows marked (WP-006) in the WP-005 sheet. Flags as in WP-005. |

Scripts:
- `SkTr:Debug`
- `SkTr:Test:Audit`
- `SkTr:Test:Sequences`
- `SkTr:Test:SayTable`

| Script | Property | Type | Fill |
|---|---|---|---|
| SkTr:Debug | Audit | SkTr:Test:Audit | SkTr_Debug |
| SkTr:Debug | Sequences | SkTr:Test:Sequences | SkTr_Debug |
| SkTr:Debug | SayTable | SkTr:Test:SayTable | SkTr_Debug |
| SkTr:Debug | SkTr_G_DbgArg1 | GlobalVariable | SkTr_G_DbgArg1 |
| SkTr:Debug | SkTr_G_DbgArg2 | GlobalVariable | SkTr_G_DbgArg2 |
| SkTr:Debug | SkTr_G_DbgArg3 | GlobalVariable | SkTr_G_DbgArg3 |
| SkTr:Debug | SkTr_DebugCmd | Quest | SkTr_DebugCmd |
| SkTr:Debug | SkTr_ProbeMarker | Form | Starfield.esm 0000003B (XMarker; vanilla `ObjectReference.psc` gets it as `Game.GetFormFromFile(0x0000003B, "Starfield.esm")`) |
| SkTr:Debug | TestQuests | Quest[] | (empty) |
| SkTr:Test:Audit | SkTr_KW_Spawned | Keyword | SkTr_KW_Spawned |
| SkTr:Test:Audit | SkTr_Debug_AuditProbe | Activator | SkTr_Debug_AuditProbe |
| SkTr:Test:Audit | EncounterQuests | Quest[] | (empty) |
| SkTr:Test:Audit | EncounterAliases | ReferenceAlias[] | (empty) |
| SkTr:Test:Sequences | SkTr_G_DebugMode | GlobalVariable | SkTr_G_DebugMode |
| SkTr:Test:SayTable | SkTr_G_DebugSay | GlobalVariable | SkTr_G_DebugSay |

## 4. Console fallback quest

### SkTr_DebugCmd (QUST)
| Field | Value |
|---|---|
| Start Game Enabled | no |
| Hidden | yes |
| Aliases | none |
| Run Once | no |
| Allow Repeated Stages | try yes [Unverified: whether the Starfield CK has this setting and whether a stage then runs twice in a row; if it works set `RestartAfterRun` to False on the script and record it; else leave True, the quest stops and starts after each run and logs SKTR\|CMD\|ready] |
| Stages | 0 (start-up, no fragment), then 10, 20, ... 260: one per code of docs/parts/WP-006/console-cheatsheet.md "Codes" (code = stage / 10) |
| Stage fragments | each stage N holds the one call `kmyQuest.RunStage(N)` with `SkTr:Test:DebugCmd` as the quest script; draft: docs/parts/WP-006/fragment-drafts/Fragments/Quests/QF_SkTr_DebugCmd_FORMID.psc |
| Role | Not one of the §2.10 quests and writes no init line (TP-34). |

Scripts:
- `SkTr:Test:DebugCmd`

| Script | Property | Type | Fill |
|---|---|---|---|
| SkTr:Test:DebugCmd | Log | SkTr:Log | SkTr_Core |
| SkTr:Test:DebugCmd | DebugQuest | SkTr:Debug | SkTr_Debug |
| SkTr:Test:DebugCmd | SkTr_G_DbgArg1 | GlobalVariable | SkTr_G_DbgArg1 |
| SkTr:Test:DebugCmd | SkTr_G_DbgArg2 | GlobalVariable | SkTr_G_DbgArg2 |
| SkTr:Test:DebugCmd | SkTr_G_DbgArg3 | GlobalVariable | SkTr_G_DbgArg3 |
| SkTr:Test:DebugCmd | RestartAfterRun | Bool | True (default; see Allow Repeated Stages) |

## 5. Debug terminal

Terminal text is linted from this sheet (SF1Edit 4.1.5s cannot parse TMLM; RT-29), so type it exactly.

### SkTr_TMLM_Debug (TMLM)
| Field | Value |
|---|---|
| Title | SKIP TRACER DEBUG |
| Body text | Test cell only. Every action refuses unless SkTr_G_DebugMode is 1. Arguments come from SkTr_G_DbgArg1, SkTr_G_DbgArg2 and SkTr_G_DbgArg3 (set them from the console). Results go to the Papyrus log (SKTR lines). |
| Items | 15, in this order; item n's fragment is `Fragment_TerminalMenu_<nn>` and holds one call `SkTr_DebugQuest.RunTerminalItem(<code>)` |
| Fragment script property | `SkTr_DebugQuest` (type `SkTr:Debug`) = SkTr_Debug |
| Fragment draft | docs/parts/WP-006/fragment-drafts/Fragments/Terminals/TERM_SkTr_TMLM_Debug_FORMID.psc |

| Item | Text | Code | Verb (same path as `dbg`) |
|---|---|---|---|
| 1 | Dump state | 1 | dump |
| 2 | Audit spawned refs | 2 | audit |
| 3 | Dump held refs | 3 | dump-refs |
| 4 | Probe FormID | 4 | probe |
| 5 | Set band to Arg1 | 5 | band <Arg1> |
| 6 | Add Fleet price Arg1 | 6 | price fleet <Arg1> |
| 7 | Add Tracker price Arg1 | 7 | price tracker <Arg1> |
| 8 | Force strike | 13 | force strike |
| 9 | Force capture | 14 | force capture |
| 10 | Spawn hunter Arg1 | 12 | spawn <Arg1> |
| 11 | Force director phase Arg1 | 22 | phase <Arg1> |
| 12 | Set side Arg1 | 9 | side <side number> |
| 13 | Run sequence Arg1 | 20 | seq <sequence number> |
| 14 | Audit control: place probe | 23 | audit-control |
| 15 | Audit control: clear probes | 24 | audit-clear |

### SkTr_TERM_Debug (TERM)
| Field | Value |
|---|---|
| Menu | SkTr_TMLM_Debug |
| Model | a vanilla wall or desk terminal model [pick in the CK; record the base it copies its model from] |
| Name | Debug Terminal |
| Purpose | Placed once, in SkTr_TestCell only (§2.6: not reachable in normal play). |

## 6. Cells

### SkTr_TestCell (CELL)
| Field | Value |
|---|---|
| Kind | interior |
| Name | Skip Tracer Test Cell |
| Lighting | any vanilla interior lighting template [pick in the CK] |
| Navmesh | yes, the whole floor (spawn markers on navmesh) |
| Doors | none to the game world; reached only by `coc SkTr_TestCell` |
| Map and fast travel | no map marker, no location with a map marker |
| Refs | SkTr_TestCell_COC (COC marker heading, vanilla base, at the room centre); SkTr_TestCell_DebugTerminalRef (SkTr_TERM_Debug, against a wall near the COC marker); SkTr_TestCell_Spawn01..SkTr_TestCell_Spawn04 (XMarkerHeading, vanilla base, one per corner, at least 8 m from the COC marker); SkTr_TestCell_PadStandIn (a vanilla landing-pad static as the mock landing pad, F-06; the ship tests of WP-015 decide whether a stand-in in an interior is any use) |
| Floor | a plain room built from vanilla static kit pieces, at least 30 m by 30 m, so a spawn at a corner is out of melee range [Proposed] |
| Navmesh seed and lights (b10 fix, generator) | SkTr_TestCell_NavSeed (the vanilla NavMeshSeedMarker STAT from the bor lookup, at the COC marker: the Starfield CK's Recast navmesh generation refuses a cell without one) and SkTr_TestCell_Light01..05 (one vanilla omni LIGH picked from the lookup, 4 m above the floor at (0, 2) and the four quarter points: b10 saw the unlit cell as a white void); the cell's lighting template stays as picked (SF1Edit's Starfield definitions call LGTM legacy) |

### SkTr_HoldingCell (CELL)
| Field | Value |
|---|---|
| Kind | interior |
| Name | (none) |
| Lighting | any vanilla interior lighting template |
| Navmesh | yes |
| Doors | none; reached only by the console (WP-006 acceptance: unreachable without console) |
| Map and fast travel | no map marker, no location with a map marker |
| Reset | never resets: set the CK's no-reset setting on the cell if WP-012's reset test needs it [Unverified: control name; F-06 punch list, P-25] |
| Refs | SkTr_HoldingCell_COC (COC marker heading, vanilla base); SkTr_HoldingCell_NavSeed (NavMeshSeedMarker at the COC marker, for the CK's navmesh generation) and SkTr_HoldingCell_Light01 (4 m above the centre), b10 fix; the parking markers for named hunters (WP-046) and signature ships (WP-054) are added by those WPs |

## 7. Open points for the orchestrator and the bor session

- **`cgf` needs a FormID lookup of our own quest.** `SkTr:Debug.Run` is a global function (plan/03 §8.1 names `cgf "SkTr:Debug.Run"`), and a global function has no properties, so it finds `SkTr_Debug` with `Game.GetFormFromFile(<local ID>, "SkipTracer.esm")`. F-01 says our scripts never do that, and §2.4 allows hard-coded IDs only for vanilla probes in `SkTr:Compat`. The draft confines it to `SkTr:Debug.DebugQuestLocalID()` (lint rule PAP-GFF) and logs `SKTR|DBG|<verb>|failed|no_debug_quest` if the lookup fails. It also depends on E-12's 4-hex-digit convention (FH-6). Alternatives if the orchestrator rejects it: `cqf SkTr_Debug RunVerb "<verb>" ...` (FO4's CallQuestFunction; [Unverified-SF]) or the `SkTr_DebugCmd` fallback only.
- **`SkTr_G_DbgArg` (single) and the `setstage SkTr_Debug` table** in the first WP-006 bullet are replaced by `SkTr_DebugCmd` with `SkTr_G_DbgArg1..3` (the final audit's TP-34 bullet says so); the draft follows TP-34.
- **`dbg say`** cannot meet its WP-006 gate until at least one voiced INFO with a `DebugSayOr` condition exists (WP-088/WP-125 generate `SkTr:Test:SayTable` from docs/dialogue-index.csv). Until then the verb logs `SKTR|DBG|say|unknown|id=<id>` and never writes `SKTR|SAY` for a line that did not play. A throwaway test topic would need a line of text, which a builder does not invent; the orchestrator decides.
- **Verbs whose systems do not exist in M0** (band, price, crime, side, leader, contracts_done, stage, verify-mirrors, spawn, force, openseason, tell, phase) log `SKTR|DBG|<verb>|stub|owner=<quest>`; that is their "log line" for WP-006's per-verb gate. The owner WP fills the quest script's `DebugCommand()`.
- [Unverified] `cgf` with string arguments, with trailing arguments left out (WP-008), and whether the call runs while the console is open (FH-9).
- [Unverified] audit radius 100000 units covers the whole test cell; `FindAllReferencesWithKeyword` on base-object keywords (section 2).
