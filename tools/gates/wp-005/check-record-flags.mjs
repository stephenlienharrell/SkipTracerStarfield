// leaf-prep-b1.1 G10: the build sheets set the flags the plan requires.
// - the eleven quests of the §2.10 snapshot table: Start Game Enabled yes, Hidden yes (E-01)
// - SkTr_Memory: Aliases none (P-10); SkTr_DebugCmd: Start Game Enabled no (TP-34, TP-35); no SkTr_Test_* quest starts at game start
// - SkTr_G_DebugMode: Value 0 (TP-35); SkTr_G_PluginVersion: Constant yes (RT-30)
// - one SkTr_G_Flag_<Layer> per layer the §2.9 snapshot names, each Value 0 ("unfinished layers ship off")
// - every EditorID starts with SkTr_ (§2.3)
// Usage: node check-record-flags.mjs <sheet.md>...
import { positional, finish, readText, fromRoot } from "./lib.mjs";
import { readSheets } from "./records-lib.mjs";

const recs = readSheets(positional());
const problems = [];
const merged = new Map();
for (const r of recs) {
  const m = merged.get(r.id) || { id: r.id, sig: r.sig, fields: {} };
  Object.assign(m.fields, r.fields);
  merged.set(r.id, m);
}
const field = (id, f) => (merged.get(id) ? merged.get(id).fields[f.toLowerCase()] : undefined);
const yes = (v) => /^yes\b/i.test(String(v || "").trim());
const no = (v) => /^no\b/i.test(String(v || "").trim());

const snap210 = readText(fromRoot("tests", "gates", "WP-005", "plan-2.10-snapshot.md"));
const quests = [...snap210.matchAll(/^\|\s*`(SkTr_[A-Za-z]+)`\s*\|/gm)].map((m) => m[1]);
if (quests.length !== 11) problems.push(`the §2.10 snapshot lists ${quests.length} quests (the plan says eleven)`);
for (const q of quests) {
  if (!merged.has(q)) { problems.push(`${q} is not in the sheets`); continue; }
  if (merged.get(q).sig !== "QUST") problems.push(`${q} is ${merged.get(q).sig}, not QUST`);
  if (!yes(field(q, "Start Game Enabled"))) problems.push(`${q}: Start Game Enabled is "${field(q, "Start Game Enabled")}" (want yes)`);
  if (!yes(field(q, "Hidden"))) problems.push(`${q}: Hidden is "${field(q, "Hidden")}" (want yes)`);
}
if (!/^none\b/i.test(field("SkTr_Memory", "Aliases") || "")) problems.push(`SkTr_Memory: Aliases is "${field("SkTr_Memory", "Aliases")}" (want none)`);
if (!no(field("SkTr_DebugCmd", "Start Game Enabled"))) problems.push(`SkTr_DebugCmd: Start Game Enabled is "${field("SkTr_DebugCmd", "Start Game Enabled")}" (want no)`);
for (const m of merged.values()) if (/^SkTr_Test_/.test(m.id) && !no(m.fields["start game enabled"])) problems.push(`${m.id} starts at game start`);
if (String(field("SkTr_G_DebugMode", "Value")).trim() !== "0") problems.push(`SkTr_G_DebugMode: Value is "${field("SkTr_G_DebugMode", "Value")}" (want 0)`);
if (!yes(field("SkTr_G_PluginVersion", "Constant"))) problems.push(`SkTr_G_PluginVersion: Constant is "${field("SkTr_G_PluginVersion", "Constant")}" (want yes)`);

const snap29 = readText(fromRoot("tests", "gates", "WP-005", "plan-2.9-snapshot.md"));
const flagLine = snap29.match(/one flag per content layer \(([^)]*)\)/);
if (!flagLine) problems.push("cannot find the layer flag list in the §2.9 snapshot");
else {
  const names = [...flagLine[1].matchAll(/`(SkTr_G_Flag_[A-Za-z]+)`|`_([A-Za-z]+)`/g)].map((m) => m[1] || "SkTr_G_Flag_" + m[2]);
  if (names.length < 7) problems.push(`only ${names.length} layer flags read from §2.9`);
  for (const n of names) {
    if (!merged.has(n)) problems.push(`${n} is not in the sheets`);
    else if (String(field(n, "Value")).trim() !== "0") problems.push(`${n}: Value is "${field(n, "Value")}" (want 0)`);
  }
  console.log("layer flags: " + names.join(", "));
}
for (const m of merged.values()) if (!/^SkTr_/.test(m.id)) problems.push(`EditorID ${m.id} lacks the SkTr_ prefix`);
console.log(`records=${merged.size} quests=${quests.length}`);
finish(problems, "RECORD FLAGS OK");
