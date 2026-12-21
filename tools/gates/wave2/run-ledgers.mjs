#!/usr/bin/env node
// leaf-wave2-integrate.1 G1 producer: re-runs every ledger of ledgers.mjs LEDGERS on this tree with
//   node tools/gates/wp-200/redact-gate-check.mjs --root . --cwd . --reverify --approve --timeout 900 .unlazy/m0/gates/<ledger> --out <txt>
// (the ledger copied there from its committed file first; the wrapper runs gate-check on a temp copy of it), one at a
// time, and writes
// tests/gates/WAVE2/evidence/ledgers/<name>.txt plus index.json (source hash of the tree, each output's sha256 and the
// judged counts). Prints one line per ledger and LEDGERS RUN n=<n>. [--only leaf-wp-0NN.1,...] re-runs some only (the
// index keeps the other entries, which the checker then finds stale if the tree changed).
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { REPO, sha256 } from "./lib.mjs";
import { LEDGERS, EVIDENCE_DIR, sourceHash, judge } from "./ledgers.mjs";

const argv = process.argv.slice(2);
const oi = argv.indexOf("--only");
const only = oi >= 0 ? argv[oi + 1].split(",") : null;
const dir = path.join(REPO, EVIDENCE_DIR);
fs.mkdirSync(dir, { recursive: true });
const idxPath = path.join(dir, "index.json");
const idx = fs.existsSync(idxPath) ? JSON.parse(fs.readFileSync(idxPath, "utf8")) : { format: "sktr-wave2-ledger-runs/1", ledgers: {} };
const src = sourceHash();
for (const L of LEDGERS) {
  const name = path.basename(L, ".md");
  if (only && !only.includes(name)) continue;
  const out = path.join(dir, name + ".txt");
  // run from an untracked copy under .unlazy/m0/gates (refreshed from the committed ledger): the wrapper writes a bor
  // ledger (leaf-*.2.md, e.g. leaf-wp-141.2) back after the run, which must not touch the committed file here; CHECKs
  // that compare the .unlazy copy with the committed ledger (G0c) need it fresh anyway.
  const copy = path.join(".unlazy", "m0", "gates", name + ".md");
  fs.mkdirSync(path.join(REPO, ".unlazy", "m0", "gates"), { recursive: true });
  fs.copyFileSync(path.join(REPO, L), path.join(REPO, copy));
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [path.join(REPO, "tools", "gates", "wp-200", "redact-gate-check.mjs"), "--root", ".", "--cwd", ".",
    "--reverify", "--approve", "--timeout", "900", copy, "--out", out], { cwd: REPO, encoding: "utf8", maxBuffer: 1 << 28, windowsHide: true });
  const text = fs.existsSync(out) ? fs.readFileSync(out, "utf8").replace(/\r\n/g, "\n") : "";
  const j = judge(name, fs.readFileSync(path.join(REPO, L), "utf8"), text);
  idx.ledgers[name] = { ledger: L, sourceSha256: src, outputSha256: sha256(text), exit: r.status, met: j.met, total: j.total, unmet: j.unmet,
    seconds: Math.round((Date.now() - t0) / 1000) };
  idx.sourceSha256 = src;
  fs.writeFileSync(idxPath, JSON.stringify(idx, null, 1) + "\n"); // after each ledger, so an interrupted run keeps its results
  console.log(`${j.ok ? "OK  " : "BAD "} ${name} ${j.met}/${j.total}${j.unmet.length ? " unmet=" + j.unmet.join(",") : ""} exit=${r.status}${j.problems.length ? " " + j.problems.join("; ") : ""}`);
}
idx.sourceSha256 = src;
fs.writeFileSync(idxPath, JSON.stringify(idx, null, 1) + "\n");
// the runs must leave the tree as they found it (a gate or wrapper that rewrote a tracked file would make the evidence
// describe a tree that never existed)
const after = sourceHash();
if (after !== src) { console.error(`FAIL the tree changed during the runs: source ${src.slice(0, 12)} -> ${after.slice(0, 12)}`); process.exit(1); }
console.log(`LEDGERS RUN n=${Object.keys(idx.ledgers).length}`);
