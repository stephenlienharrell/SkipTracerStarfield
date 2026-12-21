#!/usr/bin/env node
// WP-011: static checks that the two test plugins' plans, the two Papyrus scripts, the session checker and the bor
// runner agree, so a bor session is not wasted on a mismatch. Reads the frozen plans in
// tests/gates/WP-011/fixtures/generator/ (check-fixture-plans keeps them equal to the specs).
// usage: node check-harness.mjs [--root .] [--device <psc>] [--auto <psc>] [--plan <json>] [--auto-plan <json>]
// Prints one line per finding and exits 1, else HARNESS CONSISTENT checks=<n>. --must-flag (positive control, with a
// mutated --plan/--auto/--auto-plan): prints HARNESS CONTROL FLAGGED <codes> only when there are findings.
import fs from "node:fs";
import path from "node:path";
import { CYCLES, ENTRIES, PAGE, SCRIPTED } from "./session-lib.mjs";

const a = process.argv.slice(2);
const opt = (k, d) => { const i = a.indexOf(k); return i >= 0 && i + 1 < a.length ? a[i + 1] : d; };
const root = opt("--root", ".");
const P = (p) => path.join(root, p);
const devPsc = fs.readFileSync(opt("--device", P("tests/gates/WP-011/bor/scripts/SkTr_Proto011_Device.psc")), "utf8");
const autoPsc = fs.readFileSync(opt("--auto", P("tests/gates/WP-011/bor/scripts/SkTr_Proto011_Auto.psc")), "utf8");
const plan = JSON.parse(fs.readFileSync(opt("--plan", P("tests/gates/WP-011/fixtures/generator/plan.json")), "utf8"));
const autoPlan = JSON.parse(fs.readFileSync(opt("--auto-plan", P("tests/gates/WP-011/fixtures/generator/auto-plan.json")), "utf8"));
const lock = JSON.parse(fs.readFileSync(P("tests/gates/WP-011/bor/proto/formids.lock.json"), "utf8"));
const runs = fs.readFileSync(P("tests/gates/WP-011/bor/wp011_runs.py"), "utf8");
const bad = [];
let checks = 0;
const want = (cond, msg) => { checks++; if (!cond) bad.push(msg); };

const TYPES = { int: ["Int"], float: ["Float"], bool: ["Bool"], string: ["String"] };
function props(psc) {
  const m = new Map();
  for (const x of psc.matchAll(/^\s*(\w+(?:\[\])?)\s+Property\s+(\w+)(?:\s*=\s*("[^"]*"|[\w.\-]+))?\s+(Auto(?:Const|ReadOnly)?|Auto\s+Const)?/gim)) m.set(x[2], { type: x[1], def: x[3] });
  return m;
}
function checkScript(label, psc, quest, scriptName) {
  const s = (quest.scripts || []).find((x) => x.name === scriptName);
  want(!!s, `E_SCRIPT: ${label}: quest ${quest.editorId} has no script ${scriptName}`);
  if (!s) return new Map();
  const declared = props(psc);
  const values = new Map();
  for (const p of s.properties) {
    values.set(p.name, p.value);
    const d = declared.get(p.name);
    want(!!d, `E_PROP: ${label}: the spec sets ${p.name}, the script declares no such property`);
    if (!d) continue;
    if (TYPES[p.type]) want(TYPES[p.type].includes(d.type), `E_PROP_TYPE: ${label}: ${p.name} is ${p.type} in the spec, ${d.type} in the script`);
    else want(!["Int", "Float", "Bool", "String"].includes(d.type), `E_PROP_TYPE: ${label}: ${p.name} is a form in the spec, ${d.type} in the script`);
  }
  const names = s.properties.map((p) => p.name);
  want(JSON.stringify(names) === JSON.stringify([...names].sort((x, y) => x.localeCompare(y, "en", { sensitivity: "base" }))), `E_PROP_ORDER: ${label}: properties not in name order (PE-3)`);
  return values;
}
const devQuest = plan.records.find((r) => r.kind === "Quest" && r.editorId === "SkTr_P011_Device");
const autoQuest = autoPlan.records.find((r) => r.kind === "Quest" && r.editorId === "SkTr_P011A_Harness");
want(!!devQuest && !!autoQuest, "E_QUEST: a plan lacks its quest");
const dv = devQuest ? checkScript("device", devPsc, devQuest, "SkTr_Proto011_Device") : new Map();
const av = autoQuest ? checkScript("auto", autoPsc, autoQuest, "SkTr_Proto011_Auto") : new Map();

// constants the session checker relies on
want(Number(dv.get("EntryCount")) === ENTRIES, `E_ENTRIES: device EntryCount ${dv.get("EntryCount")} is not ${ENTRIES}`);
want(Number(dv.get("PageSize")) === PAGE, `E_PAGE: device PageSize ${dv.get("PageSize")} is not ${PAGE}`);
want(Number(av.get("Cycles")) === CYCLES, `E_CYCLES: auto Cycles ${av.get("Cycles")} is not ${CYCLES}`);
const qid = parseInt(lock.ids.SkTr_P011_Device.formId, 16);
want(Number(av.get("DeviceQuestId")) === qid, `E_QUEST_ID: auto DeviceQuestId ${av.get("DeviceQuestId")} is not the lock's ${qid} (000C24)`);
want(av.get("DevicePlugin") === plan.esm, `E_PLUGIN: auto DevicePlugin ${av.get("DevicePlugin")} is not ${plan.esm}`);
// one user log for both scripts and the runner
const logs = new Set([dv.get("LogName"), av.get("LogName"), (devPsc.match(/String Property LogName = "(\w+)"/) || [])[1], (autoPsc.match(/String Property LogName = "(\w+)"/) || [])[1]]);
want(logs.size === 1 && runs.includes(`"${[...logs][0]}"`), `E_LOG: LogName differs between specs/scripts/runner: ${[...logs].join(",")}`);
want(runs.includes('DONE_S1 = r"SKTR\\|DONE\\|H011\\|"') && runs.includes('DONE_D = r"SKTR\\|DONE\\|H011D\\|"'), "E_DONE: the runner does not wait for SKTR|DONE|H011| / SKTR|DONE|H011D|");
// every scripted scenario the checker asks for is run by the auto script
for (const s of SCRIPTED) want(new RegExp(`ThreeRoutes\\("${s}"`).test(autoPsc), `E_SCENARIO: the auto script never runs scenario ${s}`);
// template items/bodies the script fills are template entries in the menus, with ID == list index
const menus = Object.fromEntries(plan.records.filter((r) => r.kind === "TerminalMenu").map((r) => [r.editorId, r]));
const propMenu = { MenuHome: "SkTr_P011_TMLM_Home", MenuPage1: "SkTr_P011_TMLM_Page1", MenuPage2: "SkTr_P011_TMLM_Page2", MenuDossier: "SkTr_P011_TMLM_Dossier" };
for (const [prop, edid] of Object.entries(propMenu)) {
  const m = menus[edid];
  want(!!m, `E_MENU: no menu ${edid}`);
  if (!m) continue;
  want(dv.get(prop) === `${m.formId}:${plan.plugin}`, `E_MENU_PROP: device ${prop} is ${dv.get(prop)}, not ${edid}`);
  for (const x of devPsc.matchAll(new RegExp(`${prop}\\.AddDynamicMenuItem\\(\\w+,\\s*(\\w+)`, "g"))) {
    const idx = /^\d+$/.test(x[1]) ? [Number(x[1])] : [0, 1];
    for (const i of idx) {
      const it = m.items[i];
      want(it && (it.flags || []).includes("TemplateItem") && it.id === i, `E_TEMPLATE_ITEM: ${edid} item index ${i} is not a template item with ID ${i}`);
    }
  }
  for (const x of devPsc.matchAll(new RegExp(`${prop}\\.AddDynamicBodyTextItem\\(\\w+,\\s*(\\d+)`, "g"))) {
    const b = m.bodyTexts[Number(x[1])];
    want(b && typeof b === "object" && b.template === true, `E_TEMPLATE_BODY: ${edid} body text ${x[1]} is not a template body text`);
  }
}
// engine rules for both scripts (BUILDER-COMMON): no var named Length, no on-screen debug text, no FAIL literal
for (const [label, psc] of [["device", devPsc], ["auto", autoPsc]]) {
  const code = psc.replace(/\{[\s\S]*?\}/g, "").replace(/;.*$/gm, "");
  want(!/\b(Int|Float|String|Bool|\w+\[\])\s+Length\b/i.test(code), `E_LENGTH: ${label}: a variable named Length`);
  want(!/Debug\.(Notification|MessageBox)/i.test(code), `E_DEBUG_UI: ${label}: Debug.Notification/MessageBox shows text on screen in screenshots`);
  want(!/"[^"]*\bFAIL\b[^"]*"/.test(code), `E_FAIL_LITERAL: ${label}: a FAIL string (sktr_game.py treats it as a harness failure)`);
  want(/Event OnQuestInit\(\)/i.test(code), `E_INIT: ${label}: no OnQuestInit`);
  // Starfield positions are metres (bor b22, WP-016/WP-018): an offset of 100 or more in a MoveTo/Place line is a
  // Skyrim-unit distance (70 times too far)
  for (const ln of code.split(/\r?\n/).filter((l) => /\.(MoveTo|MoveToOffset|PlaceAtMe|PlaceActorAtMe|PlaceShipAtMeOffset)\(/.test(l))) {
    const big = [...ln.matchAll(/(?<![\w.])(\d+\.\d+)/g)].map((m) => Number(m[1])).filter((n) => n >= 100);
    want(!big.length, `E_METRES: ${label}: offset ${big[0]} in "${ln.trim().slice(0, 80)}" is not metres`);
  }
}
for (const b of bad) console.log(b);
if (a.includes("--must-flag")) { if (bad.length) { console.log(`HARNESS CONTROL FLAGGED ${bad.map((b) => b.split(":")[0]).join(",")}`); process.exit(0); } console.error("FAIL control: the harness passes"); process.exit(1); }
if (bad.length) process.exit(1);
console.log(`HARNESS CONSISTENT checks=${checks}`);
