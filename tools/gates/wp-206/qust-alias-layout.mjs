#!/usr/bin/env node
// WP-206: the QUST alias layout of a plugin, read from its bytes (layout-lib.mjs), checked against the vanilla layout:
// ANAM (> largest alias ID) before the first alias; each reference alias ALST ALID FNAM ALFG ... VTCK [ALTM] ALED;
// each location alias ALLS ALID FNAM ALFG ... ALED.
//   --plugin <file> | --fixture <name>   the plugin (fixture names: fixtures.mjs, written to a temp folder)
//   --quest <EDID[,EDID...]>             only these quests (each must exist and have aliases)
//   --min-aliases <n>                    each named quest must have at least n aliases
//   --check                              exit 0 + "QUST ALIAS LAYOUT OK quests=<q> aliases=<a>" when every quest matches
//   --must-flag <CODE>                   positive control: exit 0 + "LAYOUT CONTROL FLAGGED <CODE> findings=<n>" only when
//                                        every selected quest has at least one finding with that code
//   --stats                              every quest with aliases: counts per rule; "VANILLA ALIAS STATS ..." line
//   --expect-sha256-file <file>          the plugin's SHA-256 must equal the first word of this file (the recorded build)
//   --out <file>                         also write the printed lines (LF) to this file
// Without --check/--must-flag/--stats it prints the layout (one line per alias).
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { readQuests, aliasSection, layoutFindings, describe } from "./layout-lib.mjs";
import { writeFixture } from "./fixtures.mjs";

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const has = (k) => argv.includes(k);
const lines = [];
const say = (l) => { lines.push(l); console.log(l); };
function finish(code) {
  const out = opt("--out");
  if (out) { fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, lines.join("\n") + "\n"); }
  process.exitCode = code;
}

function main() {
let file = opt("--plugin");
if (!file && opt("--fixture")) file = writeFixture(opt("--fixture"));
if (!file) { console.error("FAIL: --plugin <file> or --fixture <name>"); process.exitCode = 2; return; }
let quests;
try { quests = readQuests(file); } catch (e) { console.error("FAIL: " + e.message); process.exitCode = 2; return; }
const fails = [];
if (opt("--expect-sha256-file")) {
  const want = fs.readFileSync(opt("--expect-sha256-file"), "utf8").trim().split(/\s+/)[0].toLowerCase();
  const got = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
  if (want !== got) fails.push(`E_HASH ${path.basename(file)} is ${got.slice(0, 12)}, the record says ${want.slice(0, 12)}`);
  else say(`# sha256=${got} (equals the record)`);
}
let selected = quests.filter((q) => aliasSection(q.subs).aliases.length);
if (opt("--quest")) {
  const want = opt("--quest").split(",").map((s) => s.trim()).filter(Boolean);
  selected = [];
  for (const w of want) {
    const q = quests.find((x) => x.edid.toLowerCase() === w.toLowerCase());
    if (!q) { fails.push(`E_NO_QUEST ${w} is not in ${path.basename(file)}`); continue; }
    selected.push(q);
  }
}
const min = Number(opt("--min-aliases") || 1);
for (const q of selected) {
  const n = aliasSection(q.subs).aliases.length;
  if (n < min) fails.push(`E_FEW_ALIASES ${q.edid} has ${n} aliases, fewer than ${min}`);
}
say(`# plugin=${path.basename(file)} quests=${quests.length} selected=${selected.length}`);
for (const q of selected) for (const l of describe(q)) say(l);

if (has("--stats")) {
  const st = { quests: 0, ref: 0, ref_alfg_4th: 0, ref_vtck_last: 0, loc: 0, loc_alfg_4th: 0, anam_before: 0, matching_quests: 0 };
  const odd = [];
  for (const q of selected) {
    const { aliases, anamIndex, firstIndex } = aliasSection(q.subs);
    st.quests++;
    if (anamIndex >= 0 && anamIndex < firstIndex) st.anam_before++;
    for (const a of aliases) {
      if (a.kind === "reference") {
        st.ref++;
        if (a.sigs[3] === "ALFG") st.ref_alfg_4th++;
        const vi = a.sigs.indexOf("VTCK");
        if (vi >= 0 && a.sigs.slice(vi + 1, -1).every((x) => x === "ALTM")) st.ref_vtck_last++;
      } else { st.loc++; if (a.sigs[3] === "ALFG") st.loc_alfg_4th++; }
    }
    const f = layoutFindings(q);
    if (!f.length) st.matching_quests++; else odd.push(...f.slice(0, 3));
  }
  for (const o of odd.slice(0, 200)) say("ODD " + o);
  say("VANILLA ALIAS STATS " + Object.entries(st).map(([k, v]) => `${k}=${v}`).join(" "));
  if (fails.length) { for (const f of fails) say("FAIL " + f); return finish(1); }
  return finish(0);
}

const findings = selected.flatMap((q) => layoutFindings(q).map((f) => ({ q: q.edid, f })));
for (const x of findings) say("FINDING " + x.f);
if (has("--must-flag")) {
  const code = opt("--must-flag");
  const unflagged = selected.filter((q) => !layoutFindings(q).some((f) => f.includes(" " + code + " ")));
  if (fails.length || !selected.length || unflagged.length) {
    for (const f of fails) say("FAIL " + f);
    for (const q of unflagged) say(`FAIL control ${q.edid} has no ${code} finding`);
    return finish(1);
  }
  say(`LAYOUT CONTROL FLAGGED ${code} findings=${findings.filter((x) => x.f.includes(" " + code + " ")).length}`);
  return finish(0);
}
if (has("--check")) {
  if (!selected.length) fails.push("E_NOTHING no quest with aliases selected");
  if (fails.length || findings.length) { for (const f of fails) say("FAIL " + f); say(`FAIL findings=${findings.length}`); return finish(1); }
  say(`QUST ALIAS LAYOUT OK quests=${selected.length} aliases=${selected.reduce((n, q) => n + aliasSection(q.subs).aliases.length, 0)}`);
  return finish(0);
}
if (fails.length) { for (const f of fails) say("FAIL " + f); return finish(1); }
finish(0);
}
main();
