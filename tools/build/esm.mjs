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
// FormID encoding inside a Starfield file (xEdit wbImplementation.pas GetFileFileID / ComputeFixedFormID /
// TryLoadOrderFileIDtoFileFileID with gcComplexFileFileID, which only gmSF1 has; READ, xEdit f18e880, see
// docs/parts/FID/research.md): the masters are counted per style. A full master's record is <its index among the
// FULL masters><6-hex object ID>; a medium master's record is FD <its index among the MEDIUM masters, 1 byte><4-hex
// object ID>. The plugin's own records use its own style: a medium plugin's own records are FD <number of medium
// masters><4-hex object ID> (FD01xxxx with Starfield.esm + the medium SFBGS003.esm), as the Creation Kit writes them
// when it saves a medium .esm (bor FH-3 mode A: 01000800 -> FD010800); a full plugin's are <number of full
// masters><6 hex>. Any other top byte, or FD with a higher medium index, is a FormID SF1Edit reads as own but warns
// about ("internal file FormID is a HITME ... should be FD01..."): this check reports it as invalid. History: own
// index = MasterCount (02) until 2026-12-10; = number of full masters (01, the old generator's flag-only convert;
// the game accepts it, SF1Edit warns on every record) until the FID change; now FD + number of medium masters.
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
  // Master names compare without case: Windows file names (the game's SFBGS003.esm says "starfield.esm", wp-017 b23).
  if (p.masters.join(",").toLowerCase() !== want.join(",").toLowerCase()) problems.push("masters " + (p.masters.join(",") || "(none)") + ", want exactly " + want.join(","));
  if (!(p.flags & FLAG_ESM)) problems.push("ESM flag not set (flags 0x" + hex8(p.flags) + ")");
  if (!(p.flags & FLAG_MEDIUM)) problems.push("medium flag 0x400 not set (flags 0x" + hex8(p.flags) + ")");
  if (p.flags & FLAG_LOCALIZED) problems.push("LOCALIZED flag set (v1 is not localized, P-06)");
  if (opts.reference) {
    const ref = readPlugin(opts.reference);
    if (!(ref.flags & FLAG_MEDIUM)) problems.push("the reference medium master lacks 0x400 (flags 0x" + hex8(ref.flags) + "): the assumed medium bit is wrong");
  }
  const medium = new Set((opts.mediumMasters || ["SFBGS003.esm"]).map((m) => m.toLowerCase()));
  const enc = encoding(p.masters, medium, (p.flags & FLAG_MEDIUM) !== 0);
  let ownCount = 0, maxObj = 0;
  const bySig = {};
  for (const r of p.records) {
    bySig[r.sig] = (bySig[r.sig] || 0) + 1;
    const c = classify(r.formId, enc);
    const where = r.sig + " " + hex8(r.formId) + " at offset " + r.offset;
    if (c.kind === "own") {
      ownCount++;
      if (c.obj > maxObj) maxObj = c.obj;
      if (c.obj > 0xffff) problems.push("own object ID " + c.obj.toString(16).toUpperCase() + " above FFFF in " + where + " (medium range is 4 hex digits)");
    } else if (c.kind === "full") problems.push("override of " + c.master + " record " + where);
    else if (c.kind === "medium") problems.push("override of a medium master (" + c.master + ") record " + where);
    else problems.push("invalid master index in " + where + " (HITME: " + c.why + "; own records of this plugin are " + enc.ownLabel + ")");
  }
  return { problems, summary: { masters: p.masters, flags: p.flags, records: p.records.length, own: ownCount, maxObj, ownPrefix: enc.ownLabel, bySig } };
}

/** How a plugin with these masters encodes FormIDs: { full: [names], medium: [names], isMedium, ownLabel }. */
export function encoding(masters, mediumSet, isMedium) {
  const medium = mediumSet instanceof Set ? mediumSet : new Set((mediumSet || ["SFBGS003.esm"]).map((m) => m.toLowerCase()));
  const full = masters.filter((m) => !medium.has(m.toLowerCase()));
  const med = masters.filter((m) => medium.has(m.toLowerCase()));
  const ownLabel = isMedium ? "FD" + hex2(med.length) + "xxxx" : hex2(full.length) + "xxxxxx";
  return { full, medium: med, isMedium, ownLabel };
}

function hex2(n) {
  return n.toString(16).toUpperCase().padStart(2, "0");
}

/**
 * One FormID as stored in the file: { kind: "own" | "full" | "medium" | "invalid", master, obj, why }.
 * own: FD <medium count> xxxx in a medium plugin, <full count> xxxxxx in a full one; full: top byte below the full
 * master count; medium: FD <index below the medium master count> xxxx; everything else invalid.
 */
export function classify(formId, enc) {
  const id = formId >>> 0, top = id >>> 24;
  if (top === 0xfd) {
    const mi = (id >>> 16) & 0xff, obj = id & 0xffff;
    if (mi < enc.medium.length) return { kind: "medium", master: enc.medium[mi], obj };
    if (enc.isMedium && mi === enc.medium.length) return { kind: "own", obj };
    return { kind: "invalid", obj, why: "medium index " + hex2(mi) + " with " + enc.medium.length + " medium master(s)" + (enc.isMedium ? "" : " in a plugin without the medium flag") };
  }
  if (top === 0xfe) return { kind: "invalid", obj: id & 0xfff, why: "light (FE) index; Skip Tracer has no light master" };
  if (top < enc.full.length) return { kind: "full", master: enc.full[top], obj: id & 0xffffff };
  if (!enc.isMedium && top === enc.full.length) return { kind: "own", obj: id & 0xffffff };
  return { kind: "invalid", obj: id & 0xffffff, why: "full index " + hex2(top) + " with " + enc.full.length + " full master(s)" + (enc.isMedium ? ", a full-style own index in a medium plugin" : "") };
}

/** The canonical in-file FormID of an own object ID (what the CK and xEdit write). */
export function ownFormId(enc, obj) {
  return enc.isMedium ? ((0xfd000000 | (enc.medium.length << 16) | (obj & 0xffff)) >>> 0) : (((enc.full.length << 24) | (obj & 0xffffff)) >>> 0);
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
