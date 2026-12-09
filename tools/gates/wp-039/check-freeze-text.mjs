#!/usr/bin/env node
// leaf-wp-039.1:G7 and G8.
//
//   node tools/gates/wp-039/check-freeze-text.mjs docs/parts/WP-039/toolchain.md docs/parts/WP-039/plan-2.3.md
//   node tools/gates/wp-039/check-freeze-text.mjs --must-flag [--expect-flag <text>]... <fixture.md>
//
// Each freeze text (the part for docs/toolchain.md and the sentence for MASTER-PLAN §2.3) must state, from the
// WP-039 acceptance: the frozen file SkipTracer.esm; that WP-039 froze it; the keyed paths (the voice folder
// Sound\Voice\SkipTracer.esm\, the lip files, the FaceGen paths, the archive names); and that a later rename is a
// decision change with its own gate: re-export FaceGen, re-path voice, the full E8 regression.
// Prints FREEZE TEXT OK, or with --must-flag CONTROL FLAGGED.
import { existsSync } from "node:fs";
import { argValues, finish, hasFlag, positionals, readText } from "./lib.mjs";

const NEEDS = [
  ["the file name SkipTracer.esm", /SkipTracer\.esm/],
  ["that WP-039 froze it", /frozen from WP-039 on/i],
  ["the voice folder Sound\\Voice\\SkipTracer.esm\\", /Sound\\Voice\\SkipTracer\.esm\\/], // filename-check: allow (a regex literal escapes the dot, not a path)
  ["the lip files", /lip files/i],
  ["the FaceGen paths", /FaceGen paths/i],
  ["the archive names", /archive names/i],
  ["that a rename is a decision change", /rename is a decision change/i],
  ["re-export FaceGen", /re-export FaceGen/i],
  ["re-path voice", /re-path (?:every )?voice/i],
  ["the full E8 regression", /full E8 regression/i],
];

export function checkFreeze(file, label) {
  const t = readText(file).replace(/\*\*/g, "").replace(/`/g, "");
  return NEEDS.filter(([, re]) => !re.test(t)).map(([what]) => label + " does not state " + what);
}

const args = process.argv.slice(2);
const mustFlag = hasFlag(args, "--must-flag");
const files = positionals(args, ["--expect-flag"]);
if (!files.length) { console.log("usage: check-freeze-text.mjs [--must-flag [--expect-flag <text>]...] <file>..."); process.exit(2); }
const failures = [];
for (const f of files) {
  if (!existsSync(f)) { failures.push(f + " is missing"); continue; }
  failures.push(...checkFreeze(f, f));
}
finish(failures, "FREEZE TEXT OK", mustFlag, argValues(args, "--expect-flag"));
