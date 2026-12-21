#!/usr/bin/env node
// WP-011 leaf-wp-011.2: the screenshot review of session S1 is recorded and ties to captures of that session.
// A person (Stephen) or a Claude session on bor opens the S1 PNGs (paths in tests/gates/WP-011/evidence/s1-shots.json)
// and fills tests/gates/WP-011/evidence/render-review.json:
//   {"format":"sktr-wp011-render/1","reviewer":"<who looked>","verdict":"yes|partial|no",
//    "shots":[{"name":"<shot name>","sha256":"<hash from s1-shots.json>","listRows":"names|raw|empty",
//              "bodyTags":"values|raw|empty","notes":"<what is on screen>"}],"notes":"..."}
//   listRows: the list rows show faction names and numbers ("A Proto Alpha #0") = names, the tags themselves
//   ("<0.Name>") = raw, nothing = empty; bodyTags the same for the template body texts ("Tags A/B/C/D" lines).
// verdict yes needs every reviewed shot names/values; the check refuses a review whose shots are not S1 captures.
// usage: node check-render-review.mjs [--review <file>] [--shots <s1-shots.json>]
// prints RENDER REVIEW RECORDED verdict=<v> shots=<n>; --must-flag (positive control) -> RENDER CONTROL FLAGGED.
import fs from "node:fs";

const a = process.argv.slice(2);
const opt = (k, d) => { const i = a.indexOf(k); return i >= 0 && i + 1 < a.length ? a[i + 1] : d; };
const bad = [];
const J = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (e) { bad.push(`E_READ: ${p}: ${e.code || e.message}`); return {}; } };
const r = J(opt("--review", "tests/gates/WP-011/evidence/render-review.json"));
const s = J(opt("--shots", "tests/gates/WP-011/evidence/s1-shots.json"));
const caps = new Map((s.shots || []).filter((x) => x.exit === 0 && x.sha256).map((x) => [x.sha256, x.name]));
const v = String(r.verdict || "").toLowerCase();
if (r.format !== "sktr-wp011-render/1") bad.push("E_FORMAT: not a sktr-wp011-render/1 review");
if (!r.reviewer || /^(fixture|todo|pending)$/i.test(r.reviewer)) bad.push("E_REVIEWER: no reviewer named");
if (!["yes", "partial", "no"].includes(v)) bad.push(`E_VERDICT: verdict ${r.verdict} is not yes, partial or no`);
const shots = r.shots || [];
if (!shots.length) bad.push("E_SHOTS: no shot reviewed");
for (const x of shots) {
  if (caps.get(x.sha256) !== x.name) bad.push(`E_NOT_S1: ${x.name} ${String(x.sha256).slice(0, 12)} is not an S1 capture`);
  if (!["names", "raw", "empty"].includes(x.listRows) || !["values", "raw", "empty"].includes(x.bodyTags)) bad.push(`E_FIELDS: ${x.name}: listRows/bodyTags missing`);
}
if (v === "yes" && shots.some((x) => x.listRows !== "names" || x.bodyTags !== "values")) bad.push("E_YES: verdict yes, but a shot shows raw tags or nothing");
for (const b of bad) console.log(b);
if (a.includes("--must-flag")) { if (bad.length) { console.log(`RENDER CONTROL FLAGGED ${bad[0].split(":")[0]}`); process.exit(0); } console.error("FAIL control"); process.exit(1); }
if (bad.length) process.exit(1);
console.log(`RENDER REVIEW RECORDED verdict=${v} shots=${shots.length}`);
