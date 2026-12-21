#!/usr/bin/env node
// WP-015: records the answers (Yes / No / Partial, with the branch the plan takes) in answers.json, from the evidence
// tree, through the deciders of decide.mjs; and checks a recorded answer.
//   --write [--dir D] [--out F]          decide every question; write F (default <D>/answers.json); questions whose
//                                        evidence is incomplete are written with answer null and what is missing
//   --question <q[,q...]|all> --check [--dir D] [--answers F]
//                                        each named question has a recorded non-null answer equal to a fresh decision
//                                        of the same evidence -> ANSWER RECORDED <q>=<answer> ...
//   --must-flag                          with --check: the positive control, passes only when the check fails
// The evidence tree defaults to tests/gates/WP-015/evidence.
import fs from "node:fs";
import path from "node:path";
import { decide, QUESTIONS } from "./decide.mjs";
import { EVIDENCE, REPO, opt, rel } from "./lib.mjs";

const argv = process.argv.slice(2);
const dir = path.resolve(REPO, opt(argv, "--dir", EVIDENCE));
const file = path.resolve(REPO, opt(argv, "--answers", opt(argv, "--out", path.join(dir, "answers.json"))));

if (argv.includes("--write")) {
  const out = { format: "sktr-wp015-answers/1", evidence: rel(dir), answers: {} };
  for (const q of QUESTIONS) {
    const r = decide(q, dir);
    out.answers[q] = { answer: r.answer, branch: r.branch, facts: r.facts, notes: r.notes, missing: r.missing };
    console.log(`${q}=${r.answer ?? "none"}${r.missing.length ? " missing: " + r.missing.join("; ") : ""}`);
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(out, null, 1) + "\n");
  console.log(`ANSWERS WRITTEN ${rel(file)}`);
  process.exit(0);
}

const qarg = opt(argv, "--question");
if (!qarg || !argv.includes("--check")) { console.error("FAIL: --write, or --question <q|all> --check"); process.exit(2); }
const qs = qarg === "all" ? QUESTIONS : qarg.split(",");
const fails = [];
let rec = null;
try { rec = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { fails.push(`no answers file ${rel(file)} (${e.code || e.message})`); }
const got = [];
for (const q of qs) {
  if (!QUESTIONS.includes(q)) { fails.push(`unknown question ${q}`); continue; }
  const a = rec && rec.answers && rec.answers[q];
  const r = decide(q, dir);
  if (!a) { fails.push(`${q}: not recorded`); continue; }
  if (a.answer === null || a.answer === undefined) fails.push(`${q}: recorded without an answer (missing: ${(a.missing || []).join("; ")})`);
  if (a.answer !== r.answer || a.branch !== r.branch) fails.push(`${q}: recorded ${a.answer} differs from the evidence's ${r.answer}`);
  got.push(`${q}=${a.answer}`);
}
if (argv.includes("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: the check passed"); process.exit(1); }
  for (const f of fails) console.log("FLAGGED " + f);
  console.log(`ANSWER CONTROL FLAGGED findings=${fails.length}`);
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`ANSWER RECORDED ${got.join(" ")}`);
