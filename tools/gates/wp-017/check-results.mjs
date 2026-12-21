#!/usr/bin/env node
// WP-017 leaf-wp-017.1: docs/parts/WP-017/gate-results.md is the part the orchestrator merges into docs/gate-results.md.
//   E_SECTION  a "## G-01", "## G-02", "## G-29" and "## G-35" section each;
//   E_QUESTION G-01, G-02 and G-29 each ask a "Yes/No/Partial" question that the bor run answers, and say what Yes,
//              Partial and No mean and the fallback (No = ...);
//   E_GATEREF  every bor gate (B<n>) the file cites is a gate of tests/gates/WP-017/leaf-wp-017.2.md;
//   E_G35      G-35 is marked Answered and points at g35-poster-scripts.md;
//   E_ITEM     G-29 records that the item route is taken for the home-ship card (plan/01 G-29 fallback).
// (default) -> "RESULTS PART OK sections=4 questions=3 gaterefs=<n>"
// --controls: one edit each on a temp copy must be flagged with its code; the unedited copy passes.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const DOC = path.join(REPO, "docs", "parts", "WP-017", "gate-results.md");
const LEDGER = path.join(REPO, "tests", "gates", "WP-017", "leaf-wp-017.2.md");

function sections(doc) {
  const out = {};
  for (const m of doc.matchAll(/^## (G-\d+)([^\n]*)\n([\s\S]*?)(?=^## |$(?![\s\S]))/gm)) out[m[1]] = { head: m[2], body: m[3] };
  return out;
}

export function judge(doc, ledger) {
  const f = [];
  const d = doc.replace(/\r\n/g, "\n");
  const s = sections(d);
  for (const g of ["G-01", "G-02", "G-29", "G-35"]) if (!s[g]) f.push(["E_SECTION", `no ## ${g} section`]);
  let q = 0;
  for (const g of ["G-01", "G-02", "G-29"]) {
    if (!s[g]) continue;
    const b = s[g].body.replace(/\s+/g, " ");
    if (!/Yes\/No\/Partial: [^?]+\?/.test(b) || !/Yes = /.test(b) || !/Partial = /.test(b) || !/No = [^.]*fallback/.test(b))
      f.push(["E_QUESTION", `${g} has no Yes/No/Partial question with Yes, Partial and No (with the fallback) spelled out`]);
    else q++;
  }
  if (s["G-35"] && (!/Answered/.test(s["G-35"].head) || !/g35-poster-scripts\.md/.test(s["G-35"].body))) f.push(["E_G35", "G-35 is not marked Answered with its summary"]);
  if (s["G-29"] && !/item route is taken/.test(s["G-29"].body.replace(/\s+/g, " "))) f.push(["E_ITEM", "G-29 does not record the item route for the home-ship card"]);
  const gates = new Set([...ledger.matchAll(/^- \[[ x]\] (B\d+):/gm)].map((m) => m[1]));
  const refs = new Set([...d.matchAll(/\bB(\d+)\b/g)].map((m) => "B" + m[1]));
  for (const r of refs) if (!gates.has(r)) f.push(["E_GATEREF", `cites ${r}, which leaf-wp-017.2 does not have`]);
  return { findings: f, q, refs: refs.size };
}

const CONTROLS = [
  ["no-question", "E_QUESTION", (s) => s.replace("Question for the bor run: *Yes/No/Partial: does", "Question for the bor run: *does")],
  ["bad-gateref", "E_GATEREF", (s) => s.replace("Yes = B11, B14, B18 met", "Yes = B11, B14, B48 met")],
  ["g35-open", "E_G35", (s) => s.replace("## G-35 poster script sources (cloud): **Answered**", "## G-35 poster script sources (cloud): **Open**")],
  ["no-item-route", "E_ITEM", (s) => s.replace("the plan's item route is taken", "the plan's item route is considered")],
  ["section-gone", "E_SECTION", (s) => s.replace("## G-02 ", "## G-2 ")],
];

const ledger = fs.readFileSync(LEDGER, "utf8").replace(/\r\n/g, "\n");
const real = fs.readFileSync(DOC, "utf8").replace(/\r\n/g, "\n");
if (process.argv.includes("--controls")) {
  let bad = 0;
  const out = [];
  for (const [c, t] of judge(real, ledger).findings) { bad++; console.error(`FAIL: clean copy ${c} ${t}`); }
  for (const [id, code, edit] of CONTROLS) {
    const s = edit(real);
    const codes = s === real ? [] : judge(s, ledger).findings.map((x) => x[0]);
    if (!codes.includes(code)) { bad++; console.error(`FAIL: control ${id} not flagged with ${code}`); continue; }
    out.push(`${id}=${code}`);
  }
  if (bad) process.exit(1);
  console.log(`RESULTS CONTROLS ${out.join(" ")} clean=pass`);
} else {
  const r = judge(real, ledger);
  for (const [c, t] of r.findings) console.error(`FAIL: ${c} ${t}`);
  if (r.findings.length) process.exit(1);
  console.log(`RESULTS PART OK sections=4 questions=${r.q} gaterefs=${r.refs}`);
}
