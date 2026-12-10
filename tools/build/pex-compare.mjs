#!/usr/bin/env node
// pex-compare.mjs: the .pex of a release zip are the .pex of the zip the last epoch pass ran on (MASTER-PLAN s.2.5
// step 2, final audit P-01; WP-007). Every build writes "<plugin>-<version>-pex.sha256" (tools/build/manifest.mjs
// --pex-out) and a tag build stores it beside its zip in <distDir>\<tag>\; this compares two such lists.
//   node tools/build/pex-compare.mjs <tested-pex.sha256> <candidate-pex.sha256>
// Fails on a script whose hash differs, a script in one list only, or an empty list. Paths compare without case.
// Prints PEX MATCH scripts=<n>, or one "PEX: ..." line per difference and exit 1.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { readManifest } from "./common.mjs";

export function comparePex(a, b) {
  const problems = [];
  if (!a.size || !b.size) problems.push("an empty .pex list (" + a.size + " and " + b.size + " scripts)");
  for (const [k, v] of a) {
    const w = b.get(k);
    if (!w) problems.push("only in the tested build: " + v.rel);
    else if (w.sha !== v.sha) problems.push("changed: " + v.rel + " " + v.sha.slice(0, 12) + " -> " + w.sha.slice(0, 12));
  }
  for (const [k, w] of b) if (!a.has(k)) problems.push("only in the candidate: " + w.rel);
  return problems;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const [x, y] = process.argv.slice(2);
  if (!x || !y || !existsSync(x) || !existsSync(y)) { console.error("usage: pex-compare.mjs <tested-pex.sha256> <candidate-pex.sha256>"); process.exit(2); }
  const a = readManifest(x), b = readManifest(y);
  const problems = comparePex(a, b);
  for (const p of problems) console.error("PEX: " + p);
  if (problems.length) process.exit(1);
  console.log("PEX MATCH scripts=" + a.size);
}
