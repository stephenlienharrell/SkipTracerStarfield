#!/usr/bin/env node
// make-override.mjs: the throwaway plugin of the WP-007 acceptance "the build fails on purpose when a test record
// overrides a vanilla record" (leaf-wp-007.1:G10 on generated plugins; leaf-wp-007.2 on bor with the real
// Starfield.esm and the built SkipTracer.esm). It copies one record of a master, byte for byte (header, FormID and
// data), into a copy of our plugin: the copy then holds an override of that master's record, an identical one (ITM),
// which is exactly what the Node header check and the SF1Edit report must catch. Nothing else changes: the record goes
// at the end of the plugin's top group of that signature (group size raised), or into a new top group at the end, and
// the TES4 HEDR record count is raised by one. Read-only on the master; the output is never committed and on bor
// lives only in the MO2 mod SkTr-Proto-WP007 (MASTER-PLAN section 1.1 rule 4).
//   node tools/gates/wp-007/make-override.mjs --master <Starfield.esm> --plugin <SkipTracer.esm> --out <file> [--sig GLOB]
// The first uncompressed top-level record of --sig whose FormID's top byte is 00 (the master's own record) is taken.
// Prints OVERRIDE FIXTURE sig=<sig> formid=<8 hex> bytes=<n> out=<file> sha256=<hex>.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync, writeFileSync, existsSync, openSync, readSync, closeSync, fstatSync } from "node:fs";
import { createHash } from "node:crypto";
import { readHeader, hex8, FLAG_COMPRESSED } from "../../build/esm.mjs";
import { argMap } from "../../build/common.mjs";

function readAt(fd, pos, len) {
  const b = Buffer.alloc(len);
  readSync(fd, b, 0, len, pos);
  return b;
}

/** Find the first plain own record of sig in a master file without reading the whole (large) file. */
export function takeRecord(masterPath, sig) {
  const fd = openSync(masterPath, "r");
  try {
    const size = fstatSync(fd).size;
    const tes4 = readAt(fd, 0, 24);
    if (tes4.toString("latin1", 0, 4) !== "TES4") throw new Error(masterPath + " is not a plugin");
    let off = 24 + tes4.readUInt32LE(4);
    while (off + 24 <= size) {
      const g = readAt(fd, off, 24);
      if (g.toString("latin1", 0, 4) !== "GRUP") throw new Error("top level of " + masterPath + " holds a record outside a group at " + off);
      const gsize = g.readUInt32LE(4);
      if (g.toString("latin1", 8, 12) === sig && g.readInt32LE(12) === 0) {
        let o = off + 24;
        while (o < off + gsize) {
          const h = readAt(fd, o, 24);
          const t = h.toString("latin1", 0, 4), len = h.readUInt32LE(4), flags = h.readUInt32LE(8), fid = h.readUInt32LE(12);
          if (t === sig && !(flags & FLAG_COMPRESSED) && (fid >>> 24) === 0) return { bytes: readAt(fd, o, 24 + len), formId: fid };
          o += t === "GRUP" ? len : 24 + len;
        }
        throw new Error("no plain own " + sig + " record in " + masterPath);
      }
      off += gsize;
    }
    throw new Error("no top group " + sig + " in " + masterPath);
  } finally {
    closeSync(fd);
  }
}

export function insertRecord(plugin, rec, sig) {
  const head = readHeader(plugin);
  const out = Buffer.from(plugin);
  // HEDR: float version, u32 number of records, u32 next object ID
  let o = 24, bumped = false;
  while (o + 6 <= head.headerEnd) {
    const t = out.toString("latin1", o, o + 4), len = out.readUInt16LE(o + 4);
    if (t === "HEDR" && len >= 12) { out.writeUInt32LE(out.readUInt32LE(o + 10) + 1, o + 10); bumped = true; break; }
    o += 6 + len;
  }
  if (!bumped) throw new Error("plugin has no HEDR subrecord");
  let off = head.headerEnd;
  while (off + 24 <= out.length) {
    const gsize = out.readUInt32LE(off + 4);
    if (out.toString("latin1", off, off + 4) === "GRUP" && out.toString("latin1", off + 8, off + 12) === sig && out.readInt32LE(off + 12) === 0) {
      out.writeUInt32LE(gsize + rec.length, off + 4);
      return Buffer.concat([out.subarray(0, off + gsize), rec, out.subarray(off + gsize)]);
    }
    off += gsize;
  }
  const g = Buffer.alloc(24);
  g.write("GRUP", 0, "latin1");
  g.writeUInt32LE(24 + rec.length, 4);
  g.write(sig, 8, "latin1");
  return Buffer.concat([out, g, rec]);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { flags } = argMap(process.argv.slice(2), ["--master", "--plugin", "--out", "--sig"]);
  const sig = flags["--sig"] || "GLOB";
  for (const k of ["--master", "--plugin"]) if (!flags[k] || !existsSync(flags[k])) { console.error("missing or not found: " + k); process.exit(2); }
  if (!flags["--out"]) { console.error("usage: --master <esm> --plugin <esm> --out <file> [--sig GLOB]"); process.exit(2); }
  const { bytes, formId } = takeRecord(flags["--master"], sig);
  const res = insertRecord(readFileSync(flags["--plugin"]), bytes, sig);
  writeFileSync(flags["--out"], res);
  console.log("OVERRIDE FIXTURE sig=" + sig + " formid=" + hex8(formId) + " bytes=" + bytes.length + " out=" + flags["--out"] + " sha256=" + createHash("sha256").update(res).digest("hex"));
}
