// WP-206: read QUST alias subrecords straight from a Starfield plugin's bytes (no Mutagen, no xEdit), and the rules of
// the vanilla alias layout. Used in the cloud on fixtures and on bor on the built test plugin and on Starfield.esm
// (read-only).
//
// File format (Starfield = Fallout 4 layout, READ: xEdit wbInterface / UESP "Mod File Format"): a record header is
// 24 bytes (sig 4, dataSize u32, flags u32, formID u32, version control u32, form version u16, unknown u16); a group
// header is 24 bytes ("GRUP", groupSize u32 including the header, label 4, type s32, stamp u16, unknown u16,
// version u16, unknown u16). Record flag 0x00040000 = compressed: data is u32 decompressed size + zlib stream.
// A subrecord is sig 4 + size u16 + data; "XXXX" (size 4) gives the u32 size of the next subrecord.
import fs from "node:fs";
import zlib from "node:zlib";

export const COMPRESSED = 0x00040000;

export function subrecords(data) {
  const out = [];
  let p = 0, big = null;
  while (p + 6 <= data.length) {
    const sig = data.toString("latin1", p, p + 4);
    let len = data.readUInt16LE(p + 4);
    if (sig === "XXXX") { big = data.readUInt32LE(p + 6); p += 6 + len; continue; }
    if (big !== null) { len = big; big = null; }
    if (p + 6 + len > data.length) throw new Error(`subrecord ${sig} at ${p} runs past the record (${len} bytes)`);
    out.push({ sig, data: data.subarray(p + 6, p + 6 + len) });
    p += 6 + len;
  }
  if (p !== data.length) throw new Error(`record data has ${data.length - p} trailing bytes`);
  return out;
}

export function recordData(flags, raw) {
  if (!(flags & COMPRESSED)) return raw;
  return zlib.inflateSync(raw.subarray(4));
}

/** Reads the top-level QUST group of a plugin file by seeking (Starfield.esm is large: only QUST is read whole). */
export function readQuests(file) {
  const fd = fs.openSync(file, "r");
  try {
    const size = fs.fstatSync(fd).size;
    const head = Buffer.alloc(24);
    fs.readSync(fd, head, 0, 24, 0);
    const sig0 = head.toString("latin1", 0, 4);
    if (sig0 !== "TES4") throw new Error(`${file}: not a plugin (starts ${JSON.stringify(sig0)})`);
    let p = 24 + head.readUInt32LE(4);
    const quests = [];
    while (p + 24 <= size) {
      fs.readSync(fd, head, 0, 24, p);
      const sig = head.toString("latin1", 0, 4);
      if (sig !== "GRUP") throw new Error(`${file}: top-level ${sig} at ${p} is not a group`);
      const gsize = head.readUInt32LE(4);
      const label = head.toString("latin1", 8, 12);
      const type = head.readInt32LE(12);
      if (type === 0 && label === "QUST") walk(fd, p + 24, p + gsize, quests);
      p += gsize;
    }
    return quests;
  } finally { fs.closeSync(fd); }
}

// Walks a group by seeking: only QUST record data is read (a quest's child groups hold its dialogue and scenes,
// most of the QUST group's size in Starfield.esm, and are skipped header by header).
function walk(fd, start, end, quests) {
  const h = Buffer.alloc(24);
  let p = start;
  while (p + 24 <= end) {
    fs.readSync(fd, h, 0, 24, p);
    const sig = h.toString("latin1", 0, 4);
    const size = h.readUInt32LE(4);
    if (sig === "GRUP") {
      if (size < 24) throw new Error(`group at ${p} has size ${size}`);
      p += size; // a quest's child group: dialogue and scenes, no QUST records
      continue;
    }
    if (sig === "QUST") {
      const flags = h.readUInt32LE(8), formId = h.readUInt32LE(12);
      const raw = Buffer.alloc(size);
      fs.readSync(fd, raw, 0, size, p + 24);
      const subs = subrecords(recordData(flags, raw));
      const e = subs.find((s) => s.sig === "EDID");
      quests.push({ edid: e ? e.data.toString("latin1").replace(/\0+$/, "") : "", formId, subs });
    }
    p += 24 + size;
  }
}

/** The alias section of one quest: ANAM (value and index) and each alias from ALST/ALLS to ALED. Collection-alias
 *  heads (ALCS, ALMI, ALAM) before a reference alias are kept as its "head". */
export function aliasSection(subs) {
  const anamIndex = subs.findIndex((s) => s.sig === "ANAM");
  const anam = anamIndex >= 0 && subs[anamIndex].data.length >= 4 ? subs[anamIndex].data.readUInt32LE(0) : null;
  const aliases = [];
  let cur = null, head = [], firstIndex = -1;
  subs.forEach((s, i) => {
    if (!cur && (s.sig === "ALCS" || s.sig === "ALMI" || s.sig === "ALAM")) { head.push(s.sig); return; }
    if (!cur && s.sig === "ALED" && head.length) { head = []; return; } // a collection alias with no reference alias
    if (s.sig === "ALST" || s.sig === "ALLS") {
      if (cur) cur.unterminated = true;
      cur = { kind: s.sig === "ALST" ? "reference" : "location", id: s.data.readUInt32LE(0), sigs: [], head, name: "", alfg: null, vtck: null };
      head = [];
      if (firstIndex < 0) firstIndex = i;
      aliases.push(cur);
    }
    if (!cur) return;
    cur.sigs.push(s.sig);
    if (s.sig === "ALID") cur.name = s.data.toString("latin1").replace(/\0+$/, "");
    if (s.sig === "ALFG") cur.alfg = s.data.length === 4 ? s.data.readFloatLE(0) : NaN;
    if (s.sig === "VTCK") cur.vtck = s.data.length === 4 ? s.data.readUInt32LE(0) : -1;
    if (s.sig === "ALED") cur = null;
  });
  if (cur) cur.unterminated = true;
  return { anam, anamIndex, firstIndex, aliases };
}

/** Rule findings for one quest against the vanilla layout; [] = matches. */
export function layoutFindings(q) {
  const f = [];
  const { anam, anamIndex, firstIndex, aliases } = aliasSection(q.subs);
  if (!aliases.length) return f;
  const where = (a) => `${q.edid} alias ${a.kind === "reference" ? "ALST" : "ALLS"}=${a.id} ${a.name}`;
  if (anam === null) f.push(`${q.edid}: E_NO_ANAM no ANAM (next alias ID) before the aliases`);
  else {
    if (anamIndex > firstIndex) f.push(`${q.edid}: E_ANAM_ORDER ANAM after the first alias`);
    const max = Math.max(...aliases.map((a) => a.id));
    if (!(anam > max)) f.push(`${q.edid}: E_ANAM_VALUE ANAM=${anam} is not above the largest alias ID ${max}`);
  }
  const ids = aliases.map((a) => `${a.kind}:${a.id}`);
  if (new Set(ids).size !== ids.length) f.push(`${q.edid}: E_DUP_ID duplicate alias IDs`);
  for (const a of aliases) {
    const s = a.sigs;
    const w = where(a);
    if (a.unterminated || s[s.length - 1] !== "ALED") { f.push(`${w}: E_NO_ALED alias does not end with ALED`); continue; }
    if (s[1] !== "ALID") f.push(`${w}: E_ORDER ALID is not second (${s.join(" ")})`);
    if (s[2] !== "FNAM") f.push(`${w}: E_ORDER FNAM is not third (${s.join(" ")})`);
    if (!s.includes("ALFG")) f.push(`${w}: E_NO_ALFG no ALFG (Orbit Altitude Mult) (${s.join(" ")})`);
    else if (s[3] !== "ALFG") f.push(`${w}: E_ORDER ALFG is not right after FNAM (${s.join(" ")})`);
    if (a.kind === "reference") {
      const vi = s.indexOf("VTCK");
      if (vi < 0) f.push(`${w}: E_NO_VTCK no VTCK (Voice Types) (${s.join(" ")})`);
      else if (s.slice(vi + 1, -1).some((x) => x !== "ALTM")) f.push(`${w}: E_ORDER only ALTM may follow VTCK before ALED (${s.join(" ")})`);
    } else if (s.includes("VTCK")) f.push(`${w}: E_ORDER a location alias with VTCK (${s.join(" ")})`);
  }
  return f;
}

export function describe(q) {
  const { anam, aliases } = aliasSection(q.subs);
  const lines = [`QUEST ${q.edid} formid=${q.formId.toString(16).toUpperCase().padStart(8, "0")} anam=${anam} aliases=${aliases.length}`];
  for (const a of aliases) {
    const extra = [a.alfg !== null ? `alfg=${a.alfg}` : null, a.vtck !== null ? `vtck=${a.vtck.toString(16).padStart(8, "0")}` : null].filter(Boolean).join(" ");
    lines.push(`  ${a.kind === "reference" ? "REF" : "LOC"} id=${a.id} name=${a.name} ${(a.head.length ? "[" + a.head.join(" ") + "] " : "")}${a.sigs.join(" ")}${extra ? " | " + extra : ""}`);
  }
  return lines;
}
