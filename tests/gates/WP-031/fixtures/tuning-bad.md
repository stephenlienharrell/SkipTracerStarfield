# Tuning sheet: prices, bands, quiet windows, buy-offs, Open Season and every timer

Written by WP-031 (leaf-wp-031.1) on 2026-12-09; values filled the same day from `story/content/tuning-and-ship-drafts.md`, decided by Stephen as D233 with two changes (every per-mission price doubled; buy-off 50% of the band total). Feature blocks F-10, F-11, F-15, F-31, F-39 (`plan/01-technical-features.md`); decisions in `story/decisions.md` (Decided rows only; m0 contract rev 3 added D226-D233); the repo's `docs/save-rules.md` §3 and `docs/patent-self-check.md` §6-§7. Read by WP-040 (ledger, D999), WP-047 (director), WP-071 (price sources), WP-107 (Open Season) and the reward WPs.

**Nothing here is invented.** Every row names one source (a D-ID, an F-ID or a file) and quotes it; `tools/gates/wp-031/check-tuning.mjs` checks that each quote is in that source, that each D-ID is Decided, and that every number below is the number in its quote. Rows sourced from `story/content/tuning-and-ship-drafts.md` quote that row's "Proposed value" cell of the decided draft (D233), and the gate also checks that the draft row has the same ID, the same price model and the same clock. Where no decided source gives a value, a cell would read **awaiting D217 draft** and keep WP-031 open (D217); since D233 no cell does.

## The three clocks (audit P-28)

Every timer names exactly one clock:

<!-- wp031:table clocks -->
| Clock | Meaning | How the code reads it |
|---|---|---|
| universal game time | Game days passed in the universal calendar; one wait or sleep on a slow-rotating body can pass many universal hours. | `Utility.GetCurrentGameTime()`; the window stores its absolute due time, timers are only wake-ups (`docs/save-rules.md` §3.3). |
| local time | The current planet's local hours, as the wait and sleep menus count them. | `GetHoursUntilLocalHour` and similar. No timer in v1 uses it; listed so a later timer can name it. |
| play time | Real seconds while the game runs (combat beats, countdowns, play-time floors). | `StartTimer` (seconds). Whether it keeps running while a menu is open is [Inferred: not yet tested in Starfield]. |

A deadline that runs out during a wait or sleep is deferred with a 24-hour grace (row TM-14). A window that both universal game time and a play-time floor guard ends only when both have passed.

## 1. Price per mission and per kill

**Switch:** `SkTr_G_PriceModel` (a global in our plugin, read by the price writer of F-11): `0` = per mission, `1` = per kill.
**Default: per mission (pending Stephen, patent self-check §7).** Stephen took the self-check's recommendation (`docs/patent-self-check.md` §7, §10 item 1): the price rises for finished jobs, heists and arc stages, not for each kill; D02 is superseded by D228. WP-071 builds both modes and ships per mission as the default; per kill stays behind the switch. In either mode a named-hunter kill adds 0 (row PR-07, DR-5). The amounts are D233's: per-mission prices doubled from the draft, per-kill amounts unchanged. Pacing (D233): band 3 after arc quest 2, band 4 on your own price at the end of arc quest 3; paydowns and buy-offs pull this back.

Model column: `per mission` rows add only when the switch is 0, `per kill` rows only when it is 1, `both` rows in either mode. Prices are flat credits, not level-scaled: the band edges are fixed (D06), so the price is too; only pay is level-scaled (D183). The settings terminal's hunt-frequency and cooldown options (D54) multiply the windows and timers below; the values here are the defaults.

<!-- wp031:table prices -->
| ID | Model | Event | Price written | Amount | Source | Quote |
|---|---|---|---|---|---|---|
| PR-01 | per kill | Tracker board contract completed (Tracker side) | Fleet price | +5,000 per contract (D233) | story/content/tuning-and-ship-drafts.md | +5,000 per contract (doubled by Stephen, D233; draft was 2,500) |
| PR-02 | per mission | Free-roam kill, either side | none | 0 | D228 | The bounty price rises for finished jobs, heists and arc stages, not for each kill. |
| PR-03 | both | Our own Fleet heist completed (Fleet side; D10); a heist that is also an arc-quest stage pays once, the higher of PR-03 and PR-05 | Tracker price (our own ledger number, never vanilla crime gold, D158) | +15,000 per heist (D233) | story/content/tuning-and-ship-drafts.md | +15,000 per heist (doubled by Stephen, D233; draft was 7,500) |
| PR-04 | both | Fleet quest or side job completed (Fleet side); arc quests use PR-05 and our heists PR-03 instead | Tracker price | +5,000 per job (D233) | story/content/tuning-and-ship-drafts.md | +5,000 per contract (doubled by Stephen, D233; draft was 2,500) |
| PR-05 | both | Authored story stage (D114): each arc-quest completion, quests 1 to 3 on both sides (*Sworn* and *Buy-In* count as quest 1); finale stages add 0 and use the band-4 floor (D146, BI-06) | the enemy side's price | +20,000 at each arc-quest completion (D233) | story/content/tuning-and-ship-drafts.md | +20,000 at each arc-quest completion (doubled by Stephen, D233; draft was 10,000) |
| PR-06 | both | Fleet NPC killed (Tracker side); a destroyed Fleet ship counts once, not per crew | Fleet price | +250 per Fleet NPC; named hunters 0 (PR-07) | story/content/tuning-and-ship-drafts.md | +250 per Fleet NPC; a destroyed Fleet ship counts once, not per crew. Named hunters 0 (PR-07). |
| PR-07 | per kill | One of our named hunters killed | none | 0 | D228 | in either model, killing one of our named hunters adds nothing to the price |
| PR-08 | both | Tracker killed (Fleet side, or an independent at band 2 or higher, D11) | Tracker price | +500 per Tracker; named hunters 0 (PR-07) | story/content/tuning-and-ship-drafts.md | +500 per Tracker; named hunters 0 (PR-07) |
| PR-09 | both | Fleet kill inside a main-quest scene (*One Small Step*, *Back to Vectera* and others) | none | 0 | D167 | Main-quest Fleet kills don't start a Fleet bounty |
| PR-10 | both | First Fleet kill while neutral with no bounty: opens the Fleet file (first mark, F-12; D04; the dossier names the warrant and the hunter comes on the director's schedule, D232) | Fleet price | 1,000 (set, in place of PR-06 or PR-02 for that kill) | story/content/tuning-and-ship-drafts.md | 1,000 (set, in place of PR-06 or PR-02 for that kill) |
| PR-11 | both | Wanted trait at mod start or when gained | Wanted entry on our ledger | 1,000 | D98 | The Wanted trait seeds a 1,000 Wanted entry on our ledger |
| PR-12 | both | Vanilla Fleet captain save at mod start (D121) | Tracker price | 15,000 | story/content/tuning-and-ship-drafts.md | 15,000 |

## 2. Bands and hysteresis

Band edges are D06's. Hysteresis is F-10's: a band is entered at its edge and left only 10% below it, so paying 1 credit cannot flip the band. The "leaves below" column is computed as edge × 0.9 and checked by the gate.

<!-- wp031:table bands -->
| ID | Band | Enters at | Leaves below (10% under the edge) | Source | Quote |
|---|---|---|---|---|---|
| BD-0 | 0 | under 1,000 | n/a | D06 | Bands: 0 (<1,000), 1 (1,000-14,999), 2 (15,000-49,999), 3 (50,000-99,999), 4 (100,000+ or the story climax). |
| BD-1 | 1 | 1,000 | 900 | D06 | Bands: 0 (<1,000), 1 (1,000-14,999), 2 (15,000-49,999), 3 (50,000-99,999), 4 (100,000+ or the story climax). |
| BD-2 | 2 | 16,000 | 13,500 | D06 | Bands: 0 (<1,000), 1 (1,000-14,999), 2 (15,000-49,999), 3 (50,000-99,999), 4 (100,000+ or the story climax). |
| BD-3 | 3 | 50,000 | 45,000 | D06 | Bands: 0 (<1,000), 1 (1,000-14,999), 2 (15,000-49,999), 3 (50,000-99,999), 4 (100,000+ or the story climax). |
| BD-4 | 4 | 100,000, or the story climax | 90,000 (a story floor holds regardless, BI-06) | D06 | Bands: 0 (<1,000), 1 (1,000-14,999), 2 (15,000-49,999), 3 (50,000-99,999), 4 (100,000+ or the story climax). |
| BD-H | all | hysteresis rule | 10% below the edge | F-10 | move down only 10% below an edge |

What the band adds up, per side state:

<!-- wp031:table band-inputs -->
| ID | Rule | Value | Source | Quote |
|---|---|---|---|---|
| BI-01 | Tracker member or Fleet member | vanilla bounty + the enemy side's price (a Tracker's enemy price is the Fleet price; a Fleet member's is the Tracker price) | D102 | Your band = vanilla bounty + your enemy's price. |
| BI-02 | Neutral player | vanilla bounty + the higher of the Fleet and Tracker prices | D128 | A neutral player's band uses the higher of the two prices (Fleet or Tracker) plus their vanilla bounty. |
| BI-03 | Independent player (D11, or dropped to independent by D92, D100, D101, D148 or a failed probation) | vanilla bounty + the Tracker price (replaces F-10's older "independent = Tracker price") | D226 | vanilla bounty plus the higher of the Tracker and Fleet prices |
| BI-04 | Joining a side | Trackers: vanilla bounty under 15k cleared; Fleet: the Fleet price cleared | D102 | Joining the Trackers clears vanilla bounty under 15k; joining the Fleet clears the Fleet price. |
| BI-05 | Tracker price | our own ledger number; vanilla jail and The Key's clearing never wipe it | D158 | vanilla jail or Key clearing doesn't wipe it |
| BI-06 | Story floor at a finale | band 4 until the confrontation resolves (lifts after the away clock TM-05) | D146 | the band-4 floor holds until the confrontation resolves |
| BI-07 | Band after an ending | Tracker kill 1, deal 2, mercy 1, arrest 0; Fleet kill 2, deal 2, records kept 1; betrayals 2, then 1 once the debt is paid | D187 | Band after: Tracker kill 1, deal 2, mercy 1, arrest 0; Fleet kill 2, deal 2, records kept 1; betrayals (T5, F4) 2, then 1 once the debt is paid. |
| BI-08 | Band after an ending, vanilla bounty | the higher of the ending band and the band from vanilla bounty | story/content/misc-gaps.md | Band after any ending = max(ending band, band from vanilla bounty). |

## 3. Quiet stretches

After each strike the director waits a quiet window before the next foreshadow (D36, F-15). Each window is universal game time with a play-time floor, so waiting or fast travel cannot compress it; the window ends when both have passed. Research constraint (not a decision): "Shorter at higher bands, never zero." (`research/hunter-memory/part-c-director-and-open-season.md` §2.2). The hours are D233's (`story/content/tuning-and-ship-drafts.md`).

<!-- wp031:table quiet-windows -->
| ID | Band | Quiet window | Clock | Source | Quote |
|---|---|---|---|---|---|
| QW-1 | 1 | 72 hours | universal game time | story/content/tuning-and-ship-drafts.md | 72 hours |
| QW-2 | 2 | 48 hours | universal game time | story/content/tuning-and-ship-drafts.md | 48 hours |
| QW-3 | 3 | 24 hours | universal game time | story/content/tuning-and-ship-drafts.md | 24 hours |
| QW-4 | 4 | 12 hours | universal game time | story/content/tuning-and-ship-drafts.md | 12 hours |
| QW-F | all | play-time floor under every quiet window: 20 minutes of play | play time | story/content/tuning-and-ship-drafts.md | 20 minutes of play |

## 4. Buy-off (bribe) formula and the other costs

The buy-off amount comes from the band, with a Persuasion-style check for the talk-down (F-31). The outcome goes to that hunter's own record only (D19). Per-hunter hooks (who takes what) are in `docs/roster.md` §4 and `story/content/minor-hunters.md`; they shape a hunter's behaviour, not the formula. Patent guard: no crew perk or other hunter's state changes a buy-off price (D24, rewards spec §8); CO-01's optional x1.5 step reads only that hunter's own record (D19, D61). Per-hunter buy-off hooks in `minor-hunters.md` (Lucky "always takes it", Repo "cash at the hatch") are behaviour and lines; if one ever needs a price change it must be a constant on that hunter alone (D24).

<!-- wp031:table costs -->
| ID | Item | Value | Source | Quote |
|---|---|---|---|---|
| CO-01 | Buy-off amount (bribe formula; input: the band) | Larger of a band minimum and 50% of your band total (D233). Minimums: band 1 2,000, band 2 4,000, band 3 8,000, band 4 15,000. Band total = vanilla bounty + the price that sets your band (BI-01..03). Optional self-only step: x1.5 for each earlier buy-off of this same hunter, capped at x3. | story/content/tuning-and-ship-drafts.md | Larger of a band minimum and 50% of your band total (Stephen, D233; draft was 10%). Minimums: band 1 2,000, band 2 4,000, band 3 8,000, band 4 15,000. Band total = vanilla bounty + the price that sets your band (BI-01..03). Optional self-only step: x1.5 for each earlier buy-off of this same hunter, capped at x3. |
| CO-02 | Talk-down check | Vanilla Persuasion speech challenge (the turn-based points challenge), offered only once the hunter has yielded. Difficulty by effective tier: tier 1 easy, 2 medium, 3 hard, 4 very hard. One step easier for a Mantis player against Spacers (D47). One try per encounter; a fail resumes combat. | story/content/tuning-and-ship-drafts.md | Vanilla Persuasion speech challenge (the turn-based points challenge), offered only once the hunter has yielded. Difficulty by effective tier: tier 1 easy, 2 medium, 3 hard, 4 very hard. One step easier for a Mantis player against Spacers (D47). One try per encounter; a fail resumes combat. |
| CO-03 | Venator payoff (tier-1 hunters pay you off; small, D198) | 1,000 credits per payoff, flat; at most once per in-game day (TM-17) | story/content/tuning-and-ship-drafts.md | 1,000 credits per payoff, flat; at most once per in-game day (TM-17, kept) |
| CO-04 | Betrayal premium (paid at once or carried as a debt; either way the Broker's slate opens the Counting Room, D227) | current price + 10% per band, as a debt (deadline TM-10) | D188 | Your current price plus 10% per band |
| CO-05 | Mags's sponsor's liability | the betrayal premium at the time of betrayal, capped at 50,000; paid to her in person only | story/content/misc-gaps.md | equal to the betrayal premium at the time of betrayal, capped at 50,000 |
| CO-06 | Pay-down at our kiosk activator | 1 credit per 1 of price | story/rewards/rewards-design-v1.md | Paydown at our kiosk activator, 1 credit per 1 of price |
| CO-07 | Fleet fixer laundering fee | about 25% | D09 | A Fleet fixer launders bounty for a fee of about 25%. |
| CO-08 | Escape contact The Fixer, laundering fee | 15% | F-13 | the escape contact The Fixer launders at 15% (D185) |
| CO-09 | Side rank 2 discount | 5% off paydowns and laundering | F-13 | side rank 2 takes 5% off paydowns and laundering (D180) |
| CO-10 | Alliance Commendation discount (ending T4) | 10% off paydowns for good | F-13 | the Alliance Commendation (ending T4) takes 10% off paydowns for good (D187) |
| CO-11 | Go to ground fee | 25% of your price, at least 10,000 (or the quest *Dead Letter*) | D189 | Going to ground costs 25% of your price, at least 10,000 |
| CO-12 | Constellation's ransom insurance | covers 75%, then 50%, then 25% of a ransom, scaled by band | D135 | ransom insurance covers 75%, then 50%, then 25%, scaled by band |

## 5. Open Season

Scheduled only from player state (D40), at band 3 and up (D104). Seats are fixed per band; empty seats go to fresh template crews, never another named hunter (D63). Which named hunter sits in which seat is the authored seat map in `docs/roster.md` §1a (D229, DR-1), rotated only by a player-side counter; a seat whose hunter is not Active gets a template crew. Waves treat every outcome the same (DR-8).

<!-- wp031:table open-season -->
| ID | Item | Value | Source | Quote |
|---|---|---|---|---|
| OS-01 | Lowest band | 3 days | D104 | Open Season only at band 3 and up. |
| OS-02 | Seats per band | 3 at band 3, 5 at band 4 | D63 | there is a fixed number of seats per band (3 at band 3, 5 at band 4) |
| OS-03 | Named hunters on screen at once | at most 2 | D63 | with at most 2 named hunters on screen |
| OS-04 | Grav jump | ends the current wave, not the Open Season | D63 | grav-jumping out ends the current wave, not the whole Open Season |
| OS-05 | Cancel by paying down (non-story only) | paying below band 3 cancels it | D63 | paying your bounty below band 3 cancels it |
| OS-06 | Story Open Season | cannot be cancelled; ends when its floor lifts (TM-05) | D146 | Paying down doesn't end a finale's Open Season |
| OS-07 | End on its own | when its seats are spent or its timer (OT-03) runs out | D93 | Open Season also ends on its own when its seats are spent or a timer runs out. |

Open Season timers:

<!-- wp031:table open-season-timers -->
| ID | Timer | Value | Clock | Owner | Source | Quote |
|---|---|---|---|---|---|---|
| OT-01 | Warning before it starts (Broker hail or poster) | 24 game hours | game time | F-39 | D63 | a Broker hail or poster gives you 24 game hours of warning |
| OT-02 | Play-time floor under the warning | 20 minutes of play | play time | F-39 | F-39 | a play-time floor (default 20 minutes of play) |
| OT-03 | Open Season timeout (D93; non-story; a story Open Season ends when its floor lifts, TM-05) | 72 hours | universal game time | F-39 | story/content/tuning-and-ship-drafts.md | 72 hours (non-story Open Season; a story one ends when its floor lifts, TM-05) |
| OT-04 | Gap between waves (the same whatever ended the last wave: dead, fled, bought off, out of range or a grav jump, DR-8) | 120 seconds | play time | F-39 | story/content/tuning-and-ship-drafts.md | 120 seconds |
| OT-05 | Time at band 3+ that schedules one (without paying below band 3) | 7 in-game days in a row at band 3+ | universal game time | F-39 | story/content/tuning-and-ship-drafts.md | 7 in-game days in a row at band 3+ without paying below band 3 |

OT-02's floor applies because Stephen pre-approved the play-time floor for D63's warning (MASTER-PLAN §1.2 N20 (h), answered 2026-12-09; D225 "The gate fallbacks in N20 are all pre-approved"). Its 20 minutes is F-39's default.

## 6. Every other timer and its clock

<!-- wp031:table timers -->
| ID | Timer | Value | Clock | Owner | Source | Quote |
|---|---|---|---|---|---|---|
| TM-01 | Director fallback wake | 4 hours | universal game time | F-15 | story/content/tuning-and-ship-drafts.md | 4 hours |
| TM-02 | Director wake debounce (folds a burst of events into one evaluation) | 3 seconds | universal game time | F-15 | story/content/tuning-and-ship-drafts.md | 3 seconds |
| TM-03 | Encounter watchdog age (asks for the cleanup stage only) | 96 hours | universal game time | F-15 | story/content/tuning-and-ship-drafts.md | 96 hours |
| TM-04 | Lower effective tier after a scrub, jammer, swapped or spoofed ship ("for a while", D57) | 72 hours after a one-off act (beacon scrubbed, registration spoofed, ship swapped); a fitted jammer or an unregistered ship lowers the tier for as long as it lasts (D184), then 72 hours more | universal game time | F-16 | story/content/tuning-and-ship-drafts.md | 72 hours after a one-off act (beacon scrubbed, registration spoofed, ship swapped). A fitted jammer or an unregistered ship lowers the tier for as long as it lasts (D184), then 72 hours more. |
| TM-05 | Story band-4 floor: away from an unresolved confrontation | awaiting D217 draft (starts when the player leaves the confrontation's location; starts again on return and leaving) | universal game time | F-10 | D213 | the story band-4 floor lifts after 3 in-game days away |
| TM-06 | Play-time floor under TM-05 (D213's clock; MASTER-PLAN §1.2 N20 (h)) | 60 minutes of play | play time | F-10 | story/content/tuning-and-ship-drafts.md | 60 minutes of play |
| TM-07 | Deal truce (no new price growth from the leader's side) | 30 in-game days | universal game time | F-56 | story/content/00-index.md | Truce length in all three Deals: 30 in-game days. |
| TM-08 | Parley invitation lapses if ignored | 8 in-game days | universal game time | F-55 | story/content/misc-gaps.md | If ignored for 7 in-game days it lapses with no penalty. |
| TM-09 | Epilogue after the confrontation resolves; Broker card after it | 1 in-game hour (or leaving the area); card 1 in-game day later | universal game time | F-57 | story/content/misc-gaps.md | Right after the confrontation resolves (leave the area, or 1 in-game hour). The Broker card comes 1 in-game day later by courier. |
| TM-10 | Betrayal debt deadline | 7 in-game days | universal game time | F-57 | D188 | payable as a debt with a 9 in-game-day deadline (D100) |
| TM-11 | Tracker member at 15,000+ vanilla bounty: pay-below deadline (starts at *Sworn* when already over, D144) | 7 in-game days | universal game time | F-46 | story/content/00-index.md | 7 in-game days, matching D100/D188 |
| TM-12 | Probation "Delivery": the deserter counts as escaped when out of range for | 2 in-game hours | universal game time | F-57 | story/content/misc-gaps.md | Marchetti escapes (out of range for 2 in-game hours) |
| TM-13 | Kidnapped companion released after a time limit (D94; one of the four releases of D231: the player's act on the hostage, paying, a trade, or this limit; never because the kidnapper died or was beaten) | 7 in-game days after the take | universal game time | F-42 | story/content/tuning-and-ship-drafts.md | 7 in-game days after the take |
| TM-14 | Grace when a deadline runs out during a wait or sleep | 24 hours | universal game time | all deadlines | docs/save-rules.md | A deadline that runs out during a wait or sleep is deferred with a 24-hour grace. |
| TM-15 | Go to ground: how long the hunts pause (fee or *Dead Letter*, D80, D189) | 14 in-game days | universal game time | F-58 | story/content/tuning-and-ship-drafts.md | 14 in-game days (fee or Dead Letter) |
| TM-16 | Scan-sweep probe countdown (tier 2+, non-aligned space) | about forty seconds |  | F-33 | story/narrative/v1-narrative.md | about forty seconds to make it |
| TM-17 | Venator payoff cap | at most once per in-game day | universal game time | F-90 | D198 | at most once per in-game day |
| TM-18 | Harrow's hail: weapons held until the warning ends | about 15-20 s; tune in playtest | play time | F-29 | story/content/dossiers.md | a scripted hail stage with weapons held until it ends (about 15-20 s; tune in playtest) |
| TM-19 | Achterberg's gloating hail before her wing arrives | about 30 seconds | play time | F-29 | story/content/minor-hunters.md | Her hail comes about 30 seconds before her wing arrives, every time |
| TM-20 | Buy-off or talk-down scene with no choice: combat resumes after | 30 s | play time | F-31 | F-31 | player walks off, 30 s timeout |

Owner WPs: F-10 is WP-040, F-15 WP-047, F-39 WP-107; every other owner is the WP that builds the named feature. WP-070's `docs/timers.md` (final audit M24-19) lists each timer's owner script, start and cancel points from this table.
