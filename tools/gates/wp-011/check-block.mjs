#!/usr/bin/env node
// WP-011: every FormID the two dev-only test plugins lock is inside the WP-011 block 000C00-000CFF (the device plugin
// in 000C00-000C7F, the harness plugin in 000C80-000CFF), the two configs say so, the shared config's "blocks" map
// holds WP-011 = 000C00-000CFF and no other block overlaps it.
// usage: node check-block.mjs [--lock <file> --config <file> ...pairs as in the defaults]; prints BLOCK OK ids=<n>.
import fs from "node:fs";

const a = process.argv.slice(2);
const opt = (k, d) => { const i = a.indexOf(k); return i >= 0 && i + 1 < a.length ? a[i + 1] : d; };
const J = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const pairs = [
  [opt("--proto-config", "tests/gates/WP-011/bor/proto/records.config.json"), opt("--proto-lock", "tests/gates/WP-011/bor/proto/formids.lock.json"), 0xc00, 0xc7f],
  [opt("--auto-config", "tests/gates/WP-011/bor/auto/records.config.json"), opt("--auto-lock", "tests/gates/WP-011/bor/auto/formids.lock.json"), 0xc80, 0xcff],
];
const bad = [];
let n = 0;
for (const [cfgP, lockP, lo, hi] of pairs) {
  const cfg = J(cfgP), lock = J(lockP);
  if (parseInt(cfg.firstFormId, 16) !== lo || parseInt(cfg.lastFormId, 16) !== hi) bad.push(`E_CONFIG: ${cfgP} range ${cfg.firstFormId}-${cfg.lastFormId}`);
  if (JSON.stringify(Object.keys(cfg.allowedMasters || {})) !== JSON.stringify(["Starfield.esm"])) bad.push(`E_MASTERS: ${cfgP} allows ${Object.keys(cfg.allowedMasters || {})}`);
  for (const [ed, v] of Object.entries({ ...lock.ids, ...(lock.reserved || {}) })) {
    n++;
    const id = parseInt(v.formId, 16);
    if (!(id >= lo && id <= hi)) bad.push(`E_OUTSIDE: ${ed} ${v.formId} is outside ${lo.toString(16)}-${hi.toString(16)}`);
  }
}
const blocks = J(opt("--shared", "tools/records/records.config.json")).blocks || {};
const b = blocks["WP-011"];
if (!b || b.first !== "000C00" || b.last !== "000CFF") bad.push("E_SHARED: tools/records/records.config.json has no WP-011 block 000C00-000CFF");
for (const [k, v] of Object.entries(blocks)) if (k !== "WP-011" && parseInt(v.first, 16) <= 0xcff && parseInt(v.last, 16) >= 0xc00) bad.push(`E_OVERLAP: ${k} overlaps WP-011`);
for (const x of bad) console.log(x);
if (a.includes("--must-flag")) { if (bad.length) { console.log(`BLOCK CONTROL FLAGGED ${bad[0].split(":")[0]}`); process.exit(0); } console.error("FAIL control"); process.exit(1); }
if (bad.length) process.exit(1);
console.log(`BLOCK OK ids=${n}`);
