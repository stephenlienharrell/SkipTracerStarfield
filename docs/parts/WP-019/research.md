# WP-019 cloud findings: cruise exit (G-18) and PCM overlays (G-30)

Leaf-wp-019.1, 2026-12-20. Evidence levels: **READ** = seen in the source named; **[Inferred]** = reasoned from it;
**[Unverified]** = the bor run (leaf-wp-019.2) decides. `tools/gates/wp-019/check-sources.mjs` re-reads every
upstream fact below; `check-vanilla-facts.mjs` re-reads the Story Manager facts from the committed excerpt.

Sources: vanilla Papyrus sources, mirror `rux616/modding-sf1-scripts-vanilla` at 35607beb (game / CK 1.16.244, the
commit `tools/papyrus-check` pins); xEdit `wbDefinitionsSF1.pas` (TES5Edit dev-4.1.6 at 286490d9); the WP-010 bor
SF1Edit Story Manager dump (`research/xedit-lookups/raw/sm_nodes.txt.gz`, excerpt
`tests/gates/WP-019/vanilla/sm-freelanes.txt`); Mutagen.Bethesda.Starfield 0.54.4 (the generator's pin), read by
reflection in the cloud; `research/events-and-hunt/events-and-feeling-hunted.md` (community PCM tutorial).

## 1. Cruise mode (G-18)

**What the engine offers (READ).**
- `Game.IsCruiseModeActive()` and `Game.IsCruiseModeControlsEnabled()` (native global).
- `InputEnableLayer.EnableCruiseMode(bool)`, `SetCruiseModeRequiresFarTravel(bool)`, `EnableFarTravel(bool)`,
  `IsCruiseModeEnabled()`. A layer is created with `InputEnableLayer.Create()` and removed with `Delete()`.
- `Event OnShipCruiseArrival()` on SpaceshipReference, ReferenceAlias, RefCollectionAlias and ActiveMagicEffect;
  `Quest.OnStoryChangeLocationEx(..., bool abIsSpaceCruiseEvent)`.
- **No function starts or ends cruise directly** (no `Exit/Stop/End...Cruise` native in Game, InputEnableLayer or
  SpaceshipReference; the source check has a positive control for that pattern).
- The cruise tutorial (`SFBGS00D_CruiseMode_Tutorial_Script`) hides cruise with its own layer:
  `InputEnableLayer.Create()` then `EnableCruiseMode(false)`, re-enabled after the tutorial.

**How the vanilla interdictions work (READ, SF1Edit and scripts).**
- Free Lanes (official master `SFBGS00D.esm`) added the SE branch `SFFL_SE_GeneralBranch_FreeLanes` under
  Starfield.esm's `SE_GeneralBranch`, **without overriding the parent** (its winner is still Starfield.esm): an
  official add-on hung a Story Manager branch under a vanilla branch by its own PNAM alone.
- Its quest node `SFFL_SE_FreeLanes_Interdictions` starts one of 25 quests: the four `SFFL_SE_JG04_B_*_Interdiction`
  quests and 21 older Starfield.esm space encounters (`SE_Player_KMK01_StarbornPatrol` among them). The Starborn
  interdiction `SFFL_SE_JG04_B_Starborn` hangs under `SFFL_SE_FreeLanes_KavnykSpecialRare`.
- Both Free Lanes branches test `GetEventData Value1` of the change-location event; that this is the cruise flag is
  [Inferred] from `SEScript.OnStoryChangeLocationEx(..., abIsSpaceCruiseEvent)`, which switches the quest into a
  "cruise POI" mode with a lifespan timer and waits for `OnShipCruiseArrival`.
- The interdiction quests' scripts do nothing with cruise: stage 10 starts a random timer, stage 100 calls
  `ActivateAttackingShip`, which is `EnableWithGravJump()` then `StartCombat(player ship)`. The CF interdiction has an
  alias `Alias_InterdictionSat`. So the drop out of cruise is done by the engine or by data (the satellite or the
  cruise POI), not by Papyrus [Inferred]. The SF1Edit lookups (bor A2) read the satellite alias's target.

**Consequence.** Our quest cannot reuse the vanilla nodes (they live in `SFBGS00D.esm`, which we may not master,
D214), and no native ends cruise. Three scripted routes are tested in game, in this order:
1. `layer`: an InputEnableLayer of ours with `EnableCruiseMode(False)` while cruise is active (the tutorial's call;
   whether disabling also ends an active cruise is [Unverified]);
2. `fartravel`: the same layer with `SetCruiseModeRequiresFarTravel(True)` and `EnableFarTravel(False)`;
3. `moveto`: the player's ship `MoveTo` itself (a teleport in place; likely ends any travel state [Inferred], with
   side effects, so it can only give Partial).
After the exit the harness brings in the vanilla arrival (a ship placed initially disabled, then
`EnableWithGravJump`), restores and deletes the layer (the cruise controls must come back: save safety), and waits
for the pilot to cruise again. A later tier-2/3 encounter can start from our own SM branch under Starfield.esm's
`SE_GeneralBranch` with the same Value1 condition (the Free Lanes pattern, no override); that is WP-048's design
choice, not tested here.

**Why a pilot (screen).** No call starts cruise, so the session needs someone flying (WP-141 map: WP-019 is a
computer-use block). The harness is passive until `IsCruiseModeActive()` is true, so it works the same with Claude's
computer use or Stephen at the keys.

## 2. PCM overlays (G-30)

**Records (READ, xEdit definitions; Mutagen 0.54.4 has the same three types).**
- `PCMT` (tree root): a child list (`PCCB` 'Nodes') of branches only, no parent.
- `PCBN` (branch): a child list (`PCCB`, branches or content nodes), conditions, keywords, and its own parent
  (`PRTN`) and previous sibling (`PRVN`).
- `PCCN` (content node): content `PCCC` (an overlay worldspace `WRLD`, a leveled pack-in `LVLP` or a pack-in `PKIN`),
  keywords, `PRTN` and `PRVN`; no child list. Placement rules live in the content's
  `BGSPlanetContentManagerContentProperties_Component` (density chance, times allowed, conditions).
- A quest location alias can request planet content (`ALPS` 'Planet Content Request' with a request keyword `LNAM`).

**The insertion question.** Unlike the Story Manager, a PCM parent lists its children. If the engine builds the tree
from the parents' lists, adding our node means overriding a vanilla branch (D26 forbids it); if it uses each node's
own `PRTN`, a new node alone is enough. Two tests answer it:
- bor A2 (text only): the SF1Edit lookups list every PCM node of every loaded file with its parent, its overriders and
  the parent's child lists; `check-lookups.mjs` reports how the official add-ons (Free Lanes, Shattered Space,
  Trackers Alliance) hang their nodes under Starfield.esm branches: **prtn-only** (some child is in no list and its
  file does not override the parent: the engine must use PRTN), **parent-list** (every add-on overrides the parent and
  lists its child), mixed or none.
- bor B1-B3: our own content node under a vanilla branch, with no override (B6 refuses any), and a probe activator
  inside our overlay that logs when the PCM placed it and its 3D loaded; five landings in the session.

**Why the Creation Kit.** The overlay (a terrain overlay worldspace or a pack-in, its location and the content
properties component) is editor content; the records generator does not write WRLD, PKIN, LCTN or PCM records, and
an overlay needs the CK's worldspace tools. Mutagen 0.54.4 can write PCBN and PCCN (READ by reflection), so the node
itself could later move to the generator; the overlay worldspace stays a CK step.

**Test aid not used for the gate.** The tutorial's console command `AddWorldSpaceToPlanetBiome` forces an overlay
onto a planet; it bypasses the PCM's choice, so the gated session never uses the console.

## 3. Answers the bor run gives (filled by leaf-wp-019.2, `tests/gates/WP-019/evidence/answer.json`)

| Gate | Question | Yes | Partial | No (fallback, gate table) |
|---|---|---|---|---|
| G-18 | Can our quest end the player's in-system cruise from script, with no vanilla edit? | `layer` or `fartravel` ended it, controls back, re-entry seen | only `moveto` ended it, or the controls or re-entry did not come back | no method ended it: standard tier-2/3 interdiction only |
| G-30 | Does a PCM content node of ours, with no vanilla override, place our overlay location on a planet? | the probe loaded in our location | the probe loaded, not in our location | not seen after 5 landings: hideouts as interiors from our map markers |

Partial answers go to WP-038 (gate review) with the evidence; none needs a story decision now.
