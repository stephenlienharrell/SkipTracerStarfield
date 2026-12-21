// WP-201: the parser of the harness user log (SkTr_Proto201_Harness.psc and SkTr_Proto201_Life.psc lines) and the
// judges shared by check-session.mjs, record-answer.mjs and make-fixtures.mjs.
//
// Words are compared without case: the game prints Papyrus Bools as true/false and folds equal string literals to one
// case (handbook b10/b13: "init" logged as "Init", same=Yes; b22: the tag "Quick" logged as QUICK on 138 lines and as
// Quick on 20, which broke the quick block's lookups). So line types, field names, tags (also in the index keys),
// phases and word values are all compared lower-cased. A value that is empty in the game ("stamp=" before a run) is
// missing here and reads as "".

export const STOP_TIMEOUT = 10.0; // the harness StopTimeout property (proto201.yaml)

const kvOf = (s) => Object.fromEntries([...s.matchAll(/(\w+)=((?:\[[^\]]*\])|\S+)/g)].map((m) => [m[1].toLowerCase(), m[2]]));
export const low = (v) => (typeof v === "string" ? v.toLowerCase() : "");
export const yes = (v) => low(v) === "true";
export const isNone = (v) => v === undefined || low(v) === "none" || v === "";
export const num = (v) => (v === undefined || v === "" ? NaN : Number(v));

/** Ordered events plus indexes. Segments: each "cyc phase=start" or "quick" line opens one; the quest-side opening
 *  lines (req, init, reset, setup) logged before it belong to it, the other quest-side lines (cleanup, shutdown, stale)
 *  after it belong to it until the next segment opens. */
export function parseLog(text) {
  const ev = { start: false, ready: null, done: null, events: [], segments: [], obs: {}, cyc: {}, forced: {}, quick: {}, exhausted: false };
  let pending = [], cur = null;
  for (const raw of text.split(/\r?\n/)) {
    if (/SKTR\|H201\|START\b/i.test(raw)) ev.start = true;
    const r = /SKTR\|H201\|ready\|(.*)$/i.exec(raw);
    if (r) ev.ready = kvOf(r[1]);
    const d = /SKTR\|DONE\|H201\|(.*)$/i.exec(raw);
    if (d) ev.done = kvOf(d[1]);
    const m = /SKTR\|P201\|(\w+)\|(.*)$/i.exec(raw);
    if (!m) continue;
    const type = low(m[1]), kv = kvOf(m[2]);
    const e = { type, kv };
    ev.events.push(e);
    if (type === "ping") { ev.exhausted = true; continue; }
    if (["req", "init", "reset", "setup"].includes(type)) { pending.push(e); continue; }
    if ((type === "cyc" && low(kv.phase) === "start") || type === "quick") {
      cur = { key: `${kv.tag}#${kv.k}`, tag: kv.tag, k: Number(kv.k), type, open: kv, opening: pending, after: [] };
      pending = [];
      ev.segments.push(cur);
      if (type === "quick") ev.quick[kv.k] = { line: kv, seg: cur };
      else ev.cyc[low(`${kv.tag}#${kv.k}#start`)] = kv;
      continue;
    }
    if (type === "cyc") { ev.cyc[low(`${kv.tag}#${kv.k}#${low(kv.phase)}`)] = kv; continue; }
    if (type === "obs") { ev.obs[low(`${kv.tag}#${kv.k}#${low(kv.phase)}`)] = kv; continue; }
    if (type === "forced") { ev.forced[low(kv.case)] = kv; continue; }
    if (cur) cur.after.push(e);
  }
  return ev;
}

/** The segments of one tag and k (the quick block may have a quick segment and a recovery start). */
export const segs = (ev, tag, k) => ev.segments.filter((s) => low(s.tag) === low(tag) && s.k === k);
const firstSeg = (ev, tag, k, type = "cyc") => segs(ev, tag, k).find((s) => s.type === type);
const reqOf = (seg) => (seg ? [...seg.opening].reverse().find((e) => e.type === "req") : null);

// ------------------------------------------------------------------ raw block: what Stop() leaves behind

export function judgeRaw(ev, cycles) {
  const rows = [];
  for (let k = 1; k <= cycles; k++) {
    const seg = firstSeg(ev, "Raw", k);
    const init = seg ? seg.opening.find((e) => e.type === "init" && low(e.kv.tag) === "raw") : null;
    const start = ev.cyc[low(`Raw#${k}#start`)], stop = ev.cyc[low(`Raw#${k}#stop`)];
    const run = ev.obs[low(`Raw#${k}#run`)], s0 = ev.obs[low(`Raw#${k}#stopped0`)], s1 = ev.obs[low(`Raw#${k}#stopped1`)];
    const missing = [["start", start], ["init", init], ["run", run], ["stop", stop], ["stopped0", s0], ["stopped1", s1]].filter(([, v]) => !v).map(([n]) => n);
    const row = { k, complete: missing.length === 0, missing };
    if (row.complete) {
      const prev = rows[k - 2];
      row.startOk = yes(start.ok);
      row.initNoted = yes(start.noted);
      row.seenRun = num(init.kv.seen_run);
      row.vars = k === 1 ? "first" : row.seenRun === 0 ? "wiped" : prev && prev.run !== undefined && row.seenRun === prev.run ? "kept" : "other";
      row.aliasAtInit = k === 1 ? "first" : isNone(init.kv.seen_hold) ? "empty" : "kept";
      row.run = num(run.run);
      row.running = yes(run.running);
      row.ticking = num(run.ticks) > num(start.ticks) || (num(run.ticks) > 0 && num(start.ticks) === 0);
      row.scenePlaying = yes(run.scene);
      row.deliveries = num(run.ctl) === 1 ? num(run.pings) - num(start.pings) : null;
      row.stopImmediate = yes(stop.stopped) ? "stopped" : yes(stop.stopping) ? "stopping" : yes(stop.running) ? "running" : "other";
      row.stoppedIn = yes(s0.stopped) ? num(s0.waited) : null;
      row.aliasAfterStop = isNone(s0.hold) ? "cleared" : "kept";
      row.sceneAfterStop = yes(s0.scene);
      row.timerAfterStop = num(s1.ticks) > num(s0.ticks);
      row.regAfterStop = num(s1.ctl) === 1 ? num(s1.pings) > num(s0.pings) : null;
    }
    rows.push(row);
  }
  return rows;
}

// ------------------------------------------------------------------ the start routine

/** One routine cycle (start, run, the watchdog's cleanup request, stopped) -> reasons it does not pass ([] = pass).
 *  A reason that only concerns the scene starts with "scene:". */
export function judgeRoutineCycle(ev, tag, k, questTag, { stopPhases = true } = {}) {
  const r = [];
  const seg = firstSeg(ev, tag, k);
  const start = ev.cyc[low(`${tag}#${k}#start`)];
  const req = reqOf(seg);
  if (!seg || !start) return ["no start line"];
  if (!req) r.push("no req line before the start");
  const token = req ? num(req.kv.run) : NaN;
  if (!yes(start.ok)) r.push(`Start() returned ${start.ok}`);
  if (!yes(start.noted)) r.push("the quest did not report its setup before StartTimeout");
  // b22: Start() right after Stop() is accepted while the quest is still stopping, and 5 of 20 such starts were not set
  // up for the new request, so the routine must see IsStopped() before it calls Start() (the director waits at most
  // StopTimeout; a wait that ran out means it started a quest that had not stopped)
  if (num(start.waitedstop) >= STOP_TIMEOUT) r.push(`Start() before the quest had stopped (waited ${start.waitedstop} s)`);
  if (low(start.result) !== "ok") r.push(`setup result ${start.result || "(empty)"}`);
  if (num(start.run) !== token) r.push(`run token ${start.run} is not the request's ${token}`);
  const own = seg.opening.filter((e) => low(e.kv.tag) === low(questTag));
  const ri = own.findIndex((e) => e.type === "reset"), si = own.findIndex((e) => e.type === "setup" && num(e.kv.run) === token);
  if (ri < 0) r.push("no ResetState line");
  if (si < 0) r.push("no setup line for this run");
  else if (ri > si) r.push("ResetState did not come first");
  const run = ev.obs[low(`${tag}#${k}#run`)];
  if (!run) r.push("no run observation");
  else {
    if (!yes(run.running) || !yes(run.ready)) r.push(`not running and set up (running=${run.running} ready=${run.ready})`);
    if (num(run.run) !== token) r.push(`run token changed to ${run.run}`);
    if (!(num(run.ticks) > 0)) r.push("the timer did not tick");
    if (num(run.stale) !== 0) r.push(`stale events during the run: ${run.stale}`);
    if (!yes(run.scene)) r.push("scene: the scene is not playing");
    if (isNone(run.hold) || (req && run.hold !== req.kv.hunter)) r.push(`alias Hold holds ${run.hold}, not the hunter`);
    if (isNone(run.spot)) r.push("alias Spot is empty");
    if (num(run.ctl) !== 1) r.push(`the control did not see the ping (ctl=${run.ctl})`);
    else if (num(run.pings) - num(start.pings) !== 1) r.push(`one ping was handled ${num(run.pings) - num(start.pings)} times`);
  }
  if (!stopPhases) return r;
  const stopping = ev.obs[low(`${tag}#${k}#stopping`)], s0 = ev.obs[low(`${tag}#${k}#stopped0`)], s1 = ev.obs[low(`${tag}#${k}#stopped1`)];
  if (!stopping || !s0 || !s1) { r.push("missing a stop observation"); return r; }
  if (run && num(stopping.pings) !== num(run.pings)) r.push("a ping was handled after the cleanup request");
  if (!yes(s0.stopped)) r.push(`not stopped within ${STOP_TIMEOUT} s`);
  if (!seg.after.some((e) => e.type === "shutdown" && low(e.kv.tag) === low(questTag))) r.push("no shutdown line (RunOnStop stage)");
  if (!isNone(s0.hold) || !isNone(s0.spot)) r.push("an alias is still filled after the stop");
  if (yes(s0.scene)) r.push("scene: still playing after the stop");
  if (num(s1.ctl) !== 1) r.push(`the control did not see the ping after the stop (ctl=${s1.ctl})`);
  else if (num(s1.pings) !== num(s0.pings)) r.push("a ping was handled after the stop");
  if (num(s1.ticks) !== num(s0.ticks)) r.push("the timer ticked after the stop");
  return r;
}

export function judgeRoutine(ev, tag, questTag, cycles) {
  const out = [];
  for (let k = 1; k <= cycles; k++) out.push({ k, reasons: judgeRoutineCycle(ev, tag, k, questTag) });
  return out;
}

// ------------------------------------------------------------------ quick, pair, forced

export function judgeQuick(ev, cycles) {
  const rows = [];
  for (let k = 1; k <= cycles; k++) {
    const q = ev.quick[k];
    if (!q) { rows.push({ k, complete: false }); continue; }
    const req = reqOf(q.seg);
    const after = ev.obs[low(`Quick#${k}#after`)];
    const token = req ? num(req.kv.run) : NaN;
    const setUp = after && yes(after.running) && yes(after.ready) && num(after.run) === token;
    rows.push({ k, complete: !!after, ok: yes(q.line.ok), stoppingBefore: yes(q.line.stopping_before),
      stoppedBefore: yes(q.line.stopped_before), category: !yes(q.line.ok) ? "refused" : setUp ? "set up" : "accepted, not set up" });
  }
  return rows;
}

export function judgePair(ev, cycles) {
  const out = [];
  for (let j = 1; j <= cycles; j++) {
    const tag = j % 2 ? "PairA" : "PairB";
    out.push({ j, tag, reasons: judgeRoutineCycle(ev, tag, j, j % 2 ? "EncA" : "EncB", { stopPhases: false }) });
  }
  const endA = ev.obs[low(`PairA#${cycles + 1}#end`)], endB = ev.obs[low(`PairB#${cycles + 1}#end`)];
  const ends = [endA, endB].every((e) => e && yes(e.stopped) && isNone(e.hold) && isNone(e.spot));
  return { cycles: out, ends };
}

const CASES = [["busy", "ForcedB", 1, "EncB"], ["navmesh", "ForcedA", 2, "EncA"], ["ship", "ForcedA", 3, "EncA"]];

export function judgeForced(ev) {
  const res = {};
  for (const [c, tag, k, questTag] of CASES) {
    const r = [];
    const fl = ev.forced[c];
    if (!fl) r.push("no forced line");
    else if (low(fl.result) !== c) r.push(`the quest reported ${fl.result}, not ${c}`);
    const seg = firstSeg(ev, tag, k);
    const own = seg ? seg.opening.concat(seg.after).filter((e) => low(e.kv.tag) === low(questTag)) : [];
    if (!own.some((e) => e.type === "setup" && low(e.kv.result) === c)) r.push(`no setup line with result=${c}`);
    if (own.some((e) => e.type === "setup" && low(e.kv.result) === "ok")) r.push("the skipped quest also set itself up");
    const s0 = ev.obs[low(`${tag}#${k}#skip0`)], s1 = ev.obs[low(`${tag}#${k}#skip1`)];
    if (!s0 || !s1) r.push("missing a skip observation");
    else {
      if (!yes(s0.stopped) || yes(s0.running)) r.push(`orphan: the skipped quest did not stop (running=${s0.running} stopped=${s0.stopped})`);
      if (!isNone(s0.hold) || !isNone(s0.spot)) r.push("an alias is filled after the skip");
      if (yes(s0.scene)) r.push("the scene plays after the skip");
      if (num(s1.ctl) !== 1) r.push(`the control did not see the ping (ctl=${s1.ctl})`);
      else if (num(s1.pings) !== num(s0.pings)) r.push("the skipped quest handled a ping");
      if (num(s1.ticks) !== num(s0.ticks)) r.push("the skipped quest's timer ticked");
    }
    if (c === "busy") {
      const h = ev.obs[low("ForcedA#1#holder")];
      if (!h || !yes(h.running) || !yes(h.ready) || isNone(h.hold)) r.push("the holder (EncA) was disturbed by the skipped start");
    }
    res[c] = r;
  }
  const after = [];
  const fa = ev.forced.after;
  if (!fa || !yes(fa.ok) || low(fa.result) !== "ok") after.push(`the normal start after the skips: ok=${fa && fa.ok} result=${fa && fa.result}`);
  const run = ev.obs[low("ForcedA#4#run")], s0 = ev.obs[low("ForcedA#4#stopped0")];
  if (!run || !yes(run.running) || !yes(run.ready)) after.push("not running and set up after the normal start");
  if (!s0 || !yes(s0.stopped)) after.push("not stopped after its cleanup");
  res.after = after;
  return res;
}

// ------------------------------------------------------------------ the behaviour table and the answer

const frac = (n, d) => `${n}/${d}`;
const count = (rows, f) => rows.filter(f).length;

export function summary(ev) {
  const cycles = ev.done ? num(ev.done.cycles) : 50;
  const raw = judgeRaw(ev, cycles);
  const routine = judgeRoutine(ev, "Routine", "Routine", cycles);
  const quick = judgeQuick(ev, ev.done ? num(ev.done.quick) : 20);
  const pair = judgePair(ev, ev.done ? num(ev.done.pair) : 20);
  const forced = judgeForced(ev);
  const rc = raw.filter((r) => r.complete);
  const after = rc.filter((r) => r.k > 1);
  const routinePassed = routine.filter((c) => !c.reasons.length).length;
  const sceneOnly = routine.every((c) => c.reasons.every((x) => x.startsWith("scene:")));
  const sceneEverPlayed = rc.some((r) => r.scenePlaying) || ev.events.some((e) => e.type === "obs" && yes(e.kv.scene));
  const forcedOk = ["busy", "navmesh", "ship", "after"].every((c) => forced[c].length === 0);
  const pairPassed = pair.cycles.filter((c) => !c.reasons.length).length;
  return { cycles, raw, rc, after, routine, routinePassed, sceneOnly, sceneEverPlayed, quick, pair, pairPassed, forced, forcedOk };
}

export function answerOf(s) {
  if (s.routinePassed === s.cycles && s.routine.length === s.cycles && s.forcedOk) return "Yes";
  if (s.sceneOnly && !s.sceneEverPlayed && s.forcedOk) return "Partial";
  return "No";
}

export function branchOf(answer, s) {
  if (answer === "Yes") return "one quest per encounter type, restarted through the start routine (F-30 lifecycle rules); no pair needed";
  if (answer === "Partial") return "the routine holds for the alias, the timer and the registration; the generated timer scene never played, so scenes of repeatable quests come from the CK (WP-205 route) until a generated scene is shown to play";
  return `fallback: two identical encounter quests used in turn (MASTER-PLAN WP-201; pair block passed ${s.pairPassed}/${s.pair.cycles.length})`;
}

export function table(s) {
  const n = s.rc.length, a = s.after.length;
  const delivered = s.rc.filter((r) => r.deliveries !== null);
  const regKnown = s.rc.filter((r) => r.regAfterStop !== null);
  const waits = s.rc.filter((r) => r.stoppedIn !== null).map((r) => r.stoppedIn);
  const maxWait = waits.length ? Math.max(...waits).toFixed(1) : "n/a";
  const qc = s.quick.filter((q) => q.complete);
  const rp = s.routine;
  const has = (txt) => rp.filter((c) => c.reasons.some((x) => x.includes(txt))).length;
  return [
    `| Item | After a plain Stop() (raw, ${n} cycles) | At the next Start() (raw, ${a} restarts) | With the start routine (${rp.length} cycles, ${s.routinePassed} passed) |`,
    "|---|---|---|---|",
    `| Quest state | right after Stop(): stopping ${count(s.rc, (r) => r.stopImmediate === "stopping")}, stopped ${count(s.rc, (r) => r.stopImmediate === "stopped")}, still running ${count(s.rc, (r) => r.stopImmediate === "running")}; stopped within ${STOP_TIMEOUT} s: ${frac(waits.length, n)} (longest ${maxWait} s) | Start() true: ${frac(count(s.rc, (r) => r.startOk), n)}; OnQuestInit ran: ${frac(count(s.rc, (r) => r.initNoted), n)}; running: ${frac(count(s.rc, (r) => r.running), n)} | not stopped in time: ${has("not stopped within")}; no shutdown stage: ${has("no shutdown line")} |`,
    `| Script variables | (not read until the next start) | previous run's values seen in OnQuestInit: kept ${frac(count(s.after, (r) => r.vars === "kept"), a)}, wiped ${frac(count(s.after, (r) => r.vars === "wiped"), a)}, other ${count(s.after, (r) => r.vars === "other")} | ResetState first: missing or late ${has("ResetState")}; token mismatches ${has("run token")} |`,
    `| Timer (StartTimer, re-armed in OnTimer) | still ticking after the stop: ${frac(count(s.rc, (r) => r.timerAfterStop), n)} | ticking after the start: ${frac(count(s.rc, (r) => r.ticking), n)} | ticked after the stop: ${has("timer ticked after")}; did not tick: ${has("did not tick")}; stale events during a run: ${has("stale events")} |`,
    `| Remote registration (Beacon.OnStageSet) | a ping is still handled after the stop: ${frac(count(regKnown, (r) => r.regAfterStop), regKnown.length)} (pings the control saw) | handled per ping after the restart: once ${count(delivered, (r) => r.deliveries === 1)}, twice or more ${count(delivered, (r) => r.deliveries >= 2)}, never ${count(delivered, (r) => r.deliveries === 0)} (of ${delivered.length}) | handled after the cleanup request or the stop: ${has("handled after")}; not once per ping: ${has("one ping was handled")} |`,
    `| Reference alias | still filled after the stop: ${frac(count(s.rc, (r) => r.aliasAfterStop === "kept"), n)} | still filled when OnQuestInit ran: ${frac(count(s.after, (r) => r.aliasAtInit === "kept"), a)} | filled after the stop: ${has("still filled")}; wrong or empty in a run: ${has("alias Hold") + has("alias Spot")} |`,
    `| Scene (one actor, one timer action, 3600 s) | still playing after the stop: ${frac(count(s.rc, (r) => r.sceneAfterStop), n)} | playing after the start: ${frac(count(s.rc, (r) => r.scenePlaying), n)} | not playing in a run: ${has("scene is not playing")}; playing after the stop: ${has("scene: still playing")} |`,
    `| Start() right after Stop() (quick, ${qc.length} cycles) | IsStopping right after Stop(): ${frac(count(qc, (q) => q.stoppingBefore), qc.length)}; already stopped: ${frac(count(qc, (q) => q.stoppedBefore), qc.length)} | refused (false): ${count(qc, (q) => q.category === "refused")}; accepted and set up: ${count(qc, (q) => q.category === "set up")}; accepted but not set up for the new request: ${count(qc, (q) => q.category === "accepted, not set up")} | the routine waits for IsStopped() before Start() |`,
  ];
}
