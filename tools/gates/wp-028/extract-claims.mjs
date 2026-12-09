#!/usr/bin/env node
// leaf-wp-028.1:G2. Extract the claim IDs, element labels and dependent-claim groups from the claims guide.
//
//   node tools/gates/wp-028/extract-claims.mjs (--guide <file> | --sources <doc.md> --project-files <root>)
//        (--write <snapshot.txt> | --compare <snapshot.txt> | --print)
//
// The guide path can be read from the "[S1]" line of the Sources list of docs/patent-self-check.md, so no
// research path is repeated in gate files. Parsed from the guide itself:
//   - §1 family table: each document number and its short name ("'179", ..., "pending");
//   - §3.x headings: which document and which claim numbers share the element table that follows;
//   - each §3.x table: the element labels (first column);
//   - Appendix B table: the dependent-claim groups (first column).
// Snapshot lines: CLAIM|<id>|<label,label,...>  and  GROUP|<group text>.
// --compare prints SNAPSHOT MATCHES GUIDE only if the stored snapshot equals a fresh extraction.
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { readLines, norm, normLabel, cells, isSeparator, sourcesLines, finish, run, resolveArg } from "./lib.mjs";

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (["--guide", "--sources", "--project-files", "--write", "--compare"].includes(a)) out[a.slice(2)] = argv[++i];
    else if (a === "--print") out.print = true;
    else throw new Error("unexpected argument " + a);
  }
  if (!out.guide && !(out.sources && out["project-files"])) throw new Error("give --guide, or --sources and --project-files");
  if (!out.write && !out.compare && !out.print) throw new Error("give --write, --compare or --print");
  return out;
}

export function guideFromSources(docFile, projectRoot) {
  const lines = sourcesLines(readLines(docFile));
  const s1 = lines.find((l) => /^\s*-\s*\[S1\]/.test(l));
  if (!s1) throw new Error("no [S1] line in the Sources list of " + docFile);
  const m = /`(research\/[^`]+\.md)`/.exec(s1);
  if (!m) throw new Error("the [S1] line has no backticked research path");
  return path.join(projectRoot, ...m[1].split("/"));
}

export function extract(guideFile) {
  const lines = readLines(guideFile);
  // §1 family table: number -> short name.
  const family = [];
  for (const line of lines) {
    const m = /\*\*US\s*([\d,\/ ]+?)\s*(?:B2|A1)\*\*\s*\("([^"]+)"\)/.exec(line);
    if (m) family.push({ id: "US" + m[1].replace(/[^\d]/g, ""), short: m[2].toLowerCase().replace(/’/g, "'") });
  }
  if (family.length === 0) throw new Error("no family table rows found in the guide");

  const claims = [];
  for (let i = 0; i < lines.length; i++) {
    const h = /^###\s+3\.\d+\s+(.*)$/.exec(lines[i]);
    if (!h) continue;
    const heading = h[1].replace(/’/g, "'");
    const doc = family.find((f) => heading.toLowerCase().includes(f.short));
    if (!doc) continue; // §3.5 "The common core" names no document
    const numbers = [];
    const re = /\bclaims?\s+(\d+(?:\s*(?:,|and)\s*\d+)*)/gi;
    let m;
    while ((m = re.exec(heading))) for (const n of m[1].match(/\d+/g)) numbers.push(+n);
    const labels = [];
    for (let k = i + 1; k < lines.length && !/^#{1,3}\s/.test(lines[k]); k++) {
      const c = cells(lines[k]);
      if (!c || isSeparator(c) || c[0] === "#") continue;
      labels.push(normLabel(c[0]));
    }
    if (numbers.length === 0 || labels.length === 0) throw new Error("could not parse claims or elements under: " + heading);
    for (const n of numbers) claims.push({ id: doc.id + "-" + n, labels });
  }

  const groups = [];
  const b = lines.findIndex((l) => /^##\s+Appendix B\b/i.test(l));
  if (b < 0) throw new Error("no Appendix B in the guide");
  let headerSeen = false;
  for (let k = b + 1; k < lines.length && !/^##\s/.test(lines[k]); k++) {
    const c = cells(lines[k]);
    if (!c) continue;
    if (!headerSeen) { headerSeen = true; continue; }
    if (isSeparator(c)) continue;
    groups.push(norm(c[0]));
  }
  return { claims, groups };
}

export function toSnapshot({ claims, groups }) {
  return [
    "# Claims snapshot for WP-028, written by tools/gates/wp-028/extract-claims.mjs from the claims guide [S1].",
    ...claims.map((c) => "CLAIM|" + c.id + "|" + c.labels.join(",")),
    ...groups.map((g) => "GROUP|" + g),
  ];
}

run(() => {
  const args = parseArgs(process.argv.slice(2));
  const guide = args.guide ? resolveArg(args.guide) : guideFromSources(resolveArg(args.sources), resolveArg(args["project-files"]));
  if (!existsSync(guide)) throw new Error("claims guide not found at the path given by the Sources list");
  const snap = toSnapshot(extract(guide));
  console.log("extracted " + snap.filter((l) => l.startsWith("CLAIM|")).length + " claims and " +
    snap.filter((l) => l.startsWith("GROUP|")).length + " dependent groups");
  if (args.print) { console.log(snap.join("\n")); return; }
  if (args.write) { writeFileSync(resolveArg(args.write), snap.join("\r\n") + "\r\n"); console.log("SNAPSHOT WRITTEN"); return; }
  const stored = readLines(resolveArg(args.compare)).filter((l) => l.trim() !== "");
  const failures = [];
  const max = Math.max(stored.length, snap.length);
  for (let i = 0; i < max; i++) {
    if (stored[i] !== snap[i]) failures.push("line " + (i + 1) + ": snapshot has " + JSON.stringify(stored[i]) + ", guide gives " + JSON.stringify(snap[i]));
  }
  finish(failures, "SNAPSHOT MATCHES GUIDE");
});
