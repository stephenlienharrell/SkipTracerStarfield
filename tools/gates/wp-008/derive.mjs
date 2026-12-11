// WP-008: what the bor evidence says about each console command and time method. The cheat-sheet check
// (results mode) requires every row that the logs can decide to agree with this; rows the logs cannot decide
// (console-only output such as getglobalvalue) must cite a screenshot that run.json records.
// Evidence layout (written by tests/gates/WP-008/bor/wp008.mjs run): <ev>/runs/<ID>/run.json, papyrus-sktr.log,
// dumpstacks.txt, game/SkTr_W08.user.log (sktr_game.py's copy of the harness log), game/exit.txt.
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { USER_LOG, readMaybe, sktrLines } from "./lib08.mjs";

const num = (v) => (v === undefined || v === null || v === "" ? NaN : Number(v));
const near = (a, b, eps = 0.01) => Math.abs(a - b) < eps;

// Superseded runs: `wp008.mjs run --again` renames the old <ev>/runs/<ID> to <ID>-<Date.now()> and writes the new run
// to <ID>. Those renamed folders are kept as history and ignored by every check: only the latest run of each run id
// counts. The latest is the folder named exactly <ID>; only when there is none does the newest <ID>-<ms> stand in.
// A latest folder without run.json (an --again run that died before writing it) is reported in `incomplete`, and
// the older run is not used in its place.
const SUPERSEDED = /^(.+)-(\d{10,})$/;

export function loadRuns(ev) {
  const runs = {};
  const history = [];
  const incomplete = [];
  const dir = path.join(ev, "runs");
  Object.defineProperty(runs, "history", { value: history, enumerable: false });
  Object.defineProperty(runs, "incomplete", { value: incomplete, enumerable: false });
  if (!existsSync(dir)) return runs;
  const names = readdirSync(dir).filter((n) => statSync(path.join(dir, n)).isDirectory());
  const groups = new Map();
  for (const n of names) {
    const m = SUPERSEDED.exec(n);
    const id = m ? m[1] : n;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push({ name: n, ts: m ? Number(m[2]) : Infinity });
  }
  const read = (name) => {
    const rec = JSON.parse(readMaybe(path.join(dir, name, "run.json")));
    const user = sktrLines(readMaybe(path.join(dir, name, "game", `${USER_LOG}.user.log`)));
    const pap = sktrLines(readMaybe(path.join(dir, name, "papyrus-sktr.log")));
    const papRaw = readMaybe(path.join(dir, name, "papyrus-sktr.log"));
    const stacks = readMaybe(path.join(dir, name, "dumpstacks.txt"));
    const exit = readMaybe(path.join(dir, name, "game", "exit.txt"));
    return { dir: path.join(dir, name), folder: name, rec, user, pap, papRaw, stacks, exit };
  };
  for (const [id, list] of groups) {
    list.sort((a, b) => b.ts - a.ts); // the exact <ID> folder (ts Infinity) first, then the newest superseded one
    const [latest, ...older] = list;
    for (const o of older) history.push({ id, folder: o.name });
    if (!existsSync(path.join(dir, latest.name, "run.json"))) { incomplete.push({ id, folder: latest.name }); continue; }
    runs[id] = { id, ...read(latest.name) };
  }
  return runs;
}

// Tags compare without case: W08Main.psc calls Snap("init") and Snap("end"), but bor logs tag=Init and tag=End
// (bor 2026-12-11; Papyrus strings are case-insensitive and the engine may print another casing of the same text).
function snap(run, tag) {
  if (!run) return null;
  const s = run.user.find((l) => l.parts[1] === "W08" && l.parts[3] === "snap" && String(l.kv.tag || "").toLowerCase() === tag.toLowerCase());
  return s ? s.kv : null;
}
function line(run, pred) {
  return run ? run.user.find(pred) || null : null;
}

export function derive(ev) {
  const runs = loadRuns(ev);
  const MAIN = runs["W08-MAIN"], W1 = runs["W08-W1"], W2 = runs["W08-W2"], LOAD = runs["W08-LOAD"], C = runs["W08-C"];
  const base = snap(W1, "init") || snap(W2, "init");
  const mainS = snap(MAIN, "settled");
  const mainI = snap(MAIN, "init");
  const cBefore = snap(C, "before-visit"), cAfter = snap(C, "after-visit-1");
  const loadS = snap(LOAD, "settled");
  const facts = {};
  const set = (k, works, why) => (facts[k] = { works, why });
  const allPap = Object.values(runs).map((r) => r.papRaw).join("\n");
  const echo = (a) => Object.values(runs).flatMap((r) => r.pap).find((l) => l.parts[1] === "ECHO" && l.parts[2] === "run" && l.kv.a === a) || null;

  // bat and coc
  const started = Object.values(runs).filter((r) => r.user.some((l) => l.parts[1] === "W08" && l.parts[3] === "start"));
  if (Object.keys(runs).length) set("bat", started.length === Object.keys(runs).length ? "yes" : started.length ? "partial" : "no", `${started.length}/${Object.keys(runs).length} runs reached the harness from their startup bat`);
  const loaded = line(MAIN, (l) => l.parts[3] === "loaded");
  if (MAIN) set("coc", loaded && /qasmoke/i.test(loaded.kv.cell || "") ? "yes" : "no", loaded ? `MAIN loaded cell=${loaded.kv.cell}` : "no loaded line");

  // cgf
  if (MAIN) set("cgf-vanilla", /SKTR-CGF-vanilla/.test(allPap) ? "yes" : "no", "Debug.Trace via cgf wrote SKTR-CGF-vanilla-* to Papyrus.0.log, or did not");
  if (MAIN) {
    const one = echo("hy-phen-ated"), three = echo("three-args");
    const oneOk = !!one && one.kv.b === "" && one.kv.c === "";
    const threeOk = !!three && three.kv.b === "b-two" && three.kv.c === "c-three";
    set("cgf-namespaced", oneOk && threeOk ? "yes" : oneOk || threeOk ? "partial" : "no", `hyphenated one-arg call ${oneOk ? "logged with b and c empty" : "not logged"}; three-arg call ${threeOk ? "logged" : "not logged"}`);
  }
  if (C) {
    const co = echo("console-open");
    if (co) set("cgf-timing", "yes", Number(co.kv.order) === 0 ? "at once, while the console is open (order=0: before the next line of the same visit)" : `after the visit (order=${co.kv.order})`);
    else set("cgf-timing", "no", "the console-open Echo line is missing");
    facts["cgf-timing"].when = co ? (Number(co.kv.order) === 0 ? "open" : "closed") : null;
  }

  // items, values, level
  const dMain = (k) => (mainS && base ? num(mainS[k]) - num(base[k]) : NaN);
  const dC = (k) => (cBefore && cAfter ? num(cAfter[k]) - num(cBefore[k]) : NaN);
  const credMain = dMain("credits");
  const npcB = line(C, (l) => l.parts[3] === "npc"), npcA = line(C, (l) => l.parts[3] === "npc-after");
  const npcD = npcB && npcA ? num(npcA.kv.credits) - num(npcB.kv.credits) : NaN;
  const loadD = loadS && base ? num(loadS.credits) - num(base.credits) : NaN;
  if (MAIN || C || LOAD) {
    const yes = [111, 5111].includes(credMain) || dC("credits") === 111 || loadD === 222;
    set("player.additem-f", yes ? "yes" : "no", `credits: MAIN-base=${credMain} C visit=${dC("credits")} LOAD-base=${loadD}`);
    const pr = [5000, 5111].includes(credMain) || npcD === 5000;
    set("prid", pr ? "yes" : "no", `prid then additem f 5000: MAIN-base=${credMain} npc delta=${npcD}`);
    const mv = near(dMain("carryweight"), 7) || near(dC("carryweight"), 7);
    set("player.modav", mv ? "yes" : "no", `CarryWeight: MAIN-base=${dMain("carryweight")} C visit=${dC("carryweight")}`);
    const lv = (mainS && num(mainS.level) === 7) || (cAfter && num(cAfter.level) === 9);
    set("player.setlevel", lv ? "yes" : "no", `level: MAIN=${mainS ? mainS.level : "-"} (bat 7) C=${cAfter ? cAfter.level : "-"} (visit 9)`);
  }
  const scratchRun = Object.values(runs).find((r) => r.rec.scratch_made);
  if (MAIN || C) set("save", scratchRun ? "yes" : "no", scratchRun ? `scratch save made by ${scratchRun.id}` : "no scratch save appeared");
  if (LOAD) set("load", line(LOAD, (l) => l.parts[2] === "LOAD" && l.parts[3] === "start" && l.kv.via === "load") ? "yes" : "no", "LOAD harness started from OnPlayerLoadGame, or not");
  if (MAIN) {
    const st = Object.values(runs).some((r) => r.stacks.split("\n").some((l) => /dump/i.test(l) && /stack/i.test(l) && !/SKTR\|/.test(l)));
    set("dumppapyrusstacks", st ? "yes" : "no", st ? "stack-dump lines in Papyrus.0.log (dumpstacks.txt)" : "no stack-dump line in Papyrus.0.log");
    const pf = (MAIN.rec.profiling_files || []).length;
    set("benableprofiling", pf ? "yes" : "no", `${pf} file(s) under Logs\\Script\\Profiling; PROF lines ${/SKTR\|W08\|PROF\|started/.test(MAIN.papRaw) ? "present" : "absent"}`);
    set("scof", MAIN.rec.scof && MAIN.rec.scof.found ? "yes" : "no", MAIN.rec.scof && MAIN.rec.scof.found ? `file in ${MAIN.rec.scof.where}` : "no output file anywhere searched");
    set("bat-after-start", mainI && num(mainI.poststart) === 1 ? "yes" : "no", `poststart at the first harness read=${mainI ? mainI.poststart : "-"}`);
  }

  // time methods
  const time = {};
  for (const r of Object.values(runs)) {
    for (const l of r.user) {
      if (l.parts[1] !== "W08" || l.parts[2] !== "time") continue;
      const m = l.parts[3];
      if (l.parts[4] === "NOTRUN") { time[m] = time[m] || { works: "not run", why: l.raw, run: r.id }; continue; }
      if (m === "bed-script" && l.parts[4] === "activating") {
        // no result line after it: Activate opened a menu that waits for real input and the run was killed after DONE
        if (!r.user.some((x) => x.parts[2] === "time" && x.parts[3] === "bed-script" && x.kv.days_before !== undefined))
          time[m] = { works: "no", before: NaN, after: NaN, hours: NaN, requested: 0, gttimer: "na", run: r.id, why: "bed.Activate(player) did not return to the script (a menu waiting for input; see the bed-after-activate capture)" };
        continue;
      }
      if (l.kv.days_before === undefined) continue;
      const before = num(l.kv.days_before), after = num(l.kv.days_after), hours = num(l.kv.hours), req = num(l.kv.requested);
      let works;
      if (m === "console-timescale") {
        const ts = /timescale_read=([0-9.]+)/.exec(l.kv.note || "");
        works = ts && Number(ts[1]) >= 290 && hours >= 0.5 * req ? "yes" : "no";
      } else if (req > 0) works = hours >= 0.5 * req ? "yes" : "no";
      else works = hours >= 0.5 ? "yes" : "no";
      time[m] = { works, before, after, hours, requested: req, gttimer: l.kv.gttimer, run: r.id, why: l.raw };
    }
  }
  // console GameHour / GameDaysPassed from the MAIN bat when the C run has not measured them (no timer then)
  if (!time["console-gamehour"] && mainI && base) time["console-gamehour"] = { works: num(mainI.hour) >= 9.95 && num(base.hour) < 9.5 ? "yes" : "no", before: NaN, after: NaN, hours: NaN, requested: NaN, gttimer: "na", run: "W08-MAIN", why: `hour at first read ${mainI.hour}, base ${base.hour}` };
  if (!time["console-gamedays"] && mainI) time["console-gamedays"] = { works: num(mainI.dayspassed) >= 30 ? "yes" : "no", before: NaN, after: NaN, hours: NaN, requested: NaN, gttimer: "na", run: "W08-MAIN", why: `dayspassed at first read ${mainI.dayspassed}` };

  // wait-place ratios from the SkTr_FH12.Dump lines of the W runs
  const ratio = {};
  for (const r of [W1, W2].filter(Boolean)) {
    const fh = r.pap.filter((l) => l.parts[1] === "FH12");
    for (const tag of ["W1", "W2"]) {
      const b = fh.find((l) => l.parts[2] === `${tag}-before`), a = fh.find((l) => l.parts[2] === `${tag}-after`);
      if (!b || !a) continue;
      let dl = num(a.kv.local) - num(b.kv.local);
      if (dl < 0) dl += 24;
      const du = (num(a.kv.game_days) - num(b.kv.game_days)) * 24;
      ratio[tag] = { run: r.id, cell: b.kv.cell, dayLength: num(b.kv.dayLength), localHours: dl, universalHours: du, ratio: dl > 0 ? du / dl : NaN };
    }
  }
  return { runs, base, mainSettled: mainS, facts, time, ratio };
}
