#!/usr/bin/env node
// leaf-wp-010.1: static checks of the WP-010 SF1Edit lookup scripts (tools/xedit/SkTr_WP010*.pas).
//  - the read-only rules of tools/pc/xedit/readonly-rules.json, scanned here independently of tools/pc/sktr_xedit.py
//    (no forbidden call; Add/Remove/Delete/Insert/Assign only as methods)                          E_WRITE
//  - ASCII only, CRLF throughout                                                                    E_BYTES
//  - begin/try/case balance end (+1 for the unit's end.), Initialize/Process/Finalize exist         E_STRUCT
//  - unit name and REPORT_NAME equal the file name; exactly one SaveToFile, to
//    ProgramPath + 'SkTr-reports\' + REPORT_NAME + '.txt' (the file sktr_xedit.py copies)           E_NAME, E_SAVE
//  - every identifier that is not a keyword, a declared name or a literal is listed in the first column of
//    docs/parts/WP-010/xedit-api.md                                                                 E_API
//  - the three generated scripts are what tools/xedit/make-wp010-lookups.mjs makes from the lookup list now;
//    the folder holds exactly those three plus the hand-written probe SkTr_WP010ProbeScen.pas         E_STALE
//  - tools/pc/sktr_xedit.py check-script (the check bor runs before every SF1Edit start) says READ-ONLY for each
//    of the four (venv Python when there is one, else python3)                                        E_PYCHECK
// Usage: node tools/gates/wp-010/check-pas.mjs [--dir <folder>] [--api <md>] [--list <csv>] [--must-flag CODE,...]
//   --list  lookup list to generate from (default tools/xedit/wp010-lookups.csv); a changed list is the E_STALE control
//   --dir   folder of .pas files to check (default tools/xedit, WP010 scripts only); a fixture folder checks every .pas in it
import path from "node:path";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { run, readText, repoPath, REPO_ROOT, LIST_CSV, Fail } from "./lib.mjs";
import { generate } from "../../xedit/make-wp010-lookups.mjs";

const KEYWORDS = new Set(("unit const var function procedure begin end if then else for to downto do while repeat until " +
  "and or not shr shl div mod xor try except finally exit continue break result true false nil in of case uses " +
  "interface implementation type array record integer cardinal string boolean").split(" "));

export function stripPascal(text, keepStrings = false) {
  let out = "", i = 0;
  while (i < text.length) {
    const c = text[i], two = text.slice(i, i + 2);
    if (c === "{") { const j = text.indexOf("}", i); i = j < 0 ? text.length : j + 1; out += " "; continue; }
    if (two === "(*") { const j = text.indexOf("*)", i + 2); i = j < 0 ? text.length : j + 2; out += " "; continue; }
    if (two === "//") { const j = text.indexOf("\n", i); i = j < 0 ? text.length : j; continue; }
    if (c === "'") {
      let j = i + 1;
      while (j < text.length) { if (text[j] === "'" && text[j + 1] === "'") j += 2; else if (text[j] === "'") break; else j++; }
      out += keepStrings ? text.slice(i, j + 1) : "''";
      i = j + 1; continue;
    }
    out += c; i++;
  }
  return out;
}

function pythonCmd() {
  const venv = process.platform === "win32" ? path.join(REPO_ROOT, ".venv", "Scripts", "python.exe") : path.join(REPO_ROOT, ".venv", "bin", "python");
  return existsSync(venv) ? venv : process.platform === "win32" ? "python" : "python3";
}

export function apiNames(doc) {
  const names = new Set();
  for (const m of doc.matchAll(/^\| `([A-Za-z_][A-Za-z0-9_]*)` \|/gm)) names.add(m[1].toLowerCase());
  return names;
}

export function checkPas(file, api, rules, problem) {
  const name = path.basename(file);
  const text = readFileSync(file).toString("latin1");
  const stem = path.basename(file, ".pas");
  if (/[^\x00-\x7f]/.test(text)) problem("E_BYTES", `${name}: non-ASCII bytes`);
  const lf = (text.match(/\n/g) || []).length, crlf = (text.match(/\r\n/g) || []).length;
  if (!lf || lf !== crlf) problem("E_BYTES", `${name}: not CRLF throughout (${crlf} of ${lf})`);
  const code = stripPascal(text);
  const withStrings = stripPascal(text, true);
  const forbidden = new Set(rules.forbidden.map((w) => w.toLowerCase()));
  const unless = new Set(rules.forbiddenUnlessMethod.map((w) => w.toLowerCase()));
  for (const m of code.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) {
    const w = m[0].toLowerCase();
    const isMethod = code.slice(0, m.index).trimEnd().endsWith(".");
    const callNext = code.slice(m.index + m[0].length).trimStart().startsWith("(");
    if (forbidden.has(w)) problem("E_WRITE", `${name}: forbidden call ${m[0]}`);
    else if (unless.has(w) && !isMethod && callNext) problem("E_WRITE", `${name}: forbidden global ${m[0]}(`);
  }
  const begins = (code.match(/\b(begin|try|case)\b/gi) || []).length;
  const ends = (code.match(/\bend\b/gi) || []).length;
  if (begins + 1 !== ends) problem("E_STRUCT", `${name}: begin/try/case (${begins}) do not balance end (${ends}, want +1)`);
  for (const fn of ["Initialize", "Process", "Finalize"])
    if (!new RegExp("\\bfunction\\s+" + fn + "\\b", "i").test(code)) problem("E_STRUCT", `${name}: no function ${fn}`);
  const unit = /\bunit\s+(\w+)\s*;/i.exec(code);
  if (!unit || unit[1] !== stem) problem("E_NAME", `${name}: unit name ${unit ? unit[1] : "(none)"} is not the file name`);
  const rn = /\bREPORT_NAME\s*=\s*'([^']*)'\s*;/.exec(withStrings);
  if (!rn || rn[1] !== stem) problem("E_NAME", `${name}: REPORT_NAME ${rn ? rn[1] : "(none)"} is not the file name`);
  const saves = [...withStrings.matchAll(/SaveToFile\s*\(([^;]*)\)\s*;/gi)].map((m) => m[1].trim());
  if (saves.length !== 1 || saves[0] !== "ProgramPath + 'SkTr-reports\\' + REPORT_NAME + '.txt'")
    problem("E_SAVE", `${name}: SaveToFile must be exactly once, to ProgramPath + 'SkTr-reports\\' + REPORT_NAME + '.txt' (found ${JSON.stringify(saves)})`);
  const declared = new Set([stem.toLowerCase()]);
  for (const m of code.matchAll(/\b(?:function|procedure)\s+(\w+)/gi)) declared.add(m[1].toLowerCase());
  for (const m of code.matchAll(/(\w+(?:\s*,\s*\w+)*)\s*:\s*\w+/g)) for (const n of m[1].split(",")) declared.add(n.trim().toLowerCase());
  for (const m of code.matchAll(/^\s*([A-Za-z_]\w*)\s*=\s*[^=]/gm)) declared.add(m[1].toLowerCase());
  const plain = code.replace(/\$[0-9A-Fa-f]+/g, " ").replace(/#\d+/g, " ").replace(/\b\d+\b/g, " ");
  const unknown = new Set();
  for (const m of plain.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) {
    const w = m[0].toLowerCase();
    if (!KEYWORDS.has(w) && !declared.has(w) && !api.has(w)) unknown.add(m[0]);
  }
  for (const u of [...unknown].sort()) problem("E_API", `${name}: undocumented identifier ${u}`);
}

run("WP010 PAS OK", (args, problem) => {
  const dir = repoPath(args.dir || "tools/xedit");
  const apiFile = repoPath(args.api || "docs/parts/WP-010/xedit-api.md");
  const rules = JSON.parse(readText(path.join(REPO_ROOT, "tools", "pc", "xedit", "readonly-rules.json")));
  if (!Array.isArray(rules.forbidden) || rules.forbidden.length < 5) throw new Fail("E_RULES", "readonly-rules.json has no forbidden list");
  const api = apiNames(readText(apiFile));
  if (api.size < 30) throw new Fail("E_API", `${apiFile} lists only ${api.size} identifiers`);
  const fixture = Boolean(args.dir);
  const pas = existsSync(dir) ? readdirSync(dir).filter((f) => /\.pas$/i.test(f) && (fixture || /^SkTr_WP010/.test(f))).sort() : [];
  if (!fixture) {
    // the three generated scripts plus the hand-written Part D probe (same rules, no E_STALE comparison)
    const want = ["SkTr_WP010Records.pas", "SkTr_WP010RefBy.pas", "SkTr_WP010Refs.pas", "SkTr_WP010ProbeScen.pas"].sort();
    if (pas.join() !== want.join()) throw new Fail("E_STALE", `expected exactly ${want.join(", ")}; found ${pas.join(", ")}`);
    const gen = generate(readText(args.list ? repoPath(args.list) : LIST_CSV));
    for (const [f, body] of Object.entries(gen)) {
      const have = readFileSync(path.join(dir, f)).toString("latin1");
      if (have !== body) problem("E_STALE", `${f} is not what make-wp010-lookups.mjs makes from the lookup list`);
    }
  }
  if (!pas.length) throw new Fail("E_STRUCT", `no .pas files in ${dir}`);
  for (const f of pas) {
    const r = spawnSync(pythonCmd(), ["-X", "utf8", path.join(REPO_ROOT, "tools", "pc", "sktr_xedit.py"), "check-script", path.join(dir, f)], { encoding: "utf8", cwd: REPO_ROOT });
    if (r.error) problem("E_PYCHECK", `cannot run Python: ${r.error.message}`);
    else if (r.status !== 0 || !/ READ-ONLY\s*$/m.test(r.stdout)) problem("E_PYCHECK", `${f}: sktr_xedit.py check-script: ${(r.stdout + r.stderr).trim().split(/\r?\n/).join(" | ")}`);
  }
  for (const f of pas) checkPas(path.join(dir, f), api, rules, problem);
  console.log(`scripts: ${pas.join(", ")}; documented identifiers: ${api.size}`);
});
