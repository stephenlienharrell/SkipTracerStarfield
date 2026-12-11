// leaf-wp-006.1 (from leaf-prep-b1.1 G13): every dbg verb of plan/03 §8.1 (snapshot) and of the WP-006 block has a
// dispatch branch in SkTr:Debug and a row in docs/parts/WP-006/console-cheatsheet.md; the sheet's verbs equal the
// dispatch's verbs; every code in SkTr:Debug.RunCode submits the verb the sheet's Codes table names, at stage code * 10;
// the generated SkTr_DebugCmd fragment (scripts/Source/Fragments/Quests/QF_SkTr_DebugCmd_*.psc) has one stage per code;
// the planned debug terminal menus (plugin/records, through the generator's planner) carry every code exactly once as
// an item ID, every other item ID is 100 or more (page and back items, which SkTr:Debug ignores), and every page of
// SkTr_TMLM_Debug is reached from it.
// Usage: node check-verbs.mjs <plan03-8.1-snapshot.md> <wp-006-block.md>
import path from "node:path";
import { positional, finish, readText, readLines, fromRoot, blocks, SRC_SKTR, REPO_ROOT } from "../wp-005/lib.mjs";
import { cells } from "../wp-005/records-lib.mjs";
import { makePlan, refEdid } from "../wp-005/plan-lib.mjs";
import { readdirSync } from "node:fs";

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
for (const m of runCode.matchAll(/aiCode == (\d+)\s*\n\s*(?:If [^\n]*\n\s*)?Deliver\("([a-z_-]+)"/g)) codeVerb.set(Number(m[1]), m[2]);
for (const [code, verb] of codeVerb) {
  const row = codes.get(code);
  if (!row) { problems.push(`code ${code} (${verb}) is not in the cheat sheet's Codes table`); continue; }
  if (row.verb !== verb) problems.push(`code ${code}: SkTr:Debug runs ${verb}, the sheet says ${row.verb}`);
  if (row.stage !== code * 10) problems.push(`code ${code}: stage ${row.stage} (want ${code * 10})`);
  const vrow = sheetVerbs.get(verb);
  if (vrow && !vrow.code.split(/,\s*/).includes(String(code))) problems.push(`verb ${verb}: the Verbs table's code column "${vrow.code}" lacks ${code}`);
}
for (const code of codes.keys()) if (!codeVerb.has(code)) problems.push(`sheet code ${code} is not handled by SkTr:Debug.RunCode`);

const qdir = fromRoot("scripts", "Source", "Fragments", "Quests");
const qfFiles = readdirSync(qdir).filter((f) => /^QF_SkTr_DebugCmd_[0-9A-F]{8}\.psc$/i.test(f));
if (qfFiles.length !== 1) problems.push(`want one SkTr_DebugCmd fragment file in scripts/Source/Fragments/Quests, found ${qfFiles.length}`);
const qf = qfFiles.length ? readText(path.join(qdir, qfFiles[0])) : "";
const stages = [...qf.matchAll(/kmyQuest\.RunStage\((\d+)\)/g)].map((m) => Number(m[1]));
const want = [...codeVerb.keys()].map((c) => c * 10).sort((a, b) => a - b);
if (stages.join(",") !== want.join(",")) problems.push(`SkTr_DebugCmd fragment stages ${stages.join(",")} differ from the codes x 10 ${want.join(",")}`);
for (const m of qf.matchAll(/Function Fragment_Stage_(\d{4})_Item_00\(\)[\s\S]*?kmyQuest\.RunStage\((\d+)\)/g))
  if (Number(m[1]) !== Number(m[2])) problems.push(`fragment of stage ${Number(m[1])} runs RunStage(${m[2]})`);

// terminal menus from the plan
let plan;
try { ({ plan } = makePlan()); } catch (e) { problems.push(e.message); plan = { records: [] }; }
const menus = plan.records.filter((r) => r.kind === "TerminalMenu" && /^SkTr_TMLM_Debug/.test(r.editorId));
const root = menus.find((m) => m.editorId === "SkTr_TMLM_Debug");
if (!root) problems.push("no SkTr_TMLM_Debug in the plan");
const pages = new Set(root ? root.items.filter((i) => i.action === "submenu").map((i) => refEdid(plan, i.submenu)) : []);
const termCodes = [];
for (const m of menus) {
  if (m !== root && !pages.has(m.editorId)) problems.push(`${m.editorId} is not a page of SkTr_TMLM_Debug`);
  for (const it of m.items) {
    if (it.id >= 100) continue;
    if (it.action !== "displayText") problems.push(`${m.editorId} item ${it.id} is a ${it.action} item with a code ID (nav items use 100 and up)`);
    termCodes.push(it.id);
  }
}
const sortedTerm = [...termCodes].sort((a, b) => a - b);

// later codes (WP-006 b11: Papyrus timers are held while the terminal menu is open, so a terminal item runs its verb at
// once unless its verb does latent work): SkTr:Debug.RunsLater, the sheet's "Later codes:" line and the items whose
// screen says "Queued: ... runs when you close the terminal" name the same codes; every other item says "Sent: <verb>".
const laterScript = [...body("RunsLater").matchAll(/aiCode == (\d+)/g)].map((m) => Number(m[1])).sort((a, b) => a - b);
const laterLine = readText(fromRoot("docs", "parts", "WP-006", "console-cheatsheet.md")).match(/^Later codes: ([\d, ]+)/m);
const laterSheet = laterLine ? laterLine[1].split(/,\s*/).filter(Boolean).map(Number).sort((a, b) => a - b) : [];
const laterTerm = [];
for (const m of menus) for (const it of m.items) {
  if (it.id >= 100) continue;
  const verb = codeVerb.get(it.id) || "";
  const text = String(it.displayText || it.text2 || it.response || "");
  if (/^Queued: /.test(text) && /runs when you close the terminal/.test(text)) laterTerm.push(it.id);
  else if (!new RegExp(`^Sent: ${verb.replace(/[-]/g, "\\-")}\\b`).test(text)) problems.push(`terminal item ${it.id} screen "${text}" is neither "Sent: ${verb}..." nor "Queued: ... runs when you close the terminal"`);
}
laterTerm.sort((a, b) => a - b);
if (!laterScript.length) problems.push("SkTr:Debug.RunsLater names no code");
if (!laterLine) problems.push('the cheat sheet has no "Later codes:" line');
if (laterSheet.join(",") !== laterScript.join(",")) problems.push(`later codes: sheet ${laterSheet.join(",")} != SkTr:Debug.RunsLater ${laterScript.join(",")}`);
if (laterTerm.join(",") !== laterScript.join(",")) problems.push(`later codes: terminal "Queued" items ${laterTerm.join(",")} != SkTr:Debug.RunsLater ${laterScript.join(",")}`);
const wantCodes = [...codeVerb.keys()].sort((a, b) => a - b);
if (sortedTerm.join(",") !== wantCodes.join(",")) problems.push(`terminal item codes ${sortedTerm.join(",")} != RunCode codes ${wantCodes.join(",")} (each exactly once)`);

console.log(`plan verbs=${planVerbs.size} (${[...planVerbs].join(" ")}) dispatch=${dispatchVerbs.size} sheet=${sheetVerbs.size} codes=${codeVerb.size} stages=${stages.length} terminal=${termCodes.length} pages=${pages.size} later=${laterScript.join(",")}`);
finish(problems, "VERBS COVERED");
