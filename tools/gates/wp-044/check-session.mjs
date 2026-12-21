#!/usr/bin/env node
// WP-044 leaf-wp-044.2: decides the in-game grunt slot session from the harness user log (SkTr_Harness044.psc lines;
// tools/pc/sktr_game.py copies it to tests/gates/WP-044/evidence/session/SkTr_Harness044.user.log). The harness prints
// facts only; every decision is here. Word compares ignore case (the game prints Papyrus Bools as true/false; WP-206 b13).
//   --log <file>       the user log (default the session evidence above)
//   --part <name>      one decision (default: all, in this order):
//     spawns   START, the player's 3D, every form resolved, the slot quest started; four spawn lines, slots 0-3 =
//              tier 1 Tracker, tier 1 Fleet, tier 2 Tracker, tier 2 Fleet, each got=yes inslot=yes kw=yes (P-29)
//              tierkw=yes otherkw=no fac=yes enabled=yes                       -> "GRUNTS SPAWNED OK slots=4 t1=2 t2=2"
//     suits    four look lines with suit=yes (each grunt wears its pool's outfit item)      -> "SUITS OK worn=4/4"
//     audit    audit phase=spawned: count - count(before) >= 4 and filled=4 (dbg audit sees them by SkTr_KW_Spawned)
//              -> "AUDIT SPAWNED OK before=<n> spawned=<n> filled=4"
//     refill   refill slot=0 refused=yes filled=4 (a filled slot is never overwritten, D24) -> "REFILL REFUSED OK"
//     cleanup  cleanup removed=4 filled=0; four gone lines aliasempty=yes disabled=yes deleted=yes; quest stopped
//              (running=false); DONE slots=4 spawned=4 gone=4                  -> "CLEANUP GONE OK removed=4 gone=4"
//     after    the after audit (taken once the harness holds no grunt, at most GoneTimeout = 60 s after cleanup) lists
//              what it finds: before and after carry count, live, pending and kept, there is one auditref line per
//              counted reference and the split agrees with their disabled/deleted fields; then live == live(before)
//              (no grunt of ours is still in the world) AND the raw count == count(before): a deleted reference that is
//              still loaded is counted by dbg audit (plan/02 E2: within 60 s of an encounter's end dbg audit reads 0),
//              so pending refs are reported by FormID and flagged, not accepted (docs/parts/WP-044/grunts.md "Bor run
//              2 finding"); a late audit line, when present, is quoted in the finding
//              -> "AUDIT AFTER OK before=<n> after=<n> live=<n> pending=<n> kept=<n> waited=<s>"
//   --must-flag        positive control: exit 0 + "SESSION CONTROL FLAGGED part=<p>" only when that part has findings
//   --controls         runs every part on tests/gates/WP-044/fixtures/session/good.user.log (must pass) and on its
//                      bad-<part>.user.log (must be flagged), plus incomplete.user.log (no DONE: every part flagged)
//                      and the real log of bor run 1 (fixtures/session/bor-run1.user.log: the Fleet suits not worn, slot 3
//                      left behind, audit after=1) must be flagged in exactly suits, cleanup and after; the real log
//                      of bor run 2 (fixtures/session/bor-run2.user.log: audit after=1 with no detail) and
//                      after-pending.user.log (live=0 but one deleted grunt still counted) in exactly after
//                      -> "SESSION CONTROLS FLAGGED <k>/<k> good=pass incomplete=flagged bor1=suits,cleanup,after bor2=after pending=after"
import path from "node:path";
import { existsSync } from "node:fs";
import { readText, fromRoot, opt, has, finish } from "./lib.mjs";

export const PARTS = ["spawns", "suits", "audit", "refill", "cleanup", "after"];
const is = (v, w) => typeof v === "string" && v.toLowerCase() === w.toLowerCase();
const kv = (s) => Object.fromEntries([...s.matchAll(/(\w+)=((?:\[[^\]]*\])|\S+)/g)].map((m) => [m[1], m[2]]));

export function parseLog(text) {
  const ev = { start: false, done: null, ready: null, forms: null, quest: null, audit: {}, auditref: {}, spawn: {}, look: {}, refill: null, cleanup: null, gone: {}, stop: null };
  for (const line of text.split(/\r?\n/)) {
    if (/SKTR\|H044\|START\b/.test(line)) ev.start = true;
    const d = /SKTR\|DONE\|H044\|(.*)$/.exec(line);
    if (d) { ev.done = kv(d[1]); continue; }
    const m = /SKTR\|H044\|(\w+)\|(.*)$/.exec(line);
    if (!m) continue;
    const f = kv(m[2]);
    if (["spawn", "look", "gone"].includes(m[1])) ev[m[1]][f.slot] = f;
    else if (m[1] === "audit") ev.audit[f.phase] = f;
    else if (m[1] === "auditref") (ev.auditref[f.phase] = ev.auditref[f.phase] || []).push(f);
    else if (m[1] in ev) ev[m[1]] = f;
  }
  return ev;
}

const WANT = [["1", "tracker"], ["1", "fleet"], ["2", "tracker"], ["2", "fleet"]];

export function judge(ev, part) {
  const f = [];
  const num = (x) => (x === undefined ? NaN : Number(x));
  if (!ev.start) f.push("no START line");
  if (!ev.done) f.push("no DONE line (the session did not finish)");
  if (part === "spawns") {
    if (!ev.ready || !is(ev.ready.p3d, "true")) f.push(`player 3D: ${ev.ready ? ev.ready.p3d : "no ready line"}`);
    if (!ev.forms) f.push("no forms line");
    else for (const [k, v] of Object.entries(ev.forms)) if (is(v, "None")) f.push(`form ${k} did not resolve`);
    if (!ev.quest || !is(ev.quest.started, "true")) f.push(`slot quest started=${ev.quest ? ev.quest.started : "?"}`);
    WANT.forEach(([tier, pool], i) => {
      const s = ev.spawn[String(i)];
      if (!s) { f.push(`no spawn line for slot ${i}`); return; }
      if (s.tier !== tier || !is(s.pool, pool)) f.push(`slot ${i} is tier ${s.tier} ${s.pool}, want tier ${tier} ${pool}`);
      for (const [k, w] of [["got", "yes"], ["inslot", "yes"], ["kw", "yes"], ["tierkw", "yes"], ["otherkw", "no"], ["fac", "yes"], ["enabled", "yes"]])
        if (!is(s[k], w)) f.push(`slot ${i} ${k}=${s[k]}, want ${w}`);
    });
    return { f, token: `GRUNTS SPAWNED OK slots=4 t1=2 t2=2` };
  }
  if (part === "suits") {
    let worn = 0;
    for (let i = 0; i < 4; i++) {
      const l = ev.look[String(i)];
      if (l && is(l.suit, "yes")) worn++;
      else f.push(`slot ${i} suit=${l ? l.suit : "no look line"}${l && l.p3d !== undefined ? ` (helmet=${l.helmet} p3d=${l.p3d} combat=${l.combat} dead=${l.dead})` : ""}`);
    }
    return { f, token: `SUITS OK worn=${worn}/4` };
  }
  if (part === "audit") {
    const b = ev.audit.before, s = ev.audit.spawned;
    if (!b || !s) f.push("no audit before/spawned line");
    else {
      if (!(num(s.count) - num(b.count) >= 4)) f.push(`audit counts before=${b.count} spawned=${s.count}: fewer than 4 new refs with SkTr_KW_Spawned`);
      if (num(s.filled) !== 4) f.push(`filled=${s.filled} after the spawns`);
    }
    return { f, token: `AUDIT SPAWNED OK before=${b ? b.count : "?"} spawned=${s ? s.count : "?"} filled=4` };
  }
  if (part === "refill") {
    if (!ev.refill || !is(ev.refill.refused, "yes") || num(ev.refill.filled) !== 4) f.push(`refill: ${ev.refill ? `refused=${ev.refill.refused} filled=${ev.refill.filled}` : "no refill line"}`);
    return { f, token: "REFILL REFUSED OK" };
  }
  if (part === "cleanup") {
    if (!ev.cleanup || num(ev.cleanup.removed) !== 4 || num(ev.cleanup.filled) !== 0) f.push(`cleanup: ${ev.cleanup ? `removed=${ev.cleanup.removed} filled=${ev.cleanup.filled}` : "no cleanup line"}`);
    let gone = 0;
    for (let i = 0; i < 4; i++) {
      const g = ev.gone[String(i)];
      if (g && is(g.aliasempty, "yes") && is(g.disabled, "yes") && is(g.deleted, "yes")) gone++;
      else f.push(`slot ${i} gone: ${g ? `aliasempty=${g.aliasempty} disabled=${g.disabled} deleted=${g.deleted}${is(g.dead, "yes") ? " dead=yes (a dead grunt is left to the engine by design, P-21: the harness must keep its grunts alive)" : ""}` : "no gone line"}`);
    }
    if (!ev.stop || !is(ev.stop.running, "false")) f.push(`quest running after Stop: ${ev.stop ? ev.stop.running : "no stop line"}`);
    if (ev.done && (num(ev.done.slots) !== 4 || num(ev.done.spawned) !== 4 || num(ev.done.gone) !== 4)) f.push(`DONE slots=${ev.done.slots} spawned=${ev.done.spawned} gone=${ev.done.gone}`);
    return { f, token: `CLEANUP GONE OK removed=4 gone=${gone}` };
  }
  if (part === "after") {
    const b = ev.audit.before, a = ev.audit.after;
    const SPLIT = ["count", "live", "pending", "kept"];
    if (!b || !a) f.push("no audit before/after line");
    else {
      for (const [ph, l] of [["before", b], ["after", a]]) {
        const miss = SPLIT.filter((k) => !Number.isInteger(num(l[k])));
        if (miss.length) f.push(`audit ${ph} count=${l.count} has no ${miss.join("/")}: the audit must split live/pending/kept and list what it finds`);
      }
      const refs = ev.auditref.after || [];
      const st = (r) => (is(r.deleted, "yes") ? "pending" : is(r.disabled, "yes") ? "kept" : "live");
      if (refs.length !== num(a.count)) f.push(`audit after count=${a.count} but ${refs.length} auditref lines`);
      for (const k of ["live", "pending", "kept"]) {
        const n = refs.filter((r) => st(r) === k).length;
        if (a[k] !== undefined && n !== num(a[k])) f.push(`audit after ${k}=${a[k]} but ${n} auditref lines say ${k}`);
      }
      if (a.live !== undefined && num(a.count) !== num(a.live) + num(a.pending) + num(a.kept)) f.push(`audit after count=${a.count} != live+pending+kept`);
      const show = (k) => refs.filter((r) => st(r) === k).map((r) => `${r.ref} base=${r.base} dist=${r.dist}`).join("; ");
      const late = ev.audit.late ? ` (late audit after ${ev.audit.late.waited}s: count=${ev.audit.late.count} live=${ev.audit.late.live} pending=${ev.audit.late.pending})` : "";
      if (a.live !== undefined && b.live !== undefined && num(a.live) !== num(b.live)) f.push(`audit after live=${a.live}, before=${b.live}: a ref with SkTr_KW_Spawned is still in the world, neither disabled nor deleted: ${show("live")}${late}`);
      if (num(a.count) !== num(b.count)) f.push(`audit after count=${a.count}, before=${b.count} after ${a.waited}s (live=${a.live ?? "?"} pending=${a.pending ?? "?"} kept=${a.kept ?? "?"}): dbg audit still counts ${show("pending") || show("kept") || "refs it did not list"}${late}; a deleted ref still loaded is not accepted (plan/02 E2: dbg audit reads 0 within 60 s)`);
    }
    return { f, token: `AUDIT AFTER OK before=${b ? b.count : "?"} after=${a ? a.count : "?"} live=${a ? a.live : "?"} pending=${a ? a.pending : "?"} kept=${a ? a.kept : "?"} waited=${a ? a.waited : "?"}` };
  }
  throw new Error("unknown part " + part);
}

const FIX = (n) => fromRoot("tests", "gates", "WP-044", "fixtures", "session", n);
const fails = [];
if (has("--controls")) {
  const good = parseLog(readText(FIX("good.user.log")));
  const inc = parseLog(readText(FIX("incomplete.user.log")));
  let flagged = 0, goodOk = true, incOk = true;
  for (const p of PARTS) {
    const g = judge(good, p);
    if (g.f.length) { goodOk = false; fails.push(`good log flagged in ${p}: ${g.f.join("; ")}`); }
    const bad = judge(parseLog(readText(FIX(`bad-${p}.user.log`))), p);
    console.log(`CONTROL ${p} good=${g.f.length ? "flagged" : "pass"} bad=${bad.f.length ? "flagged: " + bad.f[0] : "pass"}`);
    if (bad.f.length) flagged++; else fails.push(`bad-${p}.user.log passes ${p}`);
    if (!judge(inc, p).f.length) { incOk = false; fails.push(`incomplete.user.log passes ${p}`); }
  }
  const bor1 = parseLog(readText(FIX("bor-run1.user.log")));
  const bor1Parts = PARTS.filter((p) => judge(bor1, p).f.length);
  console.log(`CONTROL bor-run1 flagged=${bor1Parts.join(",") || "none"}`);
  if (bor1Parts.join() !== "suits,cleanup,after") fails.push(`bor-run1.user.log flagged in ${bor1Parts.join(",") || "nothing"}, want suits,cleanup,after`);
  const only = {};
  for (const [k, n] of [["bor2", "bor-run2.user.log"], ["pending", "after-pending.user.log"]]) {
    const ev = parseLog(readText(FIX(n)));
    only[k] = PARTS.filter((p) => judge(ev, p).f.length).join(",");
    console.log(`CONTROL ${n} flagged=${only[k] || "none"}${only[k] ? ": " + judge(ev, "after").f.join("; ") : ""}`);
    if (only[k] !== "after") fails.push(`${n} flagged in ${only[k] || "nothing"}, want after`);
  }
  finish(fails, `SESSION CONTROLS FLAGGED ${flagged}/${PARTS.length} good=${goodOk ? "pass" : "flagged"} incomplete=${incOk ? "flagged" : "pass"} bor1=${bor1Parts.join(",")} bor2=${only.bor2} pending=${only.pending}`);
} else {
  const logFile = path.resolve(opt("--log", fromRoot("tests", "gates", "WP-044", "evidence", "session", "SkTr_Harness044.user.log")));
  if (!existsSync(logFile)) finish([`no user log at ${path.basename(logFile)}`], "");
  else {
    const ev = parseLog(readText(logFile));
    const parts = opt("--part") ? [opt("--part")] : PARTS;
    const tokens = [];
    for (const p of parts) { const j = judge(ev, p); for (const x of j.f) fails.push(`${p}: ${x}`); tokens.push(j.token); }
    if (has("--must-flag")) {
      if (!fails.length) finish(["control: the log passes " + parts.join(",")], "");
      else console.log(`SESSION CONTROL FLAGGED part=${parts.join(",")} findings=${fails.length}`);
    } else finish(fails, tokens.join("\n"));
  }
}
