#!/usr/bin/env node
// leaf-wp-079.1 banned word: no file WP-079 owns holds the word the project never uses (D131;
// the brief bans it in names, IDs, scripts, docs and fixtures). The word is built at run time from reversed
// parts, so this script does not hold it either. Case-insensitive, any position (also inside identifiers).
//
//   --paths a,b          scan these files or folders instead of the WP-079 set.
//   --control            positive control: write a temp file holding the word, scan it, print CONTROL FLAGGED
//                        BANNED WORD only if it is flagged and a clean temp file is not; the temp files are removed.
import path from "node:path";
import os from "node:os";
import { existsSync, readdirSync, statSync, readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { run, argValue, REPO_ROOT } from "./lib.mjs";

function finish(failures, token, notes = []) {
  for (const n of notes) console.log(n);
  if (failures.length) {
    for (const f of failures) console.error("FAIL: " + f);
    process.exitCode = 1;
    return false;
  }
  console.log(token);
  return true;
}

const WORD = ["sis", "eme", "N"].join("").split("").reverse().join("").toLowerCase();
const OWNED = [
  "docs/text",
  "docs/parts/WP-079",
  "tools/text",
  "tools/gates/wp-079",
  "tests/gates/WP-079",
];

function walk(p, out) {
  if (!existsSync(p)) return;
  const st = statSync(p);
  if (st.isDirectory()) for (const e of readdirSync(p)) walk(path.join(p, e), out);
  else out.push(p);
}

function scan(paths) {
  const files = [];
  for (const p of paths) walk(path.resolve(REPO_ROOT, p), files);
  const hits = [];
  for (const f of files) {
    const rel = path.relative(REPO_ROOT, f).split(path.sep).join("/");
    if (rel.toLowerCase().includes(WORD)) hits.push(rel + ": the file name");
    const lines = readFileSync(f, "utf8").split(/\r?\n/);
    lines.forEach((l, i) => {
      if (l.toLowerCase().includes(WORD)) hits.push(rel + ":" + (i + 1));
    });
  }
  return { files: files.length, hits };
}

run(async () => {
  const argv = process.argv.slice(2);
  if (argv.includes("--control")) {
    const dir = mkdtempSync(path.join(os.tmpdir(), "wp079-banned-"));
    try {
      writeFileSync(path.join(dir, "bad.txt"), "SkTr_" + WORD[0].toUpperCase() + WORD.slice(1) + "_Line\n");
      writeFileSync(path.join(dir, "clean.txt"), "SkTr_Rival_Line\n");
      const bad = scan([path.join(dir, "bad.txt")]);
      const clean = scan([path.join(dir, "clean.txt")]);
      const failures = [];
      if (bad.hits.length !== 1) failures.push("planted word not flagged (" + bad.hits.length + " hits)");
      if (clean.hits.length) failures.push("clean file flagged");
      finish(failures, "CONTROL FLAGGED BANNED WORD");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
    return;
  }
  const v = argValue(argv, "--paths", "");
  const paths = v ? v.split(",") : OWNED;
  const { files, hits } = scan(paths);
  if (!files) throw new Error("no files to scan");
  finish(hits.map((h) => "banned word at " + h), "BANNED WORD ABSENT", ["files scanned: " + files]);
});
