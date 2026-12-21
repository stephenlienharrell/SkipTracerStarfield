#!/usr/bin/env node
// WP-201 leaf-wp-201.2: decides the in-game lifecycle test from the harness user log (SkTr_Proto201_Harness.psc and
// SkTr_Proto201_Life.psc lines; parser and judges in session-lib.mjs). One mode per WP-201 acceptance clause:
//   --table    the behaviour table: every raw cycle (DONE cycles=<n>, 50) has its start, OnQuestInit, run, Stop(),
//              stopped0 and stopped1 lines, so each item's state after the stop and after the start is logged;
//              writes the table (markdown) to --out; prints BEHAVIOUR TABLE RECORDED cycles=<n> complete=<n>
//   --routine  the start routine (Start() checked, ResetState first, cleanup stage only, shutdown stage cancels and
//              unregisters, handlers guarded) passes every one of the <n> routine cycles; prints
//              START ROUTINE OK cycles=<n> failed=0 (else one line per failed cycle and exit 1)
//   --forced   the three forced failures (busy hunter, no navmesh point, ship None) each end in a clean skip with no
//              orphan quest, and a normal start works afterwards; prints FORCED FAILURES CLEAN cases=3 after=ok
//   --pair     the fallback (two identical quests in turn) as recorded facts; prints PAIR RECORDED cycles=<n> passed=<k>
//              (exit 0 whatever k is: it is the fallback's evidence, not a pass line)
// Common: --log <user log> (required), --out <file> (a copy of what is printed; --table writes the table there).
// Positive controls: --must-flag inverts a mode: exit 0 + "<MODE> CONTROL FLAGGED findings=<n>" only when the mode
// finds something. --mutate <drop-shutdown|handle-stale-ping|orphan-skip|drop-quick-after|start-before-stopped|fold-case>
// first changes the log in memory (one routine shutdown line removed; one ping handled after a stop; the busy skip left
// running; the quick block's "after" observations removed; one routine Start() logged after the full stop wait, so
// before the quest had stopped; every tag, phase and word value in another case), so the in-game log itself shows the
// checker can fail (leaf-wp-201.2 B9c). Case: the game folds equal string literals to one case (b22: the harness's
// "Quick" was logged as QUICK on 138 lines and as Quick on 20), so every tag, type, field name and word value is
// compared without case; --same-unmutated (with --mutate fold-case) runs the mode on the log and on the mutated log
// and prints "<MODE> SAME UNDER fold-case lines=<n>" only when both give the same result lines.
// --table also fails when the quick block's cycles (DONE quick=<n>) are not all complete, so a log the checker cannot
// read (the b22 case-folding miss: quick 0 cycles) is not a table.
import fs from "node:fs";
import path from "node:path";
import { parseLog, summary, table, judgeRaw } from "./session-lib.mjs";

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const has = (k) => argv.includes(k);
const out = [];
const say = (l) => { out.push(l); console.log(l); };
const save = (extra) => { const o = opt("--out"); if (o) fs.writeFileSync(path.resolve(o), (extra || out).join("\n") + "\n"); };

export function mutate(text, how) {
  const lines = text.split(/\r?\n/);
  if (how === "drop-shutdown") {
    const i = lines.findIndex((l) => /SKTR\|P201\|shutdown\|tag=Routine\b/i.test(l));
    if (i >= 0) lines.splice(i, 1);
  } else if (how === "handle-stale-ping") {
    const i = lines.findIndex((l) => /SKTR\|P201\|obs\|tag=Routine k=\d+ phase=stopped1\b/i.test(l));
    if (i >= 0) lines[i] = lines[i].replace(/\bpings=(\d+)/, (m, n) => `pings=${Number(n) + 1}`);
  } else if (how === "orphan-skip") {
    const i = lines.findIndex((l) => /SKTR\|P201\|obs\|tag=ForcedB k=1 phase=skip0\b/i.test(l));
    if (i >= 0) lines[i] = lines[i].replace(/\brunning=\w+/, "running=true").replace(/\bstopped=\w+/, "stopped=false");
  } else if (how === "drop-quick-after") {
    return lines.filter((l) => !/SKTR\|P201\|obs\|tag=Quick k=\d+ phase=after\b/i.test(l)).join("\n");
  } else if (how === "start-before-stopped") {
    const i = lines.findIndex((l) => /SKTR\|P201\|cyc\|tag=Routine k=2 phase=start\b/i.test(l));
    if (i >= 0) lines[i] = lines[i].replace(/\bwaitedstop=[\d.]+/, "waitedstop=10.000000");
  } else if (how === "fold-case") {
    // as the game does: one spelling per literal, here the other case of what was logged
    const flip = (v) => (v === v.toUpperCase() ? v.toLowerCase() : v.toUpperCase());
    return lines.map((l) => l.replace(/(SKTR\|P201\|)(\w+)(\|)/i, (m, a, t, b) => a + flip(t) + b)
      .replace(/\b(tag|phase|case|result|qresult|noted|ok|running|stopping|stopped|ready|scene|stopping_before|running_before|stopped_before|seen_ready|seen_scene|stage900done)=([A-Za-z]\w*)/g,
        (m, k, v) => `${k.toUpperCase()}=${flip(v)}`)).join("\n");
  } else throw new Error(`unknown --mutate ${how}`);
  return lines.join("\n");
}

function evaluate(text, mode) {
  const ev = parseLog(text);
  const fails = [], lines = [];
  if (!ev.start) fails.push("no START line");
  if (!ev.done) fails.push("no DONE line");
  if (ev.exhausted) fails.push("the harness ran out of Beacon stages (a ping was not sent)");
  const s = summary(ev);
  let okLine = "";
  if (mode === "TABLE") {
    const raw = judgeRaw(ev, s.cycles);
    for (const r of raw) if (!r.complete) fails.push(`raw cycle ${r.k} lacks ${r.missing.join(", ")}`);
    if (s.cycles < 50) fails.push(`DONE says cycles=${s.cycles}, WP-201 asks for 50`);
    if (ev.done && Number(ev.done.raw) !== s.cycles) fails.push(`DONE says raw=${ev.done.raw}, cycles=${s.cycles}`);
    const qn = ev.done ? Number(ev.done.quick) : 0, qc = s.quick.filter((q) => q.complete).length;
    if (qc !== qn) fails.push(`quick block: ${qc} of ${qn} cycles readable (DONE quick=${qn})`);
    if (!fails.length) {
      for (const l of table(s)) lines.push(l);
      okLine = `BEHAVIOUR TABLE RECORDED cycles=${s.cycles} complete=${s.rc.length} quick=${qc}`;
    }
  } else if (mode === "ROUTINE") {
    if (s.routine.length < 50) fails.push(`only ${s.routine.length} routine cycles`);
    if (ev.done && Number(ev.done.routine) !== s.cycles) fails.push(`DONE says routine=${ev.done.routine}, cycles=${s.cycles}`);
    for (const c of s.routine) if (c.reasons.length) fails.push(`routine cycle ${c.k}: ${c.reasons.join("; ")}`);
    okLine = `START ROUTINE OK cycles=${s.routine.length} failed=0`;
  } else if (mode === "FORCED") {
    for (const c of ["busy", "navmesh", "ship", "after"]) for (const r of s.forced[c]) fails.push(`${c}: ${r}`);
    okLine = "FORCED FAILURES CLEAN cases=3 after=ok";
  } else {
    for (const c of s.pair.cycles) lines.push(`PAIR ${c.tag} j=${c.j} ${c.reasons.length ? "not passed | " + c.reasons.join("; ") : "passed"}`);
    lines.push(`PAIR END stopped=${s.pair.ends}`);
    if (s.pair.cycles.length < 2) fails.push("fewer than 2 pair cycles");
    okLine = `PAIR RECORDED cycles=${s.pair.cycles.length} passed=${s.pairPassed}`;
  }
  return { fails, lines, okLine };
}

function main() {
  const logFile = opt("--log");
  if (!logFile) { console.error("FAIL: --log <user log>"); process.exit(2); }
  const original = fs.readFileSync(path.resolve(logFile), "utf8");
  const text = opt("--mutate") ? mutate(original, opt("--mutate")) : original;
  const mode = has("--table") ? "TABLE" : has("--routine") ? "ROUTINE" : has("--forced") ? "FORCED" : has("--pair") ? "PAIR" : null;
  if (!mode) { console.error("FAIL: one of --table --routine --forced --pair"); process.exit(2); }
  const { fails, lines, okLine } = evaluate(text, mode);
  if (has("--same-unmutated")) {
    if (!opt("--mutate")) { console.error("FAIL: --same-unmutated needs --mutate"); process.exit(2); }
    const base = evaluate(original, mode);
    const a = [...base.lines, ...base.fails, base.okLine].join("\n"), b = [...lines, ...fails, okLine].join("\n");
    if (a !== b) {
      const al = a.split("\n"), bl = b.split("\n");
      const k = al.findIndex((l, i) => l !== bl[i]);
      say(`FAIL the ${mode.toLowerCase()} result changes under ${opt("--mutate")}: line ${k + 1}: "${al[k]}" became "${bl[k]}"`);
      save(); process.exit(1);
    }
    say(`${mode} SAME UNDER ${opt("--mutate")} lines=${al_count(a)}`);
    return save();
  }
  for (const l of lines) say(l);
  if (has("--must-flag")) {
    if (!fails.length) { say(`FAIL control: the ${mode.toLowerCase()} check passes on this log`); save(); process.exit(1); }
    for (const f of fails.slice(0, 5)) say("finding: " + f);
    say(`${mode} CONTROL FLAGGED findings=${fails.length}`);
    return save();
  }
  if (fails.length) { for (const f of fails) say("FAIL " + f); save(); process.exit(1); }
  say(okLine);
  save();
}
const al_count = (t) => t.split("\n").length;
main();
