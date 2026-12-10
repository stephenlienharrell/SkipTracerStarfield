// leaf-wp-005.2 (PC, on the evidence of wp005_runs.py; proven on fixtures in the cloud by prove-sessions-check.mjs):
// the named harness sessions ran and passed, and their Papyrus logs are their own.
// For each session id: runs.json has exit 0; the harness user log has "SKTR|H005|START session=<id>", a
// "SKTR|DONE|H005|" line with fail=0 and no "|FAIL" line; papyrus.log exists and holds this session's START line (so
// it is the log of this launch, not an older one). Text is compared case-insensitively (the Papyrus string table folds
// case, run 141.5).
//   --sessions a,b,c       the sessions (required)
//   --evidence <dir>       default tests/gates/WP-005/evidence
//   --expect <id>:<regex>  this session's papyrus.log must match (repeatable)
//   --absent <id>:<regex>  this session's papyrus.log must not match (repeatable; pair it with an --expect elsewhere)
//   --mode <id>:<MODE>     the START line must name this mode (repeatable)
// Prints SESSIONS OK <ids>.
import path from "node:path";
import { existsSync } from "node:fs";
import { readText, finish, fromRoot, REPO_ROOT } from "./lib.mjs";

const argv = process.argv.slice(2);
let ev = fromRoot("tests", "gates", "WP-005", "evidence"), ids = [];
const expects = [], absents = [], modes = {};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i], v = argv[i + 1];
  if (a === "--sessions") { ids = v.split(",").filter(Boolean); i++; }
  else if (a === "--evidence") { ev = path.resolve(REPO_ROOT, v); i++; }
  else if (a === "--expect" || a === "--absent") {
    const k = v.indexOf(":");
    (a === "--expect" ? expects : absents).push([v.slice(0, k), new RegExp(v.slice(k + 1), "i")]); i++;
  } else if (a === "--mode") { const [s, m] = v.split(":"); modes[s] = m; i++; }
  else { console.error("unknown argument " + a); process.exit(2); }
}
if (!ids.length) { console.error("usage: check-sessions.mjs --sessions a,b [--evidence dir] [--expect id:re] [--absent id:re] [--mode id:MODE]"); process.exit(2); }

const problems = [];
const runsFile = path.join(ev, "runs.json");
const runs = existsSync(runsFile) ? JSON.parse(readText(runsFile)).sessions || {} : null;
if (!runs) problems.push("no runs.json in " + ev);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const papyrus = {};
for (const id of ids) {
  const r = runs && runs[id];
  if (!r) { problems.push(`${id}: not in runs.json`); continue; }
  if (r.exit !== 0) problems.push(`${id}: exit ${r.exit}${r.error ? " (" + r.error + ")" : ""}`);
  const dir = path.join(ev, "sessions", id);
  const ul = path.join(dir, "SkTr_Harness005.user.log"), pl = path.join(dir, "papyrus.log");
  const user = existsSync(ul) ? readText(ul) : null;
  if (user === null) { problems.push(`${id}: no harness user log`); continue; }
  const start = new RegExp("SKTR\\|H005\\|START session=" + esc(id) + "\\b(?: mode=(\\S+))?", "i");
  const sm = user.match(start);
  if (!sm) problems.push(`${id}: no START line for this session in the user log`);
  else if (modes[id] && (sm[1] || "").toUpperCase() !== modes[id].toUpperCase()) problems.push(`${id}: mode ${sm[1]} (want ${modes[id]})`);
  const done = user.match(/SKTR\|DONE\|H005\|[^\r\n]*/i);
  if (!done) problems.push(`${id}: no DONE line`);
  else if (!/\bfail=0\b/.test(done[0])) problems.push(`${id}: ${done[0].trim()}`);
  for (const l of user.split(/\r?\n/)) if (/^(?:\[[^\]]*\]\s*)?SKTR\|H005\|[^|]+\|FAIL\b/i.test(l)) problems.push(`${id}: ${l.trim()}`);
  const pap = existsSync(pl) ? readText(pl) : null;
  if (pap === null) { problems.push(`${id}: no papyrus.log`); continue; }
  if (!start.test(pap)) problems.push(`${id}: papyrus.log has no START line of this session (an older log?)`);
  papyrus[id] = pap;
}
for (const [id, re] of expects) if (papyrus[id] !== undefined && !re.test(papyrus[id])) problems.push(`${id}: papyrus.log does not match /${re.source}/`);
for (const [id, re] of absents) if (papyrus[id] !== undefined && re.test(papyrus[id])) problems.push(`${id}: papyrus.log matches /${re.source}/ (want absent)`);
for (const [id] of [...expects, ...absents]) if (!ids.includes(id)) problems.push(`--expect/--absent names ${id}, which is not in --sessions`);
finish(problems, "SESSIONS OK " + ids.join(","));
