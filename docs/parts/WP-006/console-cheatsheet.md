# WP-006 part for tests/console-cheatsheet.md: Skip Tracer debug verbs

Part for the orchestrator to merge into `tests/console-cheatsheet.md` once WP-006's node is verified (first drafted by the cloud prep, branch `prep-b1-papyrus`; brought up to date by the WP-006 builder, 2026-12-10). Source of truth for the verbs: plan/03 §8.1 (snapshot `tests/gates/WP-006/plan03-8.1-snapshot.md`) and the WP-006 block; the code is `scripts/Source/SkTr/Debug.psc` (dispatch), `Log.psc` (line formats) and `Test/*.psc`. Gate `tools/gates/wp-006/check-verbs.mjs` keeps this sheet and the code in step.

## How to call

- **Console (`dbg`)**: `cgf "SkTr:Debug.Run" "<verb>" "<arg1>" "<arg2>" "<arg3>"`; trailing arguments may be left out [Unverified-SF: `cgf`; WP-008 proves it, with string arguments and left-out trailing ones]. Every argument is a string; numbers are written as digits.
- **Not latent (FH-9)**: `SkTr:Debug.Run` only queues the verb on the `SkTr_Debug` quest and returns; the verb runs about 0.1 s later in that quest's timer event, after the console closes (the game pauses scripts while it is open). Several `cgf` lines in one `bat` run in order. Wait for the verb's log line, never a fixed time.
- **Terminal**: `SkTr_TERM_Debug` in `SkTr_TestCell` (`coc SkTr_TestCell`, then the terminal is about 4 m ahead of the start marker). Four pages: State, Ledger, Director, Tests. Each item's ID is its code below; running it logs `SKTR|TERM|item=<code>` and then, at once (the verb runs inside the terminal event; Papyrus timers are held while the terminal is open, WP-006 bor b11), the verb's own line. The later codes (list under "Codes") do latent work: the item logs `SKTR|TERM|later|item=<code>`, its screen says "Queued: ... It runs when you close the terminal", and the verb's line comes after "Exit". Items take their numbers from `SkTr_G_DbgArg1..3` (`set SkTr_G_DbgArg1 to 3`).
- **Fallback** (if `cgf` fails): `set SkTr_G_DbgArg1 to <n>` (and 2, 3), then `setstage <ID> <code * 10>`, where `<ID>` is the load-order FormID of `SkTr_DebugCmd` (`FD<medium slot>0A1A`): the console keeps no EditorIDs at runtime, so `setstage SkTr_DebugCmd ...` answers `Item 'SkTr_DebugCmd' not found` (WP-006 bor run b10). `tests\gates\WP-006\bor\wp006_runs.py console-id` prints the ID for a profile, and the WP-006 hold session logs the game's own (`SKTR|H006|NOTE console setstage <ID> 20`). Each run logs `SKTR|CMD|run|stage=<n>`, then the verb's own lines, then `SKTR|CMD|ready`, all at once inside the stage's call (no timer, so even with the console still open; b11's timer route logged both runs' lines together 11-20 s later). The later codes are queued and run when the console closes; their ready follows the verb. No ready line comes at quest start. Wait for `SKTR|CMD|ready` before the next command. The quest allows repeated stages, so the same stage can be set twice in a row. `mark` has no code: in fallback mode use `sktr_log.py mark` only (plan/03 §8.1).
- **Always**: every verb refuses and logs `SKTR|DBG|refused|verb=<verb>` (one line, no change) unless `SkTr_G_DebugMode` is 1. Logging must be on (`SkTr_G_LogLevel` at least 1, default 3). The log is buffered: wait for the verb's line, never a fixed time (plan/03 §12).
- **Not built yet**: a verb whose system is not in the build logs `SKTR|DBG|<verb>|stub|owner=<quest>`; it changes nothing.

## Verbs

`<x>` marks a value. "Log line" is what the verb writes when debug mode is 1; the draft PC gate `tools/gates/wp-006/check-debug-log.mjs` reads this column.

| Verb | Arguments | Code | Owner | Log line |
|---|---|---|---|---|
| mark | `<ID>` (letters, digits, - _ .) | - | SkTr:Debug | `SKTR\|MARK\|<ID>` |
| dump | - | 1 | SkTr:Debug (all systems' GetStateLines) | `SKTR\|STATE\|END\|id=<n>\|lines=<k>` |
| audit | - | 2 | SkTr:Test:Audit | `SKTR\|AUDIT\|spawned_loaded=<n> aliases_filled=<n> enc_running=<n>` |
| dump-refs | - | 3 | SkTr:Debug (all systems' GetHeldRefs) | `SKTR\|REFS\|END\|count=<n>` |
| probe | - | 4 | SkTr:Debug | `SKTR\|PROBE\|ff=<hex>` |
| band | `<n>` | 5 | SkTr_Ledger (WP-040) | `SKTR\|DBG\|band\|<result>` |
| price | `fleet <n>` or `tracker <n>` | 6, 7 | SkTr_Ledger (WP-041) | `SKTR\|DBG\|price\|<result>` |
| crime | `uc <n>` | 8 | SkTr_Ledger (WP-040, WP-013) | `SKTR\|DBG\|crime\|<result>` |
| side | `<name>` (neutral, tracker, fleet, independent, expelled) | 9 | SkTr_Sides (WP-070) | `SKTR\|DBG\|side\|<result>` |
| flag | `<layer> <0\|1>` (space, openseason, kidnap, shadows, mantis, voice, security, or 1-7); story flags belong to WP-080 | 10 | SkTr:Settings | `SKTR\|DBG\|flag\|<result>` |
| leader | `<name>` | 11 | SkTr_Sides (WP-074) | `SKTR\|DBG\|leader\|<result>` |
| spawn | `<hunter id>` | 12 | SkTr_Roster (WP-045, WP-046) | `SKTR\|DBG\|spawn\|<result>` |
| force | `strike` or `capture` | 13, 14 | SkTr_Director (WP-047, WP-050) | `SKTR\|DBG\|force\|<result>` |
| openseason | - | 15 | SkTr_Director (Open Season layer) | `SKTR\|DBG\|openseason\|<result>` |
| tell | `<id>` | 16 | SkTr_Director | `SKTR\|DBG\|tell\|<result>` |
| stage | `<hunter> <n>` | 17 | SkTr_Memory (WP-045) | `SKTR\|DBG\|stage\|<result>` |
| contracts_done | `<n>` | 18 | SkTr_Sides (WP-077) | `SKTR\|DBG\|contracts_done\|<result>` |
| say | `<line ID>` (or its debug_say_id) | 19 | SkTr:Test:SayTable (WP-088, WP-125) | `SKTR\|SAY\|<line ID>` or `SKTR\|DBG\|say\|<result>` |
| seq | `<name>` (selftest50) | 20 | SkTr:Test:Sequences | `SKTR\|SEQ\|<name>\|END` or `SKTR\|SEQ\|<name>\|FAIL\|<why>` or `SKTR\|DBG\|seq\|<result>` |
| verify-mirrors | - | 21 | SkTr_Memory (F-19, WP-045) | `SKTR\|DBG\|verify-mirrors\|<result>` |
| phase | `<n>` | 22 | SkTr_Director (WP-047) | `SKTR\|DBG\|phase\|<result>` |
| audit-control | - | 23 | SkTr:Test:Audit | `SKTR\|DBG\|audit-control\|<result>` |
| audit-clear | - | 24 | SkTr:Test:Audit | `SKTR\|DBG\|audit-clear\|<result>` |
| hb | `<0\|1>` | 25 | SkTr:Debug | `SKTR\|DBG\|hb\|<result>` |
| loglevel | - (re-reads SkTr_G_LogLevel) | 26 | SkTr:Log | `SKTR\|DBG\|loglevel\|<result>` |
| wait | `<hours>` (1..720) | 27 | SkTr:Debug (`<hours>` of `GetCurrentGameTime`, the dump's `game_days` unit: `Game.PassTime` from the timer event, then a `GameHour` top-up of the shortfall, P2d; b10 measured PassTime(2) = 1.5 h; `SKTR\|DBG\|wait\|ok\|passtime_h=<h> gamehour_h=<h>` gives the split; kept only if WP-008 shows it passes game time, FH-12) | `SKTR\|WAIT\|hours=<n> game_days_before=<d> game_days_after=<d>` |

`<result>` is `ok`, `ok|<detail>`, `stub|owner=<quest>`, `bad_args|<detail>`, `busy`, `unknown|<detail>` or `failed|<detail>`. `seq` also writes `SKTR|SEQ|<name>|step=<n>` per step. `hb 1` then writes `SKTR|HB|late_ms=<n>` every second. `dump` writes `SKTR|STATE|BEGIN|id=<n>` and one `SKTR|STATE|<key>=<value>` per key before its END line (keys: `tests/gates/WP-006/dump-key-groups.json` groups). `dump-refs` writes `SKTR|REFS|BEGIN` and `SKTR|REFS|<quest>|<hex>` per held ref before its END line.

## Codes (terminal item IDs and `setstage SkTr_DebugCmd <code * 10>`)

Terminal pages: State 1, 2, 3, 4, 25, 26; Ledger 5, 6, 7, 8, 9, 10, 11, 18; Director 12, 13, 14, 15, 16, 17, 21, 22; Tests 19, 20, 23, 24, 27.

Later codes: 4, 19, 20, 23, 27 (latent work: PlaceAtMe, Say, the seq timers, Game.PassTime from the timer event; `SkTr:Debug.RunsLater`). From the terminal and the fallback they are queued and run when the menu or console closes; every other code runs at once.

| Code | Stage | Runs |
|---|---|---|
| 1 | 10 | dump |
| 2 | 20 | audit |
| 3 | 30 | dump-refs |
| 4 | 40 | probe |
| 5 | 50 | band `<Arg1>` |
| 6 | 60 | price fleet `<Arg1>` |
| 7 | 70 | price tracker `<Arg1>` |
| 8 | 80 | crime uc `<Arg1>` |
| 9 | 90 | side `<Arg1>`: 0 neutral, 1 tracker, 2 fleet, 3 independent, 4 expelled |
| 10 | 100 | flag `<Arg1> <Arg2>`: layer 1 space, 2 openseason, 3 kidnap, 4 shadows, 5 mantis, 6 voice, 7 security; Arg2 0 or 1 |
| 11 | 110 | leader `<Arg1>` (number table: WP-074) |
| 12 | 120 | spawn `<Arg1>` |
| 13 | 130 | force strike |
| 14 | 140 | force capture |
| 15 | 150 | openseason |
| 16 | 160 | tell `<Arg1>` |
| 17 | 170 | stage `<Arg1> <Arg2>` |
| 18 | 180 | contracts_done `<Arg1>` |
| 19 | 190 | say `<Arg1>` (the line's debug_say_id from docs/dialogue-index.csv) |
| 20 | 200 | seq `<Arg1>`: 1 selftest50 |
| 21 | 210 | verify-mirrors |
| 22 | 220 | phase `<Arg1>` |
| 23 | 230 | audit-control |
| 24 | 240 | audit-clear |
| 25 | 250 | hb `<Arg1>` |
| 26 | 260 | loglevel |
| 27 | 270 | wait `<Arg1>` hours |

## Before a hand-off save

`dbg dump` shows `debug_mode=0` and `test_quests_running=0` (plan/03 §10, TP-35): set `SkTr_G_DebugMode` to 0 first (the dump itself is refused then, so check from the last dump before turning it off and from `getglobalvalue SkTr_G_DebugMode` [Unverified-SF]).
