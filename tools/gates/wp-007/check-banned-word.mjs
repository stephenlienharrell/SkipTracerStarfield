#!/usr/bin/env node
// leaf-prep-b1-tooling:G23, G24. No file this leaf owns holds the word the project never uses (D131; the brief bans it
// in names, IDs, scripts, docs and fixtures). The word is built at run time from reversed parts, so this script does
// not hold it either. Case-insensitive, any position (also inside identifiers), file names too.
//   (no args)    scan the leaf's OWNS set; prints BANNED WORD ABSENT
//   --control    positive control on temp files; prints CONTROL FLAGGED BANNED WORD
import path from "node:path";
import { existsSync, readdirSync, statSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { finish, tmpDir, REPO_ROOT } from "./lib.mjs";

const WORD = ["sis", "eme", "N"].join("").split("").reverse().join("").toLowerCase();
// leaf-wp-007.1 G35: the OWNS set of leaf-wp-007.1 and leaf-wp-007.2 (plus the earlier draft folders it grew from).
const OWNED = ["tools/xedit", "tools/gates/wp-004", "tools/gates/wp-007", "tools/build.ps1", "tools/build.config.example.json",
  "tools/build", "tools/lint", "packaging", "tests/patch-watch.md", "tests/gates/PREP-B1", "tests/gates/WP-007",
  "tools/pc/xedit/SkTr_Report.pas", "tools/records/recordslib/esp.py", "tools/records/sktr_records.py",
  "tools/records/records.config.json", "tools/records/tests", ".unlazy/m0/gates/leaf-wp-007.1.md",
  "docs/parts/WP-004", "docs/parts/WP-007"];

function walk(p, out) {
  if (!existsSync(p)) return;
  if (statSync(p).isDirectory()) { if (path.basename(p) !== "__pycache__") for (const e of readdirSync(p)) walk(path.join(p, e), out); }
  else out.push(p);
}

function scan(paths) {
  const files = [];
  for (const p of paths) walk(path.resolve(REPO_ROOT, p), files);
  const hits = [];
  for (const f of files) {
    if (path.basename(f).toLowerCase().includes(WORD)) hits.push(f + ": the file name");
    readFileSync(f, "latin1").split(/\r?\n/).forEach((l, i) => { if (l.toLowerCase().includes(WORD)) hits.push(path.relative(REPO_ROOT, f) + ":" + (i + 1)); });
  }
  return { files: files.length, hits };
}

if (process.argv.includes("--control")) {
  const dir = tmpDir("sktr-banned-");
  try {
    writeFileSync(path.join(dir, "bad.txt"), "SkTr_" + WORD[0].toUpperCase() + WORD.slice(1) + "_Line\n");
    writeFileSync(path.join(dir, "clean.txt"), "SkTr_Rival_Line\n");
    const bad = scan([path.join(dir, "bad.txt")]), clean = scan([path.join(dir, "clean.txt")]);
    const f = [];
    if (bad.hits.length !== 1) f.push("planted word not flagged (" + bad.hits.length + " hits)");
    if (clean.hits.length) f.push("clean file flagged");
    finish(f, "CONTROL FLAGGED BANNED WORD");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
} else {
  const { files, hits } = scan(OWNED);
  const f = hits.map((h) => "banned word at " + h);
  if (files < 40) f.push("only " + files + " files scanned; the OWNS set is missing parts");
  finish(f, "BANNED WORD ABSENT", ["files scanned: " + files]);
}
