# WP-015 gate results (G-13, G-04, G-20, ship release guard, TP-19; G-60, G-61, ship records' file, companion, hail)

Status 2026-12-21: **cloud leaf met (leaf-wp-015.1); bor leaves not yet run.** Every answer below is "pending bor"
until `node tools\gates\wp-015\record-answer.mjs --write` has run on bor (docs/parts/WP-015/bor-run.md, Part D) and
the facts are copied here. The orchestrator merges this file into `docs/gate-results.md`.

| Question | Gate | Bor gate | Answer | Branch if Yes | Fallback if No |
|---|---|---|---|---|---|
| A copied Camulus GBFM in our plugin spawns, flies, fights with our captain, no Starfield.esm override | G-04 | leaf-wp-015.2 B13 | pending | legendary ships are copies in our file | vanilla Camulus record placed with our captain (copy never ownable, D184) |
| Which file holds ship records, which masters | ship records' file (RT-23) | leaf-wp-015.3 C4 | pending | plain medium master (SkipTracer.esm) or BlueprintShips- companion | BlueprintShips-Starfield.esm master: decision change to Stephen |
| The BlueprintShips- companion loads with its parent without a plugins.txt line | companion | leaf-wp-015.3 C5 | pending | ship it as a companion | list it, or keep ships in the core file |
| An NPC ship docks with the player ship, its crew boards | G-20 | leaf-wp-015.2 B14 | pending | boarding encounters | disabling hail plus cutaway, crew placed aboard (pre-approved N20, D223-225) |
| `CanReleaseShip` holds while docked, aboard, piloting; cleanup/watchdog/shutdown leave a piloted ship with cargo | release guard (B8) | leaf-wp-015.2 B15 | pending | F-32 guard as specified | template hunter ships get the no-pilot-seat treatment |
| 50 cycles, 10 boardings, travel/save/quit/load every 10, audit 0, dev minus vanilla within 100 KB | G-13 | leaf-wp-015.2 B16 | pending | spawned hunter ships at the planned caps | lower caps, pooled ships |
| dbg probe counter monotonic | TP-19 | leaf-wp-015.2 B17 | pending | keep the probe | drop the probe; size and AUDIT only |
| The last 10 cycles on LONG | G-13 | leaf-wp-015.2 B18 | pending (needs WP-009a) | as G-13 | as G-13 |
| Persistent signature ship lifecycle, 20 rounds with save/load | G-60 | leaf-wp-015.3 C6 | pending | persistent signature ships | spawned per encounter, "persistent" kept in the hunter record |
| Landing 150-300 m from the player, flat/hilly/settlement (near water not decided by the harness: bor-run.md question 4) | G-61 | leaf-wp-015.3 C7 | pending | landing encounters | crew on foot with a fly-over (pre-approved N20(j)) |
| Hail with three replies | hail (RT-33) | leaf-wp-015.3 C8 | pending (Message form) | Message-form hail works | dialogue hail needs the CK (question for Stephen) |

How each answer is decided: `tools/gates/wp-015/decide.mjs` (one function per question; facts only from the harness
log, the ship tool's build report and the save sizes). The cloud leaf tests every decider on a good, a bad and an
incomplete evidence tree (`tests/gates/WP-015/fixtures/`).
