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
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { decide, fightControls, PILOT_CASES, QUESTIONS } from "./decide.mjs";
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
