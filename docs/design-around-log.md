# Design-around log

Why Skip Tracer: Settled Systems is built the way it is around the hunter-memory patent family ('179, '540, '908 and the pending US 2025/0108303). Every independent claim needs a "second NPC" link: an event between the player and one NPC changes a *different* NPC (for example through a hierarchy, a promotion or a vacancy). We keep that link out of the design. This log records each design rule, the date we adopted it and why, so the reasoning is written down at the time we made it (it supports a good-faith belief of non-infringement). There is no patent attorney (D211, 2026-12-09): this log, the dialogue patent guard and Claude's claim-by-claim self-check (WP-028, final in WP-135) are what we rely on. Not legal advice.

Sources (project files): `story/decisions.md` rows D24, D131, D139, D211; the patent claims and design guide, research note `06-patent-claims-and-design-guide.md` §6 (safe and risky patterns); `research/hunter-memory/part-c-director-and-open-season.md` (the counterfactual test). Seeded by WP-003 on 2026-12-09; WP-028, WP-045 and later WPs add entries through `docs/parts/WP-NNN/design-around-log.md`, and the orchestrator merges them. WP-135 writes the final version.

## D24 rules

D24 (Decided, project rule, 2026-12-07): "an event involving one NPC never changes a different existing NPC. New hunters spawn from fixed tiers, memory is self-only, and there are no promotions or vacancy-filling." Each clause is one rule.

| ID | Rule | Date | Reason | How we keep it |
|---|---|---|---|---|
| D24-R1 | An event involving one NPC never changes a different existing NPC. | 2026-12-07 | This is the core element every independent claim of the patent family shares; without a change carried from one NPC to another, the claimed method is not practised. | No script writes another hunter's record, stats, rank, AI or gear because of what happened to a hunter; the counterfactual test below is run on every feature that touches hunters (WP-045, WP-053, WP-107, WP-120, WP-121, WP-122). |
| D24-R2 | New hunters spawn from fixed tiers (fixed tier templates; the tier follows the player's bounty band). | 2026-12-07 | Escalation then comes from a fresh spawn picked by player state, never from editing a hunter who already exists, which keeps us far from the claimed "modify a second NPC" step. | Grunts spawn into fixed alias slots from tier templates and are deleted after the encounter; named hunters are CK-placed actors in the holding cell, picked by the director from player state only. |
| D24-R3 | Hunter memory is self-only. | 2026-12-07 | A hunter who remembers only their own encounters with the player stays inside the safe pattern; memory shared or spread between hunters is the textbook claimed pattern (revenge propagation). | `SkTr_Memory` holds one record per hunter, written only by that hunter's own encounter script (WP-045 code review and log assertion). |
| D24-R4 | There are no promotions: no hunter climbs, drops or changes rank because of fights with the player. | 2026-12-07 | Promotion ladders, where a hunter who beats the player rises and that changes others, read directly on the '908 claims (hierarchy changes after an encounter). | Trackers and Fleet rosters are static, authored tiers (`docs/roster.md`, WP-031); no script writes a rank. |
| D24-R5 | There is no vacancy-filling: when a hunter dies or leaves, nobody inherits their slot, rank, gear or squad. | 2026-12-07 | Vacancy filling after a death is one of the claimed hierarchy behaviours; an empty seat filled by a fixed template, not by moving an existing NPC up, avoids it. | Empty seats in an Open Season wave get template crews (WP-107); a closed hunter's seat stays closed (WP-121). |

## Related rules (same goal, from later decisions and the design guide)

| ID | Rule | Date | Reason | Source |
|---|---|---|---|---|
| DA-01 | Escalation comes from player state only (bounty band, side, story stage, time, location), never from which hunter the player beat last. | 2026-12-07 | Keeping bounty and heat on the player keeps the cause of escalation on the player, not on another NPC, so no "second NPC" link forms. | D24; design guide §6.1 patterns 2 and 6; MASTER-PLAN §1 briefing item 4 |
| DA-02 | The tracker device is a dossier, not a stat feed: it never reports that another hunter grew stronger, was promoted or changed after an encounter. | 2026-12-07 | A "something has changed" report about other NPCs is one claimed element ('179 element F); a dossier about the player's own bounty is not. | D24; design guide §6.1 pattern 5, §6.2 pattern 4 |
| DA-03 | Dialogue patent guard: a hunter line refers only to that hunter's own past encounters with the player; no line mentions another hunter or says an NPC changed because of what happened to a different NPC. | 2026-12-09 | Spoken callbacks are a second way to show one NPC reacting to another's fate; keying every callback to the speaker's own record keeps dialogue inside the self-only rule. | D139; AGENTS.md (2026-12-09) |
| DA-04 | Story consequences hang on quest stages the player chooses (dialogue, menus) and act at the faction or world level, the same whether a leader died or fled. | 2026-12-07 | A faction-wide reaction to one NPC's death used as a systemic rule is a risky pattern; an authored quest outcome is not a per-NPC change. | design guide §6.1 pattern 7, §6.2 pattern 5, §6.3 |
| DA-05 | The mod, its records, scripts, store text and marketing never use the name of the patented system or describe the mod as that system. | 2026-12-09 | Marketing that copies the patent holder's pitch can be read as evidence of intent; a neutral name ("Skip Tracer", "Bounty Ledger") avoids it. | D131 (carried from D23); AGENTS.md; design guide §6.4 |
| DA-06 | No patent attorney; we rely on these rules, the dialogue guard and a claim-by-claim self-check before release, and re-check the pending application then. | 2026-12-09 | Stephen will not hire counsel for a free mod; written rules and a recorded self-check are the substitute he accepted. Not legal advice. | D211; WP-028, WP-135 |

## Counterfactual test

Run on every feature that touches hunters, and record the result in the entries table below:

> Hold the player's state constant (bounty, side, story stage, time, location) and change how the last encounter with hunter A went (killed, escaped, captured, bought off, never met). Does anything about hunter B change: their record, stats, gear, rank, selection by the director, or their lines?

If the answer is no for every pair of hunters, the feature keeps out the "second NPC" link that every independent claim needs. If anything about hunter B changes, the feature is redesigned before it is built; it is not shipped with a note. (Source: `research/hunter-memory/part-c-director-and-open-season.md`; plan/01 F-15, F-39, F-75.)

## Entries

One row per feature checked: date, WP, feature, what was varied for hunter A, what was observed for hunter B, and the evidence file. Added by the WPs named in their acceptance (counterfactual checks in WP-045, WP-053, WP-107, WP-120, WP-121, WP-122 and others) through `docs/parts/WP-NNN/design-around-log.md`.

| Date | WP | Feature | Hunter A varied | Hunter B observed | Result | Evidence |
|---|---|---|---|---|---|---|
