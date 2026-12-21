#!/usr/bin/env node
// WP-014 leaf-wp-014.2: the bor evidence of the build, compile, deploy and sessions (docs/parts/WP-014/bor-run.md).
//   --build [--method A|B]  build.json: every plan copy built (18: 11 plans + 7 row copies), exit 0, a sha256 each,
//                           the method the run sheet asked for -> BUILD EVIDENCE OK plans=<n>
//   --compile               compile.json: both scripts compiled, exit 0, never -release -> COMPILE EVIDENCE OK scripts=2
//   --deploy                deploy.json: the package's SkipTracer.esm and Main archive in SkipTracer-work with no loose
//                           Scripts folder, both .pex in SkTr-Proto014 -> DEPLOY EVIDENCE OK
//   --sessions              the 11 Part B sessions: each quit by itself (a method session may instead end on a logged
//                           player death: that is its result), restored its lists, left overwrite empty, and ran the
//                           plan copy build recorded with the plan's values (later plans: the chosen method of
//                           check-session --part methods) -> SESSIONS EVIDENCE OK sessions=11
//   --evidence <dir>        read there (default tests/gates/WP-014/evidence)
//   --controls              the good fixture evidence passes every mode and each bad edit is flagged in its mode
import path from "node:path";
import { existsSync, readFileSync, writeFileSync, cpSync } from "node:fs";
import { REPO_ROOT, EVIDENCE, FIXTURES, USER_LOG, opt, has, finish, tmpDir, rmTree, loadJson } from "./lib.mjs";

export const PLANS = ["method-a", "method-b", "capture-planet", "capture-cell", "rows", "survival", "yield", "save-stale", "load-stale", "save-fade", "load-fade"];
const ROWS = ["pilot-ground", "pilot-space", "dialogue", "menu", "zerog", "companion-crew", "ship-interior"];
const PLAN_OF = { "method-a": "methods", "method-b": "methods", "capture-planet": "capture", "capture-cell": "capture", rows: "rows", survival: "survival", yield: "yield", "save-stale": "savestale", "load-stale": "loadcheck", "save-fade": "savefade", "load-fade": "loadcheck" };
const SHA = /^[0-9a-f]{64}$/;

const rd = (root, ...p) => { const f = path.resolve(REPO_ROOT, root, ...p); return existsSync(f) ? readFileSync(f, "utf8") : null; };
const js = (root, ...p) => { const t = rd(root, ...p); try { return t === null ? null : JSON.parse(t); } catch { return null; } };

export function checkBuild(root, method) {
  const f = [], b = js(root, "build.json");
  if (!b) return { f: ["no build.json"], n: 0 };
  const want = [...PLANS, ...ROWS.map((r) => "row-" + r), "row"].filter((x) => x !== "row");
  for (const p of want) {
    const e = b.plans && b.plans[p];
    if (!e) { f.push(`plan copy ${p} missing`); continue; }
    if (e.exit !== 0 || !SHA.test(e.sha256 || "")) f.push(`plan copy ${p}: exit=${e.exit} sha256=${e.sha256}`);
  }
  if (method && b.method !== method) f.push(`build method=${b.method}, want ${method}`);
  return { f, n: Object.keys(b.plans || {}).length };
}

export function checkCompile(root) {
  const f = [], c = js(root, "compile.json");
  if (!c) return ["no compile.json"];
  if (c.release_flag !== false) f.push("compiled with -release");
  for (const s of ["SkTr_Proto014.psc", "SkTr_Proto014Core.psc"]) {
    const e = c.scripts && c.scripts[s];
    if (!e || e.exit !== 0 || !SHA.test(e.pex || "")) f.push(`${s} not compiled`);
  }
  const t = rd(root, "compile.txt") || "";
  if (/-release|-final/i.test(t)) f.push("compile.txt shows -release or -final");
  return f;
}

export function checkDeploy(root) {
  const f = [], d = js(root, "deploy.json");
  if (!d) return ["no deploy.json"];
  if (d.loose_scripts_in_core !== false) f.push("loose Scripts folder left in SkipTracer-work");
  const files = d.files || {};
  if (!SHA.test(files["SkipTracer-work/SkipTracer.esm"] || "")) f.push("SkipTracer.esm not deployed");
  if (!Object.keys(files).some((k) => /^SkipTracer-work\/SkipTracer - Main\.ba2$/i.test(k))) f.push("SkipTracer - Main.ba2 not deployed");
  for (const s of ["SkTr_Proto014.pex", "SkTr_Proto014Core.pex"]) if (!SHA.test(files["SkTr-Proto014/Scripts/" + s] || "")) f.push(`${s} not deployed`);
  if (!/^dev-/.test(d.package || "")) f.push(`package ${d.package} is not a build.ps1 dev package`);
  return f;
}

export function checkSessions(root) {
  const f = [];
  const b = js(root, "build.json") || { plans: {} };
  let chosen = null;
  for (const p of PLANS) {
    const dir = "session-" + p;
    const exit = rd(root, dir, "exit.txt");
    const plan = js(root, dir, "plan.json");
    const log = rd(root, dir, USER_LOG) || "";
    if (exit === null) { f.push(`${dir}: no exit.txt`); continue; }
    const reason = (exit.match(/^EXIT_REASON=(\S+)/m) || [])[1];
    const died = /\|defeat\|[^\n]*\bdead=yes\b/.test(log);
    if (reason !== "SELF" && !(p.startsWith("method-") && died)) f.push(`${dir}: EXIT_REASON=${reason}`);
    if (!/^restore_ok=yes$/m.test(exit)) f.push(`${dir}: the mod and plugin lists were not restored`);
    if (!/^overwrite_after=EMPTY$/m.test(exit)) f.push(`${dir}: MO2 overwrite not empty after the session`);
    if (!plan) { f.push(`${dir}: no plan.json`); continue; }
    if (plan.plan !== p || !SHA.test(plan.sha256 || "") || plan.sha256 !== plan.built_sha256) f.push(`${dir}: ran a plugin copy other than the one build recorded for ${p}`);
    const v = plan.values || {};
    if (v.Plan !== PLAN_OF[p]) f.push(`${dir}: plugin Plan=${v.Plan}, want ${PLAN_OF[p]}`);
    if (p === "method-a" && v.Method !== "A") f.push(`${dir}: Method=${v.Method}`);
    if (p === "method-b" && v.Method !== "B") f.push(`${dir}: Method=${v.Method}`);
    if (!p.startsWith("method-")) {
      if (chosen === null) chosen = v.Method;
      else if (v.Method !== chosen) f.push(`${dir}: Method=${v.Method}, the other sessions ran ${chosen}`);
    }
  }
  const saves = js(root, "saves.json");
  for (const s of ["SkTr_WP014_stale", "SkTr_WP014_fade"]) if (!saves || !Object.keys(saves.saves || {}).some((k) => k.startsWith(s))) f.push(`saves.json does not list ${s}`);
  return { f, chosen };
}

function controls() {
  const good = path.join(FIXTURES, "bor-evidence", "good");
  const fails = [], out = [];
  const run = (root) => ({ build: checkBuild(root, "A").f, compile: checkCompile(root), deploy: checkDeploy(root), sessions: checkSessions(root).f });
  const g = run(good);
  for (const [k, v] of Object.entries(g)) if (v.length) fails.push(`good fixture flagged in ${k}: ${v.join("; ")}`);
  const muts = loadJson(path.join(FIXTURES, "bor-evidence-controls.json")).controls;
  for (const m of muts) {
    const d = tmpDir("wp014-bor-");
    try {
      cpSync(path.resolve(REPO_ROOT, good), d, { recursive: true });
      const file = path.join(d, ...m.file.split("/"));
      const t = readFileSync(file, "utf8");
      if (!t.includes(m.find)) { fails.push(`control ${m.id}: text not found in ${m.file}`); continue; }
      writeFileSync(file, t.replace(m.find, m.replace));
      const r = run(d);
      const flagged = Object.entries(r).filter(([, v]) => v.length).map(([k]) => k).join(",");
      if (flagged !== m.mode) fails.push(`control ${m.id}: flagged in [${flagged}], want [${m.mode}]`); else out.push(`${m.id}=${m.mode}`);
    } finally { rmTree(d); }
  }
  console.log(out.join("\n"));
  finish(fails, `BOR EVIDENCE CONTROLS OK good=pass flagged=${out.length}/${muts.length}`);
}

const root = opt("--evidence", EVIDENCE);
if (has("--controls")) controls();
else if (has("--build")) { const r = checkBuild(root, opt("--method", null)); finish(r.f, `BUILD EVIDENCE OK plans=${r.n}`); }
else if (has("--compile")) finish(checkCompile(root), "COMPILE EVIDENCE OK scripts=2");
else if (has("--deploy")) finish(checkDeploy(root), "DEPLOY EVIDENCE OK");
else if (has("--sessions")) { const r = checkSessions(root); finish(r.f, `SESSIONS EVIDENCE OK sessions=${PLANS.length} method=${r.chosen}`); }
else { console.error("FAIL usage: --build|--compile|--deploy|--sessions|--controls"); process.exitCode = 2; }
