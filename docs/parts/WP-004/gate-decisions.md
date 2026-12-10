# WP-004 gate decisions (orchestrator)

## 2026-12-10: empty-plugin gates are frozen at the merge (f7bc020)

leaf-wp-004.1 G21 and leaf-wp-004.2 B4, B5, B9, B10 prove the EMPTY SkipTracer.esm (records=0). WP-005 adds the
first 28 records (block 000800-0009FF), so these gates go stale by design after f7bc020. They are evidence of the
WP-004 state at that merge, not standing checks; WP-005's B1-B10 re-prove build, hash, Spriggit and SF1Edit on the
populated plugin. Do not re-verify leaf-wp-004.* after WP-005 merges.

## 2026-12-10: .gitignore `*.esm` matched folders

Spriggit record folders and plugin/dump/SkipTracer.esm/ were ignored. Fixed on the integration branch by `!*.esm/`
(WP-005 finding 1).
