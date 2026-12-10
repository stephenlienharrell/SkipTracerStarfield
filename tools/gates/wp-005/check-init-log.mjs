// WP-005 PC gate (leaf-wp-005.2), run on bor on the evidence logs; proven on fixtures in the cloud by
// prove-init-log-check.mjs (leaf-wp-005.1). One call = one scenario: the Papyrus logs of that scenario in order
// (for "quit to desktop and load" give the log from before the quit and the one after).
// Checks, across the given logs (each can be run alone with --only):
//  count:  every quest of the §2.10 table has exactly one "[Core] init <EditorID>" line (WP-005 acceptance, P-12, P-15),
//          no init line names any other quest, and no "[Core] version mismatch" / "forms missing" line appears;
//  order:  SkTr_Core's line comes first and the other ten follow in the §2.10 init order (only Core acts at start);
//  loads:  with --loads <n>: exactly n "[Core] version check when=load" lines in all, each with action=none;
//          with --per-log-loads <n>: exactly n such lines in EACH given log (one per load: five reloads = five logs).
// Log lines are read with or without the game's timestamp: retail Starfield writes "[hh:mm:ss] text" (PROVEN on bor,
// run 141.5); the older "[MM/DD/YYYY - hh:mm:ssPM] text" form is accepted too. Text is compared case-insensitively,
// because the Papyrus string table folds the case of equal strings (PROVEN: "SMOKE" logged as "Smoke", run 141.5).
// The quest list and order come from --quests <file> (default: tests/gates/WP-005/plan-2.10-snapshot.md).
// Usage: node check-init-log.mjs [--quests <file>] [--only count|order|loads] [--loads <n>] [--per-log-loads <n>] <log>...
import path from "node:path";
import { readText, readLines, finish, fromRoot, REPO_ROOT } from "./lib.mjs";

const argv = process.argv.slice(2);
let questsFile = fromRoot("tests", "gates", "WP-005", "plan-2.10-snapshot.md"), loads = null, perLog = null, only = null;
const logs = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--quests") questsFile = path.resolve(REPO_ROOT, argv[++i]);
  else if (argv[i] === "--loads") loads = Number(argv[++i]);
  else if (argv[i] === "--per-log-loads") perLog = Number(argv[++i]);
  else if (argv[i] === "--only") only = argv[++i];
  else logs.push(path.resolve(REPO_ROOT, argv[i]));
}
const USAGE = "usage: check-init-log.mjs [--quests <file>] [--only count|order|loads] [--loads <n>] [--per-log-loads <n>] <log>...";
if (!logs.length || (only && !["count", "order", "loads"].includes(only))) { console.error(USAGE); process.exit(2); }
if (only === "loads" && loads === null && perLog === null) { console.error("--only loads needs --loads or --per-log-loads"); process.exit(2); }
const run = (k) => !only || only === k;

const snap = readText(questsFile);
const table = [...snap.matchAll(/^\|\s*`(SkTr_[A-Za-z]+)`\s*\|/gm)].map((m) => m[1]);
const om = snap.match(/Init\(\)`? in this order:\s*([A-Za-z, ]+?),\s*retrying/);
const order = ["SkTr_Core", ...(om ? om[1].split(",").map((s) => "SkTr_" + s.trim()) : [])];
const problems = [];
if (table.length !== 11 || order.length !== 11) problems.push(`quest list has ${table.length} quests and order ${order.length} (want 11 each)`);
for (const q of table) if (!order.includes(q)) problems.push(`${q} is in the table but not in the init order`);
const lower = order.map((q) => q.toLowerCase());

export const TS_FORMS = [
  /^\[\d{1,2}:\d{2}:\d{2}\]\s?(.*)$/,
  /^\[\d{1,2}\/\d{1,2}\/\d{4} - \d{1,2}:\d{2}:\d{2}\s*(?:[AP]M)?\]\s?(.*)$/i,
];
const strip = (raw) => { for (const re of TS_FORMS) { const m = raw.match(re); if (m) return m[1]; } return raw; };

const inits = [], versionLoads = [], perLogLoads = [], fatal = [];
for (const f of logs) {
  let n = 0;
  for (const raw of readLines(f)) {
    const text = strip(raw).trim().toLowerCase();
    const im = text.match(/^\[core\] init (\S+)$/);
    if (im) inits.push(im[1]);
    if (/^\[core\] version check when=load\b/.test(text)) { versionLoads.push(text); n++; }
    if (/^\[core\] (version mismatch|forms missing|form missing)\b/.test(text)) fatal.push(text);
  }
  perLogLoads.push([path.basename(f), n]);
}
if (run("count")) {
  for (const q of lower) {
    const n = inits.filter((x) => x === q).length;
    if (n !== 1) problems.push(`${q}: ${n} init lines (want exactly 1)`);
  }
  for (const x of inits) if (!lower.includes(x)) problems.push(`init line for unknown quest ${x}`);
  for (const t of fatal) problems.push("Core stopped the systems: " + t);
}
if (run("order")) {
  const seq = inits.filter((x, i) => lower.includes(x) && inits.indexOf(x) === i);
  if (!seq.length) problems.push("no init lines");
  if (seq.join(",") !== lower.filter((q) => seq.includes(q)).join(",")) problems.push("init lines out of order: " + seq.join(" "));
}
if (run("loads")) {
  if (loads !== null && versionLoads.length !== loads) problems.push(`${versionLoads.length} load version checks (want ${loads})`);
  if (perLog !== null) for (const [f, n] of perLogLoads) if (n !== perLog) problems.push(`${f}: ${n} load version checks (want ${perLog})`);
  if (loads !== null || perLog !== null) for (const v of versionLoads) if (!/\baction=none$/.test(v)) problems.push("a load version check did something: " + v);
}
console.log(`logs=${logs.length} init lines=${inits.length} load checks=${versionLoads.length}${only ? " only=" + only : ""}`);
finish(problems, "INIT LOG OK");
