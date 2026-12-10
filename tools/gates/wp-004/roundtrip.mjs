#!/usr/bin/env node
// leaf-prep-b1-tooling:G9, G10 (WP-004 draft): the Spriggit round-trip compare (MASTER-PLAN WP-004: "Spriggit import
// of the export reproduces a byte-identical or record-identical plugin"; the throwaway plugin with one record of
// every type survives export, import and re-export "with the same SF1Edit text dump record for record").
// Compares the SKTR_DUMP v1 of the original plugin with the dump of the Spriggit-imported plugin, record by record
// (own records by signature and object ID, so record order does not matter) and line by line (sorted, so line
// order does not matter), plus the file's masters and header flags. Writes a per-signature table.
//   --original <dump> --imported <dump> [--file <plugin>] [--header <SkTr_HeaderGate report of the imported plugin>]
//   [--report <out.md>] [--must-differ] [--must-flag-badids]
// With --header, the imported plugin must also show OUTOFRANGE=0 and HITME=0 (Mutagen issue 756: a medium plugin's
// own records written in full-master form; MASTER-PLAN s.2.2) or the round-trip fails.
// Prints ROUNDTRIP MATCH records=<n> signatures=<n>; with --must-differ prints CONTROL FLAGGED only when at least one
// changed record and one missing record are reported; with --must-flag-badids (needs --header) prints CONTROL FLAGGED
// BAD FORMIDS only when the header report's OUTOFRANGE or HITME count is reported.
import { writeFileSync } from "node:fs";
import { parseArgs, finish, fromRoot, readText } from "./lib.mjs";
import { parseDump, recordKey, byCodeUnit, parseHeaderReport } from "../../xedit/dump-format.mjs";

function single(dump, name) {
  if (name) return dump.files.find((f) => f.name.toLowerCase() === name.toLowerCase());
  return dump.files.length === 1 ? dump.files[0] : dump.files.find((f) => f.name.toLowerCase() === "skiptracer.esm");
}

export function compare(a, b) {
  const diffs = [];
  if (a.masters.join(",") !== b.masters.join(",")) diffs.push({ kind: "header", text: "masters " + a.masters.join(",") + " -> " + b.masters.join(",") });
  if (a.flags !== b.flags) diffs.push({ kind: "header", text: "flags 0x" + a.flags.toString(16) + " -> 0x" + b.flags.toString(16) });
  const ma = new Map(a.records.map((r) => [recordKey(r), r]));
  const mb = new Map(b.records.map((r) => [recordKey(r), r]));
  const table = new Map();
  const row = (sig) => { if (!table.has(sig)) table.set(sig, { records: 0, identical: 0, changed: 0, missing: 0, extra: 0, skipped: 0 }); return table.get(sig); };
  const isSkipped = (r) => r.lines.length === 1 && /^BODY = <skipped: /.test(r.lines[0]);
  for (const [k, r] of ma) {
    const t = row(r.sig); t.records++;
    const o = mb.get(k);
    if (!o) { t.missing++; diffs.push({ kind: "missing", sig: r.sig, text: k + " " + r.edid + " missing after import" }); continue; }
    if (isSkipped(r) && isSkipped(o)) { t.skipped++; continue; }
    const la = [...r.lines].sort(byCodeUnit), lb = [...o.lines].sort(byCodeUnit);
    const sa = new Set(la), sb = new Set(lb);
    const gone = la.filter((l) => !sb.has(l)), added = lb.filter((l) => !sa.has(l));
    if (r.edid !== o.edid || r.deleted !== o.deleted || gone.length || added.length || la.length !== lb.length) {
      t.changed++;
      diffs.push({ kind: "changed", sig: r.sig, text: k + " " + r.edid + ": " + [...gone.map((l) => "- " + l), ...added.map((l) => "+ " + l)].slice(0, 6).join(" | ") });
    } else t.identical++;
  }
  for (const [k, r] of mb) if (!ma.has(k)) { row(r.sig).extra++; diffs.push({ kind: "extra", sig: r.sig, text: k + " " + r.edid + " only after import" }); }
  return { diffs, table };
}

const { flags } = parseArgs(process.argv.slice(2), ["--original", "--imported", "--file", "--header", "--report"]);
if (!flags["--original"] || !flags["--imported"]) { console.error("usage: --original <dump> --imported <dump> [--file p] [--header r] [--report out.md] [--must-differ]"); process.exit(2); }
const a = single(parseDump(readText(fromRoot(flags["--original"]))), flags["--file"]);
const b = single(parseDump(readText(fromRoot(flags["--imported"]))), flags["--file"]);
const failures = [];
if (!a || !b) failures.push("plugin not found in both dumps");
const { diffs, table } = a && b ? compare(a, b) : { diffs: [], table: new Map() };
if (flags["--header"]) {
  const rep = parseHeaderReport(readText(fromRoot(flags["--header"])));
  const f = rep.files[(b ? b.name : "").toLowerCase()];
  if (!f) failures.push("header report has no FILE=" + (b && b.name));
  else if (f.counts.OUTOFRANGE !== 0 || f.counts.HITME !== 0) diffs.push({ kind: "header", text: "imported plugin has bad FormIDs: OUTOFRANGE=" + f.counts.OUTOFRANGE + " HITME=" + f.counts.HITME + " (Mutagen issue 756)" });
}
const sigs = [...table.keys()].sort(byCodeUnit);
const verdict = (t) => (t.changed + t.missing + t.extra ? "FAIL" : t.skipped ? (t.identical ? "pass; " : "") + "not compared: SF1Edit 4.1.5s cannot parse it, review from a CK export" : "pass");
const md = ["| Signature | Records | Identical | Changed | Missing after import | Only after import | Not compared | Verdict |", "|---|---|---|---|---|---|---|---|",
  ...sigs.map((s) => { const t = table.get(s); return "| " + s + " | " + t.records + " | " + t.identical + " | " + t.changed + " | " + t.missing + " | " + t.extra + " | " + t.skipped + " | " + verdict(t) + " |"; })];
for (const l of md) console.log(l);
for (const d of diffs) console.log("DIFF " + d.kind + ": " + d.text);
if (flags["--report"]) writeFileSync(fromRoot(flags["--report"]), "# Round-trip compare\n\nOriginal: `" + flags["--original"] + "`\nImported: `" + flags["--imported"] + "`\n\n" + md.join("\n") + "\n\n" + diffs.map((d) => "- " + d.kind + ": " + d.text).join("\n") + "\n");
if (flags["--must-flag-badids"]) {
  // positive control for the Mutagen-756 test (leaf-wp-004.1): passes only when the --header report's bad FormIDs
  // are reported, whatever the record compare says.
  if (!diffs.some((d) => d.kind === "header")) failures.push("no bad-FormID finding from the --header report");
  finish(failures, "CONTROL FLAGGED BAD FORMIDS");
} else if (flags["--must-differ"]) {
  if (!diffs.some((d) => d.kind === "changed")) failures.push("no changed record reported");
  if (!diffs.some((d) => d.kind === "missing")) failures.push("no missing record reported");
  finish(failures, "CONTROL FLAGGED");
} else {
  if (!sigs.length) failures.push("no records compared");
  finish([...failures, ...diffs.map((d) => d.kind + ": " + d.text)], "ROUNDTRIP MATCH records=" + (a ? a.records.length : 0) + " signatures=" + sigs.length);
}
