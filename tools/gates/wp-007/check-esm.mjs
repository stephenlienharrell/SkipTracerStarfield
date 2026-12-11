#!/usr/bin/env node
// leaf-prep-b1-tooling:G16 (WP-007 draft; MASTER-PLAN s.2.3 "a second, independent Node check of the ESM's record headers
// fails on any FormID outside the plugin's own range"; final audit P-07, positive control "one override of each master").
// Generates synthetic plugins in a temp folder (binaries are never committed): a clean medium plugin with own records
// in a top group, in a nested CELL group and in a zlib-compressed record; then one fault each. tools/build/esm.mjs
// must pass the clean one and report each fault; tools/build/esm-check.mjs must exit 0 / 1 on the clean / a bad file.
// Own records use the CK-native medium encoding FD <number of medium masters> xxxx (FD01xxxx with Starfield.esm and
// SFBGS003.esm; docs/parts/FID/research.md). Positive controls for that rule: the old flag-only convert's 01xxxxxx,
// the pre-2026-12-10 02xxxxxx, FD02xxxx and FExxxxxx are each flagged invalid (HITME) on every record; FD00xxxx is an
// override of SFBGS003.esm; a companion plugin with SkipTracer.esm as a second medium master owns FD02xxxx and its
// FD01xxxx is an override of SkipTracer.esm. Prints ESM CHECK OK.
import path from "node:path";
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { spawnSync } from "node:child_process";
import { finish, tmpDir, rmTree, fromRoot, REPO_ROOT } from "./lib.mjs";
import { checkPlugin, classify, encoding, ownFormId, pluginBytes, recordBytes, groupBytes, FLAG_ESM, FLAG_MEDIUM, FLAG_LOCALIZED, FLAG_COMPRESSED } from "../../build/esm.mjs";

function compressed(type, formId) {
  const raw = Buffer.from("EDID\x10\x00SkTr_Compressed\0", "latin1");
  const size = Buffer.alloc(4); size.writeUInt32LE(raw.length);
  return recordBytes(type, formId, Buffer.concat([size, deflateSync(raw)]), FLAG_COMPRESSED);
}

// prefix: the own-record prefix (0xFD010000 = CK-native medium own index; the controls pass the wrong ones).
function plugin({ flags = FLAG_ESM | FLAG_MEDIUM, masters, extraGlob = [], extraCell = [], prefix = 0xfd010000 } = {}) {
  const id = (n) => (prefix | n) >>> 0;
  const glob = groupBytes("GLOB", [recordBytes("GLOB", id(0x800), Buffer.from("EDID\x11\x00SkTr_G_DebugMode\0", "latin1")), recordBytes("GLOB", id(0x801)), ...extraGlob]);
  const cell = groupBytes("CELL", [groupBytes("\0\0\0\0", [recordBytes("CELL", id(0x802)), groupBytes("\x02\x08\x00\x02", [recordBytes("REFR", id(0x803)), compressed("REFR", id(0x804)), ...extraCell], 8)], 2)]);
  return pluginBytes({ flags, masters, groups: [glob, cell] });
}

const failures = [];
const dir = tmpDir("sktr-esm-");
try {
  const clean = plugin();
  const res = checkPlugin(clean);
  if (res.problems.length) failures.push("clean plugin flagged: " + res.problems.join("; "));
  if (res.summary.records !== 5 || res.summary.own !== 5) failures.push("clean plugin: walked " + res.summary.records + " records, own " + res.summary.own + " (want 5 and 5: nested and compressed records must be read)");
  const ref = pluginBytes({ flags: FLAG_ESM | FLAG_MEDIUM, masters: ["Starfield.esm"] });
  if (checkPlugin(clean, { reference: ref }).problems.length) failures.push("clean plugin flagged with a medium reference");
  const cases = [
    ["override of Starfield.esm", "override of Starfield.esm", plugin({ extraGlob: [recordBytes("GLOB", 0x000136ae)] })],
    ["override of SFBGS003.esm (medium master, FD)", "override of a medium master (SFBGS003.esm)", plugin({ extraGlob: [recordBytes("GLOB", 0xfd000a10)] })],
    ["override inside a compressed record in a nested group", "override of Starfield.esm", plugin({ extraCell: [compressed("REFR", 0x00012345)] })],
    ["invalid master index", "invalid master index", plugin({ extraGlob: [recordBytes("GLOB", 0x02000900)] })],
    ["one 01xxxxxx record among FD01 records (old flag-only convert)", "HITME: full index 01", plugin({ extraGlob: [recordBytes("GLOB", 0x01000900)] })],
    ["medium index above the medium master count (FD02)", "HITME: medium index 02", plugin({ extraGlob: [recordBytes("GLOB", 0xfd020900)] })],
    ["light index (FE)", "HITME: light (FE)", plugin({ extraGlob: [recordBytes("GLOB", 0xfe000900)] })],
    ["own object ID above FFFF (full-style plugin)", "above FFFF", plugin({ flags: FLAG_ESM, prefix: 0x01000000, extraGlob: [recordBytes("GLOB", 0x01010000)] })],
    ["Localized flag", "LOCALIZED", plugin({ flags: FLAG_ESM | FLAG_MEDIUM | FLAG_LOCALIZED })],
    ["no medium flag", "medium flag", plugin({ flags: FLAG_ESM })],
    ["no ESM flag", "ESM flag", plugin({ flags: FLAG_MEDIUM })],
    ["third master", "want exactly Starfield.esm,SFBGS003.esm", plugin({ masters: ["Starfield.esm", "SFBGS003.esm", "SFBGS050.esm"] })],
  ];
  for (const [name, want, buf] of cases) {
    const p = checkPlugin(buf).problems;
    if (!p.some((x) => x.includes(want))) failures.push(name + " not flagged (got " + JSON.stringify(p) + ")");
    else console.log("flagged " + name);
  }
  // Every record under a wrong own prefix is flagged (5 of 5): the old 01 convert, the old 02 rule, FD02, FE.
  for (const [label, prefix, needle] of [["01xxxxxx", 0x01000000, "HITME: full index 01"], ["02xxxxxx", 0x02000000, "HITME: full index 02"],
    ["FD02xxxx", 0xfd020000, "HITME: medium index 02"], ["FE00xxxx", 0xfe000000, "HITME: light"]]) {
    const r = checkPlugin(plugin({ prefix }));
    const hits = r.problems.filter((x) => x.includes(needle)).length;
    if (hits !== 5 || r.summary.own !== 0) failures.push("own prefix " + label + ": " + hits + " of 5 records flagged, own " + r.summary.own);
    else console.log("flagged every record under own prefix " + label);
  }
  // Companion plugin (wp-007 RT-23 shape): SkipTracer.esm is its second medium master, so it owns FD02xxxx and FD01xxxx
  // is an override of SkipTracer.esm, FD00xxxx of SFBGS003.esm.
  {
    const masters = ["Starfield.esm", "SFBGS003.esm", "SkipTracer.esm"], mediumMasters = ["SFBGS003.esm", "SkipTracer.esm"];
    const enc = encoding(masters, mediumMasters, true);
    if (ownFormId(enc, 0x800) !== 0xfd020800) failures.push("companion own FormID of 800 is " + ownFormId(enc, 0x800).toString(16) + ", want fd020800");
    const comp = pluginBytes({ masters, groups: [groupBytes("GLOB", [recordBytes("GLOB", 0xfd020800), recordBytes("GLOB", 0xfd020801)])] });
    const okc = checkPlugin(comp, { masters, mediumMasters });
    if (okc.problems.length || okc.summary.own !== 2) failures.push("companion with FD02 own records flagged: " + okc.problems.join("; "));
    const badc = checkPlugin(pluginBytes({ masters, groups: [groupBytes("GLOB", [recordBytes("GLOB", 0xfd020800), recordBytes("GLOB", 0xfd010800), recordBytes("GLOB", 0xfd000800)])] }), { masters, mediumMasters });
    if (!badc.problems.some((x) => x.includes("override of a medium master (SkipTracer.esm)")) || !badc.problems.some((x) => x.includes("override of a medium master (SFBGS003.esm)")))
      failures.push("companion overrides of SkipTracer.esm / SFBGS003.esm not flagged: " + JSON.stringify(badc.problems));
    else console.log("companion: FD02 own, FD01 override of SkipTracer.esm, FD00 override of SFBGS003.esm");
  }
  // classify() on single IDs: the full-master refs, medium-master refs and own IDs of SkipTracer.esm.
  {
    const enc = encoding(["Starfield.esm", "SFBGS003.esm"], ["SFBGS003.esm"], true);
    const want = [[0x00012345, "full"], [0xfd000a10, "medium"], [0xfd010800, "own"], [0xfd01ffff, "own"], [0x01000800, "invalid"], [0xfd020800, "invalid"], [0xff000800, "invalid"]];
    const bad = want.filter(([f, k]) => classify(f, enc).kind !== k);
    if (bad.length) failures.push("classify: " + bad.map(([f, k]) => f.toString(16) + " is " + classify(f, enc).kind + " not " + k).join(", "));
    else console.log("classify: " + want.length + " IDs as expected");
  }
  const refBad = pluginBytes({ flags: FLAG_ESM, masters: ["Starfield.esm"] });
  if (!checkPlugin(clean, { reference: refBad }).problems.some((x) => x.includes("assumed medium bit is wrong"))) failures.push("a reference without bit 0x400 was not flagged");
  let threw = false;
  try { checkPlugin(Buffer.concat([clean, Buffer.from("GRUP")])); } catch { threw = true; }
  if (!threw) failures.push("a truncated plugin did not raise an error");
  const cf = path.join(dir, "SkipTracer.esm"), bf = path.join(dir, "Bad.esm"), of = path.join(dir, "Old01.esm");
  writeFileSync(cf, clean);
  writeFileSync(bf, cases[0][2]);
  writeFileSync(of, plugin({ prefix: 0x01000000 }));
  const run = (f) => spawnSync(process.execPath, [fromRoot("tools/build/esm-check.mjs"), f], { encoding: "utf8", cwd: REPO_ROOT });
  const ok = run(cf);
  if (ok.status !== 0 || !/ESM HEADER OK records=5 own=5 masters=Starfield\.esm,SFBGS003\.esm/.test(ok.stdout)) failures.push("esm-check.mjs on the clean plugin: exit " + ok.status + " " + ok.stdout + ok.stderr);
  const bad = run(bf);
  if (bad.status !== 1 || !/override of Starfield\.esm/.test(bad.stderr)) failures.push("esm-check.mjs on an override: exit " + bad.status);
  const old = run(of);
  if (old.status !== 1 || (old.stderr.match(/HITME: full index 01/g) || []).length !== 5) failures.push("esm-check.mjs on the old 01 encoding: exit " + old.status + " " + old.stderr.split(/\r?\n/)[0]);
  else console.log("esm-check.mjs fails the old 01xxxxxx encoding on all 5 records");
} finally {
  rmTree(dir);
}
finish(failures, "ESM CHECK OK");
