# Gates: leaf-fixture-b21 fixture ledger for the gate-check wrapper test (leaf-fix-b21.1 G4/G4c)

OWNS: tests/gates/WP-006/fixtures/b21/fixture-owned/**

Scope: three gates: one that passes, one that fails, one met in the cloud that fails here (the bor case of 2026-12-20).

- [ ] G1: a gate that passes
  CHECK: node tests/gates/WP-006/fixtures/b21/fixture-gate.mjs pass
  EXPECT: FIXTURE GATE PASS
  EVIDENCE: pending

- [ ] G2: a gate that fails
  CHECK: node tests/gates/WP-006/fixtures/b21/fixture-gate.mjs fail
  EXPECT: FIXTURE GATE PASS
  EVIDENCE: pending

- [x] G3: a gate met in the cloud that cannot run here
  CHECK: node tests/gates/WP-006/fixtures/b21/fixture-gate.mjs cloud-only
  EXPECT: FIXTURE GATE PASS
  EVIDENCE: automatic-evidence=v1; definition-sha256=0000000000000000000000000000000000000000000000000000000000000000; exit=0; EXPECT=matched; output-sha256=0000000000000000000000000000000000000000000000000000000000000000; output-bytes=18; shell=/bin/sh; cwd=/cloud/repo; path=000000000000/1 entries
