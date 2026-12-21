#!/usr/bin/env node
// WP-201 leaf-wp-201.2: the WP's yes/no answer and the behaviour table from the session log.
//   Yes      every routine cycle passes (50/50) and the three forced failures skip cleanly with a normal start after
//   Partial  the only routine findings concern the scene and no generated scene ever played: the routine holds for
//            the alias, the timer and the registration; scenes of repeatable quests come from the CK (WP-205 route)
//   No       anything else: fallback, two identical encounter quests used in turn (the pair block's result is recorded)
// Writes (no --check) or compares (--check):
//   --answer  tests/gates/WP-201/evidence/answer.json (answer, branch, counts, the failed routine cycles)
//   --doc     docs/parts/WP-201/gate-results.md: the lines between "<!-- WP201-TABLE-BEGIN -->" and
//             "<!-- WP201-TABLE-END -->" (the behaviour table) and between "<!-- WP201-ANSWER-BEGIN -->" and
//             "<!-- WP201-ANSWER-END -->" (the answer line)
// Prints ANSWER RECORDED <answer> routine=<k>/<n> forced=<clean|not clean> pair=<k>/<n> when both equal the
// recomputation (--check) or were written.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseLog, summary, table, answerOf, branchOf } from "./session-lib.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const logFile = path.resolve(REPO, opt("--log", "tests/gates/WP-201/evidence/session/SkTr_Harness201.user.log"));
const ansFile = path.resolve(REPO, opt("--answer", "tests/gates/WP-201/evidence/answer.json"));
const docFile = path.resolve(REPO, opt("--doc", "docs/parts/WP-201/gate-results.md"));
const check = argv.includes("--check");

if (!fs.existsSync(logFile)) { console.error(`FAIL no session log ${path.relative(REPO, logFile)}`); process.exit(1); }
const ev = parseLog(fs.readFileSync(logFile, "utf8"));
if (!ev.done) { console.error("FAIL the session log has no DONE line"); process.exit(1); }
const s = summary(ev);
const answer = answerOf(s);
const facts = {
  format: "sktr-wp201-answer/1", answer, branch: branchOf(answer, s),
  routine: { cycles: s.routine.length, passed: s.routinePassed, failed: s.routine.filter((c) => c.reasons.length).map((c) => ({ k: c.k, reasons: c.reasons })) },
  forced: Object.fromEntries(Object.entries(s.forced).map(([k, v]) => [k, v.length ? v : "clean"])),
  pair: { cycles: s.pair.cycles.length, passed: s.pairPassed, endsStopped: s.pair.ends },
  quick: { cycles: s.quick.length, refused: s.quick.filter((q) => q.category === "refused").length,
    setUp: s.quick.filter((q) => q.category === "set up").length, notSetUp: s.quick.filter((q) => q.category === "accepted, not set up").length },
  raw: { cycles: s.cycles, complete: s.rc.length },
  sceneEverPlayed: s.sceneEverPlayed,
  log: path.relative(REPO, logFile).split(path.sep).join("/"),
};
const text = JSON.stringify(facts, null, 1) + "\n";
const answerLine = `**Answer: ${answer}.** ${facts.branch[0].toUpperCase()}${facts.branch.slice(1)}. Routine ${s.routinePassed}/${s.routine.length} cycles passed; forced failures ${s.forcedOk ? "all clean" : "not all clean"}; pair ${s.pairPassed}/${s.pair.cycles.length}; Start() right after Stop(): refused ${facts.quick.refused}/${facts.quick.cycles}. (Recorded by tools/gates/wp-201/record-answer.mjs from ${facts.log}.)`;

function splice(doc, tag, lines) {
  const b = `<!-- WP201-${tag}-BEGIN -->`, e = `<!-- WP201-${tag}-END -->`;
  const i = doc.indexOf(b), j = doc.indexOf(e);
  if (i < 0 || j < i) throw new Error(`${path.relative(REPO, docFile)} has no ${b} ... ${e} section`);
  return doc.slice(0, i + b.length) + "\n" + lines.join("\n") + "\n" + doc.slice(j);
}

let doc;
try {
  doc = fs.readFileSync(docFile, "utf8").replace(/\r\n/g, "\n");
} catch (e) { console.error(`FAIL ${e.message}`); process.exit(1); }
let want;
try {
  want = splice(splice(doc, "TABLE", table(s)), "ANSWER", [answerLine]);
} catch (e) { console.error(`FAIL ${e.message}`); process.exit(1); }
if (check) {
  const fails = [];
  if (!fs.existsSync(ansFile) || fs.readFileSync(ansFile, "utf8").replace(/\r\n/g, "\n") !== text) fails.push(`${path.relative(REPO, ansFile)} is missing or differs from the evidence`);
  if (want !== doc) fails.push(`${path.relative(REPO, docFile)}: the table or answer section differs from the evidence`);
  if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
} else {
  fs.mkdirSync(path.dirname(ansFile), { recursive: true });
  fs.writeFileSync(ansFile, text);
  fs.writeFileSync(docFile, want);
}
console.log(`ANSWER RECORDED ${answer} routine=${s.routinePassed}/${s.routine.length} forced=${s.forcedOk ? "clean" : "not clean"} pair=${s.pairPassed}/${s.pair.cycles.length}`);
