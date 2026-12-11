#!/usr/bin/env node
// leaf-wp-200.1 G14: proves tools/gates/wp-200/ck-run.mjs in the cloud with a fake compiler that prints the CK compiler's
// exact output lines (tests/gates/WP-200/fixtures/fake-ck/fake-papyrus-compiler.mjs). Checks:
//   - every sample and probe of samples.json gets a row; clean samples PASS; planted samples FAIL on their planted line
//     with the compiler's message; probes FAIL on their PROBE line (the fake fails them);
//   - every compile got <namespace-relative path> -f=<flags> -i=<root>;<repo scripts/Source>;<vanilla> -o=<out> (a folder
//     listed once when the root is scripts/Source), from
//     the script's namespace root, and never -release or -final;
//   - one log per script and the run record (compiler SHA-256, version line) are written; compare.mjs then reads the list.
// Prints CK RUNNER OK rows=<n>.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { REPO_ROOT, loadSamples, markerLines, fromRoot, finish } from "./lib.mjs";
import { REPO_SOURCE, namespaceRoot, readText, readResults } from "../../papyrus-check/lib.mjs";

const fx = path.join(REPO_ROOT, "tests", "gates", "WP-200", "fixtures", "fake-ck");
const tmp = mkdtempSync(path.join(os.tmpdir(), "sktr-wp200-ckrun-"));
const vanilla = path.join(tmp, "vanilla");
mkdirSync(vanilla);
const argsLog = path.join(tmp, "args.jsonl");
const results = path.join(tmp, "ck.csv"), logs = path.join(tmp, "logs"), run = path.join(tmp, "run.json");
const r = spawnSync(process.execPath, [path.join(REPO_ROOT, "tools", "gates", "wp-200", "ck-run.mjs"),
  "--compiler", path.join(fx, "fake-papyrus-compiler.mjs"), "--flags", path.join(fx, "fake.flg"), "--vanilla", vanilla,
  "--out", path.join(tmp, "pex"), "--results", results, "--logs", logs, "--run", run],
  { cwd: REPO_ROOT, encoding: "utf8", env: { ...process.env, SKTR_FAKE_CK_ARGS: argsLog } });
const fails = [];
if (r.status !== 0 || !/^CK RUN OK /m.test(r.stdout)) fails.push(`ck-run exited ${r.status}: ${(r.stdout + r.stderr).trim().split("\n").slice(-3).join(" | ")}`);
const manifest = loadSamples();
const entries = [...manifest.samples, ...(manifest.probes || [])];
if (!fails.length) {
  const rows = new Map(readResults(results).map((x) => [x.file, x]));
  for (const e of entries) {
    const row = rows.get(e.file);
    if (!row) { fails.push(`${e.id}: no row`); continue; }
    const marks = [...markerLines(fromRoot(e.file), "PLANTED"), ...markerLines(fromRoot(e.file), "PROBE")];
    if (!marks.length) { if (row.verdict !== "PASS") fails.push(`${e.id}: expected PASS, got ${row.verdict} ${row.message}`); }
    else if (row.verdict !== "FAIL" || row.line !== marks[0].line || row.message !== `fixture error for line ${marks[0].line}`) {
      fails.push(`${e.id}: expected FAIL@${marks[0].line} with the compiler's message, got ${row.verdict}@${row.line} '${row.message}'`);
    }
  }
  const calls = readFileSync(argsLog, "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((c) => c.args.length && c.args[0] !== "-?");
  if (calls.length !== entries.length) fails.push(`${calls.length} compiles for ${entries.length} scripts`);
  for (const e of entries) {
    const abs = fromRoot(e.file);
    const ns = namespaceRoot(abs, readText(abs));
    const c = calls.find((x) => x.args[0] === ns.relPath && path.resolve(x.cwd) === path.resolve(ns.root));
    if (!c) { fails.push(`${e.id}: no compile of ${ns.relPath} from ${ns.root}`); continue; }
    const want = [ns.relPath, `-f=${path.join(fx, "fake.flg")}`, `-i=${[ns.root, REPO_SOURCE, vanilla].filter((d, i, a) => a.indexOf(d) === i).join(";")}`, `-o=${path.join(tmp, "pex")}`];
    if (JSON.stringify(c.args) !== JSON.stringify(want)) fails.push(`${e.id}: args ${JSON.stringify(c.args)} != ${JSON.stringify(want)}`);
    if (c.args.some((a) => /^-(release|final)$/i.test(a))) fails.push(`${e.id}: -release/-final passed`);
  }
  const logFiles = existsSync(logs) ? readdirSync(logs) : [];
  if (logFiles.length !== entries.length) fails.push(`${logFiles.length} logs for ${entries.length} scripts`);
  for (const f of logFiles) if (!/^COMMAND=.*\nCWD=.*\nEXIT=/.test(readFileSync(path.join(logs, f), "utf8"))) fails.push(`log ${f} lacks COMMAND/CWD/EXIT`);
  const rec = JSON.parse(readFileSync(run, "utf8"));
  if (!/^[0-9a-f]{64}$/.test(rec.compiler.sha256) || rec.compiler.version !== "Papyrus Compiler Version 4.7.0.5 for Starfield") fails.push(`run record: ${JSON.stringify(rec.compiler)}`);
  const cmp = spawnSync(process.execPath, [path.join(REPO_ROOT, "tools", "gates", "wp-200", "compare.mjs"), "--cloud", results, "--ck", results], { cwd: REPO_ROOT, encoding: "utf8" });
  if (!/RESULTS MATCH samples=20/.test(cmp.stdout)) fails.push(`compare.mjs cannot read the runner's list: ${cmp.stdout.trim().split("\n").slice(-1)[0]}`);
}
rmSync(tmp, { recursive: true, force: true });
finish(fails, `CK RUNNER OK rows=${entries.length}`);
