#!/usr/bin/env node
// WP-200 leaf 200.2 (bor): the CK compiler's result list. Compiles every WP-200 sample (and the probes) one by one with
// the Creation Kit's command-line compiler PapyrusCompiler.exe (a console program: no CK window is opened; Node starts
// it with windowsHide), never with -release or -final (MASTER-PLAN 2.5), and writes:
//   --results <csv>   file,verdict,line,col,message (same columns as tools/papyrus-check/check.mjs --results)
//   --logs <dir>      one log per script: the exact command line, exit code and the compiler's full output
//   --run <json>      compiler path, size and SHA-256, its version line (from "-?"), flags file and import folders, UTC times
// Options:
//   --compiler <PapyrusCompiler.exe>   (a .mjs path runs that script with this Node instead: the cloud test's fake)
//   --flags <Starfield_Papyrus_Flags.flg>   --vanilla <vanilla Scripts\Source folder>   --out <scratch folder for .pex>
//   --samples <samples.json> (default tests/gates/WP-200/samples/samples.json)   --no-probes
//   --config <build.config.json>: takes papyrusCompiler, papyrusFlags and vanillaSourceDirs from the bor build config
//                                  (explicit options win)
// Each script is compiled from its namespace root with imports: that root; the repo's scripts\Source; the vanilla folder.
// Verdict PASS when the compiler reports "1 succeeded, 0 failed" and exits 0; otherwise FAIL with that script's error on
// the LOWEST line (lowestError in tools/papyrus-check/lib.mjs: the CK prints errors in pass order, not by line), or
// line 0 when the only error is elsewhere (e.g. an import). The row is derived from the log text alone (rowFromLog), so
//   --from-logs <dir> --results <csv> [--samples <json>] [--no-probes]
// re-derives the result list from committed logs without any compiler (any OS); check-ck-evidence.mjs uses the same
// function to prove the committed list is exactly what the logs say.
// Prints CK RUN OK samples=<n> probes=<m> pass=<p> fail=<f> (a FAIL verdict is a result, not a run failure), or with
// --from-logs CK RESULTS FROM LOGS OK samples=<n> probes=<m> pass=<p> fail=<f>.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { REPO_ROOT, REPO_SOURCE, readText, rel, sha256File, namespaceRoot, parseCkOutput, lowestError, diagIsFile, writeResults } from "../../papyrus-check/lib.mjs";

// The log file name of a sample or probe, and its result row from the log text (COMMAND=, CWD=, EXIT=, [SPAWN_ERROR=],
// then the compiler's full output; the format this runner writes).
export function logNameOf(entry) { return `${entry.id}-${path.basename(entry.file, ".psc")}.txt`; }
export function rowFromLog(entry, logText) {
  const t = logText.replace(/^\uFEFF/, "");
  const head = (k) => { const m = new RegExp("^" + k + "=(.*)$", "m").exec(t); return m ? m[1].replace(/\r$/, "") : null; };
  const cwd = head("CWD") ?? "";
  const exit = head("EXIT");
  const spawnError = head("SPAWN_ERROR");
  // the compiler output starts after the header lines
  const lines = t.split(/\r?\n/);
  let i = 0;
  while (i < lines.length && /^(COMMAND|CWD|EXIT|SPAWN_ERROR)=/.test(lines[i])) i++;
  const out = lines.slice(i).join("\n");
  const parsed = parseCkOutput(out);
  const ok = exit === "0" && parsed.succeeded === 1 && parsed.failed === 0 && parsed.errors.length === 0;
  if (ok) return { file: entry.file, verdict: "PASS" };
  const own = lowestError(parsed.errors.filter((x) => diagIsFile(x.file, cwd, entry.file)));
  if (own) return { file: entry.file, verdict: "FAIL", line: own.line, col: own.col, message: own.message };
  if (parsed.errors.length) return { file: entry.file, verdict: "FAIL", line: 0, col: 0, message: `${parsed.errors[0].message} [in ${parsed.errors[0].file}]` };
  return { file: entry.file, verdict: "FAIL", line: 0, col: 0, message: `exit ${exit} without an error line: ${out.trim().split(/\r?\n/).slice(-1)[0] || spawnError || ""}` };
}
const samePath = (a, b) => (process.platform === "win32" ? a.toLowerCase() === b.toLowerCase() : a === b);
const isMain = !!process.argv[1] && samePath(path.resolve(process.argv[1]), fileURLToPath(import.meta.url));
if (isMain) main();

function main() {

function die(msg) { console.error("ERROR: " + msg); process.exit(2); }
const argv = process.argv.slice(2);
const opt = {};
const bools = new Set(["--no-probes"]);
for (let i = 0; i < argv.length; i++) {
  if (!argv[i].startsWith("--")) die(`unexpected argument ${argv[i]}`);
  if (bools.has(argv[i])) { opt[argv[i]] = true; continue; }
  if (i + 1 >= argv.length) die(`${argv[i]} needs a value`);
  opt[argv[i]] = argv[++i];
}
const samplesFile = path.resolve(REPO_ROOT, opt["--samples"] || path.join("tests", "gates", "WP-200", "samples", "samples.json"));
if (opt["--from-logs"]) {
  if (!opt["--results"]) die("--from-logs needs --results");
  const manifest = JSON.parse(readText(samplesFile));
  const entries = [...manifest.samples, ...(opt["--no-probes"] ? [] : manifest.probes || [])];
  const rows = [];
  for (const e of entries) {
    const lf = path.join(path.resolve(opt["--from-logs"]), logNameOf(e));
    if (!existsSync(lf)) die(`no log ${lf}`);
    rows.push(rowFromLog(e, readFileSync(lf, "utf8")));
  }
  mkdirSync(path.dirname(path.resolve(opt["--results"])), { recursive: true });
  writeFileSync(opt["--results"], writeResults(rows));
  const pass = rows.filter((r) => r.verdict === "PASS").length;
  console.log(`CK RESULTS FROM LOGS OK samples=${manifest.samples.length} probes=${entries.length - manifest.samples.length} pass=${pass} fail=${rows.length - pass}`);
  return;
}
let cfg = {};
if (opt["--config"]) cfg = JSON.parse(readText(path.resolve(opt["--config"])));
const compiler = opt["--compiler"] || cfg.papyrusCompiler;
const flags = opt["--flags"] || cfg.papyrusFlags;
const vanilla = opt["--vanilla"] || (Array.isArray(cfg.vanillaSourceDirs) ? cfg.vanillaSourceDirs[0] : null);
const outDir = opt["--out"];
const resultsFile = opt["--results"];
const logsDir = opt["--logs"];
const runFile = opt["--run"];
for (const [k, v] of [["--compiler", compiler], ["--flags", flags], ["--vanilla", vanilla], ["--out", outDir], ["--results", resultsFile], ["--logs", logsDir], ["--run", runFile]]) {
  if (!v) die(`missing ${k}`);
}
if (!existsSync(compiler)) die(`compiler not found: ${compiler}`);
if (!existsSync(flags)) die(`flags file not found: ${flags}`);
if (!existsSync(vanilla)) die(`vanilla source folder not found: ${vanilla}`);

const manifest = JSON.parse(readText(samplesFile));
const entries = [
  ...manifest.samples.map((s) => ({ ...s, set: "sample" })),
  ...(opt["--no-probes"] ? [] : (manifest.probes || []).map((p) => ({ ...p, set: "probe" }))),
];
mkdirSync(logsDir, { recursive: true });
mkdirSync(outDir, { recursive: true });

const isNodeScript = /\.m?js$/i.test(compiler);
function runCompiler(args, cwd) {
  const cmd = isNodeScript ? process.execPath : compiler;
  const full = isNodeScript ? [compiler, ...args] : args;
  const r = spawnSync(cmd, full, { cwd, encoding: "utf8", windowsHide: true, maxBuffer: 16 * 1024 * 1024, timeout: 300000 });
  return { status: r.status, signal: r.signal, error: r.error ? String(r.error.message) : null, out: ((r.stdout || "") + (r.stderr || "")).replace(/^﻿/, "") };
}

const version = runCompiler(["-?"], REPO_ROOT).out.split(/\r?\n/).map((l) => l.trim()).find((l) => /compiler/i.test(l)) || "";
const rows = [];
const started = new Date().toISOString();
let pass = 0, fail = 0;
for (const e of entries) {
  const abs = path.resolve(REPO_ROOT, e.file);
  const logName = logNameOf(e);
  if (!existsSync(abs)) { rows.push({ file: e.file, verdict: "FAIL", line: 0, col: 0, message: "sample file not found" }); fail++; continue; }
  const ns = namespaceRoot(abs, readText(abs));
  if (ns.error) die(`${e.file}: ${ns.error}`);
  const imports = [ns.root, REPO_SOURCE, path.resolve(vanilla)].filter((d, i, a) => a.findIndex((x) => x.toLowerCase() === d.toLowerCase()) === i);
  const args = [ns.relPath, `-f=${path.resolve(flags)}`, `-i=${imports.join(";")}`, `-o=${path.resolve(outDir)}`];
  if (args.some((a) => /^-(release|final)$/i.test(a))) die("refusing -release/-final");
  const r = runCompiler(args, ns.root);
  const shownCmd = `${path.basename(compiler)} ${args.join(" ")}`;
  const logText = `COMMAND=${shownCmd}\nCWD=${ns.root}\nEXIT=${r.status ?? r.signal}\n${r.error ? "SPAWN_ERROR=" + r.error + "\n" : ""}${r.out}`;
  writeFileSync(path.join(logsDir, logName), logText);
  const row = rowFromLog(e, logText);
  rows.push(row);
  if (row.verdict === "PASS") pass++; else fail++;
}
mkdirSync(path.dirname(path.resolve(resultsFile)), { recursive: true });
writeFileSync(resultsFile, writeResults(rows));
const st = statSync(compiler);
writeFileSync(runFile, JSON.stringify({
  format: "sktr-wp200-ck-run/1",
  started_utc: started,
  finished_utc: new Date().toISOString(),
  compiler: { path: compiler, bytes: st.size, sha256: sha256File(compiler), version },
  flags: { path: flags, sha256: sha256File(flags) },
  imports: ["<namespace root of each script>", rel(REPO_SOURCE), vanilla],
  options: "no -release, no -final",
  samples: entries.filter((e) => e.set === "sample").length,
  probes: entries.filter((e) => e.set === "probe").length,
}, null, 1) + "\n");
console.log(`CK RUN OK samples=${entries.filter((e) => e.set === "sample").length} probes=${entries.filter((e) => e.set === "probe").length} pass=${pass} fail=${fail}`);
}
