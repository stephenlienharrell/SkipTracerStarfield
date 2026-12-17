# WP-044 bor evidence fixtures (positive controls of tools/gates/wp-044/check-bor-evidence.mjs)

Hand-written stand-ins in the shape of the real evidence files (not bor output; the hashes are placeholders).
`good/` must pass every mode; `bad/` is `good/` with one fault per mode (an override in esm-check.txt, no archive
read-back in build-ps1.txt, -release in compile.txt, a loose Scripts folder left in deploy.json, an LVLN missing from
headergate.txt, a session that timed out). `repo/` stands for plugin/SkipTracer.esm.sha256 and
plugin/harvest-manifest.json. `node tools/gates/wp-044/check-bor-evidence.mjs --controls` runs them.
