#!/usr/bin/env node
// Fixture gate for leaf-fix-b21.1 G4/G4c (tools/gates/wp-006/b21/check-wrapper-ledger.mjs): "pass" prints the token,
// anything else fails the way a cloud-only gate fails on bor.
if (process.argv[2] === "pass") console.log("FIXTURE GATE PASS");
else { console.error("FAIL: fixture gate (" + (process.argv[2] || "") + ")"); process.exit(1); }
