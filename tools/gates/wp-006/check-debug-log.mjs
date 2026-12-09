// DRAFT PC gate for WP-006 (in-game leaf, run on bor on the Papyrus logs copied to tests/gates/WP-006/evidence/; proven on
// fixtures in the cloud by prove-debug-log-check.mjs, leaf-prep-b1.1:G12). One mode per WP-006 evidence clause:
//   verbs   [--skip a,b] <log>...   every verb of the cheat sheet wrote its "Log line" (debug mode 1, one run of each verb)
//   refused <log>...                debug mode 0: every SKTR line is SKTR|DBG|refused|verb=<v>, one per sheet verb, nothing else
//   mark --id <ID> <log>...         exactly one line that is exactly SKTR|MARK|<ID>
//   dump <log>...                   sktr_log.py diff-state reads two complete dumps (exit 0) and the last dump has every key
//                                   group of tests/gates/WP-006/dump-key-groups.json
//   cmd --stage <n> <log>...        the fallback ran stage n twice in a row: two SKTR|CMD|run|stage=<n>, each followed by the
//                                   code's verb line and then SKTR|CMD|ready
//   seq --name <s> --steps <k> <log>...   steps 1..k in order, then SKTR|SEQ|<s>|END, no FAIL
//   audit-control <log>...          an AUDIT line, SKTR|DBG|audit-control|ok, then an AUDIT line whose spawned_loaded is higher
// Prints "DEBUG LOG OK <mode>" on success.
import path from "node:path";
import { readLines, readText, fromRoot, finish, py, SKTR_LOG, REPO_ROOT } from "../wp-005/lib.mjs";
import { cells } from "../wp-005/records-lib.mjs";

const argv = process.argv.slice(2);
const mode = argv.shift();
const opts = {}, logs = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith("--")) opts[argv[i].slice(2)] = argv[++i];
  else logs.push(path.resolve(REPO_ROOT, argv[i]));
}
if (!mode || !logs.length) { console.error("usage: check-debug-log.mjs <mode> [options] <log>..."); process.exit(2); }

const TS = /^\[\d{1,2}\/\d{1,2}\/\d{4} - \d{1,2}:\d{2}:\d{2}\s*(?:[AP]M)?\]\s?(.*)$/i;
const all = [];
for (const f of logs) for (const raw of readLines(f)) { const m = raw.match(TS); if (m) all.push(m[1].trim()); }
const sktr = all.filter((t) => /^SKTR\|/i.test(t));

// cheat sheet tables
let section = "";
const verbs = new Map(), codes = new Map();
for (const line of readLines(fromRoot("docs", "parts", "WP-006", "console-cheatsheet.md"))) {
  const h = line.match(/^##\s+(.*)$/);
  if (h) { section = h[1]; continue; }
  const c = cells(line);
  if (!c || /^-+$/.test(c[0]) || /^(Verb|Code)$/.test(c[0])) continue;
  if (section === "Verbs" && c.length === 5) verbs.set(c[0], c[4]);
  if (section.startsWith("Codes") && c.length === 3) codes.set(Number(c[0]), c[2].split(/\s+/)[0]);
}
function templateRegex(cell) {
  const alts = [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  return alts.map((t) => new RegExp("^" + t.split(/(<[^>]+>)/).map((p) => {
    if (p === "<result>" || p === "<why>") return ".+";
    if (/^<[^>]+>$/.test(p)) return "[^|]+";
    return p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }).join("") + "$", "i"));
}
const verbLine = (v) => { const res = templateRegex(verbs.get(v) || ""); return (t) => res.some((r) => r.test(t)); };

const problems = [];
if (mode === "verbs") {
  const skip = new Set((opts.skip || "").split(",").filter(Boolean));
  for (const v of verbs.keys()) {
    if (skip.has(v)) continue;
    if (!sktr.some(verbLine(v))) problems.push(`no log line for verb ${v} (want ${verbs.get(v)})`);
  }
} else if (mode === "refused") {
  const seen = new Map();
  for (const t of sktr) {
    const m = t.match(/^SKTR\|DBG\|refused\|verb=([^|]+)$/i);
    if (!m) { problems.push("a line other than a refusal: " + t); continue; }
    seen.set(m[1], (seen.get(m[1]) || 0) + 1);
  }
  for (const v of verbs.keys()) if (seen.get(v) !== 1) problems.push(`verb ${v}: ${seen.get(v) || 0} refusal lines (want 1)`);
  for (const v of seen.keys()) if (!verbs.has(v)) problems.push(`refusal for a verb not in the sheet: ${v}`);
} else if (mode === "mark") {
  const want = "SKTR|MARK|" + opts.id;
  const marks = sktr.filter((t) => /^SKTR\|MARK\|/i.test(t));
  if (marks.filter((t) => t === want).length !== 1) problems.push(`want exactly one line "${want}", found: ${marks.join(" ; ") || "none"}`);
  for (const t of marks) if (t !== want && t.startsWith(want)) problems.push("mark line carries extra text: " + t);
} else if (mode === "dump") {
  const r = py([SKTR_LOG, "diff-state", ...logs.flatMap((l) => ["--log", l])]);
  if (r.code !== 0 || !/^DIFF a=\S+ b=\S+ /m.test(r.out)) problems.push("sktr_log.py diff-state failed: " + r.all.trim());
  const groups = JSON.parse(readText(fromRoot("tests", "gates", "WP-006", "dump-key-groups.json")));
  const s = py([SKTR_LOG, "state", ...logs.flatMap((l) => ["--log", l])]);
  const keys = s.out.split(/\r?\n/).filter((l) => l.includes("=")).map((l) => l.split("=")[0]);
  for (const [g, pres] of Object.entries(groups)) {
    if (g.startsWith("_")) continue;
    const has = (p) => keys.some((k) => k === p || k.startsWith(p.endsWith(".") ? p : p + "."));
    const ok = /\band\b/.test(g) && pres.length > 1 ? pres.every(has) : pres.some(has);
    if (!ok) problems.push(`last dump lacks key group "${g}"`);
  }
} else if (mode === "cmd") {
  const stage = Number(opts.stage);
  const verb = codes.get(stage / 10);
  if (!verb) problems.push(`stage ${stage} is not a code x 10 in the sheet`);
  else {
    const runs = [];
    sktr.forEach((t, i) => { if (t === `SKTR|CMD|run|stage=${stage}`) runs.push(i); });
    if (runs.length !== 2) problems.push(`${runs.length} runs of stage ${stage} (want 2)`);
    runs.forEach((start, k) => {
      const end = k + 1 < runs.length ? runs[k + 1] : sktr.length;
      const seg = sktr.slice(start + 1, end);
      const vi = seg.findIndex(verbLine(verb));
      const ri = seg.findIndex((t) => t === "SKTR|CMD|ready");
      if (vi < 0) problems.push(`run ${k + 1} of stage ${stage} wrote no ${verb} line`);
      if (ri < 0 || ri < vi) problems.push(`run ${k + 1} of stage ${stage} has no SKTR|CMD|ready after its verb line`);
    });
  }
} else if (mode === "seq") {
  const name = opts.name, steps = Number(opts.steps);
  const mine = sktr.filter((t) => t.startsWith(`SKTR|SEQ|${name}|`));
  const want = [...Array(steps).keys()].map((i) => `SKTR|SEQ|${name}|step=${i + 1}`).concat([`SKTR|SEQ|${name}|END`]);
  if (mine.join("\n") !== want.join("\n")) problems.push(`sequence ${name}: got ${mine.length} lines, want steps 1..${steps} then END` + (mine.find((t) => /\|FAIL\|/.test(t)) ? " (has FAIL)" : ""));
} else if (mode === "audit-control") {
  const n = (t) => Number((t.match(/spawned_loaded=(\d+)/) || [])[1]);
  const ci = sktr.findIndex((t) => /^SKTR\|DBG\|audit-control\|ok\b/.test(t));
  const before = sktr.slice(0, Math.max(ci, 0)).filter((t) => /^SKTR\|AUDIT\|/.test(t)).pop();
  const after = sktr.slice(ci + 1).find((t) => /^SKTR\|AUDIT\|/.test(t));
  if (ci < 0 || !before || !after) problems.push("want AUDIT, audit-control ok, AUDIT");
  else if (!(n(after) > n(before))) problems.push(`spawned_loaded did not rise: ${n(before)} -> ${n(after)}`);
} else { console.error("unknown mode " + mode); process.exit(2); }

console.log(`mode=${mode} logs=${logs.length} sktr lines=${sktr.length}`);
finish(problems, "DEBUG LOG OK " + mode);
