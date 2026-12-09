#!/usr/bin/env node
// zip.mjs: deterministic zip of the package folder for Nexus (MASTER-PLAN s.2.5 step 5; D216; WP-007 draft,
// leaf-prep-b1-tooling). The same input gives the same bytes: entries sorted by path, forward slashes, a fixed
// DOS date (1980-01-01 00:00), no extra fields, deflate (zlib) at level 9. The plugin and the archives sit at the
// zip root (MO2 installs them into Data). No Zip64: a file of 4 GiB or more stops the zip with an error.
//   node tools/build/zip.mjs --dir <package folder> --out <file.zip> [--refuse-existing]
// --refuse-existing: stop if the zip exists (a tag is built once, final audit TP-13). Prints ZIP OK entries=<n> sha256=<hex>.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { listTree, argMap, sha256File } from "./common.mjs";

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();

export function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const DOS_TIME = 0, DOS_DATE = (0 << 9) | (1 << 5) | 1; // 1980-01-01 00:00:00

export function zipBuffer(entries) {
  const locals = [], centrals = [];
  let offset = 0;
  for (const { name, data } of entries) {
    if (data.length >= 0xffffffff) throw new Error(name + " is 4 GiB or more; Zip64 is not supported");
    const nameBuf = Buffer.from(name, "utf8");
    const comp = deflateRawSync(data, { level: 9 });
    const useStore = comp.length >= data.length;
    const body = useStore ? data : comp;
    const crc = crc32(data);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(useStore ? 0 : 8, 8);
    lh.writeUInt16LE(DOS_TIME, 10); lh.writeUInt16LE(DOS_DATE, 12); lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(body.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nameBuf.length, 26); lh.writeUInt16LE(0, 28);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(useStore ? 0 : 8, 10);
    ch.writeUInt16LE(DOS_TIME, 12); ch.writeUInt16LE(DOS_DATE, 14); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(body.length, 20); ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(nameBuf.length, 28); ch.writeUInt32LE(offset, 42);
    if (offset + 30 + nameBuf.length + body.length >= 0xffffffff) throw new Error("zip would pass 4 GiB; Zip64 is not supported");
    locals.push(lh, nameBuf, body);
    centrals.push(ch, nameBuf);
    offset += 30 + nameBuf.length + body.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

export function zipDir(dir) {
  return zipBuffer(listTree(dir).map((rel) => ({ name: rel, data: readFileSync(path.join(dir, ...rel.split("/"))) })));
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { flags } = argMap(process.argv.slice(2), ["--dir", "--out"]);
  if (!flags["--dir"] || !flags["--out"]) { console.error("usage: --dir <package folder> --out <file.zip> [--refuse-existing]"); process.exit(2); }
  if (flags["--refuse-existing"] && existsSync(flags["--out"])) { console.error("ZIP EXISTS: " + flags["--out"] + " (a tag is built once; use the stored zip)"); process.exit(1); }
  const n = listTree(flags["--dir"]).length;
  if (!n) { console.error("nothing to zip in " + flags["--dir"]); process.exit(1); }
  writeFileSync(flags["--out"], zipDir(flags["--dir"]));
  console.log("ZIP OK entries=" + n + " sha256=" + sha256File(flags["--out"]));
}
