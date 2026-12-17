# Handbook notes from WP-044 (hunter factions, grunt templates)

General lessons for `general/bethesda-modding-handbook.md` (the builder added a short "Lessons from WP-044" section
there). No story, no personal paths. Evidence: PROVEN (run and seen), READ (read in source, docs or dumps), INFERRED
(reasoned, not yet run).

- Mutagen 0.54.4 (Starfield): a new `LeveledNpc` has `Entries == null` and a new `Outfit` has `Items == null`; adding
  to them throws a NullReferenceException. Initialise first: `(l.Entries ??= new ExtendedList<LeveledNpcEntry>()).Add(e)`.
  [PROVEN: the generator's first write failed, then passed]
- What Mutagen 0.54.4 writes for a Starfield LVLN: LVLD (chance none, float percent), LVLM (max count, byte), LVLF
  (flags, uint16), LLCT (entry count) and then one 12-byte LVLO per entry: level int16, 2 unused, FormID, count int16,
  chance none byte, 1 unused. An NPC template's TPLT may hold the LVLN's FormID; an OTFT's INAM is a plain FormID array.
  [PROVEN: bytes parsed in a cloud xunit test; the game reading them is the WP-044 bor session, not yet run]
- A spawn template NPC on top of a leveled list: set "use template actors" for everything except Factions and Keywords,
  so the spawned actor keeps your own faction and marker keyword while face, stats, AI and inventory come from the
  vanilla leveled actor. [READ: Mutagen's NpcConfiguration flags; INFERRED game behaviour, bor session tests it]
- Starfield Papyrus has no bitwise operators (`Math.LogicalAnd` does not exist); keep flag sets in a `Bool[]` made once
  in `OnQuestInit`. Starfield's `Actor` has no `GetActorBase`; use `GetBaseObject()` or `GetLeveledActorBase()`.
  [READ: Starfield script sources; PROVEN: the compile check refused the bitwise call]
- Spawn into a fixed alias slot without a race: reserve the slot in your own guarded flag, `PlaceActorAtMe(base,
  levelMod, None, False, True, True)` (not persistent, disabled, delete-when-able), `SetOutfit` while disabled,
  `ForceRefTo`, release the flag, then `Enable()`; at cleanup read the reference into a local, clear the alias, then
  `Disable()`/`Delete()` the local and read back `IsDisabled()`/`IsDeleted()`. Keep no Actor in a script variable.
  If Utility.Wait is off limits, settle a spawn/cleanup overlap with a per-slot clear counter taken at the reservation
  and compared at the release (a changed count means: remove your own spawn, never enable it). [READ: vanilla
  setOutfitForRefAlias and PlaceActorAtMe usage; PROVEN for the living path on 3 of 4 slots in a bor session]
- Starfield NPCs have two outfits: the default outfit (DOFT) and the space outfit (SOFT; SF1Edit labels it "Space
  Outfit", Skyrim's sleep-outfit slot). `Actor.SetOutfit(o, True)` sets the space outfit although the parameter is
  still named abSleepOutfit. An NPC templated with Inventory from vanilla actors keeps their space outfit; to dress a
  spawn reliably set both, `SetOutfit(o, False)` and `SetOutfit(o, True)`. [READ: SF1Edit NPC_ dumps; vanilla UC08,
  SFBGS038 and MQStarbornEmissary scripts call SetOutfit(spacesuit outfit, true); PROVEN: with only the default
  outfit set, two Crimson Fleet spawns were not in the suit; INFERRED: the space outfit is why; the both-outfits fix
  awaits its bor re-run]
- Spawning two mutually hostile factions on top of each other in a test makes them fight at once; a test that needs
  living actors must make them essential (`Actor.SetEssential(True)`, reference only) and log `IsDead()`, otherwise a
  death looks like a failed cleanup when the cleanup leaves bodies to the engine. Make every log line your evidence
  filter must keep name your script (e.g. include `Self`). [INFERRED from a bor session: one of four spawns was left
  undisabled after cleanup, which the cleanup code only does for a dead actor; that run did not log IsDead]
- Starfield's `PlayerFaction` is FACT `01C21C` in Starfield.esm. [READ: SF1Edit dump]
- Positive-control fixtures as committed one-line edits of the real spec or script (find/replace, applied to a temp
  copy at check time) never drift from the file they guard, unlike hand-copied bad files. [PROVEN: 45 controls here]
- A recolour cannot be done in records alone: it needs new materials or textures plus new armor records. Route suits
  through your own outfit records from day one, so the recolour later swaps outfit items with no script change.
  [INFERRED]
