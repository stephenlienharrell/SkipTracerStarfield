#!/usr/bin/env node
// leaf-wp-028.1:G1, G3, G4, G5 (and WP-135 on the final file).
//
//   node tools/gates/wp-028/check-claims.mjs --rule coverage|not-all-met --snapshot <claims-snapshot.txt> <doc.md>
//   node tools/gates/wp-028/check-claims.mjs --rule <rule> --snapshot <snap> --must-flag <fixture.md>
//
// Reads each "Claim IDs:" line of the document and the element table that follows it
// (columns: Element | What the claim needs | Our design | Firmness | Reason | What keeps us outside | Evidence).
//
// coverage (G1): every snapshot claim ID is on exactly one "Claim IDs:" line and no unknown ID is; the table
//   after it lists exactly the snapshot's element labels, once each; every row's "Our design" is "met" or
//   "not met" and its Reason has at least 6 words; every "not met" row has Firmness "firm" or "grey", names what
//   keeps us outside (a D-ID, a D24 rule, a DA or a DR id) and evidence (an F-ID or a WP-ID); the summary table
//   has one row per claim whose met / not-met counts equal the element table and whose Result agrees; and every
//   dependent-claim group of the snapshot is the first cell of a table row. Prints CLAIM ROWS OK.
// not-all-met (G4): every snapshot claim has a parsed element table, and no table marks every element "met".
//   Prints NO CLAIM FULLY MET.
// --must-flag (G3, G5): runs the rule on the fixture and prints CONTROL FLAGGED only if it fails for the
//   rule's own reasons (coverage: [missing-element] and [no-reason]; not-all-met: [fully-met]).
import { existsSync } from "node:fs";
import { readLines, norm, normLabel, cells, isSeparator, wordCount, bodyLines, finish, finishControl, run, resolveArg } from "./lib.mjs";

const MIN_REASON_WORDS = 6;
const KEEP_RE = /\bD\d{2,3}\b|\bD24-R\d\b|\bDA-\d{2}\b|\bDR-\d+\b/;
const EVIDENCE_RE = /\bF-\d{2}\b|\bWP-\d{3}\b/;

function parseArgs(argv) {
  const out = { rule: null, snapshot: null, doc: null, mustFlag: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--rule") out.rule = argv[++i];
    else if (a === "--snapshot") out.snapshot = argv[++i];
    else if (a === "--must-flag") out.mustFlag = argv[++i];
    else if (!out.doc && !a.startsWith("--")) out.doc = a;
    else throw new Error("unexpected argument " + a);
  }
  if (!["coverage", "not-all-met"].includes(out.rule)) throw new Error("--rule must be coverage or not-all-met");
  if (!out.snapshot) throw new Error("--snapshot is required");
  if (!out.doc && !out.mustFlag) throw new Error("name the document, or --must-flag <fixture>");
  return out;
}

function readSnapshot(file) {
  const claims = [];
  const groups = [];
  for (const line of readLines(file)) {
    if (line.startsWith("CLAIM|")) {
      const [, id, labels] = line.split("|");
      claims.push({ id, labels: labels.split(",").map(normLabel) });
    } else if (line.startsWith("GROUP|")) groups.push(norm(line.slice(6)));
  }
  if (claims.length === 0) throw new Error("snapshot lists no claims");
  return { claims, groups };
}

// Parse every "Claim IDs:" block and its element table.
function parseDoc(lines) {
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    const m = /^Claim IDs:\s*(.*)$/.exec(lines[i].trim());
    if (!m) continue;
    const ids = [...m[1].matchAll(/`([^`]+)`/g)].map((x) => x[1]);
    let header = null;
    const rows = [];
    for (let k = i + 1; k < lines.length && !/^#{1,6}\s/.test(lines[k]) && !/^Claim IDs:/.test(lines[k].trim()); k++) {
      const c = cells(lines[k]);
      if (!c) { if (header && rows.length) break; continue; }
      if (!header) { header = c.map((h) => norm(h).toLowerCase()); continue; }
      if (isSeparator(c)) continue;
      rows.push(c);
    }
    const col = (name) => (header ? header.indexOf(name) : -1);
    const idx = { label: col("element"), design: col("our design"), firm: col("firmness"), reason: col("reason"),
      keep: col("what keeps us outside"), evidence: col("evidence") };
    blocks.push({ line: i + 1, ids, idx, rows: rows.map((r) => ({
      label: normLabel(r[idx.label] ?? ""),
      design: norm(r[idx.design] ?? "").toLowerCase(),
      firm: norm(r[idx.firm] ?? "").toLowerCase(),
      reason: r[idx.reason] ?? "",
      keep: r[idx.keep] ?? "",
      evidence: r[idx.evidence] ?? "",
    })) });
  }
  return blocks;
}

function check(rule, snap, docFile) {
  const failures = [];
  if (!existsSync(docFile)) throw new Error("document not found: " + docFile);
  const lines = bodyLines(readLines(docFile));
  const blocks = parseDoc(lines);
  const known = new Set(snap.claims.map((c) => c.id));

  const blockOf = new Map();
  for (const b of blocks) {
    for (const id of b.ids) {
      if (!known.has(id)) failures.push("[unknown-claim] line " + b.line + " names " + id + ", which is not in the snapshot");
      if (blockOf.has(id)) failures.push("[duplicate-claim] " + id + " is on more than one Claim IDs line");
      blockOf.set(id, b);
    }
  }

  for (const claim of snap.claims) {
    const b = blockOf.get(claim.id);
    if (!b) { failures.push("[missing-claim] " + claim.id + " has no Claim IDs line and table"); continue; }
    if (Object.values(b.idx).some((v) => v < 0)) { failures.push("[bad-table] the table for " + claim.id + " lacks a required column"); continue; }
    if (rule === "not-all-met") {
      if (b.rows.length === 0) failures.push("[no-table] " + claim.id + " has no element rows");
      else if (b.rows.every((r) => r.design === "met")) failures.push("[fully-met] every element of " + claim.id + " is marked met");
      continue;
    }
    const seen = new Map();
    for (const r of b.rows) {
      if (seen.has(r.label)) failures.push("[duplicate-element] " + claim.id + " lists element " + r.label + " twice");
      seen.set(r.label, r);
      if (!claim.labels.includes(r.label)) failures.push("[extra-element] " + claim.id + " lists " + r.label + ", not an element of the claim");
    }
    for (const label of claim.labels) {
      const r = seen.get(label);
      if (!r) { failures.push("[missing-element] " + claim.id + " has no row for element " + label); continue; }
      if (r.design !== "met" && r.design !== "not met") failures.push("[bad-mark] " + claim.id + " " + label + ' is marked "' + r.design + '", not met or not met');
      if (wordCount(r.reason) < MIN_REASON_WORDS) failures.push("[no-reason] " + claim.id + " " + label + " has a reason of " + wordCount(r.reason) + " words");
      if (r.design === "not met") {
        if (r.firm !== "firm" && r.firm !== "grey") failures.push("[bad-firmness] " + claim.id + " " + label + ' firmness "' + r.firm + '"');
        if (!KEEP_RE.test(r.keep)) failures.push("[no-keep] " + claim.id + " " + label + " names no D-ID, D24 rule, DA or DR that keeps us outside");
        if (!EVIDENCE_RE.test(r.evidence)) failures.push("[no-evidence] " + claim.id + " " + label + " cites no F-ID or WP-ID");
      }
    }
    // Summary table row: | `id` | type | met | not met | result | ... |
    const sum = lines.map(cells).find((c) => c && c[0] === "`" + claim.id + "`");
    if (!sum) { failures.push("[no-summary] " + claim.id + " has no row in the summary table"); continue; }
    const met = b.rows.filter((r) => r.design === "met").length;
    const notMet = b.rows.filter((r) => r.design === "not met").length;
    if (+sum[2] !== met || +sum[3] !== notMet) failures.push("[summary-mismatch] " + claim.id + " summary says " + sum[2] + "/" + sum[3] + ", table has " + met + "/" + notMet);
    const says = norm(sum[4]).toLowerCase();
    if ((notMet > 0) !== (says === "not every element met")) failures.push("[summary-result] " + claim.id + ' summary result "' + sum[4] + '" disagrees with the table');
  }

  if (rule === "coverage") {
    const firstCells = new Set(lines.map(cells).filter(Boolean).map((c) => norm(c[0]).toLowerCase()));
    for (const g of snap.groups) if (!firstCells.has(g.toLowerCase())) failures.push('[missing-group] no row for dependent group "' + g + '"');
  }
  return failures;
}

run(() => {
  const args = parseArgs(process.argv.slice(2));
  const snap = readSnapshot(resolveArg(args.snapshot));
  if (args.mustFlag) {
    const failures = check(args.rule, snap, resolveArg(args.mustFlag));
    finishControl(failures, args.rule === "coverage" ? ["[missing-element]", "[no-reason]"] : ["[fully-met]"]);
    return;
  }
  const failures = check(args.rule, snap, resolveArg(args.doc));
  console.log("checked " + snap.claims.length + " claims and " + snap.groups.length + " dependent groups (" + args.rule + ")");
  finish(failures, args.rule === "coverage" ? "CLAIM ROWS OK" : "NO CLAIM FULLY MET");
});
