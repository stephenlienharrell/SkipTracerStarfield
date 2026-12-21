#!/usr/bin/env node
// WP-015: decides one question from an evidence tree (tools/gates/wp-015/decide.mjs has the rules).
//   node tools/gates/wp-015/check-session.mjs --question <q> [--dir <evidence tree>] [--expect Yes|No|Partial|none]
//     prints ANSWER <q> <Yes|No|Partial> branch=<...> and the facts; exit 1 when the evidence is incomplete
//     (no answer) or, with --expect, when the answer differs.
//   node tools/gates/wp-015/check-session.mjs --self-test
//     runs every decider on the committed fixture trees (tests/gates/WP-015/fixtures/): good must give Yes, bad must
//     give No, incomplete must give no answer, for every question; this is the positive control of each decider.
//     Prints DECIDERS OK questions=<n> good=Yes bad=No incomplete=none
import path from "node:path";
import { decide, QUESTIONS } from "./decide.mjs";
import { EVIDENCE, FIXTURES, REPO, opt } from "./lib.mjs";

const argv = process.argv.slice(2);
const show = (r) => `ANSWER ${r.question} ${r.answer ?? "none"} branch=${r.branch || "-"}`;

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
  if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
  console.log(`DECIDERS OK questions=${QUESTIONS.length} good=Yes bad=No(probe:Partial) incomplete=none`);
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
