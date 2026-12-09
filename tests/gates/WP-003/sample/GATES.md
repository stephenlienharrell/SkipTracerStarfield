# Gates: sample ledger for the vendored checker (WP-003)

OWNS: tests/gates/WP-003/**

Scope: a small, real ledger that passes `gate-lint.mjs --strict` (leaf-wp-003.1:G8), that `gate-check.mjs --status` parses (G7), and that WP-004 lints and runs on bor with `--root . --cwd .` from the repo root (first PC use of unlazy). Every CHECK is a repo-owned Node script with no network, so it runs the same in cmd.exe on bor and in /bin/sh in the cloud.

- [ ] S1: every folder of the MASTER-PLAN §2.1 layout and every WP-003 file is tracked in git
  CHECK: node tools/gates/wp-003/check-layout.mjs
  EXPECT: LAYOUT OK
  EVIDENCE: pending

- [ ] S2: the vendored unlazy files match the SHA-256 list in tools/unlazy/UPSTREAM byte for byte
  CHECK: node tools/gates/wp-003/check-unlazy-vendor.mjs --offline
  EXPECT: VENDOR MATCHES UPSTREAM 16671491f6679ad9378f52604d3bc2415b4120c7
  EVIDENCE: pending
