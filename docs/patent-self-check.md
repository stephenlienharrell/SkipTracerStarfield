# Patent self-check v0, claim by claim

**This is not legal advice.** Nobody on this project is a patent attorney, and there is no attorney review (D211). This is Claude's own reading of the claims against our design. Stephen has accepted the risk. The mod is free (D85, D216).

Status: v0, written by WP-028 on 2026-12-09, before any game code exists. WP-135 re-runs it against the release candidate and re-checks the pending application before release. If this file and `story/decisions.md` disagree, the decisions win. Report any disagreement to the orchestrator.

Sources are listed at the end ([S1] to [S8]). [S1] is the claims guide: the verbatim claims, the element breakdown, the safe and risky patterns (§6) and the attorney questions (§8 Q1-Q12). This file does not repeat the claim text. It uses the guide's element labels.

## 1. Answer in short

1. **No claim has every element met by our decided design** (§3, §4). All 11 independent claims need the same link: an outcome between the player and NPC #1 changes how a **different** NPC #2 is controlled. Our rule D24-R1 ("An event involving one NPC never changes a different existing NPC") removes that link, along with the D24 rules on fresh spawns, self-only memory, no promotions and no vacancy-filling. Dependent claims fall with their parent (§4.5). Be clear about how strong this is: only '908 is kept out by firm elements. '179 and '540 rest on element D, which is grey (Q3, G1), and '540 has no other missing element.
2. **That result depends on eight design requirements, DR-1 to DR-8 (§6).** Five places in the plan (R1-R5, §6.2) **could meet every element of a claim** if built as written. Two of them (R1, R2) already meet every element on a plain reading of their current text. Those are design risks, and the orchestrator must act on them (§6, table "Plan text as written"). The two biggest:
   - **Priority fill of hunter selection** (F-15, F-39). The director and Open Season take "the first N Active hunters by fixed priority". So when hunter A is dead or retired, hunter B moves up into A's place. That fails our own counterfactual test, contradicts D63 ("never another named hunter") and is vacancy-filling. On a plain reading it meets every element of '540 claim 1 and pending claim 37. Fix: DR-1.
   - **Associate crews seeded from vanilla outcomes** (D70, F-53). "Rake killed → Rake's crew hunts you, and the dossier cites your choice" is the textbook revenge-propagation pattern (guide §6.2 #1). On a plain reading it meets every element of '179 claim 1 and '540 claim 1. Fix: DR-6.
3. **The pending application (US 2025/0108303 A1, claims 37, 44 and 51 as published) is the weakest point.** It needs no "oppose", no hierarchy and no display. Our only answer to it is element J′ (NPC #1's status change must affect NPC #2), and our position there is grey because of the bounty conduit (G1). The examiner rejected these claims on 2026-07-28, so the claims will probably change. WP-135 must re-read them.
4. **Price (D02): recommend per-mission for WP-071** (§7). Price goes up when a mission, heist or story stage completes, not when the player kills someone. Per-kill stays as a switchable option. This changes what players see, so it goes to Stephen through WP-030.
5. **D50 (city security) passes, if DR-2 is followed:** the alliance is set and cleared from player state only, never when an encounter ends. **D212 (Juno always leads) passes:** no leader is ever picked from who survived (§8).

## 2. Scope and method

**Claims checked.** These are every independent claim in [S1] §3 and Appendix A:

- US 10,926,179 B2: claims 1, 19 and 36.
- US 11,660,540 B2: claims 1 and 14.
- US 12,201,908 B2: claims 1, 13 and 20.
- US 2025/0108303 A1 (pending, as published): claims 37, 44 and 51.

That makes 11 independent claims. The guide's §3.5 says "nine". That is a counting slip, and its own tables list 11. Each dependent-claim group in [S1] Appendix B is also covered (§4.5). Short names follow the guide: '179, '540, '908 and "pending".

**Claim IDs.** Each claim has an ID in this file, for example `US10926179-1`. The gate script `tools/gates/wp-028/check-claims.mjs` checks these IDs and element labels against `tests/gates/WP-028/claims-snapshot.txt`. `tools/gates/wp-028/extract-claims.mjs` rebuilds that snapshot from [S1].

**What "our design" means.** It means the Decided rows of `story/decisions.md`, the features in `plan/01-technical-features.md`, and the design requirements DR-1 to DR-8 in §6 of this file. Where a plan feature as written conflicts with a DR, §6 says so. The fix belongs to the WP named there.

**How an element is marked.**
- **met**: our design has the element on a plain reading. Where it is unclear whether we have it, we assume we do. For example, the tiers 1-4 are treated as a "hierarchy" for '908.
- **not met**: a D24 rule or a DR removes the element from every feature path in §5. "Firm" means the element is absent on any reasonable reading. "Grey" means it is absent on the plain reading, but a broader reading named in the grey areas (§5.2) or the questions (§9) could find it.
- **Reason** says why. **What keeps us outside** names the D24 rule (D24-R1 to D24-R5, from `docs/design-around-log.md`), the decision, the DA rule or the DR. **Evidence** names the feature (F-ID) and the WP whose gate will prove it once built. No code exists yet, so this evidence is design evidence. WP-135 replaces it with evidence from the built plugin.

**The D24 rules** (from `docs/design-around-log.md`, copied from the D24 row):
- **D24-R1**: An event involving one NPC never changes a different existing NPC.
- **D24-R2**: New hunters spawn from fixed tiers. These are fixed tier templates, and the tier follows the player's bounty band.
- **D24-R3**: Hunter memory is self-only.
- **D24-R4**: There are no promotions.
- **D24-R5**: There is no vacancy-filling.

**The dialogue guard D139.** "Every hunter callback is keyed only to that speaker's own last encounter with the player. No line mentions another hunter, or a change in another NPC caused by what happened to someone else." This is DA-03 in the design-around log. It carries D61's writing rule (no line, dossier or log mentions another hunter's changed state) and D138's rule for Marrick.

## 3. Summary: every claim

| Claim | Type | Elements met | Elements not met | Result | Element(s) that keep us out |
|---|---|---|---|---|---|
| `US10926179-1` | method | 4 | 2 | not every element met | D (grey), F (grey) |
| `US10926179-19` | apparatus | 4 | 2 | not every element met | D (grey), F (grey) |
| `US10926179-36` | means-plus-function | 4 | 2 | not every element met | D (grey), F (grey) |
| `US11660540-1` | method | 5 | 1 | not every element met | D (grey) |
| `US11660540-14` | apparatus | 5 | 1 | not every element met | D (grey) |
| `US12201908-1` | method | 4 | 2 | not every element met | J (firm), K (firm) |
| `US12201908-13` | apparatus | 4 | 2 | not every element met | J (firm), K (firm) |
| `US12201908-20` | medium | 4 | 2 | not every element met | J (firm), K (firm) |
| `US20250108303-37` | method (pending) | 5 | 1 | not every element met | J′ (grey) |
| `US20250108303-44` | apparatus (pending) | 5 | 1 | not every element met | J′ (grey) |
| `US20250108303-51` | medium (pending) | 5 | 1 | not every element met | J′ (grey) |

Only '908 is kept out by a firm element: no hunter's status ever drives the control of another member of its faction (J). No promotions, no vacancy-filling, fixed seats, and the leader is never picked from who survived. For '179 and '540 the answer rests on element D, and for the pending claims on J′. Both are grey for the same two reasons. First, the guide itself marks "the bounty rises and fresh hunters spawn from fixed tier templates" as grey for '179 and '540, because it is unsettled whether creating an NPC counts as "changing" one (Q3). Second, a kill can raise the player's price, which is a conduit from NPC #1 to the next hunter (G1). We have no element that is firmly absent from '540, and it needs no display. That is why §7 recommends per-mission pricing: it moves escalation onto the guide's safe row ("time, quest milestones or player choices"). Elements that only restate a missing element (for example F′, "controlling ... with the changed parameters") are marked met whenever the element they follow is grey.

## 4. Claims, element by element

### 4.1 US 10,926,179 B2, claims 1, 19 and 36

Claim IDs: `US10926179-1`, `US10926179-19`, `US10926179-36`

Claim 19 is the apparatus form of claim 1 (processor, memory, display). Claim 36 is the means-plus-function form. Both have the same elements [S1 §3.1].

| Element | What the claim needs | Our design | Firmness | Reason | What keeps us outside | Evidence |
|---|---|---|---|---|---|---|
| A | game events involve an avatar operated by the player | met | - | Starfield's player character is the avatar, and every encounter involves it. | - | - |
| B | a first NPC that automatically opposes avatars, controlled by stored parameters | met | - | Every hostile hunter and grunt is controlled by the engine from its stored record, combat style and actor values. | - | F-19, F-20, F-22 |
| C | detecting a predefined event that is an interaction between the avatar and the first NPC | met | - | Encounter scripts detect kills, bleedout, stuns, buy-offs and the player fleeing, and write the result into that hunter's own record. | - | F-19, F-31 |
| D | changing stored parameters of a second NPC based on that detection | not met | grey | No script writes another existing NPC's record, stats, rank, gear, AI, faction or selection because of an encounter. Escalation reads player state only, and new hunters are new spawns from fixed templates. Grey because the guide itself marks "bounty rises, fresh template hunters spawn" as grey (Q3: is creating a hunter "changing" one?) while a kill can raise the price (G1). Per-mission pricing (§7) moves this to the guide's safe row. | D24-R1, D24-R2, D24-R3, D24-R5; DR-1, DR-6 | F-15, F-19, F-22, F-39, F-53; WP-045, WP-047, WP-107 counterfactual gates |
| E | the second NPC also automatically opposes avatars | met | - | We assume the worst. Every hunter and template spawn opposes the player, so if D were found, E would be too. | - | F-22 |
| F | outputting an indication of the second NPC's changed parameters | not met | grey | No existing NPC's parameters change, so none are shown. The device is a dossier, not a stat feed, and no line, slate or dossier says another hunter changed, grew stronger or was sent because someone else fell. Grey only because the device does announce incoming hunters ("Vey is 2 jumps out"), which would count if D were found through Q3. | DA-02, D61, D139; DR-6, DR-7 | F-43, F-45, F-28, F-78; WP-078 dialogue lint |

### 4.2 US 11,660,540 B2, claims 1 and 14

Claim IDs: `US11660540-1`, `US11660540-14`

Claim 14 is the apparatus form [S1 §3.2]. This claim needs no display, so hiding a change does not help. Our answer rests on D.

| Element | What the claim needs | Our design | Firmness | Reason | What keeps us outside | Evidence |
|---|---|---|---|---|---|---|
| A | avatar operated by player input | met | - | The player character is the avatar in every encounter, as for '179 A. | - | - |
| B | a first NPC that responds to and automatically opposes the avatar, from stored parameters | met | - | Hostile hunters and grunts fight the player under engine control from their stored records, as for '179 B. | - | F-19, F-20, F-22 |
| C′ | detecting outcomes of the interactions that meet a predefined condition | met | - | Each encounter's outcome is classified (killed, beaten and escaped, stunned, bought off, player fled) and stored in that hunter's record. | - | F-19 |
| D | changing a second NPC's stored parameters based on that detection | not met | grey | As for '179 D: grey through Q3 and G1, firmer with per-mission pricing (§7). Selection of every named hunter depends only on that hunter's own status and fixed slot, and on player state (DR-1). Faction-level relations are never set or cleared by an encounter's outcome (DR-2). | D24-R1, D24-R3, D24-R5; DR-1, DR-2, DR-6 | F-15, F-37, F-39, F-53; WP-047, WP-107, WP-045 |
| E | the second NPC automatically opposes the avatar | met | - | We assume the worst. Every hunter and template spawn opposes the player, as for '179 E. | - | F-22 |
| F′ | controlling the second NPC with the changed parameters | met | - | We assume the worst. This element only follows D: if a band-chosen template spawn counted as a "changed" NPC (Q3), it is then controlled by those parameters. | - | F-22, F-30 |

### 4.3 US 12,201,908 B2, claims 1, 13 and 20

Claim IDs: `US12201908-1`, `US12201908-13`, `US12201908-20`

Claim 13 is the apparatus form and claim 20 the medium form [S1 §3.3]. This claim says "interact", not "oppose", so allies count. In exchange it needs a faction hierarchy and a status change.

| Element | What the claim needs | Our design | Firmness | Reason | What keeps us outside | Evidence |
|---|---|---|---|---|---|---|
| A | avatar operated by player input | met | - | The player character is the avatar in every interaction, as for '179 A. | - | - |
| G | NPC #1 is in a faction with a hierarchy and interacts with the avatar based on its status in that hierarchy | met | - | We assume the worst. Hunters carry authored tiers 1-4 (minor or boss), and the Trackers and the Fleet have leaders, so a court could call the tier a status in a hierarchy. | - | F-20, F-22, F-23 |
| H | determining the outcome of an avatar-NPC #1 interaction | met | - | Encounter outcomes are determined and stored. | - | F-19 |
| I | changing NPC #1's status in the faction based on the outcome | met | - | We assume the worst. Tiers are fixed and no script writes a rank (D24-R4, D41), but a hunter's own life-cycle status does change after its own encounters: Dead, Retired, or Recruited (which moves a boss from a hunter faction to the player's crew). A court could call that a status or membership change in the faction. | - | F-19, F-26 |
| J | that status change affects control parameters of a second NPC in the same faction | not met | firm | Nothing reads one hunter's status to control another: no promotions, no vacancy-filling, fixed seats (DR-1). A hunter's death never feeds the player's price (DR-5), so it cannot reach another member through the band. The leader endings are chosen by the player in dialogue and act at faction level, and Juno always leads the regrouped Fleet (D212). | D24-R1, D24-R4, D24-R5, D212; DR-1, DR-3, DR-5 | F-15, F-39, F-49, F-56; WP-047, WP-107 |
| K | controlling the second NPC with those parameters | not met | firm | With no such parameters, there is nothing to control. | D24-R1 | F-15 |

### 4.4 US 2025/0108303 A1 (pending), claims 37, 44 and 51 as published

Claim IDs: `US20250108303-37`, `US20250108303-44`, `US20250108303-51`

Claim 44 is the apparatus form and claim 51 the medium form [S1 §3.4]. This is the broadest wording in the family: no "oppose", no faction, no display. These claims are under examination (non-final rejection 2026-07-28), so their wording will probably change. Re-check in WP-135.

| Element | What the claim needs | Our design | Firmness | Reason | What keeps us outside | Evidence |
|---|---|---|---|---|---|---|
| A′ | player input operates the avatar to interact with NPC #1 | met | - | Every encounter and every dialogue with an NPC is such an interaction. | - | - |
| L | NPC #1 responds to and automatically interacts with the avatar | met | - | All our NPCs respond to the player. | - | - |
| H | determining the outcome of the interaction | met | - | Encounter outcomes and dialogue outcomes are determined. | - | F-19, F-31 |
| M | changing a "status" of NPC #1 based on the outcome | met | - | Self-only memory does exactly this. A hunter's own record (Dead, Retired, beaten, scar stage) changes after its own encounter. | - | F-19, F-21 |
| J′ | that status change affects control parameters of a second NPC | not met | grey | Nothing that controls another NPC reads NPC #1's status. The director reads player state (band, side, story stage, time, location) and each hunter's own record for that hunter alone. Seats and slots are fixed per hunter (DR-1). Faction relations follow player state (DR-2). Betrayal and rescue stages come from the player's own act on a menu or a hostage, not from NPC #1's state (DR-3, DR-4). Grey because a kill raises the player's price, which can change which new template hunters are sent (G1). Per-mission pricing (§7) narrows this. | D24-R1, D24-R2, D24-R5; DR-1, DR-2, DR-3, DR-4, DR-5, DR-6 | F-10, F-11, F-15, F-37, F-39, F-42, F-56, F-57; WP-071, WP-047, WP-107 |
| K | controlling the second NPC with those parameters | met | - | We assume the worst. New template spawns are controlled from band-chosen templates, so if J′ were read to cover the band conduit, K would follow. | - | F-22 |

### 4.5 Dependent claims (all four documents)

A dependent claim includes every element of its parent. Every parent above has at least one element not met, so no dependent claim is met [S1 §2]. These rows also record whether our design has each **added** feature. Both safeguards are needed if a parent is narrowed or a new continuation is granted.

| Dependent group (as in the guide) | Claims | Parent met? | Added feature in our design? | Note |
|---|---|---|---|---|
| Trigger is avatar death or avatar entering a new zone | '179 2, 20; '540 2, 15; '908 2, 14; pending 41, 48, 55 | no | yes, alone | The player's defeat starts capture (F-40), and location changes wake the director (F-15). Neither changes a second NPC (D24-R1). Capture writes the captor's own record only. |
| Change is a status change in an NPC faction | '179 3, 15, 21, 33; '540 3, 16; '908 3, 15; pending 38, 45, 52 | no | yes, self-only | A hunter's own status (Dead, Retired, Recruited) changes after its own encounters, and a recruited boss leaves the hunter faction. Nothing about another NPC changes. Faction relations change only from player state (DR-2) or player-chosen story stages (DA-04). |
| Ranked hierarchy, rank tied to power; promote, demote, add or remove | '179 4, 16, 22, 34; '540 4, 17; '908 4, 16; pending 40, 47, 54 | no | removal only, self-only | D24-R4: no promotions or demotions, and tiers are authored and fixed. A recruited boss leaves the hunter faction, which a court could call "remove". It changes no other member. |
| Third NPC's status changes too | '179 10, 23; '540 5; '908 5 | no | no | Nothing changes a second NPC, so nothing changes a third. |
| Change is to appearance, personality trait, ability, "player interaction score" (chance to beat the player), or power center (fort) | '179 11-12, 17-18, 29-30, 35; '540 11, 19; '908 11, 18; pending 39, 46, 53 | no | yes, self-only | Scars, gear, tactics and hull stages change only for the hunter who was in the encounter (D41, D60, D24-R3). |
| Dialog selected from the event | '179 13, 31; '540 12, 20; '908 12, 19 | no | yes, self-only | Callbacks are chosen from the speaker's own record only (D61, D139). |
| First NPC's own parameters change too | '179 14, 32; '540 13; pending 43, 50 | no | yes | This is self-only memory. It is allowed because the second-NPC element is absent. |
| Online: send faction data to a server or another player's game, track defeat of their top member, give rewards, send notices | '179 5-9, 24-28; '540 6-10, 18; '908 6-10, 17 | no | no | The mod has no online features. |
| Detecting a predefined game event involving NPC #1 | pending 42, 49, 56 | no | yes, alone | Encounter events are detected, but nothing they produce controls another NPC (J′). |

## 5. Feature paths and grey areas

### 5.1 Feature paths checked

Each path is a chain that could link an outcome with NPC #1 to the control of NPC #2. The **counterfactual test** comes from `docs/design-around-log.md`. Hold the player's state constant and change how the encounter with A went. Then check whether anything about B changes.

| Path | Features | Chain to check | Missing element | Counterfactual result | Rule |
|---|---|---|---|---|---|
| P1 | F-10, F-11 (D02) | kill an NPC → the player's price → band → which template tier spawns | '179 D, '540 D, pending J′ (all grey); '908 J | B unchanged: the price and band are player state, and spawns come from fixed templates. | D24-R2, DA-01; G1; §7 |
| P2 | F-15 single strike | A dead or retired → which named hunter the director sends next | needs DR-1 | **Fails as written** (priority fill). Passes with DR-1. | DR-1, D24-R5 |
| P3 | F-39 Open Season (D40, D63) | A dead → who takes the seats | needs DR-1 | **Fails as written** when more Active hunters than seats are eligible. Passes with DR-1 (fixed seat map). | DR-1, D63, D24-R5 |
| P4 | F-39 waves | A's wave ends → B's wave starts | the timing gap is the same for every outcome | passes if every wave end counts the same (DR-8) | DR-8 |
| P5 | F-21, F-25, F-27 (D41, D60) | A survives → A's gear, scars, tactics and hull | NPC #2 does not exist (self-only) | B unchanged | D24-R3, D41 |
| P6 | F-28, F-45, F-84 (D61, D138, D139) | A's fate → B's lines, slates and dossier | '179 F; D | B unchanged: lines are keyed to the speaker's own record, and F-78 lints them. | D139, D61, DA-03 |
| P7 | F-37 (D50, D170) | hunt active or ended → city guards' faction relation | needs DR-2 | **Fails if** the alliance is cleared when an encounter ends. Passes with DR-2. | DR-2 |
| P8 | F-56, F-57 (D13, D124) | betrayal in front of the leader → the betrayed-ally hunter wakes | needs DR-3 | passes with DR-3: the stage comes from the D177 confirmation menu and writes nothing about the leader. | DR-3, D124 |
| P9 | F-49 (D84, D134, D212) | who leads the regrouped Fleet | '908 J; D24-R5 | passes: it is always Juno, and nothing reads who survived. | D212 |
| P10 | F-42 (D71, D120) | kidnapper beaten → companion released | needs DR-4 | **Fails for pending J′ if** release is keyed to the kidnapper's defeat. Passes with DR-4. | DR-4 |
| P11 | F-12 (D68) | the player kills a vanilla Tracker → first mark → a fresh hunter whose dossier names the kill | needs DR-5 | grey if the spawn fires on the kill event. Passes with DR-5 (the kill seeds the player's file, and the director sends on its schedule). | DR-5 |
| P12 | F-53 (D69, D70) | the player's vanilla Crimson Fleet choice (Rake killed and so on) → an associate crew enabled, whose dossier cites the choice | needs DR-6 | **Fails as written**: it meets every element of '179 and '540 on a plain reading. Passes with DR-6 (the choice changes slate text only). | DR-6 |
| P13 | F-26, F-92 (D20, D190, D192) | A recruited → other hunters' tactics | D | B unchanged: crew perks change only the player, the ship or pay (D190). | D24-R1; G5 |
| P14 | F-13, F-58, F-41 (G4) | pay-down, the Fixer, *Go to ground*, *Dead Letter*, contacts → heat for every hunter | '179/'540 B (NPC #1 does not oppose); pending M (nothing about the non-hostile NPC changes) | B unchanged by any hunter's fate | DR-7, D24-R1 |
| P15 | F-43, F-45 (D62, D109) | the device and the Broker's invoice list several hunters | '179 F | lists only the player's own acts and prices, never a hunter's resulting state | DA-02, DR-7 |
| P16 | F-62, F-75 (D90, D122, D137) | Starborn hunter arrival | D | player state only (Artifacts held, NG+) | DA-01 |
| P17 | F-79 (D138) | Hollow Wake contract outcome → Marrick | D; '179 F | the contract's outcome never changes the Shadow, and his lines never cite it | D138, D139 |

### 5.2 Grey areas G1-G6 (from `research/hunter-memory/00-synthesis.md`) and the design-around chosen

| ID | Grey area | Design-around chosen | Residual |
|---|---|---|---|
| G1 | The bounty as a conduit: killing A raises the band, and the band puts B into Open Season. | The band is player state (DA-01). Named-hunter eligibility is computed from band, stage and B's own record at read time, with fixed per-hunter slots (DR-1). Open Season is only *scheduled* by a band change, with a 24-hour warning. **Recommended extra margin:** price rises per mission, not per kill (§7). If per-kill is kept, kills of our named hunters add nothing to the price (DR-5). | Grey under the pending claim's J′. This is the main thing WP-135 re-checks. |
| G2 | Refilling a dead hunter's seat is vacancy-filling. | Fixed seat map: seat k of an Open Season belongs to a fixed hunter, rotated only by player-side counters. A seat whose hunter is not Active goes to a template crew, never to the next hunter (DR-1, D63, D24-R5). | None once DR-1 is built. **F-39 and F-15 as written do not do this (§6).** |
| G3 | Dormant → Active could read as a "status" change of B. | Activation reads only band ≥ B's authored tier and a story gate that is a player-side quest stage. Nothing about another hunter is read (DR-1). Better still, "Active" is computed when read, not stored by the director. | Grey only under a reading where any enable is a "change". Nothing ties it to another NPC. |
| G4 | Heat-lowering actions that involve NPCs (pay-down, the Fixer, bribes, *Go to ground*, *Dead Letter*). | Done through menus, quest stages or dialogue with non-hostile NPCs, acting only on player-side heat. The non-hostile NPC's own state is never written (DR-7). | The pending claim's "interact" stays broad (Q1). M is absent because the NPC's status does not change. |
| G5 | A recruited hunter must not change other hunters' tactics. | Converted hunters' crew perks change only the player, the player's ship or pay (D190). Their presence is not read by any hunter's AI or selection. | None. |
| G6 | The dossier must never say a hunter joined because another fell. | DA-02, D61 and D139. The F-78 lint scans hunter lines, slates and dossiers for other hunters' names. D69: a client is never "the partner of a hunter you killed". DR-6 extends this to vanilla NPCs' associates. | None once DR-6 is applied to D70. |

## 6. Design requirements and design risks

### 6.1 Design requirements (DR)

These are part of "our design" in §4. Each one goes to the WP named, through the orchestrator. Builders must not apply them from here.

| DR | Requirement | Applies to | Player-visible? |
|---|---|---|---|
| DR-1 | **Fixed slots, no priority fill.** No hunter's chance of being picked depends on another hunter's status. Open Season: an authored seat map per band, where seat k belongs to one named hunter. The seat map may rotate only by a player-side counter, for example the number of Open Seasons the player has had. A seat whose hunter is not Active (Dead, Retired, Recruited, Escaped-pending-return) gets a template crew. Single strikes work the same way: the director picks a slot from player state, and a slot whose hunter is not Active gets a template crew. Eligibility is computed when read (band ≥ authored tier and player-side story gate), not written by the director. | F-15, F-19, F-39; WP-045, WP-047, WP-107 | yes: as named hunters are closed out, named strikes get rarer instead of the rest coming more often (§10, item 2) |
| DR-2 | **City security from player state only (D50).** The alliance between a settlement's security faction and our hunter factions is set while the player is in that jurisdiction with a real vanilla bounty there (D170) and a hunt is scheduled by the director from player state. It is cleared when the player leaves, pays the bounty or drops in band. It is never set or cleared because an encounter ended or a hunter died, fled or was bought off. Faction level only; no relation to the player is written (E-08). | F-37, F-23; WP that builds F-37 | no |
| DR-3 | **Betrayal stage from the player's menu choice.** The betrayal stage that wakes Plumb or Mags (D124) is set by the D177 confirmation Message (a menu), not by a dialogue line with the leader or by a fight. It writes only player-side state (side, debt, flags). Nothing about the leader's own record, faction, rank or alias changes. The leader endings (kill, deal, spare, arrest) are authored stages chosen in dialogue that act at faction level (DA-04). | F-56, F-57; WP that builds them | no (D177's prompt is already decided) |
| DR-4 | **Kidnap release from the player's act on the hostage.** The companion is released by the player freeing them (opening the cell, talking to them), by paying, by trading themselves or by a timeout. It is never released because the kidnapper died or was beaten. The kidnapper's outcome goes into the kidnapper's own record only. | F-42; WP that builds it | slightly: beating the kidnapper does not by itself free the companion (§10, item 4) |
| DR-5 | **A kill only seeds the player's file.** A kill (D68 first marks, D02 per-kill if kept) only changes player-side numbers (file opened, price). The next hunter comes from the director on its normal player-state schedule, as a fresh template. Kills of our named hunters add nothing to the price, so that hunter A → band → hunter B cannot be traced through two named hunters. | F-11, F-12; WP-071 and the first-mark WP | yes if per-kill is kept: killing a named hunter does not raise your price (§10, item 1) |
| DR-6 | **Save-keyed vanilla outcomes change slate text only (D69, D70).** A vanilla outcome (Rake spared or killed, Mathis expelled, Estelle blamed, Burden of Proof evidence) may choose a contract's client and reason text. It must not enable, spawn, buff or time any NPC, or make a crew "associates" of the NPC whose fate it was. The hunters on those contracts are ordinary template crews sent by the director from player state. | F-53; WP that builds it | yes: D70's "Rokov's crew"-style associate crews become ordinary crews whose slate names the client (§10, item 3) |
| DR-7 | **Displays and heat-lowering touch only the player.** The device, the Broker's invoice (D62, D109) and every dossier list the player's own acts, prices and intel, never another NPC's resulting state. Pay-down, laundering, contacts, *Go to ground* and *Dead Letter* change player-side heat only and never write the state of the NPC the player dealt with. | F-13, F-41, F-43, F-45, F-58 | no |
| DR-8 | **Waves treat every outcome the same.** Open Season wave membership is fixed by the snapshot at the start. The next wave starts after the same gap whatever ended the last one (hunters killed, fled, bought off, or the player jumping away). | F-39; WP-107 | no |

### 6.2 Plan text as written: places that could meet every element

These are the design risks the orchestrator must see. Each is a place where the current text of `plan/01-technical-features.md`, a research note or a decision row would, on a plain reading, give **every element of at least one claim**, unless the DR is applied.

| # | Where (as written) | What it says | Claims it could meet in full | Fix |
|---|---|---|---|---|
| R1 | F-15 punch list "Picks: named hunter by fixed priority from `Active` hunters with authored tier <= band"; F-39 "seats ... taken by snapshot from Active named hunters by fixed priority"; `research/hunter-memory/part-c-director-and-open-season.md` §2.4 "the first `seats` hunters whose status is `Active` ... ordered by a fixed authored priority" | When A is Dead, Retired or Recruited, B (the next by priority) is picked or seated in A's place. Part-c §2.5 says this passes the counterfactual test. It does not: B's inclusion depends on how many higher-priority hunters are still Active. | '540 claim 1/14 (C′ A's outcome → D B selected, enabled and given packages → E → F′); pending 37/44/51 (A's status Dead → B's control). '179 1/19/36 as well if the device shows "B is 2 jumps out" (F). It is also vacancy-filling (D24-R5) and contradicts D63. | DR-1 |
| R2 | D70 and F-53 "enables pre-built associate crews (our own actors) whose dossiers cite the choice" | The player kills or spares a Crimson Fleet NPC in vanilla, and that NPC's associates are switched on to hunt the player, with a dossier citing the choice. This is the guide's risky pattern §6.2 #1 (revenge propagation). | '179 1/19/36 (all of A-F on a plain reading, assuming the vanilla NPC was an opponent in that quest: the outcome is detected, a second NPC is changed from disabled to hunting, it opposes, and the dossier is the indication); '540 1/14 | DR-6 |
| R3 | F-37 and D50 "while a hunt is active" | If "hunt active" ends when the encounter ends, killing hunter A changes the guards' faction relation, and the guards oppose the player where they have a bounty. | '540 1/14 and pending 37/44/51, if a faction relation counts as a control parameter of the guards (which we assume). D50's patent form is still **Proposed** in `story/decisions.md`. | DR-2 |
| R4 | F-42 "released by ... track the hunter (rescue modelled on *Matters of the Hart*)" | If beating the kidnapper sets the release stage, then A's status (beaten) changes the companion's control. | pending 37/44/51 (no "oppose" needed) | DR-4 |
| R5 | F-11 "Named hunters count like any other kill" and D02 per-kill | Killing named hunter A raises the price, the band crosses an edge, and named hunter B becomes eligible. This is G1 in its purest form. | pending 37/44/51 if J′ is read through the player's price (grey) | DR-5, §7 |

R1 and R2 are the ones where our own plan text currently meets every element on a plain reading. R3 to R5 depend on how the feature is built.

## 7. Per-kill vs per-mission price (D02), for WP-071

**Question.** D02: "Tracker side: each Fleet NPC you kill raises the Fleet's bounty on you. Fleet side: Fleet quests, heists and each Tracker you kill raise it." F-11 keeps a switch between per-kill and per-mission. WP-071 sets the default from this check.

**Analysis.**
- With per-kill, the price trigger is an outcome of an interaction with an opposing NPC (a kill). That is '179 C and '540 C′ for NPC #1, and under the pending claim the victim's status (dead) is the start of the chain. The only thing between that kill and the next hunter is player state (the price and band) and fixed templates. No existing NPC is changed, but the guide marks exactly this chain (bounty rises, fresh template hunters spawn) as **grey** for '179 and '540 (Q3). It is also the G1 conduit for the pending claim's J′. With per-kill pricing, element D of '540 is grey and '540 has no other missing element.
- With per-mission, the price trigger is a quest stage: a board contract, a heist or a story stage completed by the player's choice. The guide's table [S1 §5] marks "escalation driven only by time, quest milestones or player choices" as outside all three granted patents and grey only for the pending claim. The chain no longer starts at NPC #1's status. A board contract may still end in the target's death, but the price follows the quest stage the player chose to complete, not the kill.
- Gameplay cost: a Tracker who kills Fleet NPCs in free roam is no longer priced up for it. Board contracts and heists still raise the price, and the vanilla crime system still adds vanilla bounty where vanilla does. We only read vanilla bounty and never write it for our prices (D158).

**Recommendation: per-mission for WP-071.** The default of the F-11 switch is per-mission. Our Fleet and Tracker prices rise when a board contract, heist, side job or story stage completes, by an authored amount per mission (tuned in `docs/tuning.md`, WP-031). Free-roam kills add nothing to our prices. Per-kill stays available as the switch's other setting. If Stephen keeps per-kill, DR-5 applies: kills of our named hunters add nothing, and the price write never records who died (F-11, D24). This changes what players see against D02, so it goes to Stephen through WP-030 (§10, item 1). Until he answers, WP-071 builds both modes and ships the default he picks.

## 8. D50 and D212 checked

**D50 (city security takes sides), patent form Proposed.** The decided behaviour is guards siding with the Trackers against a wanted player, or against the Fleet hunters of a Tracker player. Narrowed by D158 and D170: only where the player has a real vanilla bounty. It is a faction-level relation between a vanilla security faction and **our** hunter factions, written at runtime and never touching `PlayerFaction` (E-08). That is Bethesda's ordinary guard behaviour, keyed to the player's crime state. Element check: it can meet '540 and the pending claims only if an encounter's outcome sets or clears it (R3). With DR-2 it is set and cleared from player state only, so '540 D and pending J′ are not met. **Result: D50 passes with DR-2.** Recommendation to the orchestrator: when Stephen next reviews decisions, D50's "patent form [Proposed]" can be closed as the DR-2 wording. That is not player-visible.

**D212 (Juno Sayle always leads the regrouped Fleet).** It replaces D84's fallback chain (Naeva → Estelle → Rokov → an authored captain) and D134's placeholder. That chain read who was dead or jailed and put the next in line in charge: vacancy-filling, the '908 pattern (one NPC's status in a hierarchy deciding another's role). With D212 the leader on SysDef saves is always Juno. The only input is the vanilla questline's outcome (a player-side save state), and nothing reads whether Naeva, Estelle or Rokov is alive, jailed or removed (F-49). The same holds for D171 (Mags speaks for Delgado on saves without *Rook Meets King*). That is keyed to the player's vanilla quest progress, not to Delgado's fate, and Delgado is unchanged. **Result: D212 passes. '908 J is not met, and D24-R5 holds.** Related: D134 (no Tracker fallback, all leaders Essential) leaves no chain on the Tracker side either. D165 stops a leader being killed before his vanilla questline resolves, so no faction ever loses its head by a fight with the player before the authored ending.

**Other rows from the WP-028 list:**
- D40 (Open Season, triggered only by player state): passes with DR-1 and DR-8.
- D41 (self-only upgrades): passes, path P5.
- D61 (callbacks from the hunter's own history, writing rule): passes, path P6.
- D124 (betrayed-ally hunter switched on by the betrayal's quest stage): passes with DR-3, path P8. Plumb and Mags were the player's allies, so this is a change to an existing NPC. It is not met because the trigger is the player's own menu choice and no NPC #1's status feeds it. Keep it so.
- D131 (title, prefix, the banned word): this file and every file of this WP avoid the word (gate `leaf-wp-028.1:G11`). DA-05 holds.
- D138 (Marrick and the Hollow Wake contract): passes, path P17.
- D211 (no attorney): this file is the self-check D211 asks for. It is not legal advice.

## 9. The guide's questions Q1-Q12: working answers without an attorney

| Q | Question (short) | Working answer for this project |
|---|---|---|
| Q1 | What did the pending case's 2026-07-28 rejection say, and what will issue? | Unknown: the file wrapper was not read. WP-135 re-reads the published claims and status within 14 days of the release build. Until then, assume the broad claims 37/44/51 and rely on J′ (§4.4). |
| Q2 | Who infringes the method claims of a mod, and do the medium claims reach a download? | The mod is free on Nexus (D85, D216), so the sales questions fall away. The player runs the method. Inducement needs knowledge plus intent, and a documented design-around supports good faith. The medium claims ('908 20, pending 51) have the same elements as their method claims, so they are not met either. |
| Q3 | Is creating a new NPC from a fixed template "changing" a second NPC's parameters? | Treated as grey. That is why spawns are template-only, chosen from player state, and never named after or tied to another NPC's fate (D24-R2, DR-5, DR-6). |
| Q4 | Could "second NPC" mean the same NPC later, or a respawned copy? | Named hunters are single placed actors, never duplicated or respawned as copies (F-20). Their later selves are the same NPC, which the claims distinguish from a "second" one. Grey only if a court reads it that way. |
| Q5 | Are faction-level consequences of a leader's fate a change to a second NPC? | Endings are authored stages chosen in dialogue that act at faction level (DA-04). They are the same whatever happened in fights, and leaders cannot die before their questline resolves (D165). Juno always leads (D212). |
| Q6 | Does estoppel from the '179 amendments carry over? | Unknown. We do not rely on it. Every claim is avoided on its own elements. |
| Q7 | Is hunter dialogue that mentions another hunter an "indication"? | Avoided entirely: D61, D139 and the F-78 lint. |
| Q8 | Do pre-2015 games and §101 give leverage? | Possibly, but invalidity is a defence after a suit, not a plan. We rely on non-infringement. |
| Q9 | Realistic risk level? | Low for a free mod with a documented design-around, but not zero. Stephen accepted it (D211). |
| Q10 | Creations agreement warranty and indemnity? | Moot: release on Nexus only, no Creations (D216). |
| Q11 | Ask for a license? | Not pursued. No outside contact without Stephen (AGENTS.md). |
| Q12 | Exposure outside the US? | The family is US-only per the guide. No action needed. |

## 10. Recommendations that change what players see (for Stephen, through WP-030)

| # | Recommendation | Why | Route |
|---|---|---|---|
| 1 | Price per mission, not per kill, as the default (§7). If per-kill is kept, kills of our named hunters add nothing to the price (DR-5). | Removes NPC #1's fate from the start of the bounty conduit (G1). This is the pending claim's weakest point. | Stephen, through WP-030 (decision change to D02) |
| 2 | Fixed seats and slots for named hunters (DR-1): a closed-out hunter's slot goes to a template crew, so named strikes get rarer as hunters are closed out. | Removes the priority fill that meets every element of '540 and the pending claim as written (R1). It matches D63 already; for single strikes it is new. | Stephen, through WP-030 (confirm; refines D63 and F-15) |
| 3 | Save-keyed vanilla outcomes (D70) choose slate text only; no associate crews of a vanilla NPC are switched on (DR-6). | Removes revenge propagation that meets every element of '179 and '540 as written (R2). | Stephen, through WP-030 (decision change to D70) |
| 4 | Kidnap release comes from freeing the hostage, paying, trading or timing out, not from beating the kidnapper (DR-4). | Keeps the pending claim's J′ out of the rescue (R4). | Stephen, through WP-030 (small; refines D71/F-42) |
| 5 | Optional: the D68 first-mark dossier names the player's warrant (for example "killing of an Alliance agent") rather than the victim, and the hunter comes on the director's schedule (DR-5). | Extra margin on '179 F. The schedule part is not player-visible. | Stephen, through WP-030 (optional wording) |

Not player-visible, for the orchestrator to put into the WPs: DR-2 (F-37), DR-3 (F-56/F-57), DR-7 and DR-8, and the DR-1 counterfactual case in the WP-045, WP-047 and WP-107 gates.

## 11. Re-check plan (WP-135)

- Re-run `tools/gates/wp-028/check-claims.mjs` on this file after updating it against the built plugin. The script takes the file path, so WP-135 can point it at the final version.
- Replace design evidence with built evidence: the counterfactual log entries from WP-045, WP-047 and WP-107 (including a DR-1 case: kill A, check that B's slot is unchanged); the F-78 lint output; the D50 relation set and clear log (DR-2).
- Re-read the pending application's status and claims, with the date and source. Add any new or amended claim to §4, and to the snapshot through `extract-claims.mjs` once [S1] is updated.

## Sources

Research files are cited by path here only. Some folder names hold a word we never use in our own names (D131).

- [S1] the claims guide: `research/nemesis-catalog/06-patent-claims-and-design-guide.md` (project files): §1 family, §3 elements, §5 combinations, §6 design guide, §8 Q1-Q12, Appendix A claims, Appendix B dependent claims.
- [S2] the earlier patent research note: `research/nemesis-catalog/04-patent.md` (project files): family history, prosecution and design approaches.
- [S3] `research/hunter-memory/00-synthesis.md` (project files): G1-G6 and the director design.
- [S4] `research/hunter-memory/part-c-director-and-open-season.md` (project files): §2.4 membership rule, §2.5 counterfactual test.
- [S5] `story/decisions.md` (project files): rows D02, D13, D24, D40, D41, D50, D61, D62, D63, D68, D69, D70, D84, D124, D131, D134, D138, D139, D158, D165, D170, D171, D177, D190, D211, D212.
- [S6] `plan/01-technical-features.md` (project files): F-10 to F-15, F-19 to F-28, F-37, F-39, F-42, F-43, F-45, F-49, F-53, F-56 to F-58, F-71, F-78.
- [S7] `story/narrative/v1-narrative.md` (project files): §8 betrayal.
- [S8] `docs/design-around-log.md` (this repo): D24-R1 to D24-R5, DA-01 to DA-06, the counterfactual test.
