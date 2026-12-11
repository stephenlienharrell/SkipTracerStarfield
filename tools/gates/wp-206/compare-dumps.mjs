#!/usr/bin/env node
// WP-206 cloud comparison: the QUST alias layout of vanilla multi-alias quests (SF1Edit trees, tests/gates/WP-206/
// vanilla/xedit-alias-sections.txt) against the WP-021 b12 plugin (its SF1Edit dump, tests/gates/WP-206/b12/
// b12-evidence.txt) and against the fixed generator's layout (fixtures.mjs "generator", read from bytes by
// layout-lib.mjs). Names the difference: the subrecords every vanilla alias of a kind carries that b12 lacks.
// Also reads the b12 alias-probe line (what GetAlias(0..2) returned) so the symptom is measured, not copied.
//   node compare-dumps.mjs [--vanilla <file>] [--b12 <file>] [--out <file>]
// Prints per-kind presence tables and, when every assertion holds,
//   DIFFERENCE NAMED ref_missing=<sigs> loc_missing=<sigs> anam=<same|differs> generator_missing=none
// Assertions: >=3 vanilla quests with >=2 aliases; every vanilla reference alias has ALST ALID FNAM ALED (sanity);
// the b12 aliases lack a non-empty set of subrecords that 100% of vanilla reference aliases carry; the generator
// fixture lacks none of them; ANAM (next alias ID > max ID) holds in vanilla and in b12; the probe line shows GetAlias(0)
// returning the alias whose ALST is not 0 and GetAlias(1) None.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readQuests, aliasSection } from "./layout-lib.mjs";
import { writeFixture } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const vanillaFile = path.resolve(REPO, opt("--vanilla", "tests/gates/WP-206/vanilla/xedit-alias-sections.txt"));
const b12File = path.resolve(REPO, opt("--b12", "tests/gates/WP-206/b12/b12-evidence.txt"));
const out = [];
const say = (l) => { out.push(l); console.log(l); };
const fails = [];
const SIG = /^\s*([A-Z0-9_]{4}) - /;
const HEADS = { "Reference Alias": "reference", "Location Alias": "location", "Ref Collection Alias": "collection" };

// SF1Edit tree text: "==== QUST <EDID>" sections; alias nodes are indented headers; each SIG line belongs to the
// innermost open node with a smaller indent.
export function parseTree(text) {
  const quests = [];
  let q = null, stack = [];
  for (const line of text.split(/\r?\n/)) {
    const m = /^==== QUST (\S+)/.exec(line);
    if (m) { q = { edid: m[1], anam: null, aliases: [] }; quests.push(q); stack = []; continue; }
    if (!q) continue;
    const ind = line.length - line.trimStart().length;
    const t = line.trim();
    const am = /^ANAM - Next Alias ID = (\d+)/.exec(t);
    if (am && ind === 2) { q.anam = Number(am[1]); continue; }
    while (stack.length && stack[stack.length - 1].indent >= ind) stack.pop();
    if (HEADS[t]) {
      const node = { kind: HEADS[t], indent: ind, sigs: [], id: null };
      if (node.kind !== "collection") q.aliases.push(node);
      stack.push(node);
      continue;
    }
    const s = SIG.exec(line);
    if (s && stack.length) {
      const node = stack[stack.length - 1];
      node.sigs.push(s[1]);
      const idm = /^(ALST|ALLS) - Alias ID = (\d+)/.exec(t);
      if (idm) node.id = Number(idm[2]);
    }
  }
  return quests;
}

// SkTr_DumpRecords flat lines: "Aliases\Reference Alias[0000]\ALST - Alias ID = 0", "ANAM - Next Alias ID = 2".
export function parseFlat(text) {
  const quests = [];
  let q = null;
  for (const line of text.split(/\r?\n/)) {
    const m = /^@@RECORD SIG=QUST .*EDID=(\S+)/.exec(line);
    if (m) { q = { edid: m[1], anam: null, aliases: [], byKey: {} }; quests.push(q); continue; }
    if (line.startsWith("@@")) { q = null; continue; }
    if (!q) continue;
    const am = /^ANAM - Next Alias ID = (\d+)/.exec(line);
    if (am) { q.anam = Number(am[1]); continue; }
    const pm = /^Aliases\\((Reference|Location) Alias(?:\[\d+\])?)\\([A-Z0-9_]{4}) - (.*)$/.exec(line);
    if (!pm) continue;
    let a = q.byKey[pm[1]];
    if (!a) { a = q.byKey[pm[1]] = { kind: pm[2] === "Reference" ? "reference" : "location", sigs: [], id: null }; q.aliases.push(a); }
    if (!a.sigs.includes(pm[3])) a.sigs.push(pm[3]);
    const nm = /^Alias Name = (\S+)/.exec(pm[4]);
    if (pm[3] === "ALID" && nm) a.name = nm[1];
    const idm = /^Alias ID = (\d+)/.exec(pm[4]);
    if (idm) a.id = Number(idm[1]);
  }
  return quests;
}

function presence(aliases) {
  const count = {};
  for (const a of aliases) for (const s of new Set(a.sigs)) count[s] = (count[s] || 0) + 1;
  return count;
}
const universal = (aliases) => { const c = presence(aliases); return Object.keys(c).filter((s) => c[s] === aliases.length).sort(); };
const anamOk = (q) => q.anam !== null && q.aliases.every((a) => a.id === null || q.anam > a.id);

function main() {
  const vanilla = parseTree(fs.readFileSync(vanillaFile, "utf8"));
  const b12Text = fs.readFileSync(b12File, "utf8");
  const b12 = parseFlat(b12Text).filter((q) => q.aliases.length);
  const vMulti = vanilla.filter((q) => q.aliases.length >= 2);
  if (vMulti.length < 3) fails.push(`only ${vMulti.length} vanilla quests with 2 or more aliases (need 3)`);
  const vRef = vanilla.flatMap((q) => q.aliases.filter((a) => a.kind === "reference"));
  const vLoc = vanilla.flatMap((q) => q.aliases.filter((a) => a.kind === "location"));
  const bRef = b12.flatMap((q) => q.aliases.filter((a) => a.kind === "reference"));
  const bLoc = b12.flatMap((q) => q.aliases.filter((a) => a.kind === "location"));
  say(`vanilla quests=${vanilla.length} (${vanilla.map((q) => `${q.edid}:${q.aliases.length}`).join(" ")}) reference=${vRef.length} location=${vLoc.length}`);
  say(`b12 quests=${b12.length} (${b12.map((q) => `${q.edid}:${q.aliases.length}`).join(" ")}) reference=${bRef.length} location=${bLoc.length}`);
  const vp = presence(vRef), bp = presence(bRef);
  say("reference alias subrecord presence (vanilla n/" + vRef.length + " | b12 n/" + bRef.length + "):");
  for (const s of Object.keys({ ...vp, ...bp }).sort()) say(`  ${s} vanilla=${vp[s] || 0} b12=${bp[s] || 0}`);
  const vRefU = universal(vRef), vLocU = universal(vLoc);
  say(`in every vanilla reference alias: ${vRefU.join(" ")}`);
  say(`in every vanilla location alias: ${vLocU.join(" ")}`);
  for (const s of ["ALST", "ALID", "FNAM", "ALED"]) if (!vRefU.includes(s)) fails.push(`sanity: vanilla reference aliases without ${s}`);
  if (!vRef.length || !bRef.length) fails.push("no reference aliases parsed");
  const refMissing = vRefU.filter((s) => bRef.some((a) => !a.sigs.includes(s)));
  const refMissingAll = refMissing.filter((s) => bRef.every((a) => !a.sigs.includes(s)));
  const locMissing = bLoc.length ? vLocU.filter((s) => bLoc.some((a) => !a.sigs.includes(s))) : [];
  if (!refMissing.length) fails.push("b12 reference aliases carry every subrecord of the vanilla ones: no difference found");
  if (refMissing.join() !== refMissingAll.join()) fails.push(`b12 aliases differ among themselves (${refMissing} vs ${refMissingAll})`);
  const anamV = vanilla.every(anamOk), anamB = b12.every(anamOk);
  say(`ANAM next alias ID above every alias ID: vanilla=${anamV} b12=${anamB} (${b12.map((q) => `${q.edid}=${q.anam}`).join(" ")})`);
  if (!anamV) fails.push("a vanilla quest breaks the ANAM rule");
  // the generator's layout, from bytes
  const gq = readQuests(writeFixture("generator"));
  const gAliases = gq.flatMap((q) => aliasSection(q.subs).aliases);
  const gRefMissing = vRefU.filter((s) => gAliases.filter((a) => a.kind === "reference").some((a) => !a.sigs.includes(s)));
  const gLocMissing = vLocU.filter((s) => gAliases.filter((a) => a.kind === "location").some((a) => !a.sigs.includes(s)));
  say(`generator fixture: reference=${gAliases.filter((a) => a.kind === "reference").length} location=${gAliases.filter((a) => a.kind === "location").length} missing=${[...gRefMissing, ...gLocMissing].join(",") || "none"}`);
  if (gRefMissing.length || gLocMissing.length) fails.push(`the generator fixture lacks ${[...gRefMissing, ...gLocMissing]}`);
  // the symptom, from the b12 alias-probe lines
  const enc = b12.find((q) => q.edid === "SkTr_Proto021_Enc");
  const probes = b12Text.split(/\r?\n/).filter((l) => l.includes("alias-probe|"));
  if (!enc || !probes.length) fails.push("no b12 encounter quest or no alias-probe line");
  else {
    for (const line of probes) {
      const m0 = /enc0=\[(?:Reference)?Alias <alias (\w+) on quest SkTr_Proto021_Enc/.exec(line), m1 = /enc1=(\w+)/.exec(line);
      const hit = m0 && enc.aliases.find((a) => a.name === m0[1]);
      say(`b12 symptom: GetAlias(0) -> ${m0 ? m0[1] : "?"} (its ALST is ${hit ? hit.id : "?"}), GetAlias(1) -> ${m1 ? m1[1] : "?"}`);
      if (!(hit && hit.id !== 0 && m1 && m1[1] === "None")) fails.push(`probe line does not show the b12 symptom (${line.slice(0, 80)})`);
    }
  }
  if (fails.length) { for (const f of fails) say("FAIL " + f); write(); process.exitCode = 1; return; }
  say(`DIFFERENCE NAMED ref_missing=${refMissing.join(",")} loc_missing=${locMissing.join(",") || "n/a(b12 has no location alias)"} anam=${anamV === anamB ? "same" : "differs"} generator_missing=none`);
  write();
}
function write() { const o = opt("--out"); if (o) fs.writeFileSync(path.resolve(o), out.join("\n") + "\n"); }
main();
