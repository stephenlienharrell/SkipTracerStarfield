#!/usr/bin/env node
// leaf-wp-021.2 (bor, evidence files): acceptance "30 minutes of stability" after the plugin is removed. From the
// session's harness user log (SKTR|H021|hold|BEGIN and the hb lines, each with t = seconds since the hold began by
// Utility.GetCurrentRealTime and gap = seconds since the last beat), its [hh:mm:ss] stamps, sktr_game.py's exit.txt and
// wp021_runs.py's live watch.json:
//   the hold ran (E_NO_HOLD) and is at least --min-seconds long (the acceptance's 30 minutes = 1800 s) (E_HOLD);
//   the last heartbeat's t reaches the hold (E_SHORT) and the stamps of the log span it, less two beats (E_WALL_SHORT);
//   no gap between beats above three beats, from the log's gap values (E_GAP) or the watch's arrival times (+10 s
//   poll slack) (E_GAP); the watch saw no hang (E_HANG);
//   the harness logged hold-complete PASS and DONE (E_DONE), and the game then quit by itself: outcome DONE_SELF; an
//   exit before DONE is a crash (E_CRASH), a kill at the timeout a hang (E_KILLED).
// --measured: the session is a complete stability measurement whatever its result: it ran (not skipped, not
//   NEVER_STARTED: E_NOT_RUN, E_EXIT) with a hold of at least --min-seconds configured (the hold line, or runs.json's
//   hold when the game died before the harness began it: E_HOLD), and either held stable or ended in a crash, a hang
//   or a gap the checks above name. Prints stable=yes|no per session, then STABILITY MEASURED <ids>. G-15's answer
//   (check-results.mjs --answer) carries the verdict; this gate only says the 30 minutes were measured.
// Usage: check-stability.mjs [--evidence DIR] --session ID[,ID] --min-seconds N [--measured] [--must-flag CODE,...]
// Prints STABLE? <id> ... per session, then STABILITY OK <ids> (or STABILITY MEASURED <ids>).
import path from "node:path";
import { parseArgs, finish, finishControl, EVIDENCE, REPO_ROOT } from "./lib.mjs";
import { loadSession, stability, checkOk } from "./evidence-lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--evidence", "--session", "--min-seconds", "--must-flag"]);
const evidence = flags["--evidence"] ? path.resolve(REPO_ROOT, flags["--evidence"]) : EVIDENCE;
const min = Number(flags["--min-seconds"]);
const ids = (flags["--session"] || "").split(",").filter(Boolean);
const findings = [], notes = [];
const add = (code, msg) => findings.push({ code, msg });
if (!ids.length || !(min > 0)) add("E_USAGE", "give --session and --min-seconds");

for (const sid of ids) {
  const s = loadSession(evidence, sid);
  if (!s || s.rec.skipped) { add("E_NOT_RUN", `${sid}: not run`); continue; }
  const st = stability(s);
  if (!s.log.hold) { add("E_NO_HOLD", `${sid}: no hold BEGIN line`); }
  else {
    if (st.hold < min) add("E_HOLD", `${sid}: hold ${st.hold} s is below ${min} s`);
    if (!st.beats || st.span < st.hold || st.span < min) add("E_SHORT", `${sid}: last heartbeat t=${st.span} s of ${st.hold} s`);
    if (st.wall < Math.min(st.hold, min) - 2 * st.every) add("E_WALL_SHORT", `${sid}: log stamps span ${st.wall} s`);
    if (st.maxGap > 3 * st.every) add("E_GAP", `${sid}: largest gap between beats ${st.maxGap} s (beat every ${st.every} s)`);
    if (st.watchGap !== null && st.watchGap > 3 * st.every + 10) add("E_GAP", `${sid}: largest gap between arrivals ${st.watchGap} s`);
  }
  if (st.hang) add("E_HANG", `${sid}: the watch flagged a hang (no heartbeat for ${s.watch.hang_gap_s} s)`);
  if (!s.log.done || !checkOk(s.log, "hold-complete")) add("E_DONE", `${sid}: no hold-complete PASS and DONE`);
  if (s.outcome === "CRASH") add("E_CRASH", `${sid}: the game ended before DONE (exit reason SELF)`);
  if (s.outcome === "HANG_KILLED" || s.outcome === "KILLED_AFTER_DONE") add("E_KILLED", `${sid}: ${s.outcome}`);
  if (s.outcome !== "DONE_SELF" && !["CRASH", "HANG_KILLED", "KILLED_AFTER_DONE"].includes(s.outcome)) add("E_EXIT", `${sid}: outcome ${s.outcome}`);
  notes.push(`STABLE? ${sid} seconds=${st.span} wall=${st.wall} beats=${st.beats} maxgap=${st.maxGap} outcome=${s.outcome}`);
}

if (flags["--measured"]) {
  const keep = new Set(["E_USAGE", "E_NOT_RUN"]);
  const real = findings.filter((f) => keep.has(f.code));
  for (const sid of ids) {
    const s = loadSession(evidence, sid);
    if (!s || s.rec.skipped) continue;
    if (s.outcome === "NEVER_STARTED" || s.outcome === "UNKNOWN") real.push({ code: "E_EXIT", msg: `${sid}: outcome ${s.outcome}` });
    const hold = s.log.hold ? s.log.hold.seconds : Number(s.rec.hold);
    if (!(hold >= min)) real.push({ code: "E_HOLD", msg: `${sid}: hold ${hold} s is below ${min} s` });
    notes.push(`MEASURED ${sid} stable=${stability(s).stable ? "yes" : "no"} outcome=${s.outcome}`);
  }
  findings.length = 0;
  findings.push(...real);
}

if (flags["--must-flag"]) finishControl(new Set(findings.map((f) => f.code)), flags["--must-flag"]);
else finish(findings.map((f) => `${f.code} ${f.msg}`), `STABILITY ${flags["--measured"] ? "MEASURED" : "OK"} ${ids.join(",")} min=${min}`, notes);
