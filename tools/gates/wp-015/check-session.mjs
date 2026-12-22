#!/usr/bin/env node
// WP-015: decides one question from an evidence tree (tools/gates/wp-015/decide.mjs has the rules).
//   node tools/gates/wp-015/check-session.mjs --question <q> [--dir <evidence tree>] [--expect Yes|No|Partial|none]
//     prints ANSWER <q> <Yes|No|Partial> branch=<...> and the facts; exit 1 when the evidence is incomplete
//     (no answer) or, with --expect, when the answer differs.
//   node tools/gates/wp-015/check-session.mjs --self-test
//     runs every decider on the committed fixture trees (tests/gates/WP-015/fixtures/): good must give Yes, bad must
//     give No, incomplete must give no answer, for every question; this is the positive control of each decider.
//     Prints DECIDERS OK questions=<n> good=Yes bad=No incomplete=none
//   node tools/gates/wp-015/check-session.mjs --fight-controls
//     b24: the ships session's fight controls (decide.mjs fightControls) on tests/gates/WP-015/fixtures/pilot/<case>:
//     each case gives its verdict (PILOT_CASES), tokens read without regard to case -> FIGHT CONTROLS OK cases=6 ...
//   node tools/gates/wp-015/check-session.mjs --full-cell-controls
//     b26: the full-cell controls (decide.mjs fullCellControls) on tests/gates/WP-015/fixtures/fullcell/<case>: each case
//     gives its verdict (FULL_CELL_CASES); combat=yes with no damage is not damage -> FULL CELL CONTROLS OK cases=6 ...
//   node tools/gates/wp-015/check-session.mjs --board-controls
//     b27: the boarding check (decide.mjs board) on tests/gates/WP-015/fixtures/board/<case>: each case gives its answer
//     (BOARD_CASES): the full copy like the vanilla Razorleaf Yes, the full copy without door and seat No, a failed
//     negative or positive control Partial, the folded log Yes, a control that did not run no answer
//     -> BOARD CONTROLS OK cases=6 same=Yes differs=No neg_boards=Partial pos_fails=Partial folded=Yes not_run=none
//   node tools/gates/wp-015/check-session.mjs --g04-controls
//     b26: g04 on copies of the good tree: unchanged Yes; the copies in combat with 0 damage (b23-b25) not Yes; the pilot
//     variant's deliberate vanilla-pilot stale link in plugin A still Yes (allow-list); any other stale link not Yes
//     (plugin A's clean-file test: allowed -> clean, another stale link or the pilot link on a normal copy -> not clean)
//     -> G04 CONTROLS OK damage=Yes combat_only=No allowed_stale=clean unexpected_stale=not_clean captain_stale=not_clean
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { board, BOARD_CASES, decide, fightControls, fullCellControls, FULL_CELL_CASES, PILOT_CASES, QUESTIONS } from "./decide.mjs";
import { EVIDENCE, FIXTURES, REPO, opt } from "./lib.mjs";

const argv = process.argv.slice(2);
const show = (r) => `ANSWER ${r.question} ${r.answer ?? "none"} branch=${r.branch || "-"}`;

if (argv.includes("--fight-controls")) {
  // b24: the fight controls read on the committed pilot cases: each case gives its verdict; the folded case (the game's
  // case folding) must equal the plain one, and the wrong-pilot and wrong-token cases (controls) must not reach a verdict
  const fails = [];
  for (const [c, want] of Object.entries(PILOT_CASES)) {
    const r = fightControls(path.join(FIXTURES, "pilot", c));
    console.log(`${c.padEnd(12)} verdict=${r.verdict}`);
    if (r.verdict !== want) fails.push(`${c}: verdict ${r.verdict}, want ${want}`);
  }
  if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
  console.log(`FIGHT CONTROLS OK cases=${Object.keys(PILOT_CASES).length} captain=captain ship=ship_record folded=captain controls=not_run`);
  process.exit(0);
}

if (argv.includes("--full-cell-controls")) {
  const fails = [];
  for (const [c, want] of Object.entries(FULL_CELL_CASES)) {
    const r = fullCellControls(path.join(FIXTURES, "fullcell", c));
    console.log(`${c.padEnd(12)} verdict=${r.verdict} camulus=${r.bases.camulus} cutter=${r.bases.cutter} exterior=${r.exterior}`);
    if (r.verdict !== want) fails.push(`${c}: verdict ${r.verdict}, want ${want}`);
  }
  const ext = fullCellControls(path.join(FIXTURES, "fullcell", "cells")).exterior, ext0 = fullCellControls(path.join(FIXTURES, "fullcell", "not_cells")).exterior;
  if (ext !== "hurts" || ext0 !== "no_damage") fails.push(`exterior: cells case ${ext} (want hurts), not_cells case ${ext0} (want no_damage)`);
  if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
  console.log(`FULL CELL CONTROLS OK cases=${Object.keys(FULL_CELL_CASES).length} cells=cells not_cells=not_cells combat_only=not_cells folded=cells controls=not_run exterior=${ext}/${ext0}`);
  process.exit(0);
}

if (argv.includes("--board-controls")) {
  const fails = [];
  const got = {};
  for (const [c, want] of Object.entries(BOARD_CASES)) {
    const r = board(path.join(FIXTURES, "board", c));
    got[c] = r.answer ?? "none";
    console.log(`${c.padEnd(11)} ANSWER board ${r.answer ?? "none"} differs=${(r.facts.differs || []).join(",") || "-"} missing=${r.missing.join(";") || "-"}`);
    if (r.answer !== want) fails.push(`${c}: answer ${r.answer}, want ${want}`);
    if (want === null && !r.missing.length) fails.push(`${c}: no answer but nothing named missing`);
  }
  if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
  console.log(`BOARD CONTROLS OK cases=${Object.keys(BOARD_CASES).length} ${Object.entries(got).map(([k, v]) => `${k}=${v}`).join(" ")}`);
  process.exit(0);
}

if (argv.includes("--g04-controls")) {
  // copies of the good tree, each with one change; g04 read fresh on each
  const fails = [];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wp015-g04-"));
  const copy = (from, to) => { fs.mkdirSync(to, { recursive: true }); for (const e of fs.readdirSync(from, { withFileTypes: true })) { const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) copy(a, b); else fs.copyFileSync(a, b); } };
  const variant = (name, edit) => { const d = path.join(tmp, name); copy(path.join(FIXTURES, "good"), d); edit(d); return decide("g04", d); };
  const editLog = (d, f) => { const p = path.join(d, "ships", "session-1", "SkTr_Harness015.user.log"); fs.writeFileSync(p, f(fs.readFileSync(p, "utf8"))); };
  const editBuild = (d, f) => { const p = path.join(d, "build-ships.json"); const j = JSON.parse(fs.readFileSync(p, "utf8")); f(j); fs.writeFileSync(p, JSON.stringify(j)); };
  const base = decide("g04", path.join(FIXTURES, "good"));
  // bor b23-b25: in combat for the whole fight, the target's hull never dropped
  const combatOnly = variant("combat_only", (d) => editLog(d, (t) => t.replace(/(\|fight\|tag=copy_[ab] [^\n]*?)target_hull_end=[0-9.]+/g, "$1target_hull_end=900.000000")));
  const sameText = fs.readFileSync(path.join(tmp, "combat_only", "ships", "session-1", "SkTr_Harness015.user.log"), "utf8");
  if (!/tag=copy_a ran=yes seconds=\S+ combat=yes target_hull_start=900\.000000 target_hull_end=900\.000000/.test(sameText)) fails.push("combat_only: the log edit did not take (stale control)");
  // the pilot variant's own stale link (bor b25: 00110B -> 054512) is allowed; a stale link to a vanilla cell is not
  const pilotLink = (j) => { const a = j.plugins.find((p) => p.label === "A"); const v = a.copies.find((c) => c.variant === "pilot"); return [a, `${v.ship} -> ${v.pilot}`]; };
  const allowed = variant("allowed_stale", (d) => editBuild(d, (j) => { const [a, l] = pilotLink(j); a.staleLinks = [l]; }));
  const unexpected = variant("unexpected_stale", (d) => editBuild(d, (j) => { const [a, l] = pilotLink(j); a.staleLinks = [l, `${a.copies[0].ship} -> 0426CDF7:BlueprintShips-Starfield.esm`]; }));
  const captainStale = variant("captain_stale", (d) => editBuild(d, (j) => { const [a] = pilotLink(j); a.staleLinks = [`${a.copies[0].ship} -> ${a.copies.find((c) => c.variant === "pilot").pilot}`]; }));
  fs.rmSync(tmp, { recursive: true, force: true });
  const show2 = (n, r) => console.log(`${n.padEnd(17)} ANSWER g04 ${r.answer} a_clean=${r.facts.copy_a ? r.facts.copy_a.cleanFile : "?"} branch=${r.branch}`);
  show2("good", base); show2("combat_only", combatOnly); show2("allowed_stale", allowed); show2("unexpected_stale", unexpected); show2("captain_stale", captainStale);
  if (base.answer !== "Yes") fails.push(`good tree: g04 ${base.answer}, want Yes`);
  if (combatOnly.answer === "Yes" || combatOnly.facts.copy_a.fights) fails.push(`combat_only: g04 ${combatOnly.answer}, fights=${combatOnly.facts.copy_a.fights} (combat without damage must not count)`);
  if (allowed.answer !== "Yes" || allowed.facts.copy_a.plugin.staleAllowed !== 1) fails.push(`allowed_stale: g04 ${allowed.answer} staleAllowed=${allowed.facts.copy_a.plugin.staleAllowed}, want Yes and 1`);
  // plugin A's clean-file test (B, clean, may still carry the answer)
  if (allowed.facts.copy_a.cleanFile !== true) fails.push("allowed_stale: plugin A is not clean");
  if (unexpected.facts.copy_a.cleanFile !== false || unexpected.facts.copy_a.plugin.stale !== 1) fails.push(`unexpected_stale: plugin A clean=${unexpected.facts.copy_a.cleanFile} stale=${unexpected.facts.copy_a.plugin.stale}, want false and 1`);
  if (captainStale.facts.copy_a.cleanFile !== false) fails.push("captain_stale: the vanilla pilot link on our normal copy (not the variant) is allowed");
  if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
  console.log(`G04 CONTROLS OK damage=Yes combat_only=${combatOnly.answer} allowed_stale=clean unexpected_stale=not_clean captain_stale=not_clean`);
  process.exit(0);
}

if (argv.includes("--self-test")) {
  const fails = [];
  const want = { good: "Yes", bad: "No", incomplete: null };
  for (const [tree, w] of Object.entries(want)) {
    for (const q of QUESTIONS) {
      let r;
      try { r = decide(q, path.join(FIXTURES, tree)); } catch (e) { fails.push(`${tree}/${q}: ${e.message}`); continue; }
      const ww = tree === "bad" && q === "probe" ? "Partial" : w;
      if (r.answer !== ww) fails.push(`${tree}/${q}: answer ${r.answer} (want ${ww}) ${r.branch} missing=${r.missing.join(";")}`);
      if (w === null && !r.missing.length) fails.push(`${tree}/${q}: no answer but nothing named missing`);
      console.log(`${tree.padEnd(10)} ${show(r)}`);
    }
  }
  // bor b22: the game logs a literal in the case it first met anywhere in the Papyrus VM ("ref" as "Ref"). A copy of the
  // good tree with every topic upper-cased and every word value capitalised must still give Yes everywhere; the same
  // copy with one genuinely wrong token (the g20 release tag G2O) must not give Yes for g20 (the control).
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wp015-fold-"));
  const fold = (t) => t.split("\n").map((l) => (/SKTR\|/.test(l) ? l.replace(/(SKTR\|H015\|)(\w+)/, (m, a, b) => a + b.toUpperCase())
    .replace(/=([a-z][a-z0-9_]*)(?=\s|$)/g, (m, v) => "=" + v[0].toUpperCase() + v.slice(1)) : l)).join("\n");
  const copy = (from, to, f) => { fs.mkdirSync(to, { recursive: true }); for (const e of fs.readdirSync(from, { withFileTypes: true })) { const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) { fs.mkdirSync(b, { recursive: true }); copy(a, b, f); } else fs.writeFileSync(b, e.name.endsWith(".user.log") ? f(fs.readFileSync(a, "utf8")) : fs.readFileSync(a)); } };
  const folded = path.join(tmp, "folded"), wrong = path.join(tmp, "wrong");
  copy(path.join(FIXTURES, "good"), folded, fold);
  copy(path.join(FIXTURES, "good"), wrong, (t) => fold(t).replace("|RELEASE|tag=G20 ", "|RELEASE|tag=G2O "));
  const foldedText = fs.readFileSync(path.join(folded, "dock", "session-1", "SkTr_Harness015.user.log"), "utf8");
  if (!/\|DOCK\|tag=G20 result1=Yes/.test(foldedText)) fails.push("casefold: the folded dock log is not folded");
  for (const q of QUESTIONS) { const r = decide(q, folded); if (r.answer !== "Yes") fails.push(`casefold/${q}: answer ${r.answer} ${r.branch}`); }
  const w = decide("g20", wrong);
  if (w.answer === "Yes") fails.push("casefold wrong token: g20 still Yes with release tag G2O");
  console.log(`casefold   ANSWER g20 ${w.answer} (wrong token G2O)`);
  fs.rmSync(tmp, { recursive: true, force: true });
  if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
  console.log(`DECIDERS OK questions=${QUESTIONS.length} good=Yes bad=No(probe:Partial) incomplete=none casefold=Yes wrongtoken=${w.answer}`);
  process.exit(0);
}

const q = opt(argv, "--question");
if (!q) { console.error("FAIL: --question <" + QUESTIONS.join("|") + "> or --self-test"); process.exit(2); }
const dir = path.resolve(REPO, opt(argv, "--dir", EVIDENCE));
const r = decide(q, dir);
console.log(JSON.stringify({ facts: r.facts, notes: r.notes, missing: r.missing }, null, 1));
console.log(show(r));
if (r.answer === null) { console.error(`FAIL ${q}: evidence incomplete: ${r.missing.join("; ")}`); process.exit(1); }
const expect = opt(argv, "--expect");
if (expect && (expect === "none" ? r.answer !== null : r.answer !== expect)) { console.error(`FAIL ${q}: answer ${r.answer}, expected ${expect}`); process.exit(1); }
