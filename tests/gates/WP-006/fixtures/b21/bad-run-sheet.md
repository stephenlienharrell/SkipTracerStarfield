# Bad bor run sheet (fixture for leaf-fix-b21.1 G5c; every rule of tools/gates/wp-006/b21/check-runsheet.mjs is broken once)

### Build (no navmesh config step before build.ps1)
```
python3 tools\records\sktr_records.py plan --frozen --out tools\records\out\plan.json
powershell -NoProfile -ExecutionPolicy Bypass -File tools\build.ps1 -SkipXEdit
```

### Ledgers (a direct gate-check line; the wrapper line has no ledger-safety sentence anywhere)
```
node tools\unlazy\scripts\gate-check.mjs --root . --cwd . --reverify --approve tests\gates\WP-006\leaf-wp-006.1.md
node tools\gates\wp-006\gate-check-redacted.mjs --out x.txt -- --root . --cwd . --reverify --approve tests\gates\WP-006\leaf-wp-006.1.md
```
