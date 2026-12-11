#!/usr/bin/env node
// G6/G6c: the mode-B convert (.esp work file -> same-named medium-master .esm) and the header rule.
// The test plugin is built here in Node, independently of the Python writer of tools/records/recordslib/esp.py.
// usage: node check-convert.mjs                                  (G6)
//        node check-convert.mjs --control extra-master --must-flag E_MASTER_NOT_ALLOWED   (G6c)
import fs from "node:fs";
import path from "node:path";
import { args, cli, reporter, tmp } from "./lib.mjs";

const { opt } = args();
const control = opt("--control");
const r = reporter("RECORDS CONVERT OK");

function sub(type, body) { const h = Buffer.alloc(6); h.write(type, 0, "latin1"); h.writeUInt16LE(body.length, 4); return Buffer.concat([h, body]); }
function plugin(masters, flags, tail) {
  const hedr = Buffer.alloc(12); hedr.writeFloatLE(0.96, 0); hedr.writeUInt32LE(0, 4); hedr.writeUInt32LE(0x800, 8);
  const parts = [sub("HEDR", hedr), sub("CNAM", Buffer.from("SkTr gate\0"))];
  for (const m of masters) parts.push(sub("MAST", Buffer.from(m + "\0")), sub("DATA", Buffer.alloc(8)));
  const body = Buffer.concat(parts);
  const head = Buffer.alloc(24); head.write("TES4", 0, "latin1"); head.writeUInt32LE(body.length, 4); head.writeUInt32LE(flags, 8);
  head.writeUInt16LE(0x237, 20);
  return Buffer.concat([head, body, tail]);
}
function masters(buf) {
  const size = buf.readUInt32LE(4), out = [];
  for (let p = 24; p < 24 + size;) { const t = buf.toString("latin1", p, p + 4), n = buf.readUInt16LE(p + 4); if (t === "MAST") out.push(buf.toString("utf8", p + 6, p + 6 + n - 1)); p += 6 + n; }
  return out;
}
const codes = (out) => out.split(/\r?\n/).map((l) => l.split(":")[0]).filter((c) => /^E_[A-Z_]+$/.test(c));

const d = tmp();
// A well-formed empty QUST group: the convert is flag-only for a work file WITHOUT records (FID change: a file with
// records needs the Mutagen re-encode, `sktr_records.py esm`, and convert refuses it with E_CONVERT_RECORDS).
const tail = Buffer.concat([Buffer.from("GRUP"), (() => { const b = Buffer.alloc(20); b.writeUInt32LE(24, 0); b.write("QUST", 4, "latin1"); b.fill(7, 12); return b; })()]);
const esp = path.join(d, "SkipTracer.esp"), esm = path.join(d, "SkipTracer.esm");
if (control === "extra-master") {
  fs.writeFileSync(esp, plugin(["Starfield.esm", "SFBGS003.esm", "sfta01.esm"], 0, tail));
  for (const res of [cli("header", "--plugin", esp), cli("convert", "--in", esp, "--out", esm)]) {
    if (res.code === 0) r.flag("E_ACCEPTED", "a plugin with a third master passed");
    for (const c of codes(res.out)) r.flag(c, res.out.trim());
  }
  if (fs.existsSync(esm)) r.flag("E_ACCEPTED", "convert wrote an .esm for a plugin with a third master");
  r.finish();
}
const before = plugin(["Starfield.esm", "SFBGS003.esm"], 0x80, tail);
fs.writeFileSync(esp, before);
const res = cli("convert", "--in", esp, "--out", esm);
if (res.code !== 0) r.flag("E_CONVERT", res.out.trim());
else {
  const after = fs.readFileSync(esm);
  if (after.length !== before.length) r.flag("E_CONVERT_BYTES", `length ${before.length} -> ${after.length}`);
  const diff = [];
  for (let i = 0; i < before.length; i++) if (before[i] !== after[i]) diff.push(i);
  if (diff.some((i) => i < 8 || i > 11)) r.flag("E_CONVERT_BYTES", `bytes changed outside the TES4 flags: ${diff.slice(0, 8)}`);
  const flags = after.readUInt32LE(8);
  if (flags !== (0x80 | 0x1 | 0x400)) r.flag("E_FLAGS", `flags 0x${flags.toString(16)} (want 0x481: Localized kept, Master + Medium set)`);
  if (after.subarray(after.length - tail.length).compare(tail) !== 0) r.flag("E_CONVERT_BYTES", "record bytes changed");
  if (masters(after).join(",") !== "Starfield.esm,SFBGS003.esm") r.flag("E_MASTERS", masters(after).join(","));
  const h = cli("header", "--plugin", esm);
  if (h.code !== 0 || !h.out.startsWith("HEADER OK")) r.flag("E_HEADER", h.out.trim());
  // a second convert of a work file that is already a master must refuse (mode B converts once per build)
  fs.writeFileSync(path.join(d, "Again.esp"), after);
  const again = cli("convert", "--in", path.join(d, "Again.esp"), "--out", path.join(d, "Again.esm"));
  if (again.code === 0) r.flag("E_FLAGS", "an .esp that already has the Master flag was converted");
  const wrong = cli("convert", "--in", esp, "--out", path.join(d, "Other.esm"));
  if (wrong.code === 0) r.flag("E_CONVERT_NAME", "convert to a different file name was allowed");
}
r.finish();
