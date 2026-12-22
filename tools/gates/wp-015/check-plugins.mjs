#!/usr/bin/env node
// WP-015: byte-level check of the four dev-only test plugins (independent of Mutagen; tools/build/esm.mjs reads the
// record headers):
//   SkTr_Proto_WP015.esm                 harness plugin (records generator): ESM+medium, masters Starfield.esm only,
//                                        own object IDs 001000-0010FF
//   SkTr_Proto_WP015_Ships.esm      (A)  ESM+medium, no blueprint bit, own IDs 001100-00117F or (b27, full copies) one of
//                                        the plan's shipRanges of A (ships.plan.json: 002000-004FFF, 00C000-00C7FF)
//   BlueprintShips-SkTr_Proto_WP015.esm (B) ESM+medium+blueprint bit 0x800, own IDs 001180-0011EF or B's shipRanges
//   SkTr_Proto_WP015_FullCell.esm   (C)  b26 dev-only full-cell copies: ESM+medium, no blueprint bit, own IDs 002000-00FFFF
//   SkTr_Proto_WP015_Mode.esm            ESM, no masters, exactly one GLOB 0011F0
// Every file: no override of a master's record (D26), no invalid FormID, masters only from Starfield.esm,
// SFBGS003.esm and BlueprintShips-Starfield.esm (the last is reported: needing it is decision RT-23, not a byte fault).
//   --dir <folder>   check the plugins there (bor: E:\SkipTracerDev\scratch\WP015\out)
//   --self-test      synthesizes good and bad plugins in memory (esm.mjs pluginBytes) and requires the good set to pass
//                    and each bad one to be flagged with its code (E_OVERRIDE, E_RANGE, E_FLAGS, E_MASTER, E_MODE)
// Prints PLUGINS OK files=4 ... (or PLUGINS SELF-TEST OK good=pass bad=<n>/<n>).
import fs from "node:fs";
import path from "node:path";
import { readPlugin, encoding, classify, hex8, FLAG_ESM, FLAG_MEDIUM, pluginBytes, groupBytes, recordBytes } from "../../build/esm.mjs";
import { REPO, SHIPS_PLAN, opt, readJson } from "./lib.mjs";

const BLUEPRINT = 0x800;
const KNOWN = ["Starfield.esm", "SFBGS003.esm", "BlueprintShips-Starfield.esm"];
// b27: a full copy takes its IDs from its plugin's shipRanges (ships.plan.json), next to the plugin's own range
const PLAN = readJson(SHIPS_PLAN);
const extra = (label) => Object.values(((PLAN.plugins || {})[label] || {}).shipRanges || {}).map(([a, b]) => [parseInt(a, 16), parseInt(b, 16)]);
export const FILES = {
  proto: { file: "SkTr_Proto_WP015.esm", first: 0x1000, last: 0x10ff, flags: FLAG_ESM | FLAG_MEDIUM, notFlags: BLUEPRINT, masters: ["Starfield.esm"] },
  A: { file: "SkTr_Proto_WP015_Ships.esm", first: 0x1100, last: 0x117f, also: extra("A"), flags: FLAG_ESM | FLAG_MEDIUM, notFlags: BLUEPRINT },
  B: { file: "BlueprintShips-SkTr_Proto_WP015.esm", first: 0x1180, last: 0x11ef, also: extra("B"), flags: FLAG_ESM | FLAG_MEDIUM | BLUEPRINT, notFlags: 0 },
  // b26: the dev-only full-cell plugin (ships.plan.json fullCellVariants): its own block 002000-00FFFF; checked only
  // when named in --only or present in the folder
  C: { file: "SkTr_Proto_WP015_FullCell.esm", first: 0x2000, last: 0xffff, flags: FLAG_ESM | FLAG_MEDIUM, notFlags: BLUEPRINT, optional: true },
  mode: { file: "SkTr_Proto_WP015_Mode.esm", first: 0x11f0, last: 0x11f0, flags: FLAG_ESM, notFlags: FLAG_MEDIUM | BLUEPRINT, masters: [], mode: true },
};

export function checkOne(buf, spec) {
  const codes = [];
  const p = readPlugin(buf);
  if ((p.flags & spec.flags) !== spec.flags) codes.push(`E_FLAGS ${spec.file}: flags 0x${hex8(p.flags)} lack 0x${hex8(spec.flags)}`);
  if (p.flags & spec.notFlags) codes.push(`E_FLAGS ${spec.file}: flags 0x${hex8(p.flags)} have 0x${hex8(p.flags & spec.notFlags)}`);
  if (spec.masters && p.masters.join(",") !== spec.masters.join(",")) codes.push(`E_MASTER ${spec.file}: masters ${p.masters.join(",") || "(none)"}, want ${spec.masters.join(",") || "(none)"}`);
  for (const m of p.masters) if (!KNOWN.includes(m)) codes.push(`E_MASTER ${spec.file}: master ${m}`);
  const enc = encoding(p.masters, new Set(["sfbgs003.esm"]), (p.flags & FLAG_MEDIUM) !== 0);
  const own = [];
  for (const r of p.records) {
    const c = classify(r.formId, enc);
    if (c.kind === "own") {
      own.push(r);
      const inside = (c.obj >= spec.first && c.obj <= spec.last) || (spec.also || []).some(([a, b]) => c.obj >= a && c.obj <= b);
      if (!inside) codes.push(`E_RANGE ${spec.file}: ${r.sig} ${hex8(r.formId)} outside ${[[spec.first, spec.last], ...(spec.also || [])].map(([a, b]) => a.toString(16) + "-" + b.toString(16)).join(",")}`);
    } else if (c.kind === "full" || c.kind === "medium") codes.push(`E_OVERRIDE ${spec.file}: ${r.sig} ${hex8(r.formId)} overrides ${c.master}`);
    else codes.push(`E_OVERRIDE ${spec.file}: ${r.sig} ${hex8(r.formId)} invalid FormID (${c.why})`);
  }
  if (spec.mode && (p.records.length !== 1 || p.records[0].sig !== "GLOB")) codes.push(`E_MODE ${spec.file}: ${p.records.length} records (${p.records.map((r) => r.sig).join(",")}), want one GLOB`);
  const bySig = {};
  for (const r of p.records) bySig[r.sig] = (bySig[r.sig] || 0) + 1;
  return { codes, summary: `${spec.file} masters=${p.masters.join("+") || "none"} flags=0x${hex8(p.flags)} records=${p.records.length} own=${own.length} sigs=${Object.entries(bySig).map(([k, v]) => `${k}:${v}`).join(",")}` };
}

function synth() {
  const own = (enc, obj) => (enc === "medium0" ? (0xfd000000 | obj) >>> 0 : enc === "full0" ? obj : enc);
  const rec = (sig, id) => recordBytes(sig, id, Buffer.alloc(4));
  const grp = (sig, ids) => groupBytes(sig, ids.map((id) => rec(sig, id)));
  const good = {
    proto: pluginBytes({ flags: FLAG_ESM | FLAG_MEDIUM, masters: ["Starfield.esm"], groups: [grp("KYWD", [own("medium0", 0x1000)]), grp("QUST", [own("medium0", 0x1002)])] }),
    A: pluginBytes({ flags: FLAG_ESM | FLAG_MEDIUM, masters: ["Starfield.esm"], groups: [grp("FLST", [own("medium0", 0x1100)]), grp("GBFM", [own("medium0", 0x1103), own("medium0", 0xc000)])] }),
    B: pluginBytes({ flags: FLAG_ESM | FLAG_MEDIUM | BLUEPRINT, masters: ["Starfield.esm"], groups: [grp("FLST", [own("medium0", 0x1180)]), grp("GBFM", [own("medium0", 0x1181)])] }),
    mode: pluginBytes({ flags: FLAG_ESM, masters: [], groups: [grp("GLOB", [own("full0", 0x11f0)])] }),
  };
  const bad = [
    ["E_OVERRIDE", "A", pluginBytes({ flags: FLAG_ESM | FLAG_MEDIUM, masters: ["Starfield.esm"], groups: [grp("GBFM", [0x00054511])] })],
    ["E_RANGE", "A", pluginBytes({ flags: FLAG_ESM | FLAG_MEDIUM, masters: ["Starfield.esm"], groups: [grp("GBFM", [own("medium0", 0x1190)])] })],
    ["E_RANGE", "A", pluginBytes({ flags: FLAG_ESM | FLAG_MEDIUM, masters: ["Starfield.esm"], groups: [grp("GBFM", [own("medium0", 0xc800)])] })],
    ["E_FLAGS", "B", pluginBytes({ flags: FLAG_ESM | FLAG_MEDIUM, masters: ["Starfield.esm"], groups: [grp("GBFM", [own("medium0", 0x1181)])] })],
    ["E_FLAGS", "A", pluginBytes({ flags: FLAG_ESM | FLAG_MEDIUM | BLUEPRINT, masters: ["Starfield.esm"], groups: [grp("GBFM", [own("medium0", 0x1101)])] })],
    ["E_MASTER", "proto", pluginBytes({ flags: FLAG_ESM | FLAG_MEDIUM, masters: ["Starfield.esm", "SkipTracer.esm"], groups: [] })],
    ["E_MODE", "mode", pluginBytes({ flags: FLAG_ESM, masters: [], groups: [grp("GLOB", [own("full0", 0x11f0)]), grp("KYWD", [own("full0", 0x11f0)])] })],
  ];
  return { good, bad };
}

const argv = process.argv.slice(2);
if (argv.includes("--self-test")) {
  const { good, bad } = synth();
  const fails = [];
  for (const [k, buf] of Object.entries(good)) { const r = checkOne(buf, FILES[k]); if (r.codes.length) fails.push(`good ${k}: ${r.codes.join(" | ")}`); }
  let flagged = 0;
  for (const [code, k, buf] of bad) {
    const r = checkOne(buf, FILES[k]);
    if (r.codes.some((c) => c.startsWith(code + " "))) { flagged++; console.log(`flagged ${code}: ${r.codes.find((c) => c.startsWith(code + " "))}`); }
    else fails.push(`bad ${code} (${k}) not flagged: ${r.codes.join(" | ") || "nothing"}`);
  }
  if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
  console.log(`PLUGINS SELF-TEST OK good=pass bad=${flagged}/${bad.length}`);
  process.exit(0);
}
const dir = opt(argv, "--dir");
if (!dir) { console.error("FAIL: --dir <folder> or --self-test"); process.exit(2); }
const only = opt(argv, "--only");
const fails = [];
let n = 0;
const masters = new Set();
for (const [k, spec] of Object.entries(FILES)) {
  if (only && !only.split(",").includes(k)) continue;
  const p = path.resolve(REPO, dir, spec.file);
  if (!fs.existsSync(p)) { if (!(spec.optional && !only)) fails.push(`missing ${spec.file}`); continue; }
  const r = checkOne(fs.readFileSync(p), spec);
  console.log(r.summary);
  readPlugin(p).masters.forEach((m) => masters.add(m));
  fails.push(...r.codes);
  n++;
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`PLUGINS OK files=${n} masters=${[...masters].join("+") || "none"} blueprintMaster=${masters.has("BlueprintShips-Starfield.esm") ? "yes" : "no"}`);
