# WP-006 X7 run notes (bor, batch b11, 2026-12-11 09:14-09:35Z)

Driven from the shell with no person at the PC: SendInput scancodes and relative mouse moves
(E:\SkipTracerDev\scratch\b11\gamein.py, look.py, seq.py), window captures with PrintWindow
(kept on bor in E:\SkipTracerDev\scratch\b11\g01-g12.png).

- console-id before the session: `DERIVED setstage FD080A1A 20`; at hold-now `LOGGED setstage FD080A1A 20
  (SkTr_Harness006.0.log)`, `MATCH`. Harness NOTE: `terminal dist=0.900000 heading=0.000000`.
- First screenshot (g01): the room is lit now, but above the floor it still draws white (no walls/ceiling); the
  terminal's screen showed at the bottom edge, below the crosshair. Looking down ~300 mouse units (g02) put the
  terminal in front with the prompt `DEBUG TERMINAL  USE E`. After the terminal menu was closed once, the floor drew as
  stone and the terminal as a lit desk-top unit (g11).
- E opened the STARWARE menu (g03): DEBUG STATE, DEBUG LEDGER, DEBUG DIRECTOR, DEBUG TESTS, Exit. Mouse clicks did
  not move the menu cursor; Enter/arrows/Tab work. Pages are grids (State: Dump state, Heartbeat, Audit spawned refs,
  Reload log level, Dump held refs, Back, Probe FormID; Ledger: Set band, Set side, Back, Add Fleet price, Set layer
  flag, Add Tracker price, Set leader, Set UC crime, Set contracts done). Each item shows a "Sent: ..." screen
  (e.g. `Sent: dump. The result is in the Papyrus log (SKTR lines).`).
- Logged: `SKTR|TERM|item=1` 03:22:57 local, its `SKTR|STATE|...` dump at 03:23:23 (26 s later, after I had pressed
  more keys); `SKTR|TERM|item=5` 03:24:10, then `SKTR|DBG|band|stub|owner=SkTr_Ledger` 03:24:19. Every other item I
  pressed (State 25/2/3/4/26, Ledger 6-11/18) left no TERM line: my key sequence went wrong (an extra Tab closed the
  terminal and opened the player menu twice), so pages Director and Tests were never reached. The hold ran out first.
  B34 UNMET (not all pages run). Not a script finding: items 1 and 5 did run their verbs.
- Console (one line per open, closed ~3 s between): first open showed the achievements box (OK). Typed
  `cgf "SkTr:Debug.Run" "mark" "WP006-CON"` -> **no `SKTR|MARK|WP006-CON` line** in the user or Papyrus log;
  `setstage FD080A1A 20` twice -> `SKTR|CMD|ready` 03:25:17, `SKTR|CMD|run|stage=20` 03:25:17 and 03:25:24 (the ready
  line again comes before the run line, and no audit line). B35/B36 need the gate check's verdict.
- The session did NOT quit by itself: no `SKTR|DONE|H006` line; killed at the 1200 s timeout (exit 7,
  KILLED_AT_TIMEOUT), restore_ok=yes, overwrite empty, ContentCatalog 4094BFC2 start = end. The hold should have
  ended at 03:25:37 local; my last console line was 03:25:24. Possibly the hold end is a Papyrus timer that the open
  menus/console delayed; needs a look at the harness hold code.
- Not re-run: a re-run needs a fixed key plan (one Tab per item, never a second Tab at page level) and the full 15 min,
  and the hold-end issue is not mine to fix on bor.
