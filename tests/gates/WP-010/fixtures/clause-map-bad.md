# WP-010 clause map (leaf-wp-010.1)

Every clause of the WP-010 "Outputs", "Outputs (repo ...)" and "Added outputs" lines (snapshot
`tests/gates/WP-010/wp-010-block.md`), quoted verbatim, with the clause key the lookup list
(`tools/xedit/wp010-lookups.csv`, column `clause`) uses for it. `tools/gates/wp-010/check-clauses.mjs` checks that
each quote occurs in those lines, that removing every quote leaves only punctuation and the words "and", "the",
"for", "of", "with", and that every item key has at least one lookup item (and every list key is mapped here).

Key `-` marks context text that names no lookup item (headers, dates, sources, the repo outputs, which other
gates check). Key `dropped` marks what D212 dropped: no lookup is made for it.

```
`research/xedit-lookups/` second pass (CSV + README section):	-
- Outputs:	-
crime factions	crime-factions
security factions per city	security-factions
script sources read for	-
`SFBGS003_WantedPosterQuestScript`	script-wantedposter
`SFBGS003_SQ_WantedPostersQuestScript`	script-sqwantedposters
`SFBGS003_SQ_Bounty_QuestScript`	script-sqbounty
`CompanionAffinityScript`; quest IDs	script-affinity
stages for: CF questline	cf-questline
endings	cf-endings
Vigilance brig	vigilance-brig
MQ204	mq204
Entangled	entangled
Revelation	revelation
Unity/MQ305	unity
Kryx's Legacy assaults	kryx-assaults
Scaled Citadel	scaled-citadel
Captain's Bounty	captains-bounty
Exorcism	exorcism
All That Money Can Buy	all-that-money
No Sudden Moves	no-sudden-moves
Burden of Proof outcomes	burden-of-proof
Mathis	mathis
Rake	rake
Estelle blame	estelle-blame
Ron Hope	ron-hope
Ryujin outcomes	ryujin-outcomes
Unearthed	unearthed
Starborn cruise interdiction	starborn-interdiction
`SE_Player_KT_Trait_Wanted*`	trait-wanted
their chance globals	trait-wanted-globals
Trackers kiosk refs	trackers-kiosk
The Key board kiosk	key-board-kiosk
Shinya Voss chair positions	shinya-chair
Unity/NG+ counter	ngplus-counter
Artifact count sources.	artifact-sources
Added 2026-12-09: how The Key is gated:	-
CF01/CF02 stages	key-gating
docking	key-docking
load doors	key-loaddoors
DialogueCFTheKey 00015358	key-dialogue
every writer of `MissionBoardAccessAllowed_CF` 00368BF1 (G-32)	key-board-global
SFTA00 stages incl. 1900	sfta00
SFBGS003_MiscPointer stages (G-36)	miscpointer
Artifact forms	artifact-forms
A quote that is not in the Outputs lines	artifact-held
script sources `CompanionAffinityScript`, `companionaffinityeventsscript` (G-34)	g34-affinity
poster scripts (G-35).	g35-posters
Added 2026-12-09 (D141-D168): the record side of G-39..G-48 (	-
CF02 done-stage	cf02-done
*Legacy's End* Fleet ending	legacys-end-fleet
SFTA00	sfta00
SFBGS003_MiscPointer stages	miscpointer
their writers for a scripted join	join-writers
each sfta mission quest	sfta-missions
completion stage	sfta-missions
MQ101/MQ104B Fleet NPCs	mq101-fleet
stage windows	mq101-fleet
Wanted trait perk	wanted-perk
every remover	wanted-perk
*Peacemaker*	peacemaker
Starjacker callsign)	starjacker-callsign
Artifact list in `artifact-count.md` §6 (G-37: stage per MQ quest, `Artifact_*` forms, Armillary	artifact-list
Lodge collection).	artifact-list
`SE_Player_KT_Trait_Wanted*` chance globals are no longer needed (G-08 retired, D162).	-
Dropped 2026-12-09 (D212: Juno Sayle always leads, so G-17, G-33, G-42	-
G-43 are retired): the scripts that remove Essential from Naeva, Estelle	dropped
Rokov,	dropped
LC088_Vigilance alias conditions,	dropped
*Absolute Power*'s Estelle stage	dropped
*Naeva's Revenge*'s completion.	dropped
The quest IDs of *Absolute Power*	abs-pwr
*Naeva's Revenge* are still looked up	naeva
`ABS-PWR`	abs-pwr
`NAEVA` saves only if `plan/02` keeps them.	naeva
- Outputs (repo, once it exists): `tools/xedit/` lookup scripts, `tools/gates/wp-010/**`, `tests/gates/WP-010/**`.	-
- Added outputs 2026-12-09 (final audit RT-12, RT-26, RT-33, read only):	-
vanilla boarding-encounter quests	boarding
conditions or keywords that select a ship for them	boarding
a location keyword table for the director's classifier (settlement, city, POI, outpost, ship interior, station, orbit, system ownership) with 3 example locations each	location-keywords
hail stages	wanted-hail
scene of `SE_Player_KT_Trait_Wanted`	wanted-hail
structure of `OE_KMK_HostileHumans_Ship`.	oe-kmk-hostile
```
