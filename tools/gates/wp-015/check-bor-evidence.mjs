#!/usr/bin/env node
// WP-015: decides the windowless bor steps and the session runs from their evidence files
// (tests/gates/WP-015/evidence/, written by tests/gates/WP-015/bor/wp015_runs.py).
//   --inspect      inspect.txt EXIT=0 with INSPECT OK; inspect.json lists both ships, each with a winner whose version
//                  (the tool writes them under "winnerVersion", and "base") has components and blueprint cells; the
//                  landing marker resolved in Starfield.esm from the plan's sized list (b23: there is no furniture
//                  named ShipLandingMarker); travel/landing candidates  -> INSPECT EVIDENCE OK ... marker=<EditorID>
//   --build-ships  build-ships.txt EXIT=0 with BUILD SHIPS OK; the report's plugin hashes equal proto/plugins.sha256;
//                  both ships copied into A and B, each with its own blueprint cells (b23: childless copies of the
//                  cell records, the WP-016 design PROVEN on bor b22): in the written file the ship links exactly its
//                  cell copies, each one our own record with no refs, navmeshes or snap links, IDs inside the
//                  plugin's range, no unresolved cell link; no FormList entry unresolved; IDs used inside each range;
//                  b24: pilot variants only in A, the vanilla-pilot variant flying the vanilla pilot, a copy its captain;
//                  b26: plugin C (fullCellVariants) checked by checkFullCell: dev-only, own block 002000-00FFFF, cells
//                  variants flown by their vanilla pilots, their written cells keeping children (full: both, exterior:
//                  the exterior only)
//                  b27 (D235): the copies of A and B are the plan's ships for that plugin, each with the plan's cells mode
//                  (cellsDefault full; childless only where the plan names it); a full copy's written cells all hold
//                  refs, no template location was cleared (externalByType has no Location), its records lie in its own
//                  range (the plan's shipRanges entry, else the plugin's range) and its IDs fit that range
//                                                                                        -> SHIPS BUILD EVIDENCE OK
//   --controls     positive controls of --inspect and --build-ships on the good fixture tree (it must pass) and on
//                  one-field mutations of it, each of which must be flagged
//                  -> EVIDENCE CONTROLS clean=pass inspect=<flagged>/<n> build=<flagged>/<n>
//   --build-proto  build-proto.txt EXIT=0 with BUILD OK and VERIFY OK; the hash recorded -> PROTO BUILD EVIDENCE OK
//   --compile      compile.json exit 0, a .pex hash, release_flag false, no -release/-final  -> COMPILE EVIDENCE OK
//   --deploy       deploy.json holds the three plugins with the recorded hashes and the compiled .pex
//                                                                                        -> DEPLOY EVIDENCE OK
//   --sessions <program>   every session of the program ran to its DONE line and quit by itself (exit.txt
//                  EXIT_REASON=SELF), each later one started from the save the one before named -> SESSIONS OK <program>
//   --sizes        sizes.json holds blocks 1-5 of soak and control (three saves each)   -> SIZES RECORDED
//   --evidence-dir <dir>  read another tree (the fixtures, for the positive controls); --must-flag inverts.
import fs from "node:fs";
import path from "node:path";
import { EVIDENCE, REPO, WP, USER_LOG, SHIPS_PLAN, opt, readJson, readSessions } from "./lib.mjs";

const argv = process.argv.slice(2);
const dir = path.resolve(REPO, opt(argv, "--evidence-dir", EVIDENCE));
const hashFile = path.resolve(REPO, opt(argv, "--hashes", path.join(WP, "proto", "plugins.sha256")));
const fails = [];
const read = (f) => { const p = path.join(dir, f); if (!fs.existsSync(p)) { fails.push(`missing ${f}`); return ""; } return fs.readFileSync(p, "utf8"); };
const json = (f) => { const t = read(f); try { return t ? JSON.parse(t) : {}; } catch { fails.push(`${f} is not JSON`); return {}; } };
const hashes = () => {
  if (!fs.existsSync(hashFile)) return {};
  return Object.fromEntries(fs.readFileSync(hashFile, "utf8").split(/\r?\n/).filter(Boolean).map((l) => l.split(/\s+/)).map(([h, n]) => [n, h]));
};
const PROGRAM_SESSIONS = { ships: 1, dock: 1, guard: 2, soak: 5, control: 5, g60: 20, g61: 1, hail: 1, long: 1 };
const RANGES = { A: [0x1100, 0x117f], B: [0x1180, 0x11ef], C: [0x2000, 0xffff] };
const PLAN = readJson(SHIPS_PLAN);
// b27: what the plan wants in plugin <label>: {key: cells mode} of its non-variant ships, and each ship's ID range
export function planned(label, plan = PLAN) {
  const want = {};
  for (const s of plan.ships || []) if (!s.variant && (s.plugins || []).includes(label)) want[s.key] = s.cells || plan.cellsDefault || "childless";
  const pl = (plan.plugins || {})[label] || {};
  const range = (key) => { const r = (pl.shipRanges || {})[key] || [pl.first, pl.last]; return r.map((x) => parseInt(x, 16)); };
  return { want, range };
}
let token = "";

// inspect.json as the ship tool writes it (Inspector.Inspect): per ship {key, source, versions, winner, base,
// winnerVersion}, where base/winnerVersion = {heldBy, editorId, components, linkedCells, ...}; resolved.landingMarker =
// {editorId, formKey, master, candidates: [{editorId, metres, formKey}], footprintMetres, rule}.
export function checkInspect(t, j) {
  const f = [];
  if (!/^EXIT=0\s*$/m.test(t) || !/INSPECT OK/.test(t)) f.push("inspect did not end INSPECT OK with exit 0");
  const ships = j.ships || [];
  for (const k of ["camulus", "cutter"]) {
    const s = ships.find((x) => x.key === k);
    if (!s) { f.push(`inspect.json lacks ship ${k}`); continue; }
    const w = s.winnerVersion || {};
    if (!s.winner) f.push(`ship ${k}: no winner`);
    if (!(w.components || []).length) f.push(`ship ${k}: the winning version (winnerVersion) has no components`);
    if (!(w.linkedCells || []).length) f.push(`ship ${k}: the winning version links no blueprint cell`);
  }
  const lm = (j.resolved || {}).landingMarker || {};
  const cands = lm.candidates || [];
  if (!lm.formKey || !/:Starfield\.esm$/i.test(lm.formKey)) f.push(`landing marker not resolved in Starfield.esm (${lm.editorId || "none"})`);
  else if (!cands.some((c) => c.editorId === lm.editorId && c.formKey === lm.formKey)) f.push(`landing marker ${lm.editorId} is not one of the plan's candidates`);
  if (!(j.travel || []).length) f.push("no travel candidates");
  if (!(j.landing || []).length) f.push("no landing candidates");
  return { fails: f, token: `INSPECT EVIDENCE OK ships=${ships.length} travel=${(j.travel || []).length} landing=${(j.landing || []).length} marker=${lm.editorId || "none"}` };
}

const idOf = (fk) => parseInt(String(fk || "").split(":")[0], 16);
const ownKey = (fk, file) => String(fk || "").toLowerCase().endsWith(":" + String(file).toLowerCase());

export function checkBuildShips(t, j, h) {
  const f = [];
  if (!/^EXIT=0\s*$/m.test(t) || !/BUILD SHIPS OK/.test(t)) f.push("build-ships did not end BUILD SHIPS OK with exit 0");
  for (const p of j.plugins || []) {
    if (!/^[0-9a-f]{64}$/.test(p.sha256 || "") || h[p.file] !== p.sha256) f.push(`${p.file}: hash ${p.sha256} differs from the recorded ${h[p.file]}`);
    if (p.label === "C") { f.push(...checkFullCell(p)); continue; }
    const plan = planned(p.label);
    const keys = (p.copies || []).filter((c) => !c.variant).map((c) => c.key).sort().join(",");
    const wantKeys = Object.keys(plan.want).sort().join(",");
    if (keys !== wantKeys) f.push(`${p.file}: copies ${keys}, want ${wantKeys} (ships.plan.json)`);
    // b24: dev-only pilot variants (ships.plan.json pilotVariants) only in plugin A; the vanilla-pilot variant flies the
    // vanilla pilot (no captain copy, the pilot link not one of our records) - the same NPC our Camulus captain copies;
    // a normal copy flies its captain
    const cam = (p.copies || []).find((c) => c.key === "camulus" && !c.variant);
    for (const c of p.copies || []) {
      if (c.variant && (p.label !== "A" || c.variant !== "pilot")) f.push(`${p.file}: variant ${c.key} (${c.variant}) outside its plugin (pilot variants only in A, cell variants only in C)`);
      if (c.variant === "pilot" && (c.captain || !c.pilot || ownKey(c.pilot, p.file) || (cam && cam.captainSource && c.pilot !== cam.captainSource)))
        f.push(`${p.file}: variant ${c.key} flies ${c.pilot || "nobody"} (captain ${c.captain || "none"}), want the vanilla pilot ${cam ? cam.captainSource : "?"}`);
      if (!c.variant && c.pilot !== undefined && c.pilot !== c.captain) f.push(`${p.file}: copy ${c.key} flies ${c.pilot}, not its captain ${c.captain}`);
    }
    if ((p.unresolved || []).length) f.push(`${p.file}: unresolved FormList entries ${p.unresolved.join(",")}`);
    // a copied ship whose blueprint-cell links are dropped or left unresolved makes PlaceShipAtMe never return (bor b22,
    // WP-016 try 4). Every copy links only its own cell copies, present in the file, inside the copy's range. b27: the
    // cells keep their children unless the plan names the copy childless.
    for (const c of p.copies || []) {
      const cells = c.cells || [], links = c.shipCellLinks || [];
      const mode = c.variant ? "childless" : plan.want[c.key];
      const [lo, hi] = plan.range(c.variant ? "(variant)" : c.key);
      if (!cells.length || (c.unresolvedCellLinks || []).length)
        f.push(`${p.file}: copy ${c.key} has ${cells.length} blueprint cells and ${(c.unresolvedCellLinks || []).length} unresolved cell links (the spawn would never return)`);
      if (mode && c.cellChildren !== mode) f.push(`${p.file}: copy ${c.key} cells=${c.cellChildren}, the plan wants ${mode}`);
      for (const x of [...cells.map((y) => y.copy), c.ship, ...(c.locationsCopied || []).map((y) => y.copy)]) {
        if (!ownKey(x, p.file) || !(idOf(x) >= lo && idOf(x) <= hi)) f.push(`${p.file}: copy ${c.key} record ${x} is not our own record inside ${lo.toString(16)}-${hi.toString(16)}`);
      }
      if (!(c.idsUsed > 0 && lo + c.idsUsed - 1 <= hi)) f.push(`${p.file}: copy ${c.key} took ${c.idsUsed} IDs, its range ${lo.toString(16)}-${hi.toString(16)} holds ${hi - lo + 1}`);
      if (mode === "full") {
        if (!((c.refs || 0) > 0)) f.push(`${p.file}: copy ${c.key} copied ${c.refs} refs (want its cells' children)`);
        if ((c.externalByType || {}).Location) f.push(`${p.file}: copy ${c.key} cleared ${c.externalByType.Location} location links (want the template locations copied)`);
      } else if ((c.refs || 0) + (c.navmeshes || 0) + (c.snapLinks || 0) !== 0) f.push(`${p.file}: copy ${c.key} copied ${c.refs} refs, ${c.navmeshes} navmeshes, ${c.snapLinks} snap links (want childless cells)`);
      if (!links.length) f.push(`${p.file}: copy ${c.key}: the written ship links no blueprint cell`);
      for (const l of links) {
        if (!l.own || !l.inFile || !ownKey(l.formKey, p.file)) f.push(`${p.file}: copy ${c.key} links ${l.formKey}, not a cell of this file`);
        else if (mode === "full" && !(l.refs > 0)) f.push(`${p.file}: copy ${c.key} cell ${l.formKey} holds no refs in the file (want its children)`);
        else if (mode !== "full" && (l.refs !== 0 || l.navmeshes !== 0 || l.snapLinks !== 0)) f.push(`${p.file}: copy ${c.key} cell ${l.formKey} holds ${l.refs} refs, ${l.navmeshes} navmeshes, ${l.snapLinks} snap links (want none)`);
      }
      const a = links.map((l) => String(l.formKey).toLowerCase()).sort().join(","), b = cells.map((x) => String(x.copy).toLowerCase()).sort().join(",");
      if (links.length && a !== b) f.push(`${p.file}: copy ${c.key} links ${a}, its cell copies are ${b}`);
    }
  }
  // b26: plugin C (the dev-only full-cell copies) only with ships.plan.json fullCellVariants: 2 or 3 plugins
  const labels = (j.plugins || []).map((p) => p.label).join(",");
  if (labels !== "A,B" && labels !== "A,B,C") f.push(`report has plugins ${labels || "none"}, want A,B (and C with fullCellVariants)`);
  return { fails: f, token: `SHIPS BUILD EVIDENCE OK plugins=${(j.plugins || []).length} masters=${[...new Set((j.plugins || []).flatMap((p) => p.masters || []))].join("+")}` };
}

// b26: plugin C, the dev-only full-cell copies: a dev-only plain medium master in its own block 002000-00FFFF; every copy
// is a "cells" variant flown by its vanilla pilot (no captain copy); it links its own two cell copies, in the file; a full
// copy's cells both keep children (refs > 0, the interior its navmesh), an exterior-only copy keeps them only in the
// exterior cell; no stale link; IDs inside the block.
export function checkFullCell(p) {
  const f = [];
  const [lo, hi] = RANGES.C;
  if (!p.devOnly) f.push(`${p.file}: plugin C is not marked devOnly`);
  if (p.blueprint) f.push(`${p.file}: plugin C has the blueprint bit`);
  if ((p.staleLinks || []).length) f.push(`${p.file}: stale links ${p.staleLinks.slice(0, 3).join(", ")}`);
  if ((p.unresolved || []).length) f.push(`${p.file}: unresolved FormList entries ${p.unresolved.join(",")}`);
  if (!(p.idsUsed > 0 && lo + p.idsUsed - 1 <= hi)) f.push(`${p.file}: ${p.idsUsed} IDs do not fit ${lo.toString(16)}-${hi.toString(16)}`);
  if (!(p.copies || []).length) f.push(`${p.file}: no full-cell copies`);
  for (const c of p.copies || []) {
    if (c.variant !== "cells") f.push(`${p.file}: copy ${c.key} is not a cells variant`);
    if (c.captain || !c.pilot || ownKey(c.pilot, p.file)) f.push(`${p.file}: copy ${c.key} flies ${c.pilot || "nobody"} (captain ${c.captain || "none"}), want its vanilla pilot`);
    const links = c.shipCellLinks || [], cells = c.cells || [];
    if (links.length !== 2 || cells.length !== 2 || (c.unresolvedCellLinks || []).length) f.push(`${p.file}: copy ${c.key} links ${links.length} cells (${cells.length} copied, ${(c.unresolvedCellLinks || []).length} unresolved), want 2`);
    for (const x of cells) if (!ownKey(x.copy, p.file) || !(idOf(x.copy) >= lo && idOf(x.copy) <= hi)) f.push(`${p.file}: copy ${c.key} cell ${x.copy} is not our own record inside the block`);
    const kind = (l) => (cells.find((x) => String(x.copy).toLowerCase() === String(l.formKey).toLowerCase()) || {}).kind;
    for (const l of links) {
      if (!l.own || !l.inFile || !ownKey(l.formKey, p.file)) { f.push(`${p.file}: copy ${c.key} links ${l.formKey}, not a cell of this file`); continue; }
      const want = c.cellChildren === "full" || (c.cellChildren === "exterior" && kind(l) === "Exterior");
      if (want && !(l.refs > 0)) f.push(`${p.file}: copy ${c.key} cell ${l.formKey} (${kind(l)}) holds no refs in the file (want its children, cells=${c.cellChildren})`);
      if (!want && (l.refs || l.navmeshes || l.snapLinks)) f.push(`${p.file}: copy ${c.key} cell ${l.formKey} (${kind(l)}) holds children (want none, cells=${c.cellChildren})`);
    }
    if (!["full", "exterior"].includes(c.cellChildren)) f.push(`${p.file}: copy ${c.key} cells=${c.cellChildren}, want full or exterior`);
  }
  return f;
}

if (argv.includes("--controls")) {
  // the good fixture tree must pass; each one-field mutation must be flagged
  const good = path.join(REPO, "tests", "gates", "WP-015", "fixtures", "good");
  const rd = (f) => fs.readFileSync(path.join(good, f), "utf8");
  const gh = Object.fromEntries(rd("plugins.sha256").split(/\r?\n/).filter(Boolean).map((l) => l.split(/\s+/)).map(([x, n]) => [n, x]));
  const it = rd("inspect.txt"), ij = JSON.parse(rd("inspect.json")), bt = rd("build-ships.txt"), bj = JSON.parse(rd("build-ships.json"));
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const bad = [];
  const ci = checkInspect(it, ij), cb = checkBuildShips(bt, bj, gh);
  if (ci.fails.length || cb.fails.length) bad.push("the good tree is flagged: " + [...ci.fails, ...cb.fails].join("; "));
  const im = {
    "components-top-level-only": (j) => { for (const s of j.ships) { s.components = s.winnerVersion.components; delete s.winnerVersion.components; } },
    "marker-unresolved": (j) => { j.resolved.landingMarker.formKey = null; },
    "no-landing-sites": (j) => { j.landing = []; },
  };
  const bm = {
    "no-cells": (j) => { j.plugins[0].copies[0].cells = []; },
    "cell-with-children": (j) => { j.plugins[0].copies.find((c) => c.key === "cutterChildless").shipCellLinks[0].refs = 891; },
    "ship-links-vanilla-cell": (j) => { const l = j.plugins[1].copies[0].shipCellLinks[1]; l.formKey = "0426CDF7:BlueprintShips-Starfield.esm"; l.own = false; },
    "cell-outside-range": (j) => { j.plugins[1].copies[1].cells[0].copy = "001100:BlueprintShips-SkTr_Proto_WP015.esm"; },
    "ids-over-slot": (j) => { j.plugins[0].copies.find((c) => c.key === "cutter").idsUsed = 2100; },
    // b27: full copies by default
    "default-copy-childless": (j) => { const c = j.plugins[0].copies.find((x) => x.key === "cutter"); c.cellChildren = "childless"; },
    "full-cell-empty-in-file": (j) => { j.plugins[0].copies.find((c) => c.key === "camulus").shipCellLinks[1].refs = 0; },
    "location-cleared": (j) => { j.plugins[1].copies.find((c) => c.key === "cutter").externalByType = { Layer: 59, Location: 2 }; },
    "childless-copy-in-B": (j) => { j.plugins[1].copies.push(clone(j.plugins[0].copies.find((c) => c.key === "cutterChildless"))); },
    "variant-flies-our-captain": (j) => { const v = j.plugins[0].copies.find((c) => c.variant); v.pilot = j.plugins[0].copies[0].captain; },
    "variant-in-B": (j) => { j.plugins[1].copies.push(clone(j.plugins[0].copies.find((c) => c.variant))); },
    // b26: plugin C's full-cell copies
    "fullcell-childless-in-file": (j) => { const c = j.plugins[2].copies.find((x) => x.cellChildren === "full"); for (const l of c.shipCellLinks) l.refs = 0; },
    "fullcell-variant-in-A": (j) => { j.plugins[0].copies.push(clone(j.plugins[2].copies[0])); },
    "fullcell-own-captain": (j) => { const c = j.plugins[2].copies[1]; c.captain = "002100:SkTr_Proto_WP015_FullCell.esm"; c.pilot = c.captain; },
  };
  let fi = 0, fb = 0;
  for (const [n, m] of Object.entries(im)) { const j = clone(ij); m(j); const r = checkInspect(it, j); if (r.fails.length) fi++; else bad.push(`inspect mutation ${n} not flagged`); }
  for (const [n, m] of Object.entries(bm)) { const j = clone(bj); m(j); const r = checkBuildShips(bt, j, gh); if (r.fails.length) fb++; else bad.push(`build mutation ${n} not flagged`); }
  if (bad.length) { for (const b of bad) console.error("FAIL " + b); process.exit(1); }
  console.log(`EVIDENCE CONTROLS clean=pass inspect=${fi}/${Object.keys(im).length} build=${fb}/${Object.keys(bm).length}`);
  process.exit(0);
} else if (argv.includes("--inspect")) {
  const r = checkInspect(read("inspect.txt"), json("inspect.json"));
  fails.push(...r.fails);
  token = r.token;
} else if (argv.includes("--build-ships")) {
  const r = checkBuildShips(read("build-ships.txt"), json("build-ships.json"), hashes());
  fails.push(...r.fails);
  token = r.token;
} else if (argv.includes("--build-proto")) {
  const t = read("build-proto.txt"), h = hashes();
  if (!/^EXIT=0\s*$/m.test(t) || !/^BUILD OK\b/m.test(t) || !/VERIFY OK/.test(t)) fails.push("build-proto.txt lacks EXIT=0, BUILD OK or VERIFY OK");
  if (!/^[0-9a-f]{64}$/.test(h["SkTr_Proto_WP015.esm"] || "")) fails.push("no recorded hash of SkTr_Proto_WP015.esm");
  token = "PROTO BUILD EVIDENCE OK";
} else if (argv.includes("--compile")) {
  const c = json("compile.json"), t = read("compile.txt");
  if (c.exit !== 0) fails.push(`compile exit ${c.exit}`);
  if (!/^[0-9a-f]{64}$/.test(c.pex || "")) fails.push("no .pex hash");
  if (c.release_flag !== false || /-release\b|-final\b/i.test(t.split("\n")[0] || "")) fails.push("compiled with -release or -final");
  token = "COMPILE EVIDENCE OK";
} else if (argv.includes("--deploy")) {
  const d = json("deploy.json"), c = json("compile.json"), h = hashes();
  const files = d.files || {};
  for (const f of ["SkTr_Proto_WP015.esm", "SkTr_Proto_WP015_Ships.esm", "BlueprintShips-SkTr_Proto_WP015.esm"])
    if (!files[f] || files[f] !== h[f]) fails.push(`deployed ${f} hash differs from the recorded build`);
  // b26: the dev-only full-cell plugin, when it was deployed, must be the recorded build too
  if (files["SkTr_Proto_WP015_FullCell.esm"] && files["SkTr_Proto_WP015_FullCell.esm"] !== h["SkTr_Proto_WP015_FullCell.esm"]) fails.push("deployed SkTr_Proto_WP015_FullCell.esm hash differs from the recorded build");
  if (!c.pex || files["Scripts/SkTr_Proto015_Harness.pex"] !== c.pex) fails.push("deployed .pex hash differs from the compiled one");
  token = "DEPLOY EVIDENCE OK";
} else if (opt(argv, "--sessions")) {
  const program = opt(argv, "--sessions");
  const want = PROGRAM_SESSIONS[program];
  if (!want) { console.error(`FAIL unknown program ${program}`); process.exit(2); }
  const ss = readSessions(path.join(dir, program));
  if (ss.length !== want) fails.push(`${program}: ${ss.length}/${want} sessions`);
  let prevNext = null;
  for (const s of ss) {
    const ex = path.join(path.dirname(s.path), "exit.txt");
    const exit = fs.existsSync(ex) ? fs.readFileSync(ex, "utf8") : "";
    if (!s.log) { fails.push(`${program}/${s.name}: no ${USER_LOG}`); continue; }
    const done = s.log.done.find((d) => d.program === program);
    if (!done) fails.push(`${program}/${s.name}: no DONE line`);
    if (!/^EXIT_REASON=SELF\s*$/m.test(exit)) fails.push(`${program}/${s.name}: ${(/EXIT_REASON=\S*/.exec(exit) || ["no exit.txt"])[0]}`);
    const sj = path.join(path.dirname(s.path), "session.json");
    const sess = fs.existsSync(sj) ? JSON.parse(fs.readFileSync(sj, "utf8")) : {};
    if (prevNext && sess.bat !== `load ${prevNext}`) fails.push(`${program}/${s.name}: started with "${sess.bat}", want "load ${prevNext}"`);
    prevNext = done && done.next !== "end" ? done.next : null;
  }
  token = `SESSIONS OK ${program} sessions=${ss.length}`;
} else if (argv.includes("--sizes")) {
  const j = json("sizes.json");
  for (const p of ["soak", "control"]) for (const b of [1, 2, 3, 4, 5]) {
    const row = j[p] && j[p][`b${b}`];
    if (!row || (row.sizes || []).length !== 3 || !(row.median > 0)) fails.push(`sizes.json lacks ${p} block ${b}`);
  }
  token = "SIZES RECORDED soak=5 control=5";
} else { console.error("FAIL: --controls | --inspect | --build-ships | --build-proto | --compile | --deploy | --sessions <program> | --sizes"); process.exit(2); }

if (argv.includes("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: nothing flagged"); process.exit(1); }
  for (const f of fails) console.log("FLAGGED " + f);
  console.log(`EVIDENCE CONTROL FLAGGED findings=${fails.length}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(token);
