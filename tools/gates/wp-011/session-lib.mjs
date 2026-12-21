// WP-011: read the harness/device user log (SkTr_Harness011) and decide gate G-10's facts. Shared by
// check-session.mjs (the gates) and record-answer.mjs (the answer). Pure functions of the log text.
//
// Line format (tests/gates/WP-011/bor/scripts/*.psc headers): "... SKTR|H011|<kind>|k=v k=v ..." or
// "... SKTR|DONE|H011|..." / "SKTR|DONE|H011D|...". Values hold no spaces. Bools are compared without regard to case
// (the game prints true/false; handbook, WP-206). Every token is read without regard to case: the game logs a string
// literal in the case it first met anywhere in the Papyrus VM ("ref" printed as "Ref", bor b22, WP-016/WP-018), so
// kinds and keys and values are lower-cased here (DONE kinds upper-cased) and compared in lower case.
import fs from "node:fs";

export const SCRIPTED = ["city", "combat", "zerog", "captured"];
export const ITEM_ROUTES = ["item_aid", "item_weapon"];
export const ENTRIES = 40;
export const PAGE = 20;
export const CYCLES = 50;

export function readLog(file) {
  return fs.readFileSync(file, "utf8");
}

export function parse(text) {
  const lines = [];
  for (const raw of text.split(/\r?\n/)) {
    const i = raw.toUpperCase().indexOf("SKTR|");
    if (i < 0) continue;
    const s = raw.slice(i).trim();
    const parts = s.split("|");
    const p1 = (parts[1] || "").toUpperCase();
    let kind, rest;
    if (p1 === "DONE") { kind = "DONE:" + (parts[2] || "").toUpperCase(); rest = parts.slice(3).join("|"); }
    else if (p1 === "H011") {
      // "SKTR|H011|START when=x" has no "|" after its kind; every other kind is followed by "|".
      const head = (parts[2] || "").split(/\s+/);
      kind = head[0].toLowerCase(); rest = [head.slice(1).join(" "), ...parts.slice(3)].join(" ");
    }
    else continue;
    const kv = {};
    for (const tok of rest.split(/\s+/)) {
      const m = tok.match(/^([A-Za-z0-9_]+)=(.*)$/);
      if (m) kv[m[1].toLowerCase()] = m[2].toLowerCase();
    }
    lines.push({ kind, kv, raw: s });
  }
  return lines;
}

export const bool = (v) => typeof v === "string" && v.toLowerCase() === "true";
export const num = (v) => (v === undefined ? NaN : Number(v));

export function opens(lines) {
  return lines.filter((l) => l.kind === "open");
}

/** S1 facts: per scripted scenario, whether an item route opened the terminal (and was closed by script), with the
 *  context the open line logged. */
export function s1Facts(lines) {
  const f = { done: null, ready: null, results: [], opens: opens(lines), built: lines.filter((l) => l.kind === "built"),
    cycles: lines.filter((l) => l.kind === "cycle"), closes: lines.filter((l) => l.kind === "close"),
    noclose: lines.filter((l) => l.kind === "noclose"), best: lines.find((l) => l.kind === "best") || null,
    scenes: lines.filter((l) => l.kind === "scene"), shots: lines.filter((l) => l.kind === "shot"),
    menuevents: lines.filter((l) => l.kind === "menuevent"), enters: lines.filter((l) => l.kind === "enter") };
  f.done = lines.find((l) => l.kind === "DONE:H011") || null;
  f.ready = lines.find((l) => l.kind === "ready") || null;
  f.results = lines.filter((l) => l.kind === "result");
  return f;
}

/** For one scenario: the open lines of item routes that opened (menu=true) and the matching result lines. */
export function scenarioVerdict(f, scenario) {
  const itemOpens = f.opens.filter((o) => o.kv.scenario === scenario && ITEM_ROUTES.includes(o.kv.route) && bool(o.kv.menu));
  const itemResults = f.results.filter((r) => r.kv.scenario === scenario && ITEM_ROUTES.includes(r.kv.route));
  const opened = itemResults.filter((r) => bool(r.kv.opened));
  const closed = opened.filter((r) => bool(r.kv.closed));
  const ctxOk = (o) => {
    if (scenario === "city") return !bool(o.kv.interior);
    if (scenario === "combat") return bool(o.kv.combat);
    if (scenario === "zerog") return num(o.kv.gravity) < 0.05;
    if (scenario === "captured") return !bool(o.kv.controls);
    return true;
  };
  const inContext = itemOpens.filter(ctxOk);
  const routes = [...new Set(inContext.map((o) => o.kv.route))];
  return { scenario, tried: itemResults.length, opened: opened.length, closed: closed.length,
    inContext: inContext.length, routes, ok: inContext.length > 0 && closed.length > 0 };
}

/** Every successful open (any route) started with the terminal ref in an unloaded cell other than the player's. */
export function unloadedVerdict(f) {
  const ok = f.opens.filter((o) => bool(o.kv.menu));
  const bad = ok.filter((o) => bool(o.kv.termloaded) || bool(o.kv.samecell));
  return { opens: ok.length, bad: bad.length, ok: ok.length > 0 && bad.length === 0 };
}

/** The dynamic content was built in full before every open. */
export function entriesVerdict(f) {
  const bad = f.built.filter((b) => num(b.kv.entries) !== ENTRIES || num(b.kv.page1) !== PAGE || num(b.kv.page2) !== ENTRIES - PAGE || num(b.kv.bodies) !== 4);
  return { built: f.built.length, bad: bad.length, ok: f.built.length > 0 && bad.length === 0 };
}

/** Open/close cycles: S1 cycle lines (scripted close), or in session D every person close of an open. */
export function cycleVerdict(lines) {
  const cyc = lines.filter((l) => l.kind === "cycle");
  const okCycles = cyc.filter((c) => bool(c.kv.opened) && bool(c.kv.closed)).length;
  const personCloses = lines.filter((l) => l.kind === "close" && l.kv.how === "person" && bool(l.kv.closed)).length;
  const personOpens = opens(lines).filter((o) => o.kv.scenario === "person" && bool(o.kv.menu)).length;
  const person = Math.min(personCloses, personOpens);
  return { scripted: okCycles, scriptedTried: cyc.length, person, ok: okCycles >= CYCLES || person >= CYCLES,
    source: okCycles >= CYCLES ? "s1" : person >= CYCLES ? "d" : "none" };
}

/** Papyrus error lines about our test scripts. The Papyrus log prints "[time] error: ..." and then, without a time
 *  stamp, "stack:" and one tab-indented frame per call ("\t[SkTr_P011_Device (FD000C24)].SkTr_Proto011_Device.Rebuild()
 *  - ..."); sktr_game.py keeps the lines with sktr/error/warning, so the frames of our scripts stay. An error counts
 *  when it names our scripts itself or one of the untimed lines after it does. */
export function papyrusErrors(text) {
  const L = (text || "").split(/\r?\n/);
  const stamped = (l) => /^\s*\[\d{1,2}\/\d{1,2}\/\d{4}/.test(l);
  const out = [];
  for (let i = 0; i < L.length; i++) {
    if (!/\berror\b/i.test(L[i]) || /SKTR\|/.test(L[i])) continue;
    if (/SkTr_Proto011/i.test(L[i])) { out.push(L[i]); continue; }
    for (let j = i + 1; j < L.length && j <= i + 12 && !stamped(L[j]); j++) if (/SkTr_Proto011/i.test(L[j])) { out.push(L[i]); break; }
  }
  return out;
}

/** Session D facts: openings by a person through an item, in the pilot seat (ground, space) and aboard another ship;
 *  the paged list and the dossier entered; the session ended from the terminal. */
export function dFacts(lines) {
  const o = opens(lines).filter((x) => x.kv.scenario === "person" && bool(x.kv.menu) && ITEM_ROUTES.includes(x.kv.route));
  const enters = lines.filter((l) => l.kind === "enter");
  return {
    done: lines.find((l) => l.kind === "DONE:H011D") || null,
    opens: o.length,
    pilotGround: o.filter((x) => bool(x.kv.pilot) && !bool(x.kv.space)).length,
    pilotSpace: o.filter((x) => bool(x.kv.pilot) && bool(x.kv.space)).length,
    otherShip: o.filter((x) => x.kv.ship === "other").length,
    weapon: o.filter((x) => x.kv.route === "item_weapon").length,
    aid: o.filter((x) => x.kv.route === "item_aid").length,
    page1: enters.filter((e) => e.kv.menu === "page1").length,
    page2: enters.filter((e) => e.kv.menu === "page2").length,
    dossier: enters.filter((e) => e.kv.menu === "dossier").length,
    unloaded: unloadedVerdict({ opens: o }),
  };
}
