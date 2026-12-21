#!/usr/bin/env node
// WP-016 leaf-wp-016.1: every row of tests/gates/WP-016/vanilla/facts.json is what the research lookup says: the cited
// line of the cited file (under --research, default /mnt/project-files/research; .gz read with zlib) equals the row's
// quote exactly, and the quote (or, for a field inside a record, the record's header line named by "header", with no
// other record header in between) holds the row's EditorID and its FormID as 8 hex digits. The research files are the
// read-only SF1Edit pass of research/xedit-lookups (project files, not in the repo); the ship tool re-checks the same
// rows against the game's masters on bor (leaf-wp-016.2).
//   --facts <file>  check another facts file (positive control); --must-flag prints FACTS CONTROL FLAGGED.
// Prints FACTS MATCH RESEARCH rows=<n> files=<n>.
import fs from "node:fs";
import path from "node:path";
import { argv, REPO, P, readMaybeGz } from "./lib.mjs";

const a = argv();
const root = a.opt("--research", "/mnt/project-files/research");
const facts = JSON.parse(fs.readFileSync(path.resolve(REPO, a.opt("--facts", P.facts)), "utf8"));
const fails = [];
const cache = new Map();
const lines = (rel) => {
  if (!cache.has(rel)) {
    const p = path.join(root, ...rel.split("/"));
    cache.set(rel, fs.existsSync(p) ? readMaybeGz(p).split(/\r?\n/) : null);
  }
  return cache.get(rel);
};
for (const r of facts.rows) {
  const L = lines(r.source);
  if (!L) { fails.push(`${r.source} not found under ${root}`); continue; }
  const got = L[r.line - 1];
  if (got === undefined) { fails.push(`${r.source}:${r.line} past the end`); continue; }
  if (got.replace(/^\uFEFF/, "") !== r.quote && !(r.quote.endsWith(",") && got.startsWith(r.quote))) fails.push(`${r.source}:${r.line} is '${got.slice(0, 120)}', facts say '${r.quote.slice(0, 120)}'`);
  const hex8 = r.formKey.split(":")[0].padStart(8, "0").toUpperCase();
  // a row about a field inside a record names the record's "==== SIG EDID [ID]" header line; no other header between
  const who = r.header ? (L[r.header - 1] || "") : r.quote;
  if (r.header) {
    if (!/^==== /.test(who)) fails.push(`${r.source}:${r.header} is not a record header`);
    if (L.slice(r.header, r.line - 1).some((x) => /^==== /.test(x))) fails.push(`${r.source}:${r.line} is not inside the record at ${r.header}`);
  }
  if (!who.toUpperCase().includes(hex8)) fails.push(`${r.source}:${r.header || r.line} has no ${hex8}`);
  if (!who.includes(r.editorId)) fails.push(`${r.source}:${r.header || r.line} has no ${r.editorId}`);
}
if (a.has("--must-flag")) {
  if (!fails.length) { console.error("FAIL control: the facts pass"); process.exit(1); }
  for (const f of fails) console.log("flagged: " + f);
  console.log("FACTS CONTROL FLAGGED");
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`FACTS MATCH RESEARCH rows=${facts.rows.length} files=${cache.size}`);
