// Shared helpers for the WP-036 gate scripts (docs/rewards.md, the rewards build spec).
// Node 16+, standard library only, portable: every path goes through the path module, no shell is used,
// text files are read with CRLF or LF line endings. Every gate prints one success token only after all of
// its assertions pass. In control mode (--must-flag k1,k2) it runs the same rule on a fixture and prints its
// control token only if every planted fault key is flagged.
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// tools/gates/wp-036/lib.mjs -> the repo root is three folders up.
export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

export function argValue(argv, name, fallback) {
  const i = argv.indexOf(name);
  if (i < 0) return fallback;
  const v = argv[i + 1];
  if (v === undefined || v.startsWith("--")) throw new Error(name + " needs a value");
  return v;
}

// The story, plan and research folders live in the project files, not in the repo. Default is the cloud
// mount; override with --project <dir> or SKTR_PROJECT_FILES (same convention as WP-031 and WP-033).
export function projectDir(argv) {
  return path.resolve(argValue(argv, "--project", process.env.SKTR_PROJECT_FILES || "/mnt/project-files"));
}

export function readText(file) {
  if (!existsSync(file)) throw new Error("missing input file: " + file);
  return readFileSync(file, "utf8").replace(/^﻿/, "").replace(/\r\n/g, "\n");
}

export function repoFile(rel) {
  return path.resolve(REPO_ROOT, rel);
}

// The rewards sheet under test: docs/rewards.md, or a fixture given with --doc.
export function docPath(argv) {
  return repoFile(argValue(argv, "--doc", "docs/rewards.md"));
}

export function norm(s) {
  return String(s)
    .replace(/[*`]/g, "")
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function finish(failures, token, notes = []) {
  for (const n of notes) console.log(n);
  if (failures.length) {
    for (const f of failures) console.error("FAIL: " + f.key + ": " + f.msg);
    console.error(failures.length + " assertion(s) failed; no success token printed");
    process.exitCode = 1;
    return false;
  }
  console.log(token);
  return true;
}

export async function run(main) {
  try {
    await main();
  } catch (error) {
    console.error("ERROR: " + (error && error.stack ? error.stack : String(error)));
    process.exitCode = 2;
  }
}

// Run one rule either as a gate or as a positive control.
export function decide(argv, failures, token, controlToken, notes = []) {
  const mf = argValue(argv, "--must-flag", "");
  if (!mf) return finish(failures, token, notes);
  const want = mf.split(",").map((s) => s.trim()).filter(Boolean);
  const got = new Set(failures.map((f) => f.key));
  const missing = want.filter((k) => !got.has(k)).map((k) => ({ key: "control", msg: "planted fault not flagged: " + k }));
  for (const f of failures) console.log("flagged (expected in a control): " + f.key + ": " + f.msg);
  return finish(missing, controlToken, notes);
}

// ---------- markdown tables ----------

export function splitRow(line) {
  const t = line.trim();
  if (!t.startsWith("|")) return null;
  const inner = t.replace(/^\|/, "").replace(/\|$/, "");
  return inner.split("|").map((c) => c.trim());
}

// Tables marked <!-- <tag>:table NAME --> (tag wp036 for our sheet, wp031 for the roster and tuning sheets).
export function markedTables(text, tag = "wp036") {
  const lines = text.split("\n");
  const tables = new Map();
  const re = new RegExp("^<!--\\s*" + tag + ":table\\s+([a-z0-9-]+)\\s*-->\\s*$");
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(re);
    if (!m) continue;
    let j = i + 1;
    while (j < lines.length && lines[j].trim() === "") j++;
    const header = splitRow(lines[j] || "");
    if (!header) throw new Error("table " + m[1] + " has no header row");
    const rows = [];
    for (let k = j + 2; k < lines.length && lines[k].trim().startsWith("|"); k++) {
      const cells = splitRow(lines[k]);
      if (cells.length !== header.length) throw new Error("table " + m[1] + " line " + (k + 1) + " has " + cells.length + " cells, header has " + header.length);
      rows.push(Object.fromEntries(header.map((h, n) => [h, cells[n]])));
    }
    if (tables.has(m[1])) throw new Error("table " + m[1] + " appears twice");
    tables.set(m[1], { name: m[1], header, rows, line: i + 1 });
  }
  return tables;
}

export function table(tables, name) {
  const t = tables.get(name);
  if (!t) throw new Error("table missing from the sheet: " + name);
  return t;
}

// A plain markdown table that follows a heading line (for source files that are not ours).
export function tableAfter(text, headingRe) {
  const lines = text.split("\n");
  const start = lines.findIndex((l) => headingRe.test(l));
  if (start < 0) throw new Error("heading not found: " + headingRe);
  let j = start + 1;
  while (j < lines.length && !lines[j].trim().startsWith("|")) {
    if (/^#{1,6} /.test(lines[j])) throw new Error("no table under heading " + headingRe);
    j++;
  }
  const header = splitRow(lines[j]);
  const rows = [];
  for (let k = j + 2; k < lines.length && lines[k].trim().startsWith("|"); k++) {
    const cells = splitRow(lines[k]);
    rows.push(Object.fromEntries(header.map((h, n) => [h, cells[n] ?? ""])));
  }
  return { header, rows };
}

// ---------- project sources ----------

export function loadDecisions(project) {
  const text = readText(path.join(project, "story", "decisions.md"));
  const map = new Map();
  for (const line of text.split("\n")) {
    const m = line.match(/^\| (D\d+) \| (.*) \| ([^|]*) \| ([^|]*) \|\s*$/);
    if (m) map.set(m[1], { id: m[1], text: m[2], status: m[3].trim(), date: m[4].trim() });
  }
  if (map.size < 200) throw new Error("decisions.md parsed only " + map.size + " rows");
  return map;
}

export function decisionText(decisions, id) {
  const d = decisions.get(id);
  if (!d) throw new Error("decision row missing: " + id);
  return d.text;
}

export function loadRoster(repoRel = "docs/roster.md") {
  const tables = markedTables(readText(repoFile(repoRel)), "wp031");
  const roster = table(tables, "roster").rows;
  const flags = new Map(table(tables, "contract-flags").rows.map((r) => [r.Slot, r]));
  return roster.map((r) => ({ ...r, flags: flags.get(r.Slot) || {} }));
}

export function loadTuning(repoRel = "docs/tuning.md") {
  return markedTables(readText(repoFile(repoRel)), "wp031");
}

// Every name a roster character goes by: full name, its first and last words, codename (kind "leader" kept,
// because the lint must also keep Juno Sayle out of other rows).
export function rosterNames(row) {
  const out = new Set();
  const full = String(row.Name).replace(/\([^)]*\)/g, " ").replace(/"/g, " ").replace(/\s+/g, " ").trim();
  if (full) out.add(full);
  const words = full.split(" ").filter((w) => w.length > 2);
  for (const w of words) out.add(w);
  const code = String(row.Codename || "").trim();
  if (code && code !== "-" && !/^captain /i.test(code)) out.add(code.replace(/^the /i, ""));
  return [...out];
}

// Numbers in a value cell, after removing what is a reference and not a value: table row IDs (PAY-03,
// CO-01, TM-17, BI-01..03), decision and feature IDs, section signs, the three anchor levels, "band 4",
// "tier 3", "rank 3" style labels, ending IDs, the (D183 x1.15) tag, and everything after an "awaiting value"
// or "awaiting name" marker (a suggestion is not a value). A cell tagged (vanilla) holds a vanilla value we
// only read, so it yields no number to tune.
export function valueNumbers(cell) {
  let s = String(cell);
  if (/\(vanilla\)/.test(s)) return []; // a vanilla value we read: never ours to tune, so it has no global
  const aw = s.search(/awaiting (value|name)/i);
  if (aw >= 0) s = s.slice(0, aw);
  s = s
    .replace(/\(D183 x1\.15\)/g, " ")
    .replace(/\(vanilla\)/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/\b(?:PAY|PM|CO|TM|BI|BD|K|E|V|R4|RR|CH|CM|N|NO|S|U|P|RM|A|Q|C|OT|OS|QW|PR|G|F)-\d+[A-Z]?(?:\.\.\d+)?\b/g, " ")
    .replace(/\bD\d{2,3}\b/g, " ")
    .replace(/\b[TSFX]\d\b/g, " ") // ending IDs (T1..T5, S1..S3, F1..F4, X1, X2)
    .replace(/§\s*\d+(?:\.\d+)*/g, " ")
    .replace(/\bL(?:10|30|60)\b/g, " ")
    .replace(/\b(?:band|tier|rank|quest|stage)s?[ -]\d\b/gi, " ");
  return [...s.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replace(/,/g, ""))).filter((n) => !Number.isNaN(n));
}

export function globalsIn(cell) {
  return [...String(cell).matchAll(/\bSkTr_G_[A-Za-z0-9_]+\b/g)].map((m) => m[0]);
}

export function wordsToNumber(w) {
  const units = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  const tens = { twenty: 20, thirty: 30, forty: 40, fifty: 50 };
  const parts = String(w).toLowerCase().split("-");
  let n = 0;
  for (const p of parts) {
    if (p in tens) n += tens[p];
    else if (p in units) n += units[p];
    else return NaN;
  }
  return n;
}

export function isAwaiting(cell) {
  return /awaiting (name|value) \(D217\)/.test(String(cell));
}
