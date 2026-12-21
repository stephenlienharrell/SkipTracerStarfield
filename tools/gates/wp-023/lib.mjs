// Shared helpers for the WP-023 gates (voice: splice quality, reference without copy, player lines, speaker model).
// Node 18+, no dependencies, Windows and Linux. Re-exports the WP-004 helpers.
import path from "node:path";
import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
export { REPO_ROOT, rel, fromRoot, readText, parseArgs, tmpDir, rmTree, finish, run, python } from "../wp-004/lib.mjs";
import { REPO_ROOT, readText } from "../wp-004/lib.mjs";

export const WP_DIR = path.join(REPO_ROOT, "tests", "gates", "WP-023");
export const TESTSET_DIR = path.join(WP_DIR, "testset");
export const SOURCES_DIR = path.join(TESTSET_DIR, "sources");
export const CUTSPEC = path.join(TESTSET_DIR, "cutspec.json");
export const BOR_DIR = path.join(WP_DIR, "bor");
export const PROTO_DIR = path.join(BOR_DIR, "proto");
export const EVIDENCE = path.join(WP_DIR, "evidence");
export const DOCS_DIR = path.join(REPO_ROOT, "docs", "parts", "WP-023");
// The project-files mount (cloud only). Research and story files are read from here by the cloud-only gates.
export const PROJECT = process.env.SKTR_PROJECT_FILES || "/mnt/project-files";

export function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

export function sha256File(file) {
  return sha256(readFileSync(file));
}

// RFC 4180 CSV (quoted fields, doubled quotes, CR LF or LF). Returns an array of rows (arrays of strings).
export function parseCsv(text, sep = ",") {
  text = text.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') q = true;
    else if (c === sep) { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; }
    else field += c;
  }
  if (field !== "" || row.length) { row.push(field.replace(/\r$/, "")); rows.push(row); }
  return rows;
}

// CSV rows as objects keyed by the header; each object also has __line (1-based line number of the record's first line
// in the file, header = line 1). Multi-line quoted fields are counted.
export function csvObjects(text, sep = ",") {
  text = text.replace(/^\uFEFF/, "");
  const out = [];
  let header = null, line = 1, start = 1;
  let row = [], field = "", q = false;
  const push = () => {
    row.push(field.replace(/\r$/, ""));
    if (!header) header = row;
    else if (!(row.length === 1 && row[0] === "")) {
      const o = { __line: start };
      header.forEach((h, k) => { o[h] = row[k] ?? ""; });
      out.push(o);
    }
    row = []; field = "";
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else { if (c === "\n") line++; field += c; }
    } else if (c === '"') q = true;
    else if (c === sep) { row.push(field); field = ""; }
    else if (c === "\n") { push(); line++; start = line; }
    else field += c;
  }
  if (field !== "" || row.length) push();
  return { header: header || [], rows: out };
}

export function csvField(v) {
  v = v == null ? "" : String(v);
  return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
}

export function toCsv(header, objs) {
  return [header.map(csvField).join(","), ...objs.map((o) => header.map((h) => csvField(o[h])).join(","))].join("\n") + "\n";
}

export function readJson(file) {
  return JSON.parse(readText(file));
}

export function exists(p) {
  return existsSync(p);
}

// Normalised words for text comparison: lower case, curly quotes folded, punctuation dropped.
export function words(s) {
  return String(s).toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter(Boolean)
    .map((w) => w.replace(/^'+|'+$/g, ""));
}

// The staging values that need a baked filter (story/dialogue/README.md, "Staging and speaker model").
export const FILTER_OF = { "in-person": null, comms: "comms", hail: "comms", "after-escape": "comms", PA: "PA", helmet: "helmet" };

// Expected harness lines per section (L lines, R references and player lines, S speaker model), read from the generated
// harness source tests/gates/WP-023/bor/proto/SkTr_Proto023_Harness.psc: what a session logs.
export function expectedLines(psc = path.join(PROTO_DIR, "SkTr_Proto023_Harness.psc")) {
  const src = readText(psc);
  const fn = (name) => (src.split(`Function ${name}()`)[1] || "").split("EndFunction")[0];
  const calls = (body) => [...body.matchAll(/(NpcLine|PlayerLine|SpeakerModel)\([^,]+,[^,]+,\s*(\d+),\s*"([^"]+)",\s*"([^"]+)"/g)]
    .map((m) => ({ call: m[1], stage: Number(m[2]), key: m[3], v: m[4] }));
  const hows = (/hows\s*=\s*new String\[(\d+)\]/.exec(src) || [])[1];
  return { L: calls(fn("RunLines")), R: calls(fn("RunRefs")), S: calls(fn("RunSpeaker")), sHows: Number(hows || 0) };
}
