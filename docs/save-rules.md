# Save rules

Rules that keep players' saves safe across installs, updates, NG+ and uninstall (F-03). Source: `plan/MASTER-PLAN.md` §2.4, §2.8, §2.9 and §2.10; `research/hunter-memory/part-b-saves-ngplus-uninstall.md` §6 (save-safety checklist); decisions D26 and D126. Seeded by WP-003 on 2026-12-09. WP-005 adds the guard rules and the final-audit rules in detail (§2.4, §2.8); WP-059's update matrix turns each result into a rule here. Changes go through `docs/parts/WP-NNN/save-rules.md`.

A rule here is binding on every script and record. Lints in WP-007 and WP-080 check the ones a scan can decide.

## 1. Data, not bodies

1. Hunter memory lives in **data**: a struct array on `SkTr_Memory`, a quest that has no aliases and is never stopped or restarted. Bodies and ships are transient. (§2.10, P-10)
2. Named hunters are a fixed pool of CK-placed actors in `SkTr_HoldingCell`, re-enabled or moved, never a new `PlaceActorAtMe` body per sighting. The holding cell never resets.
3. Grunts spawn into fixed alias slots and are deleted after the encounter. Spawned ships use `abDeleteWhenAble = true` and `abForcePersist = false`; aliases and variables are cleared, then the ship is deleted. At most 1 or 2 live hunter ships.
4. `SetLinkedRef(..., abPromoteParentRefr = false)` for every temporary link.
5. No Actor, ObjectReference or ship variable or array outside aliases in an encounter script. Never hold refs in arrays longer than an encounter; store an index or an ActorBase instead.
6. No array of ours passes 100 entries (script arrays cap at 128).

## 2. Versioning and migration

1. `SkTr_Memory` holds `DataVersion` (int) beside the struct array it versions; `SkTr_Core` drives the steps. On `OnQuestInit` (once per start; never `OnInit`, which can run more than once per save) and on `OnPlayerLoadGame` (registered once, by Core) it runs stepwise `Migrate(n -> n+1)`.
2. Structs are append-only. Never rename or retype a property, struct member or script.
3. A fix build that changes properties, structs, aliases or quest start flags raises `DataVersion`.
4. New aliases on a running quest are filled by script in `Migrate()`, never by CK fill.
5. Restartable alias quests (`SkTr_Roster`) are separate from the memory quest (`SkTr_Memory`). Every alias that can hold a named hunter is Optional, Allow Disabled, Allow Dead, Allow Reserved, never reserves and carries no packages.
6. A plugin version global is compared with a script version constant on load; a mismatch stops the systems with one Message (plugin and archive out of step).
7. Every new system checks that its forms are not None and stops itself if they are.

## 3. Start-up and events

1. One bootstrap: only `SkTr_Core` acts at game start; the other quests start inert and Core calls each one's `Init()` in this order: Settings, Compat, Ledger, Memory, Roster, Sides, Director, Device, Alerts, Debug, retrying on a short timer until the player and the home ship exist.
2. Events and timers only; no polling loops. Keep the Papyrus budget low: event-driven work and batching.
3. Every time window stores its absolute due time. Timers are only wake-ups: on wake and on load the code compares now with the due time and never restarts a running window. A deadline that runs out during a wait or sleep is deferred with a 24-hour grace.
4. Config is Const properties or globals our scripts never write.
5. Anything that must survive the Unity (NG+) sits on the player as an actor value or perk, never in a global.

## 4. Shared state and locks (§2.4, detailed by WP-005)

1. `LockGuard` wraps only reads and writes of that script's own variables: no latent call, no call into another SkTr script, no `Message.Show` inside a guard.
2. Fixed lock order: Ledger, Memory, Roster, Director, or one `LockGuard a, b` statement.
3. Copy out, unlock, then act.
4. `TryLockGuard` for anything a menu calls.

## 5. Vanilla state and uninstall

1. No vanilla record is overridden (D26). Runtime changes to vanilla state (faction relations, quest-state reads) are made by script, each listed as a row in `docs/runtime-changes.md` with the vanilla default read in SF1Edit and its restore call.
2. Faction relations are written only between a vanilla faction and one of **our** factions; the player joins or leaves our faction. No call takes `PlayerFaction`; `SetPlayerEnemy` is never used.
3. `SkTr:VanillaState` is the only script that registers for or polls vanilla quests, and it drops its registrations in `Shutdown()`.
4. "Prepare to uninstall" (D126, F-72) runs every system's `Shutdown()`, returns every `docs/runtime-changes.md` row to its default, and ends with a "save, then uninstall" Message. Turning off a layer's feature flag runs the same steps for that layer.
5. The readme and the Nexus page say: uninstalling mid-playthrough requires the shutdown option first; going back to a save from before the install is safest.
