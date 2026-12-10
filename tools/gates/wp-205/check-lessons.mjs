#!/usr/bin/env node
// WP-205: the WP's general lessons are written for the handbook: at least one
// bullet lesson citing each probe group (P1..P11), each bullet at least 40 chars.
// usage: node check-lessons.mjs --doc <md> [--must-flag E_CODE]
import fs from "node:fs";

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const doc = opt("--doc"), mustFlag = opt("--must-flag");
const errors = []; const flag = (c, m) => errors.push(`${c}: ${m}`);
let md = ""; try { md = fs.readFileSync(doc, "utf8"); } catch { flag("E_NO_DOC", doc); }
const bullets = md.split(/\r?\n/).filter((l) => /^- /.test(l) && l.length >= 40);
for (const p of ["P1", "P2", "P3", "P4", "P5", "P6", "P7", "P8", "P9", "P10", "P11"]) {
  const re = new RegExp(`\\b${p}[a-d]?\\b`);
  if (!bullets.some((b) => re.test(b))) flag("E_NO_LESSON", `no lesson cites ${p}`);
}
if (mustFlag) {
  if (errors.some((e) => e.startsWith(mustFlag + ":"))) { console.log(`CONTROL FLAGGED ${mustFlag}`); process.exit(0); }
  console.log(`control NOT flagged ${mustFlag}; errors: ${errors.join(" | ") || "none"}`); process.exit(1);
}
if (errors.length) { errors.forEach((e) => console.log(e)); process.exit(1); }
console.log(`LESSONS WRITTEN (${bullets.length} bullets)`);
