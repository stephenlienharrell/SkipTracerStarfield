#!/usr/bin/env node
// WP-201: writes the synthetic session logs the cloud gates run the checkers on (tests/gates/WP-201/fixtures/), by
// playing the harness's five blocks (SkTr_Proto201_Harness.psc) against a small model of the engine and printing the
// lines both scripts print, in the game's word case (true/false). SYNTHETIC: the real log comes from the bor session
// (leaf-wp-201.2). Deterministic: no clock, no randomness.
//   (no option)  write the fixtures;  --check  compare instead of writing (prints FIXTURES CURRENT n=<k>)
// Fixtures:
//   session-good.user.log         raw leaves the timer and the registration alive after Stop(), keeps variables,
//                                 clears the alias, stops the scene; the routine passes 50/50; the forced cases skip
//                                 cleanly; Start() right after Stop() is refused
//   session-routine-bad.user.log  as good, but routine cycle 17 has no shutdown stage and in cycle 33 a ping is handled
//                                 after the cleanup request (the routine gate must flag both)
//   session-orphan.user.log       as good, but the busy skip leaves EncB running (an orphan; the forced gate must flag)
//   session-noscene.user.log      as good, but no generated scene ever plays (the answer is Partial)
//   session-raw-short.user.log    as good, but the raw block stops after 49 cycles (the table gate must flag)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const OUT = path.join(REPO, "tests", "gates", "WP-201", "fixtures");

function simulate(opt = {}) {
  const M = { varsKept: true, timerSurvives: true, regSurvives: true, aliasCleared: true, sceneStops: true, quickRefused: true,
    sceneWorks: true, rawCycles: 50, cycles: 50, quickCycles: 20, pairCycles: 20, noShutdown: [], pingAfterCleanup: [], orphan: false, ...opt };
  const L = [];
  let sec = 0, refN = 0x900, ping = 0, token = 0, ctl = 0;
  const ts = () => { const s = sec++; return `[${String(11 + Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}]`; };
  const line = (t) => L.push(`${ts()} ${t}`);
  const ref = () => `[ObjectReference < (FF000${(refN++).toString(16).toUpperCase()})>]`;
  const B = (b) => (b ? "true" : "false");
  const F = (x) => x.toFixed(6);
  const mk = (tag, routine) => ({ tag, routine, run: 0, stamp: "", ready: false, ticks: 0, stale: 0, pings: 0, ignored: 0, result: "",
    inits: 0, startups: 0, shutdowns: 0, hold: "None", spot: "None", scene: false, running: false, stopped: true, regs: 0, timer: false });
  const Q = { Raw: mk("Raw", false), Routine: mk("Routine", true), Quick: mk("Quick", true), EncA: mk("EncA", true), EncB: mk("EncB", true) };
  const state = (q) => `run=${q.run} stamp=${q.stamp} ready=${B(q.ready)} ticks=${q.ticks} stale=${q.stale} pings=${q.pings} ignored=${q.ignored} hold=${q.hold} spot=${q.spot} scene=${B(q.scene)} running=${B(q.running)} stopping=false stopped=${B(q.stopped)} inits=${q.inits} startups=${q.startups} shutdowns=${q.shutdowns} result=${q.result}`;
  const tick = (q, secs) => { if (q.timer && (q.running || M.timerSurvives) && (q.running || !q.routine)) q.ticks += Math.round(secs * 4); };
  const pass = (secs) => { for (const q of Object.values(Q)) tick(q, secs); };
  const doPing = () => {
    ping++; ctl++;
    for (const q of Object.values(Q)) {
      if (!q.regs) continue;
      if (!q.routine) q.pings += q.regs;
      else if (q.running && q.ready) q.pings += 1; else q.ignored += 1;
    }
    pass(0.5);
    return 1;
  };
  const obs = (tag, k, phase, q, c, w) => line(`SKTR|P201|obs|tag=${tag} k=${k} phase=${phase} ctl=${c} waited=${F(w)} ${state(q)}`);
  let req = null, noted = null;
  const setRequest = (tag, k, hunter, ship, anchor) => {
    token++; req = { run: token, hunter, ship, anchor };
    line(`SKTR|P201|req|tag=${tag} k=${k} run=${token} hunter=${hunter} ship=${ship} anchor=${anchor}`);
  };
  const shutdown = (q, k) => {
    if (q.routine && !(q.tag === "Routine" && M.noShutdown.includes(k))) {
      q.ready = false; q.timer = false; q.regs = 0; q.scene = false; q.hold = "None"; q.spot = "None"; q.shutdowns++;
      line(`SKTR|P201|shutdown|tag=${q.tag} run=${q.run} shutdowns=${q.shutdowns}`);
    }
    q.running = false; q.stopped = true;
    if (!q.routine) { if (M.aliasCleared) q.hold = "None"; if (M.sceneStops) q.scene = false; if (!M.regSurvives) q.regs = 0; if (!M.timerSurvives) q.timer = false; }
  };
  const stopQ = (q, k) => shutdown(q, k);
  const startupRoutine = (q, other) => {
    q.running = true; q.stopped = false; q.startups++;
    if (!M.varsKept) Object.assign(q, { run: 0, stamp: "", ready: false, ticks: 0, pings: 0 });
    line(`SKTR|P201|init|tag=${q.tag} seen_run=${q.run} seen_stamp=${q.stamp} seen_ready=${B(q.ready)} seen_ticks=${q.ticks} seen_pings=${q.pings} seen_hold=${q.hold} inits=${++q.inits}`);
    line(`SKTR|P201|reset|tag=${q.tag} seen_run=${q.run} seen_stamp=${q.stamp} seen_ready=${B(q.ready)} seen_ticks=${q.ticks} seen_pings=${q.pings} seen_hold=${q.hold} seen_scene=${B(q.scene)} startups=${q.startups}`);
    Object.assign(q, { run: req.run, stamp: "", ready: false, ticks: 0, stale: 0, pings: 0, ignored: 0, result: "" });
    let why = null;
    if (req.hunter === "None") why = "hunter";
    else if (other && Q[other].running && Q[other].hold === req.hunter) why = "busy";
    else if (req.anchor === "None") why = "navmesh";
    else if (req.ship === "None") why = "ship";
    if (why) {
      q.result = why;
      line(`SKTR|P201|setup|tag=${q.tag} run=${q.run} result=${why} hold=None spot=None`);
      noted = { run: q.run, result: why };
      line(`SKTR|P201|cleanup|tag=${q.tag} run=${q.run}`);
      if (!(M.orphan && q.tag === "EncB")) shutdown(q, 0);
      return;
    }
    q.hold = req.hunter; q.spot = ref(); q.regs = 1; q.timer = true; q.scene = M.sceneWorks; q.stamp = "r" + q.run; q.result = "ok"; q.ready = true;
    line(`SKTR|P201|setup|tag=${q.tag} run=${q.run} result=ok hold=${q.hold} spot=${q.spot}`);
    noted = { run: q.run, result: "ok" };
  };
  const startRoutine = (tag, k, q, other, hunter, ship, anchor) => {
    setRequest(tag, k, hunter, ship, anchor);
    const ok = true;
    startupRoutine(q, other);
    line(`SKTR|P201|cyc|tag=${tag} k=${k} phase=start ok=${B(ok)} waitedstop=${F(0)} waitedready=${F(0.1)} stage900done=false noted=${B(noted && noted.run === req.run)} ${state(q)}`);
    return ok && noted.result === "ok";
  };
  const cleanupAsk = (q, k) => { q.ready = false; line(`SKTR|P201|cleanup|tag=${q.tag} run=${q.run}`); stopQ(q, k); };

  line("SkTr_Harness201 log opened (PC-64)");
  line("SKTR|H201|START when=start");
  line("SKTR|H201|ready|p3d=true waited=0.000000");
  const h1 = ref(), h2 = ref(), ship = "[Form < (0000003B)>]", anchor = "[Actor < (00000014)>]";
  // raw
  const R = Q.Raw;
  for (let k = 1; k <= M.rawCycles; k++) {
    R.running = true; R.stopped = false;
    if (!M.varsKept) Object.assign(R, { run: 0, stamp: "", ready: false, ticks: 0, pings: 0 });
    line(`SKTR|P201|init|tag=Raw seen_run=${R.run} seen_stamp=${R.stamp} seen_ready=${B(R.ready)} seen_ticks=${R.ticks} seen_pings=${R.pings} seen_hold=${R.hold} inits=${++R.inits}`);
    R.run++; R.stamp = "r" + R.run; R.hold = ref(); R.regs += 1; R.regs = Math.min(R.regs, 1); R.timer = true; R.scene = M.sceneWorks; R.result = "ok"; R.ready = true;
    line(`SKTR|P201|setup|tag=Raw run=${R.run} result=ok hold=${R.hold} spot=None`);
    line(`SKTR|P201|cyc|tag=Raw k=${k} phase=start ok=true waitedstop=0.000000 waitedready=${F(0.1)} stage900done=false noted=true ${state(R)}`);
    pass(1); obs("Raw", k, "run", R, doPing(), 0);
    stopQ(R, k); R.stopped = false;
    line(`SKTR|P201|cyc|tag=Raw k=${k} phase=stop ${state({ ...R, running: false })}`.replace("stopping=false", "stopping=true"));
    R.stopped = true;
    obs("Raw", k, "stopped0", R, 0, 0.3);
    pass(1); obs("Raw", k, "stopped1", R, doPing(), 0.3);
  }
  // routine
  const RT = Q.Routine;
  for (let k = 1; k <= M.cycles; k++) {
    startRoutine("Routine", k, RT, null, h1, ship, anchor);
    pass(1); obs("Routine", k, "run", RT, doPing(), 0);
    RT.ready = false;
    line(`SKTR|P201|cleanup|tag=Routine run=${RT.run}`);
    line(`SKTR|P201|cyc|tag=Routine k=${k} phase=cleanup waited=${F(0.1)} ${state(RT)}`);
    const keep = M.pingAfterCleanup.includes(k);
    if (keep) RT.ready = true; // the fault: the handler acts after the cleanup stage ran
    const c = doPing();
    RT.ready = false;
    obs("Routine", k, "stopping", RT, c, 0);
    stopQ(RT, k);
    obs("Routine", k, "stopped0", RT, 0, 0.4);
    pass(1); obs("Routine", k, "stopped1", RT, doPing(), 0.4);
  }
  // quick
  const QK = Q.Quick;
  startRoutine("Quick", 0, QK, null, h1, ship, anchor);
  for (let k = 1; k <= M.quickCycles; k++) {
    setRequest("Quick", k, h1, ship, anchor);
    stopQ(QK, k);
    const ok = !M.quickRefused;
    if (ok) startupRoutine(QK, null);
    line(`SKTR|P201|quick|tag=Quick k=${k} stopping_before=true running_before=false stopped_before=false ok=${B(ok)} noted=${noted && noted.run === req.run ? noted.result : "none"} ${state(QK)}`);
    pass(1); obs("Quick", k, "after", QK, 0, 0);
    if (!ok) startRoutine("Quick", k, QK, null, h1, ship, anchor);
  }
  cleanupAsk(QK, 0);
  obs("Quick", M.quickCycles + 1, "end", QK, 0, 0);
  // pair
  for (let j = 1; j <= M.pairCycles; j++) {
    const a = j % 2 === 1, cur = a ? Q.EncA : Q.EncB, prev = a ? Q.EncB : Q.EncA, tag = a ? "PairA" : "PairB";
    if (j > 1) cleanupAsk(prev, 0);
    startRoutine(tag, j, cur, a ? "EncB" : "EncA", a ? h1 : h2, ship, anchor);
    pass(1); obs(tag, j, "run", cur, doPing(), 0);
  }
  for (const q of [Q.EncA, Q.EncB]) if (q.running) cleanupAsk(q, 0);
  obs("PairA", M.pairCycles + 1, "end", Q.EncA, 0, 0.2);
  obs("PairB", M.pairCycles + 1, "end", Q.EncB, 0, 0.2);
  // forced
  const nr = () => (noted && noted.run === req.run ? noted.result : "none");
  startRoutine("ForcedA", 1, Q.EncA, "EncB", h1, ship, anchor);
  line(`SKTR|P201|forced|case=holder tag=EncA ok=true result=${nr()} qresult=${Q.EncA.result}`);
  startRoutine("ForcedB", 1, Q.EncB, "EncA", h1, ship, anchor);
  line(`SKTR|P201|forced|case=busy tag=EncB ok=true result=${nr()} qresult=${Q.EncB.result}`);
  obs("ForcedB", 1, "skip0", Q.EncB, 0, 0.2); pass(1); obs("ForcedB", 1, "skip1", Q.EncB, doPing(), 0.2);
  obs("ForcedA", 1, "holder", Q.EncA, doPing(), 0);
  cleanupAsk(Q.EncA, 0);
  for (const [c, k, s, an] of [["navmesh", 2, ship, "None"], ["ship", 3, "None", anchor]]) {
    startRoutine("ForcedA", k, Q.EncA, "EncB", h1, s, an);
    line(`SKTR|P201|forced|case=${c} tag=EncA ok=true result=${nr()} qresult=${Q.EncA.result}`);
    obs("ForcedA", k, "skip0", Q.EncA, 0, 0.2); pass(1); obs("ForcedA", k, "skip1", Q.EncA, doPing(), 0.2);
  }
  startRoutine("ForcedA", 4, Q.EncA, "EncB", h1, ship, anchor);
  line(`SKTR|P201|forced|case=after tag=EncA ok=true result=${nr()} qresult=${Q.EncA.result}`);
  pass(1); obs("ForcedA", 4, "run", Q.EncA, doPing(), 0);
  cleanupAsk(Q.EncA, 0);
  obs("ForcedA", 4, "stopped0", Q.EncA, 0, 0.3);
  line(`SKTR|DONE|H201|raw=${M.rawCycles} routine=${M.cycles} quick=${M.quickCycles} pair=${M.pairCycles} forced=4 pings=${ping} cycles=${M.cycles}`);
  return L.join("\n") + "\n";
}

export const FIXTURES = {
  "session-good.user.log": {},
  "session-routine-bad.user.log": { noShutdown: [17], pingAfterCleanup: [33] },
  "session-orphan.user.log": { orphan: true },
  "session-noscene.user.log": { sceneWorks: false },
  "session-raw-short.user.log": { rawCycles: 49 },
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const stale = [];
  fs.mkdirSync(OUT, { recursive: true });
  for (const [name, o] of Object.entries(FIXTURES)) {
    const text = simulate(o), f = path.join(OUT, name);
    if (check) { if (!fs.existsSync(f) || fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n") !== text) stale.push(name); }
    else fs.writeFileSync(f, text);
  }
  if (stale.length) { for (const s of stale) console.error("STALE " + s); process.exit(1); }
  console.log(check ? `FIXTURES CURRENT n=${Object.keys(FIXTURES).length}` : `FIXTURES WRITTEN n=${Object.keys(FIXTURES).length}`);
}
