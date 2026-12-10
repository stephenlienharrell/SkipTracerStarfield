#!/usr/bin/env node
// leaf-prep-b1-tooling:G16 (WP-007 draft; MASTER-PLAN s.2.3 "a second, independent Node check of the ESM's record headers
// fails on any FormID outside the plugin's own range"; final audit P-07, positive control "one override of each master").
// Generates synthetic plugins in a temp folder (binaries are never committed): a clean medium plugin with own records
// in a top group, in a nested CELL group and in a zlib-compressed record; then one fault each. tools/build/esm.mjs
// must pass the clean one and report each fault; tools/build/esm-check.mjs must exit 0 / 1 on the clean / a bad file.
// Prints ESM CHECK OK.
import path from "node:path";
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { spawnSync } from "node:child_process";
import { finish, tmpDir, rmTree, fromRoot, REPO_ROOT } from "./lib.mjs";
import { checkPlugin, pluginBytes, recordBytes, groupBytes, FLAG_ESM, FLAG_MEDIUM, FLAG_LOCALIZED, FLAG_COMPRESSED } from "../../build/esm.mjs";

function compressed(type, formId) {
  const raw = Buffer.from("EDID\x10\x00SkTr_Compressed\0", "latin1");
  const size = Buffer.alloc(4); size.writeUInt32LE(raw.length);
  return recordBytes(type, formId, Buffer.concat([size, deflateSync(raw)]), FLAG_COMPRESSED);
}

function plugin({ flags = FLAG_ESM | FLAG_MEDIUM, masters, extraGlob = [], extraCell = [] } = {}) {
  const glob = groupBytes("GLOB", [recordBytes("GLOB", 0x01000800, Buffer.from("EDID\x11\x00SkTr_G_DebugMode\0", "latin1")), recordBytes("GLOB", 0x01000801), ...extraGlob]);
  const cell = groupBytes("CELL", [groupBytes("\0\0\0\0", [recordBytes("CELL", 0x01000802), groupBytes("\x02\x08\x00\x02", [recordBytes("REFR", 0x01000803), compressed("REFR", 0x01000804), ...extraCell], 8)], 2)]);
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
    ["own object ID above FFFF", "above FFFF", plugin({ extraGlob: [recordBytes("GLOB", 0x01010000)] })],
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
  const refBad = pluginBytes({ flags: FLAG_ESM, masters: ["Starfield.esm"] });
  if (!checkPlugin(clean, { reference: refBad }).problems.some((x) => x.includes("assumed medium bit is wrong"))) failures.push("a reference without bit 0x400 was not flagged");
  let threw = false;
  try { checkPlugin(Buffer.concat([clean, Buffer.from("GRUP")])); } catch { threw = true; }
  if (!threw) failures.push("a truncated plugin did not raise an error");
  const cf = path.join(dir, "SkipTracer.esm"), bf = path.join(dir, "Bad.esm");
  writeFileSync(cf, clean);
  writeFileSync(bf, cases[0][2]);
  const run = (f) => spawnSync(process.execPath, [fromRoot("tools/build/esm-check.mjs"), f], { encoding: "utf8", cwd: REPO_ROOT });
  const ok = run(cf);
  if (ok.status !== 0 || !/ESM HEADER OK records=5 own=5 masters=Starfield\.esm,SFBGS003\.esm/.test(ok.stdout)) failures.push("esm-check.mjs on the clean plugin: exit " + ok.status + " " + ok.stdout + ok.stderr);
  const bad = run(bf);
  if (bad.status !== 1 || !/override of Starfield\.esm/.test(bad.stderr)) failures.push("esm-check.mjs on an override: exit " + bad.status);
} finally {
  rmTree(dir);
}
finish(failures, "ESM CHECK OK");
