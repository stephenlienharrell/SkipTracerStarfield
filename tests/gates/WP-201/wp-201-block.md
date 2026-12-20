# WP-201 block (MASTER-PLAN, copied 2026-12-20 by leaf-wp-201.1)

> **WP-201 Verify: quest lifecycle** *(added 2026-12-09 by the final audit, P-20, RT-05, RT-21)*
> - F/D: F-15, F-30, F-39, F-72 · D54, D80
> - Depends: 006 · Runs: PC-CK, PC-G (B3, with the WP-026 set) · feeds WP-026
> - Question (yes/no): does a repeatable quest that holds an alias, a timer, a remote registration and a scene survive 50 stop and start cycles with a start routine that never fails? What does `Stop()` leave behind (script variables, timers, registrations), and is a `Start()` right after a stop refused?
> - Outputs: a behaviour table and the start routine in `docs/parts/WP-201/gate-results.md` and `docs/save-rules.md`; throwaway plugin `SkTr_Proto_WP201.esm` on bor only (§1.1 rule 4); `tools/gates/wp-201/**`, `tests/gates/WP-201/**`.

F-30 lifecycle rules (plan/01-technical-features.md, F-30 punch list, copied 2026-12-20):

>   - [ ] Lifecycle rules (audit P-20, RT-05; E-04; shared by every repeatable quest): `ResetState()` is the first call of the startup stage and sets every variable; the shutdown stage cancels every timer id and unregisters every event; every timer and event handler returns at once unless the quest is running and its run counter matches; the result of `Start()` is checked and a failed start is reported to the director; the watchdog only asks for the cleanup stage. The behaviour table comes from verify WP-201 "Quest lifecycle" (50 stop and start cycles of a quest holding an alias, a timer, a remote registration and a scene); fallback: two identical encounter quests used in turn.
>   - [ ] Start path (audit RT-21): script `Start()` (no Story Manager); the named hunter and markers are forced into their aliases in the startup stage; grunt slots are Optional and filled by `PlaceAtMe(..., akAliasToFill)`; `VerifyFill()` checks hunter, ship and a minimum crew; on failure the quest cleans up, tells the director "not started", and the director sends a template crew or skips with a log line. The debug terminal starts encounters by the same path.
