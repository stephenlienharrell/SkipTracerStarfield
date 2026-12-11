#!/usr/bin/env node
// WP-206 leaf-wp-206.1 (static, the cloud cannot compile C#; the compile and the byte tests are leaf-wp-206.2 B1):
// the C# writer emits the vanilla alias layout by default and the dumper reads it back.
//   RecordWriter.cs parses each alias's plan "layout" with AliasLayout.Parse, sets ALFG = 0 on reference and location
//   aliases and VoiceTypes = FormKey.Null on reference aliases when the layout asks for them;
//   AliasLayout.cs maps null and "vanilla" to (Alfg: true, Vtck: true) and knows exactly the probe names the planner
//   accepts (b12, noVtck, noAlfg); RecordDumper.cs writes ["layout"] for both alias kinds via AliasLayout.Of;
//   AliasLayoutTests.cs has [Fact] tests for the vanilla bytes, the probes and the read-back.
// Prints WRITER EMITS VANILLA ALIAS LAYOUT.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const R = path.resolve(HERE, "..", "..", "records");
const rd = (...p) => fs.readFileSync(path.join(R, ...p), "utf8");
const w = rd("SkTrRecords", "RecordWriter.cs"), l = rd("SkTrRecords", "AliasLayout.cs"), d = rd("SkTrRecords", "RecordDumper.cs");
const t = rd("SkTrRecords.Tests", "AliasLayoutTests.cs"), py = rd("recordslib", "planner.py");
const fails = [];
const need = (ok, what) => { if (!ok) fails.push(what); };
need(/var layout = AliasLayout\.Parse\(Plan\.Str\(a, "layout"\)\);/.test(w), "writer: AliasLayout.Parse of the plan's layout");
need(/if \(layout\.Alfg\) la\.ALFG = 0;/.test(w), "writer: ALFG = 0 on location aliases");
need(/if \(layout\.Alfg\) ra\.ALFG = 0;/.test(w), "writer: ALFG = 0 on reference aliases");
need(/if \(layout\.Vtck\) ra\.VoiceTypes\.SetTo\(FormKey\.Null\);/.test(w), "writer: VTCK = NULL on reference aliases");
need(/null or "vanilla" => new\(true, true\)/.test(l), "AliasLayout: null/vanilla -> ALFG and VTCK");
const csNames = [...l.matchAll(/^\s+"(\w+)" => new\(/gm)].map((m) => m[1]).sort();
const pyNames = ((/allowed = \(([^)]*)\) if alias_type == "reference"/.exec(py) || [])[1] || "").match(/"(\w+)"/g)?.map((s) => s.slice(1, -1)).sort() || [];
need(csNames.length === 3 && csNames.join() === pyNames.join(), `probe names: C# ${csNames} vs planner ${pyNames}`);
need((d.match(/\["layout"\] = AliasLayout\.Of\((r|l)\)/g) || []).length === 2, "dumper: layout for both alias kinds");
for (const f of ["VanillaLayoutIsWrittenForEveryAlias", "ProbeLayoutsLackWhatTheyName", "LayoutReadsBackEqualToThePlan"])
  need(new RegExp(`\\[Fact\\]\\s*public void ${f}\\(`).test(t), `test ${f}`);
need(/"ALST ALID FNAM ALFG VTCK ALED"/.test(t) && /"ALLS ALID FNAM ALFG ALED"/.test(t) && /"ALST ALID FNAM ALED"/.test(t), "tests assert the exact subrecord sequences");
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log("WRITER EMITS VANILLA ALIAS LAYOUT");
