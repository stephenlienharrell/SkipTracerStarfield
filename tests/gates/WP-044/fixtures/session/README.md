# WP-044 session fixtures (positive controls of tools/gates/wp-044/check-session.mjs)

Hand-written user logs in the line format of `tests/gates/WP-044/bor/harness/SkTr_Harness044.psc` (not game output).
`good.user.log` is what a passing session must look like; each `bad-<part>.user.log` is the good log with one fact
changed so that exactly that part must be flagged; `incomplete.user.log` stops before cleanup and has no DONE line, so
every part must be flagged. `node tools/gates/wp-044/check-session.mjs --controls` runs them all.
