#!/usr/bin/env node
// leaf-wp-200.1 G17: the committed ledger copy has the same gates as the working ledger: same ids in the same order with
// the same CHECK and EXPECT lines (EVIDENCE lines and ticks may differ). Prints LEDGER COPY OK gates=<n>.
import path from "node:path";
import { REPO_ROOT, readText, finish } from "./lib.mjs";

const [a, b] = process.argv.slice(2).map((p) => path.resolve(REPO_ROOT, p));
const gates = (file) => {
  const out = [];
  let cur = null;
  for (const l of readText(file).split(/\r?\n/)) {
    const g = /^- \[[ x~-]\] (G\w+):/.exec(l);
    if (g) { cur = { id: g[1], check: null, expect: null }; out.push(cur); continue; }
    const c = /^\s+(CHECK|EXPECT): (.*)$/.exec(l);
    if (c && cur) cur[c[1].toLowerCase()] = c[2];
  }
  return out;
};
const fails = [];
const ga = gates(a), gb = gates(b);
if (!ga.length) fails.push("no gates in the working ledger");
if (JSON.stringify(ga) !== JSON.stringify(gb)) {
  for (let i = 0; i < Math.max(ga.length, gb.length); i++) if (JSON.stringify(ga[i]) !== JSON.stringify(gb[i])) fails.push(`gate ${i + 1}: ${JSON.stringify(ga[i])} vs ${JSON.stringify(gb[i])}`);
}
finish(fails, `LEDGER COPY OK gates=${ga.length}`);
