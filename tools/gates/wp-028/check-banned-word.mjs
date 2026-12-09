#!/usr/bin/env node
// leaf-wp-028.1:G11.
//
//   node tools/gates/wp-028/check-banned-word.mjs
//
// The word D131 bans is built from character codes so it is never spelled in this repo by this WP.
// Scans every file this leaf owns (docs/patent-self-check.md, docs/parts/WP-028/, tools/gates/wp-028/,
// tests/gates/WP-028/). The only allowed place is inside a backticked research/ path on a line of the
// "## Sources" list of docs/patent-self-check.md (a citation of a research folder name we do not control).
// Built-in positive control: writes three temporary files outside the repo and requires that the scanner
// flags a plain use and a use in the Sources list outside a path, and passes a use inside a Sources path.
// Prints BANNED WORD CLEAN AND CONTROL FLAGGED only if the scan is clean and the control behaves.
import { existsSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { REPO_ROOT, readLines, finish, run } from "./lib.mjs";

const WORD = String.fromCharCode(110, 101, 109, 101, 115, 105, 115);
const WORD_RE = new RegExp(WORD, "gi");
const OWNED = [
  path.join("docs", "patent-self-check.md"),
  path.join("docs", "parts", "WP-028"),
  path.join("tools", "gates", "wp-028"),
  path.join("tests", "gates", "WP-028"),
];

function listFiles(p) {
  if (!existsSync(p)) return [];
  if (statSync(p).isFile()) return [p];
  return readdirSync(p).flatMap((name) => listFiles(path.join(p, name)));
}

// Returns failure strings for one file. allowSources: the file may cite research paths in its Sources list.
export function scanFile(file, label, allowSources) {
  const failures = [];
  const lines = readLines(file);
  let inSources = false;
  lines.forEach((line, i) => {
    if (/^##\s/.test(line)) inSources = allowSources && /^##\s+Sources\s*$/i.test(line.trim());
    if (!WORD_RE.test(line)) return;
    WORD_RE.lastIndex = 0;
    if (inSources) {
      const stripped = line.replace(/`research\/[^`\s]+`/g, "");
      if (!new RegExp(WORD, "i").test(stripped)) return;
    }
    failures.push(label + ":" + (i + 1) + " spells the banned word" + (inSources ? " outside a research path" : ""));
  });
  WORD_RE.lastIndex = 0;
  return failures;
}

function control() {
  const dir = mkdtempSync(path.join(os.tmpdir(), "wp028-word-"));
  try {
    const plain = path.join(dir, "plain.md");
    const outside = path.join(dir, "outside.md");
    const inside = path.join(dir, "inside.md");
    writeFileSync(plain, "# Title\n\nThe " + WORD + " pattern.\n");
    writeFileSync(outside, "# T\n\n## Sources\n\n- [S1] the " + WORD + " guide: `research/x/y.md`\n");
    writeFileSync(inside, "# T\n\n## Sources\n\n- [S1] the guide: `research/" + WORD + "-x/y.md`\n");
    return scanFile(plain, "control-plain", false).length > 0
      && scanFile(outside, "control-outside", true).length > 0
      && scanFile(inside, "control-inside", true).length === 0;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

run(() => {
  const failures = [];
  let count = 0;
  for (const rel of OWNED) {
    for (const file of listFiles(path.join(REPO_ROOT, rel))) {
      count++;
      const label = path.relative(REPO_ROOT, file).split(path.sep).join("/");
      failures.push(...scanFile(file, label, label === "docs/patent-self-check.md"));
    }
  }
  if (count === 0) failures.push("no owned files found to scan");
  if (!control()) failures.push("positive control failed: the scanner did not flag the generated files as expected");
  console.log("scanned " + count + " owned files");
  finish(failures, "BANNED WORD CLEAN AND CONTROL FLAGGED");
});
