#!/usr/bin/env node
// WP-018: the vanilla FormKeys the test plugin names (tests/gates/WP-018/vanilla/vanilla-keys.txt, READ from the WP-010
// lookups) re-read from the game's own files, read-only: for every key that is not a placed reference, the record with
// that ID in that master's top-level group of that signature exists and carries that EditorID.
//   --data <dir>    the folder holding Starfield.esm and SFBGS003.esm (bor: "E:\SkipTracerDev\Stock Game\Data")
//   --out <file>    the listing (one KEY line per key)
//   --fixture       (cloud) build two small synthetic masters from the list in a temp folder and check those: the
//                   reader's self-test; with --control one EditorID in the fixture is changed and must be flagged;
//                   with --control-missing UCSecurityFaction's record is left out and must be flagged (a key without a
//                   record that is not on the engine-value list)
// Engine values (tests/gates/WP-018/vanilla/engine-values.txt, an explicit list with the source of each): FormKeys the
// game resolves although the master holds no record with that ID (b22: Aggression 0002BC, no AVIF record in
// Starfield.esm, used as a value by 213 vanilla records, resolved in the WP-018 session). A listed key with no record
// is reported as ENGINE, not flagged; a listed key whose record exists must still carry the listed EditorID; every
// listed key must be in vanilla-keys.txt with the same signature and EditorID. The synthetic masters hold no record for
// a listed key, as the real one.
// Placed references (REFR: the two landing markers) live in cell groups and are not read here; the session's forms
// line and city lines show they resolved (leaf-wp-018.2).
// Only groups of the wanted signatures are walked, by seeking (child groups skipped by their size); record data is
// read only for a wanted ID. Our medium plugin's IDs: a key's local ID is matched on the low 24 bits for a full master
// and on the low 16 bits for a medium one (SFBGS003.esm: FD00xxxx, or 01xxxxxx if its own file counts it after its one
// master: not measured, so both are read), the EditorID must be equal.
// Prints VANILLA KEYS CONFIRMED keys=<n> engine=<n> refs_skipped=<n>; a control prints VANILLA KEYS CONTROL FLAGGED.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { WP, args, read, repo, reporter } from "./lib.mjs";

const { opt, has } = args();
const CONTROL_MISSING = has("--control-missing");
const CONTROL = has("--control") || CONTROL_MISSING;
const r = reporter("VANILLA KEYS CONFIRMED", "VANILLA KEYS CONTROL FLAGGED", CONTROL);
const keys = read(path.join(WP, "vanilla", "vanilla-keys.txt")).split(/\r?\n/).filter((l) => l && !l.startsWith("#"))
  .map((l) => { const [formKey, sig, edid] = l.split("\t"); const [id, file] = formKey.split(":"); return { formKey, sig, edid, id: parseInt(id, 16), file }; });
const MEDIUM = { "SFBGS003.esm": true };
const engine = read(path.join(WP, "vanilla", "engine-values.txt")).split(/\r?\n/).filter((l) => l && !l.startsWith("#"))
  .map((l) => { const [formKey, sig, edid, source] = l.split("\t"); return { formKey, sig, edid, source }; });
const ENGINE = new Map(engine.map((e) => [e.formKey, e]));
for (const e of engine) {
  const k = keys.find((x) => x.formKey === e.formKey);
  if (!k || k.sig !== e.sig || k.edid !== e.edid) r.flag("E_ENGINE_LIST", `${e.formKey} ${e.sig} ${e.edid} is not in vanilla-keys.txt as listed`);
  if (!e.source || e.source.length < 20) r.flag("E_ENGINE_LIST", `${e.formKey} has no source`);
}

// ---- a synthetic master for the cloud self-test: TES4 + one top-level group per signature
function sub(sig, data) { const h = Buffer.alloc(6); h.write(sig, 0, "latin1"); h.writeUInt16LE(data.length, 4); return Buffer.concat([h, data]); }
function rec(sig, formId, subs, compress) {
  let data = Buffer.concat(subs);
  let flags = 0;
  if (compress) { const z = zlib.deflateSync(data); const n = Buffer.alloc(4); n.writeUInt32LE(data.length); data = Buffer.concat([n, z]); flags = 0x00040000; }
  const h = Buffer.alloc(24); h.write(sig, 0, "latin1"); h.writeUInt32LE(data.length, 4); h.writeUInt32LE(flags, 8); h.writeUInt32LE(formId >>> 0, 12);
  return Buffer.concat([h, data]);
}
function grup(label, body) { const h = Buffer.alloc(24); h.write("GRUP", 0, "latin1"); h.writeUInt32LE(24 + body.length, 4); h.write(label, 8, "latin1"); return Buffer.concat([h, body]); }
function fixture(dir) {
  for (const file of ["Starfield.esm", "SFBGS003.esm"]) {
    const bySig = {};
    for (const k of keys.filter((x) => x.file === file && x.sig !== "REFR")) {
      if (ENGINE.has(k.formKey)) continue; // as the real master: no record for an engine value
      if (CONTROL_MISSING && k.edid === "UCSecurityFaction") continue;
      const edid = CONTROL && !CONTROL_MISSING && k.edid === "UCSecurityFaction" ? "UCSecurityFactionX" : k.edid;
      const fid = MEDIUM[file] ? (0xFD000000 | (k.id & 0xffff)) : k.id;
      (bySig[k.sig] ||= []).push(rec(k.sig, fid, [sub("EDID", Buffer.from(edid + "\0", "latin1"))], k.sig === "NPC_"));
      // a decoy with a near ID and a child group (as a quest's dialogue) to exercise the skipping
      (bySig[k.sig] ||= []).push(rec(k.sig, fid + 1, [sub("EDID", Buffer.from("Decoy\0", "latin1"))], false));
      if (k.sig === "QUST") bySig[k.sig].push(grup("\0\0\0\0", rec("DIAL", fid + 2, [sub("EDID", Buffer.from("Child\0", "latin1"))], false)));
    }
    const tes4 = rec("TES4", 0, file === "SFBGS003.esm" ? [sub("MAST", Buffer.from("Starfield.esm\0", "latin1"))] : [], false);
    const groups = Object.entries(bySig).map(([s, recs]) => grup(s, Buffer.concat(recs)));
    fs.writeFileSync(path.join(dir, file), Buffer.concat([tes4, grup("GMST", Buffer.alloc(0)), ...groups]));
  }
}

function scan(file, wanted) {
  const found = {};
  const fd = fs.openSync(file, "r");
  try {
    const size = fs.fstatSync(fd).size, h = Buffer.alloc(24);
    fs.readSync(fd, h, 0, 24, 0);
    if (h.toString("latin1", 0, 4) !== "TES4") throw new Error(`${file} is not a plugin`);
    let p = 24 + h.readUInt32LE(4);
    while (p + 24 <= size) {
      fs.readSync(fd, h, 0, 24, p);
      const gsize = h.readUInt32LE(4), label = h.toString("latin1", 8, 12);
      if (h.toString("latin1", 0, 4) !== "GRUP") throw new Error(`top-level record at ${p}`);
      if (wanted[label]) {
        let q = p + 24;
        while (q + 24 <= p + gsize) {
          fs.readSync(fd, h, 0, 24, q);
          const sig = h.toString("latin1", 0, 4), dsize = h.readUInt32LE(4);
          if (sig === "GRUP") { q += dsize; continue; }
          const fid = h.readUInt32LE(12), flags = h.readUInt32LE(8);
          const want = wanted[label].find((k) => (MEDIUM[k.file] ? (fid & 0xffff) === (k.id & 0xffff) && (fid >>> 24 === 0xfd || fid >>> 24 === 1) : (fid & 0xffffff) === k.id && fid >>> 24 === 0));
          if (want) {
            let data = Buffer.alloc(dsize);
            fs.readSync(fd, data, 0, dsize, q + 24);
            if (flags & 0x00040000) data = zlib.inflateSync(data.subarray(4));
            let e = "", i = 0;
            while (i + 6 <= data.length) { const s = data.toString("latin1", i, i + 4), n = data.readUInt16LE(i + 4); if (s === "EDID") { e = data.toString("latin1", i + 6, i + 6 + n).replace(/\0+$/, ""); break; } i += 6 + n; }
            (found[want.formKey] ||= []).push({ fid, edid: e });
          }
          q += 24 + dsize;
        }
      }
      p += gsize;
    }
  } finally { fs.closeSync(fd); }
  return found;
}

let dir = opt("--data");
let tmp = null;
if (has("--fixture")) { tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wp018-keys-")); fixture(tmp); dir = tmp; }
if (!dir) { console.error("usage: check-vanilla-keys.mjs --data <Data folder> [--out f] | --fixture [--control]"); process.exit(2); }
const lines = [];
let n = 0, eng = 0;
const refs = keys.filter((k) => k.sig === "REFR");
for (const file of ["Starfield.esm", "SFBGS003.esm"]) {
  const fpath = path.join(repo(dir), file);
  if (!fs.existsSync(fpath)) { r.flag("E_FILE", `${fpath} not found`); continue; }
  const wanted = {};
  for (const k of keys.filter((x) => x.file === file && x.sig !== "REFR")) (wanted[k.sig] ||= []).push(k);
  const found = scan(fpath, wanted);
  for (const ks of Object.values(wanted)) for (const k of ks) {
    const hits = found[k.formKey] || [];
    const ok = hits.find((h) => h.edid === k.edid);
    if (!hits.length && ENGINE.has(k.formKey)) { eng++; lines.push(`ENGINE ${k.formKey} ${k.sig} ${k.edid} (no record: an engine value; engine-values.txt: ${ENGINE.get(k.formKey).source.split(";")[0]})`); continue; }
    if (!ok) r.flag("E_KEY", `${k.formKey} ${k.sig}: ${hits.length ? "EditorID " + hits.map((h) => h.edid).join("/") : "no record"}, the list says ${k.edid}`);
    else { n++; lines.push(`KEY ${k.formKey} ${k.sig} ${k.edid} file_id=${ok.fid.toString(16).toUpperCase().padStart(8, "0")}`); }
  }
}
for (const k of refs) lines.push(`SKIPPED ${k.formKey} REFR ${k.edid} (placed reference: the session's forms and city lines)`);
if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
if (opt("--out") && !CONTROL) fs.writeFileSync(repo(opt("--out")), lines.join("\n") + "\n");
if (n + eng + refs.length !== keys.length && !r.errors.length) r.flag("E_COUNT", `${n} confirmed + ${eng} engine values + ${refs.length} references != ${keys.length} keys`);
r.finish(`keys=${n} engine=${eng} refs_skipped=${refs.length}`);
