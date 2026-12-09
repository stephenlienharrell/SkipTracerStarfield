# Fixture: planted faults for the WP-033 record-spec controls (not a spec)

Status: notes only (fault: the status marker and its gate list are missing).

## 6. Scenes and their owner scripts (fixture)

Rules for every scene:
1. **No stage the quest needs is set only by a scene phase.** Phase and action fragments never call `SetStage`. Every scene has an owner:
   - on scene end, sets the scene's result stage;
   - on the death or unload of any speaker alias (alias script events), stops the scene and sets the abort stage;
   - on its timeout, stops the scene and sets the result stage;
   - (fault: the stop-before-disable rule is missing)

5 scenes:

| Scene | Quest | Lines | Stagings | Owner script | Result stage (on end and on timeout) | Abort stage (speaker death or unload) | Timeout (s) | Stop before disable | Stage set by a phase |
|---|---|---|---|---|---|---|---|---|---|
| FX_SCN_ok | FX_Q | 1 voiced | comms | SkTr:Dialogue:SceneOwner | FX_ok_Done | FX_ok_Aborted | 20 | yes | none |
| FX_SCN_noabort | FX_Q | 1 voiced | comms | SkTr:Dialogue:SceneOwner | FX_noabort_Done | - | 20 | yes | none |
| FX_SCN_timeout0 | FX_Q | 1 voiced | comms | SkTr:Dialogue:SceneOwner | FX_t0_Done | FX_t0_Aborted | 0 | yes | none |
| FX_SCN_phase | FX_Q | 1 voiced | comms | SkTr:Dialogue:SceneOwner | FX_phase_Done | FX_phase_Aborted | 20 | yes | Stage 20 |
| FX_SCN_nostop | FX_Q | 1 voiced | comms | SkTr:Dialogue:SceneOwner | FX_nostop_Done | FX_nostop_Aborted | 20 | no | none |

## 7. Player-choice phases with no audio (fixture)

| Rule | Value |
|---|---|
| phase ends | when the player picks a response; the phase waits for input with no timer of its own |
| hold before the next line | a short hold before the reply starts (fault: no time given) |
| timeout while waiting | the scene owner's timeout is paused while a player-choice phase waits for input |
| if G-26c passes | the referenced vanilla player line plays and the phase ends when its audio ends |

## 8. WHOLE rows in a filtered staging (fixture)

WHOLE rows with a filtered staging (VO-22): **3** in all: **2** story lines (fixture) and **1** minor-hunter lines (fixture).

| Staging | WHOLE rows |
|---|---|
| comms | 3 |

## 10. Voice-type assignments

| Speaker | Voice type | Voiced rows | Assignment source |
|---|---|---|---|
| Brask | `wrongvoicetype01` | 2 | fixture |
| Ghost | `genericmale01` | 1 | fixture |
| MIN01 Hob Callow | `spacermale03` | 1 | fixture |
