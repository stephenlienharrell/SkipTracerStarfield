# WP-044 gate decisions

## 2026-12-17: leaf-wp-044.2 B15 after bor run 2 (18/19)

- Finding: `audit phase=after count=1 waited=20` with all four grunts `disabled=yes deleted=yes dead=no`. Cause
  hypothesis (INFERRED, READ support from the run-2 harness's compiled locals): the harness's `Run()` still held slot
  3's grunt in the loop-local `a`, `inSlot` and a compiler temp. Details: `grunts.md` "Bor run 2 finding".
- Change: harness only. The grunts are handled in `Exercise()`, which releases every Actor variable and returns before
  the after audit; every audit lists its references (`auditref`: FormID, base, disabled, deleted, dead, distance) and
  splits the raw count into live / pending / kept; the after audit waits up to 60 s (plan/02 E2), then a late audit
  (fact only) if needed. New harness gates E_AUDIT and E_RELEASE (G11, G11c with the run-2 harness as a control).
- B15 definition. Old: "after cleanup the audit count of SkTr_KW_Spawned references is back to the count before the
  spawns (nothing of ours left loaded)". New: the same raw-count rule (within the 60 s wait), plus the before and after
  lines carry the live/pending/kept split, one `auditref` line per counted reference, a split that agrees with them,
  and live back to before. **Not loosened to live=0**: plan/02 E2 expects `dbg audit` to read `spawned_loaded=0`
  within 60 s of an encounter's end, WP-015 G-13 wants no ref of ours left, and WP-006's `CountSpawnedLoaded` counts
  the raw keyword search, so a deleted grunt still loaded would fail those later checks. The checker's control
  `after-pending.user.log` (live=0 pending=1) is therefore flagged, as are bor run 2's real log and `bad-after`
  (live=1). If re-run 3 shows deleted grunts still loaded after 60 s with nothing holding them, the choice (count
  only live refs in `dbg audit`, or a verify package on engine unload timing) goes to the orchestrator and Stephen.
- GoneTimeout 20 s -> 60 s: the plan's own window for `dbg audit` after an encounter, not a new allowance.
