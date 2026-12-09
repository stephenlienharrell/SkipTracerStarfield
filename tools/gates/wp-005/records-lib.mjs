// Reads the CK build sheets (docs/parts/WP-005/records.md, docs/parts/WP-006/records.md) and the Papyrus drafts.
import path from "node:path";
import { readLines, walk, isPsc, readText, scriptName, properties, SRC_SKTR, REPO_ROOT, rel } from "./lib.mjs";

// Split a markdown table row into cells, honouring \| escapes.
export function cells(line) {
  const t = line.trim();
  if (!t.startsWith("|")) return null;
  const out = []; let cur = "";
  for (let i = 1; i < t.length; i++) {
    if (t[i] === "\\" && t[i + 1] === "|") { cur += "|"; i++; continue; }
    if (t[i] === "|") { out.push(cur.trim()); cur = ""; continue; }
    cur += t[i];
  }
  return out;
}

// [{doc, id, sig, fields: {lower-case field: value}, scripts: [], fills: [{script, prop, type, fill, line}]}]
export function readSheets(files) {
  const recs = [];
  for (const f of files) {
    const doc = path.resolve(REPO_ROOT, f);
    let cur = null;
    readLines(doc).forEach((line, i) => {
      const h = line.match(/^###\s+(\S+)\s+\(([A-Z0-9_]{4})\)\s*$/);
      if (h) { cur = { doc: rel(doc), id: h[1], sig: h[2], fields: {}, scripts: [], fills: [], line: i + 1 }; recs.push(cur); return; }
      if (/^##?\s/.test(line)) { cur = null; return; }
      if (!cur) return;
      const s = line.match(/^-\s+`([A-Za-z0-9_:]+)`\s*$/);
      if (s) { cur.scripts.push(s[1]); return; }
      const c = cells(line);
      if (!c || c.every((x) => /^-+$/.test(x))) return;
      if (c.length === 2 && !/^field$/i.test(c[0])) cur.fields[c[0].toLowerCase()] = c[1];
      else if (c.length === 4 && /^[A-Za-z0-9_]+:[A-Za-z0-9_:]+$/.test(c[0]) && !/^script$/i.test(c[0]))
        cur.fills.push({ script: c[0], prop: c[1], type: c[2], fill: c[3], line: i + 1 });
    });
  }
  return recs;
}

// {lower-case ScriptName: {name, file, ext, props, hidden}} for every draft under scripts/Source/SkTr
export function readScripts(root = SRC_SKTR) {
  const map = {};
  for (const file of walk(root, isPsc)) {
    const text = readText(file);
    const sn = scriptName(text);
    if (!sn) continue;
    const head = text.split(/\r?\n/).find((l) => /^\s*ScriptName\b/i.test(l)) || "";
    map[sn.name.toLowerCase()] = { name: sn.name, file, ext: sn.ext, props: properties(text), hidden: /\bHidden\b/i.test(head) };
  }
  return map;
}

// Properties the CK shows for a script: its own and its parents', minus AutoReadOnly and Hidden.
export function ckProps(scripts, name) {
  const out = [];
  let s = scripts[name.toLowerCase()];
  const seen = new Set();
  while (s && !seen.has(s.name)) {
    seen.add(s.name);
    for (const p of s.props) if (p.kind === "auto" && !p.hidden) out.push({ ...p, owner: s.name });
    s = scripts[(s.ext || "").toLowerCase()];
  }
  return out;
}
