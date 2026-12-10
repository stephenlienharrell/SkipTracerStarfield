// leaf-wp-005.2 (PC, on evidence; proven on fixtures by prove-compile-flags-check.mjs): the compile-flags pair of
// final audit P-01 / FH-1. SkTr/Log.psc compiled without -release (dev, the build's own) and with -release; both ran
// (sessions scratch and flagsrel of wp005_runs.py, the same scratch start); what reached Papyrus.0.log is recorded in
// docs/parts/WP-005/compile-flags.md, and the numbers there equal the numbers measured here.
// Checks: compile.json has the dev Log.psc (exit 0, command without -release) and the release one (exit 0, command with
// -release) with different .pex hashes; runs.json has scratch (release=false) and flagsrel (release=true), exit 0, and
// the Log.pex each ran with is the dev / release .pex; each papyrus.log holds the harness START line of its session
// (positive control: the log is on and is this launch's); the results table rows equal the measured values.
// Measured per log: ours = lines whose text starts with a SkTr:Log tag (tools/pc/sktr_log.py OUR_TAGS_RE) or a
// SKTR| machine line that is not the harness's; harness = lines holding SKTR|H005|; ready = the harness core-ready result.
//   [--evidence dir] [--doc file] [--emit]: --emit prints the two table rows to paste into the doc, then checks.
import path from "node:path";
import { existsSync } from "node:fs";
import { readText, finish, fromRoot, REPO_ROOT, sktrLogTags } from "./lib.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => (argv.includes(n) ? path.resolve(REPO_ROOT, argv[argv.indexOf(n) + 1]) : d);
const ev = opt("--evidence", fromRoot("tests", "gates", "WP-005", "evidence"));
const doc = opt("--doc", fromRoot("docs", "parts", "WP-005", "compile-flags.md"));
const emit = argv.includes("--emit");
const problems = [];
const need = (f) => { if (!existsSync(f)) { problems.push("missing " + path.relative(REPO_ROOT, f)); return null; } return readText(f); };

const TAGS = new RegExp("^\\[(?:" + sktrLogTags().join("|") + ")\\] ", "i");
const TS = [/^\[\d{1,2}:\d{2}:\d{2}\]\s?(.*)$/, /^\[\d{1,2}\/\d{1,2}\/\d{4} - [^\]]*\]\s?(.*)$/];
const text = (l) => { for (const re of TS) { const m = l.match(re); if (m) return m[1]; } return l; };
function measure(id, wantRelease, wantPex) {
  const runs = (JSON.parse(need(path.join(ev, "runs.json")) || "{}").sessions || {});
  const r = runs[id];
  const row = { id, ours: null, harness: null, ready: "MISSING", pex: r ? r.log_pex_sha256 : "MISSING" };
  if (!r) { problems.push(`${id}: not in runs.json`); return row; }
  if (r.exit !== 0) problems.push(`${id}: exit ${r.exit}`);
  if (Boolean(r.release) !== wantRelease) problems.push(`${id}: release=${r.release} (want ${wantRelease})`);
  if (wantPex && r.log_pex_sha256 !== wantPex) problems.push(`${id}: ran with Log.pex ${String(r.log_pex_sha256).slice(0, 12)}, compiled ${String(wantPex).slice(0, 12)}`);
  const pap = need(path.join(ev, "sessions", id, "papyrus.log"));
  if (pap === null) return row;
  const lines = pap.split(/\r?\n/).map(text);
  row.ours = lines.filter((t) => TAGS.test(t) || (/^SKTR\|/i.test(t) && !/SKTR\|(H005|DONE\|H005)\|/i.test(t))).length;
  row.harness = lines.filter((t) => /SKTR\|H005\|/i.test(t)).length;
  if (!new RegExp("SKTR\\|H005\\|START session=" + id + "\\b", "i").test(pap)) problems.push(`${id}: papyrus.log has no harness START line of this session (log off or an older log)`);
  const ul = path.join(ev, "sessions", id, "SkTr_Harness005.user.log");
  const user = existsSync(ul) ? readText(ul) : "";
  const m = user.match(/SKTR\|H005\|core-ready\|(PASS|FAIL)/i);
  row.ready = m ? m[1].toUpperCase() : "MISSING";
  if (row.ready !== "PASS") problems.push(`${id}: core-ready ${row.ready}`);
  return row;
}

const comp = JSON.parse(need(path.join(ev, "compile.json")) || "{}");
const devLog = (comp.dev || []).find((d) => d.script.toLowerCase() === "sktr/log.psc");
const relLog = comp.release;
const cmdOf = (r) => { const t = r ? need(path.join(ev, "compile", r.log)) : null; return t ? (t.match(/^COMMAND=(.*)$/m) || [])[1] || "" : ""; };
if (!devLog) problems.push("compile.json has no dev SkTr/Log.psc");
else { if (devLog.exit !== 0) problems.push("dev Log.psc exit " + devLog.exit); if (/(^|\s)-release\b/i.test(cmdOf(devLog))) problems.push("dev Log.psc compiled with -release"); }
if (!relLog || relLog.script.toLowerCase() !== "sktr/log.psc") problems.push("compile.json has no release SkTr/Log.psc");
else { if (relLog.exit !== 0) problems.push("release Log.psc exit " + relLog.exit); if (!/(^|\s)-release\b/i.test(cmdOf(relLog))) problems.push("release Log.psc command has no -release"); }
if (devLog && relLog && devLog.pex === relLog.pex) problems.push("dev and release Log.pex are identical");

const rows = [measure("scratch", false, devLog && devLog.pex), measure("flagsrel", true, relLog && relLog.pex)];
const fmt = (label, r) => `| ${label} | ${String(r.pex).slice(0, 12)} | ${r.ours} | ${r.harness} | ${r.ready} |`;
const want = [fmt("dev (no -release)", rows[0]), fmt("release (-release)", rows[1])];
if (emit) for (const w of want) console.log(w);
const d = need(doc);
if (d !== null) for (const w of want) if (!d.split(/\r?\n/).some((l) => l.trim() === w)) problems.push(`compile-flags.md lacks the measured row: ${w}`);
console.log(`dev ours=${rows[0].ours} harness=${rows[0].harness}; release ours=${rows[1].ours} harness=${rows[1].harness}`);
finish(problems, "COMPILE FLAGS RECORDED");
