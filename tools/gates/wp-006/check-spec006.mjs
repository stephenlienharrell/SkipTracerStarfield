#!/usr/bin/env node
// leaf-wp-006.1: the WP-006 record specs (plugin/records/wp006-debug.yaml, wp006-cells.json and the SkTr_Debug fills in
// core.yaml), planned by the generator's own planner with the committed lock (--frozen), against the scripts and the
// WP-006 clauses. Findings (code: where: message):
//  E_BLOCK     a record of a WP-006 spec file is outside the WP-006 block 000A00..000AFF, or the frozen plan would change
//              the lock
//  E_CMD       SkTr_DebugCmd is not the TP-34 fallback quest: start game enabled, one of the section 2.10 quests, a name,
//              aliases or objectives; no AllowRepeatedStages; stages other than code*10 for the codes 1..27 each with the
//              one call RunStage(<stage>); fragments not cast to SkTr:Test:DebugCmd; or SkTr:Test:DebugCmd writes an
//              init line (anything but "If RestartAfterRun / Log.CmdReady() / EndIf" in OnQuestInit) or RestartAfterRun
//              is not filled False
//  E_ARGS      SkTr_G_DbgArg1..3 missing, not plain globals at 0, or not the globals SkTr:Debug and SkTr:Test:DebugCmd read
//  E_SCRIPTS   a quest carries a script with no source, or SkTr_DebugCmd does not carry the four SkTr:Test scripts
//  E_FILL      a property value names no record, the wrong kind, an array, or a Mandatory property is empty; or a
//              script's properties are not in name order (PE-3); SkTr:Debug's helper properties must point at
//              SkTr_DebugCmd, its terminal property at the one placed SkTr_TERM_Debug
//  E_PROBE     SkTr_Debug_AuditProbe is not a templated NPC that keeps its own keywords (Keywords not taken from the
//              template) and carries SkTr_KW_Spawned
// Usage: node check-spec006.mjs [--specs <dir> --fixture] [--must-flag CODE,...]
import { readText, finish, blocks } from "../wp-005/lib.mjs";
import { makePlan, byEdid, refEdid, plan210, scriptTable, fillable, isA } from "../wp-005/plan-lib.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : d; };
const mustFlag = (opt("--must-flag", "") || "").split(",").filter(Boolean);
const fixture = argv.includes("--fixture");
const findings = [];
const flag = (code, where, msg) => findings.push(`${code}: ${where}: ${msg}`);

let planned;
try { planned = makePlan({ specs: opt("--specs", "plugin/records"), lock: fixture ? null : "plugin/records/formids.lock.json" }); }
catch (e) { console.error("FAIL: E_BLOCK: plan: " + e.message.split("\n").slice(0, 4).join(" | ")); process.exit(1); }
const { plan } = planned;
if (!fixture && !/lockChanged=false/.test(planned.out)) flag("E_BLOCK", "lock", "the frozen plan reports a lock change");
const recs = byEdid(plan);
const scripts = scriptTable();
const { table } = plan210();

// ---- block: the WP-006 records (by EditorID families)
const WP006 = (e) => /^(SkTr_TestCell|SkTr_HoldingCell|SkTr_TERM_Debug|SkTr_TMLM_Debug|SkTr_DebugCmd$|SkTr_G_DbgArg[123]$|SkTr_G_DebugSay$|SkTr_KW_Spawned$|SkTr_Debug_AuditProbe$)/.test(e);
let n006 = 0;
for (const r of plan.records) if (WP006(r.editorId)) {
  n006 += 1;
  const id = parseInt(r.formId, 16);
  if (!fixture && !(id >= 0xa00 && id <= 0xaff)) flag("E_BLOCK", r.editorId, `FormID ${r.formId} is outside 000A00..000AFF`);
}

// ---- SkTr_DebugCmd
const cmd = recs.SkTr_DebugCmd;
const CODES = [...Array(27).keys()].map((i) => i + 1);
if (!cmd) flag("E_CMD", "plan", "no SkTr_DebugCmd");
else {
  if (cmd.flags.includes("StartGameEnabled")) flag("E_CMD", "SkTr_DebugCmd", "is start game enabled");
  if (!cmd.flags.includes("AllowRepeatedStages")) flag("E_CMD", "SkTr_DebugCmd", "lacks AllowRepeatedStages (the same stage twice in a row)");
  if (table.includes("SkTr_DebugCmd")) flag("E_CMD", "SkTr_DebugCmd", "is one of the section 2.10 quests");
  if (cmd.name || cmd.aliases.length || cmd.objectives.length) flag("E_CMD", "SkTr_DebugCmd", "has a name, aliases or objectives (it must stay hidden)");
  const st = cmd.stages.map((s) => s.index).join(",");
  if (st !== CODES.map((c) => c * 10).join(",")) flag("E_CMD", "SkTr_DebugCmd", `stages ${st} (want 10..270 by 10)`);
  if (cmd.fragments.length !== CODES.length) flag("E_CMD", "SkTr_DebugCmd", `${cmd.fragments.length} fragments (want ${CODES.length})`);
  const src = (planned.plan.fragmentSources || []).find((f) => f.quest === "SkTr_DebugCmd");
  if (src) {
    if (src.castTo !== "SkTr:Test:DebugCmd") flag("E_CMD", "SkTr_DebugCmd", `fragments cast to ${src.castTo}`);
    for (const f of src.fragments) {
      const stage = Number((f.function.match(/Stage_(\d{4})/) || [])[1]);
      if (f.call !== `RunStage(${stage})`) flag("E_CMD", "SkTr_DebugCmd", `stage ${stage} fragment calls ${f.call}`);
    }
  }
  const names = cmd.scripts.map((s) => s.name).sort();
  const want = ["SkTr:Test:Audit", "SkTr:Test:DebugCmd", "SkTr:Test:SayTable", "SkTr:Test:Sequences"];
  if (names.join(",") !== want.join(",")) flag("E_SCRIPTS", "SkTr_DebugCmd", `carries ${names.join(", ")} (want ${want.join(", ")})`);
  const dc = cmd.scripts.find((s) => s.name === "SkTr:Test:DebugCmd");
  const rar = dc && dc.properties.find((p) => p.name === "RestartAfterRun");
  if (!rar || rar.value !== false) flag("E_CMD", "SkTr_DebugCmd", "RestartAfterRun is not filled False (AllowRepeatedStages route)");
}
const dcs = scripts["sktr:test:debugcmd"];
if (dcs) {
  const init = blocks(dcs.text).find((b) => b.name === "OnQuestInit");
  const body = init ? init.body.map((l) => l.masked.trim()).filter(Boolean) : [];
  // WP-006 b11: an unconditional ready at quest start came before the first run line (the first setstage starts the
  // stopped quest); ready at start belongs to the stop-and-start route alone.
  if (body.join("|") !== "If RestartAfterRun|Log.CmdReady()|EndIf") flag("E_CMD", "SkTr:Test:DebugCmd.OnQuestInit", `does ${body.join("; ") || "nothing"} (want only "If RestartAfterRun / Log.CmdReady() / EndIf": no init line, TP-34, and no ready at a plain start)`);
}

// ---- argument globals
for (const n of [1, 2, 3]) {
  const g = recs[`SkTr_G_DbgArg${n}`];
  if (!g || g.kind !== "Global" || Number(g.value) !== 0 || g.constant) flag("E_ARGS", `SkTr_G_DbgArg${n}`, "missing, not 0 or constant");
}

// ---- scripts and fills of every quest the WP-006 specs touch
const fills = [];
for (const q of plan.records.filter((r) => r.kind === "Quest" && ["SkTr_Debug", "SkTr_DebugCmd"].includes(r.editorId))) {
  for (const sc of q.scripts) {
    const where = `${q.editorId}/${sc.name}`;
    if (!scripts[sc.name.toLowerCase()]) { flag("E_SCRIPTS", where, "no source in scripts/Source/SkTr"); continue; }
    const can = fillable(scripts, sc.name);
    const canBy = Object.fromEntries(can.map((p) => [p.name.toLowerCase(), p]));
    const given = sc.properties.map((p) => p.name);
    const sorted = [...given].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    const sortedCi = [...given].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase(), "en"));
    if (given.join(",") !== sorted.join(",") || given.join(",") !== sortedCi.join(",")) flag("E_FILL", where, "properties not in name order (PE-3)");
    for (const p of sc.properties) {
      fills.push(`${where}.${p.name}`);
      const decl = canBy[p.name.toLowerCase()];
      if (!decl) { flag("E_FILL", where, `${p.name} is not a fillable property`); continue; }
      if (decl.type.endsWith("[]")) { flag("E_FILL", where, `${p.name} is an array`); continue; }
      const t = decl.type.toLowerCase();
      if (["bool", "int", "float", "string"].includes(t)) { if (p.type !== t) flag("E_FILL", where, `${p.name} (${decl.type}) given a ${p.type}`); continue; }
      const target = refEdid(plan, p.value), rec = target && recs[target];
      if (!rec) { flag("E_FILL", where, `${p.name} names ${p.value}, not one of our records`); continue; }
      const ok = t === "globalvariable" ? rec.kind === "Global" : t === "quest" ? rec.kind === "Quest" : t === "keyword" ? rec.kind === "Keyword"
        : t === "actorbase" ? rec.kind === "Npc" : t === "objectreference" ? rec.kind === "PlacedObject" : t === "terminalmenu" ? rec.kind === "TerminalMenu"
        : t.startsWith("sktr:") ? rec.kind === "Quest" && rec.scripts.some((x) => isA(scripts, x.name, decl.type)) : false;
      if (!ok) flag("E_FILL", where, `${p.name} (${decl.type}) points at ${rec.editorId} (${rec.kind})`);
    }
    const filled = new Set(sc.properties.map((p) => p.name.toLowerCase()));
    for (const p of can) if (p.mandatory && !filled.has(p.name.toLowerCase())) flag("E_FILL", where, `Mandatory ${p.name} has no value`);
  }
}
const dbgq = recs.SkTr_Debug;
const dbgProps = dbgq ? Object.fromEntries(dbgq.scripts.find((s) => s.name === "SkTr:Debug").properties.map((p) => [p.name, refEdid(plan, p.value)])) : {};
for (const n of ["Audit", "Sequences", "SayTable", "SkTr_DebugCmd"]) if (dbgProps[n] !== "SkTr_DebugCmd") flag("E_FILL", "SkTr_Debug/SkTr:Debug", `${n} points at ${dbgProps[n] || "nothing"} (want SkTr_DebugCmd)`);
for (const n of [1, 2, 3]) if (dbgProps[`SkTr_G_DbgArg${n}`] !== `SkTr_G_DbgArg${n}`) flag("E_ARGS", "SkTr_Debug/SkTr:Debug", `SkTr_G_DbgArg${n} not filled with its global`);
const termRef = dbgProps.SkTr_TestCell_DebugTerminalRef && recs[dbgProps.SkTr_TestCell_DebugTerminalRef];
if (!termRef || refEdid(plan, termRef.base) !== "SkTr_TERM_Debug" || !termRef.flags.includes("Persistent")) flag("E_FILL", "SkTr_Debug/SkTr:Debug", "SkTr_TestCell_DebugTerminalRef is not the persistent placed SkTr_TERM_Debug");

// ---- audit probe
const probe = recs.SkTr_Debug_AuditProbe;
if (!probe || probe.kind !== "Npc" || !probe.template || (probe.useTemplateActors || []).includes("Keywords") || (probe.useTemplateActors || []).includes("Script")
  || !(probe.keywords || []).some((k) => refEdid(plan, k) === "SkTr_KW_Spawned")) flag("E_PROBE", "SkTr_Debug_AuditProbe", "must be a templated NPC with its own SkTr_KW_Spawned (no Keywords or Script from the template)");

const codes = [...new Set(findings.map((f) => f.split(":")[0]))].sort();
if (mustFlag.length) {
  for (const f of findings) console.log(f);
  finish(mustFlag.filter((c) => !codes.includes(c)).map((c) => "control not flagged: " + c), `CONTROL FLAGGED ${mustFlag.join(",")}`);
} else {
  console.log(`${planned.out}; wp006 records=${n006} fills=${fills.length}`);
  finish(findings, "WP-006 SPEC MATCHES SCRIPTS");
}
