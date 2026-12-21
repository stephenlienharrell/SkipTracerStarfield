#!/usr/bin/env node
// WP-013: decide the bor sessions of leaf-wp-013.2 from the probe's user logs (one folder per session, each holding
// SkTr_Probe013.user.log, as tests/gates/WP-013/bor/wp013_runs.py copies them). Facts in, one token out per part.
//   --dir <sessions dir>   default tests/gates/WP-013/evidence/sessions
//   --part <name>          api | fired | crime-event | load | ft | wait | timer24 | counts | gravstates | sources |
//                          cases | fleetkill | report
//   --only <a,b>           read only these session folders (used by positive controls)
//   --min <n>              trials wanted per counted kind (default 20, the acceptance's number)
//   --out <file>           report: where the markdown goes (default tests/gates/WP-013/evidence/session-report.md)
//   --must-flag            positive control: the part must fail; prints "<PART> CONTROL FLAGGED <first problem>"
// Each part prints its token only when it holds (see PARTS below); a failing part is a result, never edited away.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { analyse, readSessions, TWENTY, ONCE, CASES } from "./session-lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };

export function runPart(res, part, min = 20) {
  const p = [];
  let token = "";
  const k = res.kinds || {};
  switch (part) {
    case "api": {
      if (!res.api) { p.push("no api session"); break; }
      p.push(...res.api.problems);
      const m = res.api.facts.mute || {};
      token = `API FACTS OK crime=${res.api.facts.crime.length} kills=${res.api.facts.killEvents} priceAdds=${res.api.facts.priceAdds} mute=timer-only firstTimer=${Number(m.firstTimerAfter).toFixed(1)}s crimeEvents=${res.api.facts.crimeGoldEvents}`;
      break;
    }
    case "fired": {
      const want = { GRAVJUMP: "gravjump", LANDING: "landing", DOCK: "dock", LOCCHANGE: "loc", LOADGAME: "load", KILL: "kill" };
      for (const ev of Object.keys(want)) if (!res.fired[ev]) p.push(`${ev} never fired (GRAVJUMP counts state 2, LANDING and DOCK complete=true)`);
      token = "EVENTS FIRED " + Object.entries(want).map(([ev, n]) => `${n}=${res.fired[ev] || 0}`).join(" ");
      break;
    }
    case "crime-event":
      if (!res.fired.CRIMEGOLD) p.push("OnPlayerCrimeGold never fired (fallback: crime gold read on every wake and on the timer)");
      token = `CRIME EVENT FIRED n=${res.fired.CRIMEGOLD || 0}`;
      break;
    case "load":
      if (res.load.n < min) p.push(`load sessions: ${res.load.n} (want ${min})`);
      for (const r of res.load.rows) if (!r.done) p.push(`${r.sid}: no DONE line`);
      token = `LOAD TRIALS RECORDED n=${res.load.n} miss=${res.load.miss} dup=${res.load.dup}`;
      break;
    case "ft": {
      for (const kind of ["ft-ship", "ft-interior"]) {
        const x = res.ft && res.ft.kinds[kind];
        if (!x || x.n < min) p.push(`${kind}: ${x ? x.n : 0} trials (want ${min})`);
      }
      const a = (res.ft && res.ft.kinds["ft-ship"]) || {}, b = (res.ft && res.ft.kinds["ft-interior"]) || {};
      token = `FT TRIALS RECORDED n=${a.n || 0}+${b.n || 0} miss=${(a.miss || 0) + (b.miss || 0)} dup=${(a.dup || 0) + (b.dup || 0)}`;
      break;
    }
    case "wait": {
      const rows = Object.values(res.wait);
      const places = new Set(rows.map((r) => String(r.place).toLowerCase()));
      if (!places.has("na")) p.push("no New Atlantis wait session");
      if (places.size < 2) p.push("no second wait place");
      for (const r of rows) if (!Number.isFinite(r.universalHours1) || !Number.isFinite(r.localHours1)) p.push(`${r.place}: before/after lines missing`);
      token = "WAIT RECORDED " + rows.map((r) => `${r.place}=${Number(r.universalHours1).toFixed(3)}h/${Number(r.localHours1).toFixed(4)}local`).join(" ");
      break;
    }
    case "timer24": {
      const rows = Object.values(res.wait);
      if (!rows.length) p.push("no wait session");
      for (const r of rows) if (r.timer24 !== 1) p.push(`${r.place}: the 24-hour timer fired ${r.timer24} times across the 26-hour pass (want 1)`);
      token = `TIMER24 ONCE places=${rows.length}`;
      break;
    }
    case "counts":
      for (const kind of TWENTY) if (!k[kind] || k[kind].n < min) p.push(`${kind}: ${k[kind] ? k[kind].n : 0} trials (want ${min})`);
      for (const kind of ONCE) if (!k[kind] || k[kind].n < 1) p.push(`${kind}: not run`);
      token = `TRIAL COUNTS OK kinds=${TWENTY.length + ONCE.length} min=${min}`;
      break;
    case "gravstates": {
      const g = k.gravjump;
      if (!g || !g.n) p.push("no grav-jump trial");
      else if (g.statesOk !== g.n - g.miss) p.push(`grav jumps with states 0, 1, 2 each once: ${g.statesOk} of ${g.n - g.miss} arrivals`);
      token = `GRAVJUMP STATES OK trials=${g ? g.n : 0} arrivals=${g ? g.n - g.miss : 0}`;
      break;
    }
    case "sources":
      for (const s of res.singleSource) p.push(`single trigger source: ${s}`);
      token = `NO SINGLE SOURCE kinds=${Object.values(k).filter((x) => TWENTY.includes(x.kind)).length}`;
      break;
    case "cases": {
      const cs = (res.play && res.play.cases) || [];
      for (const c of CASES) {
        const x = cs.filter((y) => y.kind === c);
        if (!x.length) p.push(`${c}: not run`);
        for (const y of x) if (!y.ok) p.push(`${c} ${y.n}: repointed=${y.repointed} jump=${y.reach.jump} landing=${y.reach.landing} dock=${y.reach.dock} staleAfter=${y.staleAfter}`);
      }
      token = `HOME SHIP CASES OK ${CASES.join(" ")}`;
      break;
    }
    case "fleetkill": {
      const ks = (res.play && res.play.kills) || [];
      if (!ks.length) p.push("no fleet kill trial");
      for (const x of ks) if (x.priceAdds !== 1) p.push(`fleet kill ${x.n}: price added ${x.priceAdds} times`);
      token = `FLEET KILL PRICED ONCE via=${[...new Set(ks.flatMap((x) => x.via))].sort().join("+") || "none"}`;
      break;
    }
    default:
      p.push(`unknown part ${part}`);
  }
  return { problems: p, token };
}

export function report(res) {
  const out = ["# WP-013 session measurements (leaf-wp-013.2)", "",
    "Written by tools/gates/wp-013/check-session.mjs --part report from the probe user logs. One row per trial kind:",
    "n trials, misses and duplicates of the kind's primary event (PRIMARY in session-lib.mjs; ship events only from the",
    "home ship), events from the piloted non-home ship, stale-ship events, and the wake reasons seen (timer left out).", "",
    "| kind | n | miss | dup | piloted | stale | wake reasons | trials with 2+ reasons |", "|---|---|---|---|---|---|---|---|"];
  for (const x of Object.values(res.kinds).sort((a, b) => a.kind.localeCompare(b.kind)))
    out.push(`| ${x.kind} | ${x.n} | ${x.miss} | ${x.dup} | ${x.piloted} | ${x.stale} | ${x.reasons.join(", ") || "none"} | ${x.trialsTwoPlus} |`);
  out.push("", `Single-source travel kinds: ${res.singleSource.join(", ") || "none"}`, "", "Events fired (all sessions): " +
    Object.entries(res.fired).sort().map(([a, b]) => `${a} ${b}`).join(", "), "");
  if (res.api) out.push("API facts: " + JSON.stringify(res.api.facts), "");
  out.push("Wait places: " + JSON.stringify(res.wait), "");
  if (res.play) out.push("Home-ship cases: " + JSON.stringify(res.play.cases), "", "Fleet kills: " + JSON.stringify(res.play.kills), "");
  return out.join("\n");
}

export function analyseDir(dir, only) {
  if (!only) return analyse(dir);
  const fs2 = fs.mkdtempSync(path.join((process.env.TMPDIR || "/tmp"), "wp013-only-"));
  for (const sid of only) {
    const src = path.join(dir, sid);
    if (fs.existsSync(src)) fs.cpSync(src, path.join(fs2, sid), { recursive: true });
  }
  const res = analyse(fs2);
  fs.rmSync(fs2, { recursive: true, force: true });
  return res;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(arg("--dir", path.join(REPO, "tests", "gates", "WP-013", "evidence", "sessions")));
  const part = arg("--part", "");
  const min = Number(arg("--min", "20"));
  const only = arg("--only", "") ? arg("--only").split(",").map((s) => s.toLowerCase()) : null;
  if (!fs.existsSync(dir)) { console.error(`FAIL no sessions folder ${dir}`); process.exit(2); }
  if (!Object.keys(readSessions(dir)).length) { console.error(`FAIL no session logs under ${dir}`); process.exit(2); }
  const res = analyseDir(dir, only);
  if (part === "report") {
    const out = path.resolve(arg("--out", path.join(REPO, "tests", "gates", "WP-013", "evidence", "session-report.md")));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, report(res));
    console.log(`REPORT WRITTEN kinds=${Object.keys(res.kinds).length} sessions=${res.sessions.length}`);
    process.exit(0);
  }
  const { problems, token } = runPart(res, part, min);
  if (process.argv.includes("--must-flag")) {
    if (!problems.length) { console.error(`FAIL control: part ${part} held (${token})`); process.exit(1); }
    for (const x of problems) console.log("flagged " + x);
    console.log(`${part.toUpperCase()} CONTROL FLAGGED ${problems[0]}`);
    process.exit(0);
  }
  if (problems.length) { for (const x of problems) console.error("FAIL " + x); process.exit(1); }
  console.log(token);
}
