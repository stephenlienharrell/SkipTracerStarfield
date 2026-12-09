# Gates: weak sample (must fail strict lint)

OWNS: tests/gates/WP-003/**

Scope: a deliberately weak ledger. leaf-wp-003.1:G9 runs `gate-lint.mjs --strict` on it and needs it rejected for the expected reasons (fixed-output CHECK, weak EXPECT, activity title, unmeasured manual number, mostly manual ledger). It is well formed, so the rejection comes from the quality rules, not from a parse error. Never approve or run these CHECKs.

- [ ] W1: the plugin works perfectly
  CHECK: echo ok
  EXPECT: ok
  EVIDENCE: pending

- [ ] W2: improve the hunt director
  EVIDENCE: pending

- [ ] W3: all 16 minor hunters feel fair in game
  EVIDENCE: pending
