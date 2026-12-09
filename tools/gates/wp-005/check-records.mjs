// leaf-prep-b1.1 G3/G4: the CK build sheets and the Papyrus drafts agree.
// For every record: each attached script exists (ScriptName); each property the CK shows for it (own and inherited, not
// AutoReadOnly, not Hidden) has exactly one real fill row on that record across the sheets, with the declared type; rows
// marked "(WP-006)" are placeholders that a later sheet must fill; no row names a property the script lacks; and every
// non-Hidden draft script is attached to some record.
// Usage: node check-records.mjs <sheet.md>... [--must-flag]
import { positional, flag, finish } from "./lib.mjs";
import { readSheets, readScripts, ckProps } from "./records-lib.mjs";

const sheets = positional();
if (!sheets.length) { console.error("usage: check-records.mjs <sheet.md>... [--must-flag]"); process.exit(2); }
const scripts = readScripts();
const recs = readSheets(sheets);
const problems = [];

const byId = new Map();
for (const r of recs) {
  if (!byId.has(r.id)) byId.set(r.id, { id: r.id, sig: r.sig, scripts: new Set(), fills: [] });
  const m = byId.get(r.id);
  if (m.sig !== r.sig) problems.push(`${r.id}: signature ${r.sig} in ${r.doc} but ${m.sig} elsewhere`);
  for (const s of r.scripts) m.scripts.add(s);
  for (const f of r.fills) m.fills.push({ ...f, doc: r.doc });
}

const attached = new Set();
for (const m of byId.values()) {
  for (const sName of m.scripts) {
    attached.add(sName.toLowerCase());
    if (!scripts[sName.toLowerCase()]) { problems.push(`${m.id}: script ${sName} has no draft in scripts/Source/SkTr`); continue; }
    const props = ckProps(scripts, sName);
    for (const p of props) {
      const rows = m.fills.filter((f) => f.script.toLowerCase() === sName.toLowerCase() && f.prop.toLowerCase() === p.name.toLowerCase());
      const real = rows.filter((f) => !/^\(WP-\d{3}\)$/.test(f.fill));
      const placeholders = rows.filter((f) => /^\(WP-\d{3}\)$/.test(f.fill));
      if (real.length !== 1) problems.push(`${m.id}: ${sName}.${p.name} has ${real.length} fill rows (want 1)` + (placeholders.length ? ` and ${placeholders.length} placeholder(s)` : ""));
      for (const r of rows) if (r.type.toLowerCase() !== p.type.toLowerCase()) problems.push(`${m.id}: ${sName}.${p.name} is ${p.type} in the script but ${r.type} in ${r.doc}:${r.line}`);
      if (p.mandatory && real.some((r) => /^\(empty\)$/i.test(r.fill))) problems.push(`${m.id}: ${sName}.${p.name} is Mandatory but left empty`);
    }
    for (const f of m.fills.filter((x) => x.script.toLowerCase() === sName.toLowerCase()))
      if (!props.some((p) => p.name.toLowerCase() === f.prop.toLowerCase())) problems.push(`${m.id}: ${f.doc}:${f.line} fills ${sName}.${f.prop}, which the script does not declare for the CK`);
  }
  for (const f of m.fills) if (![...m.scripts].some((s) => s.toLowerCase() === f.script.toLowerCase())) problems.push(`${m.id}: ${f.doc}:${f.line} fills a property of ${f.script}, which is not attached to it`);
}
if (!flag("--must-flag")) {
  for (const s of Object.values(scripts)) if (!s.hidden && !attached.has(s.name.toLowerCase())) problems.push(`script ${s.name} is attached to no record in the sheets`);
}

if (flag("--must-flag")) {
  for (const p of problems) console.log("flagged: " + p);
  const missing = problems.some((p) => /fill rows \(want 1\)/.test(p));
  const extra = problems.some((p) => /does not declare/.test(p));
  finish(missing && extra ? [] : ["control not flagged (missing fill: " + missing + ", unknown property: " + extra + ")"], "CONTROL FLAGGED");
} else {
  console.log(`records=${byId.size} scripts attached=${attached.size} drafts=${Object.keys(scripts).length}`);
  finish(problems, "RECORDS MATCH SCRIPTS");
}
