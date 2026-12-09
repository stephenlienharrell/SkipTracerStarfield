// Shared helpers for the WP-033 dialogue tools (tools/dialogue/) and their gates (tools/gates/wp-033/).
// Node 16+, standard library only, portable: every path goes through the path module, no shell is used,
// and text files are read with CRLF or LF line endings.
import { createReadStream, readFileSync, existsSync } from "node:fs";
import { createGunzip } from "node:zlib";
import { createInterface } from "node:readline";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

// tools/dialogue/lib/util.mjs -> repo root is three folders up.
export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
export const fromRoot = (...parts) => path.join(REPO_ROOT, ...parts);

// The story and research folders live in the project files, not in the repo (the repo holds what is built
// from them). Defaults are the cloud mount; override with --story/--research or SKTR_STORY_DIR/SKTR_RESEARCH_DIR.
export const DEFAULT_PROJECT = process.env.SKTR_PROJECT_FILES || "/mnt/project-files";

export function argValue(argv, name, fallback) {
  const i = argv.indexOf(name);
  if (i < 0) return fallback;
  const v = argv[i + 1];
  if (v === undefined || v.startsWith("--")) throw new Error(name + " needs a value");
  return v;
}

export function resolveDirs(argv = process.argv.slice(2)) {
  const story = path.resolve(argValue(argv, "--story", process.env.SKTR_STORY_DIR || path.join(DEFAULT_PROJECT, "story")));
  const research = path.resolve(argValue(argv, "--research", process.env.SKTR_RESEARCH_DIR || path.join(DEFAULT_PROJECT, "research")));
  return {
    story,
    dialogue: path.join(story, "dialogue"),
    content: path.join(story, "content"),
    research,
    voices: path.join(research, "vanilla-voices"),
    transcripts: path.join(research, "vanilla-voices", "transcripts"),
  };
}

export function readText(file) {
  if (!existsSync(file)) throw new Error("missing input file: " + file);
  return readFileSync(file, "utf8").replace(/^﻿/, "");
}

export function readLines(file) {
  return readText(file).split(/\r?\n/);
}

export function sha256File(file) {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

export function sha256(text) {
  return createHash("sha256").update(text).digest("hex");
}

// Words of a line for text comparison: lower case, curly quotes unified, punctuation dropped
// (apostrophes inside words kept), as the research verify.py does.
export function normWords(text) {
  return String(text)
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, " ")
    .replace(/\*[^*]*\*/g, " ")
    .replace(/[^a-z0-9' ]+/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^'+|'+$/g, ""))
    .filter(Boolean);
}

// ---------- CSV (RFC 4180) ----------

export function csvEscape(value) {
  const s = value === undefined || value === null ? "" : String(value);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function toCsv(columns, rows) {
  const out = [columns.map(csvEscape).join(",")];
  for (const r of rows) out.push(columns.map((c) => csvEscape(r[c])).join(","));
  return out.join("\n") + "\n";
}

// Parse a whole CSV text into an array of objects keyed by the header row.
export function parseCsv(text) {
  const records = [];
  let field = "";
  let record = [];
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") {
      record.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      record.push(field);
      records.push(record);
      record = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || record.length) {
    record.push(field);
    records.push(record);
  }
  const header = (records.shift() || []).map((h) => h.replace(/^﻿/, ""));
  return {
    header,
    rows: records.filter((r) => r.length > 1 || r[0] !== "").map((r) => Object.fromEntries(header.map((h, k) => [h, r[k] ?? ""]))),
  };
}

// Stream a CSV file (plain or .gz) record by record without loading it whole. Handles quoted fields
// that span lines. onRow(objectKeyedByHeader) is called for every data row.
export async function streamCsv(file, onRow) {
  if (!existsSync(file)) throw new Error("missing input file: " + file);
  let input = createReadStream(file);
  if (file.endsWith(".gz")) input = input.pipe(createGunzip());
  const rl = createInterface({ input, crlfDelay: Infinity });
  let header = null;
  let pending = "";
  let count = 0;
  for await (const rawLine of rl) {
    pending = pending ? pending + "\n" + rawLine : rawLine;
    // A record is complete when it holds an even number of quote characters.
    const quotes = (pending.match(/"/g) || []).length;
    if (quotes % 2 === 1) continue;
    const fields = splitCsvRecord(pending);
    pending = "";
    if (!header) {
      header = fields.map((h) => h.replace(/^﻿/, ""));
      continue;
    }
    const row = {};
    for (let k = 0; k < header.length; k++) row[header[k]] = fields[k] ?? "";
    count++;
    onRow(row);
  }
  if (pending) throw new Error("unterminated quoted field at end of " + file);
  return count;
}

function splitCsvRecord(text) {
  const fields = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") {
      fields.push(field);
      field = "";
    } else field += ch;
  }
  fields.push(field);
  return fields;
}

// ---------- gate output ----------

export function finish(failures, token, notes = []) {
  for (const n of notes) console.log(n);
  if (failures.length) {
    for (const f of failures) console.error("FAIL: " + f);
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
