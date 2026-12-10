// esm.mjs: read a Starfield plugin's record and group headers, independent of SF1Edit (MASTER-PLAN s.2.3: "a
// second, independent Node check of the ESM's record headers fails on any FormID outside the plugin's own range";
// s.2.5 step 3; final audit P-07; WP-007 draft, leaf-prep-b1-tooling). Node 16+, no dependencies.
//
// Format relied on (TES4-family plugins; Starfield keeps it [Inferred from the shared Bethesda format; bor confirms
// on SFBGS003.esm and SkipTracer.esm, see docs/parts/WP-007/build-notes.md]):
//   record header, 24 bytes: type[4], dataSize u32, flags u32, formID u32, vc1 u32, formVersion u16, vc2 u16;
//   group header, 24 bytes: "GRUP", groupSize u32 (header included), label[4], groupType i32, stamp u16, unk u16,
//   version u16, unk u16. A record's data follows its header (dataSize bytes, compressed or not: flag 0x40000).
//   TES4 subrecords: type[4], size u16, data; "XXXX" (size 4) gives a u32 size for the next subrecord.
//   MAST = master file name (zstring). Header flags: 0x1 ESM, 0x80 Localized, 0x400 Medium [Unverified bit; the
//   check cross-checks it against a reference medium master when --reference is given].
// Own records carry, in the FormID's top byte, the number of FULL masters: medium masters (SFBGS003.esm) take no
// full index. Proven on bor 2026-12-10: the CK (FH-3) and the generator both write own records as 01xxxxxx with
// masters Starfield.esm + SFBGS003.esm, SF1Edit counts them own, and the game finds them (WP-141 H5). (Was: own
// index = MasterCount, 02, which flagged every own record as an override of SFBGS003.) A lower index is an
// override of that full master's record; top byte FD is a medium master's record (override of SFBGS003, whose
// exact in-file encoding is [Unverified]; SF1Edit's OVERRIDES=0 gate is the authority there); anything else is
// invalid ("HITME"). Own object IDs of a medium plugin fit 16 bits.
import { readFileSync } from "node:fs";

export const FLAG_ESM = 0x1, FLAG_LOCALIZED = 0x80, FLAG_MEDIUM = 0x400, FLAG_COMPRESSED = 0x40000;

function sig(buf, off) {
  return buf.toString("latin1", off, off + 4);
}

export function readHeader(buf) {
  if (buf.length < 24 || sig(buf, 0) !== "TES4") throw new Error("not a plugin: no TES4 record at offset 0");
  const size = buf.readUInt32LE(4);
  const flags = buf.readUInt32LE(8);
  const end = 24 + size;
  if (end > buf.length) throw new Error("TES4 record runs past the end of the file");
  const masters = [];
  let off = 24, nextSize = null;
  while (off + 6 <= end) {
    const t = sig(buf, off);
    let len = buf.readUInt16LE(off + 4);
    off += 6;
    if (nextSize !== null) { len = nextSize; nextSize = null; }
    if (off + len > end) throw new Error("TES4 subrecord " + t + " runs past the record");
    if (t === "XXXX") nextSize = buf.readUInt32LE(off);
    if (t === "MAST") masters.push(buf.toString("latin1", off, off + len).replace(/\0+$/, ""));
    off += len;
  }
  return { flags, masters, headerEnd: end };
}

/** Walk every record header of the file; returns { flags, masters, records: [{sig, formId, flags, offset}] }. */
export function readPlugin(file) {
  const buf = typeof file === "string" ? readFileSync(file) : file;
  const head = readHeader(buf);
  const records = [];
  const walk = (start, end, depth) => {
    let off = start;
    while (off < end) {
      if (off + 24 > end) throw new Error("truncated header at offset " + off);
      const t = sig(buf, off);
      if (t === "GRUP") {
        const gsize = buf.readUInt32LE(off + 4);
        if (gsize < 24 || off + gsize > end) throw new Error("bad group size " + gsize + " at offset " + off);
        if (depth > 16) throw new Error("groups nested too deep at offset " + off);
        walk(off + 24, off + gsize, depth + 1);
        off += gsize;
      } else {
        if (!/^[A-Z0-9_]{4}$/.test(t)) throw new Error("bad record signature " + JSON.stringify(t) + " at offset " + off);
        const size = buf.readUInt32LE(off + 4);
        if (off + 24 + size > end) throw new Error("record " + t + " at offset " + off + " runs past its group");
        records.push({ sig: t, formId: buf.readUInt32LE(off + 12) >>> 0, flags: buf.readUInt32LE(off + 8) >>> 0, offset: off });
        off += 24 + size;
      }
    }
  };
  walk(head.headerEnd, buf.length, 0);
  return { flags: head.flags >>> 0, masters: head.masters, records };
}

export function hex8(n) {
  return (n >>> 0).toString(16).toUpperCase().padStart(8, "0");
}

/**
 * The checks of MASTER-PLAN s.2.3 on one plugin. Returns { problems: [], summary: {...} }.
 * opts: { masters: [names] (exact, in order), reference: buffer or path of a known medium master,
 *         mediumMasters: [names] of masters that are medium (default ["SFBGS003.esm"]) }
 */
export function checkPlugin(file, opts = {}) {
  const p = readPlugin(file);
  const problems = [];
  const want = opts.masters || ["Starfield.esm", "SFBGS003.esm"];
  if (p.masters.join(",") !== want.join(",")) problems.push("masters " + (p.masters.join(",") || "(none)") + ", want exactly " + want.join(","));
  if (!(p.flags & FLAG_ESM)) problems.push("ESM flag not set (flags 0x" + hex8(p.flags) + ")");
  if (!(p.flags & FLAG_MEDIUM)) problems.push("medium flag 0x400 not set (flags 0x" + hex8(p.flags) + ")");
  if (p.flags & FLAG_LOCALIZED) problems.push("LOCALIZED flag set (v1 is not localized, P-06)");
  if (opts.reference) {
    const ref = readPlugin(opts.reference);
    if (!(ref.flags & FLAG_MEDIUM)) problems.push("the reference medium master lacks 0x400 (flags 0x" + hex8(ref.flags) + "): the assumed medium bit is wrong");
  }
  const medium = new Set((opts.mediumMasters || ["SFBGS003.esm"]).map((m) => m.toLowerCase()));
  const full = p.masters.filter((m) => !medium.has(m.toLowerCase()));
  const own = full.length;
  let ownCount = 0, maxObj = 0;
  const bySig = {};
  for (const r of p.records) {
    bySig[r.sig] = (bySig[r.sig] || 0) + 1;
    const idx = r.formId >>> 24, obj = r.formId & 0xffffff;
    if (idx < own) problems.push("override of " + full[idx] + " record " + r.sig + " " + hex8(r.formId) + " at offset " + r.offset);
    else if (idx === 0xfd) problems.push("override of a medium master (" + p.masters.filter((m) => medium.has(m.toLowerCase())).join(",") + ") record " + r.sig + " " + hex8(r.formId) + " at offset " + r.offset);
    else if (idx > own) problems.push("invalid master index in " + r.sig + " " + hex8(r.formId) + " at offset " + r.offset);
    else {
      ownCount++;
      if (obj > maxObj) maxObj = obj;
      if (obj > 0xffff) problems.push("own object ID " + obj.toString(16).toUpperCase() + " above FFFF in " + r.sig + " " + hex8(r.formId) + " (medium range is 4 hex digits)");
    }
  }
  return { problems, summary: { masters: p.masters, flags: p.flags, records: p.records.length, own: ownCount, maxObj, bySig } };
}

// ---- writer for test fixtures only (gates generate synthetic plugins; binaries are never committed)
function subrecord(type, data) {
  const h = Buffer.alloc(6);
  h.write(type, 0, "latin1");
  h.writeUInt16LE(data.length, 4);
  return Buffer.concat([h, data]);
}

export function recordBytes(type, formId, data = Buffer.alloc(0), flags = 0) {
  const h = Buffer.alloc(24);
  h.write(type, 0, "latin1");
  h.writeUInt32LE(data.length, 4);
  h.writeUInt32LE(flags >>> 0, 8);
  h.writeUInt32LE(formId >>> 0, 12);
  return Buffer.concat([h, data]);
}

export function groupBytes(label, children, groupType = 0) {
  const body = Buffer.concat(children);
  const h = Buffer.alloc(24);
  h.write("GRUP", 0, "latin1");
  h.writeUInt32LE(24 + body.length, 4);
  h.write(label, 8, "latin1");
  h.writeInt32LE(groupType, 12);
  return Buffer.concat([h, body]);
}

export function pluginBytes({ flags = FLAG_ESM | FLAG_MEDIUM, masters = ["Starfield.esm", "SFBGS003.esm"], groups = [] } = {}) {
  const subs = [subrecord("HEDR", Buffer.alloc(12))];
  for (const m of masters) {
    subs.push(subrecord("MAST", Buffer.from(m + "\0", "latin1")));
    subs.push(subrecord("DATA", Buffer.alloc(8)));
  }
  return Buffer.concat([recordBytes("TES4", 0, Buffer.concat(subs), flags), ...groups]);
}
