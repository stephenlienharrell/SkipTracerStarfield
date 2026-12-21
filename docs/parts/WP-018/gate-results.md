# WP-018 gate results: G-07 (city security), G-24 (bounty scanner), G-25 (vanilla bounty script)

Written by leaf-wp-018.1 (cloud, 2026-12-20). The answers are decided on bor by leaf-wp-018.2
(`docs/parts/WP-018/bor-run.md`) and written into the answer block below by
`node tools\gates\wp-018\record-answer.mjs --doc`. WP-038 reviews the answers and confirms each branch (MASTER-PLAN
gate table, `plan/01-technical-features.md` lines 1345, 1362, 1363). The orchestrator merges this file into
`docs/gate-results.md`. Nothing here decides story: a branch that changes what players see goes to Stephen.

## The questions (each answered Yes, Partial or No)

| Gate | Question | Plan if Yes | Fallback if No |
|---|---|---|---|
| G-07 | Do runtime faction alliances make city security (New Atlantis `UCSecurityFaction`, Akila City `FreestarSecurityFaction`) fight beside a test hunter faction, and stop after the relation is restored? | Security takes sides (F-37, D50) | Security stays out of hunts |
| G-24 | Does the vanilla bounty-scanner tag (the hand scanner's red silhouette) show on our own actors, and does our script see the scan? | Scanner spotting for city shadows (F-36, D59) | A proximity "you feel watched" Message and a tell item the shadow wears |
| G-25 | Is `SFBGS003_SQ_Bounty_QuestScript` reusable for our contracts (wanted dead or alive, surrender, reward)? | Vanilla dead/alive handling (F-52, D65) | Our own surrender script |

Partial: only the part that worked is built on the Yes branch, the rest takes the fallback (the rules per gate are in
`tools/gates/wp-018/record-answer.mjs`, BRANCHES). A well-evidenced No answers the gate just as well as a Yes.

## Answers (bor)

<!-- answers:start (written by tools/gates/wp-018/record-answer.mjs --doc; do not edit by hand) -->
| Gate | Answer | Findings (why not Yes) | Proposed branch (WP-038 confirms) |
|---|---|---|---|
| G-07 | Yes | none | Plan if yes: security takes sides (F-37): at the DR-2 player-state conditions our hunter faction is set ally of (Trackers hunting the player) or enemy of (Fleet hunting a Tracker player) the city's security faction, and restored to neutral by SetEnemy(security, True, True); one docs/runtime-changes.md row per pair. |
| G-24 | pending | no session log yet | - |
| G-25 | Yes | none | Plan if yes: vanilla dead/alive handling: our Tracker contracts attach SFBGS003_SQ_Bounty_QuestScript (records generator vanillaScripts + alias properties), its global properties pointed at our own globals, our own surrender scene and package (the kneel package and dialogue are vanilla quest data, not the script's). |
<!-- answers:end -->

## How each answer is measured (harness `tests/gates/WP-018/bor/proto/SkTr_Proto018_Harness.psc`)

The throwaway plugin `SkTr_Proto_WP018.esm` (bor only, never committed; built by the records generator from
`tests/gates/WP-018/bor/proto/records/proto018.yaml`, FormIDs 001400-001416 of the WP-018 block) holds two test
factions (hunter, quarry: enemies of each other, no relation to any vanilla faction in the file), test actors, three
contract quests carrying the vanilla `SFBGS003_SQ_Bounty_QuestScript`, the scanner-session Message forms and a
start-game-enabled harness quest. The harness logs facts only; the Node checkers decide.

**G-25, session "sec" (automated, PC free).** Three contract quests: wanted alive, wanted dead, and an alive contract
whose target is killed (the control). For each: Start, spawn the target, ForceRefTo alias 0, call the script's own
`OnQuestInit()` and `SetBountyWantedAV()` (the target was not in the alias when the quest started), set the bounty
amount AV (1234, 2345, 3456). Alive: the target joins `PlayerEnemyFaction` and attacks the ghosted player, then
`NPCSurrendered()` and stage 600 (what the vanilla stage-600 fragment does), then `RewardBountyCredits()` (the vanilla
stage-800 fragment). Dead and control: the target is killed by the player; the script's own OnDeath must set stage 700
(dead contract) or 950 (alive contract, target killed). Yes needs: wanted AV 3/2/3 and the matching Wanted keywords;
after the surrender no combat, out of `PlayerEnemyFaction`, the Surrendered keyword, the captive furniture placed in
the ArrestFurniture alias, stage 600 done; the reward paid the amount (0 for the control) and the wanted AV set to 4.
Whether the target sits in the kneeling furniture is logged (`kneels`), not required: the kneel package and the
surrender dialogue are vanilla quest data, not the script's.

**G-07, session "sec".** At the New Atlantis and the Akila City landing markers the harness finds up to 4 security
actors near the player (kept only when `IsInFaction(security)`) and spawns 2 more from the first one's base. Five
phases, each with a fresh hunter and quarry (aggression 1, essential) and a 20 s watch: baseline (no relation),
ally (`FacHunter.SetAlly(security)`: do guards attack the quarry beside the hunter?), ally restored
(`FacHunter.SetEnemy(security, True, True)` = neutral: a new fight must not draw guards in), enemy
(`FacHunter.SetEnemy(security)`: do guards attack the hunter?), enemy restored. Only our faction is ever the receiver;
`PlayerFaction` is never named and `SetPlayerEnemy` never called (E-08). Per city: ally side Yes when guards joined
under the alliance, the guard's reaction to the hunter was ally or friend, and after the restore no guard joined and
the reaction was the baseline's; enemy side the same with reaction enemy. Both sides in both cities = Yes; one side
or one city = Partial. A guard that joins in the baseline makes the log incomplete (the test cannot credit the
alliance).

**G-24, session "scan" (Stephen at the PC, about 10 min).** The player is moved to New Atlantis and four test actors
stand restrained in a row, A to D left to right: A nothing set (control); B the `SFBGS003_AddBountyScannerCrimes`
pattern (AddBountyCrime of the vanilla common crimes list, bounty amount AV, scanned AV 0); C B plus the
`SetBountyWantedAV` pattern (wanted AV and the Wanted Dead and Wanted Alive keywords); D only the `SetBountyWantedAV`
pattern. Stephen opens the hand scanner, looks at each actor and scans each one, then answers a Message per actor
(red / not red / not sure) and one about bounty details. `OnScanned` is registered on each actor. Yes needs at least
one of B, C, D answered red, none "not sure", A not red (else the log is incomplete) and the scan event received for
all four. The harness also logs whether the Trackers Alliance intro quest `SFTA00` is completed (`sfta00done`): in a
session started with `coc` it is not.

## Evidence so far (cloud, leaf-wp-018.1)

- READ: the vanilla script (`SFBGS003_SQ_Bounty_QuestScript.psc`, public mirror rux616/modding-sf1-scripts-vanilla at
  35607beb, read in `tools/papyrus-check/.cache`, never committed): OnQuestInit registers OnDeath, OnDying and
  OnUnconscious on the target alias and lowers the spawn-chance global; `SetBountyWantedAV` sets the wanted AV 1/2/3
  and the Wanted Dead/Alive keywords; `NPCSurrendered` removes `PlayerEnemyFaction`, stops combat, adds the
  Surrendered keyword and places `NPCSitFloorCaptive_Kneeling` into the ArrestFurniture alias; `RewardBountyCredits`
  pays the amount AV and sets the wanted AV to 4. Its properties are `Const` globals and aliases, so our quests point
  them at our own globals and our own aliases (`tools/gates/wp-018/check-spec.mjs`).
- PROVEN (cloud): the records generator writes alias script properties (a quest plus an alias ID) and object
  properties with alias ID -1; the C# tests (`ScriptAliasPropertyTests`, 3 facts) and a byte read of the cloud-built
  test plugin (`tools/gates/wp-018/check-plugin.mjs`: 4 quests, 97 properties, 15 alias properties) agree with the
  plan. The test plugin plans and builds with the frozen lock; the harness passes the cloud Papyrus checker.
- READ: the 20 vanilla FormKeys the plugin names (`tests/gates/WP-018/vanilla/vanilla-keys.txt`) come from the WP-010
  SF1Edit lookups; leaf-wp-018.2 re-reads the 18 that are not placed references from `Starfield.esm` and
  `SFBGS003.esm` (read-only).
- Not yet known (bor): every in-game answer above.

## Questions for Stephen and WP-038 (no decision is taken here)

1. If G-24 shows no red silhouette and `sfta00done=False`: should the scan session be repeated on a save past the
   Trackers Alliance intro (`SFTA00` done), which only Stephen can provide, before the fallback is taken?
2. If G-07 is Partial (only the ally side or only the enemy side works, or only one city): build the side that worked
   and leave the other to the fallback, or take the fallback for both so security behaves the same everywhere?
3. If G-25 is Partial with only the kneel missing (`kneels=no`): keep the vanilla script and add our own kneel package
   (WP-077), or write our own surrender script whole?
4. G-07 here tests only whether the relation works; whether guards should react to hunts at all beyond a real
   vanilla bounty (D158, D170) stays WP-038's and Stephen's.
