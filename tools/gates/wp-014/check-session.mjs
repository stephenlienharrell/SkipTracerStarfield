#!/usr/bin/env node
// WP-014: decides the prototype's game sessions from their harness logs (SkTr_Proto014.user.log and exit.txt in
// <evidence>/session-<plan>/; the run sheet docs/parts/WP-014/bor-run.md makes them). One part per gate question:
//   --part methods   G-19 comparison (audit P-24): Method A (player alias Essential during a live strike, defeat from
//                    the bleedout event) against Method B (health-threshold event) over four threats x Repeats. A
//                    method qualifies when nothing it guards dies or is caught late (B: detect=net or threshold-late
//                    is a miss), every hostiles and one-shot trial is caught, and every caught trial's capture is
//                    clean. A is preferred when both qualify (it alone catches a hit past the threshold).
//                    Prints METHODS OK chosen=<A|B> A=<h>/<g>/<f>/<o> B=... unanswered=<threats no trial made lethal>
//   --part capture   G-19 transport: 20 captures on a planet, 5 in an interior; every one immune, faded, hostiles
//                    gone, gear in the chest, in the brig, not bleeding, not dead, not immune after, controls back,
//                    no lock, the alias cleared, the player and gear back for the next trial; no death in the session
//   --part rows      quest items kept, defeat by an actor in no hunter faction, a teammate present, shutdown order
//   --part survival  G-59: 20 + 5 explosive + 5 teammate-last-hit defeats, every hunter escapes, none dies or stays
//   --part yield     F-31 / VO-18: prints YIELD ANSWERED answer=<yes|no|partial> (no -> the Message-menu route)
//   --part lock      the control lock across a save and load: a stale lock is released on load; a capture saved
//                    during the fade resumes and finishes on load
//   --part rowsave   the save-bound rows (pilot seat ground and space, dialogue, menu, zero-g, companion and crew,
//                    ship interior): 5 sessions each
//   --evidence <dir> read sessions there (default tests/gates/WP-014/evidence)
//   --controls       every part passes the good fixtures (fixtures/session/good) except rowsave, and every committed
//                    mutation of fixtures/session-controls.json is flagged in exactly its part
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mkdirSync, writeFileSync, cpSync, readFileSync } from "node:fs";
import { REPO_ROOT, EVIDENCE, FIXTURES, USER_LOG, readSession, opt, has, finish, yes, no, loadJson, tmpDir, rmTree } from "./lib.mjs";

export const REPEATS = 5;
export const THREATS = ["hostiles", "grenade", "fall", "oneshot"];
export const ROW_TAGS = ["pilot-ground", "pilot-space", "dialogue", "menu", "zerog", "companion-crew", "ship-interior"];
// The line kinds and fields this checker reads (check-harness.mjs proves the scripts print each one).
export const READS = {
  START: ["plan", "method"], forms: ["ok"], where: ["interior", "planet"], trial: ["n", "tag", "method", "threat"],
  defeat: ["n", "defeat", "detect", "by", "dead"],
  capture: ["n", "tag", "ghost", "faded", "left", "items", "onplayer", "chest", "qitem", "incell", "bleeding", "dead", "ghostend", "move", "lock", "essential"],
  return: ["n", "ok"], row: ["row", "matedead", "move", "lock", "live", "essential"], hunter: ["mode", "essential"],
  escape: ["mode", "bleed", "lasthit", "dead", "disabled", "standing", "driver"], yield: ["indialogue", "others"],
  save: ["kind", "live", "lock"], load: ["kind", "incell", "move", "lock", "ghost", "bleeding", "dead", "essential"],
  lock: ["reason", "live", "had"], shutdown: ["step"], space: ["bleed"], DONE: ["deaths", "captures"],
};

const by = (s, kind) => s.lines.filter((l) => l.kind === kind);
const at = (s, kind, n) => s.lines.find((l) => l.kind === kind && l.fields.n === String(n));

function base(s, fails, wantPlan, allowDeaths = false) {
  if (s.missing) { fails.push(`${s.name}: no ${USER_LOG}`); return false; }
  if (s.exitReason !== "SELF") fails.push(`${s.name}: exit.txt EXIT_REASON=${s.exitReason} (the game did not quit by itself)`);
  const done = by(s, "DONE");
  if (done.length !== 1) fails.push(`${s.name}: ${done.length} DONE lines`);
  else if (!allowDeaths && done[0].fields.deaths !== "0") fails.push(`${s.name}: DONE deaths=${done[0].fields.deaths}`);
  const start = by(s, "START")[0];
  if (wantPlan && (!start || start.fields.plan !== wantPlan)) fails.push(`${s.name}: START plan=${start ? start.fields.plan : "none"}, want ${wantPlan}`);
  const forms = by(s, "forms");
  if (!forms.length || !forms.every((f) => yes(f.fields.ok))) fails.push(`${s.name}: forms ok is not yes`);
  return true;
}

// One clean capture: what F-40 and G-19 ask of the transport.
export function captureFaults(c) {
  const f = c.fields, out = [];
  if (!yes(f.ghost)) out.push("not immune when the capture started");
  if (f.faded !== "yes") out.push("no fade");
  if (f.left !== "0") out.push(`hostiles left=${f.left}`);
  const items = Number(f.items), onp = Number(f.onplayer), chest = Number(f.chest);
  const kept = f.qitem === "player" ? 1 : 0;
  if (!(onp <= kept)) out.push(`onplayer=${f.onplayer} (gear not moved)`);
  if (items > kept && !(chest >= 1)) out.push(`chest=${f.chest} (gear not in the chest)`);
  if (!yes(f.incell)) out.push("not in the brig");
  if (!no(f.bleeding)) out.push("still bleeding out");
  if (!no(f.dead)) out.push("dead");
  if (!no(f.ghostend)) out.push("still immune after the capture");
  if (!yes(f.move)) out.push("movement controls still off");
  if (!no(f.lock)) out.push("the control lock is still held");
  if (!no(f.essential)) out.push("the player alias is still filled");
  return out;
}

// Every trial of a session with its defeat, capture and return lines.
function trials(s) {
  return by(s, "trial").map((t) => {
    const n = t.fields.n;
    return { n, tag: t.fields.tag, method: t.fields.method, threat: t.fields.threat, defeat: at(s, "defeat", n), capture: at(s, "capture", n), ret: at(s, "return", n) };
  });
}

function cleanCapture(t, name, fails, need = true) {
  if (!t.defeat) { fails.push(`${name} trial ${t.n}: no defeat line`); return false; }
  if (!yes(t.defeat.fields.defeat)) { if (need) fails.push(`${name} trial ${t.n}: no defeat (${t.threat})`); return false; }
  if (!no(t.defeat.fields.dead)) { fails.push(`${name} trial ${t.n}: the player died`); return false; }
  if (!t.capture) { fails.push(`${name} trial ${t.n}: no capture line`); return false; }
  const cf = captureFaults(t.capture);
  if (cf.length) { fails.push(`${name} trial ${t.n}: ${cf.join(", ")}`); return false; }
  if (!t.ret || !yes(t.ret.fields.ok)) { fails.push(`${name} trial ${t.n}: the player or gear did not come back (stuck state)`); return false; }
  return true;
}

// ---------------------------------------------------------------- parts

function methods(root) {
  const fails = [], verdict = {};
  for (const m of ["A", "B"]) {
    const s = readSession(root, "method-" + m.toLowerCase());
    const res = { ok: false, caught: {}, missed: 0, none: {}, run: [], trial: [] };
    verdict[m] = res;
    for (const th of THREATS) { res.caught[th] = 0; res.none[th] = 0; }
    if (!base(s, res.run, "methods", true)) continue;
    const st = by(s, "START")[0];
    if (st && st.fields.method !== m) res.run.push(`method-${m.toLowerCase()}: START method=${st.fields.method}`);
    const ts = trials(s);
    for (const th of THREATS) {
      const tt = ts.filter((t) => t.threat === th && t.tag === "methods");
      if (tt.length !== REPEATS) res.run.push(`method-${m.toLowerCase()}: ${tt.length} ${th} trials, want ${REPEATS}`);
      for (const t of tt) {
        if (!t.defeat) { res.run.push(`method-${m.toLowerCase()} trial ${t.n}: no defeat line`); continue; }
        const d = t.defeat.fields;
        const miss = yes(d.dead) || (m === "B" && (d.detect === "net" || d.detect === "threshold-late")) || (m === "A" && yes(d.defeat) && d.detect !== "bleedout");
        if (miss) { res.missed += 1; res.trial.push(`trial ${t.n} (${th}): missed (detect=${d.detect} dead=${d.dead})`); continue; }
        if (!yes(d.defeat)) { res.none[th] += 1; continue; }
        if (cleanCapture(t, `method-${m.toLowerCase()}`, res.trial)) res.caught[th] += 1;
      }
    }
    // A miss (a death, or B caught late) disqualifies the method whatever else the run shows; an incomplete run
    // (no DONE, a timeout, missing trials) of a method with no miss leaves the comparison undecided.
    res.ok = res.missed === 0 && res.run.length === 0 && res.trial.length === 0 && res.caught.hostiles === REPEATS
      && res.caught.oneshot === REPEATS && ["grenade", "fall"].every((th) => res.caught[th] + res.none[th] === REPEATS);
  }
  const fmt = (m) => THREATS.map((th) => verdict[m].caught[th]).join("/") + `,missed=${verdict[m].missed}`;
  const unanswered = THREATS.filter((th) => verdict.A.none[th] === REPEATS && verdict.B.none[th] === REPEATS);
  for (const m of ["A", "B"]) {
    console.log(`${m} caught ${fmt(m)} ok=${verdict[m].ok ? "yes" : "no"}`);
    for (const f of [...verdict[m].run, ...verdict[m].trial]) console.log(`  ${m}: ${f}`);
  }
  const chosen = verdict.A.ok ? "A" : verdict.B.ok ? "B" : "none";
  // Undecided: the preferred method A had no miss but its run is incomplete, so B cannot be chosen over it yet.
  if (chosen === "B" && verdict.A.missed === 0) fails.push("method A has no miss but its run is incomplete: re-run it before choosing B");
  for (const m of ["A", "B"]) if (verdict[m].missed === 0 && verdict[m].run.length) fails.push(...verdict[m].run);
  if (chosen === "none") fails.push("no method caught every lethal threat with a clean capture (G-19 fallback: the player-chosen surrender prompt at low health)");
  return { fails, token: `METHODS OK chosen=${chosen} A=${fmt("A")} B=${fmt("B")} unanswered=${unanswered.join(",") || "none"}` };
}

function capture(root) {
  const fails = [], got = {};
  for (const [name, want, interior] of [["capture-planet", 20, false], ["capture-cell", 5, true]]) {
    const s = readSession(root, name);
    if (!base(s, fails, "capture")) { got[name] = 0; continue; }
    const w = by(s, "where")[0];
    if (!w) fails.push(`${name}: no where line`);
    else if (interior && !yes(w.fields.interior)) fails.push(`${name}: not in an interior`);
    else if (!interior && (!w.fields.planet || w.fields.planet === "None")) fails.push(`${name}: not on a planet (planet=None)`);
    const ts = trials(s).filter((t) => t.tag === "capture");
    if (ts.length !== want) fails.push(`${name}: ${ts.length} trials, want ${want}`);
    got[name] = ts.filter((t) => cleanCapture(t, name, fails)).length;
    const done = by(s, "DONE")[0];
    if (done && done.fields.captures !== String(want)) fails.push(`${name}: DONE captures=${done.fields.captures}, want ${want}`);
  }
  return { fails, token: `CAPTURE OK planet=${got["capture-planet"]}/20 cell=${got["capture-cell"]}/5` };
}

function rows(root) {
  const fails = [];
  const s = readSession(root, "rows");
  if (!base(s, fails, "rows")) return { fails, token: "" };
  const ts = trials(s);
  const q = ts.filter((t) => t.tag === "qitem"), nh = ts.filter((t) => t.tag === "nonhunter"), tm = ts.filter((t) => t.tag === "teammate");
  for (const [k, tt] of [["qitem", q], ["nonhunter", nh], ["teammate", tm]]) if (tt.length !== REPEATS) fails.push(`rows: ${tt.length} ${k} trials, want ${REPEATS}`);
  const where = { player: 0, chest: 0 };
  for (const t of q) if (cleanCapture(t, "rows", fails)) {
    const w = t.capture.fields.qitem;
    if (w === "player" || w === "chest") where[w] += 1; else fails.push(`rows trial ${t.n}: the quest item was lost (qitem=${w})`);
  }
  let nhOk = 0;
  for (const t of nh) if (cleanCapture(t, "rows", fails)) {
    if (["hostile", "hunter"].includes(t.defeat.fields.by)) fails.push(`rows trial ${t.n}: by=${t.defeat.fields.by}, want the non-hunter or the driver`);
    else nhOk += 1;
  }
  const mates = s.lines.filter((l) => l.kind === "row" && l.fields.row === "teammate");
  let tmOk = 0;
  for (const t of tm) if (cleanCapture(t, "rows", fails)) {
    const r = mates.find((l) => l.fields.n === t.n);
    if (!r || !no(r.fields.matedead)) fails.push(`rows trial ${t.n}: the teammate died or was not logged`); else tmOk += 1;
  }
  const sd = s.lines.find((l) => l.kind === "row" && l.fields.row === "shutdown");
  const i0 = s.lines.findIndex((l) => l.kind === "shutdown" && l.fields.step === "0");
  const iLock = s.lines.findIndex((l) => l.kind === "lock" && l.sub === "off" && l.fields.reason === "shutdown");
  const i2 = s.lines.findIndex((l) => l.kind === "shutdown" && l.fields.step === "2");
  if (!sd) fails.push("rows: no shutdown row");
  else if (!(yes(sd.fields.move) && no(sd.fields.lock) && no(sd.fields.live) && no(sd.fields.essential))) fails.push("rows: after the shutdown routine the controls, lock, capture or alias are not all released");
  if (!(i0 >= 0 && iLock > i0 && (i2 < 0 || iLock < i2) && s.lines.slice(i0 + 1, iLock).every((l) => l.kind !== "shutdown"))) fails.push("rows: the shutdown routine did not release the lock first");
  return { fails, token: `ROWS OK qitem=${where.player + where.chest}/${REPEATS} kept_on_player=${where.player} moved_to_chest=${where.chest} nonhunter=${nhOk}/${REPEATS} teammate=${tmOk}/${REPEATS} shutdown=lock-first` };
}

function survival(root) {
  const fails = [];
  const s = readSession(root, "survival");
  if (!base(s, fails, "survival")) return { fails, token: "" };
  const want = { hunt: 20, explosive: REPEATS, teammate: REPEATS }, ok = { hunt: 0, explosive: 0, teammate: 0 };
  let deaths = 0;
  const hunters = by(s, "hunter");
  for (const mode of Object.keys(want)) {
    const es = by(s, "escape").filter((e) => e.fields.mode === mode);
    if (es.length !== want[mode]) fails.push(`survival: ${es.length} ${mode} defeats, want ${want[mode]}`);
    for (const e of es) {
      const f = e.fields, bad = [];
      const h = hunters.find((x) => x.fields.n === f.n);
      if (!h || !yes(h.fields.essential)) bad.push("the hunter was not essential through its alias");
      if (!yes(f.bleed)) bad.push("no bleedout (handler never fired)");
      if (!no(f.dead)) { bad.push("the hunter died"); deaths += 1; }
      if (!yes(f.disabled)) bad.push("the hunter did not leave");
      if (!no(f.standing)) bad.push("left standing in bleedout");
      if (mode === "explosive" && !no(f.driver)) bad.push("the driver, not explosives, did the damage");
      if (mode === "explosive" && !["explosion", "none"].includes(f.lasthit)) bad.push(`last hit ${f.lasthit}, not the explosion`);
      if (mode === "teammate" && f.lasthit !== "teammate") bad.push(`last hit ${f.lasthit}, not the teammate`);
      if (bad.length) fails.push(`survival trial ${f.n} (${mode}): ${bad.join(", ")}`); else ok[mode] += 1;
    }
  }
  return { fails, token: `SURVIVAL OK hunt=${ok.hunt}/20 explosive=${ok.explosive}/${REPEATS} teammate=${ok.teammate}/${REPEATS} deaths=${deaths}` };
}

function yieldPart(root) {
  const fails = [];
  const s = readSession(root, "yield");
  if (!base(s, fails, "yield")) return { fails, token: "" };
  const ys = by(s, "yield");
  if (ys.length !== REPEATS) fails.push(`yield: ${ys.length} trials, want ${REPEATS}`);
  for (const y of ys) if (!(Number(y.fields.others) >= 1)) fails.push(`yield trial ${y.fields.n}: no other hostile alive (others=${y.fields.others}), so the question was not tested`);
  const inD = ys.filter((y) => yes(y.fields.indialogue)).length;
  const answer = inD === ys.length ? "yes" : inD === 0 ? "no" : "partial";
  return { fails, token: `YIELD ANSWERED answer=${answer} indialogue=${inD}/${ys.length}` };
}

function lockPart(root) {
  const fails = [];
  const ss = readSession(root, "save-stale"), ls = readSession(root, "load-stale"), sf = readSession(root, "save-fade"), lf = readSession(root, "load-fade");
  if (base(ss, fails, "savestale")) {
    const v = by(ss, "save")[0];
    if (!v || v.fields.kind !== "stale" || !yes(v.fields.lock) || !no(v.fields.live)) fails.push("save-stale: the save line does not show a held lock with no capture live");
  }
  if (base(ls, fails, null)) {
    const ld = ls.lines.find((l) => l.kind === "lock" && l.sub === "load");
    const off = ls.lines.find((l) => l.kind === "lock" && l.sub === "off" && l.fields.reason === "load");
    const r = by(ls, "load")[0];
    if (!ld || !no(ld.fields.live) || !yes(ld.fields.had)) fails.push("load-stale: the load did not find the saved lock with no capture live");
    if (!off || !yes(off.fields.had)) fails.push("load-stale: the lock was not released on load");
    if (!r || r.fields.kind !== "stale" || !yes(r.fields.move) || !no(r.fields.lock) || !no(r.fields.ghost) || !no(r.fields.essential)) fails.push("load-stale: after the load the controls are not back or something is still held");
  }
  if (base(sf, fails, "savefade")) {
    const v = by(sf, "save")[0];
    if (!v || v.fields.kind !== "fade" || !yes(v.fields.live) || !yes(v.fields.lock)) fails.push("save-fade: the save was not made during a live capture");
  }
  if (base(lf, fails, null)) {
    const ld = lf.lines.find((l) => l.kind === "lock" && l.sub === "load");
    const offLoad = lf.lines.find((l) => l.kind === "lock" && l.sub === "off" && l.fields.reason === "load");
    const r = by(lf, "load")[0];
    const c = by(lf, "capture")[0];
    if (!ld || !yes(ld.fields.live) || !yes(ld.fields.had)) fails.push("load-fade: the load did not find the live capture and its lock");
    if (offLoad) fails.push("load-fade: the lock was released by the load handler while a capture was live (it must finish first)");
    if (!c || captureFaults(c).length) fails.push(`load-fade: the resumed capture is not clean${c ? " (" + captureFaults(c).join(", ") + ")" : ""}`);
    if (!r || r.fields.kind !== "resumed" || !yes(r.fields.incell) || !yes(r.fields.move) || !no(r.fields.lock) || !no(r.fields.ghost) || !no(r.fields.bleeding) || !no(r.fields.dead) || !no(r.fields.essential)) fails.push("load-fade: the capture did not finish cleanly after the load");
  }
  return { fails, token: "LOCK OK stale=released-on-load fade=resumed-and-finished" };
}

function rowsave(root) {
  const fails = [], got = {};
  let space = { bleed: 0, nobleed: 0 };
  for (const tag of ROW_TAGS) {
    got[tag] = 0;
    for (let k = 1; k <= REPEATS; k++) {
      const s = readSession(root, `row-${tag}-${k}`);
      if (!base(s, fails, "row")) continue;
      const sp = by(s, "space")[0];
      if (tag === "pilot-space") {
        if (!sp) { fails.push(`row-${tag}-${k}: no space line (the player was not in space)`); continue; }
        if (yes(sp.fields.bleed)) space.bleed += 1; else space.nobleed += 1;
        const c = by(s, "capture")[0];
        if (yes(sp.fields.bleed) && (!c || captureFaults(c).length)) { fails.push(`row-${tag}-${k}: the ship bled out but the capture is not clean`); continue; }
        got[tag] += 1;
        continue;
      }
      const t = trials(s)[0];
      if (!t) { fails.push(`row-${tag}-${k}: no trial`); continue; }
      const r = by(s, "row")[0];
      if ((tag === "dialogue" || tag === "menu") && (!r || !yes(r.fields.ready))) { fails.push(`row-${tag}-${k}: the prepared state (${tag}) was never reached`); continue; }
      if (cleanCapture(t, `row-${tag}-${k}`, fails)) got[tag] += 1;
    }
  }
  return { fails, token: `ROWS SAVE OK ${ROW_TAGS.map((t) => `${t}=${got[t]}/${REPEATS}`).join(" ")} space_bleed=${space.bleed} space_nobleed=${space.nobleed}` };
}

export const PARTS = { methods, capture, rows, survival, yield: yieldPart, lock: lockPart, rowsave };

function controls() {
  const good = path.join(FIXTURES, "session", "good");
  const fails = [], out = [];
  for (const [p, fn] of Object.entries(PARTS)) {
    if (p === "rowsave") continue;
    const r = fn(good);
    if (r.fails.length) fails.push(`good fixtures flagged in ${p}: ${r.fails.slice(0, 3).join("; ")}`);
  }
  const rs = PARTS.rowsave(good);
  if (!rs.fails.length) fails.push("rowsave passed without any row session (it must need the save-bound sessions)");
  const muts = loadJson(path.join(FIXTURES, "session-controls.json")).controls;
  for (const m of muts) {
    const d = tmpDir("wp014-sess-");
    try {
      cpSync(path.resolve(REPO_ROOT, good), d, { recursive: true });
      let bad = false;
      for (const e of m.edits) {
        const f = path.join(d, "session-" + e.session, e.file || USER_LOG);
        const text = readFileSync(f, "utf8");
        if (!text.includes(e.find)) { fails.push(`control ${m.id}: text not found in ${e.session}: ${e.find}`); bad = true; break; }
        writeFileSync(f, e.all ? text.split(e.find).join(e.replace) : text.replace(e.find, e.replace), "utf8");
      }
      if (bad) continue;
      const res = Object.fromEntries(Object.entries(PARTS).filter(([p]) => p !== "rowsave").map(([p, fn]) => [p, fn(d)]));
      const flagged = Object.entries(res).filter(([, r]) => r.fails.length).map(([p]) => p);
      let ok = flagged.join(",") === m.part;
      if (!ok) fails.push(`control ${m.id}: flagged in [${flagged.join(",")}], want [${m.part}]`);
      if (m.chosen && !res.methods.token.includes(`chosen=${m.chosen} `)) { ok = false; fails.push(`control ${m.id}: ${res.methods.token}, want chosen=${m.chosen}`); }
      if (m.token && !Object.values(res).some((r) => r.token.includes(m.token))) { ok = false; fails.push(`control ${m.id}: no part printed ${m.token}`); }
      if (ok) out.push(`${m.id}=${m.part || "none"}${m.chosen ? " chosen=" + m.chosen : ""}${m.token ? " " + m.token : ""}`);
    } finally { rmTree(d); }
  }
  console.log(out.join("\n"));
  return finish(fails, `SESSION CONTROLS OK good=pass flagged=${out.length}/${muts.length} rowsave=needs-sessions`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (!isMain) { /* imported for READS */ }
else if (has("--controls")) controls();
else {
  const part = opt("--part");
  if (!PARTS[part]) { console.error("FAIL usage: --part " + Object.keys(PARTS).join("|")); process.exitCode = 2; }
  else { const r = PARTS[part](opt("--evidence", EVIDENCE)); finish(r.fails, r.token); }
}
