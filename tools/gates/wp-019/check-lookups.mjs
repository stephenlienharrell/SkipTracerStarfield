#!/usr/bin/env node
// WP-019 leaf-wp-019.2 A2 (and leaf-wp-019.1 on fixtures): reads the SF1Edit lookups report
// (tools/pc/xedit/SkTr_WP019Lookups.pas; tests/gates/WP-019/evidence/lookups.txt) and records what it says:
//   - the report is whole (header, END line, counts equal to the NODE lines), it saw PCM trees, branches and content
//     nodes in Starfield.esm, and read the vanilla interdiction quests;
//   - how other files hang PCM nodes under Starfield.esm branches (tools/gates/wp-019/lib.mjs pcmInsertion: route
//     prtn-only, parent-list, mixed or none);
//   - the record behind the interdiction quests' InterdictionSat alias, if any.
//   --report <file>   the report (default the evidence one)
//   --expect-route <r> (fixtures) the route must be this one
//   --must-flag       positive control: the report must be refused (prints LOOKUPS CONTROL FLAGGED)
//   --out <file>      also write the summary there
// Prints LOOKUPS RECORDED nodes=<n> pcmt=<n> pcbn=<n> pccn=<n> cross=<n> no_override=<n> route=<r> quests=<n> sat=<...>.
import fs from "node:fs";
import path from "node:path";
import { args, EV, fromRepo, interdictionSat, parseLookups, pcmInsertion, readText } from "./lib.mjs";

const { flags } = args();
const p = flags["--report"] ? fromRepo(flags["--report"]) : path.join(EV, "lookups.txt");
const fails = [];
const r = fs.existsSync(p) ? parseLookups(readText(p)) : (fails.push(`missing ${p}`), parseLookups(""));
if (!r.header) fails.push("no SKTR_WP019_LOOKUPS v1 header");
if (!r.end) fails.push("no SKTR_WP019_END line (the run stopped early)");
const count = (sig) => r.nodes.filter((n) => n.sig === sig).length;
if (r.end) {
  for (const [k, v] of [["nodes", r.nodes.length], ["pcmt", count("PCMT")], ["pcbn", count("PCBN")], ["pccn", count("PCCN")], ["quests", r.quests.length], ["named", r.named.length]])
    if (r.end[k] !== v) fails.push(`END ${k}=${r.end[k]} but the report holds ${v}`);
}
const sf = (sig) => r.nodes.filter((n) => n.sig === sig && n.master === "Starfield.esm").length;
if (!sf("PCMT")) fails.push("no PCM tree (PCMT) in Starfield.esm");
if (!sf("PCBN")) fails.push("no PCM branch (PCBN) in Starfield.esm");
if (!sf("PCCN")) fails.push("no PCM content node (PCCN) in Starfield.esm");
if (!r.quests.some((q) => /Interdiction$/i.test(q.edid))) fails.push("none of the Free Lanes interdiction quests was read");
if (!r.files.some((f) => f.name === "SFBGS00D.esm")) fails.push("SFBGS00D.esm was not loaded (run without --short)");
const s = pcmInsertion(r);
if (flags["--expect-route"] && s.route !== flags["--expect-route"]) fails.push(`route ${s.route}, expected ${flags["--expect-route"]}`);
const line = `LOOKUPS RECORDED nodes=${r.nodes.length} pcmt=${count("PCMT")} pcbn=${count("PCBN")} pccn=${count("PCCN")} cross=${s.cross} parent_overridden=${s.parentOverridden} listed=${s.listed} no_override=${s.noOverride} no_override_listed=${s.noOverrideListed} route=${s.route} quests=${r.quests.length} named=${r.named.length} sat=${interdictionSat(r)}`;
const detail = s.examples.map((e) => `EXAMPLE ${e}`);
if (flags["--out"] && !fails.length) fs.writeFileSync(fromRepo(flags["--out"]), [...detail, line].join("\n") + "\n");
if (flags["--must-flag"]) {
  if (!fails.length) { console.error("FAIL control: the report passes"); process.exit(1); }
  for (const f of fails) console.log("FLAG " + f);
  console.log("LOOKUPS CONTROL FLAGGED");
  process.exit(0);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
for (const d of detail) console.log(d);
console.log(line);
