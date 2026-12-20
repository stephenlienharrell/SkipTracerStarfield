#!/usr/bin/env node
// leaf-wp-006.1: the bor path of the cells is proven on fixtures before bor runs it.
//  1. render-cells.mjs pick on tests/gates/WP-006/fixtures/lookup/lookup-good.txt picks exactly the expected bases (the
//     rules skip ship, tall, oversized and excluded records);
//  1b. pick --check accepts the picks it just wrote and flags an edited copy (positive control);
//  2. pick refuses lookup-nofloor.txt (no usable floor tile, no HumanRace), lookup-noseed.txt (no NavMeshSeedMarker, no
//     usable light) and lookup-cut.txt (no END line: the SF1Edit run did not finish) (positive controls: a bad report
//     never yields picks);
//  3. render with the good picks into a temp copy of plugin/records, then check-cells.mjs --final on that copy passes
//     (one NavMeshSeedMarker ref at each cell's COC marker, light refs above the test cell's floor) and the whole copy
//     plans (records generator planner, fresh lock) with every new FormID, the seed and light refs included, inside the
//     WP-006 block 000A00..000AFF.
// Prints RENDER CELLS PROVEN.
import path from "node:path";
import { readdirSync, copyFileSync, writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { node, tmpDir, rmTree, fromRoot, finish } from "../wp-005/lib.mjs";

const R = fromRoot("tools", "gates", "wp-006", "render-cells.mjs");
const FX = fromRoot("tests", "gates", "WP-006", "fixtures", "lookup");
const failures = [];
const WANT = "PICKS OK coc=0F0032:Starfield.esm spawn=0F0034:Starfield.esm seed=0F0040:Starfield.esm light=FxLightOmniWhite floor=FxFloorTile4x4 terminal=FxTerminalWall01 lighting=FxInteriorOffice race=HumanRace npc=CrowdCitizen";
const tmp = tmpDir("sktr-wp006-cells-");
try {
  const picks = path.join(tmp, "picks.json");
  let r = node([R, "pick", "--lookup", path.join(FX, "lookup-good.txt"), "--out", picks]);
  console.log("good: " + r.out.trim());
  if (r.code !== 0 || r.out.trim() !== WANT) failures.push(`good lookup: want "${WANT}", got: ${r.all.trim()}`);
  r = node([R, "pick", "--lookup", path.join(FX, "lookup-good.txt"), "--check", "--picks", picks]);
  const cur = r.code === 0 && /^PICKS CURRENT /m.test(r.out);
  r = node([R, "pick", "--lookup", path.join(FX, "lookup-cut.txt").replace("cut", "nofloor"), "--check", "--picks", picks]);
  const stale = r.code !== 0;
  writeFileSync(path.join(tmp, "picks-edited.json"), readFileSync(picks, "utf8").replace("FxTerminalWall01", "FxTerminalDesk01"));
  r = node([R, "pick", "--lookup", path.join(FX, "lookup-good.txt"), "--check", "--picks", path.join(tmp, "picks-edited.json")]);
  const edited = r.code !== 0 && /is not the pick of/.test(r.all);
  console.log(`pick --check: current=${cur} edited-flagged=${edited}`);
  if (!cur || !stale || !edited) failures.push(`pick --check: current=${cur} other-lookup-refused=${stale} edited-flagged=${edited}`);
  r = node([R, "pick", "--lookup", path.join(FX, "lookup-nofloor.txt")]);
  const nf = r.code !== 0 && /E_PICK: floor/.test(r.all) && /E_PICK: race/.test(r.all);
  console.log(`nofloor: refused=${nf}`);
  if (!nf) failures.push("lookup-nofloor.txt was not refused for floor and race: " + r.all.trim());
  r = node([R, "pick", "--lookup", path.join(FX, "lookup-noseed.txt")]);
  const ns = r.code !== 0 && /E_PICK: seed/.test(r.all) && /E_PICK: light/.test(r.all);
  console.log(`noseed: refused=${ns}`);
  if (!ns) failures.push("lookup-noseed.txt was not refused for seed and light: " + r.all.trim());
  r = node([R, "pick", "--lookup", path.join(FX, "lookup-cut.txt")]);
  const cut = r.code !== 0 && /E_LOOKUP/.test(r.all);
  console.log(`cut: refused=${cut}`);
  if (!cut) failures.push("lookup-cut.txt was not refused: " + r.all.trim());
  // render into a copy of the spec folder
  const specs = path.join(tmp, "specs");
  mkdirSync(specs);
  for (const f of readdirSync(fromRoot("plugin", "records"))) if (/\.(ya?ml|json)$/.test(f) && !f.endsWith(".lock.json") && f !== "wp006-cells.json") copyFileSync(fromRoot("plugin", "records", f), path.join(specs, f));
  r = node([R, "render", "--picks", picks, "--out", path.join(specs, "wp006-cells.json")]);
  console.log(r.out.trim().split("\n")[0]);
  if (r.code !== 0) failures.push("render failed: " + r.all.trim());
  const spec = JSON.parse(readFileSync(path.join(specs, "wp006-cells.json"), "utf8"));
  const term = spec.records.find((x) => x.editorId === "SkTr_TERM_Debug");
  if (!term || term.copyFrom !== "0F2002:Starfield.esm") failures.push("the rendered terminal does not copy the picked vanilla terminal");
  const seedRefs = spec.records.filter((x) => x.kind === "Cell").map((c) => c.refs.filter((x) => x.base === "0F0040:Starfield.esm").length);
  const lightRefs = spec.records.filter((x) => x.kind === "Cell").map((c) => c.refs.filter((x) => x.base === "0F6004:Starfield.esm").length);
  console.log(`seed refs per cell=${seedRefs.join(",")} light refs per cell=${lightRefs.join(",")}`);
  if (seedRefs.join(",") !== "1,1" || lightRefs.some((n) => n < 1)) failures.push(`rendered seed refs ${seedRefs} / light refs ${lightRefs} (want one seed and at least one light per cell)`);
  r = node([fromRoot("tools", "gates", "wp-006", "check-cells.mjs"), "--specs", specs, "--fixture", "--picks", picks, "--final", path.join(FX, "lookup-good.txt")]);
  console.log(r.out.trim().split("\n").slice(-2).join(" | "));
  if (r.code !== 0 || !/CELLS OK FINAL/.test(r.out)) failures.push("check-cells --final on the rendered copy: " + r.all.trim());
  // plan the copy with a fresh lock and check the block
  const lock = path.join(tmp, "lock.json");
  writeFileSync(lock, readFileSync(fromRoot("plugin", "records", "formids.lock.json")));
  const py = (await import("../wp-005/lib.mjs")).py;
  const out = path.join(tmp, "plan.json");
  r = py([fromRoot("tools", "records", "sktr_records.py"), "plan", "--specs", specs, "--lock", lock, "--out", out]);
  if (r.code !== 0) failures.push("plan of the rendered copy failed: " + r.all.trim());
  else {
    const plan = JSON.parse(readFileSync(out, "utf8"));
    const wp6 = JSON.parse(readFileSync(fromRoot("plugin", "records", "formids.lock.json"), "utf8")).ids;
    const outside = plan.records.filter((x) => !wp6[x.editorId] && !(parseInt(x.formId, 16) >= 0xa00 && parseInt(x.formId, 16) <= 0xaff));
    console.log(`plan records=${plan.records.length} new outside WP-006 block=${outside.length}`);
    if (outside.length) failures.push("new records outside 000A00..000AFF: " + outside.map((x) => x.editorId + "=" + x.formId).join(", "));
  }
} finally { rmTree(tmp); }
finish(failures, "RENDER CELLS PROVEN");
