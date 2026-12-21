#!/usr/bin/env node
// WP-011: the committed frozen plans of the two test plugins (tests/gates/WP-011/fixtures/generator/plan.json and
// auto-plan.json, which check-harness.mjs reads) equal what the records generator plans now from the specs with the
// frozen locks (no FormID would change). usage: node check-plans.mjs [--python python3]; prints PLANS CURRENT.
// --proto-fixture <file> --must-flag (positive control): a plan with one changed value must be reported stale.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const a = process.argv.slice(2);
const py = (() => { const i = a.indexOf("--python"); return i >= 0 ? a[i + 1] : process.platform === "win32" ? ".venv\\Scripts\\python.exe" : "python3"; })();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wp011-plan-"));
const bad = [];
const fx = (() => { const i = a.indexOf("--proto-fixture"); return i >= 0 ? a[i + 1] : "tests/gates/WP-011/fixtures/generator/plan.json"; })();
for (const [cfg, fixture] of [["tests/gates/WP-011/bor/proto/records.config.json", fx],
  ["tests/gates/WP-011/bor/auto/records.config.json", "tests/gates/WP-011/fixtures/generator/auto-plan.json"]]) {
  const out = path.join(tmp, path.basename(fixture));
  const r = spawnSync(py, ["tools/records/sktr_records.py", "--config", cfg, "plan", "--frozen", "--no-lock-write", "--out", out], { encoding: "utf8" });
  process.stdout.write(r.stdout);
  if (r.status !== 0 || !/lockChanged=false/.test(r.stdout)) { bad.push(`E_PLAN: ${cfg}: ${(r.stdout + r.stderr).trim().split("\n").pop()}`); continue; }
  // the device items' vanilla bases are picked on bor (render-items.mjs; leaf-wp-011.2 B4/B4r check the pick), so
  // copyFrom of the Weapon and Ingestible copies is left out of the comparison
  const norm = (t) => JSON.stringify(JSON.parse(t), (k, v) => (v && typeof v === "object" && (v.kind === "Weapon" || v.kind === "Ingestible") ? { ...v, copyFrom: "(picked on bor)" } : v));
  if (norm(fs.readFileSync(out, "utf8")) !== norm(fs.readFileSync(fixture, "utf8"))) bad.push(`E_STALE: ${fixture} differs from a fresh plan of ${cfg}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
for (const b of bad) console.log(b);
if (a.includes("--must-flag")) { if (bad.length) { console.log(`PLANS CONTROL FLAGGED ${bad[0].split(":")[0]}`); process.exit(0); } console.error("FAIL control: the plans pass"); process.exit(1); }
if (bad.length) process.exit(1);
console.log("PLANS CURRENT plugins=2");
