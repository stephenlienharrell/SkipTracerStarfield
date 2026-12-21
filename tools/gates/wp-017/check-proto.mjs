#!/usr/bin/env node
// WP-017 leaf-wp-017.1 G2/G2c: the two prototype plugins as the generator's own planner reads them (frozen locks).
//   (default)  plans A (SkTr_Proto_WP017) and B (SkTr_Proto_WP017b) with their frozen locks (no FormID changes) and
//              their dev-only configs; the committed plan fixtures the C# build test reads (tests/gates/WP-017/
//              fixtures/proto-plan.json, protob-plan.json) equal the fresh plans; then proto-lib.mjs judgeProto:
//              every FormID in WP-017's block 001300-0013FF; every Copy copies a Starfield.esm/SFBGS003.esm record;
//              every node names a vanilla branch and, as previous sibling, that branch's last child among
//              Starfield.esm + SFBGS003.esm recomputed from the xEdit export fixture (or our own node under the same
//              branch), starts only our quests, and an event keyword of ours; one own-keyword node per branch per
//              plugin (A also one shared-keyword node); A and B append after the same vanilla node; the harness
//              quest is start-game, its properties are in name order and equal the script's declared Auto
//              properties, and its B ids are B's lock; the poster quest sets every Mandatory property of the
//              vanilla SFBGS003_WantedPosterQuestScript without a default, only declared ones, stage numbers it has,
//              our MISC copies and the system quest 007A0E.
//              -> "PROTO SPECS OK records=A<n>+B<n> nodes=<n> copies=<n>"
//   --controls positive controls: each committed one-line edit of the real specs (tests/gates/WP-017/fixtures/
//              proto-mutations.json) is flagged with its code; an edit of a comment passes.
import path from "node:path";
import { mkdirSync, readdirSync, writeFileSync, copyFileSync } from "node:fs";
import { makePlan, loadJson, readText, fromRoot, has, finish, tmpDir, rmTree, rp, lf, exists, PROTO_A, PROTO_B, HARNESS_PSC, CHILDREN } from "./lib.mjs";
import { judgeProto } from "./proto-lib.mjs";

const POSTER_PSC = fromRoot("tools", "papyrus-check", ".cache", "vanilla", "Scripts", "Source", "SFBGS003", "SFBGS003_WantedPosterQuestScript.psc");

function judge(dirA, dirB, harnessText, checkFixtures) {
  const fails = [];
  const pa = makePlan({ specs: dirA, lock: PROTO_A.lock, config: PROTO_A.config });
  const pb = makePlan({ specs: dirB, lock: PROTO_B.lock, config: PROTO_B.config });
  for (const [t, p] of [["A", pa], ["B", pb]]) {
    if (p.error) fails.push(["E_PLAN", `${t}: ${p.error}`]);
    else if (!/lockChanged=false/.test(p.out)) fails.push(["E_PLAN", `${t}: ${p.out}`]);
  }
  if (pa.error || pb.error) return { fails };
  if (checkFixtures) {
    for (const [t, p, fx] of [["A", pa, PROTO_A.plan], ["B", pb, PROTO_B.plan]]) {
      if (JSON.stringify(loadJson(fx)) !== JSON.stringify(p.plan)) fails.push(["E_FIXTURE", `${fx} differs from the fresh plan ${t} (regenerate it)`]);
    }
  }
  const posterPsc = exists(POSTER_PSC) ? readText(POSTER_PSC) : null;
  const j = judgeProto(pa.plan, pb.plan, harnessText, posterPsc, loadJson(CHILDREN));
  return { fails: fails.concat(j.findings), plans: [pa.plan, pb.plan], facts: j.facts };
}

function copyDir(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const n of readdirSync(src)) copyFileSync(path.join(src, n), path.join(dst, n));
}

if (has("--controls")) {
  const muts = loadJson("tests/gates/WP-017/fixtures/proto-mutations.json").mutations;
  const harness = lf(readText(rp(HARNESS_PSC)));
  const out = [];
  const fails = [];
  for (const m of muts) {
    const d = tmpDir("sktr-wp017-mut-");
    try {
      copyDir(rp(PROTO_A.specs), path.join(d, "a"));
      copyDir(rp(PROTO_B.specs), path.join(d, "b"));
      let h = harness;
      let applied = true;
      for (const e of m.edits) {
        if (e.target === "harness") { if (!h.includes(e.find)) applied = false; h = h.replace(e.find, e.replace); continue; }
        const file = path.join(d, e.target, e.file);
        const t = lf(readText(file));
        if (!t.includes(e.find)) applied = false;
        writeFileSync(file, t.replace(e.find, e.replace));
      }
      if (!applied) { fails.push(`${m.id}: an edit's text is not in the real file`); continue; }
      const r = judge(path.join(d, "a"), path.join(d, "b"), h, false);
      const codes = [...new Set(r.fails.map((x) => x[0]))];
      if (m.expect === "pass") {
        out.push(`${m.id}=${codes.length ? "flagged" : "pass"}`);
        if (codes.length) fails.push(`${m.id}: the comment edit is flagged ${r.fails.map((x) => x.join(" ")).join("; ")}`);
      } else {
        const ok = codes.includes(m.expect);
        out.push(`${m.id}=${ok ? m.expect : "missed"}`);
        if (!ok) fails.push(`${m.id}: want ${m.expect}, got ${codes.join(",") || "nothing"}`);
      }
    } finally { rmTree(d); }
  }
  finish(fails, "PROTO CONTROLS " + out.join(" "));
} else {
  const r = judge(PROTO_A.specs, PROTO_B.specs, lf(readText(rp(HARNESS_PSC))), true);
  finish(r.fails.map((x) => x.join(" ")), r.plans ? `PROTO SPECS OK records=A${r.plans[0].records.length}+B${r.plans[1].records.length} nodes=${r.facts.nodes} copies=${r.facts.copies}` : "");
}
