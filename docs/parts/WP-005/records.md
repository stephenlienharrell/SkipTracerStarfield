# WP-005 CK build sheet: core quests, globals, messages

> **Superseded (WP-005, 2026-12-10).** Records are code now (MASTER-PLAN section 2.2, PE-8): the source of truth for
> these records is `plugin/records/core.yaml`, built by `tools/records` with FormIDs from the WP-005 block
> (`plugin/records/formids.lock.json`, 000800-0009FF) and checked by `tools/gates/wp-005/check-spec.mjs`,
> `check-globals.mjs`, `check-memory-aliases.mjs` and `check-formid-block.mjs`. No CK session builds them. This
> sheet stays as the prep record that leaf-prep-b1.1 checked; where it and the spec differ, the spec wins (for
> example: the debug Message on load is a HUD notice, not a message box; the version-mismatch Message has no text
> tokens; scripts sit at `SkTr/<Name>.psc` per the section 2.4 path rule, confirmed by the WP-004 dev build).

Draft by the cloud prep for PC batch B1 (branch `prep-b1-papyrus`, 2026-12-09). The WP-005 PC-CK leaf builds these records in `SkipTracer.esm` in the Creation Kit, in the order below, then compiles the scripts in `scripts/Source/SkTr/`. Sources: MASTER-PLAN §2.3-§2.10, F-02, F-03, F-04, E-01, E-07, E-10, E-11; WP-005 block (copied in `tests/gates/WP-005/wp-005-block.md`). Nothing here overrides a vanilla record (D26); every EditorID starts with `SkTr_`.

**How to read a record.** Each record is a `###` heading `<EditorID> (<signature>)`, a field table (field, value), and for quests a script list and a property-fill table (script, property, type, fill). A fill names our EditorID, a vanilla form as `Starfield.esm <FormID>` with its source, `(empty)` for an array left empty, or `(WP-006)` when the WP-006 session fills it. The gate `tools/gates/wp-005/check-records.mjs` checks the fill tables against the scripts' properties, so the sheet and the scripts cannot drift.

**Marks.** [Unverified] = a CK control name or engine behaviour the bor session confirms and writes back here. [Proposed] = a value no decision fixes; the orchestrator or Stephen confirms it.

## 0. Before the first record

1. CK through MO2 (`SkTr-ck` profile), `SkipTracer.esm` active per the authoring mode WP-004 recorded in MASTER-PLAN §2.2.
2. Copy the scripts of this branch into the CK's script source folder the way WP-002/FH-2 recorded (MO2 `SkipTracer-work` mod, `Scripts\Source\SkTr\...`, same sub-folders). Compile all of `scripts/Source/SkTr/` once before attaching anything, so the CK knows every script and property. The compiler must accept the folder rule of §2.4 (`SkTr:CoreQuest` in `SkTr\CoreQuest.psc`, `SkTr:Core:ManagerQuest` in `SkTr\Core\ManagerQuest.psc`, `SkTr:Test:*` in `SkTr\Test\`); write the result into `docs/parts/WP-005/naming.md` (gate of WP-005).
3. Create the globals and messages first (sections 1 and 2), then the eleven quests (section 3) in the §2.10 order, then attach scripts and fill properties (a property of a script type, such as `SkTr:Log`, is filled by picking the quest that carries that script).
4. After the session: `tools/pc/sktr_ck_harvest.ps1` (header gate, text export, hashes), then fill in the [Unverified] answers below.

## 1. Globals

### SkTr_G_DebugMode (GLOB)
| Field | Value |
|---|---|
| Value type | Short |
| Value | 0 |
| Constant | no |
| Purpose | 1 turns on the debug verbs and the debug Message on load (§2.6). Defaults to 0 (release gate TP-35). Set from the console only. |

### SkTr_G_LogLevel (GLOB)
| Field | Value |
|---|---|
| Value type | Short |
| Value | 3 |
| Constant | no |
| Purpose | Cached by `SkTr:Log` (0 off, 1 error, 2 warn, 3 info, 4 trace). Our scripts never write it. [Proposed: default 3.] |

### SkTr_G_PluginVersion (GLOB)
| Field | Value |
|---|---|
| Value type | Short |
| Value | 1 |
| Constant | yes |
| Purpose | Compared with `SkTr:CoreQuest.SCRIPT_VERSION` on every load; a mismatch stops the systems with one Message (RT-30). Constant so a save never keeps an old value [Unverified: that a constant global's value is read from the plugin, not the save, as in Fallout 4]. Raised with `SCRIPT_VERSION` on every build. |

### SkTr_G_Freq (GLOB)
| Field | Value |
|---|---|
| Value type | Float |
| Value | 1.0 |
| Constant | no |
| Purpose | Hunt-frequency multiplier (D54, F-04); docs/tuning.md values are the 1.0 defaults. [Proposed: 1.0; the settings page of WP-043 sets the steps.] |

### SkTr_G_Cooldown (GLOB)
| Field | Value |
|---|---|
| Value type | Float |
| Value | 1.0 |
| Constant | no |
| Purpose | Cooldown multiplier (D54, F-04). [Proposed: 1.0.] |

### SkTr_G_StartMilestone (GLOB)
| Field | Value |
|---|---|
| Value type | Short |
| Value | 0 |
| Constant | no |
| Purpose | "Not before" milestone index (D54, F-04); the list is WP-043's [the F-04 list is Inferred]. [Proposed: 0 = the first milestone of that list.] |

### SkTr_G_Paused (GLOB)
| Field | Value |
|---|---|
| Value type | Short |
| Value | 0 |
| Constant | no |
| Purpose | Pause (D54). |

### SkTr_G_QuestSafe (GLOB)
| Field | Value |
|---|---|
| Value type | Short |
| Value | 1 |
| Constant | no |
| Purpose | Quest-safe mode (D54: no hunters during main-quest and faction set pieces). [Proposed: on by default; D54 does not set the default. Confirm with WP-043.] |

### SkTr_G_Flag_Space (GLOB)
| Field | Value |
|---|---|
| Value type | Short |
| Value | 0 |
| Constant | no |
| Purpose | Layer flag (§2.9); unfinished layers ship off. Layer number 1 in `SkTr:Settings`. |

### SkTr_G_Flag_OpenSeason (GLOB)
| Field | Value |
|---|---|
| Value type | Short |
| Value | 0 |
| Constant | no |
| Purpose | Layer flag, number 2. |

### SkTr_G_Flag_Kidnap (GLOB)
| Field | Value |
|---|---|
| Value type | Short |
| Value | 0 |
| Constant | no |
| Purpose | Layer flag, number 3. |

### SkTr_G_Flag_Shadows (GLOB)
| Field | Value |
|---|---|
| Value type | Short |
| Value | 0 |
| Constant | no |
| Purpose | Layer flag, number 4. |

### SkTr_G_Flag_Mantis (GLOB)
| Field | Value |
|---|---|
| Value type | Short |
| Value | 0 |
| Constant | no |
| Purpose | Layer flag, number 5. |

### SkTr_G_Flag_Voice (GLOB)
| Field | Value |
|---|---|
| Value type | Short |
| Value | 0 |
| Constant | no |
| Purpose | Layer flag, number 6. |

### SkTr_G_Flag_Security (GLOB)
| Field | Value |
|---|---|
| Value type | Short |
| Value | 0 |
| Constant | no |
| Purpose | Layer flag, number 7. WP-117 adds one flag per M3 layer package (M24-31) through its own sheet. |

## 2. Messages

Player text goes only through Message forms (D88, D205). Both messages are owned by `SkTr_Core`. The number tokens use the Fallout 4 form `%.0f` [Unverified: that Starfield's Message box replaces `%.0f` with `Show()`'s arguments; this is gate G-27, WP-012. If it does not, drop the tokens and keep the text].

### SkTr_MSG_Debug_Loaded (MESG)
| Field | Value |
|---|---|
| Message box | yes |
| Owner quest | SkTr_Core |
| Title | Skip Tracer debug |
| Text | Debug mode is on. DataVersion %.0f, scripts %.0f. Set SkTr_G_DebugMode to 0 before a hand-off save. |
| Buttons | OK |
| Shown when | on every load while SkTr_G_DebugMode is 1 (WP-005 acceptance; manual screenshot gate) |

### SkTr_MSG_VersionMismatch (MESG)
| Field | Value |
|---|---|
| Message box | yes |
| Owner quest | SkTr_Core |
| Title | Skip Tracer |
| Text | Skip Tracer has paused itself: its plugin (version %.0f) and its scripts (version %.0f) do not match. Reinstall the mod so both come from the same download, then load this save again. |
| Buttons | OK |
| Shown when | once, when the plugin version global and the script version differ, or the save's DataVersion is newer than the scripts (RT-30) |
| Review | Player-facing system text drafted by the cloud prep, not story text: the orchestrator confirms the wording (text_lint.py runs on it). |

## 3. Quests (the eleven of §2.10, in init order after Core)

Common to all eleven unless a row says otherwise: no Full Name; Priority 50 [Proposed]; no objectives; no stages other than none; no aliases; Run Once **no** (`SkTr_Roster` must stop and start, and none of them is ever restarted by design except Roster); Allow Repeated Stages no; no Story Manager event.

"Hidden" means the quest never shows in the journal: Quest Type None, no objectives, no name [Unverified: the exact Starfield CK control that keeps a start-game-enabled quest out of the journal (Venpi's note says start-enabled quests that are not hidden init types go active at once); WP-005's manual gate is a journal screenshot after a new game and after a mid-save install].

### SkTr_Core (QUST)
| Field | Value |
|---|---|
| Start Game Enabled | yes |
| Hidden | yes |
| Aliases | none |
| Role | The one bootstrap; acts at start; DataVersion driver; load fan-out (E-01). |

Scripts:
- `SkTr:CoreQuest`
- `SkTr:Log`

| Script | Property | Type | Fill |
|---|---|---|---|
| SkTr:CoreQuest | Log | SkTr:Log | SkTr_Core |
| SkTr:CoreQuest | Settings | SkTr:Settings | SkTr_Settings |
| SkTr:CoreQuest | Compat | SkTr:Compat | SkTr_Compat |
| SkTr:CoreQuest | Ledger | SkTr:LedgerQuest | SkTr_Ledger |
| SkTr:CoreQuest | Memory | SkTr:MemoryQuest | SkTr_Memory |
| SkTr:CoreQuest | Roster | SkTr:RosterQuest | SkTr_Roster |
| SkTr:CoreQuest | Sides | SkTr:SidesQuest | SkTr_Sides |
| SkTr:CoreQuest | Director | SkTr:DirectorQuest | SkTr_Director |
| SkTr:CoreQuest | Device | SkTr:DeviceQuest | SkTr_Device |
| SkTr:CoreQuest | Alerts | SkTr:AlertsQuest | SkTr_Alerts |
| SkTr:CoreQuest | DebugQuest | SkTr:Debug | SkTr_Debug |
| SkTr:CoreQuest | SkTr_G_DebugMode | GlobalVariable | SkTr_G_DebugMode |
| SkTr:CoreQuest | SkTr_G_PluginVersion | GlobalVariable | SkTr_G_PluginVersion |
| SkTr:CoreQuest | SkTr_MSG_Debug_Loaded | Message | SkTr_MSG_Debug_Loaded |
| SkTr:CoreQuest | SkTr_MSG_VersionMismatch | Message | SkTr_MSG_VersionMismatch |
| SkTr:Log | SkTr_G_LogLevel | GlobalVariable | SkTr_G_LogLevel |

### SkTr_Settings (QUST)
| Field | Value |
|---|---|
| Start Game Enabled | yes |
| Hidden | yes |
| Aliases | none |
| Role | Settings and feature flags (F-04); inert until Core calls Init(). |

Scripts:
- `SkTr:Settings`

| Script | Property | Type | Fill |
|---|---|---|---|
| SkTr:Settings | Log | SkTr:Log | SkTr_Core |
| SkTr:Settings | SkTr_G_Freq | GlobalVariable | SkTr_G_Freq |
| SkTr:Settings | SkTr_G_Cooldown | GlobalVariable | SkTr_G_Cooldown |
| SkTr:Settings | SkTr_G_StartMilestone | GlobalVariable | SkTr_G_StartMilestone |
| SkTr:Settings | SkTr_G_Paused | GlobalVariable | SkTr_G_Paused |
| SkTr:Settings | SkTr_G_QuestSafe | GlobalVariable | SkTr_G_QuestSafe |
| SkTr:Settings | SkTr_G_DebugMode | GlobalVariable | SkTr_G_DebugMode |
| SkTr:Settings | SkTr_G_Flag_Space | GlobalVariable | SkTr_G_Flag_Space |
| SkTr:Settings | SkTr_G_Flag_OpenSeason | GlobalVariable | SkTr_G_Flag_OpenSeason |
| SkTr:Settings | SkTr_G_Flag_Kidnap | GlobalVariable | SkTr_G_Flag_Kidnap |
| SkTr:Settings | SkTr_G_Flag_Shadows | GlobalVariable | SkTr_G_Flag_Shadows |
| SkTr:Settings | SkTr_G_Flag_Mantis | GlobalVariable | SkTr_G_Flag_Mantis |
| SkTr:Settings | SkTr_G_Flag_Voice | GlobalVariable | SkTr_G_Flag_Voice |
| SkTr:Settings | SkTr_G_Flag_Security | GlobalVariable | SkTr_G_Flag_Security |

### SkTr_Compat (QUST)
| Field | Value |
|---|---|
| Start Game Enabled | yes |
| Hidden | yes |
| Aliases | none |
| Role | Optional content detection (F-07, WP-056); M0 shell. |

Scripts:
- `SkTr:Compat`

| Script | Property | Type | Fill |
|---|---|---|---|
| SkTr:Compat | Log | SkTr:Log | SkTr_Core |

### SkTr_Ledger (QUST)
| Field | Value |
|---|---|
| Start Game Enabled | yes |
| Hidden | yes |
| Aliases | none |
| Role | Bounty ledger and bands (WP-040); M0 shell. |

Scripts:
- `SkTr:LedgerQuest`

| Script | Property | Type | Fill |
|---|---|---|---|
| SkTr:LedgerQuest | Log | SkTr:Log | SkTr_Core |

### SkTr_Memory (QUST)
| Field | Value |
|---|---|
| Start Game Enabled | yes |
| Hidden | yes |
| Aliases | none |
| Role | Hunter memory and DataVersion (P-10). No aliases, ever; never stopped or restarted. WP-005 gate: a Node scan of the record export finds no alias on it. |

Scripts:
- `SkTr:MemoryQuest`

| Script | Property | Type | Fill |
|---|---|---|---|
| SkTr:MemoryQuest | Log | SkTr:Log | SkTr_Core |

### SkTr_Roster (QUST)
| Field | Value |
|---|---|
| Start Game Enabled | yes |
| Hidden | yes |
| Aliases | none |
| Role | Named-hunter aliases (WP-045 adds them: Optional, Allow Disabled, Allow Dead, Allow Reserved, never reserves, no packages); safe to stop and start; M0 shell. |

Scripts:
- `SkTr:RosterQuest`

| Script | Property | Type | Fill |
|---|---|---|---|
| SkTr:RosterQuest | Log | SkTr:Log | SkTr_Core |

### SkTr_Sides (QUST)
| Field | Value |
|---|---|
| Start Game Enabled | yes |
| Hidden | yes |
| Aliases | none |
| Role | Side state machine (WP-070); M0 shell. |

Scripts:
- `SkTr:SidesQuest`

| Script | Property | Type | Fill |
|---|---|---|---|
| SkTr:SidesQuest | Log | SkTr:Log | SkTr_Core |

### SkTr_Director (QUST)
| Field | Value |
|---|---|
| Start Game Enabled | yes |
| Hidden | yes |
| Aliases | none |
| Role | Hunt director (WP-047; its player alias arrives then, filled by script in Migrate() on running saves); M0 shell. |

Scripts:
- `SkTr:DirectorQuest`

| Script | Property | Type | Fill |
|---|---|---|---|
| SkTr:DirectorQuest | Log | SkTr:Log | SkTr_Core |

### SkTr_Device (QUST)
| Field | Value |
|---|---|
| Start Game Enabled | yes |
| Hidden | yes |
| Aliases | none |
| Role | Tracker device and hidden terminal (WP-051); M0 shell. |

Scripts:
- `SkTr:DeviceQuest`

| Script | Property | Type | Fill |
|---|---|---|---|
| SkTr:DeviceQuest | Log | SkTr:Log | SkTr_Core |

### SkTr_Alerts (QUST)
| Field | Value |
|---|---|
| Start Game Enabled | yes |
| Hidden | yes |
| Aliases | none |
| Role | Message alert queue (WP-051); M0 shell. |

Scripts:
- `SkTr:AlertsQuest`

| Script | Property | Type | Fill |
|---|---|---|---|
| SkTr:AlertsQuest | Log | SkTr:Log | SkTr_Core |

### SkTr_Debug (QUST)
| Field | Value |
|---|---|
| Start Game Enabled | yes |
| Hidden | yes |
| Aliases | none |
| Role | Debug backend, inert unless debug mode (§2.6). The WP-006 session attaches the `SkTr:Test:*` helpers to it and fills the rest (docs/parts/WP-006/records.md). Write its FormID here after creating it: the low four hex digits go into `SkTr:Debug.DebugQuestLocalID()` (WP-006 step). |

Scripts:
- `SkTr:Debug`

| Script | Property | Type | Fill |
|---|---|---|---|
| SkTr:Debug | Log | SkTr:Log | SkTr_Core |
| SkTr:Debug | Core | SkTr:CoreQuest | SkTr_Core |
| SkTr:Debug | Settings | SkTr:Settings | SkTr_Settings |
| SkTr:Debug | Ledger | SkTr:LedgerQuest | SkTr_Ledger |
| SkTr:Debug | Memory | SkTr:MemoryQuest | SkTr_Memory |
| SkTr:Debug | Roster | SkTr:RosterQuest | SkTr_Roster |
| SkTr:Debug | Sides | SkTr:SidesQuest | SkTr_Sides |
| SkTr:Debug | Director | SkTr:DirectorQuest | SkTr_Director |
| SkTr:Debug | SkTr_G_DebugMode | GlobalVariable | SkTr_G_DebugMode |
| SkTr:Debug | Audit | SkTr:Test:Audit | (WP-006) |
| SkTr:Debug | Sequences | SkTr:Test:Sequences | (WP-006) |
| SkTr:Debug | SayTable | SkTr:Test:SayTable | (WP-006) |
| SkTr:Debug | SkTr_G_DbgArg1 | GlobalVariable | (WP-006) |
| SkTr:Debug | SkTr_G_DbgArg2 | GlobalVariable | (WP-006) |
| SkTr:Debug | SkTr_G_DbgArg3 | GlobalVariable | (WP-006) |
| SkTr:Debug | SkTr_DebugCmd | Quest | (WP-006) |
| SkTr:Debug | SkTr_ProbeMarker | Form | (WP-006) |
| SkTr:Debug | TestQuests | Quest[] | (WP-006) |

## 4. What the PC leaf checks after building (WP-005 acceptance, for the PC ledger)

- Compile: every `.psc` under `scripts/Source/SkTr/` compiles with the pinned compiler, without `-release` and `-final`; one script also compiled with `-release` for `docs/parts/WP-005/compile-flags.md` (P-01; FH-1 shows what to expect).
- In game (`plan/03` §6; Papyrus logging on in the dev profile): the log has exactly one `[Core] init <EditorID>` line per quest, `SkTr_Core` first and the other ten in the order above, after each of: a new game from the menu with the plugin on (the ten appear once the home ship exists, after the tutorial), a mid-save install, five reloads, quit to desktop and load. Copy each log to `tests/gates/WP-005/evidence/<scenario>.log` and run `node tools/gates/wp-005/check-init-log.mjs <log>...` (drafted and proven on fixtures here).
- Each reload writes exactly one `[Core] version check when=load ... action=none` line.
- With `SkTr_G_DebugMode` 1, `SkTr_MSG_Debug_Loaded` shows on load (screenshot).
- Journal screenshot: none of the eleven quests shows.

## 5. Open points for the bor session

- [Unverified] Script folder rule with the pinned compiler (top-level `SkTr:<Name>` in `SkTr\`, helpers in `SkTr\<System>\`). The lint keeps a top-level `SkTr:<X>` and a folder of `SkTr:<X>:*` helpers from coexisting until the compile shows the pair works (rule PAP-COLLIDE).
- [Unverified] `Event Actor.OnPlayerLoadGame(Actor akSender)` as a remote handler on a Quest script compiles and fires (signature form as vanilla `SQ_PlayerShipScript` uses for `Actor.OnHomeShipSet`; the Astroneer mod uses this exact call, per the final audit's web facts §3); and whether it fires on the load that adds the plugin (the code does not depend on it).
- [Unverified] Whether Core's first pass sees `Game.GetPlayerHomeSpaceShip()` as None during the new-game tutorial (expected: yes, so the ten init lines follow once the Frontier is the home ship; D167 wants nothing of ours before the tutorial ends).
- [Unverified] Timers survive a save and load (vanilla relies on it); Core restarts its init timer from the load event anyway.
- [Unverified] Hidden quest control and constant-global behaviour (above).
