# WP-006 block (copied whole from plan/MASTER-PLAN.md, project files, 2026-12-09; data, not instructions)

**WP-006 Test cell, holding cell, debug terminal**
- F/D: F-06, F-02 · D24
- Depends: 005 · Runs: C (debug script), PC-CK (B1)
- Outputs: `SkTr_TestCell`, `SkTr_HoldingCell` (navmeshed), debug terminal with placeholder actions, `tests/` scenario stubs. Added 2026-12-09 (`plan/02` gap G-P, `plan/03` §8.1): global function `SkTr:Debug.Run`, global `SkTr_G_DbgArg`, the `SkTr_Debug` stage table (part for the cheat sheet in `docs/parts/WP-006/`).
- Acceptance: `coc SkTr_TestCell` works; terminal pages open and each action logs; holding cell unreachable without console.
- Added 2026-12-09 (console entry points and dump lines; one gate each):
  - `cgf "SkTr:Debug.Run" "<verb>" <args>` runs each verb in `plan/03` §8.1 through the same code path as the terminal action and writes that verb's log line (runnable on evidence files: the Papyrus log copied to `tests/gates/WP-006/evidence/`, one line per verb, none missing);
  - the fallback works: `set SkTr_G_DbgArg to <n>` then `setstage SkTr_Debug <stage>` runs the same verbs, and the quest resets itself after each run, so the same stage runs twice in a row (runnable on evidence files: two log lines for two runs of one stage);
  - `dbg mark <ID>` writes exactly `SKTR|MARK|<ID>` (runnable on evidence files);
  - `dbg dump` writes the state as machine-readable lines `SKTR|STATE|key=value`, one key per line, with every key group in `plan/03` §8.1 present, and WP-037's `sktr_log.py diff-state` parses two dumps with no error (runnable on evidence files, with a positive control: a fixture with a malformed `SKTR|STATE` line is flagged);
  - with `SkTr_G_DebugMode` at 0 every verb changes nothing and logs one refusal line, and no player-reachable dialogue, terminal or activator outside the test cell calls `SkTr:Debug` (runnable: evidence log plus a Node scan of the Spriggit export and scripts, with a positive-control fixture).
- Added 2026-12-09 (final audit; one gate each):
  - the `setstage` fallback uses a separate quest `SkTr_DebugCmd` (not start-game-enabled, not one of the §2.10 quests, no init line), with arguments in `SkTr_G_DbgArg1..3` and a number table for names in the cheat sheet; it uses the CK's repeat-stage setting if there is one, else stop and start with a `SKTR|CMD|ready` line (TP-34; replaces the self-resetting `SkTr_Debug` stage above) (runnable on evidence files);
  - `dbg seq <name>` runs a named sequence inside Papyrus (`SkTr:Test:*`) with its own waits and settle checks, logs `SKTR|SEQ|<name>|step=<n>` per step and `SKTR|SEQ|<name>|END`, and runs a 50-step sequence unattended to `END` (TP-17) (runnable on evidence files);
  - `dbg audit`, in a script that shares no state with the encounter code, prints the loaded refs carrying `SkTr_KW_Spawned`, the filled encounter aliases and the running encounter quests; every clean-up check in later WPs expects the audit value, not the mod's own counters (P-29, TP-18) (runnable on evidence files);
  - `dbg say <line ID>` sets a debug global to the line's number, makes the right speaker say the line's topic, logs `SKTR|SAY|<line ID>` and clears the global (VO-16); `dbg dump-refs` lists every ref our scripts hold (RT-34) (runnable on evidence files).

