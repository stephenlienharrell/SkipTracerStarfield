# WP-006 X7 run notes (bor, batch b12, 2026-12-11 10:33-10:45Z)

Console only (the terminal is X9, Stephen's step; not run in b12). Driven from the shell with no person at the PC:
SendInput scancodes (b11's gamein.py), console lines typed from files, PrintWindow captures kept on bor in
E:\SkipTracerDev\scratch\b12\ (s01-s06.png, c-1..c-3.png).

- console-id before the session: `DERIVED setstage FD080A1A 20`; after hold-now `LOGGED setstage FD080A1A 20
  (SkTr_Harness006.0.log)`, `MATCH`.
- First console open showed the "disable achievements" box. E typed into the console instead of answering it; I
  cleared the stray `e`, closed the console, and E then answered OK (box gone, s06).
- Typed (one line per console open, console closed after each, about 3.5 s between):
  10:39:13Z `cgf "SkTr:Debug.Run" "mark" "WP006-CON"`, 10:39:22Z `setstage FD080A1A 20`, 10:39:32Z `setstage FD080A1A 20`.
- Papyrus log (local time, UTC-6): `[04:39:15] SKTR|MARK|WP006-CON`; `[04:39:22] SKTR|CMD|run|stage=20`, AUDIT and
  `SKTR|CMD|ready` in the same second; `[04:39:32]` the same three lines for run 2. No stray ready before the first run.
- The session quit by itself: `SKTR|DONE|H006|mode=HOLD pass=15 fail=0` at 04:44:48, exit_reason=SELF,
  restore_ok=yes, overwrite empty, ContentCatalog 4094BFC2 at start and end.
