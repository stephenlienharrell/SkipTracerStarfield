# WP-013 gate results (Gate G-12: crime gold and events)

Status: cloud part (leaf-wp-013.1) done, ALL MET; bor part (leaf-wp-013.2) not run yet. The gate's answer is open until
leaf-wp-013.2 B20 records it in tests/gates/WP-013/evidence/answer.json.

Gate question: can the director be event-driven? Do the crime-gold calls work as their signatures say, and do the
kill, load, grav-jump, landing, dock and location events reach one quest-script wake entry, with no travel kind fed by
one trigger alone, the timer fallback firing alone when the events are muted, the home-ship events surviving a change
of home ship, and a Crimson Fleet kill priced once? **Yes / Partial (failed parts listed) / No.**

## What is proven so far (cloud)

| Fact | Level | Where |
|---|---|---|
| All 41 signatures (crime gold on Faction and Actor, OnStoryCrimeGold, OnStoryKillActor, Actor.OnKill, OnPlayerCrimeGold, OnPlayerLoadGame, OnShipGravJump/Landing/TakeOff/Dock/Undock, OnLocationChange, OnHomeShipSet, teleport/wait registrations, timers, PassTime) exist exactly as the checker writes them | READ (pinned vanilla .psc) | tests/gates/WP-013/evidence/signatures.md, G1, G1c |
| The records generator cannot write Story Manager nodes | PROVEN (probe rejected) | G2 |
| The probe and driver scripts compile against vanilla sources | PROVEN (cloud Caprica check; CK compile is bor B3) | G3 |
| The test plugin has 4 records in 000E00-000E03, masters Starfield.esm only, no override, deterministic hash 30c3141d5e61... | PROVEN (cloud build) | G6, G7, G7c |
| The checkers decide each part and flag synthesized failures | PROVEN on fixtures only | G9-G23c |

Nothing about how the events behave in the game is known yet. That is all leaf-wp-013.2.

## Deviations from the WP block (for the orchestrator)

1. **No Story Manager node.** OnStoryCrimeGold and OnStoryKillActor are confirmed as signatures only. They need an
   SMQN node that the generator cannot write (CK work). The probe instead uses the player's `OnPlayerCrimeGold`
   (remote event) and reads crime gold on every wake, and it uses the player's and ships' `OnKill` for kills. As a
   result the "SM node override / vanilla quests still start" clause (RT-20 starvation) does not apply.
2. **The dump is not an SF1Edit dump.** The cloud has no SF1Edit, so the committed text dump is the generator's Mutagen
   read-back (tests/gates/WP-013/proto/dump-esm.json) plus its SHA-256. The override check is tools/build/esm-check.mjs.
3. **The "slow planet" wait place** defaults to Akila City (`--slow-cell CityAkilaCityTheRock`). WP-008 data suggests
   Jemison/New Atlantis has the longer day (about 50 h against Akila's 28 h), so Akila may be the *fast* one. The
   measurement logs the local and universal hour change at both places either way.
4. **Fast travel has no registration call.** `ScriptObject.OnPlayerFastTravel()` exists, but the vanilla sources have
   no `RegisterFor...` call for it. The probe handles it in case it arrives anyway; otherwise fast travel is seen
   through teleport, location change and load events.

## Open questions (story or plan decisions, not taken here)

- If OnPlayerCrimeGold does not fire from ModCrimeGold or from real crimes (B13 fails), should the director rely on
  polling crime gold on the timer and on every wake (the plan's fallback), or should a CK step add an SM Crime Gold
  node?
- If a kill of a Crimson Fleet ship in space reaches neither OnKill (B18 fails), should ship bounties use an SM Kill
  Actor node (CK), or should they be dropped?
- Is a different second planet wanted for the wait test (one with a really long day)?

## What needs Stephen

- "PC free" for Part B (about 65 min, no input) and for Part D (computer use, 3-5 h: grav jumps, landings, docking,
  walks, buying, capturing and switching back ships, a Crimson Fleet fight, a crime). See docs/parts/WP-013/bor-run.md.
- The answers to the open questions above, once B20 is recorded.
