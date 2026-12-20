// WP-013: read the probe's user logs (SkTr_Probe013) and measure each session part. Pure functions, used by
// check-session.mjs (the bor gates and their fixtures) and record-answer.mjs. Words are compared without case: the game
// prints Bools as "true"/"false" and folds string case (handbook 5.4, WP-206 b13).
import fs from "node:fs";
import path from "node:path";

export const USER_LOG = "SkTr_Probe013.user.log";
export const LOAD_TRIALS = 20;
export const TRIALS = 20;

// The trial kinds of the PLAY sheet (Driver.MarkKind codes 1..17) and the scripted ones, with the event that is the
// kind's "primary" trigger: a trial with none of it is a miss, with more than one a duplicate. Ship events count only
// from the home ship (src=current).
export const PRIMARY = {
  "gravjump": { ev: "GRAVJUMP", when: (kv) => kv.state === "2", ship: true },
  "ft-ship": { ev: "TELEPORT" },
  "ft-interior": { ev: "TELEPORT" },
  "landing": { ev: "LANDING", when: (kv) => isTrue(kv.complete), ship: true },
  "takeoff": { ev: "TAKEOFF", when: (kv) => isTrue(kv.complete), ship: true },
  "dock-station": { ev: "DOCK", when: (kv) => isTrue(kv.complete), ship: true },
  "undock-station": { ev: "UNDOCK", when: (kv) => isTrue(kv.complete), ship: true },
  "dock-ship": { ev: "DOCK", when: (kv) => isTrue(kv.complete), ship: true },
  "undock-ship": { ev: "UNDOCK", when: (kv) => isTrue(kv.complete), ship: true },
  "loaddoor": { ev: "TELEPORT" },
  "cydonia": { ev: "LOCCHANGE" },
  "lift": { ev: "TELEPORT" },
  "load": { ev: "LOADGAME" },
  "buy": { ev: "HOMESHIPSET" },
  "capture": { ev: "HOMESHIPSET" },
  "switchback": { ev: "HOMESHIPSET" },
  "fleetkill": { ev: "PRICE" },
  "wait": { ev: "WAITSTOP" },
  "crime": { ev: "CRIMEGOLD" },
};
// kinds the acceptance wants 20 times each (RT-35); the rest need at least one
export const TWENTY = ["gravjump", "ft-ship", "landing", "takeoff", "dock-station", "undock-station", "dock-ship",
  "undock-ship", "loaddoor", "cydonia", "lift", "load"];
export const ONCE = ["buy", "capture", "switchback", "fleetkill", "crime"];
export const CASES = ["buy", "capture", "switchback"];
export const CASE_FOLLOW = { jump: ["gravjump"], landing: ["landing"], dock: ["dock-station", "dock-ship"] };

export const isTrue = (v) => String(v ?? "").toLowerCase() === "true";
const num = (v) => (v === undefined || v === "" || v === "None" ? NaN : Number(v));

export function parseKv(s) {
  const kv = {};
  const re = /(\w+)=(\[[^\]]*\]|\S+)/g;
  let m;
  while ((m = re.exec(s))) kv[m[1].toLowerCase()] = m[2];
  return kv;
}

// One record per SKTR line: {tag, kind, kv, text, i}. tag: EV, MUTED, WAKE, TRIAL, SHIP, PRICE, API, MUTE, WAITT,
// DRIVER, CASE, ARRIVE, NOTE, PROBE, DONE.
export function parseLog(text) {
  const out = [];
  text.split(/\r?\n/).forEach((line, i) => {
    const at = line.toUpperCase().indexOf("SKTR|");
    if (at < 0) return;
    const body = line.slice(at + 5);
    const parts = body.split("|");
    const tag = parts[0].toUpperCase();
    let kind = "", rest = parts.slice(1).join("|");
    if (["EV", "MUTED"].includes(tag)) { kind = (parts[1] || "").toUpperCase(); rest = parts.slice(2).join("|"); }
    if (tag === "DONE") { kind = (parts[1] || "").toUpperCase(); rest = parts.slice(2).join("|"); }
    out.push({ tag, kind, kv: parseKv(rest), text: rest, i: i + 1 });
  });
  return out;
}

export function readSessions(dir) {
  const sessions = {};
  if (!fs.existsSync(dir)) return sessions;
  for (const sid of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, sid, USER_LOG);
    if (fs.existsSync(p)) sessions[sid.toLowerCase()] = parseLog(fs.readFileSync(p, "utf8"));
  }
  return sessions;
}

const wakeReasons = (r) => String(r.kv.reasons || "").toLowerCase().split("+").filter(Boolean);

// Split a session into trial windows: from each TRIAL line to the next TRIAL, DONE or the end.
export function trials(recs, sid) {
  const out = [];
  let cur = null;
  for (const r of recs) {
    if (r.tag === "TRIAL") {
      if (cur) out.push(cur);
      cur = { sid, kind: String(r.kv.kind || "").toLowerCase(), n: Number(r.kv.n), recs: [] };
    } else if (r.tag === "DONE") {
      if (cur) out.push(cur);
      cur = null;
    } else if (cur) cur.recs.push(r);
  }
  if (cur) out.push(cur);
  return out;
}

export function measureTrial(t, primary = PRIMARY[t.kind]) {
  const ev = t.recs.filter((r) => r.tag === "EV");
  const counts = {};
  for (const r of ev) counts[r.kind] = (counts[r.kind] || 0) + 1;
  let prim = 0, piloted = 0;
  if (primary) {
    const pool = primary.ev === "PRICE"
      ? t.recs.filter((r) => r.tag === "PRICE" && r.kv.add !== undefined)
      : ev.filter((r) => r.kind === primary.ev && (!primary.when || primary.when(r.kv)));
    for (const r of pool) {
      const src = String(r.kv.src || "na").toLowerCase();
      if (primary.ship && src === "piloted") piloted++;
      else if (!primary.ship || src === "current") prim++;
    }
  }
  const stale = ev.filter((r) => String(r.kv.src || "").toLowerCase() === "stale").length;
  const reasons = new Set(t.recs.filter((r) => r.tag === "WAKE").flatMap(wakeReasons));
  const states = [0, 1, 2, 3].map((s) => ev.filter((r) => r.kind === "GRAVJUMP" && r.kv.state === String(s) && String(r.kv.src || "").toLowerCase() === "current").length);
  return { kind: t.kind, n: t.n, sid: t.sid, primary: prim, piloted, miss: prim === 0, dup: prim > 1, stale, counts,
    wakes: t.recs.filter((r) => r.tag === "WAKE").length, reasons: [...reasons].sort(), states,
    priceAgain: t.recs.filter((r) => r.tag === "PRICE" && /^again/i.test(r.text)).length,
    killEvents: ev.filter((r) => r.kind === "KILL" || r.kind === "SHIPKILL").map((r) => r.kind) };
}

export function summarizeKinds(measured) {
  const by = {};
  for (const m of measured) {
    const k = by[m.kind] ||= { kind: m.kind, n: 0, miss: 0, dup: 0, stale: 0, piloted: 0, reasons: new Set(), trialsTwoPlus: 0, statesOk: 0 };
    k.n++; if (m.miss) k.miss++; if (m.dup) k.dup++; k.stale += m.stale; k.piloted += m.piloted;
    const nonTimer = m.reasons.filter((r) => r !== "timer");
    nonTimer.forEach((r) => k.reasons.add(r));
    if (nonTimer.length >= 2) k.trialsTwoPlus++;
    if (m.states[0] === 1 && m.states[1] === 1 && m.states[2] === 1) k.statesOk++;
  }
  for (const k of Object.values(by)) k.reasons = [...k.reasons].sort();
  return by;
}

// ------------------------------------------------------------------ parts

export function apiPart(recs) {
  const problems = [], facts = {};
  const crime = recs.filter((r) => r.tag === "API" && /^crime/i.test(r.text));
  facts.crime = [];
  for (const r of crime) {
    const k = r.kv, g = (n) => num(k[n]);
    const row = { fac: k.fac, modNonViolent: g("nv1") - g("nv0"), modViolent: g("v2") - g("v1"),
      clearedNonViolent: g("nv3"), clearedViolent: g("v3"), clearedTotal: g("t3"), restored: g("t4") === g("t0"),
      totalIsSum: ["0", "1", "2", "3"].every((s) => g("t" + s) === g("nv" + s) + g("v" + s)) };
    facts.crime.push(row);
    if (row.modNonViolent !== 250) problems.push(`crime ${k.fac}: ModCrimeGold(250) moved non-violent by ${row.modNonViolent}`);
    if (row.modViolent !== 150) problems.push(`crime ${k.fac}: ModCrimeGold(150, violent) moved violent by ${row.modViolent}`);
    if (row.clearedNonViolent !== 0 || row.clearedViolent !== 0 || row.clearedTotal !== 0) problems.push(`crime ${k.fac}: SetCrimeGold(0) + SetCrimeGoldViolent(0) left ${row.clearedNonViolent}/${row.clearedViolent}/${row.clearedTotal}`);
    if (!row.restored) problems.push(`crime ${k.fac}: not restored (t4 != t0)`);
  }
  if (crime.length < 2) problems.push(`crime round trips logged: ${crime.length} (want 2)`);
  facts.crimeGoldEvents = recs.filter((r) => r.tag === "EV" && r.kind === "CRIMEGOLD").length;
  // kills: cf1, cf2 and spacer outside the mute window, "muted" inside it
  const kills = recs.filter((r) => r.tag === "API" && /^kill/i.test(r.text));
  const killEv = recs.filter((r) => r.tag === "EV" && r.kind === "KILL");
  const adds = recs.filter((r) => r.tag === "PRICE" && r.kv.add !== undefined);
  facts.kills = kills.map((r) => ({ tag: r.kv.tag, fleet: r.kv.fleet, dead: r.kv.dead, price0: num(r.kv.price0), price1: num(r.kv.price1) }));
  facts.killEvents = killEv.length;
  facts.priceAdds = adds.length;
  facts.priceTotal = adds.length ? num(adds[adds.length - 1].kv.total) : 0;
  for (const tag of ["cf1", "cf2", "spacer", "muted"]) {
    const k = facts.kills.find((x) => String(x.tag).toLowerCase() === tag);
    if (!k) { problems.push(`kill ${tag}: not logged`); continue; }
    if (!isTrue(k.dead)) problems.push(`kill ${tag}: victim not dead`);
    const want = tag.startsWith("cf") ? 100 : 0;
    if (k.price1 - k.price0 !== want) problems.push(`kill ${tag}: price moved ${k.price1 - k.price0} (want ${want})`);
    if (tag.startsWith("cf") && !isTrue(k.fleet)) problems.push(`kill ${tag}: victim not in the Crimson Fleet group faction`);
  }
  if (killEv.length < 4) problems.push(`OnKill events: ${killEv.length} (want 4: cf1, cf2, spacer, muted)`);
  if (adds.length !== 2) problems.push(`price adds: ${adds.length} (want 2, one per Crimson Fleet victim)`);
  // mute window
  const on = recs.find((r) => r.tag === "MUTE" && /^on/i.test(r.text));
  const off = recs.find((r) => r.tag === "MUTE" && /^off/i.test(r.text));
  facts.mute = null;
  if (!on || !off) problems.push("mute window not logged");
  else {
    const period = num(on.kv.period), t0 = num(on.kv.rt);
    const inside = recs.filter((r) => r.i > on.i && r.i < off.i);
    const wakes = inside.filter((r) => r.tag === "WAKE");
    const nonTimer = wakes.filter((r) => wakeReasons(r).some((x) => x !== "timer"));
    const muted = inside.filter((r) => r.tag === "MUTED").length;
    const firstTimer = wakes.find((r) => wakeReasons(r).includes("timer"));
    const delay = firstTimer ? num(firstTimer.kv.rt) - t0 : NaN;
    facts.mute = { period, timerWakes: wakes.length - nonTimer.length, otherWakes: nonTimer.length, muted, firstTimerAfter: delay };
    if (!(delay <= period + 2 + 5)) problems.push(`mute: first timer wake ${isNaN(delay) ? "never" : delay.toFixed(1) + " s"} after mute on (period ${period} s + debounce 2 s + 5 s)`);
    if (nonTimer.length) problems.push(`mute: ${nonTimer.length} event wakes while muted`);
    if (!muted) problems.push("mute: no MUTED line (the flag held nothing back)");
  }
  const ship = recs.find((r) => r.tag === "DRIVER" && /^homeship given/i.test(r.text));
  facts.homeShipGiven = ship ? isTrue(ship.kv.given) : false;
  if (!facts.homeShipGiven) problems.push("home ship not given");
  const save = recs.find((r) => r.tag === "DRIVER" && /^save requested/i.test(r.text));
  if (!save) problems.push("save not requested");
  return { facts, problems };
}

export function loadPart(sessions) {
  const ids = Object.keys(sessions).filter((s) => /^load\d+$/.test(s)).sort();
  const rows = ids.map((sid) => {
    const recs = sessions[sid];
    const loads = recs.filter((r) => r.tag === "EV" && r.kind === "LOADGAME").length;
    const done = recs.some((r) => r.tag === "DONE");
    const reasons = [...new Set(recs.filter((r) => r.tag === "WAKE").flatMap(wakeReasons))].filter((r) => r !== "timer").sort();
    return { sid, loads, done, miss: loads === 0, dup: loads > 1, reasons };
  });
  return { rows, n: rows.length, miss: rows.filter((r) => r.miss).length, dup: rows.filter((r) => r.dup).length,
    reasons: [...new Set(rows.flatMap((r) => r.reasons))].sort() };
}

export function waitPart(sessions) {
  const out = {};
  for (const [sid, recs] of Object.entries(sessions)) {
    if (!/^wait/.test(sid)) continue;
    const w = recs.filter((r) => r.tag === "WAITT");
    const before = w.find((r) => r.kv.phase === "before"), a1 = w.find((r) => r.kv.phase === "after1");
    const a26 = w.find((r) => r.kv.phase === "after26"), fin = w.find((r) => r.kv.phase === "final");
    const place = (before && before.kv.place) || sid;
    out[sid] = { place,
      universalHours1: before && a1 ? (num(a1.kv.gt) - num(before.kv.gt)) * 24 : NaN,
      localHours1: before && a1 ? num(a1.kv.gh) - num(before.kv.gh) : NaN,
      universalHours26: a1 && a26 ? (num(a26.kv.gt) - num(a1.kv.gt)) * 24 : NaN,
      timer24: fin ? num(fin.kv.timer24) : NaN,
      waitEvents: recs.filter((r) => r.tag === "EV" && /^(WAITSTART|WAITSTOP|SLEEPSTART|SLEEPSTOP)$/.test(r.kind)).length };
  }
  return out;
}

export function ftPart(recs) {
  const measured = trials(recs, "ft").map((t) => measureTrial(t));
  return { measured, kinds: summarizeKinds(measured) };
}

export function playPart(recs) {
  const ts = trials(recs, "play");
  const measured = ts.map((t) => measureTrial(t));
  // home-ship cases: after each case, the next jump, landing and dock trial before the next case
  const cases = [];
  measured.forEach((m, i) => {
    if (!CASES.includes(m.kind)) return;
    const next = measured.slice(i + 1);
    const stop = next.findIndex((x) => CASES.includes(x.kind));
    const span = stop < 0 ? next : next.slice(0, stop);
    const reach = {};
    for (const [name, kinds] of Object.entries(CASE_FOLLOW)) {
      const t = span.find((x) => kinds.includes(x.kind));
      reach[name] = t ? (t.primary >= 1 ? "reached" : t.piloted >= 1 ? "piloted-only" : "missed") : "not-run";
    }
    const caseRec = ts[i].recs;
    const repointed = caseRec.some((r) => r.tag === "SHIP" && /^repoint/i.test(r.text)) || m.primary >= 1;
    const staleAfter = span.reduce((a, x) => a + x.stale, 0) + m.stale;
    cases.push({ kind: m.kind, n: m.n, repointed, reach, staleAfter,
      ok: repointed && Object.values(reach).every((v) => v === "reached") && staleAfter === 0 });
  });
  const kills = measured.filter((m) => m.kind === "fleetkill").map((m) => ({ n: m.n, priceAdds: m.primary, again: m.priceAgain, via: m.killEvents }));
  return { measured, kinds: summarizeKinds(measured), cases, kills };
}

export function analyse(dir) {
  const sessions = readSessions(dir);
  const res = { sessions: Object.keys(sessions) };
  if (sessions.api) res.api = apiPart(sessions.api);
  res.load = loadPart(sessions);
  res.wait = waitPart(sessions);
  if (sessions.ft) res.ft = ftPart(sessions.ft);
  if (sessions.play) res.play = playPart(sessions.play);
  // every kind measured anywhere, the load sessions folded in as kind "load"
  const all = [...(res.ft ? res.ft.measured : []), ...(res.play ? res.play.measured : [])];
  const kinds = summarizeKinds(all);
  if (res.load.n) kinds.load = { kind: "load", n: res.load.n, miss: res.load.miss, dup: res.load.dup, stale: 0, piloted: 0, reasons: res.load.reasons, trialsTwoPlus: res.load.rows.filter((r) => r.reasons.length >= 2).length, statesOk: 0 };
  res.kinds = kinds;
  // only the travel kinds: a home-ship change, a crime or a kill has one trigger by nature
  res.singleSource = Object.values(kinds).filter((k) => TWENTY.includes(k.kind) && k.reasons.length < 2).map((k) => `${k.kind}:${k.reasons.join("+") || "none"}`).sort();
  // which acceptance events fired at all (any session)
  const fired = {};
  for (const recs of Object.values(sessions)) for (const r of recs) if (r.tag === "EV") {
    const ok = r.kind === "GRAVJUMP" ? r.kv.state === "2" : ["LANDING", "DOCK", "UNDOCK", "TAKEOFF"].includes(r.kind) ? isTrue(r.kv.complete) : true;
    if (ok) fired[r.kind] = (fired[r.kind] || 0) + 1;
  }
  res.fired = fired;
  return res;
}
