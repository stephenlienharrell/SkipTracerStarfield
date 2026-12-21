# WP-006 X7 run notes (bor, batch b10, 2026-12-11 07:31-07:44Z)

The hold session was driven from the shell with no person at the PC. Keyboard and mouse went in as SendInput
scancodes (E:\SkipTracerDev\scratch\b10\gamein.py). Screenshots were taken with sktr_shot.py --window (PrintWindow) and
are kept on bor in E:\SkipTracerDev\evidence\E1\WP006-x7-*.png.

- Hold: `hold-now seconds=600` at 01:31:25 (local). The session ended `SKTR|DONE|H006|mode=HOLD pass=13 fail=0`, quit
  by itself, restore_ok=yes, overwrite empty, ContentCatalog 4094BFC2 at the end.
- Terminal (step 2): NOT DONE. In this session the test cell draws as a white void above a black floor polygon,
  with no visible geometry, so the debug terminal could not be found on screen. I walked forward about 2 m, pressed
  E 4 times and turned through 360 degrees; no activation prompt or terminal menu appeared. No SKTR|TERM line was
  logged, so B34 stays unmet. This needs a person, or a lit test cell (a light in the cell plan) plus a known
  player-to-terminal heading.
- Console (step 3). The first console open showed the "Use of certain console commands will disable achievements"
  box (dev profile; answered OK). Then:
  - `cgf "SkTr:Debug.Run" "mark" "WP006-CON"` -> `SKTR|MARK|WP006-CON` (01:35:08).
  - `setstage SkTr_DebugCmd 20` (twice, as the run sheet says) -> console: `Item 'SkTr_DebugCmd' not found for
    parameter Quest.` The game keeps no EditorID for this quest at runtime, so the run sheet line cannot work as
    written.
  - `setstage FD080A1A 20` twice (the same quest by its runtime FormID; the prefix FD08 comes from the
    `coc-cell ... (FD080A02)` lines of this run) -> `SKTR|CMD|run|stage=20` + `SKTR|CMD|ready` at 01:34:22 and again
    at 01:34:31.
  Proposal: have the harness log the quest's runtime FormID at hold-now, and make the run sheet's step 3 type that.
