<!-- fixture for tools/gates/wp-018/record-answer.mjs --doc-file (leaf-wp-018.1): the answer block written from the good fixture logs; not the real results (those are docs/parts/WP-018/gate-results.md). -->

## Answers

<!-- answers:start (written by tools/gates/wp-018/record-answer.mjs --doc; do not edit by hand) -->
| Gate | Answer | Findings (why not Yes) | Proposed branch (WP-038 confirms) |
|---|---|---|---|
| G-07 | Yes | none | Plan if yes: security takes sides (F-37): at the DR-2 player-state conditions our hunter faction is set ally of (Trackers hunting the player) or enemy of (Fleet hunting a Tracker player) the city's security faction, and restored to neutral by SetEnemy(security, True, True); one docs/runtime-changes.md row per pair. |
| G-24 | Yes | none | Plan if yes: scanner spotting for city shadows (F-36): the shadow carries the setup that showed red; the scan event gives the player the first move. |
| G-25 | Yes | none | Plan if yes: vanilla dead/alive handling: our Tracker contracts attach SFBGS003_SQ_Bounty_QuestScript (records generator vanillaScripts + alias properties), its global properties pointed at our own globals, our own surrender scene and package (the kneel package and dialogue are vanilla quest data, not the script's). |
<!-- answers:end -->
