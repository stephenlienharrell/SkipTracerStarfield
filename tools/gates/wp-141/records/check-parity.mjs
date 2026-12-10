#!/usr/bin/env node
// G12/G12c: static parity between the plan schema and the C# code (the cloud cannot compile C#).
// Every field of every kind in schema/fields.json is read by RecordWriter.cs ("field" literal) and written by
// RecordDumper.cs (["field"] index); every enum the writer parses is listed in schema/enums.json.
// usage: node check-parity.mjs --root tools/records [--fields other-fields.json] [--must-flag CODE]
import path from "node:path";
import { args, readJson, readText, repoPath, reporter } from "./lib.mjs";

const { opt } = args();
const root = repoPath(opt("--root", "tools/records"));
const fields = readJson(opt("--fields") ? repoPath(opt("--fields")) : path.join(root, "schema", "fields.json"));
const enums = readJson(path.join(root, "schema", "enums.json")).enums;
const r = reporter("RECORDS PARITY OK");
const writer = readText(path.join(root, "SkTrRecords", "RecordWriter.cs")) + readText(path.join(root, "SkTrRecords", "Conditions.cs"));
const dumper = readText(path.join(root, "SkTrRecords", "RecordDumper.cs"));
let n = 0;
for (const [kind, spec] of Object.entries(fields.kinds)) {
  for (const f of spec.fields) {
    n++;
    if (!writer.includes(`"${f}"`)) r.flag("E_FIELD_NOT_WRITTEN", `${kind}.${f} is never read by RecordWriter.cs`);
    if (!dumper.includes(`["${f}"]`)) r.flag("E_FIELD_NOT_DUMPED", `${kind}.${f} is never written by RecordDumper.cs`);
  }
}
const used = new Set();
for (const m of writer.matchAll(/Plan\.(?:Enum|Flags)<([A-Za-z.]+)>/g)) used.add(m[1]);
for (const e of used) if (!enums[e]) r.flag("E_ENUM_UNLISTED", `${e} is parsed by the writer but not in schema/enums.json`);
if (used.size < 10) r.flag("E_ENUM_UNLISTED", `only ${used.size} enum types found in the writer; the parity scan is broken`);
if (!r.errors.length) console.log(`fields=${n} enums=${used.size}`);
r.finish();
