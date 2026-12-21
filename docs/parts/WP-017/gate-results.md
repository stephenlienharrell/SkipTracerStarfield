# WP-017 gate results: G-01, G-02, G-29, G-35 (part for docs/gate-results.md)

Leaves: cloud `tests/gates/WP-017/leaf-wp-017.1.md` (2026-12-21), bor `tests/gates/WP-017/leaf-wp-017.2.md` (run
sheet `docs/parts/WP-017/bor-run.md`; not yet run). What the prototype is: `prototype.md`. The orchestrator merges
this file into `docs/gate-results.md`; after the bor run, the "Answer" lines below are filled from the gate-check
output (`tests/gates/WP-017/evidence/gate-check-leaf-wp-017.2.txt`) and the session tokens.

"Akila HQ" in the WP-017 acceptance is the Trackers Alliance HQ cell `SFBGS003TrackersAllianceHQ` (FD000A2B), which
holds the vanilla Wanted Poster Display REFR FD00F9CE (RECORDS: `research/xedit-lookups/4_wanted_posters_system_quest.txt`;
the HQ is on Akila, REPORTED: `research/tracker-device-ui.md`). The Key's anchor in the prototype is the vanilla heading
marker `CFTheKey_InitialNovaScene01Ref` (REFR 0008CBD1 in `StationTheKeyShipInterior`, RECORDS:
`research/xedit-lookups/5_sm_board_nodes_full_dumps.txt`); the real board copy's spot near Shinya Voss (D130) is
WP-026's choice.

## G-35 poster script sources (cloud): **Answered**

`g35-poster-scripts.md`, held to the pinned vanilla sources by `tools/gates/wp-017/check-g35.mjs` (cloud G1, with
controls); bor B1 checks the installed game's sources hash the same. In short (READ unless marked):

- MISC handling: our quest hands its `WantedPoster` MISC to the system quest at its `AddPosterStage`; the system quest
  `AddItem`s it into the HQ display; the poster's base carries `SFBGS003_WantedPosterRefScript`, so each contract
  needs its own MISC that keeps that script (a copy of the SFTA00 poster does).
- Prerequisites: SFTA00 completed and MiscPointer stage 400 gate **accepting** a poster, not showing it; accepting the
  first poster sets MiscPointer 1000. Our quest must itself wait for `SFTA00.IsCompleted()` (SFTA00 ends at 2000).
- Slot limit: no script limit (unbounded array, plain AddItem); the display is a 3-slot carousel cycled by two
  buttons whose display is a Const property of the button base (so the Key copy needs its own button base).
- Other-plugin quests: registered like the sfta01-06 Creations; nothing checks the plugin. Residue after removal: a
  None entry in the system quest's array (INFERRED; WP-137 measures).

## G-01 our poster on the HQ display: **Open (bor)**

Question for the bor run: *Yes/No/Partial: does a quest of ours carrying the vanilla
`SFBGS003_WantedPosterQuestScript` put our poster on the Trackers Alliance HQ display only after SFTA00 is done, with
zero overrides?* Yes = B5 and B8 met; Partial = B8 met but Stephen's look at the `poster_front` capture does not
show it; No = B8 unmet (fallback: our own display copy at HQ, runtime-placed, plan/01 G-01).

Cloud: the poster quest sets every Mandatory property of the vanilla script (cloud G2); both prototype plugins build
with zero overrides against stand-in data (G3).

## G-02 jobs on the Trackers board and the Key board: **Open (bor)**

Question: *Yes/No/Partial: do quest nodes of ours appended as the last child of `MissionBranch_TA` (after
FD000058) and of `MissionBranch` (after 001941F8, gated by `MB_PlayerInTheKey`) give jobs on both boards, beside a
vanilla job at every one of 20 refreshes, beside a second plugin's nodes in both load orders, with no vanilla node
touched?* Yes = B2, B5, B9, B10, B16, B17, B21, B22 met. Partial = ours appear but a vanilla job is missing on some
refresh (starvation). No = our jobs never appear (fallback: our own board activator, plan/01 G-02).

Runtime registration (audit P-37): the source says yes (cloud reading, `g35-poster-scripts.md` Q6): a board reset
sends one story event per `MissionTypes` entry and stops only the quests in `missionQuests`; both are Const arrays, so
a runtime `Add` is expected to be lost on load (INFERRED). B15 records the fact after a load (`ta=kept|lost`); if
`lost`, the design is one registration function called from Core on init and on every load, a row in
`docs/runtime-changes.md` and removal in Prepare to uninstall (MASTER-PLAN WP-017 added clause; for WP-026).

## G-29 runtime placement: **Open (bor); ship card: item route taken**

Question: *Yes/No/Partial: do objects placed by `PlaceAtMe` (forced persistent) at HQ and The Key survive a save and
load and a cell reset, the routine placing once and nothing with the anchor disabled, the Key display copy's two
buttons linked at runtime and cycling?* Yes = B11, B14, B18 met. Partial = B11 and B14 met but B18's probe was not
gone (no cell reset shown). No = a placed object is lost (fallback: device pages and inventory items only).

The home-ship card: the plan's item route is taken (plan/01 G-29 fallback: a card is an item in ship cargo or the
inventory, never an object placed in the player's ship, whose interior is rebuilt by ship-builder edits and home-ship
swaps). No ship-builder test is run. This narrows G-29 for every later WP: placed objects only in vanilla cells
through the registry, never in the home ship.

## For Stephen

Nothing is needed before the bor run except "PC free" for Part B (about 40 min, no input). Afterwards a 5-minute look
at four window captures (`bor-run.md`, "For Stephen afterwards"). No story decision is taken here.
