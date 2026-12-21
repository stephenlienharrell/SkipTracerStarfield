# WP-014 capture prototype: design, log lines, open questions

Written by leaf-wp-014.1 (cloud, 2026-12-20). Gates G-19 (player capture transport, F-40) and G-59 (hunter survival,
F-27). The bor run: `docs/parts/WP-014/bor-run.md`; its ledger: `tests/gates/WP-014/leaf-wp-014.2.md`; the results
page the bor run writes: `docs/parts/WP-014/gate-results.md`. Nothing here is decided in the game yet: every engine
claim below is READ (from the vanilla Papyrus sources or the plan) or INFERRED until the bor sessions run.

## What the prototype is

A dev-only plugin `SkTr_Proto_WP014.esm` (records-as-code: `tests/gates/WP-014/bor/harness/records/proto014.yaml`, its
own config and lock, FormID block 000F00-000FFF, master `Starfield.esm` only, no vanilla record overridden). It lives
only in the MO2 mod `SkTr-Proto014` on bor and is never committed (only hashes). It holds:

- `SkTr_Proto014_Core` with `SkTr_Proto014Core.psc`: stands in for `SkTr_Core` as the **owner of the one control
  lock** (one `InputEnableLayer`, created only when none is held; released on load when no capture is live; released
  first by the shutdown routine). The real owner in WP-050 copies this pattern into `SkTr_Core`.
- `SkTr_Proto014_Quest` with `SkTr_Proto014.psc`: the test driver, with seven aliases: `PlayerEssential` (Optional,
  Essential), `Hunter` (Optional, Essential), `Hostile0-2`, `QuestItem` (Optional, QuestObject), `Teammate`.
- A greeting topic said only while the global `SkTr_Proto014_G_Yield` is 1 (the yield test's dialogue target).
- A brig cell `SkTr_Proto014_Brig` with a floor, a light, a marker and a gear chest (a vanilla container base).

It reaches `SkipTracer.esm` only through `Game.GetFormFromFile` with the local IDs of `plugin/records/formids.lock.json`
(the hunter factions, the tier grunt templates of WP-044 and `SkTr_KW_Spawned`); check-harness and check-proto keep
them equal.

## The two capture methods (G-19, audit P-24)

- **Method A**: the player is forced into the alias `PlayerEssential` (flag Essential) only while a strike is live;
  the defeat is the player's `OnEnterBleedout` (a remote event registered from the quest script). Handler: `SetGhost`
  at once, then the capture.
- **Method B**: the plan asks for a conditioned ability (a magic effect at a health threshold). **Deviation:** the
  records generator cannot write MGEF/SPEL records (tools/records unsupported list), and no Creation Kit is used in this
  WP. The prototype uses the engine's own threshold event instead, `RegisterForActorValueLessThanEvent(player,
  Health, 25 %)` (READ: `ScriptObject.psc`), which is also no polling and fires from the engine's damage path. It is
  at least as quick as an ability condition, so if it misses a one-hit kill, an ability would too (INFERRED). For the
  session to survive a B miss, `PlayerEssential` is filled during B trials as a safety net; a bleedout that arrives
  before the threshold event is logged `detect=net` and counts as a B miss.

Threats, `Repeats` (5) each: three hostiles (grunts of the hostile pool, plus a driver that takes 15 % health every 2 s
after 20 s, so every trial ends in a defeat), three frag-grenade explosions at full health (vanilla EXPL
`fragGrenadeExplosion`), a 120 m fall (`SetPosition` up), a one-shot (`DamageValue` of three times current health
plus 100, the boss one-shot stand-in). A method is usable only if it caught every defeat and no death happened.
`check-session.mjs --part methods` chooses A if A is usable, else B, else fails (the G-19 fallback, a player-chosen
surrender prompt, then applies; already pre-approved as the plan's fallback).

## The transport (one capture)

Handler: immune at once (`SetGhost(True)` before anything else) and mark the defeat. Then: the lock is taken from the
owner (`SetCaptureLive`, `LockControls`), `FadeOutGame` staying faded, the three hostiles disabled and deleted (and any
other loaded actor carrying `SkTr_KW_Spawned`), the gear moved to the brig chest (`RemoveAllItems(chest, True)`;
the vanilla source does not say what happens to a quest item, so the quest-item row measures where it ends up:
on the player or in the chest, either is kept), health and limbs reset, `MoveTo` the brig
marker, the alias cleared, fade in, `SetGhost(False)`, the lock released, the capture line. Then (test only) the gear
comes back and the player returns to the anchor for the next trial.

## Hunter survival (G-59)

A tier grunt (stand-in for a named hunter: the same mechanism, an alias flagged Essential) is forced into `Hunter`;
its `OnEnterBleedout` (remote event) sets it ghost, stops its combat, and it leaves by `Disable(True)` (a fade). Modes:
`hunt` (two D64 foes of the other pool attack it, plus a driver after 20 s), `explosive` (frag explosions only, no
driver), `teammate` (a teammate of the player lands the hits; the driver floors at 5 %). Every hit after the bleedout
is counted (`hitsafter`). The fallback (a health-threshold exit with a short immune window) is pre-approved
(MASTER-PLAN section 1.2 N20 (i), answered 2026-12-09) and applies only if B8 fails.

## The yield question (VO-18, F-31)

Five trials: the hunter yields (bleedout, ghost, combat stopped, the yield global set) while two hostiles stay alive,
then the player activates it. The line records whether the game opened dialogue (`indialogue`, `target`). Yes on all
five: the yield dialogue works as designed. No: F-31's Message-menu route applies (already in the plan as the fallback).
Partial: the orchestrator decides with the rows in the results page.

## The rows

From a fresh start (B7): quest items kept (a vanilla quest item stand-in held in the `QuestItem` alias), a killer in no
hunter faction (the audit probe actor; whether such a defeat should capture at all is a question below), a teammate
present (left alive, not in the brig, out of combat), the shutdown routine (releases the lock first). Across a save
(B10): a save with no capture live loads with controls free; a save during the fade loads, finishes the capture and
releases the lock. Save-bound (B13, Part D, needs saves): pilot seat on the ground and in space (hull at zero: does the
ship's Essential bleedout fire, `space_bleed`), mid-dialogue, a menu open, zero-g, a companion and 3 crew, a ship
interior.

## Log lines

Every line is `SKTR|H014|<kind>|<fields>` (or `SKTR|H014|START ...`, `SKTR|DONE|H014|...`), written to the user log
`SkTr_Proto014` and the Papyrus log. Bools are `yes`/`no` (or the engine's `true`/`false` for `move=`). The checker
reads them; check-harness H_READS keeps every read field printed and H_DESIGN keeps this list complete.

- `START` plan method trials repeats row: the session's plan copy.
- `ready|` p3d waited: the player's 3D is loaded.
- `forms|` core hunter hostile mate nonhunter kw expl brig marker chest ok: every form the driver reads.
- `where|` when interior cell planet space ship sit: where the player is (start, before each row).
- `trial|` n tag method threat maxhp net: a trial starts.
- `defeat|` n defeat detect hp by driver dead secs bleedafter hpnow: detect is bleedout, threshold, threshold-late,
  net or none.
- `capture|` n tag method threat ghost faded hostiles left items onplayer chest qitem health incell bleeding dead
  ghostend move lock essential secs: one capture's facts after the fade in.
- `return|` n back want ok: the gear came back for the next trial.
- `row|` n row ...: teammate (matedead matebrig matedist matecombat), shutdown (move lock live essential), a save-bound
  row (ready waited).
- `menu|` name opening: a menu opened or closed during a menu row.
- `hunter|` n mode spawned essential; `escape|` n mode bleed lasthit dead ghost hitsafter disabled standing driver secs.
- `join|` n was matecombat huntercombat hostile reaction dist: b23, the teammate and the hunter told to fight each other.
- `yield|` n indialogue talking target others otherscombat huntercombat playercombat.
- `save|` name kind live lock; `load|` kind (resumed, stale or none) and move lock ghost bleeding dead essential incell.
- `space|` n ship hullbefore hullafter bleed dead secs: the pilot-space row.
- `core|` init loadreg; `lock|` on, off or load (owner created reason had live layers move); `shutdown|` step what.
- `DONE` plan trials defeats captures deaths: the last line; the runner then quits the game.

## Stand-ins and deviations

- Method B is the engine threshold event, not a conditioned ability (no MGEF/SPEL in the generator, no CK).
- Named hunters are tier grunt templates in an Essential alias (the mechanism under test is the alias flag).
- The companion is a teammate grunt (`SetPlayerTeammate`), not a vanilla companion; the real companion and 3 crew are
  the save-bound `companion-crew` row.
- The MASTER-PLAN output "the prototype's SF1Edit text dump and hash under `proto/`" is replaced by the build record
  (hash of every plan copy, `tests/gates/WP-014/evidence/build.json`) and the cloud Mutagen read-back (check-proto);
  no SF1Edit run is in this WP's bor sheet. If the orchestrator wants the SF1Edit dump too, it is one more PC-free step.
- The `load <save>` console command in the startup bat is unverified in Starfield (plan/03 section 8.3); the load
  sessions log `load|kind=none` if it did nothing.

## Questions for Stephen (not decided here)

1. When a tier 1-3 strike is live and something that is not a hunter defeats the player (a creature, a fall, city
   security), should that be a capture or a normal death? The prototype captures, so B7 measures that it can; the
   story choice is yours.
2. Defeat in space (hull at zero): if the bor row shows the home ship's Essential bleedout fires, should a space
   defeat during a strike become boarding then capture, or stay a normal death? F-40 leaves this to WP-014; the
   evidence can say what works, not which you want.
3. Part D needs seven saves from the save library and, for the dialogue and menu rows, one key press by you (or a
   computer-use step). When should that run?
