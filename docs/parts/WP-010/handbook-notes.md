# Handbook notes from WP-010 (read-only lookup pass, cloud leaf 010.1)

For the orchestrator to merge into `general/bethesda-modding-handbook.md`. General lessons only: no story, no personal paths. Evidence levels:
- PROVEN: run and seen.
- READ: read in source or data.
- REPORTED: someone else's finding.
- INFERRED: reasoned, not yet run.

SF1Edit has not run for this leaf. Its behaviour below is READ or INFERRED until leaf 010.2.

## Handbook notes

- **Creation Kit fragment file names give quest EditorIDs and FormIDs without opening any tool.** The pattern is `QF_<EditorID>_<FormID>.psc`. The EditorID part is cut at 25 characters. A DLC fragment name can carry a prefix that is not in the EditorID (`QF_SFBGS003_SFTA00_...` is quest `SFTA00`). A fragment file can also keep an older quest name: two different quests have fragment files with the same name. Treat the name as a lead, and confirm the EditorID with a record read. [READ: vanilla script mirror]
- **Vanilla Starfield listens to another quest's stages with `RegisterForRemoteEvent(<quest>, "OnStageSet")` and `Event Quest.OnStageSet(...)`.** That is enough to react to a vanilla quest stage from a mod script without overriding the vanilla quest. [READ: SFBGS003_WantedPosterQuestScript]
- **The main quest keeps a per-playthrough Artifact record in Papyrus.** `StarbornTempleQuestScript.currentPlaythroughArtifacts[i].HasAcquiredArtifact` is set by `SetPlayerAcquiredArtifact(i)` and rebuilt in OnQuestInit on each new playthrough. Vanilla scripts read it by casting the quest. The global `MQUndiscoveredTemples` rises on each acquisition and falls on each temple found, so it is not a count. [READ; a mod reading the array is INFERRED until compiled and run]
- **Starfield quest groups hold child groups (dialogue, scenes, topic infos).** An xEdit script that looks for SCEN, DIAL or INFO records has to walk into the QUST group's subgroups, not only the top group of that signature. [INFERRED from the first-pass dumps; leaf 010.2 confirms]
- **The plugin kind is in the header record flags.** SF1Edit names them (`Master;Localized;Medium` on SFBGS003.esm, flags 0x481; the medium bit is 0x400). The plugin-local ID is the low 6 hex digits for a full master, 4 for a medium plugin (FD slot) and 3 for a small one (FE slot). [PROVEN on bor for SFBGS003.esm; the small-plugin bit 0x100 is INFERRED]
- **A dialogue or record export made one plugin at a time does not give load-order FormIDs for DLC plugins.** Two plugins can show the same index byte (all six sfta plugins showed `FD01`). Keep only the plugin-local ID plus the plugin name from such exports. [READ: the export's own IDs]
- **In JvInterpreter, avoid writes to an indexed TStringList property.** Change a counter in a list with `Delete(i)` followed by `Insert(i, value)` instead of `list[i] := value`. Avoid `Ord(True)` too, since it gives -1. [INFERRED for the indexed write; REPORTED for Ord]
- **A read-only xEdit lookup run is checked on both sides.**
  - Before the run, generate the scripts from a data list, check them statically for write calls (one scan in Node, one in the runner), and test the parser on fixture reports built from the same list.
  - After the run, require an END line in each report, so that a run cut short fails instead of returning "not found" for the rest.
  - Snapshot the game and MO2 folders before and after, comparing hashes where you can afford them and size plus time where you cannot. [INFERRED method; the static half is PROVEN in the cloud]
