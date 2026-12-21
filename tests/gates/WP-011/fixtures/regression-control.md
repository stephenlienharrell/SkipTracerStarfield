# Fixture ledger for the WP-011 regression positive control (never a real ledger)

- [ ] R1: a CHECK that passes
  CHECK: node tools/gates/wp-011/check-block.mjs
  EXPECT: BLOCK OK

- [ ] R2: a CHECK whose EXPECT the output does not hold
  CHECK: node tools/gates/wp-011/check-block.mjs
  EXPECT: BLOCK REFUSED
