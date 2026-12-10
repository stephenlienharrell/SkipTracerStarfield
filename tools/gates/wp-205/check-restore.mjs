#!/usr/bin/env node
// WP-205: around every dev launch, ContentCatalog.txt and the dev profile INIs
// hash the same before and after, and MO2 overwrite is empty after the run.
// Evidence: <dir>/launches.json = [{ "id": "...", "before": "file", "after": "file", "overwrite_after": "file" }]
// Each before/after file holds lines "<sha256>  <path>"; overwrite_after lists files (one per line, "EMPTY" if none).
// The hashes are compared here; no "same" flag written by the run is trusted.
// usage: node check-restore.mjs --evidence <dir> [--must-flag E_CODE]
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const ev = opt("--evidence"), mustFlag = opt("--must-flag");
const errors = []; const flag = (c, m) => errors.push(`${c}: ${m}`);
const rd = (f) => fs.readFileSync(path.join(ev, f), "utf8").replace(/^﻿/, "");
const parse = (txt) => {
  const m = new Map();
  for (const l of txt.split(/\r?\n/)) { const x = l.match(/^([0-9a-fA-F]{64})\s+(.+)$/); if (x) m.set(x[2].trim().toLowerCase(), x[1].toLowerCase()); }
  return m;
};
let launches = [];
try { launches = JSON.parse(rd("launches.json")); } catch (e) { flag("E_NO_LAUNCHES", e.message); }
if (Array.isArray(launches) && launches.length === 0) flag("E_NO_LAUNCHES", "launches.json lists no launch");
let n = 0;
for (const L of launches || []) {
  let b, a;
  try { b = parse(rd(L.before)); a = parse(rd(L.after)); } catch (e) { flag("E_MISSING", `${L.id}: ${e.message}`); continue; }
  if (![...b.keys()].some((k) => /contentcatalog\.txt$/.test(k))) flag("E_NO_CATALOG", `${L.id}: before-listing has no ContentCatalog.txt`);
  if (b.size === 0) flag("E_EMPTY", `${L.id}: before-listing empty`);
  for (const [p, h] of b) {
    if (!a.has(p)) flag("E_CHANGED", `${L.id}: ${p} missing after`);
    else if (a.get(p) !== h) flag("E_CHANGED", `${L.id}: ${p} hash changed`);
  }
  let ow = "";
  try { ow = rd(L.overwrite_after).trim(); } catch { flag("E_MISSING", `${L.id}: overwrite listing`); }
  if (ow !== "EMPTY") flag("E_OVERWRITE", `${L.id}: overwrite not empty: ${ow.split(/\r?\n/).slice(0, 3).join(", ")}`);
  n++;
}
if (mustFlag) {
  if (errors.some((e) => e.startsWith(mustFlag + ":"))) { console.log(`CONTROL FLAGGED ${mustFlag}`); process.exit(0); }
  console.log(`control NOT flagged ${mustFlag}; errors: ${errors.join(" | ") || "none"}`); process.exit(1);
}
if (errors.length) { errors.forEach((e) => console.log(e)); process.exit(1); }
console.log(`RESTORED AND OVERWRITE EMPTY (${n} launches)`);
