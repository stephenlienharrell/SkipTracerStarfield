#!/usr/bin/env node
// WP-018 leaf-wp-018.1 (cloud): the test plugin's spec, planned by the records generator (frozen lock), against the
// vanilla script it reuses and the vanilla keys it may name:
//   - each contract quest carries SFBGS003_SQ_Bounty_QuestScript; every property it sets is declared in the vanilla
//     source (tools/papyrus-check/.cache, the pinned public mirror, D220: read, never committed) with a matching kind
//     (ReferenceAlias/LocationAlias -> alias, Bool -> bool, Int -> int, Float -> float, other forms -> object); every
//     Mandatory property is set; each alias property names an alias of its own quest, of the matching type, with
//     BountyTargetAlias on alias 0 (the harness fills alias 0);
//   - the three global properties the script writes (spawn chance, bounties total, timestamp) point at our globals,
//     never at the vanilla ones; SFBGS003_TrackersAllianceSupportQuest is left unset;
//   - AlwaysAlive/AlwaysDead give one alive, one dead and one alive control contract;
//   - every vanilla FormKey the plan names is in tests/gates/WP-018/vanilla/vanilla-keys.txt (READ from the lookups);
//   - our factions relate only to our own factions (vanilla relations are set at run time, E-08); no NPC takes
//     factions or keywords from its template; the harness quest is start-game enabled and nothing else is.
//   - every record and lock entry lies in the WP-018 FormID block 001400-0014FF, which tools/records/records.config.json
//     reserves.
// Prints SPEC OK quests=<n> props=<n> keys=<n>. --plan <plan.json> checks a given plan instead of planning.
// --control (positive control): the same plan with three faults put in (BountyAlive's spawn chance pointed at the
// vanilla global FD00E090, a misspelt property, a vanilla key not in the list) must be flagged with E_VANILLA_GLOBAL,
// E_PROP_UNKNOWN and E_VANILLA_KEY; prints SPEC CONTROL FLAGGED.
import fs from "node:fs";
import path from "node:path";
import { REPO, WP, args, planProto, read, repo, reporter } from "./lib.mjs";

const { opt, has } = args();
const CONTROL = has("--control");
const r = reporter("SPEC OK", "SPEC CONTROL FLAGGED", has("--must-flag") || CONTROL);
let plan;
if (opt("--plan")) plan = JSON.parse(read(repo(opt("--plan"))));
else {
  const res = await planProto();
  if (res.error) { r.flag("E_PLAN", res.error); r.finish(); }
  plan = res.plan;
}
if (CONTROL) {
  const q = plan.records.find((x) => x.editorId === "SkTr_Proto018_BountyAlive");
  const props = q.scripts.find((s) => s.name === "SFBGS003_SQ_Bounty_QuestScript").properties;
  props.find((p) => p.name === "SFBGS003_Global_BountySpawnChance").value = "00E090:SFBGS003.esm";
  props.push({ name: "BountyTargetAlias2", type: "alias", value: { quest: `${q.formId}:${plan.plugin}`, alias: 0 } });
  const h = plan.records.find((x) => x.editorId === "SkTr_Proto018_Harness");
  h.scripts[0].properties.push({ name: "Extra", type: "object", value: "ABCDEF:Starfield.esm" });
}
const VSRC = path.join(REPO, "tools", "papyrus-check", ".cache", "vanilla", "Scripts", "Source", "SFBGS003_SQ_Bounty_QuestScript.psc");
if (!fs.existsSync(VSRC)) { r.flag("E_VANILLA", `${VSRC} missing (run node tools/papyrus-check/setup.mjs)`); r.finish(); }
const decl = {};
for (const m of read(VSRC).matchAll(/^\s*(\w+)\s+property\s+(\w+)([^\n]*)/gim)) decl[m[2].toLowerCase()] = { type: m[1], mandatory: /\bmandatory\b/i.test(m[3]), name: m[2] };
const kindOf = (t) => /^(ReferenceAlias|LocationAlias)$/i.test(t) ? "alias" : /^bool$/i.test(t) ? "bool" : /^int$/i.test(t) ? "int" : /^float$/i.test(t) ? "float" : /^string$/i.test(t) ? "string" : "object";
const OWN = String(plan.plugin || "SkTr_Proto_WP018.esp");
const recs = plan.records || [];
const byKey = Object.fromEntries(recs.map((x) => [`${x.formId}:${OWN}`, x]));
const keys = new Set(read(path.join(WP, "vanilla", "vanilla-keys.txt")).split(/\r?\n/).filter((l) => l && !l.startsWith("#")).map((l) => l.split("\t")[0]));
const OURS = (v) => typeof v === "string" && v.endsWith(":" + OWN);

const quests = recs.filter((x) => x.kind === "Quest" && (x.scripts || []).some((s) => s.name === "SFBGS003_SQ_Bounty_QuestScript"));
if (quests.length !== 3) r.flag("E_QUESTS", `${quests.length} contract quests carry SFBGS003_SQ_Bounty_QuestScript, expected 3`);
let nProps = 0;
const modes = [];
for (const q of quests) {
  const sc = q.scripts.find((s) => s.name === "SFBGS003_SQ_Bounty_QuestScript");
  const set = {};
  for (const p of sc.properties) {
    nProps++;
    const d = decl[p.name.toLowerCase()];
    set[p.name.toLowerCase()] = p;
    if (!d) { r.flag("E_PROP_UNKNOWN", `${q.editorId}.${p.name} is not a property of SFBGS003_SQ_Bounty_QuestScript`); continue; }
    if (kindOf(d.type) !== p.type) r.flag("E_PROP_KIND", `${q.editorId}.${p.name} is ${p.type}, the script declares ${d.type}`);
    if (p.type === "alias") {
      const al = (q.aliases || []).find((a) => a.id === p.value.alias);
      if (p.value.quest !== `${q.formId}:${OWN}`) r.flag("E_ALIAS_QUEST", `${q.editorId}.${p.name} names another quest (${p.value.quest})`);
      else if (!al) r.flag("E_ALIAS_ID", `${q.editorId}.${p.name}: no alias ${p.value.alias}`);
      else if ((al.type === "location") !== /^LocationAlias$/i.test(d.type)) r.flag("E_ALIAS_TYPE", `${q.editorId}.${p.name} (${d.type}) names a ${al.type} alias`);
    }
  }
  for (const d of Object.values(decl)) if (d.mandatory && !set[d.name.toLowerCase()]) r.flag("E_MANDATORY", `${q.editorId}: mandatory ${d.name} not set`);
  if (!set.bountytargetalias || set.bountytargetalias.value.alias !== 0) r.flag("E_TARGET_ALIAS", `${q.editorId}: BountyTargetAlias is not alias 0`);
  for (const g of ["sfbgs003_global_bountyspawnchance", "sfbgs003_bounties_total", "sfbgs003_bountyscanner_timestamp"]) {
    const p = set[g];
    if (!p || !OURS(p.value) || (byKey[p.value] || {}).kind !== "Global") r.flag("E_VANILLA_GLOBAL", `${q.editorId}.${g}: ${p ? p.value : "unset"} is not one of our globals (the script writes it)`);
  }
  if (set.sfbgs003_trackersalliancesupportquest) r.flag("E_TA_SUPPORT", `${q.editorId}: SFBGS003_TrackersAllianceSupportQuest is set (the test leaves the vanilla totals alone)`);
  modes.push(`${(set.alwaysalive || {}).value ? "alive" : ""}${(set.alwaysdead || {}).value ? "dead" : ""}`);
}
if (modes.sort().join(",") !== "alive,alive,dead") r.flag("E_MODES", `AlwaysAlive/AlwaysDead per quest: ${modes.join(",")}, expected alive, alive (control), dead`);
// every vanilla FormKey the plan names
const seen = new Set();
(function walk(v) {
  if (typeof v === "string" && /^[0-9A-F]{6}:(Starfield|SFBGS003)\.esm$/.test(v)) seen.add(v);
  else if (Array.isArray(v)) v.forEach(walk);
  else if (v && typeof v === "object") Object.values(v).forEach(walk);
})(recs);
for (const k of seen) if (!keys.has(k)) r.flag("E_VANILLA_KEY", `${k} is not in tests/gates/WP-018/vanilla/vanilla-keys.txt`);
for (const f of recs.filter((x) => x.kind === "Faction")) for (const rel of f.relations || []) if (!OURS(rel.target)) r.flag("E_RELATION", `${f.editorId} has a record relation to ${rel.target} (vanilla relations are run-time only, E-08)`);
for (const n of recs.filter((x) => x.kind === "Npc")) if ((n.useTemplateActors || []).some((t) => t === "Factions" || t === "Keywords")) r.flag("E_TEMPLATE", `${n.editorId} takes factions or keywords from its template`);
const sge = recs.filter((x) => x.kind === "Quest" && (x.flags || []).includes("StartGameEnabled")).map((x) => x.editorId);
if (sge.join() !== "SkTr_Proto018_Harness") r.flag("E_START", `start-game enabled quests: ${sge.join(",") || "none"}, expected SkTr_Proto018_Harness only`);
// the WP-018 FormID block: every planned record and lock entry in 001400-0014FF, the block reserved in the real config
const inBlock = (id) => { const v = parseInt(id, 16); return v >= 0x001400 && v <= 0x0014ff; };
for (const x of recs) if (!inBlock(x.formId)) r.flag("E_BLOCK", `${x.editorId} has FormID ${x.formId}, outside the WP-018 block 001400-0014FF`);
const lock = JSON.parse(read(repo("tests/gates/WP-018/bor/proto/formids.lock.json")));
for (const [e, v] of Object.entries(lock.ids || {})) if (!inBlock(v.formId)) r.flag("E_BLOCK", `lock entry ${e} ${v.formId} is outside the block`);
const realBlock = (JSON.parse(read(repo("tools/records/records.config.json"))).blocks || {})["WP-018"] || {};
if (realBlock.first !== "001400" || realBlock.last !== "0014FF") r.flag("E_BLOCK", "tools/records/records.config.json does not reserve WP-018 as 001400-0014FF");
if (CONTROL) for (const code of ["E_VANILLA_GLOBAL", "E_PROP_UNKNOWN", "E_VANILLA_KEY"]) if (!r.errors.some((e) => e.startsWith(code))) { console.error(`FAIL control: ${code} not flagged`); process.exit(1); }
r.finish(`quests=${quests.length} props=${nProps} keys=${seen.size}`);
