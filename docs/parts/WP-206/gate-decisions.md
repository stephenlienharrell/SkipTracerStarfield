# WP-206 gate decisions (orchestrator)

2026-12-17, orchestrator re-verify in a fresh cloud clone at 8ec8fef:
- leaf-wp-206.1: ALL MET 28/28 (reran 28).
- leaf-wp-206.2: 12/16 rerun in the cloud. B3, B3v, B3a and B4 read `E:\SkipTracerDev\...` (the built test plugin and
  Starfield.esm) and are bor-only. They are accepted on bor b13's redacted gate-check (ALL MET 16/16, commit 8ec8fef),
  run after the cloud fixes f2eec80 (Plan.Int/Num numeric types) and 7fe85b8 (session check ignores word case).
- Answer: Yes. The generator's multi-alias quests resolve in game (Fixed, Order, Mixed 4/4). Probes: noVtck and noAlfg
  both resolve, only the b12 layout (lacking both) breaks, so the game needs at least one of ALFG/VTCK after FNAM; the
  generator writes both (vanilla layout).
