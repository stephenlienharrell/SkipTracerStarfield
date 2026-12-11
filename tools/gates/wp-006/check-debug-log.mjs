// PC gate for WP-006 (leaf-wp-006.2, run on bor on the Papyrus logs copied to tests/gates/WP-006/evidence/; proven on
// fixtures in the cloud by prove-debug-log-check.mjs, leaf-wp-006.1). One mode per WP-006 evidence clause.
// Timestamps: the retail game writes "[hh:mm:ss] text" (WP-005 evidence, PROVEN); the older "[mm/dd/yyyy - hh:mm:ss AM]"
// form is accepted too. Papyrus does not keep the case of a string it has seen before in another case (WP-005 evidence:
// Mode "FIRST" logged as "First"), so every comparison here ignores case.
//   verbs   [--skip a,b] <log>...   every verb of the cheat sheet wrote its "Log line" (debug mode 1, one run of each verb)
//   refused <log>...                debug mode 0: every SKTR line is SKTR|DBG|refused|verb=<v>, one per sheet verb, nothing else
//   mark --id <ID> <log>...         exactly one line that is exactly SKTR|MARK|<ID>
//   dump <log>...                   sktr_log.py diff-state reads two complete dumps (exit 0) and the last dump has every key
//                                   group of tests/gates/WP-006/dump-key-groups.json
//   cmd --stage <n> [--within <s>] <log>...   the fallback ran stage n twice in a row: two SKTR|CMD|run|stage=<n>, each
//                                   followed by the code's verb line and then exactly one SKTR|CMD|ready; no ready line
//                                   anywhere in the log without a run line before it (WP-006 b11: a ready at quest start
//                                   came before the first run); with --within, each ready at most <s> seconds after its
//                                   run line (b11: 11-20 s through the timer queue)
//   seq --name <s> --steps <k> <log>...   steps 1..k in order, then SKTR|SEQ|<s>|END, no FAIL
//   audit-control <log>...          an AUDIT line, SKTR|DBG|audit-control|ok, then an AUDIT line whose spawned_loaded is higher
//   term --items <n,n,...> <log>... each terminal item n wrote SKTR|TERM|item=<n> and then, before the next TERM line, the
//                                   line of the verb its code runs (the Codes table): the verb runs inside the terminal
//                                   event. A code on the sheet's "Later codes:" line instead writes SKTR|TERM|later|item=<n>
//                                   as the next SKTR line, and its verb line may come any time after (it runs when the
//                                   terminal closes: Papyrus timers are held while the menu is open, b11); a later line for
//                                   any other code is a failure
//   refs <log>...                   the last dump-refs: SKTR|REFS|BEGIN, k lines SKTR|REFS|<owner>|<hex>, SKTR|REFS|END|count=k
//   say --id <line ID> <log>...     SKTR|SAY|<line ID> (written only after the line's topic was played)
//   wait --hours <n> <log>...       SKTR|WAIT|hours=<n> game_days_before=<d> game_days_after=<d> with after - before
//                                   at least 0.9 * n / 24 (the hours really passed)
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

const TS = /^\[(?:\d{1,2}\/\d{1,2}\/\d{4} - )?(\d{1,2}):(\d{2}):(\d{2})\s*([AP]M)?\]\s?(.*)$/i;
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const all = [], allSec = [];
for (const f of logs) for (const raw of readLines(f)) {
  const m = raw.match(TS);
  if (!m) continue;
  let h = Number(m[1]) % (m[4] ? 12 : 24);
  if (m[4] && m[4].toUpperCase() === "PM") h += 12;
  all.push(m[5].trim());
  allSec.push(h * 3600 + Number(m[2]) * 60 + Number(m[3]));
}
const sktrSec = [];
const sktr = all.filter((t, i) => { const k = /^SKTR\|/i.test(t); if (k) sktrSec.push(allSec[i]); return k; });
// seconds from line i to line j of sktr (a log that runs past midnight wraps once)
const elapsed = (i, j) => { const d = sktrSec[j] - sktrSec[i]; return d < 0 ? d + 86400 : d; };

// cheat sheet tables
let section = "";
const verbs = new Map(), codes = new Map(), laterCodes = new Set();
for (const line of readLines(fromRoot("docs", "parts", "WP-006", "console-cheatsheet.md"))) {
  const h = line.match(/^##\s+(.*)$/);
  if (h) { section = h[1]; continue; }
  const lc = section.startsWith("Codes") && line.match(/^Later codes: ([\d, ]+)/);
  if (lc) for (const n of lc[1].split(/,\s*/).filter(Boolean)) laterCodes.add(Number(n));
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
    const v = m[1].toLowerCase();
    seen.set(v, (seen.get(v) || 0) + 1);
  }
  for (const v of verbs.keys()) if (seen.get(v.toLowerCase()) !== 1) problems.push(`verb ${v}: ${seen.get(v.toLowerCase()) || 0} refusal lines (want 1)`);
  for (const v of seen.keys()) if (![...verbs.keys()].some((k) => same(k, v))) problems.push(`refusal for a verb not in the sheet: ${v}`);
} else if (mode === "mark") {
  const want = "SKTR|MARK|" + opts.id;
  const marks = sktr.filter((t) => /^SKTR\|MARK\|/i.test(t));
  if (marks.filter((t) => same(t, want)).length !== 1) problems.push(`want exactly one line "${want}", found: ${marks.join(" ; ") || "none"}`);
  for (const t of marks) if (!same(t, want) && t.toLowerCase().startsWith(want.toLowerCase())) problems.push("mark line carries extra text: " + t);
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
    sktr.forEach((t, i) => { if (same(t, `SKTR|CMD|run|stage=${stage}`)) runs.push(i); });
    if (runs.length !== 2) problems.push(`${runs.length} runs of stage ${stage} (want 2)`);
    const within = opts.within === undefined ? null : Number(opts.within);
    runs.forEach((start, k) => {
      const end = k + 1 < runs.length ? runs[k + 1] : sktr.length;
      const seg = sktr.slice(start + 1, end);
      const vi = seg.findIndex(verbLine(verb));
      const ri = seg.findIndex((t) => same(t, "SKTR|CMD|ready"));
      const readies = seg.filter((t) => same(t, "SKTR|CMD|ready")).length;
      if (vi < 0) problems.push(`run ${k + 1} of stage ${stage} wrote no ${verb} line`);
      if (ri < 0 || ri < vi) problems.push(`run ${k + 1} of stage ${stage} has no SKTR|CMD|ready after its verb line`);
      else if (readies !== 1) problems.push(`run ${k + 1} of stage ${stage} is followed by ${readies} SKTR|CMD|ready lines (want 1)`);
      if (ri >= 0 && within !== null && elapsed(start, start + 1 + ri) > within)
        problems.push(`run ${k + 1} of stage ${stage}: ready ${elapsed(start, start + 1 + ri)} s after the run line (want at most ${within} s)`);
    });
  }
  let open = false;
  sktr.forEach((t, i) => {
    if (/^SKTR\|CMD\|run\|/i.test(t)) open = true;
    else if (same(t, "SKTR|CMD|ready")) {
      if (!open) problems.push(`stray SKTR|CMD|ready (line ${i + 1} of the SKTR lines) with no SKTR|CMD|run line before it`);
      open = false;
    }
  });
} else if (mode === "seq") {
  const name = opts.name, steps = Number(opts.steps);
  const mine = sktr.filter((t) => t.toLowerCase().startsWith(`SKTR|SEQ|${name}|`.toLowerCase()));
  const want = [...Array(steps).keys()].map((i) => `SKTR|SEQ|${name}|step=${i + 1}`).concat([`SKTR|SEQ|${name}|END`]);
  if (!same(mine.join("\n"), want.join("\n"))) problems.push(`sequence ${name}: got ${mine.length} lines, want steps 1..${steps} then END` + (mine.find((t) => /\|FAIL\|/.test(t)) ? " (has FAIL)" : ""));
} else if (mode === "audit-control") {
  const n = (t) => Number((t.match(/spawned_loaded=(\d+)/) || [])[1]);
  const ci = sktr.findIndex((t) => /^SKTR\|DBG\|audit-control\|ok\b/i.test(t));
  const before = sktr.slice(0, Math.max(ci, 0)).filter((t) => /^SKTR\|AUDIT\|/i.test(t)).pop();
  const after = sktr.slice(ci + 1).find((t) => /^SKTR\|AUDIT\|/i.test(t));
  if (ci < 0 || !before || !after) problems.push("want AUDIT, audit-control ok, AUDIT");
  else if (!(n(after) > n(before))) problems.push(`spawned_loaded did not rise: ${n(before)} -> ${n(after)}`);
} else if (mode === "term") {
  const items = (opts.items || "").split(",").filter(Boolean).map(Number);
  if (!items.length) problems.push("--items is empty");
  const termIdx = [];
  sktr.forEach((t, i) => { const m = t.match(/^SKTR\|TERM\|item=(\d+)$/i); if (m) termIdx.push([i, Number(m[1])]); });
  for (const n of items) {
    const verb = codes.get(n);
    if (!verb) { problems.push(`item ${n} is not a code in the sheet`); continue; }
    const at = termIdx.findIndex(([, id]) => id === n);
    if (at < 0) { problems.push(`no SKTR|TERM|item=${n} line`); continue; }
    const end = at + 1 < termIdx.length ? termIdx[at + 1][0] : sktr.length;
    const i0 = termIdx[at][0];
    const laterLine = same(sktr[i0 + 1] || "", `SKTR|TERM|later|item=${n}`);
    if (laterCodes.has(n)) {
      if (!laterLine) problems.push(`item ${n} (a later code): the next SKTR line is not SKTR|TERM|later|item=${n}`);
      if (!sktr.slice(i0 + 1).some(verbLine(verb))) problems.push(`item ${n}: no ${verb} line after SKTR|TERM|item=${n} (it runs when the terminal closes)`);
    } else {
      if (laterLine) problems.push(`item ${n} logged SKTR|TERM|later but is not a later code (it must run at once)`);
      if (!sktr.slice(i0 + 1, end).some(verbLine(verb))) problems.push(`item ${n}: no ${verb} line after SKTR|TERM|item=${n} before the next item (the verb must run inside the terminal event)`);
    }
  }
  if (!laterCodes.size) problems.push('the cheat sheet has no "Later codes:" line under Codes');
} else if (mode === "refs") {
  const b = sktr.map((t, i) => (/^SKTR\|REFS\|BEGIN$/i.test(t) ? i : -1)).filter((i) => i >= 0).pop();
  if (b === undefined) problems.push("no SKTR|REFS|BEGIN line");
  else {
    const e = sktr.findIndex((t, i) => i > b && /^SKTR\|REFS\|END\|count=\d+$/i.test(t));
    if (e < 0) problems.push("no SKTR|REFS|END after the last BEGIN");
    else {
      const body = sktr.slice(b + 1, e).filter((t) => /^SKTR\|REFS\|/i.test(t));
      const bad = body.filter((t) => !/^SKTR\|REFS\|SkTr_[A-Za-z]+\|[0-9A-F]+$/i.test(t));
      const k = Number(sktr[e].split("=")[1]);
      if (bad.length) problems.push("malformed REFS lines: " + bad.join(" ; "));
      if (k !== body.length) problems.push(`END count=${k} but ${body.length} ref lines`);
    }
  }
} else if (mode === "say") {
  if (!sktr.some((t) => same(t, `SKTR|SAY|${opts.id}`))) problems.push(`no SKTR|SAY|${opts.id} line`);
} else if (mode === "wait") {
  const hours = Number(opts.hours);
  const w = sktr.filter((t) => /^SKTR\|WAIT\|/i.test(t));
  const m = w.length === 1 && w[0].match(/^SKTR\|WAIT\|hours=(\d+) game_days_before=([\d.]+) game_days_after=([\d.]+)$/i);
  if (!m) problems.push(`want one well-formed SKTR|WAIT line, found: ${w.join(" ; ") || "none"}`);
  else {
    if (Number(m[1]) !== hours) problems.push(`hours=${m[1]} (want ${hours})`);
    const d = Number(m[3]) - Number(m[2]);
    if (!(d >= 0.9 * hours / 24)) problems.push(`game time moved ${d.toFixed(4)} days (want at least ${(0.9 * hours / 24).toFixed(4)})`);
  }
} else { console.error("unknown mode " + mode); process.exit(2); }

console.log(`mode=${mode} logs=${logs.length} sktr lines=${sktr.length}`);
finish(problems, "DEBUG LOG OK " + mode);
