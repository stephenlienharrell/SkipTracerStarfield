# Rewards build spec: every reward, every amount, every name

Written by WP-036 (leaf-wp-036.1) on 2026-12-09. Feature blocks F-87 (reward ledger and pay), F-88 (signature uniques and drops), F-89 (reward ships and the Camulus module), F-90 (perks, titles and side ranks), F-91 (side rooms and the Ledger Wall), F-92 (converted hunters as crew), F-93 (ending rewards and band after) in `plan/01-technical-features.md`. Read by the reward WPs that build those features, by WP-040 (ledger), WP-071 (price sources), WP-107 (Open Season) and WP-111 (challenge contracts).

**Sources, in order of authority.** Decision rows in `story/decisions.md` (D178-D209, D222, D225, D228-D233, D234 and the older rows they cite) win over everything else. Then the spec `story/rewards/rewards-design-v1.md` (adopted by D178), the names file `story/rewards/item-names-v1.md` (approved by D191, completed by D222), the repo's `docs/roster.md` and `docs/tuning.md` (WP-031), `docs/patent-self-check.md` (WP-028) and the decided drafts in `story/content/` (D217, D220). Technique: `research/rewards/02-reward-implementation-tech.md`. WP-035's results had not landed when this was written; nothing here depends on them.

**What this sheet invents: nothing silently.** Every value cell names its source. Where no decided source gave a name or a number this sheet needs, the cell read "awaiting name" or "awaiting value" (D217), and the suggestion and its reason went to Stephen in §17. Stephen approved every §17 suggestion on 2026-12-09 ("rewards picks are good", decision D234), so every such cell now carries the D234 name or value, and each one cites D234. The list he approved also pointed him to the names (§4, §5, §10, §13) and the pay table (§2, §15, §16) of this sheet (WP-036 "Runs: S").

**Tags used in value cells.** `(D183 x1.15)`: the spec's §2 number times 1.15, rounded to the credit (every product is a whole number). `(vanilla)`: a vanilla value we read, never ours to tune, so it has no global. Every other number has a global (`SkTr_G_<Name>`, docs/naming.md) listed in §16, so tuning needs no rebuild (F-87).

## 1. Rules every reward follows

- **Self-only (D24, D41, D139; `docs/patent-self-check.md` DR-7).** A reward goes to the player. A hunter's drop, gear and ship reflect only that hunter's own history with the player: the set a boss drops is the stage *that boss* reached in *your* history with *that boss* (D181). No hunter gets loot, gear, a ship, a crew place or a rank because of what happened to another NPC; no hunter inherits a dead hunter's anything; the Broker never improves the next hunter because the last one fell. A crew perk changes only the player, the player's ship or the player's pay, never another hunter (D190; self-check G5). Nothing in this sheet reads or writes another hunter's record. No reward name or card text mentions another hunter or what happened to someone else (D139); the gate lint checks it.
- **Authored, not random (D178).** Named hunters drop hand-made items, never random legendaries. Minor hunters never drop signature gear, in v1 or later (D193). Template crews drop vanilla loot only, with no bonus credits (no farming, D178).
- **Never outscaled (D178).** A unique's quality tier (Calibrated, Refined, Advanced, Superior) is picked by player level at the drop; its name and effects never change (F-88).
- **Equal value, different coin (D178).** Kill, spare, convert and arrest pay about the same value in different coin (§3).
- **Nothing is lost for good (D178, D225).** Anything a hunter takes can be got back. A dead named hunter's body is looted as normal; signature items still on it when the body is parked go to the **Recovered effects** container opened from the device (D225).
- **Creations-safe (D26, D214).** Our own WEAP, ARMO, MISC, PERK, COBJ, CELL and FACT records; vanilla legendary effects referenced, never edited; nothing injected into any vanilla leveled list or FormList (F-87: `Revert()` would also strip other mods' entries). Masters Starfield.esm and SFBGS003.esm only. No SFSE. PC testing only (D205).
- **One pay function (F-87).** Every credit, item, perk and cost goes through `SkTr_Rewards`, which logs each payment.
- **Price is not pay (D228, D233).** Rewards never raise or lower your price except where a row says so (paydown, laundering, burn items, ending band resets). Killing one of our named hunters pays that hunter's purse and adds nothing to your price, in either price model (D228; `docs/tuning.md` PR-07). Per-mission price steps are `docs/tuning.md`'s (D233), not rewards.
- **Vanilla outcomes choose text only (D230, D232).** No reward here depends on a vanilla Crimson Fleet outcome (Burden of Proof evidence, Mathis, Rake, Estelle); those choose slate text only (D230). The first-mark dossier (D232) carries no reward.
- **Uninstall and NG+.** "Prepare to uninstall" lists every reward record you will lose and won't finish while your home ship is one of ours (D195). Nothing from our rewards carries into NG+ except Merriday's hidden recognition perk and the Slipped the Cuffs ranks (D186; still the G-14 test).

## 2. Pay scale (credits at player level 10, 30 and 60)

Vanilla scales quest pay by player level in four sizes (Small, Medium, Large, "Wow"). Our pay is the spec's §2 table **about 15% higher** (D183): each amount below is the spec's number times 1.15. Between the three anchor levels the pay function interpolates linearly; below level 10 it pays the L10 anchor, above level 60 the L60 anchor. Each cell gives the low end and the high end of the step. Which end a source pays is in the "Which end" column. If G-58 shows vanilla's reward-tier records can be read by reference, WP-087 compares them with these anchors and keeps ours unless Stephen says otherwise; the uplift itself is the global `SkTr_G_Pay_UpliftPct` (15).

<!-- wp036:table pay -->
| ID | Source | L10 | L30 | L60 | Which end | Spec row | Globals | Decisions |
|---|---|---|---|---|---|---|---|---|
| PAY-01 | Small mission: Tracker board contract, Fleet kiosk job, Eleos contract brought in | 2,875-4,600 (D183 x1.15) | 4,600-7,475 (D183 x1.15) | 6,900-10,350 (D183 x1.15) | low end for a Small job, high end for a Medium job (spec: Faction Small-Medium) | Small mission (Tracker board job, Fleet kiosk job) | SkTr_G_Pay_Small_L10_Lo, SkTr_G_Pay_Small_L10_Hi, SkTr_G_Pay_Small_L30_Lo, SkTr_G_Pay_Small_L30_Hi, SkTr_G_Pay_Small_L60_Lo, SkTr_G_Pay_Small_L60_Hi | D183, D32, D65 |
| PAY-02 | Story quest (one arc step) | 5,750-8,625 (D183 x1.15) | 9,200-12,650 (D183 x1.15) | 13,800-18,400 (D183 x1.15) | arc quest 1 low end, arc quest 2 the midpoint, arc quest 3 high end | Story quest (one arc step) | SkTr_G_Pay_Story_L10_Lo, SkTr_G_Pay_Story_L10_Hi, SkTr_G_Pay_Story_L30_Lo, SkTr_G_Pay_Story_L30_Hi, SkTr_G_Pay_Story_L60_Lo, SkTr_G_Pay_Story_L60_Hi | D183, D114 |
| PAY-03 | Minor named hunter purse, paid at the final defeat | 5,750-8,050 (D183 x1.15) | 9,200-12,650 (D183 x1.15) | 13,800-17,250 (D183 x1.15) | by the hunter's own tier: tier 1 low end, tier 4 high end, tiers 2 and 3 at one and two thirds (F-87 "purse by tier") | Minor named hunter, final defeat | SkTr_G_Pay_MinorPurse_L10_Lo, SkTr_G_Pay_MinorPurse_L10_Hi, SkTr_G_Pay_MinorPurse_L30_Lo, SkTr_G_Pay_MinorPurse_L30_Hi, SkTr_G_Pay_MinorPurse_L60_Lo, SkTr_G_Pay_MinorPurse_L60_Hi | D183, D193 |
| PAY-04 | Boss and story hunter purse, paid at the final defeat | 10,350-14,375 (D183 x1.15) | 14,950-20,700 (D183 x1.15) | 20,700-28,750 (D183 x1.15) | by the hunter's own tier: tier 1 low end, tier 4 high end, tiers 2 and 3 at one and two thirds; rivals and story hunters pay the tier-4 end | Boss hunter, final defeat | SkTr_G_Pay_BossPurse_L10_Lo, SkTr_G_Pay_BossPurse_L10_Hi, SkTr_G_Pay_BossPurse_L30_Lo, SkTr_G_Pay_BossPurse_L30_Hi, SkTr_G_Pay_BossPurse_L60_Lo, SkTr_G_Pay_BossPurse_L60_Hi | D183, D181 |
| PAY-05 | "Wow" pay (Elusive contract, Hollow Wake contract, Death Threat on a minor) | 14,375 (D183 x1.15) | 20,700 (D183 x1.15) | 28,750 (D183 x1.15) | one value: the top of the spec's boss row, which the spec matches to vanilla Faction "Wow" | Boss hunter, final defeat | SkTr_G_Pay_Wow_L10, SkTr_G_Pay_Wow_L30, SkTr_G_Pay_Wow_L60 | D183, D76, D206 |
| PAY-06 | Arc finale, each side (every ending bundle, §11) | 115,000 | 115,000 | 115,000 | flat, not level-scaled (D183) | Arc finale (each side) | SkTr_G_Pay_Finale | D183, D187 |

Notes. PAY-05 is derived, not quoted: the spec gives no separate "Wow" row, but it matches the boss purse row to vanilla Faction "Wow" (spec §2 "Vanilla match"), so "Wow" pay is that row's top value with D183's uplift. Stephen checks it with the pay table. The "Which end" picks of PAY-02 to PAY-04 are this sheet's reading of F-87 ("Named hunters carry a purse by tier") and are part of the same check.

<!-- wp036:table pay-mods -->
| ID | Modifier | Value | Globals | Source |
|---|---|---|---|---|
| PM-01 | Live capture on the Tracker board: alive bonus | +50% of the contract pay | SkTr_G_Pay_AliveBonusPct | D183, D32 |
| PM-02 | Live capture on the Tracker board: Astra | 1 Astra per live capture | SkTr_G_Pay_AliveAstra | D183 |
| PM-03 | Astra, vanilla worth (Stache trades 1/2/3 Astra for a Rare/Epic/Legendary item) | 5,000 (vanilla) | none: vanilla value | spec §2; research 01 §1.4 |
| PM-04 | The Key's fixer buys Astra (Fleet players can't use Stache, D83) | 3,000 credits each | SkTr_G_Pay_AstraFenceValue | spec §11, F-87 |
| PM-05 | *Big Score* vault cut | 5 Astra | SkTr_G_Pay_BigScoreAstra | D183 |
| PM-06 | Fleet pay keeps up with your Tracker price: base pay plus a cut that grows with your band | +10% of PAY-01 for each band of your Tracker price (D234, §17 V-03) | SkTr_G_Pay_FleetBandCutPct | D66, D234, spec §2 |
| PM-07 | Harrow's crew perk *Bring 'Em Breathing*: live captures on the board pay more | +10% of the contract pay | SkTr_G_Crew_HarrowCapturePct | D190, D222, spec §8 |
| PM-08 | Rhee's crew perk *Outbid*: board and kiosk-job pay | +10% of the job pay | SkTr_G_Crew_RheeJobPct | D190, spec §8 |
| PM-09 | Uplift over the spec's §2 table | 15% | SkTr_G_Pay_UpliftPct | D183 |
| PM-10 | Venator payoff (*Not Worth the Bounty*) | 1,000 credits per payoff (`docs/tuning.md` CO-03) | SkTr_G_Pay_VenatorPayoff | D198, D233 |

Fleet pay comes as credits and hot cargo to fence at The Key (spec §2); the hot cargo is vanilla contraband from the job's own container, not a new record.

## 3. What each named hunter drops, by how their story ends

One row per named hunter of `docs/roster.md` (slot IDs are the roster's). Endings (D31, D181): **Dead** = signature weapon and set at the stage that hunter reached + purse + the raid on their hideout or ship; **Broken** = they hand over the signature weapon as a trophy and leave, no purse, plus their ship's registration or a stash code; **Converted** = they join as crew and keep their gear (only the 4 tier bosses and the 2 rivals, D192); **Bought off** (any fight, D19) = nothing, and you paid the buy-off (`docs/tuning.md` CO-01); they remember it, self-only (D61). A minor drops its purse, its contract slate and the vanilla-based gear it wore, never a unique and never a legendary roll (D193, D178); its tier ship can be boarded and comes unregistered (D184).

<!-- wp036:table drops -->
| Slot | Name | Kind | Signature weapon | Signature set | Legendary roll | Dead | Broken | Converted | Ship to the player |
|---|---|---|---|---|---|---|---|---|---|
| SkTr_Slot_T1_Boss_Tolliver | Bram "Tick" Tolliver | tier boss | Short Leash | Dog Days Rig | none: authored set only (D178) | set at his stage + PAY-04 purse + raid (scrapyard moon) | Short Leash + *Dog Days* registration | crew (§6) | *Dog Days*, registered trophy (D184) |
| SkTr_Slot_T1_M01_Callow | Hob Callow | minor | none (D193) | none (D193) | never (D193) | PAY-03 purse + contract slate + worn vanilla gear | break slate, no purse | never (D192) | *Finders Fee*, unregistered when boarded (D184) |
| SkTr_Slot_T1_M02_Marsh | Della Marsh | minor | none (D193) | none (D193) | never (D193) | PAY-03 purse + contract slate + worn vanilla gear | break slate, no purse | never (D192) | *Kindling*, unregistered when boarded (D184) |
| SkTr_Slot_T1_M03_Pruett | Abel Pruett | minor | none (D193) | none (D193) | never (D193) | PAY-03 purse + contract slate + worn vanilla gear | break slate, no purse | never (D192) | *Second Chance*, unregistered when boarded (D184) |
| SkTr_Slot_T1_M04_Lund | Petra Lund | minor | none (D193) | none (D193) | never (D193) | PAY-03 purse + contract slate + worn vanilla gear | break slate, no purse; she hands back everything of yours | never (D192) | *Shiny Thing*, unregistered when boarded (D184) |
| SkTr_Slot_T2_Boss_Harrow | Ines Harrow | tier boss | Fair Warning | The Code | none: authored set only (D178) | set at her stage + PAY-04 purse + raid (Ecliptic outpost); her trophy item back from her body (D178) | Fair Warning + *Fair Warning* registration; trophy returned | crew (§6); trophy returned | *Fair Warning*, registered trophy (D184) |
| SkTr_Slot_T2_M05_Quell | Mara Quell | minor | none (D193) | none (D193) | never (D193) | PAY-03 purse + contract slate + worn vanilla gear | break slate, no purse | never (D192) | *Notice Served*, unregistered when boarded (D184) |
| SkTr_Slot_T2_M06_Vey | Ruslan Vey | minor | none (D193) | none (D193) | never (D193) | PAY-03 purse + contract slate + worn vanilla gear | break slate, no purse | never (D192) | *Two Jumps Back*, unregistered when boarded (D184) |
| SkTr_Slot_T2_M07_Sato | Emil Sato | minor | none (D193) | none (D193) | never (D193) | PAY-03 purse + contract slate + worn vanilla gear | break slate, no purse | never (D192) | *Off the Rack*, unregistered when boarded (D184) |
| SkTr_Slot_T2_M08_Adebayo | Bryn Adebayo | minor | none (D193) | none (D193) | never (D193) | PAY-03 purse + contract slate + worn vanilla gear | break slate, no purse | never (D192) | *Fare Collector*, unregistered when boarded (D184) |
| SkTr_Slot_T3_Boss_Pell | Augustin Pell | tier boss | Peace Dividend | Last Muster | none: authored set only (D178) | set at his stage + PAY-04 purse + raid (Colony War memorial) | Peace Dividend + *Remembrance* registration | crew (§6) | *Remembrance*, registered trophy (D184) |
| SkTr_Slot_T3_M09_Doss | Garrick Doss | minor | none (D193) | none (D193) | never (D193) | PAY-03 purse + contract slate + worn vanilla gear | break slate, no purse | never (D192) | *Open Door*, unregistered when boarded (D184) |
| SkTr_Slot_T3_M10_Ilves | Tamar Ilves | minor | none (D193) | none (D193) | never (D193) | PAY-03 purse + contract slate + worn vanilla gear | break slate, no purse | never (D192) | *Short Fuse*, unregistered when boarded (D184) |
| SkTr_Slot_T3_M11_Ardanza | Lazlo Ardanza | minor | none (D193) | none (D193) | never (D193) | PAY-03 purse + contract slate + worn vanilla gear | break slate (brig key), no purse | never (D192) | *Collateral*, unregistered when boarded (D184) |
| SkTr_Slot_T3_M12_Sorel | Dagny Sorel | minor | none (D193) | none (D193) | never (D193) | PAY-03 purse + contract slate + worn vanilla gear | break slate, no purse | never (D192) | *House Edge*, unregistered when boarded (D184) |
| SkTr_Slot_T4_Boss_Rhee | Lasko Rhee | tier boss | Market Rate | Premium Contract | none: authored set only (D178) | set at his stage + PAY-04 purse + stash + Camulus Fire Control (raid, Ecliptic depot) | stash code + Camulus Fire Control (D202); no ship | crew (§6) | none: the Camulus copy is never ownable and never sold (D184) |
| SkTr_Slot_T4_M13_Hale | Konstantin Hale | minor | none (D193) | none (D193) | never (D193) | PAY-03 purse + contract slate + worn vanilla gear | break slate, no purse | never (D192) | *Hold the Line*, unregistered when boarded (D184) |
| SkTr_Slot_T4_M14_Achterberg | Rosalind Achterberg | minor | none (D193) | none (D193) | never (D193) | PAY-03 purse + contract slate + worn vanilla gear | break slate (she leaves the medal), no purse | never (D192) | *Absolution*, unregistered when boarded (D184) |
| SkTr_Slot_T4_M15_Kael | Idris Kael | minor | none (D193) | none (D193) | never (D193) | PAY-03 purse + contract slate + worn vanilla gear | break slate, no purse | never (D192) | *Clean Hands*, unregistered when boarded (D184) |
| SkTr_Slot_T4_M16_Grey | Odalys Grey | minor | none (D193) | none (D193) | never (D193) | PAY-03 purse + contract slate + worn vanilla gear | break slate, no purse | never (D192) | *One More Round*, unregistered when boarded (D184) |
| SkTr_Slot_Rival_Varrick | Odile "Patience" Varrick | rival | Long Wait | Quiet Hours | none: authored set only (D178) | set at her stage + PAY-04 purse + *Vantage* (set piece, Stillwater) | Long Wait + *Vantage* registration | crew (§6) | *Vantage*, registered trophy (D184, closing-beats.md) |
| SkTr_Slot_Rival_Brask | Teodor "Tally" Brask | rival | Bad Penny | Tally Marks | none: authored set only (D178) | set at his stage + PAY-04 purse + *Bad Penny* (set piece, Ridgeback Relay) | Bad Penny + *Bad Penny* registration | crew (§6) | *Bad Penny*, registered trophy (D184) |
| SkTr_Slot_Mantis_Marrick | Joss Marrick | story hunter | Inheritance | Wake Captain | none: authored set only (D178) | set at his stage + PAY-04 purse + *Wake* (raid, wreck field) | last message + tip-off contact, no item (D166) | never (D166, D192) | *Wake*, registered trophy (D184, closing-beats.md) |
| SkTr_Slot_Betrayed_Plumb | Plumb | story hunter | Evaluation Revised | Collection Notice | none: authored set only (D178) | set at his stage + PAY-04 purse + *In Triplicate* (raid, Tracker waystation) | helmet left + slate | never (D192) | *In Triplicate*, registered trophy (D184, D233) |
| SkTr_Slot_Betrayed_Coyle | Marguerite "Mags" Coyle | story hunter | Rook's Debt | Sponsor's Due | none: authored set only (D178) | set at her stage + PAY-04 purse + *Good Word* (raid, Fleet hideout); paying her liability in person instead ends her hunt (`docs/tuning.md` CO-05) | slate + *Good Word* registration | never (D192) | *Good Word*, registered trophy (D184, D233) |
| SkTr_Slot_Starborn_Merriday | Hollis Merriday | story hunter | none: store-bought gear (spec §13, D90) | none (spec §13) | none (D90) | store gear + a slate of odd notes + PAY-03 purse at its tier-4 end (D234 Q-04) | "See you around." + slate | never (D192) | none: his Class B stays his (D90) |

Ship rules (D184, F-89). A registered trophy ship comes with `SpaceshipRegistration` set; captor and minor ships come unregistered and lower your effective tier until registered (D57, `docs/tuning.md` TM-04). A full fleet or too little Piloting gives credits from that hunter's purse row instead (F-89; G-52 decides the exact fallback). Boss ship classes stay A-C, never Class M. A hunter whose ship you took comes back in a replacement of their own (D60), self-only. Q-03, decided by D234: the spec names four registered boss ships, and the rivals' and story hunters' signature ships come registered too (D184's "signature ship, registered"), as `story/content/closing-beats.md` lists them in each Dead ending.

Merriday's purse: the spec gives him no purse row; Q-04, decided by D234: his purse is the minor purse (PAY-03) at its tier-4 end, matching his "store-bought" run-1 loot.

### 3.1 Hideout and signature-ship raids (D60, spec §3.4)

Ending a boss or story hunter for good raids their hideout or signature ship: a **stash** with credits and tier-appropriate authored gear (never random legendaries), **their books** (intel: Broker lot numbers, D108; any beaten boss or Dace Orrin also drops the midpoint books, D157), and **their signature ship** if you take the helm (table above). Stash credits: the minor purse (PAY-03) at that hunter's tier, as a percentage in `SkTr_G_Stash_MinorPursePct` (default 100; D234, §17 V-05); the escape books' stash (E-02) uses the same rule. The raid opens after a boss's 2nd escape (`docs/roster.md` §3, D220).

### 3.2 Harrow's trophy (spec §3.5, D178)

Harrow takes one item when you surrender to her. It is always on her alias: you get it back from her body, her hideout, or she returns it if you break or convert her. Never lost.

## 4. The 18 signature uniques (D181, D191)

9 weapons and 9 armour sets (helmet, suit and pack; a coat-style suit where the look is a coat), for the 4 tier bosses and the 5 story hunters Patience, Brask, Marrick, Plumb and Mags (D181). Names exactly as `story/rewards/item-names-v1.md` (D191). **Stages** follow each hunter's self-upgrade track in `story/content/dossiers.md` (the stage the hunter reached in your own history is the stage that drops, D181); every track adds pieces, so each piece is one record and the stage decides which pieces the hunter wears and drops. **Bases** are the plan (D220), each verified in xEdit (G-50) before the record is made; FormIDs go into this table when G-50 reads them. **Effects**: the spec §4 planned picks where it names them; the rest are picked from the vanilla legendary effect list once G-50 reads it. Legendary means 3 effects. **Tier method**: preferred, one record per piece with the quality OMOD attached at hand-off by player level; fallback if G-49 fails, four tier copies per piece in our own leveled list (F-88).

<!-- wp036:table uniques -->
| ID | Owner | Piece | Name | Base (plan; verify G-50) | Effects (plan) | Stages (dossiers.md self-upgrade track) | Tier method |
|---|---|---|---|---|---|---|---|
| U-01 | SkTr_Slot_T1_Boss_Tolliver | weapon | Short Leash | scrap shotgun | Staggering, Extended mag (spec §4); third effect picked at G-50 | stage 1 | quality OMOD at hand-off; G-49 fallback four tier copies |
| U-02 | SkTr_Slot_T1_Boss_Tolliver | set | Dog Days Rig | crooked welder's mask, patched work suit, scrap pack | Bounty Hunter effects vs bounty targets on the mask (spec §4); the rest picked at G-50 | stage 1 mask; stage 2 suit; stage 3 pack | quality OMOD at hand-off; G-49 fallback four tier copies |
| U-03 | SkTr_Slot_T2_Boss_Harrow | weapon | Fair Warning | Ecliptic rifle | Hitman, Furious, Space Adept (spec §4) | stage 1 | quality OMOD at hand-off; G-49 fallback four tier copies |
| U-04 | SkTr_Slot_T2_Boss_Harrow | set | The Code | visor with her code etched inside, ex-Ecliptic suit and pack | Sentinel on the visor (spec §4); the rest picked at G-50 | stage 1 suit; stage 2 visor; stage 3 pack | quality OMOD at hand-off; G-49 fallback four tier copies |
| U-05 | SkTr_Slot_T3_Boss_Pell | weapon | Peace Dividend | UC service rifle, Narion-era | Instigating, Titanium Build, Explosive (spec §4) | stage 1 | quality OMOD at hand-off; G-49 fallback four tier copies |
| U-06 | SkTr_Slot_T3_Boss_Pell | set | Last Muster | UC officer helmet with veteran stripes, worn Marine suit, pack | picked at G-50 | stage 1 suit; stage 2 helmet; stage 3 pack | quality OMOD at hand-off; G-49 fallback four tier copies |
| U-07 | SkTr_Slot_T4_Boss_Rhee | weapon | Market Rate | Ecliptic heavy weapon | Furious, Bounty Hunter, Frenzy (spec §4) | stage 1 | quality OMOD at hand-off; G-49 fallback four tier copies |
| U-08 | SkTr_Slot_T4_Boss_Rhee | set | Premium Contract | Ecliptic command helmet, suit, pack | picked at G-50 | stage 1 suit; stage 2 helmet; stage 3 pack | quality OMOD at hand-off; G-49 fallback four tier copies |
| U-09 | SkTr_Slot_Rival_Brask | weapon | Bad Penny | boarding pistol | picked at G-50 | stage 1 | quality OMOD at hand-off; G-49 fallback four tier copies |
| U-10 | SkTr_Slot_Rival_Brask | set | Tally Marks | helmet with Tracker codenames scratched in (the fixed list in §13), Fleet boarding suit, pack | picked at G-50; the helmet is a pure trophy, best on a wall (spec §4) | stage 1 suit; stage 2 helmet; stage 3 pack | quality OMOD at hand-off; G-49 fallback four tier copies |
| U-11 | SkTr_Slot_Rival_Varrick | weapon | Long Wait | overcharged long rifle | Hitman, Extended range (spec §4); third effect picked at G-50 | stage 1 | quality OMOD at hand-off; G-49 fallback four tier copies |
| U-12 | SkTr_Slot_Rival_Varrick | set | Quiet Hours | hood and visor that never shows her face, Tracker suit, pack | picked at G-50 | stage 1 suit; stage 2 hood and visor; stage 3 pack | quality OMOD at hand-off; G-49 fallback four tier copies |
| U-13 | SkTr_Slot_Mantis_Marrick | weapon | Inheritance | Spacer cutter rifle | picked at G-50 | stage 1 | quality OMOD at hand-off; G-49 fallback four tier copies |
| U-14 | SkTr_Slot_Mantis_Marrick | set | Wake Captain | Hollow Wake clan mask, Spacer suit, pack | picked at G-50 | stage 1 suit; stage 2 clan mask; stage 3 pack | quality OMOD at hand-off; G-49 fallback four tier copies |
| U-15 | SkTr_Slot_Betrayed_Plumb | weapon | Evaluation Revised | Tracker issue sidearm | picked at G-50 | stage 1 | quality OMOD at hand-off; G-49 fallback four tier copies |
| U-16 | SkTr_Slot_Betrayed_Plumb | set | Collection Notice | Tracker field helmet, coat-style suit, pack | picked at G-50 | stage 1 coat; stage 2 helmet; stage 3 pack | quality OMOD at hand-off; G-49 fallback four tier copies |
| U-17 | SkTr_Slot_Betrayed_Coyle | weapon | Rook's Debt | Fleet pistol | picked at G-50 | stage 1 | quality OMOD at hand-off; G-49 fallback four tier copies |
| U-18 | SkTr_Slot_Betrayed_Coyle | set | Sponsor's Due | Fleet captain's helmet, coat-style suit, pack | picked at G-50 | stage 1 coat; stage 2 captain's helmet; stage 3 pack | quality OMOD at hand-off; G-49 fallback four tier copies |

Notes. *Inheritance* (Marrick) is the D191-approved name; "he inherited the grudge with the ship" is Marrick's own story, never another hunter's, and Marrick never refers to the Hollow Wake contract or its targets (D139). Each piece's FULL name is the name with no INNR prefix; descriptions come through OMOD text or a note slate (G-49). Every piece carries the display keywords the Ledger Wall stands take (F-91). Never on a vanilla legendary or leveled list; never handed to another hunter (D24). The Death Threat set (§9) is the same records at the top stage, not new ones.

## 5. Other named reward items, perks and places

<!-- wp036:table named -->
| ID | Name | Kind | Owner | Source | Status |
|---|---|---|---|---|---|
| N-01 | Venator Mask | wearable (helmet), with the Venator Longcoat as one look | none | D179, D191 | approved (D191) |
| N-02 | Venator Longcoat | wearable (apparel) | none | D179, D191 | approved (D191) |
| N-03 | Not Worth the Bounty | perk: the Venator perk | none | D179, D196, D222 | decided (D222) |
| N-04 | Camulus Fire Control | ship module: weapon control, our COBJ/GBFM | SkTr_Slot_T4_Boss_Rhee | D184, D191, D202 | approved (D191) |
| N-05 | Slipped the Cuffs | perk, 3 ranks: Holdout / Cell Reader / Ghost Out | none | D185, D186 | approved (D191) |
| N-06 | The Fixer | escape contact (Marisol Ferro) | none | D185, D204; misc-gaps.md G-21 | approved (D191, D220) |
| N-07 | The Dock Clerk | escape contact (Osei Brandt) | none | D185, D204; misc-gaps.md G-21 | approved (D191, D220) |
| N-08 | The Informant | escape contact (Pip Halloran) | none | D185, D204; misc-gaps.md G-21 | approved (D191, D220) |
| N-09 | Bring 'Em Breathing | crew perk | SkTr_Slot_T2_Boss_Harrow | D190, D196, D222 | decided (D222) |
| N-10 | Doesn't Come Off | crew perk | SkTr_Slot_T1_Boss_Tolliver | D190, spec §8 | approved (D178, D190) |
| N-11 | Old Soldier | crew perk | SkTr_Slot_T3_Boss_Pell | D190, spec §8 | approved (D178, D190) |
| N-12 | Outbid | crew perk | SkTr_Slot_T4_Boss_Rhee | D190, spec §8 | approved (D178, D190) |
| N-13 | Already There | crew perk (Patience) | SkTr_Slot_Rival_Varrick | D190, D234, spec §8 | decided (D234; §17 A-04) |
| N-14 | Open Channel | crew perk (Brask) | SkTr_Slot_Rival_Brask | D190, D234, spec §8 | decided (D234; §17 A-05) |
| N-15 | Hollow Wake Raider | armour set (Epic): helmet, suit, pack | none | spec §11, D47 | approved (D191) |
| N-16 | Mantis Plaque | wall trophy | none | spec §11 | approved (D191) |
| N-17 | The Broker's Scale | wall trophy (his brass stamp) | none | spec §11, D108 | approved (D191) |
| N-18 | Your Lot File | one-use item: burn it for band -1 | none | spec §11, D108 | approved (D191) |
| N-19 | Warrant Stock | one-use item: burn it once for band -1 | none | D187 | approved (D191) |
| N-20 | The Leader's Marker | one-use item: a one-time wipe of the Fleet's price | none | D187 | approved (D191) |
| N-21 | Alliance Commendation | perk: 10% off every kiosk paydown, for good | none | D187 | approved (D191) |
| N-22 | The Fleet's Copy | perk: the device shows the next named hunter coming | none | D187 | approved (D191) |
| N-23 | The Ledger Wall | trophy wall (room and outpost build) | none | D182 | approved (D191) |
| N-24 | Collector's Office | side room (Trackers) | none | D187, D209 | approved (D191) |
| N-25 | Captain's Berth | side room (Fleet, at The Key) | none | D187, D209 | approved (D191) |
| N-26 | Recovered effects | device container for a parked body's signature items | none | D225 | decided (D225) |
| N-27 | Last Posting | the Elusive contract's unique cosmetic | none | D76, D234, spec §11, MASTER-PLAN §6 N25 | decided (D234; option A of §12.1, §17 A-01) |
| N-28 | Letter from Eleos | the Eleos "unique note" | none | D65, D163, D234, spec §11, MASTER-PLAN §6 N25 | decided (D234; option A of §12.1, §17 A-02) |
| N-29 | Fleet War Chest Key | T1 ending: the leader's Fleet war-chest key | none | D187, D234, spec §12 | decided (D234; §17 A-06) |
| N-30 | Bought Quiet | T2 and F2 ending: the Deal's truce as the device shows it | none | D187, D220, D234, spec §12 | decided (D234; §17 A-07) |
| N-31 | Friends in Accounting | rank 4 perk (Trackers and Fleet): option R4-A of §7.3 | none | D209, D234 | decided (D234; §17 A-03) |

Brask's helmet codenames are in §13. Commendations are in §10. "Venator" stays as the title although a vanilla NG+ item shares the word; the mask and longcoat are checked so they don't read as vanilla gear (D220). The Merriday recognition perk is a hidden perk with no display name (`SkTr_EchoPerk`, D79, D186); it is built with Merriday, not here.

## 6. Crew: who can be recruited and their perks (D190, D192, D201)

Recruitable: the 4 tier bosses and the 2 rivals, and nobody else (D192). Never Plumb or Mags, nor Marrick (D192, D166); Marrick becomes a tip-off contact instead. Each convert joins as elite crew, keeps their signature gear, gets 2-3 vanilla crew skills (spec §8; the CK reads the skill perks, G-57), a short crew line set from their own voice type through splice QA (D201, D139; text only with Stephen's OK, D143), and one unique crew perk that changes **only** the player, the player's ship or the player's pay (D190). The rivals' perk names, Pell's and Tick's values are D234's. No crew perk changes how another hunter acts, fights, flees or prices a buy-off (D24; self-check G5). The perk is on that NPC alone and works only while that hunter is crew.

<!-- wp036:table recruit -->
| Slot | Name | Crew perk | Effect | Changes | Crew skills (spec §8) | Value | Globals |
|---|---|---|---|---|---|---|---|
| SkTr_Slot_T1_Boss_Tolliver | Bram "Tick" Tolliver | Doesn't Come Off | your scan-sweep warning arrives earlier | player | Scavenging | 20 seconds earlier (D234, §17 V-02) | SkTr_G_Crew_TickWarnSeconds |
| SkTr_Slot_T2_Boss_Harrow | Ines Harrow | Bring 'Em Breathing | your live captures on the board pay 10% more | player's pay | Rifle Certification, Targeting | +10% | SkTr_G_Crew_HarrowCapturePct |
| SkTr_Slot_T3_Boss_Pell | Augustin Pell | Old Soldier | your ship's shields are stronger while he is crew | player's ship | Shield Systems, Security | +10% (D234, §17 V-01) | SkTr_G_Crew_PellShieldPct |
| SkTr_Slot_T4_Boss_Rhee | Lasko Rhee | Outbid | your board and kiosk-job pay is 10% higher | player's pay | Starship Design, Ballistic Weapon Systems, Payloads | +10% | SkTr_G_Crew_RheeJobPct |
| SkTr_Slot_Rival_Varrick | Odile "Patience" Varrick | Already There | once per band, she tells you the next named hunter coming | player | 2-3 vanilla skills, picked at G-57 (spec §8 names none) | 1 per band | SkTr_G_Crew_RivalTipsPerBand |
| SkTr_Slot_Rival_Brask | Teodor "Tally" Brask | Open Channel | once per band, he tells you the next named hunter coming | player | 2-3 vanilla skills, picked at G-57 (spec §8 names none) | 1 per band | SkTr_G_Crew_RivalTipsPerBand |

"The next named hunter coming" is read from the director's own schedule (player state and that hunter's fixed slot, D229); the tip changes nothing about that hunter and lists the player's intel only (DR-7). The convert leaves the roster pool for good (status Recruited, F-19). "Prepare to uninstall" unassigns each convert and removes them from available crew (F-92).

## 7. Perks, titles and side ranks (D179, D180, D194, D197, D198, D208, D209)

### 7.1 Venator (D179, D191, D194, D198, D222)

<!-- wp036:table venator -->
| ID | Part | Rule | Value | Globals | Decisions |
|---|---|---|---|---|---|
| V-01 | Trigger | the first time **your own price** reaches band 4; the story's band-4 floor at a finale never counts (BI-06 in `docs/tuning.md`) | own price at or over the band-4 edge (100,000, `docs/tuning.md` BD-4) | SkTr_G_Band4Edge | D194, D74 |
| V-02 | Title | **Venator**: authored text on the device home screen, every Broker slate and band-4 hails; Fleet players get it from the Broker as a text card (misc-gaps.md G-18) | once, kept for the playthrough | none: no number | D179, D74, D220 |
| V-03 | Perk | **Not Worth the Bounty**: tier-1 template crews flee or pay you off on sight; named tier-1 hunters keep their own behaviour (D234 Q-01); reads player state only (the Mantis fear rule of D46, extended to you) | always on once earned | none: no number | D179, D46, D222, D234 |
| V-04 | Payoff | small, only from a strike the director sends anyway, at most once per in-game day (`docs/tuning.md` TM-17) | 1,000 credits per payoff, at most 1 per in-game day | SkTr_G_Pay_VenatorPayoff, SkTr_G_Venator_PayoffsPerDay | D198, D233 |
| V-05 | Wearables | the Venator Mask and the Venator Longcoat, worn as one look | both, once | none: no number | D179, D191 |

The payoff never creates a strike: the director schedules strikes from player state as always (D40, D229), and the perk only changes what a tier-1 strike that comes anyway does when it meets you. Q-01, decided by D234: only template crews flee; the named tier-1 hunters keep the behaviour their own record gives them (D41, D61).

### 7.2 Side ranks (D180, D197, D209)

Ranks live in our own factions (`ModFactionRank`). Ranks 1-3 rise with board contracts completed, counted from the `ContractCompleted(side, giver, result)` event (F-90); contracts given by Mags or Plumb count, failed or abandoned ones don't, contracts done before joining don't (misc-gaps.md G-4). **Rank 4 comes only from your own side's finale.** A side joined later tops out at rank 3. A betrayer gets rank 3 after the probation job (D197). Rank 4 gives a title plus one small perk (§7.3); the side's room is an ending reward, never a rank perk (D209, §11).

<!-- wp036:table ranks -->
| Rank | Trackers | Fleet | How you get it | Contracts | Service | Value | Globals | Decisions |
|---|---|---|---|---|---|---|---|---|
| 1 | Sworn | Rook | joining: *Sworn* (Trackers) or Buy-In (Fleet) completed | none: joining | access to our board (Trackers) or kiosk jobs (Fleet) | none: access only | none: no number | D180, D133 |
| 2 | Agent | Raider | board contracts completed | 3 (D234, §17 V-04) | kiosk paydown and laundering 5% cheaper (`docs/tuning.md` CO-09) | 5% | SkTr_G_Rank2Contracts, SkTr_G_Rank2DiscountPct | D180, D197, D234 |
| 3 | Senior Agent | Captain | board contracts completed; also the cap for a side joined later, and the rank a betrayer gets after probation | 8 (D234, §17 V-04) | one free "who's hunting me" intel ping per band | 1 per band | SkTr_G_Rank3Contracts, SkTr_G_Rank3PingsPerBand | D180, D197, D234 |
| 4 | Collector | Corsair | **only** your own side's finale (endings T1-T4, S1-S3, F1-F3); never from contracts, never for a side joined later, never for a betrayer | none: finale only | a title plus one small perk: *Friends in Accounting* (§7.3 R4-A, D234) | one perk | none: no number | D197, D209, D234 |

<!-- wp036:table rank-rules -->
| ID | Rule | Decisions |
|---|---|---|
| RR-01 | Ranks 1-3 come from board contracts done | D197, D180, D114 |
| RR-02 | Rank 4 only at your own side's finale | D197 |
| RR-03 | A side joined later (after an arc on the other side) tops out at rank 3 | D197, D150 |
| RR-04 | A betrayer gets rank 3 after the probation job ("Delivery" or "Cache"), not before; failing probation twice expels you to independent (misc-gaps.md G-7) | D197, D124 |
| RR-05 | The side's room is an ending reward (betrayers included), not a rank-4 service | D209, D187 |

### 7.3 Rank 4 perk: the options Stephen picked from (D209, D234)

D209 asks WP-036 to draft the rank-4 perk with 2-3 options for Stephen. Each option is small, reads player state only and changes only the player (D24). The same option is used by both sides. **Stephen picked R4-A, *Friends in Accounting* (D234, 2026-12-09).** R4-B and R4-C stay listed as the options he was shown; they are not built and have no globals.

<!-- wp036:table rank4-options -->
| Option | Suggested name | Effect | Changes | Value | Globals | Why |
|---|---|---|---|---|---|---|
| R4-A | Friends in Accounting | kiosk paydowns and laundering a further 5% cheaper, on top of rank 2 | player | 5% | SkTr_G_Rank4DiscountPct | extends the rank-2 service the player already knows; heat relief, not power (spec §10) |
| R4-B | Second Opinion | one more free "who's hunting me" ping per band, on top of rank 3 | player | none: not picked (D234) | none: not built | extends the rank-3 service; intel, never another hunter's state (DR-7) |
| R4-C | House Rate | board and kiosk-job pay 5% higher | player's pay | none: not picked (D234) | none: not built | money stops mattering late (spec rule 5), so this is the weakest; listed for choice |

Suggested and picked (D234): R4-A. A rank-4 player has the story's highest prices behind them, and paydowns are where a late-game player still spends.

### 7.4 Slipped the Cuffs and the other perks

<!-- wp036:table perks -->
| ID | Name | Effect | Changes | Value | Globals | NG+ | Decisions |
|---|---|---|---|---|---|---|---|
| P-01 | Not Worth the Bounty | Venator perk (§7.1) | player | 1,000 per payoff, at most 1 per in-game day | SkTr_G_Pay_VenatorPayoff, SkTr_G_Venator_PayoffsPerDay | no | D179, D198, D222 |
| P-02 | Slipped the Cuffs, rank 1: Holdout | a hidden sidearm stays on you through capture | player | one sidearm | SkTr_G_Cuffs_HoldoutItems | yes (D186) | D185, D186 |
| P-03 | Slipped the Cuffs, rank 2: Cell Reader | cell doors and cuffs open with one less lock tier | player | 1 lock tier | SkTr_G_Cuffs_LockTiers | yes (D186) | D185, D186 |
| P-04 | Slipped the Cuffs, rank 3: Ghost Out | after an escape, your effective reach tier is 1 lower for 24 hours | player | -1 tier for 24 hours | SkTr_G_Cuffs_GhostTiers, SkTr_G_Cuffs_GhostHours | yes (D186) | D185, D186 |
| P-05 | Alliance Commendation | 10% off every kiosk paydown, for good (`docs/tuning.md` CO-10) | player | 10% | SkTr_G_AllianceCommendationPct | no | D187 |
| P-06 | The Fleet's Copy | the device always shows which named hunter is coming and from where | player | none | none: no number | no | D187, D229 |
| P-07 | Friends in Accounting | rank 4 perk (§7.3 R4-A): kiosk paydowns and laundering a further 5% cheaper, on top of rank 2 | player | 5% | SkTr_G_Rank4DiscountPct | no | D209, D234 |

Each is our own PERK given with `AddPerk`; G-54 decides what shows under Status. The burn items and the price wipe (Warrant Stock, Your Lot File, The Leader's Marker) are one-use with a plain confirm (F-86 helper).

## 8. Capture and escape (D18, D94, D185, D204)

You always get your gear back from the evidence locker first. A failed escape is release with a fine (D94); you still get your gear. Then you take **one** of the four options (D204), chosen in the escape. Used-up options are not offered; if none is left, you get credits from the captor's purse. Captures have no cap; they happen whenever you lose at tiers 1-3, one at a time (D94, D204). Ships and books stay available every escape.

<!-- wp036:table escape -->
| ID | Option | What you get | Used up when | If used up | Value | Globals | Decisions |
|---|---|---|---|---|---|---|---|
| E-01 | The captor's ship | that captor's ship, unregistered (§3) | your fleet is full (or Piloting too low for its class) | not offered this escape | none: the ship | none: no number | D184, D204, D57 |
| E-02 | The captor's books | a Broker clue (D108) + that captor's fixed weakness revealed on your device (D55) + a stash location with credits | never | n/a: always offered | stash credits: 100% of the PAY-03 minor purse at the captor's tier (D234, §17 V-05) | SkTr_G_Stash_MinorPursePct, the PAY-03 globals | D185, D204, D234 |
| E-03 | A new contact (one of three, each once, kept for the game) | The Fixer, The Dock Clerk or The Informant (§8.1) | all three contacts taken | not offered | none: a service | none: no number | D185, D204 |
| E-04 | A rank of Slipped the Cuffs | the next rank: Holdout, Cell Reader, Ghost Out | rank 3 reached | not offered | 3 ranks | SkTr_G_Cuffs_MaxRank | D185, D186, D204 |
| E-05 | Fallback: nothing left to offer | credits from the captor's purse | n/a | n/a | the captor's purse row (PAY-03 or PAY-04 at the captor's tier); a template-crew captor: PAY-03 at the strike's tier (D234, §17 V-06) | the PAY-03 and PAY-04 globals | D204, D234 |

All four are player-side only (DR-7): the escape writes nothing about the captor except that captor's own record (its ship flagged stolen, D60, self-only).

### 8.1 Escape contacts (D185; names misc-gaps.md G-21, text only)

<!-- wp036:table contacts -->
| ID | Contact | Real name | Service | Value | Globals |
|---|---|---|---|---|---|
| C-01 | The Fixer | Marisol Ferro | launders your price for 15% instead of the Key's 25% (works for either side; `docs/tuning.md` CO-08) | 15% | SkTr_G_Contact_FixerFeePct |
| C-02 | The Dock Clerk | Osei Brandt | scrubs one ship's registration for free, once per band (lowers reach tier, D57) | 1 per band | SkTr_G_Contact_ClerkScrubsPerBand |
| C-03 | The Informant | Pip Halloran | one extra warning before every tier-2+ strike (stacks with Betty, D75) | 1 warning | SkTr_G_Contact_InformantWarnings |

## 9. Challenge contracts (D76, D206, D47)

<!-- wp036:table challenges -->
| ID | Contract | Target | Pays | Item | Value | Globals | Decisions |
|---|---|---|---|---|---|---|---|
| CH-01 | Death Threat | boss or story hunter | double that hunter's purse (PAY-04 x2) | the challenged hunter's top-stage set: every piece of §4 as worn at stage 3 | purse x2 | SkTr_G_DeathThreat_PurseMult | D76, D181 |
| CH-02 | Death Threat | minor hunter | double the purse (PAY-03 x2) plus the "Wow" pay (PAY-05) | no item (D193) | purse x2 + Wow | SkTr_G_DeathThreat_PurseMult | D206, D193 |
| CH-03 | Elusive contract | a rare, time-limited board posting; one attempt once you commit | the "Wow" pay (PAY-05); a later Elusive success pays the "Wow" pay only (D234 Q-02) | *Last Posting*, the Elusive cosmetic (N-27), first success only | Wow | the PAY-05 globals | D76, D234, MASTER-PLAN §6 N25 |
| CH-04 | Hollow Wake contract (Mantis Tracker) | a Spacer crew; no mention of Marrick (misc-gaps.md G-20) | board "Wow" pay (PAY-05) | the Hollow Wake Raider set (Epic) and the Mantis Plaque for the wall; no effect on Marrick | Wow | the PAY-05 globals | D47, D138, D139 |

Death Threat: you raise your own price or challenge a named hunter; that hunter prepares, upgrading only themselves (D76, D41). Elusive contracts are missable by design (one attempt); failure pays nothing but never costs you gear (spec §11). Q-02, decided by D234: the cosmetic is one item, so a second Elusive success pays the "Wow" pay only.

## 10. Commendations (D182, D194, D196, D208, D222)

The device keeps a Commendations list in place of achievements (D182). Each is a line and a stamped poster for the Ledger Wall; no stats. Names from `item-names-v1.md` and D222.

<!-- wp036:table commendations -->
| ID | Name | Awarded when | Decisions |
|---|---|---|---|
| CM-01 | Out the Back Door | you escape a cell | D182 |
| CM-02 | Three Locks | you escape three times | D182 |
| CM-03 | Paid in Full | you pay your price down from band 3 to 0 | D182 |
| CM-04 | Talked Down | you talk down a boss hunter | D182 |
| CM-05 | No Seat Left | you survive an Open Season to the last seat | D182, D189 |
| CM-06 | Six-Figure Head | **only** when your own price reaches band 4; the story's finale floor never counts | D208, D194, D222 |
| CM-07 | Closed Files | you end all four tier bosses; the count is your own tally and changes no hunter | D182, D74 |
| CM-08 | Settled Account | you finish your arc (any ending bundle of §11) | D196, D222 |

## 11. Endings (D112, D155, D165, D169, D187, D188, D197, D203, D209, D212, D220)

Every ending (D187): the side's flat finale pay (PAY-06, 115,000, D183), **the side's room** (Collector's Office or Captain's Berth; D209: an ending reward for every ending, betrayers included), rank 4 for your own finale (D197) or rank 3 after probation for a betrayer, one ending-specific coin, a band reset and the Broker slate. Band after an ending is the higher of the ending band and the band from your vanilla bounty (D220; `docs/tuning.md` BI-08). X1 (Burned) and X2 (Unsigned) are not endings and get no bundle; rejoining can still earn one (D203, D150).

<!-- wp036:table endings -->
| Ending | Name | Finale pay | Room | Rank | Ending coin | Band after | Globals | Decisions |
|---|---|---|---|---|---|---|---|---|
| T1 | Collected (leader killed) | 115,000 | Collector's Office | 4 (Collector) | the leader's *Fleet War Chest Key* (N-29) opens our cache: a crew ship-parts unlock or 25,000 credits (D234, §17 V-07); the board posts your codename beside the founders' | 1 | SkTr_G_Pay_Finale, SkTr_G_Ending_T1_CacheCredits, SkTr_G_BandAfter_T1 | D187, D234 |
| T2 | The Deal (Tracker) | 115,000 | Collector's Office | 4 (Collector) | the buyout money (extra 50,000) and a truce, *Bought Quiet* (N-30): the Fleet's price on you stops growing for 30 in-game days (`docs/tuning.md` TM-07) | 2 | SkTr_G_Pay_Finale, SkTr_G_Ending_DealBuyout, SkTr_G_Ending_DealTruceDays, SkTr_G_BandAfter_T2 | D187, D165, D169, D220 |
| T3 | Mercy (leader spared) | 115,000 | Collector's Office | 4 (Collector) | The Leader's Marker: a one-time wipe of the Fleet's price, when you choose | 1 | SkTr_G_Pay_Finale, SkTr_G_BandAfter_T3 | D187 |
| T4 | Brought In (arrest) | 115,000 | Collector's Office | 4 (Collector) | Alliance Commendation: 10% off every kiosk paydown for good; the only closed record in the mod | 0 | SkTr_G_Pay_Finale, SkTr_G_AllianceCommendationPct, SkTr_G_BandAfter_T4 | D187, D220 |
| S1 | The Regrouped Fleet, as T1 (Juno Sayle killed) | 115,000 | Collector's Office | 4 (Collector) | as T1 | 1 | SkTr_G_Pay_Finale, SkTr_G_Ending_T1_CacheCredits, SkTr_G_BandAfter_T1 | D187, D212 |
| S2 | The Regrouped Fleet, as T3 (Juno Sayle spared) | 115,000 | Collector's Office | 4 (Collector) | as T3 | 1 | SkTr_G_Pay_Finale, SkTr_G_BandAfter_T3 | D187, D212 |
| S3 | The Regrouped Fleet, as T4 (Juno Sayle arrested) | 115,000 | Collector's Office | 4 (Collector) | as T4 | 0 | SkTr_G_Pay_Finale, SkTr_G_AllianceCommendationPct, SkTr_G_BandAfter_T4 | D187, D212 |
| F1 | Records Burned (Agent No. 1 killed) | 115,000 | Captain's Berth | 4 (Corsair) | Warrant Stock: burn it once for band -1, whenever you want | 2 | SkTr_G_Pay_Finale, SkTr_G_BurnBandDrop, SkTr_G_BandAfter_F1 | D187 |
| F2 | The Deal (Fleet) | 115,000 | Captain's Berth | 4 (Corsair) | the buyout money (extra 50,000) and a truce, *Bought Quiet* (N-30): no new Alliance warrants on you for 30 in-game days (`docs/tuning.md` TM-07) | 2 | SkTr_G_Pay_Finale, SkTr_G_Ending_DealBuyout, SkTr_G_Ending_DealTruceDays, SkTr_G_BandAfter_F2 | D187, D165, D169, D220 |
| F3 | Leverage (records kept) | 115,000 | Captain's Berth | 4 (Corsair) | The Fleet's Copy: the device shows the next named hunter coming | 1 | SkTr_G_Pay_Finale, SkTr_G_BandAfter_F3 | D187 |
| T5 | Turned to the Fleet (betrayer) | 115,000, held until the debt is paid (D100) | Captain's Berth (the Fleet's room) | 3 (Captain) after the probation job "Delivery" | the new side's room and rank; the Broker's slate opens the Counting Room (D227) | 2 until the debt is paid, then 1 | SkTr_G_Pay_Finale, SkTr_G_BandAfter_Betrayal, SkTr_G_BandAfter_BetrayalPaid | D187, D155, D197, D209, D227 |
| F4 | Turned to the Trackers (betrayer) | 115,000, held until the debt is paid (D100) | Collector's Office (the Trackers' room) | 3 (Senior Agent) after the probation job "Cache" | the new side's room and rank; the Fleet records you handed over count as your arrest-style commendation: a Commendations line, not T4's Alliance Commendation perk (D234, §17 Q-05); the Broker's slate opens the Counting Room (D227) | 2 until the debt is paid, then 1 | SkTr_G_Pay_Finale, SkTr_G_BandAfter_Betrayal, SkTr_G_BandAfter_BetrayalPaid | D187, D155, D197, D209, D227, D234 |
| X1 | Burned (not an ending) | none (D203) | none (D203) | unchanged | none: no bundle | unchanged | none: no number | D203, D150 |
| X2 | Unsigned (not an ending) | none (D203) | none (D203) | unchanged | none: no bundle | unchanged | none: no number | D203, D150 |

Endings and rules that go with them: on Tracker saves without *Rook Meets King*, Mags makes the deal in Delgado's name and only T2, T3 and T5 apply (D171). On SysDef saves Juno Sayle always leads the regrouped Fleet (D212) and endings S1-S3 mirror T1, T3 and T4 (`story/content/juno-sayle.md`). **Betrayal premium (D188):** your current price plus 10% per band (band 3: +30%, band 4: +40%), payable at once or as a debt with a 7 in-game-day deadline (`docs/tuning.md` CO-04, TM-10). Every betrayer gets the Broker's slate whether they pay or carry the debt; it names the Counting Room's orbit (D227).

## 12. Places, the Ledger Wall and the room-loss rules (D182, D187, D199, D207, D209)

<!-- wp036:table rooms -->
| ID | Place or item | What it is | Unlock | Decisions |
|---|---|---|---|---|
| RM-01 | Collector's Office | the Trackers' room: our own interior cell, entered by a door activator our script places at runtime in Trackers HQ (G-55); no CK refs in vanilla cells | ending bundle: T1-T4, S1-S3, F4 | D187, D209, D26 |
| RM-02 | Captain's Berth | the Fleet's room at The Key: our own interior cell, same runtime door (G-55) | ending bundle: F1-F3, T5 | D187, D209, D26 |
| RM-03 | The Ledger Wall (room) | trophy wall in your side's room: signature items, wanted posters stamped DEAD / RETIRED / TURNED / BOUGHT OFF, Brask's helmet, The Broker's Scale, the Mantis Plaque, your Commendations | with the room | D182 |
| RM-04 | The Ledger Wall (outpost build) | our own outpost decor recipe (COBJ with the outpost decor keyword and a learn condition); no vanilla cell edit | after your first named hunter is closed | D182 |
| RM-05 | Trophy bonus | none: trophies give no stat bonus | n/a | D182 |
| RM-06 | Room you can no longer reach, with an outpost | the D176/D177 warning names the room; when it becomes unreachable, the outpost Ledger Wall unlocks at once and every item from the room (containers, displays, mannequins, instance data intact) arrives there in a crate | at once | D199, D176, D177 |
| RM-07 | Room you can no longer reach, no outpost yet | the trophy crate waits in our own storage cell and appears when you first build the outpost Ledger Wall; the wall's own object script fetches it, no event on a vanilla outpost | when the outpost Ledger Wall is first built | D207, D199 |
| RM-08 | Counting Room (D108) | the Broker's float, The Broker's Scale and Your Lot File (§5) | the arc's drop-site raid, or the Broker's slate for a betrayer (D227) | D108, D155, D227 |

The rooms are ending rewards only, never rank perks (D209). Room containers, racks, mannequins and display cases never respawn and the cell's location never resets (F-91).

### 12.1 Elusive cosmetic and Eleos note: the options Stephen picked from (MASTER-PLAN §6 N25, D234)

D178: Claude drafts, Stephen picks. **Stephen picked option A of each (D234, 2026-12-09): the Elusive cosmetic is *Last Posting* (N-27) and the Eleos note is *Letter from Eleos* (N-28).** The other options stay listed as what he was shown; they are not built. WP-111 cites this section for the Elusive cosmetic.

<!-- wp036:table name-options -->
| ID | For | Option | Suggested name | What it is | Why |
|---|---|---|---|---|---|
| NO-01 | Elusive cosmetic (N-27) | A (suggested) | Last Posting | a weathered Tracker field hat, cosmetic only, no stats | the contract is a posting you get one try at; the name says you got it before it came down |
| NO-02 | Elusive cosmetic (N-27) | B | One Attempt | the same hat | D76's rule in two words |
| NO-03 | Elusive cosmetic (N-27) | C | Gone by Morning | the same hat | the posting is time-limited; it reads as the job, not a person |
| NO-04 | Eleos note (N-28) | A (suggested) | Letter from Eleos | a handwritten note (slate) Lio Barras leaves for you, thanking you without saying for what | names the place, not a person; keeps the choice private |
| NO-05 | Eleos note (N-28) | B | Second Sentence | the same note | he walked out with a sentence still running (misc-gaps.md G-20); this is his own second chance |
| NO-06 | Eleos note (N-28) | C | Unsigned Thanks | the same note | gratitude with no name on it, like the Broker's world |

Counting the Elusive cosmetic: it is one item outside D181's 18 uniques (a 19th reward wearable, MASTER-PLAN §6 N25 recommendation); it is cosmetic only.

## 13. Brask's *Tally Marks* codenames (D196)

D196: Brask's helmet codenames are **fixed backstory names**, never roster hunters, never changed by play (D24). His dossier says twenty-two Trackers at last count (`story/content/dossiers.md`: "twenty-two at last count"), so the list has 22. The per-encounter "new scratch" of his self-upgrade track is a visual stage of the same 22, never a name taken from play; a convert scratches the player's codename **off** (tally-brask.md e6), which changes no list. **The list, decided by D234 (§17 A-08):** none equals a name, surname or codename in `docs/roster.md`, any of the 10 vanilla Starjacker callsigns, a vanilla named Tracker's callsign, or a reward name in this sheet (the gate checks all four).

<!-- wp036:table codenames -->
| # | Codename |
|---|---|
| 1 | Lockjaw |
| 2 | Kestrel |
| 3 | Halyard |
| 4 | Ironside |
| 5 | Copperhead |
| 6 | Sundog |
| 7 | Foxglove |
| 8 | Deadbolt |
| 9 | Jackal |
| 10 | Gunny |
| 11 | Skylark |
| 12 | Brimstone |
| 13 | Flint |
| 14 | Marlin |
| 15 | Switchback |
| 16 | Hatchet |
| 17 | Sable |
| 18 | Comet |
| 19 | Ratchet |
| 20 | Drifter |
| 21 | Ember |
| 22 | Quarrel |

## 14. Story and system rewards, one by one (spec §11)

<!-- wp036:table story -->
| ID | Source | Reward | Value | Globals | Decisions |
|---|---|---|---|---|---|
| S-01 | *Sworn* (Trackers join, after the vanilla join) | Tracker rank 1 (Sworn), our board, a Tracker field kit of vanilla SFBGS003 gear, 1 Astra; story quest pay (PAY-02, quest 1) | 1 Astra | SkTr_G_Pay_SwornAstra | D133, D141, D180, D183 |
| S-02 | Buy-In (Fleet join) | Fleet rank 1 (Rook), the *Due Process* cargo cut (credits + hot cargo), Mags as sponsor; story quest pay (PAY-02, quest 1) | PAY-02 | the PAY-02 globals | D180, D183 |
| S-03 | Board contracts | PAY-01; Tracker alive capture +50% and 1 Astra (PM-01, PM-02); Fleet pay keeps up with your price (PM-06) | PAY-01 | the PAY-01 globals | D32, D66, D183 |
| S-04 | Eleos contract (target Lio Barras) | let him go: no pay, and a contact (Eleos staff) or *Letter from Eleos* (N-28, D234); bring him in: the board rate (PAY-01 with the alive bonus). Equal value, different coin. A state check keeps it from contradicting *Peacemaker* | PAY-01 | the PAY-01 globals | D65, D163, D178 |
| S-05 | *Big Score* (Fleet arc quest 2) | story quest pay (PAY-02) and a 5-Astra vault cut; Fleet players fence Astra at The Key (PM-04) or keep them | 5 Astra | SkTr_G_Pay_BigScoreAstra | D183 |
| S-06 | *Follow the Money* (Tracker arc quest 3), *Counter-Contract* (Tracker quest 2), *Top of the Board* (Fleet quest 3) | story quest pay (PAY-02) | PAY-02 | the PAY-02 globals | D183, D114 |
| S-07 | Parley (D33) | no item; a flag for the climax only | none | none: no number | D33 |
| S-08 | Midpoint books (D157) | intel only; any beaten boss hunter or Dace Orrin drops them; capture not needed | none | none: no number | D157 |
| S-09 | Forged credential (*Top of the Board*) | bought from the Key's fixer (Bart Quist); no capture needed | 5,000 credits (D234, §17 V-08) | SkTr_G_Cost_ForgedCredential | D157, D234 |
| S-10 | Rival's set piece | the rival's drop per §3 (dead, broken or converted) | per §3 | the PAY-04 globals | D110, D181 |
| S-11 | Hollow Wake contract | §9 CH-04 | PAY-05 | the PAY-05 globals | D47, D138 |
| S-12 | Marrick | dead: his set and weapon (§3); spared: last message and tip-off contact | per §3 | the PAY-04 globals | D166 |
| S-13 | Kidnap rescue by force | you beat the kidnapper, then free the hostage yourself (D231): no ransom, the kidnapper's purse, and the companion gains affinity (vanilla affinity, G-34). Paying instead: companion neutral, insurance 75/50/25 (CO-12) | Repo: PAY-03 at tier 3; the template kidnapper: PAY-03 at the strike's tier (D234, §17 V-06) | the PAY-03 globals | D189, D231, D135, D234 |
| S-14 | Open Season survived (seats spent) | each named hunter's normal drop + every crew's vanilla loot, plus the No Seat Left Commendation and a stamped "Lot closed" poster; no extra payout | none | none: no number | D189 |
| S-15 | Death Threat, Elusive | §9 | §9 | §9 | D76, D206 |
| S-16 | Counting Room (D108) | the Broker's float, The Broker's Scale (wall trophy) and Your Lot File (burn for band -1) | 25,000 credits | SkTr_G_Pay_CountingRoomFloat | D108, D220 |
| S-17 | Venator | §7.1 | §7.1 | §7.1 | D179, D194, D198 |
| S-18 | A dead named hunter's items | loot the body as normal; signature items still on it when the body is parked go to Recovered effects on the device | none | none: no number | D225 |
| S-19 | *Dead Letter* (the cheap way to go to ground; misc-gaps.md G-2) | the same effect as the go-to-ground fee (K-09): hunts pause and you come back one band lower; you pay its own costs instead: an unclaimed body (or less with Persuasion) and registering a junk ship | body 2,500 (1,500 with Persuasion), registration 1,000 | SkTr_G_DeadLetter_BodyCost, SkTr_G_DeadLetter_BodyCostPersuaded, SkTr_G_DeadLetter_RegisterCost | D80, D189, D220 |

## 15. Costs: what the mod takes (spec §10, `docs/tuning.md` §4)

Values are `docs/tuning.md`'s (WP-031, decided by D233 and the rows below); the gate checks each against tuning. Globals are named here so the reward function and the kiosk read the same number.

<!-- wp036:table costs -->
| ID | Cost | Value | Tuning row | Globals | Decisions |
|---|---|---|---|---|---|
| K-01 | Buy-off (bribe) | larger of a band minimum and 50% of your band total; minimums band 1 2,000, band 2 4,000, band 3 8,000, band 4 15,000; optional x1.5 per earlier buy-off of the same hunter, capped at x3 | CO-01 | SkTr_G_BuyOff_TotalPct, SkTr_G_BuyOff_MinBand1, SkTr_G_BuyOff_MinBand2, SkTr_G_BuyOff_MinBand3, SkTr_G_BuyOff_MinBand4, SkTr_G_BuyOff_RepeatMult, SkTr_G_BuyOff_RepeatCap | D233, D19 |
| K-02 | Betrayal premium | current price + 10% per band, paid at once or carried as a debt (deadline K-12) | CO-04 | SkTr_G_Betrayal_PremiumPctPerBand | D188, D100 |
| K-03 | Mags's sponsor's liability | the betrayal premium at the time of betrayal, capped at 50,000; paid to her in person only | CO-05 | SkTr_G_Mags_LiabilityCap | D220 |
| K-04 | Pay-down at our kiosk | 1 credit per 1 of price | CO-06 | SkTr_G_Paydown_Rate | D158 |
| K-05 | Fleet fixer laundering fee | 25% | CO-07 | SkTr_G_Launder_FeePct | D66 |
| K-06 | The Fixer (escape contact) laundering fee | 15% | CO-08 | SkTr_G_Contact_FixerFeePct | D185 |
| K-07 | Side rank 2 discount | 5% off paydowns and laundering | CO-09 | SkTr_G_Rank2DiscountPct | D180 |
| K-08 | Alliance Commendation discount | 10% off paydowns for good | CO-10 | SkTr_G_AllianceCommendationPct | D187 |
| K-09 | Go to ground fee | 25% of your price, at least 10,000 (or the quest *Dead Letter*) | CO-11 | SkTr_G_GoToGround_FeePct, SkTr_G_GoToGround_FeeMin | D189 |
| K-10 | Ransom insurance (kidnap) | Constellation covers 75%, then 50%, then 25% of a ransom, scaled by band | CO-12 | SkTr_G_Ransom_Cover1Pct, SkTr_G_Ransom_Cover2Pct, SkTr_G_Ransom_Cover3Pct | D135, D107 |
| K-11 | Ransom amount | Repo's ransom is his buy-off (`docs/roster.md` §4), so K-01 | CO-01 | SkTr_G_BuyOff_TotalPct | D107, D233 |
| K-12 | Betrayal debt deadline | 7 in-game days | TM-10 | SkTr_G_Betrayal_DebtDays | D188, D100 |

*Dead Letter*'s own costs are its quest's (misc-gaps.md G-2) and are built with that quest; they are in §14 S-19 so they are globals too.

## 16. Globals (every number above, in one place)

Every number this sheet gives is one of these globals, so tuning needs no rebuild (F-87). The defaults that §17 put to Stephen are the values he approved in D234.

<!-- wp036:table globals -->
| Global | Default | Unit | Used by |
|---|---|---|---|
| SkTr_G_Pay_UpliftPct | 15 | % | PM-09 |
| SkTr_G_Pay_Small_L10_Lo | 2875 | credits | PAY-01 |
| SkTr_G_Pay_Small_L10_Hi | 4600 | credits | PAY-01 |
| SkTr_G_Pay_Small_L30_Lo | 4600 | credits | PAY-01 |
| SkTr_G_Pay_Small_L30_Hi | 7475 | credits | PAY-01 |
| SkTr_G_Pay_Small_L60_Lo | 6900 | credits | PAY-01 |
| SkTr_G_Pay_Small_L60_Hi | 10350 | credits | PAY-01 |
| SkTr_G_Pay_Story_L10_Lo | 5750 | credits | PAY-02 |
| SkTr_G_Pay_Story_L10_Hi | 8625 | credits | PAY-02 |
| SkTr_G_Pay_Story_L30_Lo | 9200 | credits | PAY-02 |
| SkTr_G_Pay_Story_L30_Hi | 12650 | credits | PAY-02 |
| SkTr_G_Pay_Story_L60_Lo | 13800 | credits | PAY-02 |
| SkTr_G_Pay_Story_L60_Hi | 18400 | credits | PAY-02 |
| SkTr_G_Pay_MinorPurse_L10_Lo | 5750 | credits | PAY-03 |
| SkTr_G_Pay_MinorPurse_L10_Hi | 8050 | credits | PAY-03 |
| SkTr_G_Pay_MinorPurse_L30_Lo | 9200 | credits | PAY-03 |
| SkTr_G_Pay_MinorPurse_L30_Hi | 12650 | credits | PAY-03 |
| SkTr_G_Pay_MinorPurse_L60_Lo | 13800 | credits | PAY-03 |
| SkTr_G_Pay_MinorPurse_L60_Hi | 17250 | credits | PAY-03 |
| SkTr_G_Pay_BossPurse_L10_Lo | 10350 | credits | PAY-04 |
| SkTr_G_Pay_BossPurse_L10_Hi | 14375 | credits | PAY-04 |
| SkTr_G_Pay_BossPurse_L30_Lo | 14950 | credits | PAY-04 |
| SkTr_G_Pay_BossPurse_L30_Hi | 20700 | credits | PAY-04 |
| SkTr_G_Pay_BossPurse_L60_Lo | 20700 | credits | PAY-04 |
| SkTr_G_Pay_BossPurse_L60_Hi | 28750 | credits | PAY-04 |
| SkTr_G_Pay_Wow_L10 | 14375 | credits | PAY-05 |
| SkTr_G_Pay_Wow_L30 | 20700 | credits | PAY-05 |
| SkTr_G_Pay_Wow_L60 | 28750 | credits | PAY-05 |
| SkTr_G_Pay_Finale | 115000 | credits | PAY-06, endings |
| SkTr_G_Pay_AliveBonusPct | 50 | % | PM-01 |
| SkTr_G_Pay_AliveAstra | 1 | Astra | PM-02 |
| SkTr_G_Pay_AstraFenceValue | 3000 | credits | PM-04 |
| SkTr_G_Pay_BigScoreAstra | 5 | Astra | PM-05, S-05 |
| SkTr_G_Pay_FleetBandCutPct | 10 | % per band (D234) | PM-06 |
| SkTr_G_Crew_HarrowCapturePct | 10 | % | PM-07, recruit |
| SkTr_G_Crew_RheeJobPct | 10 | % | PM-08, recruit |
| SkTr_G_Pay_VenatorPayoff | 1000 | credits | PM-10, V-04, P-01 |
| SkTr_G_Venator_PayoffsPerDay | 1 | payoffs per in-game day | V-04, P-01 |
| SkTr_G_Band4Edge | 100000 | price | V-01 |
| SkTr_G_Crew_TickWarnSeconds | 20 | seconds (D234) | recruit |
| SkTr_G_Crew_PellShieldPct | 10 | % (D234) | recruit |
| SkTr_G_Crew_RivalTipsPerBand | 1 | tips per band | recruit |
| SkTr_G_Rank2Contracts | 3 | contracts (D234) | ranks |
| SkTr_G_Rank2DiscountPct | 5 | % | ranks, K-07 |
| SkTr_G_Rank3Contracts | 8 | contracts (D234) | ranks |
| SkTr_G_Rank3PingsPerBand | 1 | pings per band | ranks |
| SkTr_G_Rank4DiscountPct | 5 | % | R4-A, P-07 |
| SkTr_G_Cuffs_HoldoutItems | 1 | sidearm | P-02 |
| SkTr_G_Cuffs_LockTiers | 1 | lock tier | P-03 |
| SkTr_G_Cuffs_GhostTiers | 1 | reach tier | P-04 |
| SkTr_G_Cuffs_GhostHours | 24 | in-game hours | P-04 |
| SkTr_G_Cuffs_MaxRank | 3 | ranks | E-04 |
| SkTr_G_AllianceCommendationPct | 10 | % | P-05, T4, S3, K-08 |
| SkTr_G_Stash_MinorPursePct | 100 | % of the PAY-03 purse at the hunter's tier (D234) | E-02, §3.1 |
| SkTr_G_Contact_FixerFeePct | 15 | % | C-01, K-06 |
| SkTr_G_Contact_ClerkScrubsPerBand | 1 | scrubs per band | C-02 |
| SkTr_G_Contact_InformantWarnings | 1 | extra warnings | C-03 |
| SkTr_G_DeathThreat_PurseMult | 2 | x purse | CH-01, CH-02 |
| SkTr_G_Ending_T1_CacheCredits | 25000 | credits (D234) | T1, S1 |
| SkTr_G_Ending_DealBuyout | 50000 | credits | T2, F2 |
| SkTr_G_Ending_DealTruceDays | 30 | in-game days | T2, F2 |
| SkTr_G_BandAfter_T1 | 1 | band | T1, S1 |
| SkTr_G_BandAfter_T2 | 2 | band | T2 |
| SkTr_G_BandAfter_T3 | 1 | band | T3, S2 |
| SkTr_G_BandAfter_T4 | 0 | band | T4, S3 |
| SkTr_G_BandAfter_F1 | 2 | band | F1 |
| SkTr_G_BandAfter_F2 | 2 | band | F2 |
| SkTr_G_BandAfter_F3 | 1 | band | F3 |
| SkTr_G_BandAfter_Betrayal | 2 | band | T5, F4 |
| SkTr_G_BandAfter_BetrayalPaid | 1 | band | T5, F4 |
| SkTr_G_Pay_SwornAstra | 1 | Astra | S-01 |
| SkTr_G_BurnBandDrop | 1 | bands | F1, N-18, N-19 |
| SkTr_G_Pay_CountingRoomFloat | 25000 | credits | S-16 |
| SkTr_G_Cost_ForgedCredential | 5000 | credits (D234) | S-09 |
| SkTr_G_BuyOff_TotalPct | 50 | % of band total | K-01, K-11 |
| SkTr_G_BuyOff_MinBand1 | 2000 | credits | K-01 |
| SkTr_G_BuyOff_MinBand2 | 4000 | credits | K-01 |
| SkTr_G_BuyOff_MinBand3 | 8000 | credits | K-01 |
| SkTr_G_BuyOff_MinBand4 | 15000 | credits | K-01 |
| SkTr_G_BuyOff_RepeatMult | 1.5 | x per earlier buy-off | K-01 |
| SkTr_G_BuyOff_RepeatCap | 3 | x cap | K-01 |
| SkTr_G_Betrayal_PremiumPctPerBand | 10 | % per band | K-02 |
| SkTr_G_Betrayal_DebtDays | 7 | in-game days | K-02 |
| SkTr_G_Mags_LiabilityCap | 50000 | credits | K-03 |
| SkTr_G_Paydown_Rate | 1 | credit per 1 of price | K-04 |
| SkTr_G_Launder_FeePct | 25 | % | K-05 |
| SkTr_G_GoToGround_FeePct | 25 | % of price | K-09 |
| SkTr_G_GoToGround_FeeMin | 10000 | credits | K-09 |
| SkTr_G_Ransom_Cover1Pct | 75 | % | K-10 |
| SkTr_G_Ransom_Cover2Pct | 50 | % | K-10 |
| SkTr_G_Ransom_Cover3Pct | 25 | % | K-10 |
| SkTr_G_DeadLetter_BodyCost | 2500 | credits | S-19 |
| SkTr_G_DeadLetter_BodyCostPersuaded | 1500 | credits | S-19 |
| SkTr_G_DeadLetter_RegisterCost | 1000 | credits | S-19 |

## 17. Names, values and questions put to Stephen (D217), decided by D234

Each item has a suggestion and one line of reason. **Decided:** Stephen approved every suggestion below on 2026-12-09, 11:38 AM CT ("rewards picks are good"), recorded as D234 (`story/decisions.md`; the list he read is `plan/asks/2026-12-09-rewards-picks.md`). The Decided column gives what D234 settles; every cell that awaited an item now carries it and cites D234.

<!-- wp036:table awaiting -->
| ID | Kind | Where | Suggestion | Reason | Decided |
|---|---|---|---|---|---|
| A-01 | name | N-27 Elusive cosmetic (§12.1) | Last Posting | names the job (one try at a posting), not a person | accepted (D234): N-27 *Last Posting* |
| A-02 | name | N-28 Eleos note (§12.1) | Letter from Eleos | names the place, not a person; the choice stays private | accepted (D234): N-28 *Letter from Eleos* |
| A-03 | name | N-31 / P-07 rank 4 perk (§7.3) | R4-A Friends in Accounting | extends the rank-2 discount; heat relief, not power | accepted (D234): R4-A *Friends in Accounting* |
| A-04 | name | N-13 Patience's crew perk | Already There | her dossier line: she's already where you'll be; the perk tells you who is coming before they arrive | accepted (D234): N-13 *Already There* |
| A-05 | name | N-14 Brask's crew perk | Open Channel | he talks on open comms; the perk is him telling you who is coming | accepted (D234): N-14 *Open Channel* |
| A-06 | name | N-29 T1 war-chest key | Fleet War Chest Key | plain item name; says what it opens and names no person (also used for S1, where the leader is Juno Sayle) | accepted (D234): N-29 *Fleet War Chest Key* |
| A-07 | name | N-30 T2 and F2 truce | Bought Quiet | how the device line reads during the 30 days; the Deal's own words, no person named | accepted (D234): N-30 *Bought Quiet* |
| A-08 | name | §13 Brask's 22 codenames | the list in §13 | fixed backstory callsigns in the vanilla Tracker style; none is a roster, vanilla or reward name | accepted (D234): the 22 names of §13 |
| V-01 | value | Pell's Old Soldier shield bonus (spec "+X%") | +10% | same size as the other crew perks' 10% | accepted (D234): SkTr_G_Crew_PellShieldPct |
| V-02 | value | Tick's Doesn't Come Off: how much earlier the scan-sweep warning comes | 20 seconds earlier | half of the about-forty-second probe countdown (`docs/tuning.md` TM-16) | accepted (D234): SkTr_G_Crew_TickWarnSeconds |
| V-03 | value | PM-06 Fleet pay cut per band | +10% of PAY-01 per band above 0 | band 4 then pays 40% over base, close to the Tracker alive bonus (+50%) | accepted (D234): SkTr_G_Pay_FleetBandCutPct |
| V-04 | value | contracts for rank 2 and rank 3 | rank 2 at 3 contracts, rank 3 at 8 | the same counts as the arc-quest gates (misc-gaps.md G-4: 3, then 5 more), so ranks rise with the story | accepted (D234): SkTr_G_Rank2Contracts, SkTr_G_Rank3Contracts |
| V-05 | value | hideout stash credits (§3.1) and the escape books' stash (E-02) | the minor purse row PAY-03 at the hunter's tier | a stash is a purse you find instead of take; no new scale | accepted (D234): SkTr_G_Stash_MinorPursePct |
| V-06 | value | purse of a template-crew captor (E-05) and of the template kidnapper (S-13) | PAY-03 at the strike's tier | D189 and D204 pay "the captor's/kidnapper's purse", but template crews carry no purse (D178); a minor's purse is the smallest named purse | accepted (D234): the PAY-03 globals at the strike's tier |
| V-07 | value | T1 cache: credits when the crew ship-parts unlock is not taken | 25,000 credits | the same size as the Counting Room float (S-16) | accepted (D234): SkTr_G_Ending_T1_CacheCredits |
| V-08 | value | S-09 forged credential price at the Key's fixer | 5,000 credits | a Small mission's pay at L30 (PAY-01); a bought shortcut should cost about one job | accepted (D234): SkTr_G_Cost_ForgedCredential |
| Q-01 | question | Not Worth the Bounty: who flees | template crews only; named tier-1 hunters keep their own behaviour | a named hunter's behaviour comes from its own record (D41, D61); keeps the perk on template strikes | answered (D234): template crews only (§7.1 V-03) |
| Q-02 | question | Elusive: a second success | "Wow" pay only after the first cosmetic | the cosmetic is one item (N25: a 19th reward wearable) | answered (D234): yes, "Wow" pay only (§9 CH-03) |
| Q-03 | question | rivals' and story hunters' signature ships | registered trophy, like the four boss ships | D184 says boss signature ships come registered; closing-beats.md gives each of them a ship in the Dead ending | answered (D234): yes, registered (§3) |
| Q-04 | question | Merriday's purse | PAY-03 at the tier-4 end | the spec gives him store-bought loot and "nothing special" (spec §13, D90) | answered (D234): PAY-03 at the tier-4 end (§3) |
| Q-05 | question | F4: "the Fleet records you handed over count as your arrest-style commendation" (spec §12) | a Commendations line only, not the T4 Alliance Commendation perk | the 10% paydown perk is T4's own coin (D187); the spec's wording reads as the list entry | answered (D234): a Commendations line (§11 F4) |

## 18. Answers D192-D204 and D206-D209 (MASTER-PLAN §6 N20-N37)

<!-- wp036:table answers -->
| Decision | Plan item | Answer, as applied here | Where |
|---|---|---|---|
| D192 | N20 | recruitable: the 4 tier bosses and the 2 rivals; never Plumb, Mags or Marrick | §3, §6 |
| D193 | N21 | minor hunters never drop signature gear or a legendary roll | §3 |
| D194 | N22 | Venator needs your own band 4; the story floor doesn't count | §7.1 V-01 |
| D195 | N23 | Prepare to uninstall lists every reward record and won't finish while your home ship is ours | §1, §19 |
| D196 | N26 | distinct names (completed by D222); Brask's codenames are fixed backstory names | §5, §10, §13 |
| D197 | N27 | rank 4 only at your own finale; a later side caps at 3; a betrayer gets 3 after probation | §7.2 |
| D198 | N28 | Venator payoffs small, from strikes sent anyway, at most once per in-game day | §7.1 V-04 |
| D199 | N29 | a locked room's trophies go to the outpost wall in a crate | §12 RM-06 |
| D201 | N32 | convert crew lines from their own voice type, through splice QA | §6 |
| D202 | N33 | a broken Rhee gives his stash code and Camulus Fire Control | §3 |
| D203 | N31 | X1 and X2 get no bundle | §11 |
| D204 | N24 | one escape reward per escape; credits from the captor's purse when none is left | §8 |
| D206 | N34 | Death Threat on a minor: double purse plus "Wow" pay, no item | §9 CH-02 |
| D207 | N35 | no outpost: the crate waits in our storage cell until the outpost wall is built | §12 RM-07 |
| D208 | N36 | the band-4 Commendation (Six-Figure Head) only from your own price | §10 CM-06 |
| D209 | N37 | the side's room is an ending reward for every ending; rank 4 is a title plus a small perk (options §7.3) | §7.2, §7.3, §11 |

D200 (release-page AI disclosure) belongs to WP-138 and is not a reward. D205 (no Xbox or PS5 testing) applies to every test of these rewards: PC only.

## 19. Record count (before building)

Counted from the tables above. "Preferred" assumes G-49 passes (quality OMOD attached at hand-off, no tier copies); "fallback" multiplies each unique and wearable reward piece by 4 tier copies. Records other WPs own (hunters, their ships, the side factions, the crew NPCs) are not counted here.

<!-- wp036:table records -->
| Record type | What | Preferred | Fallback | Basis |
|---|---|---|---|---|
| WEAP | signature weapons | 9 | 36 | §4 weapons |
| ARMO | signature set pieces: helmet, suit (or coat) and pack for 9 sets | 27 | 108 | §4 sets, 3 pieces each |
| ARMO | Venator Mask and Venator Longcoat | 2 | 8 | N-01, N-02 |
| ARMO | Hollow Wake Raider set (Epic): helmet, suit, pack | 3 | 12 | N-15 |
| ARMO | Elusive cosmetic | 1 | 4 | N-27 |
| MISC | Mantis Plaque, The Broker's Scale, Your Lot File, Warrant Stock, The Leader's Marker, war-chest key | 6 | 6 | N-16 to N-20, N-29 |
| BOOK | Eleos note | 1 | 1 | N-28 |
| PERK | Venator perk, Slipped the Cuffs x3, Alliance Commendation, The Fleet's Copy, 6 crew perks, rank 4 perk | 13 | 13 | §6, §7 |
| COBJ | Camulus Fire Control recipe, outpost Ledger Wall recipe | 2 | 2 | N-04, RM-04 |
| GBFM | Camulus Fire Control ship part | 1 | 1 | N-04 |
| CELL | Collector's Office, Captain's Berth | 2 | 2 | RM-01, RM-02 |
| MESG | Commendation lines | 8 | 8 | §10 |
| GLOB | globals in §16 | 94 | 94 | §16 |
| QUST | SkTr_Rewards | 1 | 1 | F-87 |
| Total | | 170 | 296 | sum of the rows above |

Not counted, because their WPs own them: the PKIN, STMP and MSTT records a ship part may need (F-89, G-53 decides), display-case containers and filter FormLists of the Ledger Wall (F-91, G-56), wanted posters (F-91), crew quests and crew NPC setup (F-92), and the Merriday recognition perk (D79).
