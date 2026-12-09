# Standard travel loop (plan/03 §9.3; WP-037)

A fixed route for soak and pacing lines (`plan/02` E1-P01, E1-F10, E2-F10, E2-F20 and later), so that
two runs of the same line travel the same way. Its regularity is a known limit: pacing *feel* comes from
Stephen's sessions, never from this loop. Soaks that test only stack dumps and growth (E3-P02, E7-P01's
growth half, E8-P01) use `dbg seq soak` instead and keep only the screenshot cadence below (audit P-55, TP-29).

**Status: proposed route.** The stops are picked from vanilla places every save in the library has
reached or can reach by the starmap after the tutorial. Each one is [Inferred] until WP-008's first
sessions on bor (`plan/03` §3.6 test 10) confirm that it loads by the starmap from `NEW`; a stop that does
not is replaced here with a stop of the same kind, and the change is logged at the bottom.

## Route

One lap visits the six stops in this order and returns to stop 1. Travel only by the starmap (fast travel
or grav jump), never `coc` (`plan/03` §8.5: travel and pacing lines may not use the console).

| # | Stop | Kind | System | How | Time on ground |
|---|---|---|---|---|---|
| 1 | New Atlantis, the spaceport landing | city | Alpha Centauri (UC) | starmap: land at New Atlantis | 3 min walk to The Lodge and back; wait place W1 |
| 2 | Gagarin Landing, the edge of the settlement | settlement edge | Alpha Centauri (UC) | starmap: land at Gagarin Landing; walk 30 m past the last building | 2 min |
| 3 | Orbit of Kreet | orbit (non-aligned) | Narion (no faction) | starmap: grav jump to Narion, select Kreet orbit; stay in the pilot seat | 2 min in orbit, no landing |
| 4 | The Kreet research site of *One Small Step* | POI | Narion (no faction) | starmap: land at the site | 3 min around the landing pad, no fights started |
| 5 | Argos Extractors mining outpost, Vectera | POI | Narion (no faction) | starmap: land at the outpost | 2 min |
| 6 | Akila City, the landing area | city | Cheyenne (Freestar) | starmap: grav jump to Cheyenne, land at Akila City | 3 min walk to the wait place and back; wait place W2 |

Kinds as `plan/03` §9.3 asks: 2 cities (stops 1, 6), 2 POIs (stops 4, 5), 1 orbit in a non-aligned system
(stop 3), 1 settlement edge (stop 2). A lap takes about 25 to 35 minutes with loading screens.

## Wait places

Waits run in local hours, and how much universal time passes depends on the planet (`plan/03` §8.3, Time
row; audit P-28, TP-26). Every timed line waits only at these two places, reads `game_days=` from
`dbg dump` before and after, and writes its EXPECT window in that unit. Wait 1 to 6 game hours per lap at
each (the line names how many). The ratio column is filled from the measurement of `plan/03` §3.6 test 10
(WP-008: wait 1 local hour at each place, read the game days before and after).

| Wait place | Stop | Where exactly | Local hours waited | game_days before | game_days after | Local-to-universal ratio |
|---|---|---|---|---|---|---|
| W1 | 1, New Atlantis (Jemison) | a chair in The Lodge's main hall | 1 | not measured yet | not measured yet | not measured yet (WP-008, §3.6 test 10) |
| W2 | 6, Akila City (Akila) | a chair in the bar nearest the landing area | 1 | not measured yet | not measured yet | not measured yet (WP-008, §3.6 test 10) |

## Evidence while the loop runs

- A **computer-use screenshot every 5 minutes** for the whole run, which is real activity for the 2-hour
  approval expiry and evidence at once (`plan/03` §11); `sktr_shot.py` screenshots are evidence only.
- At each stop: `dbg mark <line ID>-L<lap>S<stop>` on arrival (or `sktr_log.py mark` if `dbg` is not in
  the build), so the log can be cut per stop.
- After the run: `E:\SkipTracerDev\repo\.venv\Scripts\python.exe tools\pc\sktr_log.py rate <line ID>` and
  `E:\SkipTracerDev\repo\.venv\Scripts\python.exe tools\pc\sktr_log.py summary --from <line ID>`.
- `tests/logs/vanilla-baseline.log` (the log `sktr_log.py summary` subtracts) is one lap of this loop on
  `SkTr-vanilla`, made by WP-008 (audit TP-25).

## Change log

- 2026-12-09: route proposed (WP-037 leaf 1). Stops and wait places to be confirmed on bor by WP-008.
