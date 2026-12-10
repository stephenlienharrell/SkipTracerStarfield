#!/usr/bin/env node
// WP-006: the test cell and the holding cell as records-as-code specs (MASTER-PLAN section 2.2; WP-141 CK-06a).
// Two steps, both deterministic and windowless:
//   pick   --lookup <SkTr_Lookup006.txt> [--out <picks.json>]
//          reads the read-only SF1Edit lookup report (tests/gates/WP-006/bor/SkTr_Lookup006.pas) and picks the vanilla
//          bases by the fixed rules below; prints PICKS OK <slot=EditorID ...>. A missing required slot fails (E_PICK).
//          --check [--picks <picks.json>]: the file on disk is exactly that pick (lookup hash included): PICKS CURRENT.
//   render [--picks <picks.json>] [--template <cells-template.json>] [--out <spec.json>] [--check]
//          fills the template's @pick slots and writes plugin/records/wp006-cells.json (records generator spec: Cell
//          kind with refs, Terminal SkTr_TERM_Debug). --check compares with the file on disk: CELLS RENDER CURRENT.
// Pick rules (the lookup lists Starfield.esm records only):
//   marker.coc   STAT EditorID COCMarkerHeading; marker.spawn  STAT EditorID XMarkerHeading           (required)
//   floor        STAT whose EditorID holds "Floor", flat (OBND z extent <= 1), each side 2..16, EditorID without
//                any of FLOOR_EXCLUDE; most square first, then the larger short side, then EditorID   (required)
//   terminal     TERM whose EditorID has none of TERM_EXCLUDE; "Desk" or "Wall" first, then the shorter EditorID,
//                then EditorID                                                                          (required)
//   lighting     LGTM whose EditorID has none of LIGHT_EXCLUDE; "Interior" first, then EditorID      (optional: null)
//   race         RACE EditorID HumanRace                                                                (required)
//   npc          NPC_ whose EditorID starts "Crowd" and has none of NPC_EXCLUDE; shortest EditorID, then EditorID
//                (the template of the dbg audit probe NPC, which keeps its own keywords)               (required)
// Floor: each cell's floor is a grid x grid of the floor tile, scaled by min(10, targetSide / (grid * short side)) and
// lifted so its top is z=0; the render fails (E_FLOOR) when the floor's short side is under minSide.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const DEF_TEMPLATE = path.join(HERE, "cells", "cells-template.json");
const DEF_PICKS = path.join(HERE, "cells", "picks.json");
const DEF_OUT = path.join(REPO, "plugin", "records", "wp006-cells.json");

export const FLOOR_EXCLUDE = /(Ship|Debris|Broken|Damage|Dirt|Rug|Decal|Trim|Edge|Corner|Half|Stair|Ramp|Glass|Grate|Hole|Water|Lava|Test|Debug|Placeholder|Collision|Nav)/i;
export const TERM_EXCLUDE = /(Ship|Kiosk|Vendor|Outpost|Test|Debug|Trap|Alarm|Door|Container|Robot|Dynamic|Elevator|Display|Turret|Security|Lock|Bounty|Music|Slate)/i;
export const NPC_EXCLUDE = /(Child|Kid|Robot|Creature|Test|Debug|Unique|Ship|Vendor|Guard|Captain|Dead|Corpse|Ghost|Template)/i;
export const LIGHT_EXCLUDE = /(Cave|Ship|Space|Dark|Test|Debug|Exterior)/i;

export function parseLookup(text) {
  const recs = [];
  let end = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith("REC|")) {
      const p = line.split("|");
      if (p.length !== 11) throw new Error(`E_LOOKUP: bad REC line (want 11 fields): ${line}`);
      const box = p.slice(5).map(Number);
      if (box.some((v) => !Number.isFinite(v))) throw new Error(`E_LOOKUP: bad OBND numbers: ${line}`);
      if (!/^[0-9A-F]{6}$/i.test(p[3])) throw new Error(`E_LOOKUP: bad local FormID: ${line}`);
      recs.push({ slot: p[1], sig: p[2], id: p[3].toUpperCase(), edid: p[4], box });
    } else if (line.startsWith("LOOKUP006 END")) end = line;
  }
  if (!end) throw new Error("E_LOOKUP: no 'LOOKUP006 END' line (the SF1Edit run did not finish)");
  return recs;
}

const fk = (r) => `${r.id}:Starfield.esm`;
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export function pick(recs) {
  const errors = [];
  const one = (sig, edid) => recs.find((r) => r.sig === sig && r.edid === edid);
  const coc = one("STAT", "COCMarkerHeading"), spawn = one("STAT", "XMarkerHeading");
  if (!coc) errors.push("E_PICK: marker.coc: no STAT COCMarkerHeading in the lookup");
  if (!spawn) errors.push("E_PICK: marker.spawn: no STAT XMarkerHeading in the lookup");
  const floors = recs.filter((r) => r.sig === "STAT" && r.slot === "floor" && /Floor/i.test(r.edid) && !FLOOR_EXCLUDE.test(r.edid))
    .map((r) => ({ r, dx: r.box[3] - r.box[0], dy: r.box[4] - r.box[1], dz: r.box[5] - r.box[2] }))
    .filter((f) => f.dz <= 1 && f.dx >= 2 && f.dy >= 2 && f.dx <= 16 && f.dy <= 16)
    .sort((a, b) => (Math.abs(a.dx - a.dy) / Math.max(a.dx, a.dy)) - (Math.abs(b.dx - b.dy) / Math.max(b.dx, b.dy))
      || Math.min(b.dx, b.dy) - Math.min(a.dx, a.dy) || cmp(a.r.edid, b.r.edid));
  if (!floors.length) errors.push("E_PICK: floor: no flat STAT 'Floor' tile of 2..16 a side");
  const terms = recs.filter((r) => r.sig === "TERM" && !TERM_EXCLUDE.test(r.edid))
    .sort((a, b) => (/Desk|Wall/i.test(a.edid) ? 0 : 1) - (/Desk|Wall/i.test(b.edid) ? 0 : 1) || a.edid.length - b.edid.length || cmp(a.edid, b.edid));
  if (!terms.length) errors.push("E_PICK: terminal: no usable TERM");
  const lights = recs.filter((r) => r.sig === "LGTM" && !LIGHT_EXCLUDE.test(r.edid))
    .sort((a, b) => (/Interior/i.test(a.edid) ? 0 : 1) - (/Interior/i.test(b.edid) ? 0 : 1) || cmp(a.edid, b.edid));
  const race = one("RACE", "HumanRace");
  if (!race) errors.push("E_PICK: race: no RACE HumanRace in the lookup");
  const npcs = recs.filter((r) => r.sig === "NPC_" && /^Crowd/i.test(r.edid) && !NPC_EXCLUDE.test(r.edid))
    .sort((a, b) => a.edid.length - b.edid.length || cmp(a.edid, b.edid));
  if (!npcs.length) errors.push("E_PICK: npc: no NPC_ 'Crowd...' template");
  if (errors.length) return { errors };
  const f = floors[0].r;
  return {
    errors,
    picks: {
      format: "sktr-wp006-picks/1", provisional: false,
      note: "Made by tools/gates/wp-006/render-cells.mjs pick from the SF1Edit lookup report (read-only); do not edit by hand.",
      lookupSha256: null,
      marker: { coc: fk(coc), spawn: fk(spawn) },
      floor: { formKey: fk(f), editorId: f.edid, box: f.box },
      terminal: { formKey: fk(terms[0]), editorId: terms[0].edid },
      lighting: lights.length ? { formKey: fk(lights[0]), editorId: lights[0].edid } : null,
      race: { formKey: fk(race), editorId: race.edid },
      npc: { formKey: fk(npcs[0]), editorId: npcs[0].edid },
    },
  };
}

// Everything from the template except Keywords (the probe's own SkTr_KW_Spawned must stay) and Script (no vanilla script).
export const TEMPLATE_USE = ["AiData", "AiPackages", "AttackData", "BaseData", "DefPackList", "Factions", "Inventory",
  "ModelOrAnimation", "SpellList", "Stats", "Traits"];

const round = (v) => Math.round(v * 1000) / 1000;

export function render(template, picks) {
  const errors = [];
  const slot = (v) => {
    if (typeof v !== "string" || !v.startsWith("@")) return v;
    if (v === "@marker.coc") return picks.marker.coc;
    if (v === "@marker.spawn") return picks.marker.spawn;
    if (v === "@lighting") return picks.lighting ? picks.lighting.formKey : null;
    if (v === "@terminal") return picks.terminal ? picks.terminal.formKey : null;
    if (v === "@race") return picks.race.formKey;
    if (v === "@npc") return picks.npc.formKey;
    errors.push(`E_SLOT: unknown slot ${v}`);
    return null;
  };
  const records = [];
  const term = { kind: "Terminal", editorId: template.terminal.editorId, name: "Debug Terminal", menu: "SkTr_TMLM_Debug",
    notes: "WP-006 debug terminal base: placed once, in SkTr_TestCell only (section 2.6). copyFrom: a vanilla terminal for its model (render-cells.mjs pick)." };
  const copy = slot(template.terminal.copyFrom);
  if (copy) term.copyFrom = copy;
  records.push(term);
  const pr = template.probe;
  records.push({ kind: "Npc", editorId: pr.editorId, race: slot(pr.race), template: slot(pr.template),
    useTemplateActors: TEMPLATE_USE, keywords: pr.keywords,
    notes: "WP-006 dbg audit positive control (P-29, TP-18): placed only by 'dbg audit-control', carries SkTr_KW_Spawned itself (Keywords not taken from the template)." });
  const [x1, y1, z1, x2, y2, z2] = picks.floor.box;
  const dx = x2 - x1, dy = y2 - y1;
  const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
  const sides = {};
  for (const c of template.cells) {
    const fl = c.floor;
    const short = Math.min(dx, dy);
    const s = round(Math.min(10, fl.targetSide / (fl.grid * short)));
    const sideX = round(fl.grid * s * dx), sideY = round(fl.grid * s * dy);
    sides[c.editorId] = { sideX, sideY, scale: s };
    if (Math.min(sideX, sideY) < fl.minSide) errors.push(`E_FLOOR: ${c.editorId}: floor ${sideX} x ${sideY} is under ${fl.minSide} a side`);
    const refs = [];
    let k = 0;
    for (let i = 0; i < fl.grid; i++) for (let j = 0; j < fl.grid; j++) {
      k += 1;
      const px = (i - (fl.grid - 1) / 2) * s * dx - s * cx;
      const py = (j - (fl.grid - 1) / 2) * s * dy - s * cy;
      refs.push({ editorId: `${fl.editorIdPrefix}${String(k).padStart(2, "0")}`, base: picks.floor.formKey,
        position: [round(px), round(py), round(-s * z2)], rotation: [0, 0, 0], scale: s });
    }
    for (const r of c.refs) {
      const o = { editorId: r.editorId, base: slot(r.base), position: [r.at[0], r.at[1], 0], rotation: r.rotation };
      if (r.persistent) o.persistent = true;
      refs.push(o);
    }
    const cell = { kind: "Cell", editorId: c.editorId };
    if (c.name) cell.name = c.name;
    const light = slot(c.lighting);
    if (light) cell.lightingTemplate = light;
    cell.navmesh = !!c.navmesh;
    cell.refs = refs;
    records.push(cell);
  }
  const spec = {
    notes: "WP-006 test cell and holding cell (generated by tools/gates/wp-006/render-cells.mjs from tools/gates/wp-006/cells/cells-template.json and picks.json; do not edit by hand)."
      + (picks.provisional ? " PROVISIONAL picks: every base is the vanilla XMarker until bor runs the lookup." : ""),
    block: "WP-006",
    records,
  };
  return { errors, spec, sides };
}

export const specText = (spec) => JSON.stringify(spec, null, 1) + "\n";

function opt(argv, n, d) { const i = argv.indexOf(n); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : d; }

function main(argv) {
  const cmd = argv[0];
  if (cmd === "pick") {
    const lookup = opt(argv, "--lookup");
    if (!lookup) { console.error("usage: render-cells.mjs pick --lookup <report> [--out <picks.json>] [--check [--picks <picks.json>]]"); return 2; }
    const text = fs.readFileSync(lookup, "utf8");
    let recs;
    try { recs = parseLookup(text); } catch (e) { console.error("FAIL: " + e.message); return 1; }
    const { errors, picks } = pick(recs);
    if (errors.length) { for (const e of errors) console.error("FAIL: " + e); return 1; }
    picks.lookupSha256 = crypto.createHash("sha256").update(fs.readFileSync(lookup)).digest("hex");
    const out = opt(argv, "--out");
    const ptext = JSON.stringify(picks, null, 1) + "\n";
    if (argv.includes("--check")) {
      const file = opt(argv, "--picks", DEF_PICKS);
      const have = fs.existsSync(file) ? fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n") : "";
      if (have !== ptext) { console.error(`FAIL: ${path.relative(REPO, path.resolve(file))} is not the pick of ${lookup} (run pick --out)`); return 1; }
      console.log(`PICKS CURRENT terminal=${picks.terminal.editorId} floor=${picks.floor.editorId}`);
      return 0;
    }
    if (out) fs.writeFileSync(out, ptext);
    console.log(`PICKS OK coc=${picks.marker.coc} spawn=${picks.marker.spawn} floor=${picks.floor.editorId} terminal=${picks.terminal.editorId} lighting=${picks.lighting ? picks.lighting.editorId : "none"} race=${picks.race.editorId} npc=${picks.npc.editorId}`);
    return 0;
  }
  if (cmd === "render") {
    const template = JSON.parse(fs.readFileSync(opt(argv, "--template", DEF_TEMPLATE), "utf8"));
    const picks = JSON.parse(fs.readFileSync(opt(argv, "--picks", DEF_PICKS), "utf8"));
    const { errors, spec, sides } = render(template, picks);
    if (errors.length) { for (const e of errors) console.error("FAIL: " + e); return 1; }
    const out = opt(argv, "--out", DEF_OUT);
    const text = specText(spec);
    const summary = Object.entries(sides).map(([k, v]) => `${k}=${v.sideX}x${v.sideY}@${v.scale}`).join(" ");
    if (argv.includes("--check")) {
      const have = fs.existsSync(out) ? fs.readFileSync(out, "utf8").replace(/\r\n/g, "\n") : "";
      if (have !== text) { console.error(`FAIL: ${path.relative(REPO, out)} is not the render of the template and picks (run render)`); return 1; }
      console.log(summary);
      console.log(`CELLS RENDER CURRENT provisional=${!!picks.provisional}`);
      return 0;
    }
    fs.writeFileSync(out, text);
    console.log(`wrote ${path.relative(REPO, out)} records=${spec.records.length} ${summary} provisional=${!!picks.provisional}`);
    console.log("CELLS RENDERED");
    return 0;
  }
  console.error("usage: render-cells.mjs pick|render ...");
  return 2;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
