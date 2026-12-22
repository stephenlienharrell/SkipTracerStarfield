// WP-015: the deciders. Each reads the evidence of one question and returns
//   { question, answer: "Yes" | "No" | "Partial" | null, branch, facts: {...}, notes: [...], missing: [...] }
// answer null means the evidence is incomplete (the session did not run to its DONE line, a session is missing):
// that is never a No (a verify gate is met by a well-evidenced answer, not by a missing one).
// Evidence layout (tests/gates/WP-015/evidence/, written by tests/gates/WP-015/bor/wp015_runs.py):
//   build-ships.json            the ship tool's build report (masters, flags, copies, stale links, landing sites)
//   <program>/session-<k>/SkTr_Harness015.user.log   one folder per game session of the program
//   <program>/session-<k>/session.json               what the runner enabled for that session (plugins, mods)
//   sizes.json                  save sizes per program and block (median of the three measure saves)
import fs from "node:fs";
import path from "node:path";
import { readSessions, readJson, is, yes, num, hexOk, SHIPS_PLAN } from "./lib.mjs";

export const QUESTIONS = ["g04", "records", "companion", "g20", "guard", "g13", "probe", "long", "g60", "g61", "hail", "board"];
const ALLOWED_MASTERS = ["Starfield.esm", "SFBGS003.esm"];
const KB100 = 100 * 1024;

function ctx(dir) {
  const j = (n) => { const p = path.join(dir, n); return fs.existsSync(p) ? readJson(p) : null; };
  return { dir, build: j("build-ships.json"), sizes: j("sizes.json"), sessions: (p) => readSessions(path.join(dir, p)) };
}

function result(question) {
  return { question, answer: null, branch: "", facts: {}, notes: [], missing: [] };
}

const lines = (log, topic, pred = () => true) => (log ? log.lines.filter((l) => l.topic === topic && pred(l.f)) : []);
const one = (log, topic, pred) => lines(log, topic, pred)[0];

/** The single-session programs: the session must have run to DONE for the program. */
function single(c, program, r) {
  const s = c.sessions(program)[0];
  if (!s || !s.log) { r.missing.push(`${program}/session-1 user log`); return null; }
  if (!s.log.done.some((d) => d.program === program)) r.missing.push(`${program}: no DONE line`);
  return s;
}

function shipOk(f) {
  return f && f.ref !== "none" && yes(f.enabled) && yes(f.p3d) && num(f.weapons) + num(f.engines) > 0;
}

// b26: "fights" means the target took damage (its hull dropped or it died). bor b23-b25: our copies were in combat for
// 60 s and did 0 damage, so combat=Yes alone is no fight (check-session.mjs --g04-controls has the control).
export function fightOk(f) {
  if (!f || !yes(f.ran)) return { flies: false, fights: false, ours: false, combat: false, damage: 0 };
  const flies = num(f.moved) > 100;
  const h0 = num(f.target_hull_start), h1 = num(f.target_hull_end);
  const damage = Number.isFinite(h0) && Number.isFinite(h1) ? Math.max(0, h0 - h1) : 0;
  const fights = yes(f.target_dead) || damage > 0;
  return { flies, fights, ours: yes(f.captain_ours), combat: yes(f.combat), damage };
}

// b24: the fight controls of the ships session. Every Fight line read as a control (tags and words without regard to
// case, lib.mjs kv): damage = target hull lost, for vanilla_camulus (vanilla ship, vanilla pilot), copy_a (our copy,
// our captain), cutter_a and pilot_vanilla (our Camulus copy flown by the vanilla pilot, ships.plan.json pilotVariants).
// The verdict compares only fights that ran with the wanted pilot:
//   captain       pilot_vanilla hurts the target while copy_a does not: our captain is why the copies do no damage
//   ship_record   pilot_vanilla does no damage either while vanilla_camulus does: the copied ship record is why
//   copies_fight  copy_a hurts the target (nothing to explain)
//   not_run       a fight needed for the comparison is missing, did not run or flew the wrong pilot
//   unclear       anything else (e.g. vanilla_camulus did no damage this session)
// the committed cases (tests/gates/WP-015/fixtures/pilot/<case>, written by fixtures.mjs) and the verdict each must give
export const PILOT_CASES = { captain: "captain", ship_record: "ship_record", folded: "captain", not_run: "not_run", wrong_pilot: "not_run", wrong_token: "not_run" };
export const CONTROL_TAGS = ["vanilla_camulus", "copy_a", "copy_b", "cutter_a", "pilot_vanilla"];
export function fightControls(dir) {
  const s = readSessions(path.join(dir, "ships"))[0];
  const rows = {};
  for (const tag of CONTROL_TAGS) {
    const l = s && s.log ? one(s.log, "fight", (f) => f.tag === tag) : null;
    if (!l) { rows[tag] = { ran: false }; continue; }
    const f = l.f, h0 = num(f.target_hull_start), h1 = num(f.target_hull_end);
    rows[tag] = { ran: yes(f.ran), damage: Number.isFinite(h0) && Number.isFinite(h1) ? Math.max(0, h0 - h1) : NaN, dead: yes(f.target_dead),
      moved: num(f.moved), pilotbase: f.pilotbase, wanted_pilot: yes(f.captain_ours), combat: yes(f.combat) };
  }
  const hurt = (r) => r.ran && (r.damage > 0 || r.dead);
  const ok = (r) => r.ran && Number.isFinite(r.damage);
  const v = rows.vanilla_camulus, a = rows.copy_a, p = rows.pilot_vanilla;
  let verdict = "unclear";
  if (ok(a) && hurt(a)) verdict = "copies_fight";
  else if (!ok(v) || !ok(a) || !ok(p) || !a.wanted_pilot || !p.wanted_pilot) verdict = "not_run";
  else if (hurt(p)) verdict = "captain";
  else if (hurt(v)) verdict = "ship_record";
  return { verdict, rows };
}

// b26: the full-cell controls (ships.plan.json fullCellVariants, plugin C). Each base compares its full-cell copy (both
// blueprint cells keep their placed refs, navmeshes and snap links; vanilla pilot) with its childless copy and with the
// vanilla ship of the same base, all against the same vanilla Razorleaf target; damage = target hull lost or dead
// (combat alone is not damage):
//   camulus: camulus_full vs pilot_vanilla (childless, vanilla pilot) and vanilla_camulus
//   cutter:  cutter_full  vs cutter_a (childless) and vanilla_cutter
// per base: cells (the full copy hurts the target and the childless one does not: the cells' children give the weapons),
// full_fights (both hurt), not_cells (the full copy does no damage while the vanilla control does), not_run (the full
// fight is missing, did not run or flew another pilot), unclear (e.g. the vanilla control did no damage either).
// verdict: cells if a base says cells; not_cells if every base that ran says not_cells; not_run if none ran; else
// unclear. exterior: what cutter_exterior (only the exterior cell keeps its children) did: hurts, no_damage, not_run.
export const FULL_CELL_CASES = { cells: "cells", not_cells: "not_cells", combat_only: "not_cells", folded: "cells", not_run: "not_run", wrong_pilot: "not_run" };
export const FULL_CELL_TAGS = ["vanilla_camulus", "pilot_vanilla", "camulus_full", "vanilla_cutter", "cutter_a", "cutter_full", "cutter_exterior"];
export function fullCellControls(dir) {
  const s = readSessions(path.join(dir, "ships"))[0];
  const rows = {};
  for (const tag of FULL_CELL_TAGS) {
    const l = s && s.log ? one(s.log, "fight", (f) => f.tag === tag) : null;
    const o = fightOk(l && l.f);
    rows[tag] = { ran: !!l && yes(l.f.ran), damage: o.damage, hurt: o.fights, combat: o.combat, wanted_pilot: o.ours, pilotbase: l ? l.f.pilotbase : undefined };
  }
  const base = (full, childless, control) => {
    const f = rows[full], c = rows[childless], v = rows[control];
    if (!f.ran || !f.wanted_pilot) return "not_run";
    if (f.hurt && c.ran && !c.hurt) return "cells";
    if (f.hurt) return "full_fights";
    if (v.ran && v.hurt) return "not_cells";
    return "unclear";
  };
  // b27: plugin A's cutter is a full copy by default; the childless Razorleaf is cutter_childless when that fight ran
  const cutterChildless = s && s.log && one(s.log, "fight", (f) => f.tag === "cutter_childless") ? "cutter_childless" : "cutter_a";
  if (cutterChildless === "cutter_childless") {
    const l = one(s.log, "fight", (f) => f.tag === "cutter_childless"), o = fightOk(l.f);
    rows.cutter_childless = { ran: yes(l.f.ran), damage: o.damage, hurt: o.fights, combat: o.combat, wanted_pilot: o.ours, pilotbase: l.f.pilotbase };
  }
  const bases = { camulus: base("camulus_full", "pilot_vanilla", "vanilla_camulus"), cutter: base("cutter_full", cutterChildless, "vanilla_cutter") };
  const vals = Object.values(bases), ran = vals.filter((v) => v !== "not_run");
  let verdict = "unclear";
  if (vals.includes("cells")) verdict = "cells";
  else if (!ran.length) verdict = "not_run";
  else if (ran.every((v) => v === "not_cells")) verdict = "not_cells";
  const e = rows.cutter_exterior;
  const exterior = !e.ran || !e.wanted_pilot ? "not_run" : e.hurt ? "hurts" : "no_damage";
  return { verdict, bases, exterior, rows };
}

// b27 (D235): the full copy is plugin A's default; the explicit childless copy is the negative control. Facts only (g04
// notes): full_fights (cutter_a, full by default, hurts the target and cutter_childless does not), childless_fights
// (the childless copy hurts too: the control did not hold), no_damage (cutter_a did no damage), not_run (a fight is missing).
export function defaultCopyControls(dir) {
  const s = readSessions(path.join(dir, "ships"))[0];
  const get = (tag) => { const l = s && s.log ? one(s.log, "fight", (f) => f.tag === tag) : null; return l ? fightOk(l.f) : null; };
  const full = get("cutter_a"), bare = get("cutter_childless");
  const verdict = !full || !bare ? "not_run" : !full.fights ? "no_damage" : bare.fights ? "childless_fights" : "full_fights";
  return { verdict, cutter_a: full, cutter_childless: bare };
}

// b27: the boarding check of the ships session (harness BoardCheck): the vanilla Razorleaf is the positive control (it
// must dock, show its dock door, board, put the player in a ship-interior location and seat them), our childless copy the
// negative control (b25: doors=0 ramps=0; it must fail somewhere), our full copy (cutter_a, the shipping default) the
// test: Yes when it matches the vanilla ship in every boarding fact; No when it differs; Partial when a control did not
// hold (the check cannot judge); no answer when a boardcheck line is missing or did not run.
export const BOARD_FIELDS = ["doors", "ramps", "docked", "dock_door", "aboard", "loc_ship", "seat", "at_seat"];
export const BOARD_CASES = { same: "Yes", differs: "No", neg_boards: "Partial", pos_fails: "Partial", folded: "Yes", not_run: null };
export function board(dir) {
  const c = ctx(dir), r = result("board");
  const s = single(c, "ships", r);
  if (!s || r.missing.length) return r;
  const row = (tag) => {
    const l = one(s.log, "boardcheck", (f) => f.tag === tag);
    if (!l) return null;
    const f = l.f;
    return { ran: yes(f.ran), doors: num(f.doors), ramps: num(f.ramps), docked: yes(f.docked), dock_door: yes(f.dock_door), aboard: yes(f.aboard),
      loc_ship: yes(f.loc_ship), seat: yes(f.seat), at_seat: yes(f.at_seat), back_home: yes(f.back_home), released: yes(f.released) };
  };
  const v = row("vanilla_cutter"), full = row("cutter_a"), neg = row("cutter_childless");
  r.facts = { vanilla_cutter: v, cutter_a: full, cutter_childless: neg };
  for (const [n, x] of [["vanilla_cutter", v], ["cutter_a", full], ["cutter_childless", neg]]) if (!x || !x.ran) r.missing.push(`boardcheck ${n} (ran=yes)`);
  if (r.missing.length) return r;
  const boards = (x) => x.doors > 0 && x.docked && x.aboard && x.seat && x.at_seat;
  const posOk = boards(v) && v.back_home && v.released, negOk = !boards(neg);
  const diff = BOARD_FIELDS.filter((k) => full[k] !== v[k]);
  r.facts.differs = diff;
  if (!posOk) { r.answer = "Partial"; r.branch = "the vanilla Razorleaf (positive control) was not docked, boarded and seated by script and brought back: the check cannot judge the copy"; return r; }
  if (!negOk) { r.answer = "Partial"; r.branch = "the childless copy (negative control) boarded like the vanilla ship: the check does not tell full and childless copies apart"; return r; }
  if (!diff.length && full.back_home && full.released) { r.answer = "Yes"; r.branch = "the full copy docks, shows its dock door, boards, is a ship interior and seats the player like the vanilla Razorleaf, the childless copy does not: docking and boarding kept (D235)"; }
  else { r.answer = "No"; r.branch = `the full copy differs from the vanilla Razorleaf in ${diff.join(",") || "the way back or the release"}: boarding needs a fix in the copier (report the boardcheck lines)`; }
  return r;
}

// b26: stale links a dev-only variant makes on purpose. The pilot variant ("variant": "pilot") keeps the vanilla pilot
// link that our Camulus captain copy replaces, so the plugin's stale list holds "<variant ship> -> <its pilot>". Only that
// exact link of that variant is allowed; any other stale link still counts (check-session.mjs --g04-controls).
export const STALE_ALLOW = { pilot: (c) => (c.ship && c.pilot ? [`${c.ship} -> ${c.pilot}`] : []) };
export function staleSplit(p) {
  const ok = new Set((p.copies || []).flatMap((c) => (c.variant && STALE_ALLOW[c.variant] ? STALE_ALLOW[c.variant](c) : [])).map((x) => x.toLowerCase()));
  const all = p.staleLinks || [];
  return { allowed: all.filter((x) => ok.has(String(x).toLowerCase())), unexpected: all.filter((x) => !ok.has(String(x).toLowerCase())) };
}

function pluginOf(c, label) {
  return c.build && (c.build.plugins || []).find((p) => p.label === label);
}

function pluginFacts(p) {
  if (!p) return null;
  const masters = p.masters || [];
  return {
    file: p.file, masters, extraMasters: masters.filter((m) => !ALLOWED_MASTERS.includes(m)),
    ownOnly: p.own === p.records, stale: staleSplit(p).unexpected.length, staleAllowed: staleSplit(p).allowed.length, headerFlags: p.headerFlags,
    unresolved: (p.unresolved || []).length,
  };
}

// ---------------------------------------------------------------- G-04 and the ship records' file

export function g04(dir) {
  const c = ctx(dir), r = result("g04");
  const s = single(c, "ships", r);
  if (!c.build) r.missing.push("build-ships.json");
  if (!s || r.missing.length) return r;
  const per = {};
  for (const label of ["a", "b"]) {
    const ship = one(s.log, "ship", (f) => f.tag === `copy_${label}`);
    const fight = fightOk((one(s.log, "fight", (f) => f.tag === `copy_${label}`) || {}).f);
    const pf = pluginFacts(pluginOf(c, label.toUpperCase()));
    per[label] = { spawns: shipOk(ship && ship.f), ...fight, plugin: pf,
      cleanFile: !!pf && pf.extraMasters.length === 0 && pf.ownOnly && pf.stale === 0 };
  }
  r.facts = { copy_a: per.a, copy_b: per.b, vanilla_camulus: shipOk((one(s.log, "ship", (f) => f.tag === "vanilla_camulus") || {}).f) };
  // b24: the fight controls are facts, not part of the answer
  const fc = fightControls(dir);
  r.facts.fightControls = fc;
  r.notes.push(`fight controls verdict=${fc.verdict}`);
  // b26: the full-cell controls (plugin C), facts only
  const fcc = fullCellControls(dir);
  r.facts.fullCellControls = fcc;
  r.notes.push(`full cell verdict=${fcc.verdict} camulus=${fcc.bases.camulus} cutter=${fcc.bases.cutter} exterior=${fcc.exterior}`);
  // b27: the default full copy against the explicit childless one, facts only
  const dcc = defaultCopyControls(dir);
  r.facts.defaultCopyControls = dcc;
  r.notes.push(`default copy verdict=${dcc.verdict}`);
  const full = (x) => x.spawns && x.flies && x.fights && x.ours && x.cleanFile;
  const works = (x) => x.spawns && x.flies && x.fights;
  if (full(per.a) || full(per.b)) {
    r.answer = "Yes";
    r.branch = `copy in plugin ${full(per.a) ? "A (plain medium master)" : "B (blueprint companion)"}: spawns, flies, fights, our captain pilots, masters ${ALLOWED_MASTERS.join("+")} only, no override`;
  } else if (works(per.a) || works(per.b)) {
    const x = works(per.a) ? per.a : per.b;
    r.answer = "Partial";
    r.branch = !x.ours ? "the copy spawns, flies and fights, but its pilot is not our captain (captain on the ship's crew needs another route)"
      : `the copy works but its file needs ${x.plugin ? x.plugin.extraMasters.join(",") || "a fix (override or stale link)" : "?"}: decision RT-23 to Stephen`;
  } else {
    r.answer = "No";
    r.branch = "no copy of the Camulus spawned, flew and fought: legendary ships use the vanilla Camulus record placed with our captain (fallback in the WP-015 block)";
  }
  return r;
}

export function records(dir) {
  const c = ctx(dir), r = result("records");
  const s = single(c, "ships", r);
  if (!c.build) r.missing.push("build-ships.json");
  if (!s || r.missing.length) return r;
  const res = {};
  for (const label of ["A", "B"]) {
    const pf = pluginFacts(pluginOf(c, label));
    const tag = label.toLowerCase();
    const both = ["copy_", "cutter_"].map((pre) => shipOk((one(s.log, "ship", (f) => f.tag === pre + tag) || {}).f));
    res[label] = { plugin: pf, camulusSpawns: both[0], cutterSpawns: both[1] };
  }
  r.facts = res;
  const ok = (x) => x.plugin && x.plugin.extraMasters.length === 0 && x.plugin.ownOnly && x.plugin.stale === 0 && x.camulusSpawns && x.cutterSpawns;
  if (ok(res.A)) { r.answer = "Yes"; r.branch = "ship records live in a plain medium master with Starfield.esm (+SFBGS003.esm) as masters: SkipTracer.esm can hold them"; }
  else if (ok(res.B)) { r.answer = "Yes"; r.branch = "ship records need the blueprint companion file (BlueprintShips-<core>.esm, flag 0x800), masters Starfield.esm (+SFBGS003.esm) only"; }
  else if ((res.A.camulusSpawns || res.B.camulusSpawns)) {
    const x = res.A.camulusSpawns ? res.A : res.B;
    r.answer = "Partial";
    r.branch = `a copy spawns but its file ${x.plugin ? `lists masters ${x.plugin.masters.join(",")}, own=${x.plugin.ownOnly}, stale=${x.plugin.stale}` : "is missing from the report"}: decision RT-23 to Stephen (mastering BlueprintShips-Starfield.esm is a decision change)`;
  } else { r.answer = "No"; r.branch = "no copied ship spawned from either file"; }
  return r;
}

export function companion(dir) {
  const c = ctx(dir), r = result("companion");
  const s = single(c, "ships", r);
  if (!s || r.missing.length) return r;
  const sj = path.join(c.dir, "ships", "session-1", "session.json");
  if (!fs.existsSync(sj)) { r.missing.push("ships/session-1/session.json"); return r; }
  const sess = readJson(sj);
  const listed = (sess.plugins || []).some((p) => /^BlueprintShips-/i.test(p));
  const forms = one(s.log, "forms");
  if (!forms) { r.missing.push("forms line"); return r; }
  const loaded = hexOk(forms.f.b) && num(forms.f.b_count) > 0;
  r.facts = { listedInPlugins: listed, companionLoaded: loaded, b_count: num(forms.f.b_count) };
  if (listed) { r.notes.push("the companion was listed by the runner: auto-activation not tested"); r.answer = loaded ? "Partial" : "No"; r.branch = "companion listed explicitly"; return r; }
  r.answer = loaded ? "Yes" : "No";
  r.branch = loaded ? "BlueprintShips-SkTr_Proto_WP015.esm loaded with no plugins.txt entry (auto-activates with its parent)"
    : "the companion did not load without a plugins.txt entry: list it (or keep ships in the core file)";
  return r;
}

// ---------------------------------------------------------------- G-20 docking and boarding

export function g20(dir) {
  const c = ctx(dir), r = result("g20");
  const s = single(c, "dock", r);
  if (!s || r.missing.length) return r;
  const dock = lines(s.log, "dock", (f) => f.tag === "g20" && f.docked !== undefined).pop();
  const boarders = lines(s.log, "boarder", (f) => f.ref !== undefined && f.i !== undefined && f.route !== undefined);
  const inside = boarders.filter((b) => b.f.ref !== "none" && (yes(b.f.in_home) || yes(b.f.same_loc)) && yes(b.f.hostile));
  const audit = one(s.log, "audit", (f) => f.phase === "dock_end");
  const rel = one(s.log, "release", (f) => f.tag === "g20");
  const van = one(s.log, "vanilla_boarders");
  r.facts = { docked: !!dock && yes(dock.f.docked), how: dock && dock.f.how, boarders: boarders.length, inside: inside.length,
    route: boarders[0] && boarders[0].f.route, vanillaBoarders: van ? num(van.f.count) : null,
    released: !!rel && yes(rel.f.released), audit: audit ? { live: num(audit.f.live), aliases: num(audit.f.aliases) } : null };
  if (!dock) { r.missing.push("dock line"); return r; }
  const clean = r.facts.released && audit && num(audit.f.live) === 0 && num(audit.f.aliases) === 0;
  if (r.facts.docked && inside.length >= 3 && clean) { r.answer = "Yes"; r.branch = `NPC ship docks (${r.facts.how}), ${inside.length}/4 hostile crew board the player's ship (route ${r.facts.route}), cleanup leaves nothing`; }
  else if (r.facts.docked) { r.answer = "Partial"; r.branch = `docks, but ${inside.length}/4 crew inside${clean ? "" : ", cleanup left refs"}: boarding via the docking door needs the vanilla BE route (WP-048)`; }
  else { r.answer = "No"; r.branch = "the NPC ship did not dock: fallback (pre-approved N20, D223-225) disabling hail plus cutaway, crew placed aboard"; }
  return r;
}

// ---------------------------------------------------------------- F-32 release guard (B8)

export function guard(dir) {
  const c = ctx(dir), r = result("guard");
  const ss = c.sessions("guard");
  if (ss.length < 2 || !ss[0].log || !ss[1].log) { r.missing.push("guard sessions 1 and 2"); return r; }
  const [a, b] = ss;
  if (!a.log.done.some((d) => d.next === "wp015-guard-next")) r.missing.push("guard session 1 DONE next=wp015-guard-next");
  if (!b.log.done.length) r.missing.push("guard session 2 DONE");
  if (r.missing.length) return r;
  const g = (cs, st) => (one(a.log, "guard", (f) => f.case === cs && f.step === st) || {}).f;
  const checks = {
    docked_waits: (x) => x && is(x.can_release, "no") && is(x.released, "no"),
    undocked_releases: (x) => x && yes(x.can_release) && yes(x.released),
  };
  const out = {};
  out.docked_while_docked = checks.docked_waits(g("docked", "docked"));
  out.docked_after_undock = checks.undocked_releases(g("docked", "undocked"));
  out.aboard_inside = checks.docked_waits(g("aboard", "aboard"));
  out.aboard_back_home_docked = checks.docked_waits(g("aboard", "back_home_docked"));
  out.aboard_after_undock = checks.undocked_releases(g("aboard", "undocked"));
  const seat = g("pilot", "seat");
  out.pilot_seated = !!seat && (yes(seat.in_ship) || yes(seat.home) || yes(seat.owned));
  for (const p of ["cleanup", "watchdog", "shutdown"]) {
    const x = g("pilot", p);
    out[`pilot_${p}_left_alone`] = !!x && is(x.can_release, "no") && yes(x.enabled) && is(x.deleted, "no") && is(x.alias, "no");
  }
  const after = g("pilot", "after_paths");
  out.pilot_after_paths = !!after && yes(after.enabled) && is(after.deleted, "no") && is(after.alias, "no") && num(after.cargo) >= 777;
  const load = (one(b.log, "guard", (f) => f.step === "after_load") || {}).f;
  out.after_load_ship_kept = !!load && yes(load.enabled) && (yes(load.home_is_cutter) ? num(load.cargo) >= 777 : true);
  r.facts = { checks: out, seat: seat || null, after_load: load || null };
  const bad = Object.entries(out).filter(([, v]) => !v).map(([k]) => k);
  if (!seat) { r.missing.push("pilot seat line"); return r; }
  if (!bad.length) { r.answer = "Yes"; r.branch = "CanReleaseShip holds while docked, aboard and piloting; cleanup, watchdog and shutdown leave a player-held ship (cargo kept) through save/load"; }
  else if (bad.every((k) => k.startsWith("pilot_seated") || k === "after_load_ship_kept")) { r.answer = "Partial"; r.branch = `guard holds; not shown: ${bad.join(", ")}`; }
  else { r.answer = "No"; r.branch = `guard broke: ${bad.join(", ")}`; }
  return r;
}

// ---------------------------------------------------------------- G-13 soak and the probe

function chain(c, program, n, r) {
  const ss = c.sessions(program);
  if (ss.length < n) { r.missing.push(`${program}: ${ss.length}/${n} sessions`); return null; }
  for (let k = 0; k < n; k++) {
    const s = ss[k];
    if (!s.log) { r.missing.push(`${program}/${s.name} user log`); continue; }
    const done = s.log.done.find((d) => d.program === program);
    if (!done) { r.missing.push(`${program}/${s.name} DONE`); continue; }
    const want = k + 1 < n ? `wp015-${program}-next${k + 1}` : "end";
    if (done.next !== want) r.notes.push(`${program}/${s.name} next=${done.next}, expected ${want}`);
  }
  return ss.slice(0, n);
}

function cyclesOf(ss) {
  const all = ss.flatMap((s) => (s.log ? s.log.lines : []));
  const cyc = all.filter((l) => l.topic === "cycle");
  const audits = all.filter((l) => l.topic === "audit" && /^cycle\d+$/.test(l.f.phase));
  return { all, cyc, audits };
}

export function g13(dir) {
  const c = ctx(dir), r = result("g13");
  const soak = chain(c, "soak", 5, r);
  const control = chain(c, "control", 5, r);
  if (!c.sizes) r.missing.push("sizes.json");
  if (!soak || !control || r.missing.length) return r;
  const { all, cyc, audits } = cyclesOf(soak);
  const ns = new Set(cyc.map((l) => num(l.f.n)));
  const okCycles = cyc.filter((l) => yes(l.f.spawned) && yes(l.f.released)).length;
  const boarded = cyc.filter((l) => yes(l.f.boarded)).length;
  const dirtyAudits = audits.filter((l) => num(l.f.live) !== 0 || num(l.f.aliases) !== 0).map((l) => l.f.phase);
  const travel = all.filter((l) => l.topic === "travel");
  const travelOk = travel.filter((l) => yes(l.f.ok)).length;
  const loads = soak.slice(1).filter((s) => s.log.lines.some((l) => l.topic === "start" && /when=load/.test(l.text))).length;
  const sz = c.sizes;
  const med = (p, b) => (sz[p] && sz[p][`b${b}`] ? num(sz[p][`b${b}`].median) : NaN);
  const devMinusVanilla = med("soak", 5) - med("control", 5);
  const growth = (med("soak", 5) - med("soak", 1)) - (med("control", 5) - med("control", 1));
  r.facts = { cycles: ns.size, cyclesOk: okCycles, boarded, dirtyAudits, travelOk, travelLines: travel.length, loads,
    sizes: { soak_b1: med("soak", 1), soak_b5: med("soak", 5), control_b1: med("control", 1), control_b5: med("control", 5),
      devMinusVanilla, growthOverControl: growth, limit: KB100 } };
  if (Number.isNaN(devMinusVanilla)) { r.missing.push("sizes for soak/control blocks 1 and 5"); return r; }
  const fails = [];
  if (ns.size < 50 || okCycles < 50) fails.push(`cycles ${okCycles}/50`);
  if (boarded < 10) fails.push(`boarded ${boarded}/10`);
  if (dirtyAudits.length) fails.push(`audit not 0 after ${dirtyAudits.length} cycles (${dirtyAudits.slice(0, 3).join(",")})`);
  if (travelOk < 5) fails.push(`travel ${travelOk}/5`);
  if (loads < 4) fails.push(`loads ${loads}/4`);
  if (devMinusVanilla > KB100) fails.push(`dev minus vanilla ${devMinusVanilla} B > 100 KB`);
  if (growth > KB100) fails.push(`growth over control ${growth} B > 100 KB`);
  if (!fails.length) { r.answer = "Yes"; r.branch = `50 cycles, ${boarded} boardings, 5 travel/save/quit/load blocks; dbg audit 0 after every cycle; dev minus vanilla ${devMinusVanilla} B (limit 100 KB)`; }
  else { r.answer = "No"; r.branch = fails.join("; "); }
  return r;
}

export function probe(dir) {
  const c = ctx(dir), r = result("probe");
  const soak = chain(c, "soak", 5, r);
  if (!soak || r.missing.length) return r;
  const seq = soak.flatMap((s, k) => s.log.lines.filter((l) => l.topic === "probe").map((l) => ({ session: k + 1, phase: l.f.phase, ff: l.f.ff })));
  const vals = seq.filter((x) => hexOk(x.ff)).map((x) => ({ ...x, v: parseInt(x.ff, 16) >>> 0 }));
  let drops = 0;
  for (let i = 1; i < vals.length; i++) if (vals[i].v < vals[i - 1].v) drops++;
  r.facts = { probes: seq.length, valid: vals.length, first: vals[0] && vals[0].ff, last: vals.length ? vals[vals.length - 1].ff : null,
    drops, growth: vals.length ? vals[vals.length - 1].v - vals[0].v : null };
  if (vals.length < 50) { r.missing.push(`only ${vals.length} probe values (want one per cycle)`); return r; }
  r.answer = drops === 0 ? "Yes" : "Partial";
  r.branch = drops === 0 ? `dynamic FormID counter monotonic over ${vals.length} probes across 5 save/load sessions (growth ${r.facts.growth})`
    : `counter recorded, ${drops} drops (reuse after load): TP-19 records the values, the audit must not rely on monotonic IDs`;
  return r;
}

export function long(dir) {
  const c = ctx(dir), r = result("long");
  const s = single(c, "long", r);
  if (!c.sizes || !c.sizes.long) r.missing.push("sizes.json long (needs the LONG save from WP-009a)");
  if (!s || r.missing.length) return r;
  const { cyc, audits } = cyclesOf([s]);
  const okCycles = cyc.filter((l) => yes(l.f.spawned) && yes(l.f.released)).length;
  const dirty = audits.filter((l) => num(l.f.live) !== 0 || num(l.f.aliases) !== 0).length;
  const growth = num(c.sizes.long.b1.median) - num(c.sizes.long.b0.median);
  r.facts = { cycles: okCycles, dirtyAudits: dirty, growth };
  r.answer = okCycles >= 10 && dirty === 0 && growth <= KB100 / 5 ? "Yes" : "No";
  r.branch = `last 10 cycles on LONG: ${okCycles} ok, ${dirty} dirty audits, growth ${growth} B (limit 20 KB = 100 KB/50 x 10)`;
  return r;
}

// ---------------------------------------------------------------- G-60 persistent signature ship

export function g60(dir) {
  const c = ctx(dir), r = result("g60");
  const ss = chain(c, "g60", 20, r);
  if (!ss || r.missing.length) return r;
  const all = ss.flatMap((s) => s.log.lines);
  const rounds = {};
  for (const l of all.filter((x) => x.topic === "g60" && x.f.round !== undefined)) {
    const k = num(l.f.round);
    rounds[k] = rounds[k] || {};
    if (l.f.step) rounds[k][l.f.step] = l.f; else rounds[k].head = l.f;
  }
  const bad = [];
  for (let k = 1; k <= 20; k++) {
    const x = rounds[k] || {};
    if (!x.head || !yes(x.head.same_a) || !yes(x.head.same_b)) bad.push(`round ${k}: persistent refs not the same after load`);
    if (!x.arrive || !yes(x.arrive.enabled)) bad.push(`round ${k}: did not arrive`);
    if (!x.bleedout || !yes(x.bleedout.seen) || yes(x.bleedout.dead)) bad.push(`round ${k}: no bleedout or died`);
    if (!x.escape || !yes(x.escape.disabled) || yes(x.escape.deleted) || yes(x.escape.dead)) bad.push(`round ${k}: escape left it deleted or dead`);
  }
  const g = (t) => (all.find((l) => l.topic === "g60" && l.text.startsWith(t)) || {}).f || null;
  const end = all.find((l) => l.topic === "audit" && l.f.phase === "g60_end");
  r.facts = { rounds: Object.keys(rounds).length, bad: bad.slice(0, 10), badCount: bad.length,
    aboard: g("aboard"), captain: g("captain"), captainKilled: g("captain_killed"), swap: g("swap"),
    endAudit: end ? end.f : null };
  if (!end) r.notes.push("no g60_end audit");
  if (!bad.length && end && num(end.f.live) === 0 && num(end.f.persist) === 0) {
    r.answer = "Yes";
    r.branch = "20 lifecycle rounds over 20 save/load sessions: the same persistent refs each round, arrive, bleed out, escape, stage swap at round 11; the end releases both";
  } else if (bad.length <= 2) { r.answer = "Partial"; r.branch = bad.join("; ") || "end audit not clean"; }
  else { r.answer = "No"; r.branch = bad.slice(0, 3).join("; "); }
  return r;
}

// ---------------------------------------------------------------- G-61 landing near the player

export function g61(dir) {
  const c = ctx(dir), r = result("g61");
  const s = single(c, "g61", r);
  if (!c.build) r.missing.push("build-ships.json");
  if (!s || r.missing.length) return r;
  const units = one(s.log, "g61", (f) => f.upm !== undefined);
  if (!units) { r.missing.push("units line"); return r; }
  const upm = num(units.f.upm);
  const plan = readJson(SHIPS_PLAN);
  const settle = new RegExp(plan.landing.settlementSpaceRegex, "i");
  const sites = (c.build.landing || []);
  const per = [];
  const siteIdx = [...new Set(lines(s.log, "g61", (f) => f.site !== undefined).map((l) => num(l.f.site)))];
  for (const i of siteIdx) {
    const land = one(s.log, "g61", (f) => num(f.site) === i && f.landed !== undefined && f.started !== undefined);
    const crew = one(s.log, "g61", (f) => num(f.site) === i && f.closer !== undefined);
    const off = one(s.log, "g61", (f) => num(f.site) === i && f.airborne !== undefined);
    const done = s.log.lines.find((l) => l.topic === "g61" && new RegExp(`^site=${i} done`).test(l.text));
    const m = land ? num(land.f.dist) / upm : NaN;
    const space = sites[i] ? sites[i].space : "?";
    const relief = done ? num(done.f.relief) / upm : NaN;
    per.push({ site: i, space, landed: !!land && yes(land.f.landed), metres: Math.round(m), crewCloser: !!crew && yes(crew.f.closer),
      tookOff: !!off && yes(off.f.airborne), reliefM: Math.round(relief), settlement: settle.test(space) });
  }
  const good = per.filter((p) => p.landed && p.metres >= 150 && p.metres <= 300 && p.crewCloser && p.tookOff);
  const spaces = new Set(good.map((p) => p.space));
  r.facts = { upm, upmSource: units.f.source, sites: per, good: good.length, planets: spaces.size,
    flat: good.some((p) => p.reliefM < 5), hilly: good.some((p) => p.reliefM > 20), settlement: good.some((p) => p.settlement) };
  r.notes.push("water is not decided by the harness (no swim/water query is used); it stays for the listening/visual session");
  if (spaces.size >= 3 && r.facts.flat && r.facts.hilly && r.facts.settlement) {
    r.answer = "Yes"; r.branch = `lands 150-300 m from the player on ${spaces.size} worldspaces (flat, hilly, settlement), crew walk out and close in, takes off; near water untested (no Papyrus water query; bor-run.md question 4)`;
  } else if (good.length) {
    r.answer = "Partial"; r.branch = `lands on ${spaces.size} worldspace(s); flat=${r.facts.flat} hilly=${r.facts.hilly} settlement=${r.facts.settlement}`;
  } else {
    r.answer = "No"; r.branch = "no landing 150-300 m from the player: fallback (pre-approved N20, D223-225) crew arrive on foot with a fly-over";
  }
  return r;
}

// ---------------------------------------------------------------- hail (Message-form fallback, RT-33)

export function hail(dir) {
  const c = ctx(dir), r = result("hail");
  const s = single(c, "hail", r);
  if (!s || r.missing.length) return r;
  const shown = one(s.log, "hail", (f) => f.shown !== undefined);
  const reply = one(s.log, "hail", (f) => f.reply !== undefined);
  r.facts = { shown: !!shown && yes(shown.f.shown), reply: reply ? num(reply.f.reply) : null };
  if (!reply) { r.missing.push("reply line (a button must be pressed)"); return r; }
  r.answer = r.facts.shown && r.facts.reply >= 0 && r.facts.reply <= 2 ? "Yes" : "No";
  r.branch = r.answer === "Yes" ? `Message-form hail (RT-33) shown in space, reply ${r.facts.reply} read by the script; the dialogue hail (scene + player replies) needs the CK (Stephen)`
    : "the Message hail did not return a reply 0-2";
  return r;
}

export const DECIDERS = { g04, records, companion, g20, guard, g13, probe, long, g60, g61, hail, board };

export function decide(question, dir) {
  const f = DECIDERS[question];
  if (!f) throw new Error(`unknown question ${question} (${QUESTIONS.join(", ")})`);
  return f(dir);
}
