// leaf-wp-037.1:G9 and G10. The SF1Edit Pascal scripts are read-only: after comments and string literals are
// removed, no call adds, removes or changes a record, element, flag or master, saves a plugin, or touches a
// file; a string list may only be saved under ProgramPath + 'SkTr-reports\' (never with ..). The rules come
// from tools/pc/xedit/readonly-rules.json; this scan is independent of sktr_xedit.py check-script, and both
// must agree.
//   <dir>          folder of .pas files
//   --must-flag    positive control: every name in <dir>/expected.txt must be flagged (prints CONTROL FLAGGED)
import path from "node:path";
import { readdirSync, existsSync } from "node:fs";
import { py, tool, readText, readLines, finish, positional, REPO_ROOT, PC, rel } from "./lib.mjs";

const dir = path.resolve(REPO_ROOT, positional()[0] || "tools/pc/xedit");
const mustFlag = process.argv.includes("--must-flag");
const rules = JSON.parse(readText(path.join(PC, "xedit", "readonly-rules.json")));

function stripPascal(text, keepStrings = false) {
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

function violations(text) {
  const found = [];
  const forbidden = new Set(rules.forbidden.map((w) => w.toLowerCase()));
  const unless = new Set(rules.forbiddenUnlessMethod.map((w) => w.toLowerCase()));
  const code = stripPascal(text);
  for (const m of code.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) {
    const w = m[0].toLowerCase();
    const isMethod = code.slice(0, m.index).trimEnd().endsWith(".");
    const callNext = code.slice(m.index + m[0].length).trimStart().startsWith("(");
    if (forbidden.has(w)) found.push(m[0]);
    else if (unless.has(w) && !isMethod && callNext) found.push(m[0] + "(");
  }
  const withStrings = stripPascal(text, true);
  const prefix = rules.saveToFilePrefix.toLowerCase();
  for (const m of withStrings.matchAll(/savetofile\s*\(/gi)) {
    const a = withStrings.slice(m.index + m[0].length).trimStart();
    const arg = a.slice(0, a.indexOf(")") < 0 ? a.length : a.indexOf(")")).toLowerCase();
    if (!arg.startsWith(prefix) || arg.includes("..")) found.push("SaveToFile");
  }
  return found;
}

const failures = [];
const pas = existsSync(dir) ? readdirSync(dir).filter((f) => f.toLowerCase().endsWith(".pas")).sort() : [];
if (!pas.length) failures.push("no .pas files in " + rel(dir));
if (mustFlag) {
  const want = readLines(path.join(dir, "expected.txt")).map((l) => l.trim()).filter(Boolean);
  const flagged = pas.flatMap((f) => violations(readText(path.join(dir, f))));
  for (const w of want) if (!flagged.some((g) => g.toLowerCase() === w.toLowerCase())) failures.push("control not flagged: " + w);
  // names inside comments and strings, and the .Add method of a string list, must not count
  const n = (name) => flagged.filter((g) => g.toLowerCase() === name.toLowerCase()).length;
  if (n("SetEditValue") !== 1 || n("AddNewFile") !== 1) failures.push("a name in a comment or string was counted: " + JSON.stringify(flagged));
  if (n("Add(") !== 1) failures.push("the .Add method of a string list was flagged, or Add( was missed: " + JSON.stringify(flagged));
  for (const f of pas) {
    const r = py([tool("sktr_xedit.py"), "check-script", path.join(dir, f)]);
    if (r.code !== 6 || !/ WRITES$/m.test(r.out)) failures.push("sktr_xedit.py check-script did not flag " + f + ": " + r.all);
  }
  finish(failures, "CONTROL FLAGGED");
} else {
  for (const name of ["SkTr_Report.pas", "SkTr_ListHoldingCellLinks.pas", "SkTr_DumpText.pas", "SkTr_DumpCrewLoot.pas", "SkTr_VanillaQuestRewards.pas"])
    if (!pas.includes(name)) failures.push("plan/03 §4.1 script missing: " + name);
  for (const f of pas) {
    const v = violations(readText(path.join(dir, f)));
    if (v.length) failures.push(f + " writes: " + v.join(", "));
    const r = py([tool("sktr_xedit.py"), "check-script", path.join(dir, f)]);
    if (r.code !== 0 || !/ READ-ONLY$/m.test(r.out)) failures.push("sktr_xedit.py check-script disagrees on " + f + ": " + r.all);
    if (!/SaveToFile\(ProgramPath \+ 'SkTr-reports\\/.test(readText(path.join(dir, f)))) failures.push(f + " does not write its report to SkTr-reports");
  }
  finish(failures, "XEDIT SCRIPTS READ-ONLY");
}
