# SKTR| line format fixtures (WP-037, leaf-wp-037.1:G4)

Built from the plan/03 §8.1 spec (2026-12-09), not from a game log: WP-006 writes these lines, and
WP-006's node gate N2 re-checks `sktr_log.py` against WP-006's own evidence log.

- `spec.log`: `SKTR|MARK|<ID>`; a `dbg dump` block (`SKTR|STATE|BEGIN|id=<n>`, `SKTR|STATE|key=value`
  lines, `SKTR|STATE|END|id=<n>|lines=<k>`, where k counts the key=value lines); one value holding `=` and
  `|`; one repeated key; a mixed-case `sktr|` prefix; and one line of each other kind in §8.1
  (AUDIT, SEQ, PROBE, SAY, HB, DBG).
- `bad-count.log`: a dump whose END says lines=4 after 3 key=value lines, then a dump with no END
  (the log is buffered; plan/03 §12). Neither may be read as complete.
