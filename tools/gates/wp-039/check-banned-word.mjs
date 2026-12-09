#!/usr/bin/env node
// leaf-wp-039.1:G9.
//
//   node tools/gates/wp-039/check-banned-word.mjs
//
// The word D131 bans (carried from D23) is built from character codes so this WP never spells it.
// Scans every file this leaf owns: docs/title-check.md, docs/parts/WP-039/, tools/gates/wp-039/, tests/gates/WP-039/.
// Built-in positive control: writes a temporary file outside the repo that spells the word in mixed case and
// requires the scanner to flag it, and a clean file that it must pass.
// Prints BANNED WORD CLEAN AND CONTROL FLAGGED only if the scan is clean and the control behaves.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { REPO_ROOT, finish, listFiles, readLines, rel } from "./lib.mjs";

const WORD = String.fromCharCode(110, 101, 109, 101, 115, 105, 115);
const OWNED = [
  path.join("docs", "title-check.md"),
  path.join("docs", "parts", "WP-039"),
  path.join("tools", "gates", "wp-039"),
  path.join("tests", "gates", "WP-039"),
];

export function scanFile(file, label) {
  const re = new RegExp(WORD, "i");
  const out = [];
  readLines(file).forEach((line, i) => { if (re.test(line)) out.push(label + ":" + (i + 1) + " spells the banned word"); });
  return out;
}

function control() {
  const dir = mkdtempSync(path.join(os.tmpdir(), "wp039-word-"));
  try {
    const bad = path.join(dir, "bad.md");
    const good = path.join(dir, "good.md");
    writeFileSync(bad, "# T\n\nA " + WORD.toUpperCase().slice(0, 3) + WORD.slice(3) + " style rival.\n");
    writeFileSync(good, "# T\n\nSkip Tracer: Settled Systems.\n");
    return scanFile(bad, "bad").length === 1 && scanFile(good, "good").length === 0;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const failures = [];
let n = 0;
for (const o of OWNED) {
  for (const f of listFiles(path.join(REPO_ROOT, o))) { failures.push(...scanFile(f, rel(REPO_ROOT, f))); n++; }
}
if (n < 10) failures.push("only " + n + " owned files found; expected the title check, the parts, the scripts and the fixtures");
if (!control()) failures.push("positive control failed: the scanner did not flag the planted word or flagged a clean file");
if (!failures.length) console.log("scanned " + n + " owned files");
finish(failures, "BANNED WORD CLEAN AND CONTROL FLAGGED");
