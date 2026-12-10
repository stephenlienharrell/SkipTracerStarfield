#!/usr/bin/env node
// WP-205 G16 (rule of m0 contract rev 5, plan/03 §2 rule 11, FH-11): around the dev launches,
//  - the dev profile INIs and lists and the real My Games INIs hash the same before and after every launch;
//  - %LOCALAPPDATA%\Starfield\ContentCatalog.txt may be rewritten by a launch (loading a save rewrites its Timestamp
//    line), but then it must be restored from the copy taken before the session (a restore record that names the
//    E:\SkipTracerBackup\ copy) and the restored hash must equal the hash before the session. "Never changed" is not
//    the rule; "backed up before, restored after, hash after restore == hash before" is. A launch that leaves the
//    catalog equal to its session's pre-session hash needs no restore.
//  - MO2 overwrite is empty after every launch.
// Evidence: <dir>/launches.json = [{ "id", "before", "after", "overwrite_after" }] (paths relative to <dir>); each
// before/after file holds "<sha256>  <path>" lines and a first comment line with the UTC time it was taken; every
// <dir>/contentcatalog-*-restored.txt is a restore record: comment lines (the first ISO time in them is the restore
// time; they must name the E:\SkipTracerBackup\ copy restored from) and the "<sha256>  ...ContentCatalog.txt" line.
// A session starts at a launch whose catalog equals the last clean hash and runs until a restore record puts the
// catalog back; launches inside it may start from the previous launch's changed catalog. All hashes are compared
// here; no "same" flag written by the run is trusted.
// usage: node check-restore.mjs --evidence <dir> [--must-flag E_CODE]
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const ev = opt("--evidence"), mustFlag = opt("--must-flag");
if (!ev) { console.error("usage: check-restore.mjs --evidence <dir> [--must-flag E_CODE]"); process.exit(2); }
const errors = []; const flag = (c, m) => errors.push(`${c}: ${m}`);
const rd = (f) => fs.readFileSync(path.join(ev, f), "utf8").replace(/^\uFEFF/, "");
const ISO = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/;
const isCatalog = (k) => /(^|[\\/])contentcatalog\.txt$/.test(k);
const parse = (txt) => {
  const m = new Map(); let time = NaN; const notes = [];
  for (const l of txt.split(/\r?\n/)) {
    if (l.startsWith("#")) { notes.push(l); if (Number.isNaN(time)) { const t = ISO.exec(l); if (t) time = Date.parse(t[0]); } continue; }
    const x = l.match(/^([0-9a-fA-F]{64})\s+(.+)$/); if (x) m.set(x[2].trim().toLowerCase(), x[1].toLowerCase());
  }
  return { m, time, notes: notes.join("\n") };
};
const catalogOf = (m) => { for (const [k, h] of m) if (isCatalog(k)) return h; return null; };

let launches = [];
try { launches = JSON.parse(rd("launches.json")); } catch (e) { flag("E_NO_LAUNCHES", e.message); }
if (!Array.isArray(launches)) { flag("E_NO_LAUNCHES", "launches.json is not a list"); launches = []; }
if (launches.length === 0 && !errors.length) flag("E_NO_LAUNCHES", "launches.json lists no launch");

// 1. Per launch: listings readable, catalog listed, every other watched file unchanged, overwrite empty.
const L = [];
launches.forEach((x, i) => {
  let b, a;
  try { b = parse(rd(x.before)); a = parse(rd(x.after)); } catch (e) { flag("E_MISSING", `${x.id}: ${e.message}`); return; }
  if (b.m.size === 0) flag("E_EMPTY", `${x.id}: before-listing empty`);
  const cb = catalogOf(b.m), ca = catalogOf(a.m);
  if (!cb) flag("E_NO_CATALOG", `${x.id}: before-listing has no ContentCatalog.txt`);
  if (cb && !ca) flag("E_CHANGED", `${x.id}: ContentCatalog.txt missing after`);
  for (const [p, h] of b.m) {
    if (isCatalog(p)) continue;
    if (!a.m.has(p)) flag("E_CHANGED", `${x.id}: ${p} missing after`);
    else if (a.m.get(p) !== h) flag("E_CHANGED", `${x.id}: ${p} hash changed (only ContentCatalog.txt may change and be restored)`);
  }
  let ow = "";
  try { ow = rd(x.overwrite_after).trim(); } catch { flag("E_MISSING", `${x.id}: overwrite listing`); }
  if (ow !== "EMPTY") flag("E_OVERWRITE", `${x.id}: overwrite not empty: ${ow.split(/\r?\n/).slice(0, 3).join(", ")}`);
  if (cb && ca) L.push({ id: x.id, i, cb, ca, tb: b.time, ta: a.time });
});

// 2. Restore records.
const R = [];
for (const f of fs.existsSync(ev) ? fs.readdirSync(ev).filter((n) => /^contentcatalog-.*-restored\.txt$/i.test(n)).sort() : []) {
  const r = parse(rd(f)); const h = catalogOf(r.m);
  if (!h) { flag("E_FORMAT", `${f}: no ContentCatalog.txt hash line`); continue; }
  if (Number.isNaN(r.time)) { flag("E_FORMAT", `${f}: no UTC restore time in its comment lines`); continue; }
  if (!/E:[\\/]+SkipTracerBackup[\\/]/i.test(r.notes)) flag("E_NO_BACKUP", `${f}: does not name the E:\\SkipTracerBackup\\ copy it was restored from`);
  R.push({ f, h, t: r.time });
}

// 3. Sessions in time order (launches.json order when a listing has no time and there is no restore record).
const timed = L.every((x) => !Number.isNaN(x.tb) && !Number.isNaN(x.ta));
if (!timed && R.length) flag("E_FORMAT", "a launch listing has no UTC time, so restore records cannot be placed");
const order = timed ? [...L].sort((p, q) => p.tb - q.tb) : L;
R.sort((p, q) => p.t - q.t);
let base = null, dirty = false, prevAfter = null, ri = 0, restoredSessions = 0;
const applyRestore = (r) => {
  if (dirty) {
    if (r.h !== base) flag("E_RESTORE_HASH", `${r.f}: restored hash ${r.h.slice(0, 12)} differs from the pre-session hash ${base.slice(0, 12)}`);
    else restoredSessions++;
  } else if (prevAfter && r.h !== prevAfter) flag("E_RESTORE_HASH", `${r.f}: restore at a clean point wrote ${r.h.slice(0, 12)}, not the current ${prevAfter.slice(0, 12)}`);
  dirty = false; prevAfter = r.h;
};
for (const x of order) {
  if (timed) {
    while (ri < R.length && R[ri].t < x.tb) applyRestore(R[ri++]);
    if (ri < R.length && R[ri].t < x.ta) flag("E_ORDER", `${R[ri].f}: restore time falls inside launch ${x.id}`);
  }
  if (!dirty) base = x.cb;
  else if (x.cb !== prevAfter) flag("E_CHANGED", `${x.id}: catalog changed between launches while not yet restored (${prevAfter.slice(0, 12)} -> ${x.cb.slice(0, 12)})`);
  dirty = x.ca !== base;
  prevAfter = x.ca;
}
while (ri < R.length) applyRestore(R[ri++]);
if (dirty) flag("E_CHANGED", `ContentCatalog.txt left at ${prevAfter.slice(0, 12)} after the last launch, not restored to the pre-session hash ${base.slice(0, 12)}`);

if (mustFlag) {
  if (errors.some((e) => e.startsWith(mustFlag + ":"))) { console.log(`CONTROL FLAGGED ${mustFlag}`); process.exit(0); }
  console.log(`control NOT flagged ${mustFlag}; errors: ${errors.join(" | ") || "none"}`); process.exit(1);
}
if (errors.length) { errors.forEach((e) => console.log(e)); process.exit(1); }
const changed = L.filter((x) => x.ca !== x.cb).length;
console.log(`CATALOG RESTORED TO PRE-SESSION HASH, OTHER FILES UNCHANGED, OVERWRITE EMPTY (${L.length} launches, ${changed} rewrote the catalog, ${restoredSessions} session restore(s))`);
