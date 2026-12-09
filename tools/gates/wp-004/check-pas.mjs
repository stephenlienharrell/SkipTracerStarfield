#!/usr/bin/env node
// leaf-prep-b1-tooling:G1, G2 (WP-004 draft). Static checks of the SF1Edit scripts in a folder:
//  - the WP-037 read-only rules, twice: tools/pc/sktr_xedit.py check-script (what bor enforces before every run)
//    and an independent scan of tools/pc/xedit/readonly-rules.json here;
//  - ASCII only and CRLF throughout (SF1Edit on Windows; .gitattributes keeps *.pas CRLF);
//  - begin/try/case balance their end (+1 for the unit's end.), Initialize/Process/Finalize exist;
//  - the unit name and REPORT_NAME equal the file name, and the only SaveToFile writes
//    ProgramPath + 'SkTr-reports\' + REPORT_NAME + '.txt' (the file tools/pc/sktr_xedit.py copies);
//  - every identifier that is not a keyword, a basic type, a literal or a name the script declares is listed in
//    the first column of docs/parts/WP-004/xedit-api.md (no undocumented API call).
//   <dir>          folder of .pas files (tools/xedit)
//   --must-flag    positive control: every line of <dir>/expected.txt must appear in some problem reported
import path from "node:path";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { REPO_ROOT, rel, readText, parseArgs, finish, fromRoot } from "./lib.mjs";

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
  if (process.platform === "win32") return path.join(REPO_ROOT, ".venv", "Scripts", "python.exe");
  const venv = path.join(REPO_ROOT, ".venv", "bin", "python");
  return existsSync(venv) ? venv : "python3";
}

function documented() {
  const doc = readText(fromRoot("docs/parts/WP-004/xedit-api.md"));
  const names = new Set();
  for (const m of doc.matchAll(/^\| `([A-Za-z_][A-Za-z0-9_]*)` \|/gm)) names.add(m[1].toLowerCase());
  return names;
}

export function problems(file, apiNames, rules) {
  const out = [];
  const raw = readFileSync(file);
  const text = raw.toString("latin1");
  const stem = path.basename(file, ".pas");
  if (/[^\x00-\x7f]/.test(text)) out.push("non-ASCII bytes");
  const lf = (text.match(/\n/g) || []).length, crlf = (text.match(/\r\n/g) || []).length;
  if (!lf || lf !== crlf) out.push("not CRLF throughout (" + crlf + " of " + lf + ")");
  const code = stripPascal(text);
  const withStrings = stripPascal(text, true);
  // read-only rules (independent of sktr_xedit.py)
  const forbidden = new Set(rules.forbidden.map((w) => w.toLowerCase()));
  const unless = new Set(rules.forbiddenUnlessMethod.map((w) => w.toLowerCase()));
  for (const m of code.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) {
    const w = m[0].toLowerCase();
    const isMethod = code.slice(0, m.index).trimEnd().endsWith(".");
    const callNext = code.slice(m.index + m[0].length).trimStart().startsWith("(");
    if (forbidden.has(w)) out.push("forbidden call " + m[0]);
    else if (unless.has(w) && !isMethod && callNext) out.push("forbidden global " + m[0] + "(");
  }
  // structure
  const begins = (code.match(/\b(begin|try|case)\b/gi) || []).length;
  const ends = (code.match(/\bend\b/gi) || []).length;
  if (begins + 1 !== ends) out.push("begin/try/case (" + begins + ") do not balance end (" + ends + ", want +1)");
  for (const fn of ["Initialize", "Process", "Finalize"])
    if (!new RegExp("\\bfunction\\s+" + fn + "\\b", "i").test(code)) out.push("no function " + fn);
  const unit = /\bunit\s+(\w+)\s*;/i.exec(code);
  if (!unit || unit[1] !== stem) out.push("unit name " + (unit ? unit[1] : "(none)") + " is not the file name " + stem);
  const rn = /\bREPORT_NAME\s*=\s*'([^']*)'\s*;/.exec(withStrings);
  if (!rn || rn[1] !== stem) out.push("REPORT_NAME " + (rn ? rn[1] : "(none)") + " is not the file name " + stem);
  const saves = [...withStrings.matchAll(/SaveToFile\s*\(([^;]*)\)\s*;/gi)].map((m) => m[1].trim());
  if (saves.length !== 1 || saves[0] !== "ProgramPath + 'SkTr-reports\\' + REPORT_NAME + '.txt'")
    out.push("SaveToFile must be exactly once, to ProgramPath + 'SkTr-reports\\' + REPORT_NAME + '.txt' (found " + JSON.stringify(saves) + ")");
  // documented identifiers only
  const declared = new Set([stem.toLowerCase()]);
  for (const m of code.matchAll(/\b(?:function|procedure)\s+(\w+)/gi)) declared.add(m[1].toLowerCase());
  for (const m of code.matchAll(/(\w+(?:\s*,\s*\w+)*)\s*:\s*\w+/g)) for (const n of m[1].split(",")) declared.add(n.trim().toLowerCase());
  for (const m of code.matchAll(/^\s*([A-Za-z_]\w*)\s*=\s*[^=]/gm)) declared.add(m[1].toLowerCase());
  const plain = code.replace(/\$[0-9A-Fa-f]+/g, " ").replace(/#\d+/g, " ").replace(/\b\d+\b/g, " ");
  const unknown = new Set();
  for (const m of plain.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) {
    const w = m[0].toLowerCase();
    if (KEYWORDS.has(w) || declared.has(w) || apiNames.has(w)) continue;
    unknown.add(m[0]);
  }
  for (const u of [...unknown].sort()) out.push("undocumented identifier " + u + " (not in docs/parts/WP-004/xedit-api.md)");
  return out;
}

const { pos, flags } = parseArgs();
const dir = fromRoot(pos[0] || "tools/xedit");
const rules = JSON.parse(readText(fromRoot("tools/pc/xedit/readonly-rules.json")));
const api = documented();
const failures = [];
if (api.size < 20) failures.push("docs/parts/WP-004/xedit-api.md lists only " + api.size + " identifiers");
const pas = existsSync(dir) ? readdirSync(dir).filter((f) => f.toLowerCase().endsWith(".pas")).sort() : [];
if (!pas.length) failures.push("no .pas files in " + rel(dir));
const found = [];
for (const f of pas) {
  const file = path.join(dir, f);
  for (const p of problems(file, api, rules)) found.push(f + ": " + p);
  const r = spawnSync(pythonCmd(), ["-X", "utf8", fromRoot("tools/pc/sktr_xedit.py"), "check-script", file], { encoding: "utf8", cwd: REPO_ROOT });
  if (r.error) failures.push("cannot run Python: " + r.error.message);
  else if (r.status !== 0) found.push(f + ": sktr_xedit.py check-script says WRITES (" + (r.stdout + r.stderr).trim().split(/\r?\n/).join(" | ") + ")");
  else if (!/ READ-ONLY\s*$/m.test(r.stdout)) found.push(f + ": sktr_xedit.py check-script gave no verdict");
}
if (flags["--must-flag"]) {
  const want = readText(path.join(dir, "expected.txt")).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!want.length) failures.push("expected.txt is empty");
  for (const w of want) if (!found.some((p) => p.includes(w))) failures.push("control not flagged: " + w + " (got " + JSON.stringify(found) + ")");
  finish(failures, "CONTROL FLAGGED", found.map((p) => "flagged: " + p));
} else {
  for (const want of ["SkTr_DumpRecords.pas", "SkTr_DumpPlugin.pas", "SkTr_HeaderGate.pas"])
    if (!pas.includes(want)) failures.push("missing " + want);
  finish([...failures, ...found], "XEDIT DRAFTS OK", ["scripts checked: " + pas.join(", "), "documented identifiers: " + api.size]);
}
