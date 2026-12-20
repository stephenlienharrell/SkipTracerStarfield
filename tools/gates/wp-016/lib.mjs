// WP-016 gate helpers: repo paths, the harness spec and script parsers, and the session log parser and judge shared
// by check-session.mjs and record-answer.mjs.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, "..", "..", "..");
export const WP = path.join(REPO, "tests", "gates", "WP-016");
export const PROTO = path.join(WP, "bor", "proto");
export const P = {
  yaml: path.join(PROTO, "records", "proto016.yaml"),
  psc: path.join(PROTO, "SkTr_Proto016_Harness.psc"),
  ships: path.join(PROTO, "ships.json"),
  config: path.join(PROTO, "records.config.json"),
  lock: path.join(PROTO, "formids.lock.json"),
  facts: path.join(WP, "vanilla", "facts.json"),
  runner: path.join(WP, "bor", "wp016_runs.py"),
};
export const BLOCK = [0x1200, 0x12ff];
export const TAGS = ["vRazor", "vCamulus", "cPlain", "cModAV", "cModMantis"];

export const read = (p) => fs.readFileSync(p, "utf8");
export const readJson = (p) => JSON.parse(read(p));
export function argv() {
  const a = process.argv.slice(2);
  return { has: (k) => a.includes(k), opt: (k, d) => { const i = a.indexOf(k); return i >= 0 && i + 1 < a.length ? a[i + 1] : d; }, all: a };
}
export function readMaybeGz(p) {
  const b = fs.readFileSync(p);
  return (p.endsWith(".gz") ? zlib.gunzipSync(b) : b).toString("utf8");
}

// One harness quest in the generator YAML: "- {name: X, type: T, value: V}" lines under properties.
export function yamlProps(text) {
  const out = {};
  for (const m of text.matchAll(/^\s+- \{name: (\w+), type: (int|float|bool|string), value: ([^}]*)\}\s*$/gm)) {
    const [, name, type, raw] = m;
    const v = raw.trim();
    out[name] = { type, value: type === "int" || type === "float" ? Number(v) : type === "bool" ? v === "true" : v };
  }
  return out;
}

// "Int Property X = 1 Auto Const" style declarations of the harness script.
export function pscProps(text) {
  const out = {};
  for (const m of text.matchAll(/^(Int|Float|Bool|String) Property (\w+) = ([^\n]*?) Auto Const\s*$/gm)) {
    const [, t, name, raw] = m;
    const type = t.toLowerCase();
    const v = raw.trim();
    out[name] = { type, value: type === "int" || type === "float" ? Number(v) : type === "bool" ? /^true$/i.test(v) : v.replace(/^"|"$/g, "") };
  }
  return out;
}

export const hexOf = (formKey) => parseInt(formKey.split(":")[0], 16);

// ------------------------------------------------------------------ the session log
const kv = (s) => Object.fromEntries([...s.matchAll(/(\w+)=((?:\[[^\]]*\])|\S*)/g)].map((m) => [m[1], m[2]]));
// The game prints Papyrus Bools as "true"/"false" (WP-206 b13); fixtures may say True: compare without case.
export const isTrue = (v) => typeof v === "string" && v.toLowerCase() === "true";
export const isFalse = (v) => typeof v === "string" && v.toLowerCase() === "false";
export const num = (v) => (v === undefined || v === "" ? NaN : Number(v));

export function parseLog(text) {
  const ev = { start: false, ready: null, forms: null, home0: null, spawn: {}, read: {}, home: {}, cndf: {}, reg: {}, power: {}, speed: {}, cleanup: {}, restore: null, done: null, events: 0, menus: 0 };
  for (const line of text.split(/\r?\n/)) {
    if (/SKTR\|H016\|START\b/.test(line)) ev.start = true;
    const d = /SKTR\|DONE\|H016\|(.*)$/.exec(line);
    if (d) { ev.done = kv(d[1]); continue; }
    const m = /SKTR\|H016\|(\w+)\|(.*)$/.exec(line);
    if (!m) continue;
    const f = kv(m[2]);
    switch (m[1]) {
      case "ready": ev.ready = f; break;
      case "forms": ev.forms = f; break;
      case "home0": ev.home0 = f; break;
      case "restore": ev.restore = f; break;
      case "event": ev.events++; break;
      case "menu": if (isTrue(f.opening)) ev.menus++; break;
      case "read": ev.read[`${f.tag}#${f.via}`] = f; break;
      case "speed": ev.speed[`${f.tag}#${f.phase}`] = f; break;
      case "spawn": case "home": case "cndf": case "reg": case "power": case "cleanup": ev[m[1]][f.tag] = f; break;
      default: break;
    }
  }
  return ev;
}

// Is the session complete enough to answer from? (every line the answers read is there)
export function validity(ev) {
  const notes = [];
  if (!ev.start) notes.push("no START line");
  if (!ev.ready || !isTrue(ev.ready.p3d)) notes.push(`player 3D not loaded (${ev.ready ? ev.ready.p3d : "no ready line"})`);
  if (!ev.forms || num(ev.forms.resolved) !== num(ev.forms.of)) notes.push(`forms resolved ${ev.forms ? `${ev.forms.resolved}/${ev.forms.of} missing=${ev.forms.missing}` : "no forms line"}`);
  for (const t of [...TAGS, "fly"]) {
    const s = ev.spawn[t];
    if (!s || !isTrue(s.ok)) notes.push(`${t} did not spawn`);
    else if (!isTrue(s.base_same)) notes.push(`${t}: the spawned ship's base is not the requested form`);
  }
  for (const t of TAGS) {
    if (!ev.read[`${t}#ref`]) notes.push(`no ref read for ${t}`);
    if (!ev.home[t]) notes.push(`no home line for ${t}`);
    if (!ev.reg[t]) notes.push(`no reg line for ${t}`);
  }
  if (!ev.power.vRazor) notes.push("no power line for vRazor");
  for (const k of ["fly#landed", "fly#takeoff"]) if (!ev.speed[k]) notes.push(`no speed line ${k}`);
  if (!ev.done) notes.push("no DONE line");
  return notes;
}

// In-game controls (positive and negative): GetValue on a spawned ship reference sees a value the script set
// (SpaceshipRegistration 0 -> SetValue 1 -> reads 1 on at least one ship), every AV read is a number, the vanilla
// Camulus reads 0 for the Mantis AV, and our plain copy (ship-level marker removed, no part of ours) reads 0 for both
// AVs. Whether the Razorleaf reads >= 1 is G-03's answer, not a control: a well-evidenced No is a result.
export function controls(ev) {
  const notes = [];
  for (const t of TAGS) {
    const r = ev.read[`${t}#ref`];
    if (!r) { notes.push(`no ${t} ref read`); continue; }
    for (const k of ["mantis", "modav", "reg"]) if (!Number.isFinite(num(r[k])) || num(r[k]) < 0) notes.push(`${t} ${k}=${r[k]} is not a read value (-1 = the AV form was not resolved)`);
  }
  if (!TAGS.some((t) => ev.reg[t] && num(ev.reg[t].after) === 1)) notes.push("SetValue(SpaceshipRegistration, 1) never read back as 1 on any ship: GetValue on a ship reference does not see values");
  const c = ev.read["cPlain#ref"], k = ev.read["vCamulus#ref"];
  if (c && num(c.mantis) !== 0) notes.push(`plain copy reads mantis=${c.mantis} (expected 0: the copy kept the marker)`);
  if (c && num(c.modav) !== 0) notes.push(`plain copy reads modav=${c.modav} (expected 0)`);
  if (k && num(k.mantis) !== 0) notes.push(`vanilla Camulus reads mantis=${k.mantis} (expected 0)`);
  return notes;
}

const homeRead = (ev, t) => ev.read[`${t}#home`];
const isHome = (ev, t) => ev.home[t] && isTrue(ev.home[t].is_home);

export function answers(ev) {
  const out = {};
  // ---------------------------------------------------------------- G-03
  {
    const ref = ev.read["vRazor#ref"], refC = ev.read["vCamulus#ref"];
    const refOk = ref && num(ref.mantis) >= 1 && refC && num(refC.mantis) === 0;
    const hr = homeRead(ev, "vRazor"), hc = homeRead(ev, "vCamulus"), hp = homeRead(ev, "cPlain");
    const razorHome = isHome(ev, "vRazor") && hr && num(hr.mantis) >= 1;
    const camHome = isHome(ev, "vCamulus") && hc && num(hc.mantis) === 0;
    const plainHome = isHome(ev, "cPlain") && hp && num(hp.mantis) === 0;
    const cnd = (t) => ev.cndf[t] && isTrue(ev.cndf[t].none);
    const cndfAgrees = cnd("vRazor") && ev.cndf.vCamulus && isFalse(ev.cndf.vCamulus.none);
    let a, why;
    if (razorHome && camHome && cndfAgrees) { a = "Yes"; why = "the AV reads >= 1 through Game.GetPlayerHomeSpaceShip() with the Razorleaf as home ship and 0 with the Camulus; the vanilla condition form MS04_Player_MantisCheck agrees"; }
    else if (razorHome && camHome) { a = "Partial"; why = "the AV reads right on the home ship, but the vanilla condition form did not agree"; }
    else if (refOk) { a = "Partial"; why = "the AV reads right on the ship references, but not through the home ship (it was not made home or read differently)"; }
    else { a = "No"; why = "the AV did not read >= 1 on the Razorleaf"; }
    const mm = homeRead(ev, "cModMantis");
    const transponder = !isHome(ev, "cModMantis") || !mm ? "Unknown" : num(mm.mantis) >= 1 && cnd("cModMantis") ? "Yes" : num(mm.mantis) >= 1 ? "Partial" : "No";
    out["G-03"] = { answer: a, why, branch: a === "Yes" ? "Marker detection works with other mods (read the AV on the home ship; MS04_Player_MantisCheck usable in conditions)" : "Razorleaf base-form check only (fallback)",
      razorleaf_home_mantis: hr ? hr.mantis : null, camulus_home_mantis: hc ? hc.mantis : null, plain_home_mantis: hp ? hp.mantis : null,
      cndf_razorleaf: ev.cndf.vRazor ? ev.cndf.vRazor.none : null, cndf_camulus: ev.cndf.vCamulus ? ev.cndf.vCamulus.none : null,
      base_check_razorleaf: hr ? hr.razor_base : null, transponder_module: transponder, plain_copy_ok: !!plainHome };
  }
  // ---------------------------------------------------------------- G-05
  {
    const pw = ev.power.vRazor;
    const first = pw ? num((pw.p || "").split(",")[0]) : NaN;
    let power, powerWhy;
    if (!pw) { power = "Unknown"; powerWhy = "no power line"; }
    else if (num(pw.engines) >= 1 && num(pw.set0) === 0 && num(pw.restored) === first && first >= 0) { power = "Yes"; powerWhy = `GetPartCount(1)=${pw.engines} engines, GetPartPower read ${pw.p} and followed SetPartPower to 0 and back`; }
    else if (num(pw.engines) >= 1 && first >= 0) { power = "Partial"; powerWhy = `power reads (${pw.p}) but SetPartPower to 0 read back ${pw.set0}, restore ${pw.restored}`; }
    else { power = "No"; powerWhy = `engines=${pw.engines} p=${pw.p}`; }
    const l = ev.speed["fly#landed"], t = ev.speed["fly#takeoff"];
    let speed, speedWhy;
    const paused = (x) => x && isTrue(x.paused);
    if (!l || !t) { speed = "Unknown"; speedWhy = "no speed lines"; }
    else if (paused(l) || paused(t)) { speed = "Partial"; speedWhy = "a message box paused the game during a speed sample"; }
    else if (num(l.max) < 0.5 && num(t.max) > 1.0) { speed = "Yes"; speedWhy = `position sampling: ${l.max} m/s landed, up to ${t.max} m/s taking off`; }
    else if (num(l.max) < 0.5) { speed = "Partial"; speedWhy = `a still ship reads ${l.max} m/s, but the take-off did not move the ship in the window (max ${t.max})`; }
    else { speed = "No"; speedWhy = `a landed ship read ${l.max} m/s (position noise or drift)`; }
    const a = power === "Yes" && speed === "Yes" ? "Yes" : power !== "Yes" && speed !== "Yes" && power !== "Partial" && speed !== "Partial" ? "No" : "Partial";
    out["G-05"] = { answer: a, why: `power: ${power} (${powerWhy}); speed: ${speed} (${speedWhy}); measured at a spaceport (landed and taking off), not in space`, power, speed,
      branch: a === "No" ? "Land, dock, grav-jump or jammer only (no run silent)" : "\"Run silent\" hiding (engine power read with GetPartPower; stillness from position samples)",
      maxspeed_av_razorleaf: ev.read["vRazor#ref"] ? ev.read["vRazor#ref"].maxspeed : null };
  }
  // ---------------------------------------------------------------- G-21
  {
    let switches = 0, evented = 0, polled = 0;
    for (const t of TAGS) {
      const h = ev.home[t];
      if (!h || !isTrue(h.is_home)) continue;
      switches++;
      if (isTrue(h.event) && isTrue(h.ev_ship) && isTrue(h.ev_prev)) evented++;
      if (isTrue(h.poll_changed)) polled++;
    }
    const regs = TAGS.map((t) => ev.reg[t]).filter(Boolean);
    const unregOk = regs.length >= 3 && regs.every((r) => num(r.before) === 0 && num(r.after) === 1 && num(r.restored) === 0);
    const change = switches >= 2 && evented === switches && polled === switches ? "Yes" : switches >= 2 && (polled === switches || evented === switches) ? "Partial" : "No";
    const unreg = unregOk ? "Yes" : regs.some((r) => num(r.after) === 1) ? "Partial" : "No";
    const a = change === "Yes" && unreg === "Yes" ? "Yes" : change === "No" && unreg === "No" ? "No" : "Partial";
    out["G-21"] = { answer: a, why: `home-ship change: ${change} (${switches} switches, OnHomeShipSet with the right ship and previous ship on ${evented}, polled change on ${polled}); unregistered: ${unreg} (SpaceshipRegistration 0 on every newly owned ship, settable to 1, as vanilla MQ_TutorialQuestScript tests it)`,
      change, unregistered: unreg, switches, evented, polled,
      branch: a === "No" ? "Jammer module and beacon scrub only (fallback)" : "Ship-heat tells (D57): stored home-ship ref per player + OnHomeShipSet; unregistered = SpaceshipRegistration 0",
      note: "a ship captured by boarding is not made in this session; WP-015's release guard (boards and takes the pilot seat) should log its SpaceshipRegistration value" };
  }
  // ---------------------------------------------------------------- G-22
  {
    const m = homeRead(ev, "cModAV"), mr = ev.read["cModAV#ref"], p = homeRead(ev, "cPlain"), pr = ev.read["cPlain#ref"];
    const spawned = ev.spawn.cModAV && isTrue(ev.spawn.cModAV.ok);
    const plainZero = (p ? num(p.modav) === 0 : true) && pr && num(pr.modav) === 0;
    let a, why;
    if (!spawned || !mr) { a = "Partial"; why = "the test ship with our module did not spawn or was not read"; }
    else if (isHome(ev, "cModAV") && m && num(m.modav) >= 1 && plainZero) { a = "Yes"; why = `our module's AV reads ${m.modav} on the home ship (${mr.modav} on the reference) and 0 on the same ship without the module`; }
    else if (num(mr.modav) >= 1 && plainZero) { a = "Partial"; why = `the module's AV reads ${mr.modav} on the ship reference, but not through the home ship`; }
    else { a = "No"; why = `a ship built with our module reads ${mr.modav} for the module's AV (the module's property sheet does not reach the ship)`; }
    out["G-22"] = { answer: a, why, branch: a === "No" ? "Cargo items instead of modules (fallback; also the uninstall-safe branch, RT-14)" : "Jammer and transponder modules carry an AV read on the home ship",
      module_home_modav: m ? m.modav : null, module_ref_modav: mr ? mr.modav : null, plain_modav: pr ? pr.modav : null,
      scope: "a ship spawned from a blueprint that holds the module; the ship builder route (a player installing the part) is G-53's (WP-035)" };
  }
  return out;
}
