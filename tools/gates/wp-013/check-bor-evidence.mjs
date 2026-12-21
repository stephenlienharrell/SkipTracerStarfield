#!/usr/bin/env node
// WP-013 leaf-wp-013.2: the windowless bor steps left the evidence they claim (tests/gates/WP-013/bor/wp013_runs.py).
//   --variants  evidence/variants.json: one variant per session (api, ft, load01-20, waitna, waitslow, play = 25), each
//               built (exit 0, a SHA-256); the api variant's hash equals tests/gates/WP-013/proto/SkTr_Proto_WP013.esm.sha256
//               (the cloud build of the same spec: the generator is deterministic). Prints VARIANTS EVIDENCE OK n=25.
//   --compile   evidence/compile.json: the probe and the driver compiled with exit 0, a .pex hash, no -release flag.
//               Prints COMPILE EVIDENCE OK scripts=2.
//   --deploy    evidence/deploy.json: the mod SkTr-Proto-WP013 holds the recorded plugin and both .pex.
//               Prints DEPLOY EVIDENCE OK files=3.
//   --runs      evidence/runs.json: every session of the default chain ran with exit 0 (play too when --with-play) and
//               the api session recorded its save. Prints RUNS EVIDENCE OK sessions=<n>.
//   --dir <evidence dir>  (default tests/gates/WP-013/evidence; fixtures use tests/gates/WP-013/fixtures/bor-*)
//   --must-flag           positive control: the check must fail; prints BOR EVIDENCE CONTROL FLAGGED <first problem>.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const DIR = path.resolve(arg("--dir", path.join(REPO, "tests", "gates", "WP-013", "evidence")));
const HASH = path.join(REPO, "tests", "gates", "WP-013", "proto", "SkTr_Proto_WP013.esm.sha256");
export const SESSION_IDS = ["api", "ft", ...Array.from({ length: 20 }, (_, i) => `load${String(i + 1).padStart(2, "0")}`), "waitna", "waitslow"];
const SHA = /^[0-9a-f]{64}$/;

const read = (f) => { const p = path.join(DIR, f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : null; };
const recorded = () => (fs.existsSync(HASH) ? fs.readFileSync(HASH, "utf8").split(/\s+/)[0] : "");

function variants(p) {
  const v = read("variants.json");
  if (!v) return p.push("no variants.json"), "";
  const ids = [...SESSION_IDS, "play"];
  for (const id of ids) {
    const r = (v.variants || []).find((x) => x.session === id);
    if (!r) p.push(`variant ${id} missing`);
    else if (r.exit !== 0 || !SHA.test(r.sha256 || "")) p.push(`variant ${id}: exit ${r.exit} sha ${r.sha256}`);
  }
  const api = (v.variants || []).find((x) => x.session === "api");
  if (api && api.sha256 !== recorded()) p.push(`api variant ${String(api.sha256).slice(0, 12)} != recorded cloud build ${recorded().slice(0, 12)}`);
  return `VARIANTS EVIDENCE OK n=${(v.variants || []).length}`;
}
function compile(p) {
  const c = read("compile.json");
  if (!c) return p.push("no compile.json"), "";
  for (const s of ["SkTr_Proto013_Probe.psc", "SkTr_Proto013_Driver.psc"]) {
    const r = (c.scripts || []).find((x) => x.script === s);
    if (!r) p.push(`${s} not compiled`);
    else {
      if (r.exit !== 0 || !SHA.test(r.pex || "")) p.push(`${s}: exit ${r.exit} pex ${r.pex}`);
      if (r.release_flag !== false) p.push(`${s}: compiled with -release`);
    }
  }
  return `COMPILE EVIDENCE OK scripts=${(c.scripts || []).length}`;
}
function deploy(p) {
  const d = read("deploy.json");
  if (!d) return p.push("no deploy.json"), "";
  if (d.mod !== "SkTr-Proto-WP013") p.push(`mod ${d.mod}`);
  const f = d.files || {};
  if (f["SkTr_Proto_WP013.esm"] !== recorded()) p.push("deployed plugin is not the recorded build");
  for (const s of ["Scripts/SkTr_Proto013_Probe.pex", "Scripts/SkTr_Proto013_Driver.pex"]) if (!SHA.test(f[s] || "")) p.push(`${s} not deployed`);
  return `DEPLOY EVIDENCE OK files=${Object.keys(f).length}`;
}
function runs(p) {
  const r = read("runs.json");
  if (!r) return p.push("no runs.json"), "";
  const ids = process.argv.includes("--with-play") ? [...SESSION_IDS, "play"] : SESSION_IDS;
  for (const id of ids) {
    const s = (r.sessions || {})[id];
    if (!s) p.push(`session ${id} did not run`);
    else if (s.exit !== 0) p.push(`session ${id}: exit ${s.exit}`);
  }
  const api = (r.sessions || {}).api;
  if (api && !api.save_stem) p.push("api: no save recorded");
  return `RUNS EVIDENCE OK sessions=${ids.length}`;
}

const parts = { "--variants": variants, "--compile": compile, "--deploy": deploy, "--runs": runs };
const which = Object.keys(parts).filter((k) => process.argv.includes(k));
if (which.length !== 1) { console.error("usage: check-bor-evidence.mjs --variants|--compile|--deploy|--runs [--dir d] [--must-flag]"); process.exit(2); }
const problems = [];
const token = parts[which[0]](problems);
if (process.argv.includes("--must-flag")) {
  if (!problems.length) { console.error("FAIL control: the evidence passed"); process.exit(1); }
  console.log(`BOR EVIDENCE CONTROL FLAGGED ${problems[0]}`);
  process.exit(0);
}
if (problems.length) { for (const x of problems) console.error("FAIL " + x); process.exit(1); }
console.log(token);
