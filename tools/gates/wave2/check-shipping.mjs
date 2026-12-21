#!/usr/bin/env node
// leaf-wave2-integrate.1 G5/G5c: the shipping plugin is untouched by wave 2 and the FormID blocks do not overlap.
//   - plugin/ (specs, frozen lock formids.lock.json, harvest manifest) is byte-identical to the base a68793d;
//   - the frozen plan of tools/records/records.config.json made by the merged generator equals the plan the base's
//     generator makes from the same specs (both `sktr_records.py plan --frozen`), with records=81 and the lock unchanged,
//     and the plugin both generators build from it (build --frozen, no navmesh, a stand-in Starfield.esm for the copied
//     debug terminal: lib.mjs standinCopy) has the same sha256;
//   - the navmesh-aware build (tools/build.ps1, tools/build.config.example.json navmeshFrom/navmeshBlock) is exactly
//     wp-006-fixes-b21's (f632d37), and the example config still names navmeshBlock WP-006;
//   - records.config.json "blocks": every block lies inside firstFormId..lastFormId, first <= last, no two overlap, and
//     every wave-2 WP that reserved a block on its branch still has it (same range).
// Prints SHIPPING UNCHANGED records=81 blocks=<n> overlaps=0.
//   --control: a blocks object with WP-012 moved onto WP-011's range (E_OVERLAP), and a merged-tree copy whose
//   plugin/records/core.yaml has one Global value edited (E_PLAN_DIFF) must be flagged;
//   prints SHIPPING CONTROL FLAGGED E_OVERLAP,E_PLAN_DIFF
import fs from "node:fs";
import path from "node:path";
import { REPO, BASE, BRANCHES, git, run, PY, exportTree, tmpDir, tailOf, buildIn, standinCopy } from "./lib.mjs";

const B21 = Object.fromEntries(BRANCHES)["wp-006-fixes-b21"];
const control = process.argv.includes("--control");
const hex = (s) => parseInt(s, 16);

export function blockProblems(cfg) {
  const out = [];
  const lo = hex(cfg.firstFormId), hi = hex(cfg.lastFormId);
  const bl = Object.entries(cfg.blocks || {}).map(([k, b]) => [k, hex(b.first), hex(b.last)]).sort((a, b) => a[1] - b[1]);
  for (const [k, a, b] of bl) {
    if (!(a <= b)) out.push(`E_RANGE ${k}: first > last`);
    if (a < lo || b > hi) out.push(`E_RANGE ${k}: outside ${cfg.firstFormId}-${cfg.lastFormId}`);
  }
  for (let i = 1; i < bl.length; i++) if (bl[i][1] <= bl[i - 1][2]) out.push(`E_OVERLAP ${bl[i - 1][0]} ${bl[i][0]}`);
  return { problems: out, n: bl.length };
}

function plan(tree, out) {
  const r = run(PY(), ["-X", "utf8", path.join(tree, "tools", "records", "sktr_records.py"), "--config", path.join(tree, "tools", "records", "records.config.json"),
    "plan", "--frozen", "--out", out], { cwd: tree, timeout: 600000 });
  if (r.code !== 0) throw new Error(`plan in ${path.basename(tree)}: ${tailOf(r.all)}`);
  return { text: fs.readFileSync(out, "utf8"), line: (/^PLAN OK [^\n]*/m.exec(r.out) || [""])[0] };
}

const work = tmpDir("sktr-wave2-ship-");
const fails = [];
try {
  const cfg = JSON.parse(fs.readFileSync(path.join(REPO, "tools", "records", "records.config.json"), "utf8"));
  const base = path.join(work, "base"), merged = path.join(work, "merged");
  exportTree(BASE, base);
  exportTree("WORKTREE", merged);
  if (control) {
    const seen = [];
    const bad = JSON.parse(JSON.stringify(cfg));
    bad.blocks["WP-012"] = { ...bad.blocks["WP-012"], first: bad.blocks["WP-011"].first, last: bad.blocks["WP-011"].last };
    if (blockProblems(bad).problems.some((p) => p.startsWith("E_OVERLAP"))) seen.push("E_OVERLAP");
    const core = path.join(merged, "plugin", "records", "core.yaml");
    const t = fs.readFileSync(core, "utf8");
    const m = /^(\s+value:\s*)(-?\d+(?:\.\d+)?)\s*$/m.exec(t);
    if (!m) throw new Error("control: no numeric value: line in core.yaml");
    fs.writeFileSync(core, t.replace(m[0], m[1] + String(Number(m[2]) + 1)));
    if (plan(base, path.join(work, "pb.json")).text !== plan(merged, path.join(work, "pm.json")).text) seen.push("E_PLAN_DIFF");
    if (seen.join(",") !== "E_OVERLAP,E_PLAN_DIFF") { console.error("FAIL control flagged only: " + seen.join(",")); process.exitCode = 1; }
    else console.log("SHIPPING CONTROL FLAGGED E_OVERLAP,E_PLAN_DIFF");
  } else {
    const d = git(["diff", "--stat", BASE, "--", "plugin"]), s = git(["status", "--porcelain", "--", "plugin"]);
    if (d.out.trim() || s.out.trim() || d.code !== 0) fails.push("E_PLUGIN_DIFF: plugin/ differs from " + BASE + ": " + (d.out + s.out).trim().split(/\r?\n/).slice(-2).join(" | "));
    const pb = plan(base, path.join(work, "pb.json")), pm = plan(merged, path.join(work, "pm.json"));
    if (pb.text !== pm.text) fails.push("E_PLAN_DIFF: the merged generator plans the shipping plugin differently from the base generator");
    const rec = /records=(\d+)/.exec(pm.line);
    if (!rec || rec[1] !== "81") fails.push(`E_RECORDS: ${pm.line}`);
    if (!/lockChanged=false/.test(pm.line)) fails.push(`E_LOCK: ${pm.line}`);
    console.log("plan base:   " + pb.line);
    console.log("plan merged: " + pm.line);
    const cfgRel = "tools/records/records.config.json";
    const sd = standinCopy(merged, cfgRel, path.join(work, "standin-ship")).dir;
    const bb = buildIn(base, cfgRel, sd), bm = buildIn(merged, cfgRel, sd);
    if (!bb.ok || !bm.ok) fails.push("E_BUILD: " + tailOf(bb.ok ? bm.log : bb.log));
    else {
      const names = [...new Set([...Object.keys(bb.files), ...Object.keys(bm.files)])].sort();
      for (const f of names) {
        console.log(`${bb.files[f] === bm.files[f] ? "SAME" : "DIFF"} ${f} base=${(bb.files[f] || "-").slice(0, 16)} merged=${(bm.files[f] || "-").slice(0, 16)}`);
        if (bb.files[f] !== bm.files[f]) fails.push(`E_BUILD_DIFF ${f}`);
      }
    }
    const n = git(["diff", "--stat", B21, "--", "tools/build.ps1", "tools/build.config.example.json"]);
    const ns = git(["status", "--porcelain", "--", "tools/build.ps1", "tools/build.config.example.json"]);
    if (n.out.trim() || ns.out.trim() || n.code !== 0) fails.push("E_NAVMESH_BUILD: tools/build.ps1 or the example config differs from wp-006-fixes-b21 " + B21);
    const ex = JSON.parse(fs.readFileSync(path.join(REPO, "tools", "build.config.example.json"), "utf8"));
    if (ex.navmeshBlock !== "WP-006" || !ex.navmeshFrom) fails.push("E_NAVMESH_BUILD: example config lacks navmeshFrom / navmeshBlock WP-006");
    else console.log(`navmesh: navmeshFrom=${ex.navmeshFrom} navmeshBlock=${ex.navmeshBlock} (as ${B21})`);
    const bp = blockProblems(cfg);
    fails.push(...bp.problems);
    for (const [, tip] of BRANCHES) {
      const t = git(["show", `${tip}:tools/records/records.config.json`]);
      if (t.code !== 0) continue;
      for (const [k, b] of Object.entries(JSON.parse(t.out).blocks || {})) {
        const m = cfg.blocks[k];
        if (!m || m.first !== b.first || m.last !== b.last) fails.push(`E_BLOCK_LOST ${k} (${b.first}-${b.last}, ${tip})`);
      }
    }
    console.log("blocks: " + Object.entries(cfg.blocks).map(([k, b]) => `${k}=${b.first}-${b.last}`).join(" "));
    if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exitCode = 1; }
    else console.log(`SHIPPING UNCHANGED records=${rec[1]} blocks=${bp.n} overlaps=0`);
  }
} catch (e) {
  console.error("FAIL " + e.message); process.exitCode = 1;
} finally { fs.rmSync(work, { recursive: true, force: true }); }
