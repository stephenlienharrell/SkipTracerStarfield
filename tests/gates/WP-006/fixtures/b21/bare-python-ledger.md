# Gates: fixture ledger with a bare python CHECK (leaf-fix-b21.1 G9c)

- [x] G1: plans the records (the leaf-wp-044.1 G13 line before the b21 fix)
  CHECK: python3 tools/records/sktr_records.py --config tests/gates/WP-044/bor/harness/records.config.json plan --frozen --no-lock-write --out tools/records/out/harness044/plan.json
  EXPECT: lockChanged=false
  EVIDENCE: pending
