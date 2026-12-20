#!/usr/bin/env node
// leaf-wp-006.1 / leaf-wp-006.2 (WP-006 clause: with SkTr_G_DebugMode at 0 every verb changes nothing and logs one refusal
// line, and no player-reachable dialogue, terminal or activator outside the test cell calls SkTr:Debug). Static part;
// the runtime refusals are check-debug-log.mjs refused on the bor log. Findings (code: where: message):
//  E_GATE         SkTr:Debug's entry points do not all pass the debug-mode check first: Submit, RunNow and RunVerb must
//                 open with "If SkTr_G_DebugMode.GetValueInt() != 1" -> Log.DbgRefused -> Return; Run, RunCode and the
//                 terminal event may only reach verbs through Submit (queued) or RunNow (at once, WP-006 b11: the
//                 terminal menu holds Papyrus timers), and Run (cgf, FH-9) through Submit alone; Dispatch is called by
//                 RunVerb alone, RunVerb by DrainQueue and RunNow alone, DrainQueue from OnTimer alone, RunNow and
//                 Submit's other way by Deliver, Deliver by RunCode alone
//  E_CALLER       a script other than SkTr:Debug, SkTr:Test:* and the SkTr_DebugCmd stage fragments calls a debug entry
//                 point (Run, Submit, RunNow, Deliver, RunVerb, RunCode, RunTerminalItem, Dispatch, DrainQueue)
//  E_TERMINAL     a debug terminal menu (SkTr_TMLM_Debug*) is used by a terminal other than SkTr_TERM_Debug, linked from a
//                 menu that is not a debug menu, or SkTr_TERM_Debug is placed outside SkTr_TestCell
//  E_DIALOGUE     a dialogue topic belongs to SkTr_Debug or SkTr_DebugCmd (a player could reach it through dialogue)
//  E_SPRIGGIT     (--spriggit <dir>, bor) an exported record file names a debug record's FormKey but is not one of the
//                 allowed records (the debug records themselves, SkTr_Core, which holds the DebugQuest property, and the
//                 test cell)
// Usage: node check-reach.mjs [--scripts <dir>] [--specs <dir> --fixture] [--spriggit <dir>] [--must-flag CODE,...]
import path from "node:path";
import { readdirSync, statSync, readFileSync, existsSync } from "node:fs";
import { walk, isPsc, readText, blocks, scriptName, finish, rel, REPO_ROOT } from "../wp-005/lib.mjs";
import { makePlan, byEdid, refEdid } from "../wp-005/plan-lib.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : d; };
const mustFlag = (opt("--must-flag", "") || "").split(",").filter(Boolean);
const findings = [];
const flag = (code, where, msg) => findings.push(`${code}: ${where}: ${msg}`);
const ENTRY = ["Run", "Submit", "RunNow", "Deliver", "RunVerb", "RunCode", "RunTerminalItem", "Dispatch", "DrainQueue"];
const ENTRY_RE = new RegExp(`\\b(${ENTRY.join("|")})\\s*\\(`, "g");

// ---- scripts
const srcDir = path.resolve(REPO_ROOT, opt("--scripts", "scripts/Source"));
const scripts = walk(srcDir, isPsc).map((f) => { const t = readText(f); const sn = scriptName(t); return { file: f, name: sn ? sn.name : "", blocks: blocks(t) }; });
const allowed = (n) => /^SkTr:Debug$/i.test(n) || /^SkTr:Test:/i.test(n) || /^Fragments:Quests:QF_SkTr_DebugCmd_[0-9A-F]{8}$/i.test(n);
for (const s of scripts) {
  if (allowed(s.name)) continue;
  for (const b of s.blocks) for (const l of b.body) for (const m of l.masked.matchAll(ENTRY_RE)) {
    // a call on another object (x.Run(...)) or a bare call to a function the script does not define itself
    const before = l.masked.slice(0, m.index);
    const onObj = /\.\s*$/.test(before);
    const ownFn = s.blocks.some((x) => x.name.toLowerCase() === m[1].toLowerCase());
    if (onObj || !ownFn) flag("E_CALLER", `${rel(s.file)}:${l.n}`, `${s.name} calls ${m[1]}() (debug entry point)`);
  }
}
const dbg = scripts.find((s) => /^SkTr:Debug$/i.test(s.name));
if (!dbg) flag("E_GATE", "scripts", "no SkTr:Debug script");
else {
  const fn = (n) => dbg.blocks.find((b) => b.name.toLowerCase() === n.toLowerCase());
  for (const n of ["Submit", "RunNow", "RunVerb"]) {
    const b = fn(n);
    const code = b ? b.body.map((l) => l.masked.trim()).filter(Boolean) : [];
    if (!b || !/^If SkTr_G_DebugMode\.GetValueInt\(\) != 1$/i.test(code[0] || "") || !/^Log\.DbgRefused\(/i.test(code[1] || "") || !/^Return$/i.test(code[2] || ""))
      flag("E_GATE", `SkTr:Debug.${n}`, "does not open with the debug-mode check, one refusal line and Return");
  }
  const callersOf = (target) => dbg.blocks.filter((b) => b.body.some((l) => new RegExp(`(^|[^.\\w])${target}\\s*\\(`, "i").test(l.masked))).map((b) => b.name);
  const want = { Dispatch: ["RunVerb"], RunVerb: ["DrainQueue", "RunNow"], DrainQueue: ["OnTimer"], RunNow: ["Deliver"], Deliver: ["RunCode"] };
  for (const [t, w] of Object.entries(want)) {
    const got = callersOf(t).filter((n) => n.toLowerCase() !== t.toLowerCase()).sort();
    if (got.join(",") !== [...w].sort().join(",")) flag("E_GATE", `SkTr:Debug.${t}`, `called by ${got.join(", ") || "nothing"} (want ${w.join(", ")})`);
  }
  for (const n of ["Run", "RunCode", "RunTerminalItem", "ObjectReference.OnTerminalMenuItemRun"]) {
    const b = fn(n);
    if (!b) { flag("E_GATE", `SkTr:Debug.${n}`, "missing"); continue; }
    const body = b.body.map((l) => l.masked).join("\n");
    if (/\b(RunVerb|Dispatch|DrainQueue|Do[A-Z]\w*)\s*\(/.test(body)) flag("E_GATE", `SkTr:Debug.${n}`, "reaches a verb without Submit or RunNow");
    if (n === "Run" && /\b(RunNow|Deliver|RunCode)\s*\(/.test(body)) flag("E_GATE", "SkTr:Debug.Run", "the cgf global reaches the way now (FH-9: cgf only queues)");
  }
}

// ---- records (plan)
let planned = null;
try { planned = makePlan({ specs: opt("--specs", "plugin/records"), lock: argv.includes("--fixture") ? null : "plugin/records/formids.lock.json" }); }
catch (e) { flag("E_TERMINAL", "plan", e.message.split("\n")[0]); }
let plan = planned ? planned.plan : { records: [], plugin: "" };
const recs = byEdid(plan);
const isDbgMenu = (e) => /^SkTr_TMLM_Debug/.test(e || "");
for (const r of plan.records) {
  if (r.kind === "Terminal" && isDbgMenu(refEdid(plan, r.menu)) && r.editorId !== "SkTr_TERM_Debug") flag("E_TERMINAL", r.editorId, "uses a debug menu");
  if (r.kind === "TerminalMenu" && !isDbgMenu(r.editorId))
    for (const it of r.items) if (isDbgMenu(refEdid(plan, it.submenu))) flag("E_TERMINAL", r.editorId, `item ${it.id} opens ${refEdid(plan, it.submenu)}`);
  if (r.kind === "PlacedObject" && refEdid(plan, r.base) === "SkTr_TERM_Debug" && refEdid(plan, r.cell) !== "SkTr_TestCell")
    flag("E_TERMINAL", r.editorId, `SkTr_TERM_Debug placed in ${refEdid(plan, r.cell)}`);
  if (r.kind === "DialogTopic" && ["SkTr_Debug", "SkTr_DebugCmd"].includes(refEdid(plan, r.quest))) flag("E_DIALOGUE", r.editorId, `topic of ${refEdid(plan, r.quest)}`);
}
const placedTerms = plan.records.filter((r) => r.kind === "PlacedObject" && refEdid(plan, r.base) === "SkTr_TERM_Debug").length;

// ---- Spriggit export (bor)
let spriggitFiles = 0;
const sp = opt("--spriggit");
if (sp) {
  const root = path.resolve(REPO_ROOT, sp);
  const dbgIds = ["SkTr_Debug", "SkTr_DebugCmd", "SkTr_TERM_Debug", ...plan.records.filter((r) => isDbgMenu(r.editorId)).map((r) => r.editorId)]
    .filter((e) => recs[e]).map((e) => ({ e, key: `${recs[e].formId}:` }));
  const okNames = [...dbgIds.map((d) => d.e), "SkTr_Core", "SkTr_TestCell", "SkTr_Harness"];
  const files = [];
  (function w(d) { for (const n of readdirSync(d)) { const p = path.join(d, n); if (statSync(p).isDirectory()) w(p); else files.push(p); } })(root);
  for (const f of files) {
    if (!/\.(ya?ml|json)$/i.test(f)) continue;
    spriggitFiles += 1;
    const text = readFileSync(f, "utf8");
    const hits = dbgIds.filter((d) => new RegExp(`\\b${d.key}SkipTracer\\.es[mp]\\b`, "i").test(text));
    if (!hits.length) continue;
    const relp = path.relative(root, f).replace(/\\/g, "/");
    if (!okNames.some((n) => relp.includes(n))) flag("E_SPRIGGIT", relp, `names ${hits.map((h) => h.e).join(", ")}`);
  }
  if (!spriggitFiles) flag("E_SPRIGGIT", sp, "no exported record files");
}

const codes = [...new Set(findings.map((f) => f.split(":")[0]))].sort();
if (mustFlag.length) {
  for (const f of findings) console.log(f);
  finish(mustFlag.filter((c) => !codes.includes(c)).map((c) => "control not flagged: " + c), `CONTROL FLAGGED ${mustFlag.join(",")}`);
} else {
  console.log(`scripts=${scripts.length} records=${plan.records.length} debug terminals placed=${placedTerms}` + (sp ? ` spriggit files=${spriggitFiles}` : ""));
  finish(findings, "DEBUG REACH OK");
}
