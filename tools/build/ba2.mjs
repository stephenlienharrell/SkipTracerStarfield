// ba2.mjs: list the entries of a BA2 archive written by Archive2 (WP-007 draft, leaf-prep-b1-tooling; MASTER-PLAN
// s.2.5 steps 4, 4b, 4c). Node 16+, no dependencies.
// Format relied on: header magic "BTDX", version u32, type[4] ("GNRL" general or "DX10" textures), file count u32,
// name-table offset u64 at byte 16; the name table holds, per file, a u16 length and the path (backslashes).
// [Inferred from the Fallout 4 / Starfield BA2 format; Starfield writes versions 2 and 3 with extra header fields
// after byte 24, which this reader does not need. bor confirms on SFBGS003's own archives, docs/parts/WP-007/build-notes.md.]
import { openSync, readSync, closeSync, fstatSync } from "node:fs";

export const KNOWN_VERSIONS = [1, 2, 3, 7, 8];

export function readBa2(file) {
  let head, table;
  if (Buffer.isBuffer(file)) {
    head = file.subarray(0, 24);
    if (head.length < 24) throw new Error("not a BA2 archive (too short)");
    const off = Number(head.readBigUInt64LE(16));
    if (off < 24 || off > file.length) throw new Error("bad name-table offset " + off);
    table = file.subarray(off);
  } else {
    // read only the header and the name table, never the whole (possibly large) archive
    const fd = openSync(file, "r");
    try {
      const size = fstatSync(fd).size;
      head = Buffer.alloc(24);
      readSync(fd, head, 0, 24, 0);
      const off = Number(head.readBigUInt64LE(16));
      if (off < 24 || off > size) throw new Error("bad name-table offset " + off);
      table = Buffer.alloc(size - off);
      readSync(fd, table, 0, table.length, off);
    } finally {
      closeSync(fd);
    }
  }
  if (head.toString("latin1", 0, 4) !== "BTDX") throw new Error("not a BA2 archive (no BTDX magic)");
  const version = head.readUInt32LE(4);
  const type = head.toString("latin1", 8, 12);
  const count = head.readUInt32LE(12);
  const names = [];
  let off = 0;
  for (let i = 0; i < count; i++) {
    if (off + 2 > table.length) throw new Error("name table ends after " + i + " of " + count + " names");
    const len = table.readUInt16LE(off);
    if (off + 2 + len > table.length) throw new Error("name " + i + " runs past the end");
    names.push(table.toString("latin1", off + 2, off + 2 + len));
    off += 2 + len;
  }
  return { version, type, count, names };
}

// Fixture writer: a header-and-name-table archive, enough for the reader (gates generate these in a temp folder).
export function ba2Bytes(type, names, version = 2) {
  const head = Buffer.alloc(24);
  head.write("BTDX", 0, "latin1");
  head.writeUInt32LE(version, 4);
  head.write(type, 8, "latin1");
  head.writeUInt32LE(names.length, 12);
  const pad = Buffer.alloc(version >= 2 ? 8 : 0);
  const records = Buffer.alloc(names.length * (type === "DX10" ? 24 : 36));
  const offset = 24 + pad.length + records.length;
  head.writeBigUInt64LE(BigInt(offset), 16);
  const table = Buffer.concat(names.map((n) => { const b = Buffer.from(n, "latin1"); const l = Buffer.alloc(2); l.writeUInt16LE(b.length); return Buffer.concat([l, b]); }));
  return Buffer.concat([head, pad, records, table]);
}
