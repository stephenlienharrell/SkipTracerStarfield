// Shared helpers for the WP-031 gate scripts (roster sheet and tuning sheet).
// Node 16+, standard library only, portable: every path goes through the path module, no shell is used,
// text files are read with CRLF or LF line endings. Every gate prints one success token only after all of
// its assertions pass. In control mode (--must-flag k1,k2) it runs the same rule on a fixture and prints its
// control token only if every planted fault key is flagged.
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// tools/gates/wp-031/lib.mjs -> the repo root is three folders up.
export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

// The story, plan and research folders live in the project files, not in the repo. Defaults are the cloud
// mount; override with --project <dir> or SKTR_PROJECT_FILES (same convention as WP-033's tools).
export function argValue(argv, name, fallback) {
  const i = argv.indexOf(name);
  if (i < 0) return fallback;
  const v = argv[i + 1];
  if (v === undefined || v.startsWith("--")) throw new Error(name + " needs a value");
  return v;
}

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

// Normalised text for comparisons: markdown emphasis and code marks dropped, dashes and quotes unified,
// whitespace collapsed, lower case.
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

// ---------- markdown tables marked <!-- wp031:table NAME --> ----------

export function splitRow(line) {
  const t = line.trim();
  if (!t.startsWith("|")) return null;
  const inner = t.replace(/^\|/, "").replace(/\|$/, "");
  return inner.split("|").map((c) => c.trim());
}

export function markedTables(text) {
  const lines = text.split("\n");
  const tables = new Map();
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^<!--\s*wp031:table\s+([a-z0-9-]+)\s*-->\s*$/);
    if (!m) continue;
    let j = i + 1;
    while (j < lines.length && lines[j].trim() === "") j++;
    const header = splitRow(lines[j] || "");
    if (!header) throw new Error("table " + m[1] + " has no header row");
    const rows = [];
    let k = j + 2; // skip the separator row
    for (; k < lines.length && lines[k].trim().startsWith("|"); k++) {
      const cells = splitRow(lines[k]);
      if (cells.length !== header.length) throw new Error("table " + m[1] + " line " + (k + 1) + " has " + cells.length + " cells, header has " + header.length);
      rows.push(Object.fromEntries(header.map((h, n) => [h, cells[n]])));
    }
    if (tables.has(m[1])) throw new Error("table " + m[1] + " appears twice");
    tables.set(m[1], { name: m[1], header, rows, line: i + 1 });
  }
  return tables;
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

export function featureBlock(project, fid) {
  const text = readText(path.join(project, "plan", "01-technical-features.md"));
  const re = new RegExp("^### " + fid.replace("-", "\\-") + " ", "m");
  const m = text.match(re);
  if (!m) return null;
  const rest = text.slice(m.index + 4);
  const end = rest.search(/\n#{2,3} /);
  return "### " + (end < 0 ? rest : rest.slice(0, end));
}

// Sections of a markdown file split at a heading level ("### ").
export function sections(text, level = 3) {
  const marker = "#".repeat(level) + " ";
  const out = [];
  const parts = text.split("\n" + marker);
  for (let i = 1; i < parts.length; i++) {
    const body = parts[i];
    const nl = body.indexOf("\n");
    const heading = nl < 0 ? body : body.slice(0, nl);
    // cut at the next heading of a higher level
    let rest = nl < 0 ? "" : body.slice(nl + 1);
    const cut = rest.search(new RegExp("\\n#{1," + (level - 1) + "} "));
    if (cut >= 0) rest = rest.slice(0, cut);
    out.push({ heading: heading.trim(), body: rest });
  }
  return out;
}

export function loadMinors(project) {
  const text = readText(path.join(project, "story", "content", "minor-hunters.md"));
  const tierOf = new Map();
  const tierChunks = text.split(/\n## Tier (\d): /);
  // tierChunks: [pre, "1", body1, "2", body2, ...]
  const minors = [];
  for (let i = 1; i < tierChunks.length; i += 2) {
    const tier = Number(tierChunks[i]);
    const body = tierChunks[i + 1].split(/\n## (?!Tier)/)[0];
    for (const s of sections("\n" + body, 3)) {
      const h = s.heading.match(/^(\d+)\. (.+?), "(.+)"$/);
      if (!h) continue;
      const get = (re) => {
        const m = s.body.match(re);
        return m ? m[1].trim() : null;
      };
      const sexVoice = s.body.match(/\*\*Sex \/ voice:\*\* ([MF]), `([a-z0-9_]+)`/);
      const ship = s.body.match(/\*\*Ship:\*\* \*([^*]+)\*/);
      minors.push({
        number: Number(h[1]),
        name: h[2],
        codename: h[3],
        tier,
        sex: sexVoice ? sexVoice[1] : null,
        voice: sexVoice ? sexVoice[2] : null,
        ship: ship ? ship[1] : null,
        weaknesses: [...s.body.matchAll(/\*\*Fixed weakness:\*\* \*\*([^*]+)\*\*/g)].map((m) => m[1]),
        reason: get(/\*\*Contract REASON line:\*\* `([^`]+)`/),
        closing: get(/\*\*Closing beat:\*\* ([^\n]+)/),
        body: s.body,
      });
      tierOf.set(h[2], tier);
    }
  }
  const summary = tableAfter(text, /^## Tier summary/);
  const facePairs = new Map();
  for (const r of summary.rows) {
    const t = Number(String(r["Tier"]).trim()[0]);
    const pair = (r["Face pair"] || "").match(/"([^"]+)"/);
    facePairs.set(t, pair ? pair[1] : null);
  }
  return { minors, facePairs, text };
}

export function loadDossiers(project) {
  const text = readText(path.join(project, "story", "content", "dossiers.md"));
  const chunks = text.split(/\n## /);
  const entries = [];
  for (const c of chunks.slice(1)) {
    const nl = c.indexOf("\n");
    const group = c.slice(0, nl).trim();
    for (const s of sections("\n" + c.slice(nl + 1), 3)) {
      const contract = s.body.match(/\*\*Contract\.\*\* `([^`]+)`/);
      const tier = s.heading.match(/\(tier (\d);/);
      const ship = s.body.match(/Ship: ([^\n]+?)\.(?:\s|$)/);
      entries.push({
        group,
        heading: s.heading,
        tier: tier ? Number(tier[1]) : null,
        reason: contract ? contract[1] : null,
        weaknessHeads: [...s.body.matchAll(/\*\*Fixed weakness: /g)].length,
        ship: ship ? ship[1] : null,
        body: s.body,
      });
    }
  }
  const weak = tableAfter(text, /^## Weakness summary/);
  return { entries, weaknessRows: weak.rows, text };
}

export function loadClosing(project) {
  const text = readText(path.join(project, "story", "content", "closing-beats.md"));
  const summary = tableAfter(text, /^## Summary table/);
  return { rows: summary.rows, sections: sections(text, 3), text };
}

export function loadReadmeVoices(project) {
  const text = readText(path.join(project, "story", "dialogue", "README.md"));
  const t = tableAfter(text, /^## Voice assignment/);
  return t.rows.map((r) => ({ character: r["Character"], voice: (r["Voice type"].match(/`([^`]+)`/) || [])[1] || null }));
}

// RFC 4180 CSV into objects keyed by the header row.
export function parseCsv(text) {
  const records = [];
  let field = "";
  let record = [];
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else q = false;
      } else field += ch;
    } else if (ch === '"') q = true;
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
  const header = records.shift() || [];
  return records.filter((r) => r.length > 1).map((r) => Object.fromEntries(header.map((h, k) => [h, r[k] ?? ""])));
}

// ---------- the roster sheet ----------

export const AWAITING = "awaiting d217 draft";

export function stripParen(name) {
  return String(name).replace(/\s*\([^)]*\)\s*/g, " ").trim();
}

export function surname(name) {
  const words = stripParen(name).split(/\s+/);
  return words[words.length - 1];
}

// Join the four roster tables by slot into one record per character.
export function loadRoster(file) {
  const tables = markedTables(readText(file));
  const need = ["roster", "voice-look", "weakness-close", "contract-flags"];
  for (const n of need) if (!tables.has(n)) throw new Error("roster table missing: " + n);
  const bySlot = new Map();
  const joinErrors = [];
  for (const r of tables.get("roster").rows) {
    if (bySlot.has(r.Slot)) joinErrors.push({ key: "slots:" + r.Slot, msg: "slot appears twice in the roster table" });
    bySlot.set(r.Slot, { ...r });
  }
  for (const n of need.slice(1)) {
    const seen = new Set();
    for (const r of tables.get(n).rows) {
      if (seen.has(r.Slot)) joinErrors.push({ key: "slots:" + r.Slot, msg: "slot appears twice in table " + n });
      seen.add(r.Slot);
      const base = bySlot.get(r.Slot);
      if (!base) {
        joinErrors.push({ key: "slots:" + r.Slot, msg: "slot in table " + n + " is not in the roster table" });
        continue;
      }
      Object.assign(base, r);
    }
    for (const s of bySlot.keys()) if (!seen.has(s)) joinErrors.push({ key: "slots:" + s, msg: "slot missing from table " + n });
  }
  const rows = [...bySlot.values()];
  return { rows, tables, joinErrors };
}

export const isHunter = (r) => !/^leader/.test(r.Kind);
export const isRosterHunter = (r) => r.Kind === "tier boss" || r.Kind === "minor";
export const isAwaiting = (cell) => norm(cell).includes(AWAITING);
