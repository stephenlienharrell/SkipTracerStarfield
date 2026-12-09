#!/usr/bin/env node
// leaf-wp-033.1:G1 and G2. The totals the index script computes from the story files equal the totals table
// (and the counted statements) of story/dialogue/README.md on the same inputs; any difference fails
// (final audit P-30, B6, VO-01). No number is written in this script: the README is parsed at run time and the
// totals are computed by tools/dialogue/lib/build.mjs, the same code docs/dialogue-index.csv is built with.
//
//   node tools/gates/wp-033/check-totals.mjs
//       compare; print TOTALS MATCH README only if every README figure equals the computed one, every computed
//       per-character total has a README row, and docs/dialogue-index.sources.json carries the same totals.
//   node tools/gates/wp-033/check-totals.mjs --mutation-control
//       positive control: for every figure parsed from the README, change it by one in memory and run the same
//       comparison; print TOTALS CONTROL FLAGGED only if every mutation is caught (and dropping a README row
//       or a README statement is caught too).
//   --readme <file> compares against another README (a fixture), --story/--research as in build-index.mjs.
import path from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { finish, run, argValue, resolveDirs, REPO_ROOT } from "./lib.mjs";
import { buildIndex, computeTotals } from "../../dialogue/lib/build.mjs";
import { parseReadme } from "../../dialogue/lib/story.mjs";

export function compare(facts, missing, totals) {
  const failures = [];
  for (const m of missing) failures.push("README statement not found: " + m);
  const seen = new Set();
  for (const f of facts) {
    seen.add(f.name);
    if (!totals.has(f.name)) failures.push(f.where + " " + f.name + " = " + f.value + ": the script computes no such total");
    else if (totals.get(f.name) !== f.value) failures.push(f.where + " " + f.name + ": README says " + f.value + ", the script computes " + totals.get(f.name));
  }
  // Every per-character, per-tag, staging and speaker-source total the script computes must be stated in the README.
  for (const [k, v] of totals) if (/^(voiced|WHOLE|TRIM|SPLICE|staging|source):/.test(k) && !seen.has(k)) failures.push("computed total " + k + " = " + v + " is not stated in the README");
  return failures;
}

async function main() {
  const argv = process.argv.slice(2);
  const dirs = resolveDirs(argv);
  const readmeArg = argValue(argv, "--readme", "");
  const readme = parseReadme(dirs.dialogue, readmeArg ? path.resolve(readmeArg) : undefined);
  const built = await buildIndex(dirs);
  if (built.problems.length) throw new Error("the index script reports problems: " + built.problems.slice(0, 5).join("; "));
  const totals = computeTotals(built.rows);
  console.log("README facts parsed: " + readme.facts.length + " from " + readme.file);

  if (argv.includes("--mutation-control")) {
    const base = compare(readme.facts, readme.missing, totals);
    if (base.length) throw new Error("the control needs a README that matches first; it does not: " + base[0]);
    let caught = 0;
    const misses = [];
    readme.facts.forEach((f, i) => {
      const mutated = readme.facts.map((x, j) => (j === i ? { ...x, value: x.value + 1 } : x));
      if (compare(mutated, [], totals).length) caught++;
      else misses.push(f.name);
    });
    // Dropping a table row (here: the first per-character row) and losing a statement must also fail.
    const firstRow = readme.facts.find((f) => /^voiced:/.test(f.name) && !f.name.startsWith("voiced:@"));
    const dropped = readme.facts.filter((f) => !f.name.endsWith(":" + firstRow.name.split(":")[1]));
    const dropCaught = compare(dropped, [], totals).length > 0;
    const missCaught = compare(readme.facts, ["(simulated) a statement the README lost"], totals).length > 0;
    const failures = misses.map((m) => "mutation of " + m + " was not caught");
    if (!dropCaught) failures.push("dropping the README row for " + firstRow.name + " was not caught");
    if (!missCaught) failures.push("a missing README statement was not caught");
    finish(failures, "TOTALS CONTROL FLAGGED", ["mutations caught: " + caught + "/" + readme.facts.length + "; dropped row caught: " + dropCaught + "; lost statement caught: " + missCaught]);
    return;
  }

  const failures = compare(readme.facts, readme.missing, totals);
  // The committed sources file must carry the same totals (the index on this commit was built from these inputs).
  const src = path.join(REPO_ROOT, "docs", "dialogue-index.sources.json");
  if (!readmeArg) {
    if (!existsSync(src)) failures.push("docs/dialogue-index.sources.json is missing");
    else {
      const committed = JSON.parse(readFileSync(src, "utf8")).totals || {};
      for (const [k, v] of totals) if (committed[k] !== v) failures.push("docs/dialogue-index.sources.json total " + k + " = " + committed[k] + ", computed " + v);
    }
  }
  const all = totals.get("voiced:@all");
  finish(failures, "TOTALS MATCH README", ["computed totals: " + totals.size + " (all voiced " + all + "); README figures compared: " + readme.facts.length]);
}

run(main);
