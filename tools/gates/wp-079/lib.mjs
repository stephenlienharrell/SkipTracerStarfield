// Shared helpers for the WP-079 gate scripts (build-ready story text in docs/text/).
// Node 18+, standard library only, portable: every path goes through the path module, no shell, text read with
// CRLF or LF. Every gate prints one success token only after all of its assertions pass. In control mode
// (--must-flag k1,k2 [--must-pass k3]) it runs the same rule on a fixture and prints its control token only if
// every planted fault key is flagged and every --must-pass key is not.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// tools/gates/wp-079/lib.mjs -> the repo root is three folders up.
export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

export function argValue(argv, name, fallback) {
  const i = argv.indexOf(name);
  if (i < 0) return fallback;
  const v = argv[i + 1];
  if (v === undefined || v.startsWith("--")) throw new Error(name + " needs a value");
  return v;
}

// The story, plan and research folders live in the project files, not in the repo (same convention as WP-031
// and WP-033): --project <dir>, else SKTR_PROJECT_FILES, else the cloud mount.
export function projectDir(argv) {
  return path.resolve(argValue(argv, "--project", process.env.SKTR_PROJECT_FILES || "/mnt/project-files"));
}

export function readText(file) {
  if (!existsSync(file)) throw new Error("missing input file: " + file);
  return readFileSync(file, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
}

export function readJson(file) {
  return JSON.parse(readText(file));
}

export function repoFile(rel) {
  return path.resolve(REPO_ROOT, ...rel.split("/"));
}

// The text rows: every docs/text/data/*.json file (or the --data folder of a fixture), in file-name order.
export function loadRows(argv) {
  const dir = path.resolve(REPO_ROOT, argValue(argv, "--data", "docs/text/data"));
  const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  if (!files.length) throw new Error("no data files in " + dir);
  const rows = [];
  for (const f of files) {
    const part = readJson(path.join(dir, f));
    if (!Array.isArray(part)) throw new Error(f + " is not an array");
    for (const r of part) rows.push({ ...r, _file: f });
  }
  return rows;
}

export function loadStageMaps(argv) {
  return readJson(path.resolve(REPO_ROOT, argValue(argv, "--stage-maps", "docs/text/stage-maps.json")));
}

// Resolve a citation "path:line" (project-files relative, or "repo:" + repo relative) to its lines.
export function citeLines(project, cite) {
  const m = /^(repo:)?([^:]+?)(?::(\d+))?$/.exec(cite);
  if (!m) return { error: "unreadable citation " + cite };
  const file = m[1] ? repoFile(m[2]) : path.resolve(project, ...m[2].split("/"));
  if (!existsSync(file)) return { error: "cited file does not exist: " + cite };
  const lines = readText(file).split("\n");
  const line = m[3] ? Number(m[3]) : null;
  if (line !== null && (line < 1 || line > lines.length)) return { error: "cited line out of range: " + cite };
  return { file, lines, line };
}

// Decision rows of story/decisions.md: id -> status ("Decided", "Proposed", "Open", "Superseded by Dxx").
export function loadDecisions(project) {
  const text = readText(path.join(project, "story", "decisions.md"));
  const map = new Map();
  for (const l of text.split("\n")) {
    const m = /^\| (D\d+) \|.*\| ([^|]+?) \| \d{4}-\d{2}-\d{2} \|\s*$/.exec(l);
    if (m) map.set(m[1], m[2].trim());
  }
  return map;
}

// Normalised text for comparisons (the same rule the authoring used): markdown emphasis and code marks dropped,
// dashes and quotes unified, whitespace collapsed, lower case.
export function norm(s) {
  return String(s)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[*`]/g, "")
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
  const pass = argValue(argv, "--must-pass", "").split(",").map((s) => s.trim()).filter(Boolean);
  const got = new Set(failures.map((f) => f.key));
  const bad = want.filter((k) => !got.has(k)).map((k) => ({ key: "control", msg: "planted fault not flagged: " + k }));
  for (const k of pass) if (got.has(k)) bad.push({ key: "control", msg: "clean fixture row flagged: " + k });
  for (const f of failures) console.log("flagged (expected in a control): " + f.key + ": " + f.msg);
  if (!bad.length && want.length === 0) bad.push({ key: "control", msg: "--must-flag lists nothing" });
  return finish(bad, controlToken, notes);
}

// All texts a row shows the player: body, title and buttons.
export function rowStrings(r) {
  const out = [r.text || ""];
  if (r.title) out.push(r.title);
  for (const b of r.buttons || []) out.push(b);
  return out;
}

// RFC 4180 CSV (quoted fields may hold commas, quotes and newlines) -> list of objects keyed by the header.
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const head = rows.shift();
  return rows.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}
