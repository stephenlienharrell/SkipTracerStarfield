# WP-017 prototype: boards, the poster script and runtime placement (design, sessions, log lines)

WP-017 answers four gates with a throwaway prototype on bor (MASTER-PLAN WP-017; plan/01 G-01, G-02, G-29, G-35):

- **G-35** what the vanilla poster and board scripts do: read in the cloud, `g35-poster-scripts.md`.
- **G-01** a quest of ours carrying the vanilla `SFBGS003_WantedPosterQuestScript` puts our poster on the Trackers
  Alliance HQ display, with zero overrides, only once SFTA00 is done.
- **G-02** jobs of ours on the Trackers board (`MissionBranch_TA`) and the Key board (`MissionBranch` with
  `MB_PlayerInTheKey`), appended as last children with no vanilla node touched; a second plugin doing the same; both
  load orders; vanilla jobs still offered over 20 board refreshes; whether a runtime registration in the board's
  `MissionParentScript` data is needed and whether it survives a load.
- **G-29** objects placed at runtime (PlaceAtMe) at HQ and The Key persist across save/load and a cell reset; the
  placement routine is idempotent and places nothing when its anchor is disabled; a display copy with two cycle
  buttons at The Key, linked at runtime.

Nothing here ships. The two plugins are built on bor only, never committed (binaries stay on bor), and switched on
only for the WP-017 sessions (`tools\pc\sktr_game.py` adds them to `plugins.txt` for the session and restores it).

## The two plugins (records as code)

`SkTr_Proto_WP017.esm` (A, `tests/gates/WP-017/bor/proto/`) and `SkTr_Proto_WP017b.esm` (B, `.../protob/`), both
in WP-017's FormID block 001300-0013FF with their own locks, masters exactly Starfield.esm + SFBGS003.esm. Every
record is new: the generator's new kind **Copy** duplicates a vanilla record as a new record of ours (Mutagen
`DuplicateInAsNewRecord`, game data needed, so only on bor) and the writer refuses any record that belongs to
another plugin (`E_OVERRIDE`). `tools/gates/wp-017/check-proto.mjs` holds the rules.

| Record (A) | Kind | What for |
|---|---|---|
| `SkTr_Proto017_Harness` | Quest, start-game, script `SkTr_Proto017` | the test driver (below) |
| `SkTr_Proto017_PosterQuest` | Quest, vanilla script `SFBGS003:SFBGS003_WantedPosterQuestScript` | G-01: AddPosterStage 10, BountyAcceptedStage 20, BountyCompletedStage 100, posters = our copies, system quest 007A0E |
| `SkTr_Proto017_Poster`, `_PosterDone` | Copy MiscItem of the SFTA00 posters (followed through `SFBGS003_MiscPointer`'s `WantedPoster`/`CompletedPoster` properties) | our poster items, keeping the poster ref script |
| `SkTr_Proto017_Display` | Copy Container of the Wanted Poster Display 00F8ED | G-29 / Key board copy |
| `SkTr_Proto017_Button` | Copy Activator of the cycle button 006C08, script dropped | runtime-linked buttons |
| `SkTr_Proto017_Probe` | Copy MiscItem 1E78FB, script dropped | the cell-reset control (non-persistent) |
| `SkTr_Proto017_KW_TA`, `_KW_Key` | Copy Keyword | our own board event keywords |
| `SkTr_Proto017_MissionTA`, `_MissionTAShared` | Copy Quest of SFBGS003 board quest 00004A | jobs on the Trackers board |
| `SkTr_Proto017_MissionKey`, `_MissionKeyShared` | Copy Quest of `MB_Steal01Far_CFR03` 19B984 | jobs on the Key board |
| `SkTr_Proto017_NodeTA` | Copy SMQN of `MissionNodeBounty_TA`: parent `MissionBranch_TA` 000057, previous sibling its last child 000058, event keyword ours | own-keyword node |
| `SkTr_Proto017_NodeTAShared` | same, previous sibling `NodeTA`, vanilla keyword | shared-event node (control of the starvation question) |
| `SkTr_Proto017_NodeKey`, `_NodeKeyShared` | Copy SMQN of `MissionNodeSteal` (keyword AND `MB_PlayerInTheKey`): parent `MissionBranch` 015302, previous sibling 1941F8 | the Key board |

Plugin B holds only its own two keywords, two quests and two own-keyword nodes, appended after the **same** vanilla
nodes (000058 and 1941F8): two plugins claiming the same place, the situation of any two board mods (and of
Shattered Space's `SFBGS001_MissionBranch_HV` already, `g35-poster-scripts.md` Q7).

The ship-card part of G-29 takes the plan's item route (plan/01 G-29 fallback: no placed objects in the player's
ship; a card is an item in the inventory or a container), so no ship-builder test is run here.

## Sessions (leaf-wp-017.2, `docs/parts/WP-017/bor-run.md` Part B)

| Session | Start | Plugins | Runs |
|---|---|---|---|
| S1 | `coc SFBGS003TrackersAllianceHQ` (fresh character, SFTA00 not done) | A then B | RunFresh: poster, TA board x20, HQ placement, The Key placement + buttons + cycling + anchor test, Key board x20, save `SkTr_WP017_S1`, quit |
| S2 | `load SkTr_WP017_S1` | A then B | RunLoaded (on OnPlayerLoadGame): registration read before re-registering, every placed object/link/poster, cycling, Key board x5, HQ, TA board x5, then 31 days away from The Key and from HQ in turn (cell reset) and every object again |
| S3 | as S1 | **B then A** | RunFresh again: the other load order (its save overwrites S1's; it runs after S2) |

A board refresh = game time +25 h (GameDaysPassed, else `Game.PassTime`), the shared-keyword quest stopped when not
accepted, `MissionParent.ResetMissions(True, False, <player location>, True)`, then each quest's ready stage read.
A probe (a plain misc copy placed non-persistent and held by nothing) sits next to each anchor: if it is gone after
31 days, the cell did reset and the placed objects' survival means something; if it is still there, the reset half is
not shown (the session checker says so instead of passing).

## Log lines

The harness writes to the user log `SkTr_Proto017` (`Debug.TraceUser`, copied by sktr_game.py to
`tests/gates/WP-017/evidence/session-<s>/SkTr_Proto017.user.log`). Facts only; `tools/gates/wp-017/check-session.mjs`
decides. Bools print as True/False; forms as `[Type <EditorID (FormID)>]`.

```
SKTR|P017|START phase=fresh|loaded [fallback=..] pluginb=<bool> gametime=<days>
SKTR|P017|ready|p3d=<bool> waited=<s> cell=<cell> loc=<location>
SKTR|P017|forms|poster=.. posterquest=.. display=.. button=.. probe=.. hqboard=.. keyanchor=.. kwta=.. kwkey=.. bta=.. bkey=..
SKTR|P017|poster|stage=pre sfta00=<bool> started=<bool> count=<n> before=<n> mp400=<bool> mp1000=<bool>
SKTR|P017|poster|stage=synthetic route=complete|setstage2000 sfta00=<bool>
SKTR|P017|poster|stage=post sfta00=<bool> started=<bool> count=<n> running=<bool> system=<bool>
SKTR|P017|posterboard|when=<w> count=<n> done=<n> questrunning=<bool>
SKTR|SHOT|<name>                      (the runner takes one window capture: poster_front, poster_back, key_before, key_after)
SKTR|P017|reg|board=ta|key when=before|registered|afterload mp=<parent> types=<n> quests=<n> vanilla=typesX/questsY own=.. b=..
SKTR|P017|board|<ta|key>|i=<n> vanilla=<ready count> vlist=<per quest 1/0> own=1|0 shared=1|0 b=1|0|na loc=<location>
SKTR|P017|skip|tag=refresh|reset-key|reset-hq want=<days> moved=<days> route=gdp|passtime
SKTR|P017|place|tag=<t> slot=<n> result=placed|kept|anchor_off|anchor_moved|none [ref=.. cell=..]
SKTR|P017|placecount|tag=hq|key count=<n>     and    tag=<when> hq=<n> key=<n> buttons=<n>
SKTR|P017|keydisplay|items=<n> left=<bool> right=<bool>
SKTR|P017|anchoroff|slot=<ref or None> anchorenabled=<bool>
SKTR|P017|cycle|button=left|right linked=<bool> samedisplay=<bool> n=<total>
SKTR|P017|cyclecheck|when=<w> slot=<n> button=<ref> fired=<n>
SKTR|P017|slot|when=<w> slot=<n> ref=<ref>|none deleted=<bool> disabled=<bool> samecell=<bool> moved=<units> linked=<bool|na> items=<n>
SKTR|P017|probe|cell=hq|key when=<w> count=<n> loaded=<bool>
SKTR|P017|move|to=hq|key
SKTR|P017|save|name=<save>
SKTR|DONE|P017|phase=fresh|loaded cycles=<n>
```

## Assumptions to confirm on bor (INFERRED until the sessions run)

- `coc SFBGS003TrackersAllianceHQ` from the main menu starts a character in the HQ cell (cell EditorID RECORDS:
  `research/xedit-lookups/4_wanted_posters_system_quest.txt`); the ready line shows the cell.
- `SFTA00.CompleteQuest()` (or `SetStage(2000)`) marks SFTA00 completed for the poster gate (the poster line shows
  the route taken).
- Moving GameDaysPassed (0x39, assumed) moves `GetCurrentGameTime`; otherwise `Game.PassTime` is used (skip line).
- `Game.RequestSaveByName` (DebugOnly; works because nothing is compiled with -release) writes `SkTr_WP017_S1.sfs`
  into the Saves folder, and `load SkTr_WP017_S1` in the startup bat loads it. The save stays there afterwards.
- A board copy's quest keeps its `MissionTypeKeyword`, so the board UI lists it; no session opens the board UI (a
  look at the board is listed for Stephen in `bor-run.md`).
