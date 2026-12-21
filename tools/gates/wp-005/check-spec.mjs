#!/usr/bin/env node
// leaf-wp-005.1: the WP-005 record specs (plugin/records, planned by the generator's own planner) against the Papyrus
// scripts (scripts/Source/SkTr) and MASTER-PLAN section 2.10 (snapshot). Findings (code: where: message):
//  E_QUEST_SET     the plan lacks one of the eleven quests of the section 2.10 table, or another SkTr_ quest is start game
//                  enabled (WP-006 edit, 2026-12-10: SkTr_DebugCmd is ours but not a core quest; only the eleven are
//                  checked for shape and scripts below)
//  E_QUEST_SHAPE   a core quest is not "start game enabled and nothing else": flags other than [StartGameEnabled], a
//                  name, a quest type, stages, objectives, aliases or fragments (hidden: nothing can show in the journal)
//  E_SCRIPTS       a quest does not carry exactly its scripts: SkTr_<X> carries SkTr:<X>Quest or SkTr:<X> (section 2.4
//                  naming), SkTr_Core also SkTr:Log; the script must exist and the managers must extend
//                  SkTr:Core:ManagerQuest
//  E_MISSING_FILL  a Mandatory property of an attached script (or its parents) has no value
//  E_UNKNOWN_PROP  a value names a property the script does not declare (or that is AutoReadOnly or Hidden)
//  E_FILL_TYPE     a value does not fit the property type: GlobalVariable -> a Global, Message -> a Message,
//                  Quest -> a Quest, SkTr:<Script> -> a Quest record that carries that script (or a child of it);
//                  WP-006 edit: ObjectReference -> a placed ref, ActorBase -> an Npc, Keyword -> a Keyword,
//                  TerminalMenu -> a TerminalMenu; Bool/Int/Float/String -> a value of that type
//  E_ARRAY_FILL    an array property is filled (the generator writes no list properties; WP-006 fills them in the CK)
//  E_ORDER         a script's properties are not in name order (Spriggit 0.41 writes them sorted, PE-3)
//  E_MESSAGE       SkTr_MSG_Debug_Loaded is not a HUD notice owned by SkTr_Core (a load must never wait on a button),
//                  or SkTr_MSG_VersionMismatch is not a message box with a button owned by SkTr_Core
//  E_DEBUG_ID      SkTr:Debug.DebugQuestLocalID() does not return SkTr_Debug's locked local FormID
// Usage: node check-spec.mjs [--specs plugin/records] [--fixture] [--must-flag CODE,CODE...]
//   --fixture: plan with a temp lock (a fixture spec folder has no committed lock)
//   --must-flag: positive control; prints CONTROL FLAGGED <codes> only if every listed code is raised.
import { readText, finish, blocks } from "./lib.mjs";
import { makePlan, byEdid, refEdid, plan210, scriptTable, fillable, isA } from "./plan-lib.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : d; };
const specs = opt("--specs", "plugin/records");
const mustFlag = (opt("--must-flag", "") || "").split(",").filter(Boolean);
const findings = [];
const flag = (code, where, msg) => findings.push(`${code}: ${where}: ${msg}`);

let planned;
try { planned = makePlan({ specs, lock: argv.includes("--fixture") ? null : "plugin/records/formids.lock.json" }); }
catch (e) { console.error("FAIL: " + e.message); process.exit(1); }
const { plan } = planned;
const recs = byEdid(plan);
const { table } = plan210();
const scripts = scriptTable();

// ---- the quest set and shape
const allQuests = plan.records.filter((r) => r.kind === "Quest" && /^SkTr_/.test(r.editorId));
const quests = allQuests.filter((r) => table.includes(r.editorId));
const qn = quests.map((q) => q.editorId).sort();
if (qn.join(",") !== [...table].sort().join(",")) flag("E_QUEST_SET", "plan", `core quests ${qn.join(" ")}; section 2.10 lists ${table.join(" ")}`);
for (const q of allQuests) if (!table.includes(q.editorId) && q.flags.includes("StartGameEnabled"))
  flag("E_QUEST_SET", q.editorId, "is start game enabled but not one of the section 2.10 quests");
for (const q of quests) {
  const w = q.editorId;
  if (JSON.stringify(q.flags) !== JSON.stringify(["StartGameEnabled"])) flag("E_QUEST_SHAPE", w, `flags ${JSON.stringify(q.flags)} (want exactly [StartGameEnabled])`);
  if (q.name) flag("E_QUEST_SHAPE", w, `has a name "${q.name}" (a hidden quest has none)`);
  if (q.questType !== "None") flag("E_QUEST_SHAPE", w, `quest type ${q.questType}`);
  if (q.stages.length || q.objectives.length) flag("E_QUEST_SHAPE", w, `${q.stages.length} stages, ${q.objectives.length} objectives (journal entries)`);
  if (q.aliases.length) flag("E_QUEST_SHAPE", w, `${q.aliases.length} aliases (the M0 shells have none; P-10)`);
  if (q.fragments.length || q.fragmentScript) flag("E_QUEST_SHAPE", w, "has stage fragments");
}

// ---- scripts per quest and their properties
for (const q of quests) {
  const sys = q.editorId.replace(/^SkTr_/, "");
  const names = q.scripts.map((s) => s.name);
  const main = names.find((n) => n === `SkTr:${sys}Quest` || n === `SkTr:${sys}`);
  const want = q.editorId === "SkTr_Core" ? [main, "SkTr:Log"] : [main];
  if (!main || names.length !== want.length || !want.every((n) => names.includes(n)))
    flag("E_SCRIPTS", q.editorId, `carries ${names.join(", ") || "no script"}; want SkTr:${sys}Quest or SkTr:${sys}` + (q.editorId === "SkTr_Core" ? " and SkTr:Log" : ""));
  for (const n of names) {
    const s = scripts[n.toLowerCase()];
    if (!s) { flag("E_SCRIPTS", q.editorId, `script ${n} has no source in scripts/Source/SkTr`); continue; }
    if (q.editorId !== "SkTr_Core" && n === main && !isA(scripts, n, "SkTr:Core:ManagerQuest")) flag("E_SCRIPTS", q.editorId, `${n} does not extend SkTr:Core:ManagerQuest`);
  }
  for (const sc of q.scripts) {
    const where = `${q.editorId}/${sc.name}`;
    if (!scripts[sc.name.toLowerCase()]) continue;
    const can = fillable(scripts, sc.name);
    const canBy = Object.fromEntries(can.map((p) => [p.name.toLowerCase(), p]));
    const given = sc.properties.map((p) => p.name);
    const sorted = [...given].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    const sortedCi = [...given].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase(), "en"));
    if (given.join(",") !== sorted.join(",") || given.join(",") !== sortedCi.join(",")) flag("E_ORDER", where, `properties ${given.join(", ")} are not in name order (PE-3)`);
    for (const p of sc.properties) {
      const decl = canBy[p.name.toLowerCase()];
      if (!decl) { flag("E_UNKNOWN_PROP", where, `${p.name} is not a fillable property of ${sc.name}`); continue; }
      if (decl.type.endsWith("[]")) { flag("E_ARRAY_FILL", where, `${p.name} is an array`); continue; }
      const t = decl.type.toLowerCase();
      const plain = { bool: "bool", int: "int", float: "float", string: "string" }[t];
      if (plain) { if (p.type !== plain) flag("E_FILL_TYPE", where, `${p.name} (${decl.type}) given a ${p.type}`); continue; }
      if (p.type !== "object") { flag("E_FILL_TYPE", where, `${p.name} (${decl.type}) given a ${p.type}`); continue; }
      const target = refEdid(plan, p.value);
      const rec = target && recs[target];
      if (!rec) { flag("E_FILL_TYPE", where, `${p.name} points at ${p.value}, which is not one of our records`); continue; }
      let ok;
      if (t === "globalvariable") ok = rec.kind === "Global";
      else if (t === "message") ok = rec.kind === "Message";
      else if (t === "quest") ok = rec.kind === "Quest";
      else if (t === "form") ok = true;
      else if (t === "objectreference") ok = rec.kind === "PlacedObject";
      else if (t === "actorbase") ok = rec.kind === "Npc";
      else if (t === "keyword") ok = rec.kind === "Keyword";
      else if (t === "terminalmenu") ok = rec.kind === "TerminalMenu";
      else if (t.startsWith("sktr:")) ok = rec.kind === "Quest" && rec.scripts.some((x) => isA(scripts, x.name, decl.type));
      else ok = false;
      if (!ok) flag("E_FILL_TYPE", where, `${p.name} (${decl.type}) points at ${rec.editorId} (${rec.kind}${rec.scripts ? " with " + rec.scripts.map((x) => x.name).join(", ") : ""})`);
    }
    const filled = new Set(sc.properties.map((p) => p.name.toLowerCase()));
    for (const p of can) if (p.mandatory && !filled.has(p.name.toLowerCase())) flag("E_MISSING_FILL", where, `Mandatory ${p.type} ${p.name} (declared in ${p.owner}) has no value`);
  }
}

// ---- messages
const dbg = recs.SkTr_MSG_Debug_Loaded, mm = recs.SkTr_MSG_VersionMismatch;
const owner = (m) => refEdid(plan, m && m.ownerQuest);
if (!dbg || dbg.flags.includes("MessageBox") || dbg.buttons.length || owner(dbg) !== "SkTr_Core") flag("E_MESSAGE", "SkTr_MSG_Debug_Loaded", "must exist as a HUD notice (no MessageBox flag, no buttons) owned by SkTr_Core");
if (!mm || !mm.flags.includes("MessageBox") || mm.buttons.length < 1 || owner(mm) !== "SkTr_Core") flag("E_MESSAGE", "SkTr_MSG_VersionMismatch", "must exist as a message box with a button, owned by SkTr_Core");

// ---- SkTr:Debug's own local ID
const dq = recs.SkTr_Debug, ds = scripts["sktr:debug"];
if (dq && ds) {
  const fn = blocks(ds.text).find((b) => b.name === "DebugQuestLocalID");
  const lit = fn && fn.body.map((l) => l.code).join("\n").match(/Return\s+0x([0-9A-Fa-f]+)/);
  const want = parseInt(dq.formId, 16) & 0xffff;
  if (!lit || parseInt(lit[1], 16) !== want) flag("E_DEBUG_ID", "SkTr:Debug.DebugQuestLocalID", `returns ${lit ? "0x" + lit[1] : "nothing"}; SkTr_Debug is locked at ${dq.formId} (local 0x${want.toString(16).toUpperCase().padStart(4, "0")})`);
}

const codes = [...new Set(findings.map((f) => f.split(":")[0]))].sort();
if (mustFlag.length) {
  const missing = mustFlag.filter((c) => !codes.includes(c));
  for (const f of findings) console.log(f);
  finish(missing.map((c) => "control not flagged: " + c), `CONTROL FLAGGED ${mustFlag.join(",")}`);
} else {
  console.log(`${planned.out}; quests=${quests.length} scripts=${quests.reduce((n, q) => n + q.scripts.length, 0)} fills=${quests.reduce((n, q) => n + q.scripts.reduce((k, s) => k + s.properties.length, 0), 0)}`);
  finish(findings, "WP-005 SPEC MATCHES SCRIPTS");
}
