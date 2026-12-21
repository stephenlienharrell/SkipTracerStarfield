#!/usr/bin/env node
// WP-016 leaf-wp-016.1: the harness, its generator spec, the ship spec and the vanilla facts agree, statically.
//   - the harness quest's script properties in proto016.yaml and the declarations in SkTr_Proto016_Harness.psc are the
//     same set with the same types and values (the script's defaults equal the plugin's values);
//   - every FormID property equals its source: the vanilla ones a row of tests/gates/WP-016/vanilla/facts.json (by
//     EditorID), the own ones a record of ships.json (by EditorID), with the plugin-name property that goes with it;
//   - FormIDs: the generator's lock and config range, ships.json's block and records all inside the WP-016 block
//     001200-0012FF, generator IDs and ship IDs disjoint; ships.json facts each equal a facts.json row;
//   - the script: no Debug.Notification / MessageBox, no literal FAIL, waits only with WaitMenuPause, calls every API
//     the answers read, ends with the DONE line the runner waits for and Debug.QuitGame.
// Prints HARNESS STATIC OK props=<n> ids=<n> ship_records=<n>.
//   --fixture <file>  apply the one-line find/replace of that JSON ({file: yaml|psc|ships|facts, find, replace}) to a
//                     temp copy first (positive controls); with --must-flag prints HARNESS CONTROL FLAGGED.
import fs from "node:fs";
import path from "node:path";
import { argv, P, BLOCK, REPO, read, yamlProps, pscProps, hexOf } from "./lib.mjs";

const a = argv();
const src = { yaml: read(P.yaml), psc: read(P.psc).replace(/\r\n/g, "\n"), ships: read(P.ships), facts: read(P.facts), config: read(P.config), lock: read(P.lock) };
const fx = a.opt("--fixture");
if (fx) {
  const f = JSON.parse(fs.readFileSync(path.resolve(REPO, fx), "utf8"));
  if (!src[f.file].includes(f.find)) { console.error(`FAIL fixture: '${f.find}' not in ${f.file}`); process.exit(2); }
  src[f.file] = src[f.file].replace(f.find, f.replace);
}
const fails = [];
const yp = yamlProps(src.yaml), pp = pscProps(src.psc);
for (const n of new Set([...Object.keys(yp), ...Object.keys(pp)])) {
  if (!yp[n]) fails.push(`script property ${n} has no value in the spec`);
  else if (!pp[n]) fails.push(`spec property ${n} is not declared in the script`);
  else if (yp[n].type !== pp[n].type || yp[n].value !== pp[n].value) fails.push(`${n}: spec ${yp[n].type} ${yp[n].value} vs script ${pp[n].type} ${pp[n].value}`);
}
const names = Object.keys(yp);
const sorted = [...names].sort((x, y) => x.localeCompare(y, "en"));
if (names.join() !== sorted.join()) fails.push("spec properties are not in name order (PE-3)");
const facts = JSON.parse(src.facts).rows, ships = JSON.parse(src.ships), config = JSON.parse(src.config), lock = JSON.parse(src.lock);
const fact = (edid) => facts.find((r) => r.editorId === edid);
const own = (edid) => ships.records.find((r) => r.editorId === edid);
const MAP = {
  AvMantisId: ["v", "MS04_MantisShip_PartCount", "AVIF"], AvRegId: ["v", "SpaceshipRegistration", "AVIF"],
  AvMaxSpeedId: ["v", "SpaceshipEnginePartMaxForwardSpeed", "AVIF"], CndfMantisId: ["v", "MS04_Player_MantisCheck", "CNDF"],
  ShipRazorId: ["v", "MantisShip_Template", "GBFM"], ShipCamulusId: ["v", "SE_ZW15LegendaryEclipticShipBuilt_Template", "GBFM"],
  AvModuleId: ["o", "SkTr_Proto016_ModuleAV", "copyAvif"], ShipPlainId: ["o", "SkTr_Proto016_ShipPlain", "copyShip"],
  ShipModAvId: ["o", "SkTr_Proto016_ShipModAV", "copyShip"], ShipModMantisId: ["o", "SkTr_Proto016_ShipModMantis", "copyShip"],
};
let ids = 0;
for (const [prop, [kind, edid, sig]] of Object.entries(MAP)) {
  if (!yp[prop]) { fails.push(`no property ${prop}`); continue; }
  ids++;
  if (kind === "v") {
    const r = fact(edid);
    if (!r) fails.push(`${prop}: no facts row for ${edid}`);
    else {
      if (r.sig !== sig) fails.push(`${prop}: facts row ${edid} is ${r.sig}, expected ${sig}`);
      if (hexOf(r.formKey) !== yp[prop].value) fails.push(`${prop}=${yp[prop].value} but ${edid} is ${r.formKey} (${hexOf(r.formKey)})`);
      if (!r.formKey.endsWith(":Starfield.esm") || yp.VanillaPlugin.value !== "Starfield.esm") fails.push(`${prop}: vanilla plugin mismatch`);
    }
  } else {
    const r = own(edid);
    if (!r) fails.push(`${prop}: ships.json has no ${edid}`);
    else {
      if (r.op !== sig) fails.push(`${prop}: ${edid} is ${r.op}, expected ${sig}`);
      if (parseInt(r.formId, 16) !== yp[prop].value) fails.push(`${prop}=${yp[prop].value} but ships.json gives ${edid} ${r.formId}`);
      if (yp.OwnPlugin.value !== ships.plugin || yp.OwnPlugin.value !== config.esm) fails.push("OwnPlugin differs from ships.json plugin / config esm");
    }
  }
}
const inBlock = (h) => { const v = parseInt(h, 16); return v >= BLOCK[0] && v <= BLOCK[1]; };
if (!inBlock(config.firstFormId) || !inBlock(config.lastFormId)) fails.push(`generator range ${config.firstFormId}-${config.lastFormId} leaves the block`);
if (ships.block.join("-") !== "001200-0012FF") fails.push(`ships.json block ${ships.block}`);
const genIds = Object.values(lock.ids).map((x) => x.formId);
for (const h of genIds) if (!inBlock(h) || parseInt(h, 16) > parseInt(config.lastFormId, 16)) fails.push(`lock id ${h} outside the generator range`);
for (const r of ships.records) {
  if (!inBlock(r.formId)) fails.push(`ships.json ${r.editorId} ${r.formId} outside the block`);
  if (parseInt(r.formId, 16) <= parseInt(config.lastFormId, 16)) fails.push(`ships.json ${r.editorId} ${r.formId} inside the generator range`);
}
for (const f of ships.facts) {
  const r = facts.find((x) => x.formKey === f.formKey && x.editorId === f.editorId && x.sig === f.sig);
  if (!r) fails.push(`ships.json fact ${f.formKey} ${f.sig} ${f.editorId} has no facts.json row`);
}
for (const r of ships.records) if (r.from && !facts.find((x) => x.formKey === r.from)) fails.push(`ships.json ${r.editorId} copies ${r.from}, which has no facts.json row`);
if (ships.allowedMasters.join() !== "Starfield.esm") fails.push(`ships.json allowedMasters ${ships.allowedMasters}`);
const psc = src.psc;
const code = psc.replace(/\{[\s\S]*?\}/g, "").replace(/;[^\n]*/g, "");
if (/Debug\.Notification|Debug\.MessageBox|MessageBox\(/i.test(code)) fails.push("the script shows text with Debug.Notification or MessageBox");
if ([...code.matchAll(/"([^"]*)"/g)].some((m) => /\bFAIL\b/i.test(m[1]))) fails.push("the script prints the FAIL word");
if (/Utility\.Wait\(/.test(code)) fails.push("Utility.Wait stops while a menu is open: use WaitMenuPause");
for (const api of ["PlaceShipAtMeOffset", "GetValue", "SetValue", "GetPartCount", "GetPartPower", "SetPartPower", "TakeOff", "IsLanded",
  "AddPlayerOwnedShip", "TrySetPlayerHomeSpaceShip", "GetPlayerHomeSpaceShip", "RemovePlayerOwnedShip", "IsPlayerSpaceshipOwner",
  "GetPlayerOwnedShips", "IsTrue", "RegisterForRemoteEvent", "Actor.OnHomeShipSet", "RegisterForMenuOpenCloseEvent", "GetFormFromFile", "Debug.QuitGame"])
  if (!code.includes(api)) fails.push(`the script never calls ${api}`);
if (!/"SKTR\|DONE\|H016\|ships="/.test(code)) fails.push("no DONE line SKTR|DONE|H016|ships=");
const runner = read(P.runner);
if (!/DONE_RE = r"SKTR\\\|DONE\\\|H016\\\|"/.test(runner)) fails.push("the runner's DONE_RE is not SKTR\\|DONE\\|H016\\|");
if (!runner.includes(`USER_LOG = "${yp.LogName ? yp.LogName.value : "?"}"`)) fails.push("the runner's USER_LOG differs from LogName");
if (a.has("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: the fixture passes"); process.exit(1); }
  for (const f of fails) console.log("flagged: " + f);
  console.log("HARNESS CONTROL FLAGGED");
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`HARNESS STATIC OK props=${names.length} ids=${ids} ship_records=${ships.records.length}`);
