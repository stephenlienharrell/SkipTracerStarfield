# G-35 and the board scripts: what the vanilla sources say (WP-017, cloud read 2026-12-20)

Source: the public mirror of the vanilla script sources `github.com/rux616/modding-sf1-scripts-vanilla` at commit
`35607bebe68411be3ac9e962df0254244490470d` (game / CK 1.16.244), the same pin `tools/papyrus-check` uses (its cache
`tools/papyrus-check/.cache/vanilla/`). No vanilla file is copied into the project (D220): only the short excerpts
below, each re-checked against the pinned file by `tools/gates/wp-017/check-g35.mjs` (an excerpt line that is not in
its file fails the gate). The bor run (leaf-wp-017.2 B1) hashes the CK's own extracted sources against the hashes in
the table, so a different game version shows up before any session.

Evidence tags: **READ** = in the source text (excerpt given); **INFERRED** = reasoned from it, to be confirmed by the
bor sessions named in brackets; **RECORDS** = from the xEdit exports in `research/xedit-lookups/`.

| File (under `Scripts/Source/`) | SHA-256 (LF line ends) |
|---|---|
| `SFBGS003/SFBGS003_WantedPosterQuestScript.psc` | `894e111bb15f0b004fc84fb53e3a3a227f68c400bf1a65a9b79f2dadbe0beefa` |
| `SFBGS003/SFBGS003_SQ_WantedPostersQuestScript.psc` | `36efb76981168acc4ed08c8c28b8d2ee1438bc362b661b0dcd5dbba45cd18534` |
| `SFBGS003/SFBGS003_WantedPosterRefScript.psc` | `df72d9e51fae612e0bbb27f7ff3c90aeb9253d569a2f560af32f4375c1e2ba98` |
| `SFBGS003/SFBGS003_RotateCarouselScript.psc` | `7da8e81a42686336bd0f2c62f8d02b863f37ab6f7dfe35d5c1c1734c20e35a48` |
| `MissionParentScript.psc` | `7796de099020900e7200fcc1634fcb20286a362e4d1843688800bdbadfcb01c1` |
| `MissionQuestScript.psc` | `713e5b4b03c3ff7745637ee00c61ee782be0a8af28aac7e9b465c8934611536e` |
| `MissionBoardActivatorScript.psc` | `898c4d765a99470f2b260a81b39f2369d1eb9833158a9bf43e36b4eb98647575` |

## Q1 What the poster system does with the MISC

Answer: a quest carrying `SFBGS003_WantedPosterQuestScript` hands its `WantedPoster` MISC to the system quest when
its own `AddPosterStage` is set, and the system quest puts the item into the display container with `AddItem`; on
`BountyCompletedStage` (or an override quest's stage) the `CompletedPoster` MISC is added the same way. The poster
on the board is a displayed item; activating it reaches the system quest through `SFBGS003_WantedPosterRefScript`,
a script on the MISC base, so a poster of ours must keep that script (our copy of the SFTA00 poster does: kind Copy
keeps the source's scripts). READ.

- READ SFBGS003/SFBGS003_WantedPosterQuestScript.psc: "if auiStageID == AddPosterStage"
- READ SFBGS003/SFBGS003_WantedPosterQuestScript.psc: "SFBGS003_SQ_WantedPosters.PrepareBountyArrayAndPoster(self, WantedPoster)"
- READ SFBGS003/SFBGS003_WantedPosterQuestScript.psc: "SFBGS003_SQ_WantedPosters.AddCompletedWantedPoster(CompletedPoster)"
- READ SFBGS003/SFBGS003_SQ_WantedPostersQuestScript.psc: "WantedPosterQuestArray.Add(QuestToAdd)"
- READ SFBGS003/SFBGS003_SQ_WantedPostersQuestScript.psc: "BountyBoard.AddItem(WantedPoster)"
- READ SFBGS003/SFBGS003_SQ_WantedPostersQuestScript.psc: "BountyBoard.AddItem(CompletedPoster)"
- READ SFBGS003/SFBGS003_WantedPosterRefScript.psc: "SFBGS003_SQ_WantedPosters.WantedPosterActivated(self)"

Accepting: the poster's MISC base is matched to the registered quest, that quest's `BountyAcceptedStage` is set, the
quest leaves the array and the poster reference is deleted. READ.

- READ SFBGS003/SFBGS003_SQ_WantedPostersQuestScript.psc: "If (WantedPosterQuestArray[i].WantedPoster == WantedPosterRef)"
- READ SFBGS003/SFBGS003_SQ_WantedPostersQuestScript.psc: "MatchingQuest.SetStage(MatchingQuest.BountyAcceptedStage)"
- READ SFBGS003/SFBGS003_SQ_WantedPostersQuestScript.psc: "PosterToActivate.Delete()"

So each of our boss contracts needs its own MISC (the match is by base object), and the quest's five Mandatory
properties: `AddPosterStage`, `BountyAcceptedStage`, `BountyCompletedStage`, `WantedPoster`, `CompletedPoster`, plus the
autofill `SFBGS003_SQ_WantedPosters` (tools/gates/wp-017/check-proto.mjs checks the prototype quest sets all six).

## Q2 The prerequisites (SFTA00, MiscPointer 400 and 1000)

Answer: the prerequisites gate **accepting** a poster, not **showing** it. `PrepareBountyArrayAndPoster` adds the item
with no check at all, so a quest of ours that sets its AddPosterStage early would put a poster on the HQ board that
the player cannot take yet. Activating a poster before MiscPointer stage 400 shows the MiscPointer message; for any
quest but MiscPointer itself, before SFTA00 is completed it shows the SFTA00 message. Accepting the first poster sets
MiscPointer's completed stage (1000). READ. Consequence for F-50 (D133): our quest itself must wait for
`SFTA00.IsCompleted()` before it sets AddPosterStage; the prototype gates the same way (bor B8: no poster before the
synthetic SFTA00 completion, one after). INFERRED design, tested on bor.

- READ SFBGS003/SFBGS003_SQ_WantedPostersQuestScript.psc: "elseif !SFBGS003_MiscPointer.GetStageDone(SFBGS003_MiscPointerPreReqStage)"
- READ SFBGS003/SFBGS003_SQ_WantedPostersQuestScript.psc: "elseif MatchingQuest != SFBGS003_MiscPointer && !SFTA00.IsCompleted()"
- READ SFBGS003/SFBGS003_SQ_WantedPostersQuestScript.psc: "SFBGS003_MiscPointer.SetStage(SFBGS003_MiscPointerCompletedStage)"

The record values (400, 1000, the SFTA00 and MiscPointer quests, the HQ display REFR FD00F9CE) are the system quest's
properties. RECORDS (`research/xedit-lookups/4_wanted_posters_system_quest.txt`).

## Q3 The slot limit

Answer: the scripts set no limit. `WantedPosterQuestArray` is an unbounded script array and posters are plain
`AddItem` calls. The visible limit is the display: a BGSDisplayCase with three slots and the CarouselDisplayCase
keyword (RECORDS: CONT FD00F8ED, filter FLST FD00F900 = keyword SFBGS003_BountyBoard_DisplaySlot), cycled by the two
buttons, each calling the native `RotateCarouselDisplayCase` on the display reference named in its own Const property.
READ for the scripts; how many posters the carousel holds beyond three is a bor question (B11 adds three posters to
our Key copy and cycles it). A Papyrus array is capped at 128 entries (handbook §5.2), far above any number of
contracts we post.

- READ SFBGS003/SFBGS003_SQ_WantedPostersQuestScript.psc: "SFBGS003_WantedPosterQuestScript[] WantedPosterQuestArray"
- READ SFBGS003/SFBGS003_RotateCarouselScript.psc: "ObjectReference Property DisplayCase Mandatory Const Auto"
- READ SFBGS003/SFBGS003_RotateCarouselScript.psc: "DisplayCase.RotateCarouselDisplayCase(1)"

Because the vanilla button's display is a Const property of the button record, a vanilla button placed at The Key
would rotate the HQ display. Our Key copy uses our own button base with the vanilla script dropped, linked to our
display at runtime (SetLinkedRef) and handled by our script (bor B11, B14, B18).

## Q4 Whether a quest from another plugin registers

Answer: yes. The system quest accepts any quest that carries the script and calls in with itself; nothing checks the
quest's plugin, and the sfta01-06 Creations use exactly this from their own plugins (RECORDS). Our quest needs
SFBGS003.esm as a master, which D214 allows. READ.

- READ SFBGS003/SFBGS003_SQ_WantedPostersQuestScript.psc: "Function PrepareBountyArrayAndPoster(SFBGS003_WantedPosterQuestScript QuestToAdd, MiscObject WantedPoster)"

Removal (F-72, WP-137): the system quest's array keeps our quest after our plugin is gone. In a save without our
plugin the entry is None, and `FindMatchingQuest` reads `.WantedPoster` on it the next time any poster is activated,
which logs a Papyrus error and continues (the loop goes on while MatchingQuest is None). Our poster items leave the
container with the plugin. There is no function to remove an entry except accepting the poster, so Prepare to
uninstall cannot clean it (INFERRED; WP-137 removal test). Recorded as a known residue for the runtime-changes list.

## Q5 The completed poster and the override quest

Answer: `OverrideBountyCompletedQuest` lets a poster quest wait for another quest's stage through
`RegisterForRemoteEvent(..., "OnStageSet")` and stops the poster quest when it fires. READ. This also answers RT-32
for WP-024: vanilla listens to another quest's stages this way (already noted in `7_script_sources.md`).

- READ SFBGS003/SFBGS003_WantedPosterQuestScript.psc: "RegisterForRemoteEvent(OverrideBountyCompletedQuest, \"OnStageSet\")"

## Q6 G-02: does a board need a runtime registration in MissionParentScript data

Answer, from the source: **yes, for a working board entry; and it must be redone on every load.**

1. The board's reset sends one story event per entry of `MissionTypes` (the mission-type keyword); a node of ours
   under a vanilla branch fires on whatever event its conditions accept. READ.
2. A reset stops the running, not-accepted missions it knows of: only the quests in `missionQuests`. A quest of ours
   that is not in that array is never stopped by a reset, so once started it stays on the board and its node cannot
   start it again (a stale job). READ (StopMissions), INFERRED consequence (bor B9, B10, B16, B17 measure it: the shared-event
   variant is stopped by the harness instead).
3. Completion and failure index `MissionTypes` by the quest's own `MissionType` number. READ.
4. `MissionTypes` and `missionQuests` are `Const` properties. Their values come from the plugin that wins the parent
   quest's record, not from the save, so an `Add` at runtime is expected to be lost on load. INFERRED (the one shipped
   board mod redoes its registration on every load, plan/01 F-51 [Src]); bor B15 reads the arrays right after the
   load, before re-registering.
5. A node of ours that shares the vanilla event keyword sits after the vanilla node: the first quest node that starts
   a quest takes the event unless it "Shares event", and the Trackers nodes do not share it (RECORDS). So a shared-event
   node of ours only starts when the vanilla node starts nothing. Our own keyword, added to `MissionTypes`, gives our
   node its own event and leaves the vanilla event alone. INFERRED from the SSE Story Manager model (handbook §4.1);
   bor B9, B10, B21, B22 count both variants over 20 refreshes.

- READ MissionParentScript.psc: "MissionType[] property MissionTypes auto const"
- READ MissionParentScript.psc: "MissionQuestScript[] property missionQuests const auto"
- READ MissionParentScript.psc: "theMissionType.missionTypeKeyword.SendStoryEvent(akLoc=resetLocation)"
- READ MissionParentScript.psc: "if theMission.IsRunning() && (theMission.PlayerAcceptedQuest == false || bShutDownAll)"
- READ MissionParentScript.psc: "MissionType theMissionType = MissionTypes[missionTypeIndex]"
- READ MissionQuestScript.psc: "SetStage(ReadyStage)"

The board UI is `Game.ShowMissionBoardMenu` with the activator's optional filter keyword and faction id (7 = Trackers
Alliance, 5 = Crimson Fleet); which running quests it lists is engine side. A copy of a vanilla board quest keeps its
mission-type keyword field (QUST field, Mutagen `MissionTypeKeyword`), so it is listed where the vanilla quest is
(INFERRED; a look at the board is listed for Stephen in `bor-run.md`). READ for the call:

- READ MissionBoardActivatorScript.psc: "Game.ShowMissionBoardMenu(MissionBoardFilterKeyword, FactionID)"
- READ MissionBoardActivatorScript.psc: "MB_Parent.ResetMissions(bShutDownUnstarted=false, bShutDownAll=false, resetLocation=myResetLocation, resetLocationOverride = AlwaysResetOnLoad)"

## Q7 G-02: where a new node goes without touching a vanilla node

Answer: a quest node record names its parent and its previous sibling, so a new node that names a branch and that
branch's last child is appended with no edit to either (RECORDS: every node in `5_sm_nodes_all.csv` has PNAM and
SNAM). The last child of `MissionBranch_TA` (FD000057) is `MissionNodeBounty_TA` (FD000058). For the base
`MissionBranch` (00015302) the chain among Starfield.esm and SFBGS003.esm ends at `MissionNodeSupplyOptional`
(001941F8); SFBGS003.esm put its own `MissionBranch_TA` into the middle of that chain by overriding
`MissionBranchGeneric`'s previous sibling, which a plugin of ours must not do (D26). Shattered Space's
`SFBGS001_MissionBranch_HV` also names 001941F8 as its previous sibling, so on a game with that DLC two nodes already
claim the same place: the same situation as our plugin B test (bor B21-B22 run both load orders). RECORDS
(`tests/gates/WP-017/fixtures/missionbranch-children.json`, taken from the export; check-proto.mjs recomputes the last
child from it).
