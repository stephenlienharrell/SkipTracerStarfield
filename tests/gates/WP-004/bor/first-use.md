# Gates: first-use-wp-004 (WP-004 acceptance: the first PC use of unlazy on bor)

OWNS: tests/gates/WP-004/bor/first-use.md

Scope: on bor, in the shell WP-002 recorded (cmd.exe, repo root E:\SkipTracerDev\repo), the vendored unlazy checker lints the WP-003 sample ledger and runs this one approved Node gate to ALL MET with --reverify. The output of that run is evidence for leaf-wp-004.2 (docs/parts/WP-004/bor-run.md, step W2).

- [ ] G1: the vendored checker lints the WP-003 sample ledger in strict mode with zero findings
  CHECK: node tools/unlazy/scripts/gate-lint.mjs --strict tests/gates/WP-003/sample/GATES.md
  EXPECT: LINT OK
  EVIDENCE: pending
