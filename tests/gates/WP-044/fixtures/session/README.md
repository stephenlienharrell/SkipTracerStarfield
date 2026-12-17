# WP-044 session fixtures (positive controls of tools/gates/wp-044/check-session.mjs)

Hand-written user logs in the line format of `tests/gates/WP-044/bor/harness/SkTr_Harness044.psc` (not game output).
`good.user.log` is what a passing session must look like; each `bad-<part>.user.log` is the good log with one fact
changed so that exactly that part must be flagged; `incomplete.user.log` stops before cleanup and has no DONE line, so
every part must be flagged. `node tools/gates/wp-044/check-session.mjs --controls` runs them all.

`bor-run1.user.log` is not hand-written: it is the harness log of the first bor session (leaf-wp-044.2, commit
0a5a3b3; copied from `tests/gates/WP-044/evidence/session/`), kept as the positive control of the two bor findings:
it must be flagged in exactly `suits` (the Crimson Fleet grunts did not wear their suit), `cleanup` (slot 3 left
behind) and `after` (audit count 1). The look and gone lines of the other fixtures carry the fields the harness added
after that run (helmet, p3d, combat, dead); the checker decides on the same fields as before.
