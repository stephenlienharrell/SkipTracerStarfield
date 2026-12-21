#!/usr/bin/env node
// WP-013: the gate's answer from the session measurements (leaf-wp-013.2 C-answer).
// Question (G-12): can the director be event-driven, that is, do the crime-gold calls work as their signatures say and
// do the kill, load, grav jump, landing, dock and location events reach one quest-script wake entry, with no travel
// kind fed by one trigger alone, the timer fallback firing alone when the events are muted, the home-ship events
// surviving a change of home ship, and a Crimson Fleet kill priced once?
//   Yes      every part holds.
//   No       a core part fails: "fired" (one of gravjump, landing, dock, location change, load, kill never fired) or
//            "api" (the crime-gold round trip, the kill price or the mute fallback is wrong). The plan's fallback
//            applies: timer polling of crime gold, kill tracking by an SM Kill Actor node (MASTER-PLAN WP-013).
//   Partial  the core holds but another part fails (counts short, a single-source travel kind, a home-ship case,
//            no OnPlayerCrimeGold, the 24-hour timer, a fleet kill priced twice, ...): each failed part is listed with
//            its first problem, for the orchestrator (WP-026 review) to pick the branch.
// Usage: node tools/gates/wp-013/record-answer.mjs [--dir <sessions>] [--answer <file>] [--check]
//   default dir tests/gates/WP-013/evidence/sessions, answer tests/gates/WP-013/evidence/answer.json;
//   --check compares the computed answer with the --answer file instead of writing it.
// Prints ANSWER RECORDED <Yes|Partial|No> failed=<parts>.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { analyse } from "./session-lib.mjs";
import { runPart } from "./check-session.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };

export const CORE = ["fired", "api"];
export const OTHER = ["crime-event", "load", "ft", "wait", "timer24", "counts", "gravstates", "sources", "cases", "fleetkill"];

export function decide(res) {
  const failed = {};
  for (const part of [...CORE, ...OTHER]) {
    const { problems } = runPart(res, part);
    if (problems.length) failed[part] = problems[0];
  }
  const answer = CORE.some((p) => failed[p]) ? "No" : Object.keys(failed).length ? "Partial" : "Yes";
  return {
    format: "sktr-wp013-answer/1", answer, failed,
    singleSource: res.singleSource,
    fired: res.fired,
    kinds: Object.fromEntries(Object.values(res.kinds).sort((a, b) => a.kind.localeCompare(b.kind)).map((k) => [k.kind, { n: k.n, miss: k.miss, dup: k.dup, reasons: k.reasons }])),
    wait: res.wait,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(arg("--dir", path.join(REPO, "tests", "gates", "WP-013", "evidence", "sessions")));
  const file = path.resolve(arg("--answer", path.join(REPO, "tests", "gates", "WP-013", "evidence", "answer.json")));
  if (!fs.existsSync(dir)) { console.error(`FAIL no sessions folder ${dir}`); process.exit(2); }
  const ans = decide(analyse(dir));
  const text = JSON.stringify(ans, null, 1) + "\n";
  if (process.argv.includes("--check")) {
    const have = fs.existsSync(file) ? fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n") : "";
    if (have !== text) { console.error(`FAIL ${path.relative(REPO, file)} differs from the computed answer (${ans.answer})`); process.exit(1); }
  } else {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
  console.log(`ANSWER RECORDED ${ans.answer} failed=${Object.keys(ans.failed).join(",") || "none"}`);
}
