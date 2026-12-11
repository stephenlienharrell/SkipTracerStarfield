// WP-010 Acceptance clause 3 ("INDEX.md row updated") and the brief's research output, cloud part (leaf 010.1):
//  - research/INDEX.md has the xedit-lookups/README.md row, naming the WP-010 second pass and its files     E_INDEX
//  - research/xedit-lookups/README.md has section "## 7. Second pass (WP-010" naming both new files          E_README
//  - 7_script_sources.md exists and names the mirror commit it read; no vanilla file body (no "Scriptname" line) E_NOTES
//  - 7_second_pass_cloud.csv is byte-equal to tests/gates/WP-010/cloud-answers.csv                          E_CSV
//   node tools/gates/wp-010/check-research.mjs [--project <dir>] [--must-flag ...]
// With --pc (leaf-wp-010.2 B8, the PC results copy; prints PC RESULTS COPIED instead):
//  - research/xedit-lookups/7_second_pass.csv and 7_second_pass_stages.csv have the same text as the branch
//    evidence files tests/gates/WP-010/evidence/ (a later bor re-run makes this fail until they are copied again) E_PCCSV
//  - README section 7 names both files and no longer says the PC part waits                                   E_README
//  - the INDEX.md row names 7_second_pass.csv and no longer says "PC run pending"                             E_INDEX
// The project folder defaults to SKTR_PROJECT_FILES, else /mnt/project-files (lib.mjs projectDir).
import path from "node:path";
import { existsSync } from "node:fs";
import { GATE_DIR, projectDir, readText, run } from "./lib.mjs";

function checkPc(args, problem) {
  const research = path.join(projectDir(args), "research");
  const look = path.join(research, "xedit-lookups");
  for (const f of ["7_second_pass.csv", "7_second_pass_stages.csv"]) {
    const mine = path.join(GATE_DIR, "evidence", f);
    const theirs = path.join(look, f);
    if (!existsSync(mine)) problem("E_PCCSV", `branch evidence ${f} missing`);
    else if (!existsSync(theirs)) problem("E_PCCSV", `research/xedit-lookups/${f} missing`);
    else if (readText(theirs) !== readText(mine)) problem("E_PCCSV", `research/xedit-lookups/${f} differs from tests/gates/WP-010/evidence/${f}`);
  }
  const readme = existsSync(path.join(look, "README.md")) ? readText(path.join(look, "README.md")) : "";
  const i = readme.indexOf("## 7. Second pass (WP-010");
  const j = i < 0 ? -1 : readme.indexOf("\n## ", i + 5);
  const sec = i < 0 ? "" : readme.slice(i, j < 0 ? undefined : j);
  if (!sec) problem("E_README", "README.md has no section 7 for the WP-010 second pass");
  for (const w of ["7_second_pass.csv", "7_second_pass_stages.csv"]) if (sec && !sec.includes(w)) problem("E_README", `section 7 does not name ${w}`);
  if (/waits for the PC/i.test(sec)) problem("E_README", "section 7 still says the SF1Edit part waits for the PC");
  const index = existsSync(path.join(research, "INDEX.md")) ? readText(path.join(research, "INDEX.md")) : "";
  const row = index.split("\n").find((l) => l.startsWith("| `xedit-lookups/README.md`"));
  if (!row) problem("E_INDEX", "INDEX.md has no xedit-lookups/README.md row");
  else {
    if (!row.includes("7_second_pass.csv")) problem("E_INDEX", "INDEX.md row does not name 7_second_pass.csv");
    if (/PC run pending/i.test(row)) problem("E_INDEX", "INDEX.md row still says PC run pending");
  }
  console.log(`project: ${projectDir(args)}`);
}

run(process.argv.includes("--pc") ? "PC RESULTS COPIED" : "RESEARCH UPDATED", (args, problem) => {
  if (args.flags.has("pc")) return checkPc(args, problem);
  const research = path.join(projectDir(args), "research");
  const look = path.join(research, "xedit-lookups");
  const index = existsSync(path.join(research, "INDEX.md")) ? readText(path.join(research, "INDEX.md")) : "";
  const row = index.split("\n").find((l) => l.startsWith("| `xedit-lookups/README.md`"));
  if (!row) problem("E_INDEX", "INDEX.md has no xedit-lookups/README.md row");
  else for (const w of ["WP-010", "second pass", "7_second_pass_cloud.csv", "7_script_sources.md"]) if (!row.includes(w)) problem("E_INDEX", `INDEX.md row does not name ${w}`);
  const readme = existsSync(path.join(look, "README.md")) ? readText(path.join(look, "README.md")) : "";
  const i = readme.indexOf("## 7. Second pass (WP-010");
  if (i < 0) problem("E_README", "README.md has no section 7 for the WP-010 second pass");
  else {
    const j = readme.indexOf("\n## ", i + 5);
    const sec = readme.slice(i, j < 0 ? undefined : j);
    for (const w of ["7_second_pass_cloud.csv", "7_script_sources.md", "wp010-lookups.csv", "bor-run.md"]) if (!sec.includes(w)) problem("E_README", `section 7 does not name ${w}`);
  }
  const notes = path.join(look, "7_script_sources.md");
  if (!existsSync(notes)) problem("E_NOTES", "7_script_sources.md missing");
  else {
    const t = readText(notes);
    if (!/rux616\/modding-sf1-scripts-vanilla/.test(t) || !/35607beb/.test(t)) problem("E_NOTES", "7_script_sources.md does not name the mirror and commit");
    if (/^\s*Scriptname\s/im.test(t)) problem("E_NOTES", "7_script_sources.md holds a script header line (copied vanilla file?)");
  }
  const csv = path.join(look, "7_second_pass_cloud.csv");
  const mine = readText(path.join(GATE_DIR, "cloud-answers.csv"));
  if (!existsSync(csv)) problem("E_CSV", "7_second_pass_cloud.csv missing");
  else if (readText(csv) !== mine) problem("E_CSV", "7_second_pass_cloud.csv differs from tests/gates/WP-010/cloud-answers.csv");
  console.log(`project: ${projectDir(args)}`);
});
