#!/usr/bin/env node
// WP-015 b27 (D235): the shipping FormID budget for hunter ships that are full copies of a vanilla hull (every
// blueprint-cell child under a new FormID). Reads, never writes:
//   tests/gates/WP-015/bor/ships/ships.plan.json   "shipping" (block, slots, perShipFixed, sizing) and plugins A/B shipRanges
//   tools/records/records.config.json              the registered block of the same name, the medium range
//   tests/gates/WP-015/formid-blocks-seen.json     every per-WP block found on any branch (snapshot)
//   tests/gates/WP-015/evidence/build-ships.json   bor b26's CELLS counts of the full Razorleaf and Camulus copies (READ
//                                                  from the game files by the ship tool)
// Checks: the block is registered with the same range, lies inside the medium range (000800-00FFFF) and overlaps no other
// block (config or snapshot); the slots are equal-sized, inside the block, in order and disjoint; a full Razorleaf copy
// (source refs + navmeshes + perShipFixed) fits a slot; every shipRange of plugins A and B fits the copy it holds and
// the cutter's range is a shipping slot.
// Prints SHIP BUDGET OK block=<first>-<last> slots=<n>x<ids> razorleaf=<need> headroom=<n> camulus=<need>
// camulus_slots=<n> medium_free=<n>. --controls: one-field mutations (an overlap with another WP's block, a slot too
// small, a block past 00FFFF, a Camulus range too small, overlapping slots) must each be flagged and the real files pass
// -> SHIP BUDGET CONTROLS clean=pass flagged=<n>/<n>.
import fs from "node:fs";
import path from "node:path";
import { REPO, WP, SHIPS_PLAN, readJson } from "./lib.mjs";

const hex = (s) => parseInt(s, 16);
const h6 = (n) => n.toString(16).toUpperCase().padStart(6, "0");

// the first full copy (cellChildren "full") of one of the keys, in key order: after b27 the bor build writes plugin A's
// cutter and camulus as full copies; the b26 report had them only as plugin C's cutterFullCell and camulusFullCell
export function need(report, keys, fixed) {
  for (const key of [].concat(keys)) for (const p of report.plugins || []) for (const c of p.copies || [])
    if (c.key === key && c.cellChildren === "full") return { key, refs: c.refs, navmeshes: c.navmeshes, ids: c.refs + c.navmeshes + fixed };
  return null;
}

export function check({ plan, config, seen, report }) {
  const f = [];
  const sh = plan.shipping;
  if (!sh) return { fails: ["ships.plan.json has no shipping section"], facts: {} };
  const lo = hex(sh.first), hi = hex(sh.last);
  const reg = (config.blocks || {})[sh.block];
  if (!reg) f.push(`records.config.json has no block ${sh.block}`);
  else if (hex(reg.first) !== lo || hex(reg.last) !== hi) f.push(`records.config.json block ${sh.block} is ${reg.first}-${reg.last}, the plan says ${sh.first}-${sh.last}`);
  const mlo = hex(config.firstFormId || "000800"), mhi = Math.min(hex(config.lastFormId || "00FFFF"), 0xffff);
  if (!(lo >= mlo && hi <= mhi && lo <= hi)) f.push(`block ${sh.first}-${sh.last} is not inside the medium range ${h6(mlo)}-${h6(mhi)}`);
  const others = new Map();
  for (const [k, v] of Object.entries(config.blocks || {})) if (k !== sh.block) others.set(k, [hex(v.first), hex(v.last)]);
  for (const [k, v] of Object.entries(seen.blocks || {})) if (k !== sh.block && !others.has(k)) others.set(k, [hex(v[0]), hex(v[1])]);
  for (const [k, [a, b]] of others) if (lo <= b && a <= hi) f.push(`block ${sh.first}-${sh.last} overlaps ${k} ${h6(a)}-${h6(b)}`);
  // slots
  const slots = (sh.slots || []).map((s) => ({ name: s.slot, a: hex(s.first), b: hex(s.last) }));
  if (!slots.length) f.push("no slots");
  let prev = lo - 1;
  for (const s of slots) {
    if (s.b - s.a + 1 !== sh.slotIds) f.push(`slot ${s.name} ${h6(s.a)}-${h6(s.b)} holds ${s.b - s.a + 1} IDs, want ${sh.slotIds}`);
    if (s.a < lo || s.b > hi) f.push(`slot ${s.name} lies outside the block`);
    if (s.a <= prev) f.push(`slot ${s.name} overlaps or precedes the slot before it`);
    prev = Math.max(prev, s.b);
  }
  if (slots.length * sh.slotIds > hi - lo + 1) f.push(`${slots.length} slots of ${sh.slotIds} do not fit the block`);
  // sizes from the b26 build report (the game's own counts)
  const rz = need(report, sh.sizing.razorleaf, sh.perShipFixed), cm = need(report, sh.sizing.camulus, sh.perShipFixed);
  if (!rz || !cm) f.push(`the build report lacks ${!rz ? sh.sizing.razorleaf : sh.sizing.camulus}`);
  if (rz && rz.ids > sh.slotIds) f.push(`a full Razorleaf copy needs ${rz.ids} IDs, a slot holds ${sh.slotIds}`);
  // plugins A/B: each ship range fits its copy; the cutter sits in a shipping slot
  const sizeOf = { cutter: rz, camulus: cm };
  for (const label of ["A", "B"]) {
    const p = (plan.plugins || {})[label] || {};
    for (const [key, [a0, b0]] of Object.entries(p.shipRanges || {})) {
      const a = hex(a0), b = hex(b0), want = sizeOf[key];
      if (!want) { f.push(`plugin ${label} shipRanges.${key}: no size known`); continue; }
      if (b - a + 1 < want.ids) f.push(`plugin ${label} shipRanges.${key} ${a0}-${b0} holds ${b - a + 1} IDs, the full copy needs ${want.ids}`);
      if (key === "cutter" && !slots.some((s) => s.a === a && s.b === b)) f.push(`plugin ${label} shipRanges.cutter ${a0}-${b0} is not a shipping slot`);
    }
  }
  // what is left of the medium range once every block is taken
  const taken = [...others.values(), [lo, hi]].sort((x, y) => x[0] - y[0]);
  let used = 0, end = -1;
  for (const [a, b] of taken) { const s = Math.max(a, end + 1); if (b >= s) used += b - s + 1; end = Math.max(end, b); }
  const facts = { block: `${sh.first}-${sh.last}`, slots: slots.length, slotIds: sh.slotIds, razorleaf: rz && rz.ids, headroom: rz && sh.slotIds - rz.ids,
    camulus: cm && cm.ids, camulusSlots: cm && Math.ceil(cm.ids / sh.slotIds), mediumFree: mhi - mlo + 1 - used };
  return { fails: f, facts };
}

const load = () => ({ plan: readJson(SHIPS_PLAN), config: readJson(path.join(REPO, "tools", "records", "records.config.json")),
  seen: readJson(path.join(WP, "formid-blocks-seen.json")), report: readJson(path.join(WP, "evidence", "build-ships.json")) });
const line = (x) => `SHIP BUDGET OK block=${x.block} slots=${x.slots}x${x.slotIds} razorleaf=${x.razorleaf} headroom=${x.headroom} camulus=${x.camulus} camulus_slots=${x.camulusSlots} medium_free=${x.mediumFree}`;

const argv = process.argv.slice(2);
const base = load();
const clean = check(base);
if (argv.includes("--controls")) {
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const M = {
    "overlaps-WP-018": (t) => { t.plan.shipping.first = "001400"; t.config.blocks[t.plan.shipping.block].first = "001400"; },
    "slot-too-small": (t) => { t.plan.shipping.slotIds = 1800; for (const s of t.plan.shipping.slots) s.last = h6(hex(s.first) + 1799); },
    "past-00FFFF": (t) => { t.plan.shipping.last = "010FFF"; t.config.blocks[t.plan.shipping.block].last = "010FFF"; },
    "camulus-range-too-small": (t) => { t.plan.plugins.A.shipRanges.camulus = ["002000", "0023FF"]; },
    "slots-overlap": (t) => { t.plan.shipping.slots[1].first = t.plan.shipping.slots[0].last; t.plan.shipping.slots[1].last = h6(hex(t.plan.shipping.slots[0].last) + t.plan.shipping.slotIds - 1); },
  };
  const bad = [];
  if (clean.fails.length) bad.push("the real files are flagged: " + clean.fails.join("; "));
  let n = 0;
  for (const [name, m] of Object.entries(M)) {
    const t = clone(base); m(t);
    const r = check(t);
    if (r.fails.length) { n++; console.log(`flagged ${name}: ${r.fails[0]}`); } else bad.push(`mutation ${name} not flagged`);
  }
  if (bad.length) { for (const b of bad) console.error("FAIL " + b); process.exit(1); }
  console.log(`SHIP BUDGET CONTROLS clean=pass flagged=${n}/${Object.keys(M).length}`);
  process.exit(0);
}
if (clean.fails.length) { for (const x of clean.fails) console.error("FAIL " + x); process.exit(1); }
console.log(line(clean.facts));
