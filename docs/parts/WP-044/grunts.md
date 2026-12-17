# WP-044 grunts: design notes, proposals and open questions

Written by leaf-wp-044.1 (cloud, 2026-12-17). Records: `plugin/records/wp044-grunts.yaml`. Script:
`scripts/Source/SkTr/Encounters/GruntSlots.psc`. Bor run: `docs/parts/WP-044/bor-run.md`. Evidence words: PROVEN (run
and seen), READ (read in source, docs or dumps), INFERRED (reasoned, not yet run). Picks marked **[Proposed]** are the
builder's and wait for Stephen; nothing here is story content.

## What was built

| Record | What | Source |
|---|---|---|
| `SkTr_Fac_TrackerHunters`, `SkTr_Fac_FleetHunters`, `SkTr_Fac_Freelancers`, `SkTr_Fac_MantisPool`, `SkTr_Fac_Recruited` | our five F-23 factions, hidden from the player; Tracker-side and Fleet-side are mutual enemies (D64 crossfire); no other relation, none to a vanilla faction (F-23: relations to vanilla factions are set at run time; `PlayerFaction` never) | F-23, D64 |
| `SkTr_KW_GruntTier1`, `SkTr_KW_GruntTier2` | tier markers on the templates | F-22 |
| `SkTr_LL_Grunt_T1_Tracker`, `_T1_Fleet`, `_T2_Tracker`, `_T2_Fleet` | our own leveled NPC lists over vanilla leveled actors; no vanilla list is edited | F-22 |
| `SkTr_Grunt_T1_Tracker`, `_T1_Fleet`, `_T2_Tracker`, `_T2_Fleet` | the fixed tier templates: NPC records templated on our lists, taking everything from the list except **Factions and Keywords**, so each spawn is in our pool faction and carries `SkTr_KW_Spawned` (P-29) and its tier keyword | F-22, D24, P-29 |
| `SkTr_Outfit_Grunt_Tracker`, `SkTr_Outfit_Grunt_Fleet` | faction suits put on at spawn | D78 |
| `SkTr_Test_GruntSlots` | test quest (not start-game enabled) with four Optional reference alias slots and `SkTr:Encounters:GruntSlots` | section 2.7 |

`SkTr_KW_Spawned` itself is WP-006's record; this branch carries a stand-in copy (`plugin/records/wp006-kw-spawned.yaml`,
same EditorID and FormID 000A14 as `wp-006-cells`); see `merge-notes.md`.

### How a grunt is spawned and removed (`SkTr:Encounters:GruntSlots`)

1. `SpawnGrunt(slot, tier, pool, at)` refuses an invalid or filled slot (D24: a filled slot is never overwritten), a
   missing template, and a template without `SkTr_KW_Spawned` (P-29), before it places anything.
2. `at.PlaceActorAtMe(template, levelMod, None, False, True, True)`: not persistent, initially disabled, delete when
   able (E-10, F-22). [READ: Starfield `ObjectReference.psc` signature; vanilla quests place leveled actors this way]
3. `Actor.SetOutfit(suit, False)` and `Actor.SetOutfit(suit, True)` while still disabled: the suit becomes both the
   default outfit and the Starfield space outfit (see "Bor run 1 findings"), then `ForceRefTo` into the slot alias, then
   `Enable()` (only if no cleanup cleared the slot meanwhile, step 5).
4. `ClearSlot` / `CleanupAll`: read the reference into a local, clear the alias; a living grunt is disabled and deleted
   from that local, each read back (`IsDisabled`, `IsDeleted`) and retried once, with a Warn line if the engine still
   refuses; a dead one is left to the engine (delete-when-able) unless the caller asks for the watchdog path
   (P-21/RT-06: bodies stay lootable). Whether cleanup may run (`CanCleanup`) is WP-048's encounter logic.
5. No Actor is kept in a script variable (RT-34); counts are read from the slots. A guard covers only the script's own
   flags (section 2.4 rule a): two callers can never fill one slot; no slot can be reserved while `CleanupAll` runs
   (`bCleaning`); every clear of a slot is counted, and a spawn that was placing when its slot was cleared sees the
   count change at its release, empties the slot again and is never enabled. No `Wait` (PAP-WAIT): nothing waits.

D24 in code terms: the only placement call is `PlaceActorAtMe` of one of the four fixed template properties; nothing
reads another actor's base (`check-slots.mjs` S_SPAWN, S_D24, with fixtures that must be flagged).

## Bor run 1 findings (leaf-wp-044.2, 2026-12-17, 16/19; fixed on this branch, re-run 2 pending)

**B11, the Crimson Fleet grunts did not wear `Spacesuit_CrimsonFleet_Assault_NOTPLAYABLE` (001ED06D); the Tracker
grunts did wear theirs.** Cause: Starfield NPCs have two outfits, the default outfit (DOFT) and the **space outfit**
(SOFT, labelled "Space Outfit" by SF1Edit) [READ: SF1Edit dump of `CF_Delgado` (Starfield.esm 00015399): `DOFT -
Default Outfit = Outfit_Delgado`, `SOFT - Space Outfit = Outfit_Spacesuit_CrimsonFleet_Delgado`; `Crew_Elite_MathisCastillo`
has the same suit 001ED06D in its SOFT]. `Actor.SetOutfit(o, abSleepOutfit)` still carries the Skyrim parameter name,
but its second form sets the space outfit [READ: vanilla `QF_UC08_002062C3` `HadACT.SetOutfit(Outfit_Spacesuit_UCMarine_NoHelmet,
true)` next to `ActorShouldShowSpacesuitCosmetic_AV`; `MQStarbornEmissaryActorScript` `SetOutfit(Outfit_Spacesuit_...,
abSleepOutfit=true)`; `QF_SFBGS038_CREW_EliteCrew_M` `SetOutfit(SFBFS038_Outfit_Spacesuit_Elite_Muria, true)`]. Our
templates take Inventory (outfits included) from the vanilla leveled actors, and the first build set only the default
outfit, so a grunt shown in its space outfit wore the vanilla one [INFERRED for which outfit each grunt showed: the run
logged only `suit=no`; why the engine showed the space outfit for the Crimson Fleet actors and not for the Spacer /
mercenary ones is not read (their SOFT is not in the dumps; the Tracker suit may simply be what both of theirs show)].
Fix: `SetOutfit(suit, False)` and `SetOutfit(suit, True)`, so whichever outfit the engine shows is ours. Not the
check: the check still decides `IsEquipped(001ED06D)`. The look line now also logs helmet, 3D, combat and death, so
re-run 2 shows the state if it still fails.

**B14/B15, slot 3's grunt (tier 2 Fleet) was out of its alias but not disabled or deleted; audit after = 1.** Cause:
it was **dead** at cleanup, and `ClearSlot` leaves a dead grunt to the engine by design (P-21/RT-06; delete-when-able
removes it once the player is away, which never happened in the 20 s the harness waited at the player). The four
grunts were spawned together at the player and the Tracker-side and Fleet-side factions are enemies (D64), so they
fought for the 10 s settle time. [INFERRED from the code and the log: with `removed=4` the reference was not None, and
`ClearSlot` has exactly one path that clears the alias without `Disable()`, the dead-body branch; a `Disable()` of a
living reference cannot leave `IsDisabled()` false, and no Papyrus error was logged in the cleanup second. Not PROVEN:
run 1 did not log `IsDead`, and the `[Enc] grunt slot 3 cleared; body ... left to the engine` Info line was dropped
by the evidence filter, which keeps only lines with "sktr", "error" or "warning".] It was not a spawn race: the harness
calls `SpawnGrunt` and `CleanupAll` from one thread, and slot 3 had been spawned 11 s before cleanup. Fixes: the harness
makes each grunt essential right after its spawn (they still fight, so the suits are still checked in combat, but
cannot die) and logs `dead=` on its look and gone lines; every `[Enc]` slot line now names the quest (so the evidence
filter keeps it). Hardening asked for by the orchestrator, kept although it was not this run's cause: cleanup reads the
reference into a local before `Clear()` and never from the alias after it, reads back `IsDisabled`/`IsDeleted` and
retries once, refuses reservations while `CleanupAll` runs, and a spawn that overlapped a clear of its slot removes its
grunt instead of enabling it. Two asks were done differently: the reference is not held in a script array (RT-34 and
gate S_REFVARS forbid Actor/ObjectReference script variables; the function-local copy is independent of the alias),
and cleanup does not wait for spawns (PAP-WAIT forbids `Utility.Wait` outside SkTr/Test; the clear count makes a late
spawn clean up after itself instead).

Open for WP-048: a grunt killed in a fight stays (as a lootable body) until the engine unloads it; `dbg audit` counts it
meanwhile. The F-22/P-21 acceptance already says this; the encounter's audit check must allow for bodies.

## [Proposed] picks (for Stephen)

- **Tier/pool templates.** Tier 1 "Opportunist" (D07): Tracker pool = vanilla Spacer recruit/charger/assault
  (`LvlSpacer_*_Aggro`, 1691E2/1691E3/1691E5), Fleet pool = Crimson Fleet recruit/charger/assault (15E25F/15E262/15E264).
  Tier 2 "Professional": Tracker pool = hostile-human mercenaries (`LvlHumanHostile_Assault/_Charger/_Heavy/_Support`,
  375AA4/375AA6/375AB9/375ABD), Fleet pool = Crimson Fleet assault/heavy/sniper/support (15E264/15E261/15E25E/15E25D).
  FormKeys and EditorIDs READ from the SF1Edit dumps under `research/xedit-lookups/raw/`.
- **Level modifiers.** `PlaceActorAtMe` level mod 0 (easy) for tier 1, 1 (medium) for tier 2.
- **Suits.** Tracker pool: the SFBGS003 "Trackers Alliance Spacesuit" (`5441:SFBGS003.esm`); Fleet pool: the vanilla
  "Pirate Assault Spacesuit" and its helmet (`1ED06D`/`1ED06C:Starfield.esm`, NOTPLAYABLE variants).
- **FormID block.** WP-044 = 000B00-000BFF, the next free block after WP-006's (no WP-044 block was in the config).

## Recolour: what is left for art (D78 "factions are recoloured vanilla suits")

Text-only records cannot recolour a suit: a recolour needs new material files (or material swaps pointing at new
textures) and an armor addon / armor record that uses them, which is an asset step (WP-012 art pipeline, its
`assets/manifest.sha256` entries and the Archive2 texture archive). What WP-044 does instead, the closest text-only
approach: each pool wears one vanilla suit chosen to read as that side (the Trackers Alliance suit; the Crimson Fleet
pirate suit), set through our own outfit records, so a later recolour only swaps the outfit's items for our recoloured
copies (one record edit per outfit, no script change). Needed from art: per pool, the colour scheme (Stephen), the
material swaps or textures, and the new ARMO/ARMA records (CK or generator, once the generator writes ARMO, which it
does not yet).

Two engine details to watch: `SetOutfit` on a freshly placed, still disabled actor applies before it is enabled
[PROVEN for the default outfit: bor run 1, both Tracker grunts]; and the suit shown may be the actor's space outfit,
which `SetOutfit(suit)` alone does not change [the cause of bor run 1's B11; now both are set].

## Open questions (decisions not made here)

1. **FormID block** 000B00-000BFF for WP-044: confirm or move (before any hand-off save; the lock would be renumbered).
2. **Pools vs F-22.** F-22 names the pools "Tracker freelancers, Fleet crews, Spacer Mantis pool". The tier-1 Tracker
   list uses vanilla Spacer actors as a stand-in for "freelancers"; should the Mantis pool own the Spacers, and which
   vanilla leveled actors should Tracker freelancers use? (Lists change; templates, slots and script do not.)
3. **Mantis pool and Freelancers.** `SkTr_Fac_MantisPool` and `SkTr_Fac_Freelancers` exist with no grunt templates yet:
   which tiers draw from them, and what are their relations to the Tracker/Fleet factions (none are set)?
4. **Display names.** The grunts show their vanilla template's name ("Spacer", "Crimson Fleet ..."), because BaseData
   comes from the list. Should grunts get our own names (needs a name decision; then BaseData leaves the template flags)?
5. **Hostility to the player.** No faction is hostile to the player in the records; F-23/P-33 say hostility is set at
   run time without `PlayerFaction`. Which mechanism WP-048 uses (aggression on spawn, a player-side faction of ours
   such as `SkTr_Fac_FleetMarked`) is open there.
6. **Tier 3 and 4** templates (Reckless, Open contract) are out of WP-044's scope (tiers 1-2); the same pattern extends.
7. **Weapons.** Tier weapon sets (F-22 punch list) come from the vanilla templates' inventories for now.
