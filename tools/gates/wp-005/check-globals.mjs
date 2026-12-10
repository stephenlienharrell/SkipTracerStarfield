#!/usr/bin/env node
// leaf-wp-005.1: WP-005 Outputs "SkTr_G_DebugMode; settings globals and flags; DataVersion = 1" (MASTER-PLAN sections 2.6,
// 2.8, 2.9; RT-30; TP-35), from the generator's plan of plugin/records and the scripts. Findings:
//  E_FLAG        a layer flag named in the section 2.9 snapshot is missing, is Constant, or does not ship 0; or
//                SkTr:Settings does not map every flag (LayerGlobal, LayerName) and LAYER_COUNT differs from the count
//  E_SETTING     a section 2.9 setting (frequency, cooldown, start milestone, pause, quest-safe) has no global, or a
//                multiplier does not default to 1.0
//  E_DEBUGMODE   SkTr_G_DebugMode is missing, Constant, or not 0 (release gate TP-35)
//  E_VERSION     SkTr_G_PluginVersion is not Constant or differs from SkTr:CoreQuest.SCRIPT_VERSION (RT-30), or
//                DATA_VERSION is not 1 (WP-005: DataVersion = 1 with one empty step)
//  E_LOGLEVEL    SkTr_G_LogLevel is missing or outside 0..4
//  E_ORPHAN      a SkTr_G_ global no script property points at, or a GlobalVariable property of an attached script
//                that points at no SkTr_G_ global
// Usage: node check-globals.mjs [--specs plugin/records] [--snapshot tests/gates/WP-005/plan-2.9-snapshot.md] [--fixture]
//        [--must-flag CODE,...]
import { readText, fromRoot, finish } from "./lib.mjs";
import { makePlan, byEdid, refEdid, scriptTable } from "./plan-lib.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : d; };
const mustFlag = (opt("--must-flag", "") || "").split(",").filter(Boolean);
const findings = [];
const flag = (code, where, msg) => findings.push(`${code}: ${where}: ${msg}`);

let planned;
try { planned = makePlan({ specs: opt("--specs", "plugin/records"), lock: argv.includes("--fixture") ? null : "plugin/records/formids.lock.json" }); }
catch (e) { console.error("FAIL: " + e.message); process.exit(1); }
const { plan } = planned;
const recs = byEdid(plan);
const scripts = scriptTable();
const snap = readText(fromRoot(opt("--snapshot", "tests/gates/WP-005/plan-2.9-snapshot.md")));
const flags = [...new Set([...snap.matchAll(/`(SkTr_G_Flag_[A-Za-z]+)`/g)].map((m) => m[1]))];
// "_OpenSeason" style short forms after the first full name
const first = snap.match(/`(SkTr_G_Flag_)[A-Za-z]+`((?:,\s*`_[A-Za-z]+`)+)/);
if (first) for (const m of first[2].matchAll(/`_([A-Za-z]+)`/g)) if (!flags.includes(first[1] + m[1])) flags.push(first[1] + m[1]);
if (flags.length < 2) { console.error("FAIL: no layer flags found in the snapshot"); process.exit(1); }

const glob = (e) => recs[e] && recs[e].kind === "Global" ? recs[e] : null;
for (const f of flags) {
  const g = glob(f);
  if (!g) flag("E_FLAG", f, "missing");
  else if (g.constant || g.value !== 0) flag("E_FLAG", f, `value ${g.value} constant=${g.constant} (unfinished layers ship off: 0, writable)`);
}
const settingsSrc = scripts["sktr:settings"] ? scripts["sktr:settings"].text : "";
for (const f of flags) {
  if (!new RegExp(`Return\\s+${f}\\b`).test(settingsSrc)) flag("E_FLAG", "SkTr:Settings.LayerGlobal", `does not return ${f}`);
}
const lc = (scripts["sktr:settings"] ? scripts["sktr:settings"].props : []).find((p) => p.name === "LAYER_COUNT");
if (!lc || Number(lc.value) !== flags.length) flag("E_FLAG", "SkTr:Settings.LAYER_COUNT", `${lc ? lc.value : "missing"}; the snapshot names ${flags.length} flags`);

const SETTINGS = [["frequency", "SkTr_G_Freq", 1.0], ["cooldown", "SkTr_G_Cooldown", 1.0], ["start milestone", "SkTr_G_StartMilestone", null],
  ["pause", "SkTr_G_Paused", null], ["quest-safe", "SkTr_G_QuestSafe", null]];
for (const [word, e, def] of SETTINGS) {
  if (!snap.toLowerCase().includes(word)) continue;
  const g = glob(e);
  if (!g) flag("E_SETTING", e, `no global for "${word}"`);
  else if (def !== null && g.value !== def) flag("E_SETTING", e, `defaults to ${g.value}, want ${def}`);
  else if (g.constant) flag("E_SETTING", e, "is Constant (a setting must be writable)");
}

const dm = glob("SkTr_G_DebugMode");
if (!dm || dm.constant || dm.value !== 0) flag("E_DEBUGMODE", "SkTr_G_DebugMode", dm ? `value ${dm.value} constant=${dm.constant}` : "missing");

const core = scripts["sktr:corequest"];
const sv = core && core.props.find((p) => p.name === "SCRIPT_VERSION");
const dv = core && core.props.find((p) => p.name === "DATA_VERSION");
const pv = glob("SkTr_G_PluginVersion");
if (!pv || !pv.constant) flag("E_VERSION", "SkTr_G_PluginVersion", pv ? "not Constant" : "missing");
if (pv && sv && pv.value !== Number(sv.value)) flag("E_VERSION", "SkTr_G_PluginVersion", `${pv.value} differs from SCRIPT_VERSION ${sv.value}`);
if (!sv) flag("E_VERSION", "SkTr:CoreQuest", "no SCRIPT_VERSION");
if (!dv || Number(dv.value) !== 1) flag("E_VERSION", "SkTr:CoreQuest.DATA_VERSION", dv ? dv.value : "missing");

const ll = glob("SkTr_G_LogLevel");
if (!ll || ll.value < 0 || ll.value > 4 || ll.constant) flag("E_LOGLEVEL", "SkTr_G_LogLevel", ll ? `value ${ll.value} constant=${ll.constant}` : "missing");

// every SkTr_G_ global is the target of some script property, and every GlobalVariable property points at one
const targets = new Set();
for (const r of plan.records.filter((x) => x.kind === "Quest")) for (const s of r.scripts) for (const p of s.properties) {
  const t = refEdid(plan, p.value);
  const sc = scripts[s.name.toLowerCase()];
  const decl = sc && sc.props.find((x) => x.name.toLowerCase() === p.name.toLowerCase());
  if (t) targets.add(t);
  if (decl && decl.type.toLowerCase() === "globalvariable" && !(t && /^SkTr_G_/.test(t))) flag("E_ORPHAN", `${r.editorId}/${s.name}.${p.name}`, "GlobalVariable property points at no SkTr_G_ global");
}
for (const g of plan.records.filter((x) => x.kind === "Global")) if (!targets.has(g.editorId)) flag("E_ORPHAN", g.editorId, "no script property points at it");

const codes = [...new Set(findings.map((f) => f.split(":")[0]))].sort();
if (mustFlag.length) {
  for (const f of findings) console.log(f);
  finish(mustFlag.filter((c) => !codes.includes(c)).map((c) => "control not flagged: " + c), `CONTROL FLAGGED ${mustFlag.join(",")}`);
} else {
  console.log(`globals=${plan.records.filter((x) => x.kind === "Global").length} flags=${flags.length} script_version=${sv && sv.value} data_version=${dv && dv.value}`);
  finish(findings, "GLOBALS AND SETTINGS OK");
}
