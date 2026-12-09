# Fixture: positive control for leaf-wp-028.1:G5

Copy of the claim sections of docs/patent-self-check.md with every element of the '540 claims marked met. check-claims.mjs --rule not-all-met must flag it.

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
| D | changing a second NPC's stored parameters based on that detection | met | - | As for '179 D: grey through Q3 and G1, firmer with per-mission pricing (§7). Selection of every named hunter depends only on that hunter's own status and fixed slot, and on player state (DR-1). Faction-level relations are never set or cleared by an encounter's outcome (DR-2). | D24-R1, D24-R3, D24-R5; DR-1, DR-2, DR-6 | F-15, F-37, F-39, F-53; WP-047, WP-107, WP-045 |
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

