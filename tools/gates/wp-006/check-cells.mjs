#!/usr/bin/env node
// leaf-wp-006.1 / leaf-wp-006.2 (WP-006 outputs SkTr_TestCell and SkTr_HoldingCell; acceptance "coc SkTr_TestCell works"
// and "holding cell unreachable without console"; D26). Rules on the planned cells (records generator planner over the
// spec folder), findings (code: where: message):
//  E_CELLS     our plan does not hold exactly the cells SkTr_TestCell and SkTr_HoldingCell, or one lacks navmesh: true
//  E_LINK      a ref that could lead into or out of a cell: in SkTr_HoldingCell anything but its COC marker, floor
//              tiles, NavMeshSeedMarker and light refs; in SkTr_TestCell anything but those, the spawn markers and the
//              one debug terminal
//              (the planner already refuses doors, teleports, map markers and locations: E_PLACED_REF / E_UNSUPPORTED)
//  E_PLACE     a cell has no COC marker at its centre, a ref stands outside its cell's floor (floor tiles' scaled OBND
//              boxes from picks.json), or a spawn marker is less than 8 units (metres) from the test cell's COC marker
//  E_FINAL     (--final <lookup report>) picks.json is still provisional, or its lookupSha256 is not the report's sha256
//  E_SEED      (--final) a cell does not hold exactly one NavMeshSeedMarker ref (picks.seed) at its COC marker: the
//              Starfield CK refuses to generate a navmesh without one (WP-006 bor run b10, X3)
//  E_LIGHT     (--final) SkTr_TestCell holds no light ref (picks.light) above its floor (WP-006 b10 X7: unlit = white void)
// Usage: node check-cells.mjs [--specs <dir> --fixture] [--picks <picks.json>] [--final <SkTr_Lookup006.txt>]
//                             [--must-flag CODE,...]
import path from "node:path";
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { finish, REPO_ROOT, fromRoot } from "../wp-005/lib.mjs";
import { makePlan, refEdid } from "../wp-005/plan-lib.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : d; };
const mustFlag = (opt("--must-flag", "") || "").split(",").filter(Boolean);
const findings = [];
const flag = (code, where, msg) => findings.push(`${code}: ${where}: ${msg}`);
const picks = JSON.parse(readFileSync(path.resolve(REPO_ROOT, opt("--picks", "tools/gates/wp-006/cells/picks.json")), "utf8"));

let plan = { records: [] };
try { plan = makePlan({ specs: opt("--specs", "plugin/records"), lock: argv.includes("--fixture") ? null : "plugin/records/formids.lock.json" }).plan; }
catch (e) { flag("E_CELLS", "plan", e.message.split("\n").slice(0, 3).join(" | ")); }

const cells = plan.records.filter((r) => r.kind === "Cell");
const names = cells.map((c) => c.editorId).sort();
if (names.join(",") !== "SkTr_HoldingCell,SkTr_TestCell") flag("E_CELLS", "plan", `cells ${names.join(", ") || "none"} (want SkTr_HoldingCell, SkTr_TestCell)`);
for (const c of cells) if (c.navmesh !== true) flag("E_CELLS", c.editorId, "navmesh is not true (WP-006 output: navmeshed)");

const refs = plan.records.filter((r) => r.kind === "PlacedObject");
const vanilla = (fk) => typeof fk === "string" && /:Starfield\.esm$/i.test(fk);
const isFloor = (r) => r.base === picks.floor.formKey && /_Floor\d+$/.test(r.editorId);
const isCoc = (r) => /_COC$/.test(r.editorId) && r.base === picks.marker.coc;
const isSeed = (r) => !!picks.seed && r.base === picks.seed.formKey && /_NavSeed$/.test(r.editorId);
const isLight = (r) => !!picks.light && r.base === picks.light.formKey && /_Light\d+$/.test(r.editorId);
const isSpawn = (r) => /^SkTr_TestCell_Spawn\d+$/.test(r.editorId) && r.base === picks.marker.spawn;
const box = picks.floor.box;
const summary = [];
for (const c of cells) {
  const mine = refs.filter((r) => refEdid(plan, r.cell) === c.editorId);
  for (const r of mine) {
    const base = refEdid(plan, r.base) || r.base;
    let ok = isFloor(r) || isCoc(r) || isSeed(r) || isLight(r);
    if (c.editorId === "SkTr_TestCell") ok = ok || isSpawn(r) || (base === "SkTr_TERM_Debug" && r.editorId === "SkTr_TestCell_DebugTerminalRef");
    if (!ok) flag("E_LINK", r.editorId, `${base} in ${c.editorId} is not one of the refs that cell may hold`);
    if (!vanilla(r.base) && base !== "SkTr_TERM_Debug") flag("E_LINK", r.editorId, `base ${base} is one of our records`);
  }
  const floors = mine.filter(isFloor);
  if (!floors.length) { flag("E_PLACE", c.editorId, "no floor tiles"); continue; }
  const ext = floors.map((f) => [f.position[0] + f.scale * box[0], f.position[1] + f.scale * box[1], f.position[0] + f.scale * box[3], f.position[1] + f.scale * box[4]]);
  const [x1, y1, x2, y2] = [Math.min(...ext.map((e) => e[0])), Math.min(...ext.map((e) => e[1])), Math.max(...ext.map((e) => e[2])), Math.max(...ext.map((e) => e[3]))];
  summary.push(`${c.editorId}=${(x2 - x1).toFixed(1)}x${(y2 - y1).toFixed(1)}`);
  const coc = mine.find(isCoc);
  if (!coc || Math.hypot(coc.position[0], coc.position[1]) > 0.01) flag("E_PLACE", c.editorId, "no COC marker at the centre (0, 0)");
  for (const r of mine) {
    if (isFloor(r)) continue;
    const [x, y] = r.position;
    if (x < x1 + 0.5 || x > x2 - 0.5 || y < y1 + 0.5 || y > y2 - 0.5) flag("E_PLACE", r.editorId, `at (${x}, ${y}) is off the floor ${x1}..${x2} x ${y1}..${y2}`);
    if (isLight(r) && !(r.position[2] > 0.5)) flag("E_PLACE", r.editorId, `light at height ${r.position[2]} (want above the floor)`);
    if (coc && isSpawn(r) && Math.hypot(x - coc.position[0], y - coc.position[1]) < 8) flag("E_PLACE", r.editorId, "less than 8 from the COC marker (melee range at spawn)");
  }
}
const finalLookup = opt("--final");
if (finalLookup) {
  for (const c of cells) {
    const mine = refs.filter((r) => refEdid(plan, r.cell) === c.editorId);
    const seeds = mine.filter(isSeed), coc = mine.find(isCoc);
    if (!picks.seed) flag("E_SEED", c.editorId, "picks.json names no NavMeshSeedMarker base (re-run the bor lookup and pick)");
    else if (seeds.length !== 1) flag("E_SEED", c.editorId, `${seeds.length} NavMeshSeedMarker refs (want 1)`);
    else if (coc && Math.hypot(seeds[0].position[0] - coc.position[0], seeds[0].position[1] - coc.position[1]) > 0.5) flag("E_SEED", seeds[0].editorId, "not at the COC marker (the player start)");
    if (c.editorId === "SkTr_TestCell" && !mine.some(isLight)) flag("E_LIGHT", c.editorId, picks.light ? "no light ref" : "picks.json names no light base (re-run the bor lookup and pick)");
  }
  const sha = crypto.createHash("sha256").update(readFileSync(path.resolve(REPO_ROOT, finalLookup))).digest("hex");
  if (picks.provisional) flag("E_FINAL", "picks.json", "still provisional");
  if (picks.lookupSha256 !== sha) flag("E_FINAL", "picks.json", `lookupSha256 ${picks.lookupSha256} is not the report's ${sha}`);
}

const codes = [...new Set(findings.map((f) => f.split(":")[0]))].sort();
if (mustFlag.length) {
  for (const f of findings) console.log(f);
  finish(mustFlag.filter((c) => !codes.includes(c)).map((c) => "control not flagged: " + c), `CONTROL FLAGGED ${mustFlag.join(",")}`);
} else {
  console.log(`cells=${cells.length} refs=${refs.length} ${summary.join(" ")} provisional=${!!picks.provisional}`);
  finish(findings, finalLookup ? "CELLS OK FINAL" : "CELLS OK");
}
