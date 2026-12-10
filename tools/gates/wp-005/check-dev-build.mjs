// leaf-wp-005.2 (PC, on evidence; proven on fixtures by prove-dev-build-check.mjs): the scripts compile clean and
// what the runs used is what the repo holds.
//  - compile.json (wp005_runs.py compile): one dev entry per .psc under scripts/Source as measured now (same set,
//    same count), each exit 0 with a .pex, no dev command line with -release or -final (P-01); the harness compiled;
//  - deploy.json: the plugin the runs used hashes as plugin/SkipTracer.esm.sha256 records (record-esm.mjs on bor),
//    and the SkTr-WP005 mod got one .pex per dev compile.
//   [--evidence dir] [--sources dir] [--sha file]
import path from "node:path";
import { existsSync } from "node:fs";
import { readText, finish, fromRoot, REPO_ROOT, walk, isPsc } from "./lib.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => (argv.includes(n) ? path.resolve(REPO_ROOT, argv[argv.indexOf(n) + 1]) : d);
const ev = opt("--evidence", fromRoot("tests", "gates", "WP-005", "evidence"));
const src = opt("--sources", fromRoot("scripts", "Source"));
const shaFile = opt("--sha", fromRoot("plugin", "SkipTracer.esm.sha256"));
const problems = [];
const json = (f) => (existsSync(f) ? JSON.parse(readText(f)) : (problems.push("missing " + path.relative(REPO_ROOT, f)), null));

const psc = walk(src, isPsc).map((f) => path.relative(src, f).split(path.sep).join("/").toLowerCase()).sort();
const comp = json(path.join(ev, "compile.json"));
if (comp) {
  const dev = comp.dev || [];
  const got = dev.map((d) => d.script.toLowerCase()).sort();
  if (got.join("|") !== psc.join("|")) {
    for (const p of psc) if (!got.includes(p)) problems.push("not compiled: " + p);
    for (const g of got) if (!psc.includes(g)) problems.push("compiled but not in the repo now: " + g);
  }
  if (comp.psc_count !== psc.length) problems.push(`psc_count ${comp.psc_count}, repo has ${psc.length}`);
  for (const d of dev) {
    if (d.exit !== 0 || d.pex === "MISSING") problems.push(`${d.script}: exit ${d.exit}, pex ${d.pex === "MISSING" ? "missing" : "ok"}`);
    const log = path.join(ev, "compile", d.log);
    const cmd = existsSync(log) ? (readText(log).match(/^COMMAND=(.*)$/m) || [])[1] || "" : null;
    if (cmd === null) problems.push(`${d.script}: no compile log ${d.log}`);
    else if (/(^|\s)[-/](release|final)\b/i.test(cmd)) problems.push(`${d.script}: dev compile with -release/-final: ${cmd}`);
  }
  if (!comp.harness || comp.harness.exit !== 0 || comp.harness.pex === "MISSING") problems.push("harness did not compile");
}
const dep = json(path.join(ev, "deploy.json"));
if (dep) {
  const want = existsSync(shaFile) ? readText(shaFile).trim().split(/\s+/)[0] : null;
  if (!want) problems.push("no recorded plugin hash " + path.relative(REPO_ROOT, shaFile));
  else if (dep.esm_sha256 !== want) problems.push(`deployed SkipTracer.esm ${dep.esm_sha256.slice(0, 12)} is not the recorded ${want.slice(0, 12)}`);
  if (comp && (dep.pex || []).length !== (comp.dev || []).length) problems.push(`deployed ${(dep.pex || []).length} pex for ${(comp.dev || []).length} compiled`);
}
console.log(`psc=${psc.length}`);
finish(problems, `DEV BUILD OK scripts=${psc.length}`);
