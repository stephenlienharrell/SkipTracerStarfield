#!/usr/bin/env node
// leaf-wp-004.1/.2: no file WP-004 owns holds the banned word (AGENTS.md, D131; the word is built at run time so this
// file never holds it), a Windows user folder other than the redacted C:\Users\USER, a Steam ID (17 digits from
// 7656119), or an e-mail address (personal data never goes into the repo).
//   --paths a,b,c        files or folders (repo-relative), scanned recursively; binary files are skipped
//   --control            plants a temp file with each finding under the OS temp folder and scans only that; with
//                        --must-flag CODE prints CONTROL FLAGGED CODE when that finding is raised
// Prints WP004 HYGIENE OK files=<n>.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs, fromRoot, rel, tmpDir, rmTree } from "./lib.mjs";

const RULES = [
  ["E_BANNED_WORD", new RegExp("ne" + "mesis", "i")],
  ["E_USER_FOLDER", /[A-Za-z]:[\\/]+Users[\\/]+(?!USER\b|Public[\\/]|Default[\\/]|<)[^\\/\s"'`<>|]+/i],
  ["E_STEAM_ID", /\b7656119\d{10}\b/],
  ["E_EMAIL", /\b[A-Za-z0-9._%+-]+@(?!anthropic\.com\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/],
];

function walk(p, out) {
  if (!existsSync(p)) return out;
  const st = statSync(p);
  if (st.isDirectory()) { for (const e of readdirSync(p).sort()) walk(path.join(p, e), out); }
  else out.push(p);
  return out;
}

function scan(files) {
  const errs = [];
  for (const f of files) {
    const buf = readFileSync(f);
    if (buf.includes(0)) continue;
    const text = buf.toString("utf8");
    for (const [code, re] of RULES) {
      const m = re.exec(text);
      if (m) errs.push(`${code}: ${rel(f) || f}: "${code === "E_BANNED_WORD" ? "(banned word)" : m[0]}"`);
    }
  }
  return errs;
}

const { flags } = parseArgs(process.argv.slice(2), ["--paths", "--must-flag"]);
let errs, n;
if (flags["--control"]) {
  const d = tmpDir("sktr-wp004-hyg-");
  try {
    const f = path.join(d, "planted.txt");
    const user = ["C:", "Users", "som" + "eone", "Documents"].join("\\");
    writeFileSync(f, ["N" + "emesis", user, "7656119" + "8000000000", "som" + "eone@" + "example.org"].join("\n"));
    errs = scan([f]);
    n = 1;
  } finally { rmTree(d); }
} else {
  const files = (flags["--paths"] || "").split(",").filter(Boolean).flatMap((p) => walk(fromRoot(p), []));
  errs = scan(files);
  n = files.length;
  if (!n) errs.push("E_NOTHING: no file scanned");
}
const must = flags["--must-flag"];
if (must) {
  if (errs.some((e) => e.startsWith(must + ":"))) console.log(`CONTROL FLAGGED ${must}`);
  else { console.log(`control did not raise ${must}; findings: ${errs.join(" | ") || "none"}`); process.exitCode = 1; }
} else if (errs.length) { for (const e of errs) console.log(e); process.exitCode = 1; }
else console.log(`WP004 HYGIENE OK files=${n}`);
