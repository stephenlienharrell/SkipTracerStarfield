#!/usr/bin/env node
// WP-206 leaf-wp-206.1: static checks of the in-game test (spec, lock, harness script) before it goes to bor.
//   the spec (bor/proto/records/proto206.yaml) has a vanilla-layout quest with at least 4 reference aliases, IDs
//   0..N-1; a quest written out of ID order; one with a location alias; the three probe layouts (noVtck, noAlfg, b12);
//   every test quest has the same alias count N and the harness property AliasCount equals N; every test quest is a
//   Q<tag> property of the harness quest and a Quest Property of the script; every script property in the spec is
//   declared in the .psc and the other way round; the lock holds every editorId; the script calls Start, GetAlias,
//   ForceRefTo, GetReference, ForceLocationTo, GetLocation, Clear, Delete, Stop, QuitGame; no Debug.Notification or
//   MessageBox; no string literal holds the word FAIL (tools/pc/sktr_game.py treats it as a harness failure).
// Prints HARNESS STATIC OK quests=<n> aliascount=<n>.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseSpec } from "./session-lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const P = (...p) => path.join(REPO, "tests", "gates", "WP-206", "bor", "proto", ...p);
const fails = [];
const specText = fs.readFileSync(P("records", "proto206.yaml"), "utf8");
const psc = fs.readFileSync(P("SkTr_Proto206_Harness.psc"), "utf8");
const lock = JSON.parse(fs.readFileSync(P("formids.lock.json"), "utf8"));
const cfg = JSON.parse(fs.readFileSync(P("records.config.json"), "utf8"));
const quests = parseSpec(specText);
const counts = new Set(quests.map((q) => q.aliases.length));
const N = quests.length ? quests[0].aliases.length : 0;
const refs = (q) => q.aliases.filter((a) => a.type === "reference");
const vanilla = quests.filter((q) => q.aliases.every((a) => a.layout === "vanilla"));
if (!vanilla.some((q) => refs(q).length >= 4 && q.aliases.map((a) => a.id).join() === q.aliases.map((_, i) => i).join()))
  fails.push("no vanilla-layout quest with >= 4 reference aliases, IDs 0..N-1 in order");
if (!vanilla.some((q) => q.aliases.map((a) => a.id).join() !== [...q.aliases.map((a) => a.id)].sort((x, y) => x - y).join()))
  fails.push("no vanilla-layout quest written out of ID order");
if (!vanilla.some((q) => q.aliases.some((a) => a.type === "location"))) fails.push("no vanilla-layout quest with a location alias");
for (const l of ["noVtck", "noAlfg", "b12"]) if (!quests.some((q) => q.aliases.every((a) => a.layout === l))) fails.push(`no ${l} probe quest`);
if (counts.size !== 1) fails.push(`test quests have different alias counts: ${[...counts]}`);
for (const q of quests) {
  const ids = q.aliases.map((a) => a.id).sort((x, y) => x - y);
  if (ids.join() !== ids.map((_, i) => i).join()) fails.push(`${q.edid}: alias IDs are not 0..${ids.length - 1}`);
  for (const a of q.aliases) if (!a.name.startsWith(`P206_${q.tag}_`) || !a.name.endsWith(String(a.id))) fails.push(`${q.edid}: alias name ${a.name} does not carry the tag and ID`);
}
if (!cfg.allowAliasLayoutProbe) fails.push("the test config does not set allowAliasLayoutProbe");
// harness properties
const hs = specText.split(/editorId: SkTr_Proto206_Harness/)[1] || "";
const props = [...hs.matchAll(/\{name: (\w+), type: (\w+), value: ([^}]*)\}/g)].map((m) => ({ name: m[1], type: m[2], value: m[3].trim() }));
const pscProps = [...psc.matchAll(/^\s*(\w+)\s+Property\s+(\w+)/gm)].filter((m) => !/AutoReadOnly/.test(psc.split("\n").find((l) => l.includes(`Property ${m[2]}`)) || "")).map((m) => ({ type: m[1], name: m[2] }));
const pn = props.map((p) => p.name).sort(), sn = pscProps.map((p) => p.name).sort();
if (pn.join() !== sn.join()) fails.push(`spec properties ${pn} differ from the script's ${sn}`);
if (pn.join() !== [...pn].sort().join() || props.map((p) => p.name).join() !== pn.join()) fails.push("spec properties are not in name order (PE-3)");
const ac = props.find((p) => p.name === "AliasCount");
if (!ac || Number(ac.value) !== N) fails.push(`AliasCount ${ac && ac.value} is not the alias count ${N}`);
for (const q of quests) {
  const p = props.find((x) => x.name === "Q" + q.tag);
  if (!p || p.value !== q.edid) fails.push(`no harness property Q${q.tag} = ${q.edid}`);
  if (!pscProps.some((x) => x.name === "Q" + q.tag && x.type === "Quest")) fails.push(`the script has no Quest Property Q${q.tag}`);
  if (!new RegExp(`TestQuest\\("${q.tag}", Q${q.tag}\\)`).test(psc)) fails.push(`the script never tests Q${q.tag}`);
}
const marker = props.find((p) => p.name === "Marker");
if (!marker || marker.value !== '"00003B:Starfield.esm"') fails.push("Marker is not the vanilla XMarker 00003B:Starfield.esm");
for (const e of [...specText.matchAll(/editorId: (\w+)/g)].map((m) => m[1])) if (!lock.ids[e]) fails.push(`lock has no ${e}`);
for (const call of ["Start()", "GetAlias(", "ForceRefTo(", "GetReference()", "ForceLocationTo(", "GetLocation()", ".Clear()", ".Delete()", "Stop()", "Debug.QuitGame()", "Is3DLoaded()"])
  if (!psc.includes(call)) fails.push(`the script never calls ${call}`);
if (/Debug\.Notification|Debug\.MessageBox/.test(psc)) fails.push("the script uses Debug.Notification or MessageBox");
for (const s of psc.matchAll(/"([^"\n]*)"/g)) if (/\bFAIL\b/i.test(s[1])) fails.push(`string literal holds FAIL: ${s[1]}`);
if (/\r?\n/.test(psc) && !/While i <= count/.test(psc)) fails.push("the GetAlias loop does not reach the None control (i <= count)");
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`HARNESS STATIC OK quests=${quests.length} aliascount=${N}`);
