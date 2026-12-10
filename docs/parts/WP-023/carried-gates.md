# Carried into WP-023 (voice)

## From WP-141 live-141.5 H8 (2026-12-10, orchestrator)

H8 ran on bor 2026-12-10 18:12-18:38Z: the generated voiced INFO played (subtitle shown, 6 s hold, stage 100 set),
but the loopback meter read digital silence for the whole run, game ambience included. Untested hypothesis: the
game mutes when its window is not focused (Starfield's "mute in background" behaviour) or the capture endpoint
was not the game's output device. The "audio above background" clause therefore moves here: WP-023's G-26/G-38
playback check must run in a PC-free window session with the game focused (or with the background-mute setting
confirmed off in the dev profile's INI, which is our own file), and must first show a positive control (game
ambience above the silence floor) before trusting any absence.
