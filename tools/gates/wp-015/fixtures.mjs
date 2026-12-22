#!/usr/bin/env node
// WP-015 leaf-wp-015.1: writes the synthetic evidence trees the deciders are tested on, shaped exactly as the bor
// runner writes them (tests/gates/WP-015/bor/wp015_runs.py) and with the harness's own line formats
// (SkTr_Proto015_Harness.psc: yes/no words, Papyrus floats as 12.000000, FormIDs from Utility.IntToHex):
//   tests/gates/WP-015/fixtures/good/        every question answered Yes
//   tests/gates/WP-015/fixtures/bad/         every question answered No (each a realistic failure, named below)
//   tests/gates/WP-015/fixtures/incomplete/  sessions cut short (no DONE, missing sessions): no answer at all
//   tests/gates/WP-015/fixtures/badbuild/    the windowless bor steps gone wrong (controls of check-bor-evidence.mjs)
//   tests/gates/WP-015/fixtures/pilot/<case>/ b24: ships logs for the fight controls (decide.mjs fightControls)
//   tests/gates/WP-015/fixtures/fullcell/<case>/ b26: ships logs for the full-cell controls (decide.mjs fullCellControls)
//   tests/gates/WP-015/fixtures/board/<case>/  b27: ships logs for the boarding check (decide.mjs board, BOARD_CASES)
// The fixtures are generated, committed and checked for freshness: node tools/gates/wp-015/fixtures.mjs --check
// prints FIXTURES FRESH trees=7 files=<n>; without --check it rewrites them.
import fs from "node:fs";
import path from "node:path";
import { FIXTURES, USER_LOG, rel } from "./lib.mjs";
import { PILOT_CASES, FULL_CELL_CASES, BOARD_CASES } from "./decide.mjs";

const F = (x) => Number(x).toFixed(6);
const files = new Map();
let clock = 0;
const ts = () => { clock += 7; const s = clock % 60, m = Math.floor(clock / 60) % 60, h = 12 + Math.floor(clock / 3600); return `[${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}]`; };

class Log {
  constructor() { this.out = [`${ts()} SkTr_Harness015 log opened (PC-64)`]; }
  l(s) { this.out.push(`${ts()} SKTR|H015|${s}`); return this; }
  done(program, session, next) { this.out.push(`${ts()} SKTR|DONE|H015|program=${program} session=${session} next=${next}`); return this; }
  text() { return this.out.join("\n") + "\n"; }
}

function put(tree, rp, content) { files.set(path.join(tree, rp), typeof content === "string" ? content : JSON.stringify(content, null, 1) + "\n"); }
function session(tree, program, k, log, plugins) {
  const text = log.text();
  const done = /SKTR\|DONE\|H015\|/.test(text);
  const bat = k === 1 ? (program === "long" ? "load LONG-WP009A" : "coc NewAtlantisSpaceport") : program === "guard" ? "load wp015-guard-next" : `load wp015-${program}-next${k - 1}`;
  put(tree, `${program}/session-${k}/${USER_LOG}`, text);
  put(tree, `${program}/session-${k}/exit.txt`, `EXIT_REASON=${done ? "SELF" : "KILLED_AT_TIMEOUT"}\n`);
  put(tree, `${program}/session-${k}/session.json`, { format: "sktr-wp015-session/1", program, session: k, bat,
    plugins: plugins || ["SkTr_Proto_WP015.esm", "SkTr_Proto_WP015_Ships.esm", "SkTr_Proto_WP015_Mode.esm"],
    mods: ["SkTr-Proto-WP015", "SkTr-Proto-WP015-Mode"], exit: done ? 0 : 7 });
}

function boot(log, when, k, program) {
  log.l(`START when=${when} session=${k}`).l(`ready|p3d=yes waited=${F(3)}`)
    .l(`forms|aliases=10 a=FD010100 a_count=14 b=FD020180 b_count=4 travel=5 landing=8 mode=080011F0 program=${program} pilotkw=5627 engine=2B1F3A crew=2B1F3B npckw=13794`);
}
const space = (log) => log.l(`space|ok=yes how=debug_go_to_space waited=${F(6)} ship=FF000D2A aboard=yes sit=3`);

// b27 (D235): the copies as the ship tool now reports them (Builder.Build): FULL copies by default, both blueprint cells
// keeping their children (the written cells' counts in shipCellLinks), the cells' template locations copied, each copy in
// its own range (shipRanges: the cutter in shipping slot tier1, the Camulus in a dev-only range); plugin A also holds the
// explicit childless cutter (the negative control) in the plugin's own range. Source counts as bor b26 reported them.
const SOURCE = { camulus: { refs: 11142, nav: 1, src: "054511:Starfield.esm", cells: ["0426CDF6", "0426CDF7"], split: [4410, 6732], snaps: [0, 638], locs: ["0426CDF8", "0426CDFA"] },
  cutter: { refs: 1898, nav: 1, src: "02CC6C:Starfield.esm", cells: ["04042D73", "04042D75"], split: [891, 1007], snaps: [0, 30], locs: ["04042D74", "04042D76"] } };
const RANGE = { camulus: [0x2000, 0x4fff], cutter: [0xc000, 0xc7ff] };
function copiesOf(file, first) {
  const h = (n) => n.toString(16).toUpperCase().padStart(6, "0") + ":" + file;
  const full = (key) => {
    let id = RANGE[key][0];
    const src = SOURCE[key];
    const ship = h(id++);
    const cells = src.cells.map((c, i) => ({ source: `${c}:BlueprintShips-Starfield.esm`, copy: h(id++), kind: i ? "Exterior" : "Interior" }));
    id += src.refs + src.nav;
    const locs = src.locs.map((l) => ({ source: `${l}:BlueprintShips-Starfield.esm`, copy: h(id++) }));
    const captain = h(id++);
    const used = id - RANGE[key][0];
    return { key, source: src.src, sourceVersion: "winner", ship, captain, captainSource: "0055E3:Starfield.esm", cells,
      refs: src.refs, navmeshes: src.nav, snapLinks: src.snaps[0] + src.snaps[1], sourceRefs: src.refs, sourceNavmeshes: src.nav, sourceSnapLinks: src.snaps[0] + src.snaps[1],
      cellLinksCleared: [], blueprintItems: 60, components: ["BlueprintComponent", "FormLinkDataComponent"], unresolvedCellLinks: [],
      cellChildren: "full", range: RANGE[key].map((x) => x.toString(16).toUpperCase().padStart(6, "0")), idsUsed: used, childRecords: src.refs + src.nav,
      locationsCopied: locs, refsDroppedExternalBase: 0, droppedBaseSamples: [], externalLinksCleared: 59, externalByPlugin: { "BlueprintShips-Starfield.esm": 59 },
      externalByType: { Layer: 59 }, externalTargets: [{ formKey: "02215A:BlueprintShips-Starfield.esm", kind: "Layer", what: "Layer ShipLayer", links: 59 }], externalSamples: [],
      shipCellLinks: cells.map((x, i) => ({ formKey: x.copy, own: true, inFile: true, refs: src.split[i], navmeshes: i ? 0 : src.nav, snapLinks: src.snaps[i] })),
      pilot: captain, diffVsSource: { expected: ["Components[17 FullNameComponent].Name"], other: [] },
      captainDiffVsPilot: { expected: ["Name"], other: [] }, captainDroppedScripts: [] };
  };
  // the explicit childless copy (plugin A only): ship, two childless cells, its captain, in the plugin's own range
  const childless = () => {
    let id = first;
    const ship = h(id++);
    const cells = SOURCE.cutter.cells.map((c, i) => ({ source: `${c}:BlueprintShips-Starfield.esm`, copy: h(id++), kind: i ? "Exterior" : "Interior" }));
    const captain = h(id++);
    return { key: "cutterChildless", source: SOURCE.cutter.src, sourceVersion: "winner", ship, captain, captainSource: "02CC6D:Starfield.esm", cells,
      refs: 0, navmeshes: 0, snapLinks: 0, sourceRefs: SOURCE.cutter.refs, sourceNavmeshes: 1, sourceSnapLinks: 30,
      cellLinksCleared: SOURCE.cutter.locs.map((l) => `${l}:BlueprintShips-Starfield.esm`), blueprintItems: 60, components: ["BlueprintComponent", "FormLinkDataComponent"], unresolvedCellLinks: [],
      cellChildren: "childless", range: ["001100", "00117F"], idsUsed: 4, childRecords: 0, locationsCopied: [], externalLinksCleared: 0, externalByType: {}, externalTargets: [],
      shipCellLinks: cells.map((x) => ({ formKey: x.copy, own: true, inFile: true, refs: 0, navmeshes: 0, snapLinks: 0 })),
      pilot: captain, diffVsSource: { expected: ["Components[17 FullNameComponent].Name"], other: [] },
      captainDiffVsPilot: { expected: ["Name"], other: [] }, captainDroppedScripts: [] };
  };
  return [full("camulus"), full("cutter"), ...(file.startsWith("BlueprintShips-") ? [] : [childless()])];
}

// b24: plugin A's pilot variant (ships.plan.json pilotVariants): our Camulus copy flown by the vanilla pilot
function variantOf(file, first) {
  const hex = (i) => (first + i).toString(16).toUpperCase().padStart(6, "0") + ":" + file;
  const cells = SOURCE.camulus.cells.map((c, i) => ({ source: `${c}:BlueprintShips-Starfield.esm`, copy: hex(i + 1), kind: i ? "Exterior" : "Interior" }));
  return { key: "camulusVanillaPilot", variant: "pilot", cellChildren: "childless", range: ["001100", "00117F"], idsUsed: 3, source: SOURCE.camulus.src, sourceVersion: "winner", ship: hex(0), captain: null, captainSource: null, cells,
    refs: 0, navmeshes: 0, snapLinks: 0, sourceRefs: SOURCE.camulus.refs, sourceNavmeshes: 0, sourceSnapLinks: 40, cellLinksCleared: [], blueprintItems: 60,
    components: ["BlueprintComponent", "FormLinkDataComponent"], unresolvedCellLinks: [],
    shipCellLinks: cells.map((x) => ({ formKey: x.copy, own: true, inFile: true, refs: 0, navmeshes: 0, snapLinks: 0 })),
    pilot: "0055E3:Starfield.esm", diffVsSource: { expected: ["Components[17 FullNameComponent].Name"], other: [] } };
}

// b26: plugin C (ships.plan.json fullCellVariants): the dev-only full-cell copies, flown by the vanilla pilots, in their own
// block 002000-00FFFF; the written cells keep their children (the exterior-only copy: the exterior cell only)
function fullCellPlugin() {
  let id = 0x2001;
  const file = "SkTr_Proto_WP015_FullCell.esm";
  const hex = () => (id++).toString(16).toUpperCase().padStart(6, "0") + ":" + file;
  const copy = (key, src, children, pilot) => {
    const ship = hex();
    const n = { refs: src === "camulus" ? [4410, 6732] : [891, 1007], nav: [1, 0], snap: src === "camulus" ? [0, 638] : [0, 30] };
    const keep = (i) => children === "full" || i === 1;
    const cells = SOURCE[src].cells.map((c, i) => ({ source: `${c}:BlueprintShips-Starfield.esm`, copy: hex(), kind: i ? "Exterior" : "Interior" }));
    const links = cells.map((x, i) => ({ formKey: x.copy, own: true, inFile: true, refs: keep(i) ? n.refs[i] : 0, navmeshes: keep(i) ? n.nav[i] : 0, snapLinks: keep(i) ? n.snap[i] : 0 }));
    const refs = links.reduce((a, l) => a + l.refs, 0), nav = links.reduce((a, l) => a + l.navmeshes, 0);
    id += refs + nav;
    return { key, variant: "cells", cellChildren: children, source: SOURCE[src].src, sourceVersion: "winner", ship, captain: null, captainSource: null, cells,
      refs, navmeshes: nav, snapLinks: links.reduce((a, l) => a + l.snapLinks, 0), sourceRefs: SOURCE[src].refs, sourceNavmeshes: 1, sourceSnapLinks: 40,
      cellLinksCleared: [], blueprintItems: 60, components: ["BlueprintComponent", "FormLinkDataComponent"], unresolvedCellLinks: [],
      childRecords: refs + nav, refsDroppedExternalBase: 0, droppedBaseSamples: [], externalLinksCleared: 0, externalByPlugin: {}, externalSamples: [],
      weaponSlots: [149, 143, 153], sourcePartOriginRefs: 120, sourceWeaponSlotRefs: { 143: 1, 149: 1, 153: 1 },
      shipCellLinks: links, pilot, diffVsSource: { expected: ["Components[17 FullNameComponent].Name"], other: [] } };
  };
  const copies = [copy("camulusFullCell", "camulus", "full", "0055E3:Starfield.esm"), copy("cutterFullCell", "cutter", "full", "02CC6D:Starfield.esm"),
    copy("cutterExteriorCell", "cutter", "exterior", "02CC6D:Starfield.esm")];
  const recs = copies.reduce((a, c) => a + 3 + c.childRecords, 1);
  return { label: "C", file, blueprint: false, devOnly: true, first: "002000", last: "00FFFF", records: recs, own: recs, idsUsed: recs, masters: ["Starfield.esm"],
    headerFlags: "0x401", linkOrigins: { "Starfield.esm": 30000 }, staleLinks: [], formLists: [], unresolved: [], skipped: [], copies, sha256: "c".repeat(64) };
}

function buildReport(bad) {
  const plugin = (label, file, masters, extra = {}) => {
    const copies = label === "A" ? [...copiesOf(file, 0x1103), variantOf(file, 0x1107)] : copiesOf(file, 0x1181);
    const n = (label === "A" ? 3 : 1) + copies.reduce((a, c) => a + c.idsUsed, 0);
    return { label, file, blueprint: label === "B", records: n, own: n, idsUsed: n, masters,
      shipRanges: { camulus: ["002000", "004FFF"], cutter: ["00C000", "00C7FF"] },
      headerFlags: label === "B" ? "0xC01" : "0x401", linkOrigins: { "Starfield.esm": 900 }, staleLinks: [], formLists: [], unresolved: [],
      copies, sha256: (label === "A" ? "a" : "b").repeat(64), ...extra };
  };
  return { format: "sktr-wp015-build/1", source: "winner", resolved: {}, travel: [0, 1, 2, 3, 4].map((i) => ({ formKey: `0${i}0001:Starfield.esm`, space: `System${i}`, editorId: `ArrivalMarker${i}` })),
    landing: [
      { formKey: "100001:Starfield.esm", space: "JemisonFlatlands", editorId: null },
      { formKey: "100002:Starfield.esm", space: "AkilaHills", editorId: null },
      { formKey: "100003:Starfield.esm", space: "MarsCydoniaPlain", editorId: null },
      { formKey: "100004:Starfield.esm", space: "PlanetJaffaIII", editorId: null },
    ],
    plugins: bad
      ? [plugin("A", "SkTr_Proto_WP015_Ships.esm", ["Starfield.esm", "BlueprintShips-Starfield.esm"], { staleLinks: ["CELL 0426CDF7:BlueprintShips-Starfield.esm"] }),
        plugin("B", "BlueprintShips-SkTr_Proto_WP015.esm", ["Starfield.esm", "BlueprintShips-Starfield.esm"], { own: 40 })]
      : [plugin("A", "SkTr_Proto_WP015_Ships.esm", ["Starfield.esm"]), plugin("B", "BlueprintShips-SkTr_Proto_WP015.esm", ["Starfield.esm"]), fullCellPlugin()] };
}

function ships(tree, bad, cut) {
  const log = new Log();
  boot(log, "start", 1, 1); space(log);
  const ship = (tag, ok) => log.l(`spawn|ok=yes base=X ref=FF0010A0 alias=yes jumped=yes persist=no`)
    .l(ok ? `ship|tag=${tag} ref=FF0010A0 base=FD010101 enabled=yes p3d=yes weapons=4 engines=2 shields=1 gravdrives=1 reactors=1 hull=${F(1520)} crew=${F(4)} doors=1 ramps=1 cargo=${F(1200)} pilot=FF0010A1 pilotbase=FD010103 length=${F(4600)}`
      : `ship|tag=${tag} ref=none base=FD010101`)
    .l(`release|tag=${tag} ref=FF0010A0 released=yes`);
  for (const t of ["vanilla_camulus", "copy_a", "copy_b", "vanilla_cutter", "cutter_a", "cutter_b"]) ship(t, !bad || t.startsWith("vanilla"));
  for (const t of ["copy_a", "copy_b"]) {
    if (bad) log.l(`fight|tag=${t} ran=no`);
    else log.l(`fight|tag=${t} ran=yes seconds=${F(31)} combat=yes target_hull_start=${F(900)} target_hull_end=${F(120)} target_dead=no moved=${F(5321.5)} pilot=FF0010A1 pilotbase=FD010103 captain=FD010103 captain_ours=yes`);
  }
  // b27: the default full cutter hurts the target, the explicit childless one does not (bad tree: neither)
  log.l(`fight|tag=cutter_a ran=yes seconds=${F(9)} combat=yes target_hull_start=${F(469)} target_hull_end=${F(bad ? 469 : 0)} target_dead=${bad ? "no" : "yes"} moved=${F(1500)} pilot=FF0010A3 pilotbase=FD01C00F captain=None captain_ours=no`);
  log.l(`fight|tag=cutter_childless ran=yes seconds=${F(60)} combat=yes target_hull_start=${F(469)} target_hull_end=${F(469)} target_dead=no moved=${F(900)} pilot=FF0010A4 pilotbase=FD011106 captain=None captain_ours=no`);
  boardLines(log, bad ? "differs" : "same");
  log.l(`audit|phase=ships_end kw=0 live=0 aliases=0 persist=0 vars=0`);
  if (!cut) log.done("ships", 1, "end");
  session(tree, "ships", 1, log);
}

// b27: the boarding check lines (harness BoardCheck) for vanilla_cutter (positive control), cutter_a (the full copy) and
// cutter_childless (negative control); the case decides what the full copy and the controls show
function boardLines(log, kind) {
  const ok = { doors: 1, ramps: 1, docked: "yes", docked_ships: 1, dock_door: "yes", aboard: "yes", loc_ship: "yes", seat: "yes", at_seat: "yes", seat_dist: F(0.6), back_home: "yes", released: "yes" };
  const none = { ...ok, doors: 0, ramps: 0, dock_door: "no", aboard: "no", loc_ship: "no", seat: "no", at_seat: "no", seat_dist: F(-1) };
  const line = (tag, f) => log.l(`boardcheck|tag=${tag} ran=yes ` + Object.entries(f).map(([k, v]) => `${k}=${v}`).join(" "));
  if (kind === "not_run") { log.l(`boardcheck|tag=vanilla_cutter ran=no base=0002CC6C`); line("cutter_a", ok); line("cutter_childless", none); return; }
  line("vanilla_cutter", kind === "pos_fails" ? { ...ok, aboard: "no", at_seat: "no" } : ok);
  line("cutter_a", kind === "differs" ? { ...ok, doors: 0, dock_door: "no", seat: "no", at_seat: "no" } : ok);
  line("cutter_childless", kind === "neg_boards" ? ok : none);
}

function dock(tree, bad, cut) {
  const log = new Log(); boot(log, "start", 1, 2); space(log);
  log.l(`spawn|ok=yes base=FD010102 ref=FF0010B0 alias=yes jumped=yes persist=no`);
  if (bad) log.l(`dock|tag=g20 try=home result=no`).l(`dock|tag=g20 result1=no docked=no how=home home_docked_with=no hunter_docked_with=no`);
  else log.l(`dock|tag=g20 result1=yes docked=yes how=hunter home_docked_with=yes hunter_docked_with=yes`);
  log.l(`vanilla_boarders|count=0 docked=${bad ? "no" : "yes"}`).l(`dockentry|door=FF0010B5 linked=FF000D31 marker=FF000D32 linked_ship=FF000D2A`);
  for (let i = 0; i < 4; i++) log.l(`boarder_placed|i=${i} ref=FF0010C${i}`);
  for (let i = 0; i < 4; i++) log.l(`boarder|i=${i} ref=FF0010C${i} route=door in_home=${bad ? "no" : "yes"} same_loc=${bad ? "no" : "yes"} hostile=yes combat=yes dist=${F(420)}`);
  log.l(`undock|tag=g20 docked=no`).l(`release|tag=g20 ref=FF0010B0 released=yes`).l(`audit|phase=dock_end kw=0 live=0 aliases=0 persist=0 vars=0`);
  if (!cut) log.done("dock", 1, "end");
  session(tree, "dock", 1, log);
}

function guard(tree, bad, cut) {
  const a = new Log(); boot(a, "start", 1, 3); space(a);
  const g = (s) => a.l(`guard|${s}`);
  g(`case=docked step=docked can_release=${bad ? "yes" : "no"} released=${bad ? "yes" : "no"}`);
  g(`case=docked step=undocked can_release=yes released=yes`);
  g(`case=aboard step=aboard can_release=no released=no`);
  g(`case=aboard step=back_home_docked can_release=no released=no`);
  g(`case=aboard step=undocked can_release=yes released=yes`);
  g(`case=pilot step=seat seat=FF0010D9 sit=3 in_ship=yes home=yes owned=yes`);
  for (const p of ["cleanup", "watchdog", "shutdown"]) g(`case=pilot step=${p} can_release=no enabled=yes deleted=no alias=no`);
  g(`case=pilot step=after_paths enabled=yes deleted=no cargo=777 alias=no home=yes owned=yes`);
  a.l(`audit|phase=guard_before_save kw=1 live=1 aliases=0 persist=0 vars=0`).l(`save|name=wp015-guard-next`);
  a.done("guard", 1, "wp015-guard-next");
  session(tree, "guard", 1, a);
  if (cut) return;
  const b = new Log(); boot(b, "load", 2, 3);
  b.l(`guard|case=pilot step=after_load home=FF0010D0 home_is_cutter=yes enabled=yes cargo=777 owned_count=2`).l(`audit|phase=guard_after_load kw=1 live=1 aliases=0 persist=0 vars=0`);
  b.done("guard", 2, "end");
  session(tree, "guard", 2, b);
}

function soakLike(tree, program, bad, cut) {
  let ff = 0x0001a000, cycle = 0;
  const n = cut ? 3 : 5;
  for (let k = 1; k <= n; k++) {
    if (bad && program === "soak" && k > 1) ff -= 0x100; // the bad tree: the counter goes back after each load
    const log = new Log(); boot(log, k === 1 ? "start" : "load", k, program === "soak" ? 4 : 5);
    if (k === 1) space(log);
    log.l(`block|program=${program} block=${k} start_cycle=${cycle + 1}`);
    for (let c = 1; c <= 10; c++) {
      cycle++;
      if (program === "control") log.l(`cycle|n=${cycle} spawned=no boarded=no`);
      else {
        const boarded = c % 5 === 0;
        if (boarded) log.l(`engines|tag=cycle${cycle} engine_health=${F(0)} av=2B1F3A`).l(`dock|tag=cycle${cycle} result1=yes docked=yes how=hunter home_docked_with=yes hunter_docked_with=yes`)
          .l(`board|tag=cycle${cycle} aboard=yes ship=FF0010E0`).l(`crew|tag=cycle${cycle} aboard=3 killed=3`).l(`undock|tag=cycle${cycle} docked=no`);
        log.l(`release|tag=cycle${cycle} ref=FF0010E0 released=yes`).l(`release|tag=cycle${cycle}_t ref=FF0010E1 released=yes`)
          .l(`cycle|n=${cycle} spawned=yes fought=yes boarded=${boarded ? "yes" : "no"} crew_killed=${boarded ? 3 : 0} released=yes`);
      }
      const leak = bad && program === "soak" && cycle > 40;
      log.l(`audit|phase=cycle${cycle} kw=${leak ? 1 : 0} live=${leak ? 1 : 0} aliases=0 persist=0 vars=0`);
      ff += program === "soak" ? 0x40 : 0x2;
      log.l(`probe|phase=cycle${cycle} ff=${ff.toString(16).toUpperCase()}`);
    }
    log.l(`travel|block=${k} ok=yes dest=FF00${k}001 idx=${k === 5 ? 0 : k - 1} loc_changed=yes in_space=yes`);
    log.l(`audit|phase=${program}_measure_b${k} kw=0 live=0 aliases=0 persist=0 vars=0`).l(`probe|phase=${program}_measure_b${k} ff=${(ff + 1).toString(16).toUpperCase()}`);
    for (let m = 1; m <= 3; m++) log.l(`save|name=wp015-${program}-b${k}-m${m}`);
    log.l(`measure|program=${program} block=${k} cycle=${cycle} saves=3`);
    const next = k < 5 ? `wp015-${program}-next${k}` : "end";
    if (k < 5) log.l(`save|name=${next}`);
    log.done(program, k, next);
    session(tree, program, k, log);
  }
}

function longRun(tree, bad, cut) {
  const log = new Log(); boot(log, "load", 1, 9); space(log);
  log.l(`measure|program=long block=0 cycle=0 saves=3`).l(`block|program=long block=1 start_cycle=1`);
  for (let c = 1; c <= (cut ? 4 : 10); c++) {
    log.l(`release|tag=cycle${c} ref=FF0010E0 released=yes`).l(`cycle|n=${c} spawned=yes fought=yes boarded=no crew_killed=0 released=yes`)
      .l(`audit|phase=cycle${c} kw=0 live=${bad && c === 7 ? 1 : 0} aliases=0 persist=0 vars=0`).l(`probe|phase=cycle${c} ff=${(0x0002a000 + c * 0x40).toString(16).toUpperCase()}`);
  }
  if (cut) { session(tree, "long", 1, log); return; }
  log.l(`measure|program=long block=1 cycle=10 saves=3`).done("long", 1, "end");
  session(tree, "long", 1, log);
}

function sizes(tree, bad) {
  const blk = (base, step) => Object.fromEntries([1, 2, 3, 4, 5].map((b) => {
    const m = [0, 1, 2].map((i) => base + step * b + i * 10);
    return [`b${b}`, { saves: m.map((_, i) => `wp015-x-b${b}-m${i + 1}`), sizes: m, median: m[1] }];
  }));
  const lg = (b0, b1) => ({ b0: { sizes: [b0 - 10, b0, b0 + 10], median: b0 }, b1: { sizes: [b1 - 10, b1, b1 + 10], median: b1 } });
  put(tree, "sizes.json", { format: "sktr-wp015-sizes/1", soak: blk(9_000_000, bad ? 60_000 : 4_000), control: blk(8_950_000, 2_000),
    long: lg(31_000_000, bad ? 31_050_000 : 31_008_000) });
}

function g60(tree, bad, cut) {
  const n = cut ? 4 : 20;
  for (let k = 1; k <= n; k++) {
    const log = new Log(); boot(log, k === 1 ? "start" : "load", k, 6);
    if (k === 1) { space(log); log.l(`g60|setup a=FF0011A0 b=FF0011A1 a_disabled=yes b_disabled=yes`); }
    if (k === 11) log.l(`g60|swap round=11 from=FF0011A0 to=FF0011A1 a_disabled=yes`);
    const lost = bad && k >= 8;
    log.l(`g60|round=${k} stage=${k > 10 ? 2 : 1} a=FF0011A0 b=${lost ? "none" : "FF0011A1"} same_a=yes same_b=${lost ? "no" : "yes"} active_disabled=yes`);
    log.l(`g60|round=${k} step=arrive jumped=yes enabled=yes essential=yes`);
    if (k === 5) {
      log.l(`g60|aboard count=3 bases=FD010103,2B4F11,2B4F12, pilot=FF0011A9 pilotbase=FD010103`)
        .l(`g60|captain placed=yes ref=FF0011B0 in_ship=yes dist_seat=${F(35)} sit=3`)
        .l(`g60|captain_killed dead=yes alias=yes ship_dead=no ship_essential=yes pilot_after=none pilot_changed=yes ship_hull=${F(800)}`);
    }
    log.l(`g60|round=${k} step=bleedout seen=yes dead=no hull=${F(0)} waited=${F(4)}`);
    log.l(`g60|round=${k} step=escape disabled=yes deleted=no dead=no`);
    if (k === 20) {
      log.l(`release|tag=g60_a ref=FF0011A0 released=yes`).l(`release|tag=g60_b ref=FF0011A1 released=yes`).l(`audit|phase=g60_end kw=0 live=0 aliases=0 persist=0 vars=0`);
      log.done("g60", k, "end");
    } else { log.l(`save|name=wp015-g60-next${k}`); log.done("g60", k, `wp015-g60-next${k}`); }
    session(tree, "g60", k, log);
  }
}

function g61(tree, bad, cut) {
  const log = new Log(); boot(log, "start", 1, 7);
  const upm = 64;
  log.l(`g61|units player_h=${F(115.2)} upm=${F(upm)} source=height`);
  const reliefs = [2, 35, 10, 8];
  for (let i = 0; i < 4; i++) {
    log.l(`g61|site=${i} ref=FF00${i}001 at_site=yes space=no marker_base=2C5F01`);
    log.l(`g61|cand site=${i} d=${F(200 * upm)} ang=0 real=${F(200 * upm)} dz=${F(3)} can=${bad ? "no" : "yes"}`);
    if (!bad) {
      log.l(`g61|land site=${i} started=yes landed=yes waited=${F(22)} dist=${F(205 * upm)} ship_dz=${F(1)} ramps=1 p3d=yes`)
        .l(`g61|crew site=${i} placed=yes dist_start=${F(203 * upm)} dist_after=${F(150 * upm)} closer=yes`)
        .l(`g61|takeoff site=${i} airborne=yes waited=${F(14)}`).l(`release|tag=g61 ref=FF0010F0 released=yes`);
    } else log.l(`release|tag=g61 ref=FF0010F0 released=yes`);
    log.l(`g61|site=${i} done landed=${bad ? "no" : "yes"} tries=${bad ? 32 : 1} relief=${F(reliefs[i] * upm)} minz=${F(100)} maxz=${F(100 + reliefs[i] * upm)}`);
  }
  log.l(`audit|phase=g61_end kw=0 live=0 aliases=0 persist=0 vars=0`);
  if (!cut) log.done("g61", 1, "end");
  session(tree, "g61", 1, log);
}

function hail(tree, bad, cut) {
  const log = new Log(); boot(log, "start", 1, 8); space(log);
  log.l(`spawn|ok=yes base=FD010102 ref=FF0010F5 alias=yes jumped=yes persist=no`).l(`hail|shown=yes kind=message ship=FF0010F5`);
  if (!cut) log.l(`hail|reply=${bad ? -1 : 1}`).l(`release|tag=hail ref=FF0010F5 released=yes`).l(`audit|phase=hail_end kw=0 live=0 aliases=0 persist=0 vars=0`).done("hail", 1, "end");
  session(tree, "hail", 1, log);
}

// inspect.json as Inspector.Inspect writes it (ships with base and winnerVersion; the landing marker picked from the
// plan's sized list), for the good tree only (the controls of check-bor-evidence.mjs --controls start from it)
function inspectReport() {
  const version = (heldBy, key) => ({ heldBy, editorId: key === "camulus" ? "SE_ZW15LegendaryEclipticShipBuilt_Template" : "MantisShip_Template",
    components: ["FullNameComponent", "BlueprintComponent", "SpaceshipAIActorComponent", "FormLinkDataComponent"], blueprintItems: 60,
    pilot: "0055E3:Starfield.esm", linkOrigins: { "Starfield.esm": 120, "BlueprintShips-Starfield.esm": 2 },
    linkedCells: SOURCE[key].cells.map((c, i) => ({ formKey: `${c}:BlueprintShips-Starfield.esm`, keyword: null, definedIn: "BlueprintShips-Starfield.esm",
      heldBy: ["BlueprintShips-Starfield.esm"], editorId: (i ? "BlueprintExterior" : "BlueprintInterior") + key, refs: i ? 1000 : 900, navmeshes: 0, snapLinks: 20, refLinkOrigins: {} })) });
  const ship = (key) => ({ key, source: SOURCE[key].src, versions: ["Starfield.esm", "BlueprintShips-Starfield.esm"], winner: "BlueprintShips-Starfield.esm",
    base: version("Starfield.esm", key), winnerVersion: version("BlueprintShips-Starfield.esm", key) });
  const cand = [["ShipLandingMarker_40m_Small", 40, "1D6E5E"], ["ShipLandingMarker_60m_Medium", 60, "17DE66"], ["ShipLandingMarker_80m_Large", 80, "007145"]]
    .map(([editorId, metres, id]) => ({ editorId, metres, formKey: `${id}:Starfield.esm` }));
  return { format: "sktr-wp015-inspect/1", plugins: ["Starfield.esm", "SFBGS003.esm", "BlueprintShips-Starfield.esm"], ships: [ship("camulus"), ship("cutter")],
    resolved: { landingMarker: { type: "Furniture", master: "Starfield.esm", editorId: cand[1].editorId, formKey: cand[1].formKey, forShip: "cutter",
      footprintMetres: 38.5, marginMetres: 10, rule: "smallest >= footprint+margin", candidates: cand } },
    refsScanned: true, travel: [0, 1, 2, 3, 4].map((i) => ({ formKey: `0${i}0001:Starfield.esm`, space: `System${i}`, editorId: `ArrivalMarker${i}` })),
    landing: [1, 2, 3, 4].map((i) => ({ formKey: `10000${i}:Starfield.esm`, space: `Space${i}`, editorId: null })) };
}

function tree(name, bad, cut) {
  clock = 0;
  put(name, "build-ships.json", buildReport(bad));
  if (name === "good") {
    put(name, "inspect.json", inspectReport());
    put(name, "inspect.txt", "COMMAND=dotnet run\nINSPECT OK ships=2 resolved=8 travel=5 landing=4\nEXIT=0\n");
    put(name, "build-ships.txt", "COMMAND=dotnet run\nBUILD SHIPS OK plugins=3 source=winner\nEXIT=0\n");
    put(name, "plugins.sha256", `${"a".repeat(64)}  SkTr_Proto_WP015_Ships.esm\n${"b".repeat(64)}  BlueprintShips-SkTr_Proto_WP015.esm\n${"c".repeat(64)}  SkTr_Proto_WP015_FullCell.esm\n`);
  }
  ships(name, bad, cut); dock(name, bad, cut); guard(name, bad, cut);
  soakLike(name, "soak", bad, cut); soakLike(name, "control", false, cut);
  if (!cut) sizes(name, bad);
  g60(name, bad, cut); g61(name, bad, cut); hail(name, bad, cut); longRun(name, bad, cut);
  // companion: in the bad tree the companion did not load (no forms B)
  if (bad) {
    const p = path.join(name, `ships/session-1/${USER_LOG}`);
    files.set(p, files.get(p).replace(/b=FD020180 b_count=4/, "b=none b_count=0"));
  }
}

// the windowless steps gone wrong (controls of check-bor-evidence.mjs): a refused build, an unresolved entry, a
// release compile, a stale deploy, an inspect that found nothing
put("badbuild", "inspect.txt", "COMMAND=dotnet run\nEXIT=1\nE_NO_SHIP: 054511:Starfield.esm not found\n");
put("badbuild", "inspect.json", { ships: [], travel: [], landing: [] });
put("badbuild", "build-ships.txt", "COMMAND=dotnet run\nEXIT=1\nE_BLOCK_FULL: plugin A used 129 IDs\n");
put("badbuild", "build-ships.json", { format: "sktr-wp015-build/1", plugins: [{ label: "A", file: "SkTr_Proto_WP015_Ships.esm", idsUsed: 129, sha256: "1".repeat(64), copies: [{ key: "camulus" }], unresolved: ["resolved:landingMarker"], masters: ["Starfield.esm"] }] });
put("badbuild", "build-proto.txt", "COMMAND=python\nEXIT=1\nE_LOCK: the lock would change\n");
put("badbuild", "compile.json", { exit: 0, pex: "2".repeat(64), release_flag: true });
put("badbuild", "compile.txt", "COMMAND=PapyrusCompiler.exe SkTr_Proto015_Harness.psc -release\nEXIT=0\n");
put("badbuild", "deploy.json", { files: { "SkTr_Proto_WP015.esm": "3".repeat(64), "Scripts/SkTr_Proto015_Harness.pex": "4".repeat(64) } });
put("badbuild", "sizes.json", { format: "sktr-wp015-sizes/1", soak: { b1: { sizes: [1, 2, 3], median: 2 } } });

// b24: the fight controls (decide.mjs fightControls), one ships log per case under pilot/<case>/; the harness's Fight
// line format; check-session.mjs --fight-controls wants each case's verdict (PILOT_CASES)
function pilotCase(name) {
  clock = 0;
  const log = new Log(); boot(log, "start", 1, 1); space(log);
  const fight = (tag, end, dead, ours, pilot) => log.l(`fight|tag=${tag} ran=yes seconds=${F(dead ? 7 : 60)} combat=yes target_hull_start=${F(469)} target_hull_end=${F(end)} target_dead=${dead ? "yes" : "no"} moved=${F(860)} pilot=FF0202CC pilotbase=${pilot} captain=${ours ? pilot : "None"} captain_ours=${ours ? "yes" : "no"}`);
  fight("vanilla_camulus", 0, true, false, "00054512");
  fight("copy_a", 469, false, true, "FD091106");
  fight("cutter_a", 469, false, false, "FD09110A");
  if (name !== "not_run") fight(name === "wrong_token" ? "pilot_vanila" : "pilot_vanilla", name === "ship_record" ? 469 : 120, false, name !== "wrong_pilot", "00054512");
  log.done("ships", 1, "end");
  let text = log.text();
  // the game's case folding (bor b22): topics upper-cased, tags and words capitalised
  if (name === "folded") text = text.replace(/\|fight\|/g, "|FIGHT|").replace(/=([a-z][a-z0-9_]*)(?=\s|$)/gm, (m, v) => "=" + v[0].toUpperCase() + v.slice(1));
  put(`pilot/${name}`, `ships/session-1/${USER_LOG}`, text);
}
for (const c of Object.keys(PILOT_CASES)) pilotCase(c);

// b26: the full-cell controls (decide.mjs fullCellControls), one ships log per case under fullcell/<case>/:
//   cells        both full-cell copies kill the target, their childless copies do nothing (exterior-only hurts too)
//   not_cells    the full-cell copies do no damage while both vanilla controls do
//   combat_only  as not_cells, but every copy reports combat=yes (the control: combat alone is no damage)
//   folded       cells as the game folds it (FIGHT topic, capitalised tags and words)
//   not_run      plugin C missing: the full-cell fights ran=no
//   wrong_pilot  cells, but the full-cell fights flew another pilot (captain_ours=no)
function fullCellCase(name) {
  clock = 0;
  const log = new Log(); boot(log, "start", 1, 1); space(log);
  const fight = (tag, hurt, ours, pilot) => log.l(`fight|tag=${tag} ran=yes seconds=${F(hurt ? 8 : 60)} combat=${name === "combat_only" || hurt ? "yes" : "no"} target_hull_start=${F(469)} target_hull_end=${F(hurt ? 0 : 469)} target_dead=${hurt ? "yes" : "no"} moved=${F(900)} pilot=FF0202CC pilotbase=${pilot} captain=${ours ? pilot : "None"} captain_ours=${ours ? "yes" : "no"}`);
  const cells = ["cells", "folded", "wrong_pilot"].includes(name);
  fight("vanilla_camulus", true, false, "00054512");
  fight("copy_a", false, true, "FD091106");
  fight("cutter_a", false, false, "FD09110A");
  fight("pilot_vanilla", false, true, "00054512");
  fight("vanilla_cutter", true, true, "0002CC6D");
  if (name === "not_run") for (const t of ["camulus_full", "cutter_full", "cutter_exterior"]) log.l(`fight|tag=${t} ran=no`);
  else {
    fight("camulus_full", cells, name !== "wrong_pilot", name === "wrong_pilot" ? "FD091106" : "00054512");
    fight("cutter_full", cells, name !== "wrong_pilot", name === "wrong_pilot" ? "FD09110A" : "0002CC6D");
    fight("cutter_exterior", cells, name !== "wrong_pilot", "0002CC6D");
  }
  log.done("ships", 1, "end");
  let text = log.text();
  if (name === "folded") text = text.replace(/\|fight\|/g, "|FIGHT|").replace(/=([a-z][a-z0-9_]*)(?=\s|$)/gm, (m, v) => "=" + v[0].toUpperCase() + v.slice(1));
  put(`fullcell/${name}`, `ships/session-1/${USER_LOG}`, text);
}
for (const c of Object.keys(FULL_CELL_CASES)) fullCellCase(c);

// b27: the boarding check (decide.mjs board), one ships log per case under board/<case>/ (BOARD_CASES):
//   same        the full copy matches the vanilla Razorleaf, the childless copy fails (Yes)
//   differs     the full copy has no door and no seat (No)
//   neg_boards  the childless copy boards like the vanilla ship: the control did not hold (Partial)
//   pos_fails   the vanilla Razorleaf could not be boarded: the check cannot judge (Partial)
//   folded      same, as the game folds it (BOARDCHECK topic, capitalised words) (Yes)
//   not_run     the vanilla control did not run (no answer)
function boardCase(name) {
  clock = 0;
  const log = new Log(); boot(log, "start", 1, 1); space(log);
  boardLines(log, name === "folded" ? "same" : name);
  log.done("ships", 1, "end");
  let text = log.text();
  if (name === "folded") text = text.replace(/\|boardcheck\|/g, "|BOARDCHECK|").replace(/=([a-z][a-z0-9_]*)(?=\s|$)/gm, (m, v) => "=" + v[0].toUpperCase() + v.slice(1));
  put(`board/${name}`, `ships/session-1/${USER_LOG}`, text);
}
for (const c of Object.keys(BOARD_CASES)) boardCase(c);

tree("good", false, false);
tree("bad", true, false);
tree("incomplete", false, true);

const check = process.argv.includes("--check");
const stale = [];
for (const [rp, content] of files) {
  const p = path.join(FIXTURES, rp);
  if (check) { if (!fs.existsSync(p) || fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n") !== content.replace(/\r\n/g, "\n")) stale.push(rel(p)); }
  else { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, content); }
}
if (check) {
  const want = new Set([...files.keys()].map((k) => path.join(FIXTURES, k)));
  const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]) : [];
  for (const t of ["good", "bad", "incomplete", "badbuild", "pilot", "fullcell", "board"]) for (const f of walk(path.join(FIXTURES, t))) if (!want.has(f)) stale.push(rel(f) + " (extra)");
  if (stale.length) { for (const s of stale.slice(0, 20)) console.error("FAIL stale " + s); process.exit(1); }
  console.log(`FIXTURES FRESH trees=7 files=${files.size}`);
} else console.log(`FIXTURES WRITTEN trees=7 files=${files.size}`);
