// leaf-wp-037.1:G16 and G17. Every Python tool is run through the venv path that docs/toolchain.md records
// (E:\SkipTracerDev\repo\.venv\Scripts\python.exe), never as a bare python3, python or py, in the case files,
// the wrappers and the tools/pc docs and code. A bare interpreter may only create the venv (-m venv).
//   <dir> ...      folders to scan
//   --must-flag    positive control: every file in the folder must be flagged (prints CONTROL FLAGGED)
import path from "node:path";
import { existsSync } from "node:fs";
import { py, listFiles, readText, finish, positional, REPO_ROOT, PC, rel } from "./lib.mjs";

const VENV = "E:\\SkipTracerDev\\repo\\.venv\\Scripts\\python.exe";
const mustFlag = process.argv.includes("--must-flag");
const dirs = positional().map((p) => path.resolve(REPO_ROOT, p));
const TEXT_EXT = /\.(py|ps1|psm1|cmd|bat|md|txt|json)$/i;
// a bare interpreter word followed (after options) by a .py file or by -m <module> other than venv
const BARE = /(^|[^\w\\/.-])(python3?|py)(\.exe)?((?:\s+-[\w.]+)*)\s+(?:["']?[^\s"']+\.py\b|-m\s+(?!venv\b)\w)/i;

const failures = [];
const flagged = new Map();
for (const d of dirs) {
  if (!existsSync(d)) { failures.push("no folder " + rel(d)); continue; }
  for (const f of listFiles(d)) {
    if (!TEXT_EXT.test(f)) continue;
    readText(f).split(/\r?\n/).forEach((line, i) => {
      if (BARE.test(line)) flagged.set(f, (flagged.get(f) || []).concat(rel(f) + ":" + (i + 1) + ": " + line.trim().slice(0, 120)));
    });
  }
}
if (mustFlag) {
  for (const d of dirs) for (const f of listFiles(d).filter((x) => TEXT_EXT.test(x))) if (!flagged.has(f)) failures.push("control not flagged: " + rel(f));
  if (!flagged.size) failures.push("nothing flagged");
  finish(failures, "CONTROL FLAGGED");
} else {
  for (const [, where] of flagged) failures.push("bare interpreter call: " + where.join(" | "));
  const tc = path.join(REPO_ROOT, "docs", "toolchain.md");
  if (!existsSync(tc) || !readText(tc).includes(VENV)) failures.push("docs/toolchain.md does not record " + VENV);
  const r = py(["-c", "import sys; sys.path.insert(0, sys.argv[1]); import sktr_common; print(sktr_common.VENV_PYTHON)", PC],
    { env: { SKTR_DEV_ROOT: "" } });
  if (r.out.trim() !== VENV) failures.push("sktr_common.VENV_PYTHON is " + r.out.trim() + ", not " + VENV);
  // the case-file spec and the travel loop show the venv path for every tool call they give
  for (const doc of [path.join(PC, "CASE-FORMAT.md"), path.join(REPO_ROOT, "tests", "pc", "travel-loop.md")])
    if (existsSync(doc) && /tools\\pc\\\w+\.py/.test(readText(doc)) && !readText(doc).includes(VENV)) failures.push(rel(doc) + " names a tool without the venv path");
  finish(failures, "VENV CALLS OK");
}
