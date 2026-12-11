// leaf-wp-010.1: the banned word (MASTER-PLAN hard rule; the word is built here from reversed parts and never
// written out) appears in no file this WP owns. Scans the WP-010 owned paths in the repo and the WP-010 research
// files. Case-free, also inside longer words.
//   node tools/gates/wp-010/check-banned.mjs [--project <dir>]
//   node tools/gates/wp-010/check-banned.mjs --control <file> --must-flag E_BANNED
//      positive control: the control file stores the word reversed per line; each line is turned back before the scan
import path from "node:path";
import { existsSync, readdirSync, statSync } from "node:fs";
import { readText, repoPath, run, projectDir, REPO_ROOT, Fail } from "./lib.mjs";

const WORD = ["sis", "emen"].join("").split("").reverse().join("");
const OWNED = ["tools/xedit/wp010-lookups.csv", "tools/xedit/make-wp010-lookups.mjs", "tools/xedit/SkTr_WP010Records.pas",
  "tools/xedit/SkTr_WP010Refs.pas", "tools/xedit/SkTr_WP010RefBy.pas", "tools/gates/wp-010", "tests/gates/WP-010", "docs/parts/WP-010"];
const RESEARCH = ["7_script_sources.md", "7_second_pass_cloud.csv", "7_second_pass.csv", "7_second_pass_stages.csv"];

function walk(p, out) {
  if (!existsSync(p)) return;
  if (statSync(p).isDirectory()) { for (const n of readdirSync(p).sort()) walk(path.join(p, n), out); }
  else out.push(p);
}

run("NO BANNED WORD", (args, problem) => {
  const re = new RegExp(WORD, "i");
  if (args.control) {
    const lines = readText(repoPath(args.control)).split("\n").map((l) => l.split("").reverse().join(""));
    lines.forEach((l, i) => { if (re.test(l)) problem("E_BANNED", `control line ${i + 1}`); });
    return;
  }
  const files = [];
  for (const o of OWNED) walk(path.join(REPO_ROOT, o), files);
  const research = path.join(projectDir(args), "research", "xedit-lookups");
  for (const r of RESEARCH) walk(path.join(research, r), files);
  const readme = path.join(research, "README.md");
  if (existsSync(readme)) {
    const t = readText(readme);
    const i = t.indexOf("## 7. Second pass");
    if (i < 0) problem("E_SCOPE", "README.md has no section 7");
    else if (re.test(t.slice(i, t.indexOf("\n## ", i + 5) < 0 ? undefined : t.indexOf("\n## ", i + 5)))) problem("E_BANNED", "README.md section 7");
  }
  if (files.length < 10) throw new Fail("E_SCOPE", `only ${files.length} files to scan`);
  for (const f of files) {
    if (path.basename(f) === "banned-control.txt") continue; // reversed text, checked by the control run
    if (re.test(readText(f)) || re.test(path.basename(f))) problem("E_BANNED", path.relative(REPO_ROOT, f));
  }
  console.log(`files scanned: ${files.length} (+ README section 7)`);
});
