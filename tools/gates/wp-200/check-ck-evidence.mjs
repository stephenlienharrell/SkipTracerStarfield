#!/usr/bin/env node
// WP-200 leaf 200.2 (bor) C4: the CK run's evidence is complete and the run was the right one:
//   - ck-run.json: compiler version line "Papyrus Compiler Version 4.7.0.5 for Starfield" (the pinned CK's compiler,
//     docs/toolchain.md), its SHA-256, the flags file, "no -release, no -final", 20 samples and the probes;
//   - one log per sample and probe, each with COMMAND, CWD and EXIT, the command naming PapyrusCompiler.exe, the sample
//     file, -f= and -i=, and never -release or -final;
//   - ck-results.csv has one row per sample and probe with verdict PASS or FAIL, and every row is exactly what the log
//     says (ck-run.mjs rowFromLog: the verdict, and for FAIL the error on the lowest line), so the list cannot be edited
//     by hand and a list re-derived with ck-run.mjs --from-logs after a rule change is checked against the raw output.
//   [--evidence <dir>] (default tests/gates/WP-200/evidence). Prints CK EVIDENCE OK logs=<n>.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT, loadSamples, finish } from "./lib.mjs";
import { readResults } from "../../papyrus-check/lib.mjs";
import { rowFromLog, logNameOf } from "./ck-run.mjs";

const argv = process.argv.slice(2);
const ev = path.resolve(REPO_ROOT, argv.includes("--evidence") ? argv[argv.indexOf("--evidence") + 1] : path.join("tests", "gates", "WP-200", "evidence"));
const fails = [];
const m = loadSamples();
const entries = [...m.samples, ...(m.probes || [])];
const runFile = path.join(ev, "ck-run.json");
if (!existsSync(runFile)) fails.push("no ck-run.json");
else {
  const run = JSON.parse(readFileSync(runFile, "utf8"));
  if (run.compiler?.version !== "Papyrus Compiler Version 4.7.0.5 for Starfield") fails.push(`compiler version '${run.compiler?.version}'`);
  if (!/^[0-9a-f]{64}$/.test(run.compiler?.sha256 || "")) fails.push("no compiler SHA-256");
  if (!/PapyrusCompiler\.exe$/i.test(run.compiler?.path || "")) fails.push(`compiler path '${run.compiler?.path}' is not PapyrusCompiler.exe`);
  if (run.options !== "no -release, no -final") fails.push("options not recorded");
  if (run.samples !== 20 || run.probes !== (m.probes || []).length) fails.push(`run counts samples=${run.samples} probes=${run.probes}`);
}
const logs = path.join(ev, "ck-logs");
const logFiles = existsSync(logs) ? readdirSync(logs) : [];
for (const e of entries) {
  const name = `${e.id}-${path.basename(e.file, ".psc")}.txt`;
  if (!logFiles.includes(name)) { fails.push(`no log ${name}`); continue; }
  const t = readFileSync(path.join(logs, name), "utf8");
  const cmd = (/^COMMAND=(.*)$/m.exec(t) || [])[1] || "";
  if (!/^CWD=/m.test(t) || !/^EXIT=/m.test(t)) fails.push(`${name}: no CWD/EXIT`);
  if (!/^PapyrusCompiler\.exe /i.test(cmd)) fails.push(`${name}: command is not PapyrusCompiler.exe`);
  if (!cmd.toLowerCase().includes(path.basename(e.file).toLowerCase()) || !/ -f=/.test(cmd) || !/ -i=/.test(cmd)) fails.push(`${name}: command lacks the script, -f= or -i=`);
  if (/ -(release|final)(\s|$)/i.test(cmd)) fails.push(`${name}: -release/-final used`);
}
const csv = path.join(ev, "ck-results.csv");
if (!existsSync(csv)) fails.push("no ck-results.csv");
else {
  const rows = new Map(readResults(csv).map((r) => [r.file.toLowerCase(), r]));
  for (const e of entries) {
    const r = rows.get(e.file.toLowerCase());
    if (!r) { fails.push(`no CK row for ${e.id}`); continue; }
    if (!["PASS", "FAIL"].includes(r.verdict)) fails.push(`${e.id}: verdict ${r.verdict}`);
    const lf = path.join(logs, logNameOf(e));
    if (!existsSync(lf)) continue;
    const want = rowFromLog(e, readFileSync(lf, "utf8"));
    const got = [r.verdict, r.line ?? "", r.col ?? "", r.message ?? ""].join("|");
    const exp = [want.verdict, want.line ?? "", want.col ?? "", want.message ?? ""].join("|");
    if (got !== exp) fails.push(`${e.id}: ck-results.csv row '${got}' is not what its log says '${exp}' (re-derive: node tools/gates/wp-200/ck-run.mjs --from-logs <evidence>/ck-logs --results <evidence>/ck-results.csv)`);
  }
}
finish(fails, `CK EVIDENCE OK logs=${entries.length}`);
