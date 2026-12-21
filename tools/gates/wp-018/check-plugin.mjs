#!/usr/bin/env node
// WP-018: reads the script properties (VMAD) of the built test plugin straight from its bytes (no Mutagen, no xEdit)
// and compares every one with the planned spec. Used in the cloud on a cloud build (leaf-wp-018.1) and on bor on the
// bor build with its recorded hash (leaf-wp-018.2).
//   --plugin <file.esm> (required)   --expect-sha256-file <f> (the file must hash to it)   --out <file> (the listing)
// Rules: every planned property of every quest is in the bytes with its type and value; an alias property (type 1
// with an alias ID >= 0) points at its own quest with the planned alias ID; an object property carries alias -1; the
// three contract quests carry SFBGS003_SQ_Bounty_QuestScript with BountyTargetAlias on alias 0; the masters are
// Starfield.esm and SFBGS003.esm.
// VMAD layout (Fallout 4 / Starfield, READ: xEdit wbDefinitionsSF1.pas wbVMAD, Mutagen ScriptObjectProperty; measured
// on the cloud build): version i16, object format i16 (2: unused u16, alias i16, FormID u32), script count u16; each
// script: name (u16 length + bytes), flags u8, property count u16; each property: name, type u8, flags u8, value
// (1 object, 2 string, 3 int32, 4 float, 5 bool u8). The quest fragment section after the scripts is not read.
// Each quest is also found by its EDID at the FormID the plan and the medium encoding give (E_FORMID).
// Prints PLUGIN VMAD OK quests=<n> props=<n> alias=<n>. --control (positive control): the same bytes with
// BountyAlive's BountyTargetAlias alias ID set to -1 and its AlwaysAlive flipped must be flagged (E_ALIAS, E_VALUE);
// prints PLUGIN CONTROL FLAGGED.
import crypto from "node:crypto";
import fs from "node:fs";
import { subrecords, recordData } from "../wp-206/layout-lib.mjs";
import { args, planProto, read, repo, reporter } from "./lib.mjs";

const { opt, has } = args();
const CONTROL = has("--control");
const r = reporter("PLUGIN VMAD OK", "PLUGIN CONTROL FLAGGED", CONTROL);
if (!opt("--plugin")) { console.error("usage: check-plugin.mjs --plugin <file.esm> [--expect-sha256-file f] [--out f] [--control]"); process.exit(2); }
const file = repo(opt("--plugin"));
if (!fs.existsSync(file)) { console.error(`FAIL E_FILE: ${file} not found`); process.exit(1); }
const buf = Buffer.from(fs.readFileSync(file));
if (opt("--expect-sha256-file")) {
  const want = read(repo(opt("--expect-sha256-file"))).trim().split(/\s+/)[0];
  const got = crypto.createHash("sha256").update(buf).digest("hex");
  if (want !== got) r.flag("E_HASH", `the plugin hashes to ${got}, the record says ${want}`);
}

// ---- read every QUST record (small plugin: read whole)
function records(b) {
  const out = [];
  if (b.toString("latin1", 0, 4) !== "TES4") throw new Error("not a plugin");
  const tes4 = subrecords(b.subarray(24, 24 + b.readUInt32LE(4)));
  const masters = tes4.filter((s) => s.sig === "MAST").map((s) => s.data.toString("latin1").replace(/\0+$/, ""));
  const walk = (start, end) => {
    let p = start;
    while (p + 24 <= end) {
      const sig = b.toString("latin1", p, p + 4), size = b.readUInt32LE(p + 4);
      if (sig === "GRUP") { walk(p + 24, p + size); p += size; continue; }
      if (sig === "QUST") {
        const e = subrecords(recordData(b.readUInt32LE(p + 8), b.subarray(p + 24, p + 24 + size))).find((x) => x.sig === "EDID");
        out.push({ formId: b.readUInt32LE(p + 12), flags: b.readUInt32LE(p + 8), dataAt: p + 24, size, edid: e ? e.data.toString("latin1").replace(/\0+$/, "") : "" });
      }
      p += 24 + size;
    }
  };
  walk(24 + b.readUInt32LE(4), b.length);
  return { masters, quests: out };
}
function vmad(data, base) {
  let p = 0;
  const s = () => { const n = data.readUInt16LE(p); const v = data.toString("latin1", p + 2, p + 2 + n); p += 2 + n; return v; };
  const version = data.readInt16LE(0), fmt = data.readInt16LE(2), count = data.readUInt16LE(4);
  p = 6;
  if (fmt !== 2) throw new Error(`object format ${fmt}, expected 2`);
  const scripts = [];
  for (let i = 0; i < count; i++) {
    const name = s(); p += 1;
    const n = data.readUInt16LE(p); p += 2;
    const props = [];
    for (let k = 0; k < n; k++) {
      const pname = s(); const type = data[p]; p += 2;
      const at = base + p;
      let value;
      if (type === 1) { value = { alias: data.readInt16LE(p + 2), formId: data.readUInt32LE(p + 4), at }; p += 8; }
      else if (type === 2) value = s();
      else if (type === 3) { value = data.readInt32LE(p); p += 4; }
      else if (type === 4) { value = data.readFloatLE(p); p += 4; }
      else if (type === 5) { value = data[p] !== 0; p += 1; }
      else throw new Error(`script ${name} property ${pname}: type ${type} is not read by this checker`);
      props.push({ name: pname, type, value, at });
    }
    scripts.push({ name, props });
  }
  return { version, scripts };
}

const { plan, error } = await planProto();
if (error) { console.error("FAIL E_PLAN: " + error); process.exit(1); }
const pluginName = file.split(/[\\/]/).pop();
let parsed = records(buf);
const expMasters = ["Starfield.esm", "SFBGS003.esm"];
if (parsed.masters.join(",") !== expMasters.join(",")) r.flag("E_MASTERS", `masters ${parsed.masters.join(",")}`);
// FormIDs in the file (tools/records/SkTrRecords/MediumEncoding.cs, docs/parts/FID/research.md): full masters take the
// top byte = their index among the full masters; medium masters FD <medium index> xxxx; our own records (a medium
// plugin) FD <number of medium masters> xxxx. Styles from the proto config's allowedMasters.
const cfg = JSON.parse(read(repo("tests/gates/WP-018/bor/proto/records.config.json")));
const styles = cfg.allowedMasters || {};
const full = parsed.masters.filter((m) => styles[m] === "Full"), medium = parsed.masters.filter((m) => styles[m] === "Medium");
const own = (name) => name === plan.plugin || name.replace(/\.es[mp]$/i, "") === pluginName.replace(/\.es[mp]$/i, "");
const toFile = (key) => {
  const [id, m] = key.split(":");
  const low = parseInt(id, 16);
  if (own(m)) return (0xFD000000 | (medium.length << 16) | (low & 0xFFFF)) >>> 0;
  if (styles[m] === "Medium") return (0xFD000000 | (medium.indexOf(m) << 16) | (low & 0xFFFF)) >>> 0;
  return ((full.indexOf(m) << 24) | low) >>> 0;
};
for (const q of plan.records.filter((x) => x.kind === "Quest")) {
  const f = parsed.quests.find((y) => y.edid === q.editorId);
  if (!f || f.formId !== toFile(`${q.formId}:${plan.plugin}`)) r.flag("E_FORMID", `${q.editorId}: ${f ? f.formId.toString(16) : "absent"} in the bytes, planned ${q.formId}`);
}
const quests = (b) => {
  const out = {};
  for (const q of records(b).quests) {
    const raw = b.subarray(q.dataAt, q.dataAt + q.size);
    if (q.flags & 0x00040000) throw new Error("compressed QUST in our plugin: not expected from the generator");
    let off = 0;
    for (const sr of subrecords(recordData(q.flags, raw))) {
      if (sr.sig === "VMAD") out[q.formId] = vmad(sr.data, q.dataAt + off + 6);
      off += 6 + sr.data.length;
    }
  }
  return out;
};
let got = quests(buf);
if (CONTROL) {
  const alive = plan.records.find((x) => x.editorId === "SkTr_Proto018_BountyAlive");
  const v = got[toFile(`${alive.formId}:${plan.plugin}`)];
  const props = v.scripts[0].props;
  const t = props.find((x) => x.name === "BountyTargetAlias"), a = props.find((x) => x.name === "AlwaysAlive");
  buf.writeInt16LE(-1, t.value.at + 2);
  buf[a.at] = a.value ? 0 : 1;
  got = quests(buf);
}
const lines = [];
let nq = 0, np = 0, na = 0;
for (const q of plan.records.filter((x) => x.kind === "Quest")) {
  const fid = toFile(`${q.formId}:${plan.plugin}`);
  const v = got[fid];
  if (!v) { r.flag("E_VMAD", `${q.editorId}: no VMAD in the plugin`); continue; }
  nq++;
  lines.push(`QUEST ${q.editorId} ${fid.toString(16).padStart(8, "0")} vmad=${v.version} scripts=${v.scripts.map((s) => s.name).join(",")}`);
  for (const ps of q.scripts || []) {
    const bs = v.scripts.find((s) => s.name === ps.name);
    if (!bs) { r.flag("E_SCRIPT", `${q.editorId}: no script ${ps.name}`); continue; }
    if (bs.props.length !== ps.properties.length) r.flag("E_COUNT", `${q.editorId} ${ps.name}: ${bs.props.length} properties in the bytes, ${ps.properties.length} planned`);
    for (const pp of ps.properties) {
      const bp = bs.props.find((x) => x.name === pp.name);
      const w = `${q.editorId}.${pp.name}`;
      if (!bp) { r.flag("E_PROP", `${w} missing`); continue; }
      np++;
      const T = { object: 1, alias: 1, string: 2, int: 3, float: 4, bool: 5 }[pp.type];
      if (bp.type !== T) { r.flag("E_TYPE", `${w} type ${bp.type}, planned ${pp.type}`); continue; }
      if (pp.type === "alias") {
        na++;
        if (bp.value.alias !== pp.value.alias) r.flag("E_ALIAS", `${w} alias ID ${bp.value.alias}, planned ${pp.value.alias}`);
        if (bp.value.formId !== toFile(pp.value.quest)) r.flag("E_ALIAS", `${w} quest ${bp.value.formId.toString(16)}, planned ${pp.value.quest}`);
        if (bp.value.formId !== fid) r.flag("E_ALIAS", `${w} points at another quest`);
        lines.push(`  ALIAS ${pp.name} quest=${bp.value.formId.toString(16).padStart(8, "0")} alias=${bp.value.alias}`);
      } else if (pp.type === "object") {
        if (bp.value.alias !== -1) r.flag("E_ALIAS", `${w} is an object property with alias ID ${bp.value.alias}`);
        if (bp.value.formId !== toFile(pp.value)) r.flag("E_VALUE", `${w} = ${bp.value.formId.toString(16)}, planned ${pp.value}`);
      } else if (pp.type === "float" ? Math.abs(bp.value - pp.value) > 1e-4 : bp.value !== pp.value) r.flag("E_VALUE", `${w} = ${bp.value}, planned ${pp.value}`);
    }
  }
}
const contracts = plan.records.filter((x) => x.kind === "Quest" && (x.scripts || []).some((s) => s.name === "SFBGS003_SQ_Bounty_QuestScript"));
if (contracts.length !== 3) r.flag("E_CONTRACTS", `${contracts.length} contract quests planned, expected 3`);
for (const q of contracts) {
  const v = got[toFile(`${q.formId}:${plan.plugin}`)];
  const t = v?.scripts.find((s) => s.name === "SFBGS003_SQ_Bounty_QuestScript")?.props.find((x) => x.name === "BountyTargetAlias");
  if (!t || t.value.alias !== 0) r.flag("E_ALIAS", `${q.editorId}: BountyTargetAlias is not alias 0 in the bytes`);
}
if (opt("--out") && !CONTROL) fs.writeFileSync(repo(opt("--out")), lines.join("\n") + "\n");
if (CONTROL) {
  const codes = new Set(r.errors.map((e) => e.split(":")[0]));
  for (const c of ["E_ALIAS", "E_VALUE"]) if (!codes.has(c)) { console.error(`FAIL control: ${c} not flagged`); process.exit(1); }
}
r.finish(`quests=${nq} props=${np} alias=${na}`);
