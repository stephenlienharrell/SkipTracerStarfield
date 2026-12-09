// leaf-prep-b1.1 G13: every dbg verb of plan/03 §8.1 (snapshot) and of the WP-006 block has a dispatch branch in
// SkTr:Debug and a row in docs/parts/WP-006/console-cheatsheet.md; the sheet's verbs equal the dispatch's verbs; every
// fallback code in SkTr:Debug.RunCode runs the verb the sheet's Codes table names, at stage code * 10; the SkTr_DebugCmd
// fragment draft has one stage per code; each terminal fragment calls a code the sheet lists.
// Usage: node check-verbs.mjs <plan03-8.1-snapshot.md> <wp-006-block.md>
import path from "node:path";
import { positional, finish, readText, readLines, fromRoot, blocks, SRC_SKTR, REPO_ROOT } from "../wp-005/lib.mjs";
import { cells } from "../wp-005/records-lib.mjs";

const [snapFile, blockFile] = positional();
const snap = readText(path.resolve(REPO_ROOT, snapFile || "tests/gates/WP-006/plan03-8.1-snapshot.md"));
const block = readText(path.resolve(REPO_ROOT, blockFile || "tests/gates/WP-006/wp-006-block.md"));
const problems = [];

// plan verbs: first column of the §8.1 table rows (backticked forms), and "dbg <verb>" in the WP-006 block
const planVerbs = new Set();
for (const line of snap.split(/\r?\n/)) {
  if (!/^\|\s*`/.test(line)) continue;
  // first cell: up to the first "|" outside backticks (the plan writes `flag <name> <0|1>` with a bare pipe)
  let tick = false, end = line.length;
  for (let i = 1; i < line.length; i++) { if (line[i] === "`") tick = !tick; else if (line[i] === "|" && !tick) { end = i; break; } }
  for (const m of line.slice(1, end).matchAll(/`([a-z_-]+)/g)) planVerbs.add(m[1]);
}
for (const m of block.matchAll(/`dbg ([a-z_-]+)/g)) planVerbs.add(m[1]);

const dbg = readText(path.join(SRC_SKTR, "Debug.psc"));
const fns = blocks(dbg);
const body = (n) => fns.find((b) => b.name === n).body.map((l) => l.code).join("\n");
const dispatchVerbs = new Set([...body("Dispatch").matchAll(/asVerb == "([a-z_-]+)"/g)].map((m) => m[1]));

const sheet = readLines(fromRoot("docs", "parts", "WP-006", "console-cheatsheet.md"));
let section = "";
const sheetVerbs = new Map(), codes = new Map();
for (const line of sheet) {
  const h = line.match(/^##\s+(.*)$/);
  if (h) { section = h[1]; continue; }
  const c = cells(line);
  if (!c || /^-+$/.test(c[0]) || /^(Verb|Code)$/.test(c[0])) continue;
  if (section === "Verbs" && c.length === 5) sheetVerbs.set(c[0], { code: c[2], line: c[4] });
  if (section.startsWith("Codes") && c.length === 3) codes.set(Number(c[0]), { stage: Number(c[1]), verb: c[2].split(/\s+/)[0] });
}

for (const v of planVerbs) {
  if (!dispatchVerbs.has(v)) problems.push(`plan verb ${v} has no dispatch branch in SkTr:Debug`);
  if (!sheetVerbs.has(v)) problems.push(`plan verb ${v} has no row in the cheat sheet`);
}
for (const v of dispatchVerbs) if (!sheetVerbs.has(v)) problems.push(`dispatch verb ${v} has no row in the cheat sheet`);
for (const v of sheetVerbs.keys()) if (!dispatchVerbs.has(v)) problems.push(`cheat-sheet verb ${v} is not dispatched by SkTr:Debug`);

// RunCode: code -> verb
const runCode = body("RunCode");
const codeVerb = new Map();
for (const m of runCode.matchAll(/aiCode == (\d+)\s*\n\s*(?:If [^\n]*\n\s*)?RunVerb\("([a-z_-]+)"/g)) codeVerb.set(Number(m[1]), m[2]);
for (const [code, verb] of codeVerb) {
  const row = codes.get(code);
  if (!row) { problems.push(`code ${code} (${verb}) is not in the cheat sheet's Codes table`); continue; }
  if (row.verb !== verb) problems.push(`code ${code}: SkTr:Debug runs ${verb}, the sheet says ${row.verb}`);
  if (row.stage !== code * 10) problems.push(`code ${code}: stage ${row.stage} (want ${code * 10})`);
  const vrow = sheetVerbs.get(verb);
  if (vrow && !vrow.code.split(/,\s*/).includes(String(code))) problems.push(`verb ${verb}: the Verbs table's code column "${vrow.code}" lacks ${code}`);
}
for (const code of codes.keys()) if (!codeVerb.has(code)) problems.push(`sheet code ${code} is not handled by SkTr:Debug.RunCode`);

const qf = readText(fromRoot("docs", "parts", "WP-006", "fragment-drafts", "Fragments", "Quests", "QF_SkTr_DebugCmd_FORMID.psc"));
const stages = [...qf.matchAll(/kmyQuest\.RunStage\((\d+)\)/g)].map((m) => Number(m[1]));
const want = [...codeVerb.keys()].map((c) => c * 10).sort((a, b) => a - b);
if (stages.join(",") !== want.join(",")) problems.push(`SkTr_DebugCmd fragment stages ${stages.join(",")} differ from the codes x 10 ${want.join(",")}`);
const term = readText(fromRoot("docs", "parts", "WP-006", "fragment-drafts", "Fragments", "Terminals", "TERM_SkTr_TMLM_Debug_FORMID.psc"));
for (const m of term.matchAll(/RunTerminalItem\((\d+)\)/g)) if (!codes.has(Number(m[1]))) problems.push(`terminal fragment calls code ${m[1]}, not in the Codes table`);

console.log(`plan verbs=${planVerbs.size} (${[...planVerbs].join(" ")}) dispatch=${dispatchVerbs.size} sheet=${sheetVerbs.size} codes=${codeVerb.size}`);
finish(problems, "VERBS COVERED");
