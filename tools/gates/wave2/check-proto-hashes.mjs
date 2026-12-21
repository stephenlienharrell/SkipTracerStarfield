#!/usr/bin/env node
// leaf-wave2-integrate.1 G4/G4c: every wave-2 dev-only prototype plugin built by tools/records builds byte-identical
// (same sha256 per output plugin) with the merged generator as with its own branch's generator, so the PC evidence each
// branch records for its prototype stays valid on the merged tree.
// Each side is a full tree: the branch tip as merged (lib.mjs BRANCHES, pinned) and the merged checkout (tracked files
// of the working tree). Each tree builds with its own generator (sktr_records.py build --frozen, the config's own spec
// dir and lock); WP-017's stand-in masters are written by the branch tree's own ProtoBuildTests and used for both sides;
// the WP-011 and WP-012 prototypes that copy vanilla records use a stand-in Starfield.esm made from the merged plan
// (lib.mjs standinCopy), also the same for both sides.
//   --only WP-0NN[,..]  restrict to some work packages (debugging)
//   --table <file>      also write the hash table as JSON
//   --control           positive control: the merged side built from a copy of the merged tree whose WP-201 prototype
//                       spec has one value edited (a timer seconds value) must differ (E_HASH_DIFF), and a build whose
//                       generator exits non-zero (a config naming a missing spec dir) must be flagged (E_BUILD);
//                       prints PROTO HASH CONTROL FLAGGED E_HASH_DIFF,E_BUILD
// Prints one line per plugin, then PROTO HASHES IDENTICAL plugins=<n> configs=<m>.
import fs from "node:fs";
import path from "node:path";
import { REPO, BRANCHES, PROTOS, OWN_TOOLS, git, exportTree, buildIn, standin017, standinCopy, tmpDir, tailOf } from "./lib.mjs";

const argv = process.argv.slice(2);
const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
const only = opt("--only") ? opt("--only").split(",") : null;
const control = argv.includes("--control");
const tip = Object.fromEntries(BRANCHES);
const work = tmpDir("sktr-wave2-proto-");
const fails = [];
const rows = [];
try {
  const merged = path.join(work, "merged");
  exportTree("WORKTREE", merged);
  const trees = {};
  const treeOf = (branch) => {
    if (!trees[branch]) { trees[branch] = path.join(work, branch); exportTree(tip[branch], trees[branch]); }
    return trees[branch];
  };
  if (control) {
    const flagged = [];
    // 1. a one-value spec edit on the merged side must change the hash
    const [wp, branch, cfg] = PROTOS.find((p) => p[0] === "WP-201");
    const mut = path.join(work, "mutant");
    exportTree("WORKTREE", mut);
    const specDir = path.join(mut, "tests", "gates", "WP-201", "bor", "proto", "records");
    const spec = fs.readdirSync(specDir).filter((f) => /\.ya?ml$/.test(f)).map((f) => path.join(specDir, f))
      .find((f) => /maxSeconds:\s*\d/.test(fs.readFileSync(f, "utf8")));
    if (!spec) throw new Error("control: no WP-201 spec with a maxSeconds value");
    const text = fs.readFileSync(spec, "utf8");
    fs.writeFileSync(spec, text.replace(/maxSeconds:\s*(\d+(?:\.\d+)?)/, (m, v) => `maxSeconds: ${Number(v) + 1}`));
    const a = buildIn(treeOf(branch), cfg, "none"), b = buildIn(mut, cfg, "none");
    if (!a.ok || !b.ok) throw new Error(`control build failed: ${tailOf(a.ok ? b.log : a.log)}`);
    if (Object.keys(a.files).some((f) => a.files[f] !== b.files[f])) flagged.push("E_HASH_DIFF");
    // 2. a failing generator run is flagged, never read as "no plugins, nothing differs"
    const badCfgPath = path.join(mut, "tests", "gates", "WP-201", "bor", "proto", "bad.config.json");
    const badCfg = JSON.parse(fs.readFileSync(path.join(mut, cfg), "utf8"));
    badCfg.specDir = "tests/gates/WP-201/bor/proto/no-such-dir";
    fs.writeFileSync(badCfgPath, JSON.stringify(badCfg, null, 1));
    const c = buildIn(mut, path.relative(mut, badCfgPath), "none");
    if (!c.ok) flagged.push("E_BUILD");
    if (flagged.join(",") !== "E_HASH_DIFF,E_BUILD") { console.error("FAIL control flagged only: " + flagged.join(",")); process.exitCode = 1; }
    else console.log("PROTO HASH CONTROL FLAGGED E_HASH_DIFF,E_BUILD");
  } else {
    let standin = null;
    for (const [wp, branch, cfg, data] of PROTOS) {
      if (only && !only.includes(wp)) continue;
      const bt = treeOf(branch);
      let d = data;
      if (data === "standin017") {
        if (!standin) { standin = path.join(work, "standin017"); fs.mkdirSync(standin); standin017(bt, standin); }
        d = standin;
      } else if (data === "standinCopy") {
        d = standinCopy(merged, cfg, path.join(work, "standin-" + rows.length + "-" + wp)).dir;
      }
      const a = buildIn(bt, cfg, d), b = buildIn(merged, cfg, d);
      if (!a.ok) { fails.push(`E_BUILD ${wp} ${cfg} on ${branch}: ${tailOf(a.log)}`); continue; }
      if (!b.ok) { fails.push(`E_BUILD ${wp} ${cfg} on the merged tree: ${tailOf(b.log)}`); continue; }
      const names = [...new Set([...Object.keys(a.files), ...Object.keys(b.files)])].sort();
      for (const f of names) {
        const same = a.files[f] && a.files[f] === b.files[f];
        rows.push({ wp, branch, tip: tip[branch], config: cfg, plugin: f, branchSha256: a.files[f] || null, mergedSha256: b.files[f] || null, identical: !!same });
        console.log(`${same ? "SAME" : "DIFF"} ${wp} ${f} branch=${(a.files[f] || "-").slice(0, 16)} merged=${(b.files[f] || "-").slice(0, 16)} (${cfg})`);
        if (!same) fails.push(`E_HASH_DIFF ${wp} ${f} (${cfg})`);
      }
    }
    // Plugins written by a WP's own tool rather than tools/records (WP-015 ships, WP-016 ship tool): the tool and its
    // inputs are byte-identical between the branch tip and the merged tree, so their builds cannot differ.
    for (const [wp, branch, paths] of OWN_TOOLS) {
      if (only && !only.includes(wp)) continue;
      const d = git(["diff", "--stat", tip[branch], "--", ...paths]);
      const wt = git(["status", "--porcelain", "--", ...paths]);
      if (d.code !== 0 || d.out.trim() || wt.out.trim()) fails.push(`E_TOOL_DIFF ${wp}: ${(d.out + wt.out + d.err).trim().split(/\r?\n/).slice(-2).join(" | ")}`);
      else console.log(`TOOL SAME ${wp} ${paths.join(" ")} (${tip[branch]})`);
    }
    if (opt("--table")) fs.writeFileSync(opt("--table"), JSON.stringify({ format: "sktr-wave2-proto-hashes/1", rows }, null, 1) + "\n");
    const configs = new Set(rows.map((r) => r.config)).size;
    if (!rows.length) fails.push("E_EMPTY: no prototype built");
    if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exitCode = 1; }
    else console.log(`PROTO HASHES IDENTICAL plugins=${rows.length} configs=${configs}`);
  }
} catch (e) {
  console.error("FAIL " + e.message); process.exitCode = 1;
} finally {
  if (!argv.includes("--keep")) fs.rmSync(work, { recursive: true, force: true }); else console.log("kept " + work);
}
