// dds.mjs: is a DDS texture block-compressed (BC1-BC7)? (WP-007 draft; MASTER-PLAN s.2.5 step 4b "BC-compressed DDS").
// DDS layout (Microsoft DirectX documentation): magic "DDS " then a 124-byte header; the pixel format sits at
// byte 76 of the file (size u32, flags u32, fourCC[4] at byte 84). fourCC DXT1..DXT5, ATI1, ATI2, BC4U, BC4S,
// BC5U, BC5S are block-compressed; "DX10" adds a 20-byte header after byte 128 whose first u32 is the DXGI format,
// block-compressed when it is in 70..84 (BC1..BC5) or 94..99 (BC6H, BC7).
import { readFileSync, openSync, readSync, closeSync } from "node:fs";

const BC_FOURCC = new Set(["DXT1", "DXT2", "DXT3", "DXT4", "DXT5", "ATI1", "ATI2", "BC4U", "BC4S", "BC5U", "BC5S"]);

export function ddsInfo(fileOrBuf) {
  let buf = fileOrBuf;
  if (!Buffer.isBuffer(buf)) {
    const fd = openSync(fileOrBuf, "r");
    try { buf = Buffer.alloc(148); readSync(fd, buf, 0, 148, 0); } finally { closeSync(fd); }
  }
  if (buf.toString("latin1", 0, 4) !== "DDS ") return { dds: false, bc: false, format: "not a DDS file" };
  const pfFlags = buf.readUInt32LE(80);
  const fourcc = buf.toString("latin1", 84, 88);
  if (!(pfFlags & 0x4)) return { dds: true, bc: false, format: "uncompressed (no fourCC)" };
  if (BC_FOURCC.has(fourcc)) return { dds: true, bc: true, format: fourcc };
  if (fourcc === "DX10") {
    const dxgi = buf.readUInt32LE(128);
    const bc = (dxgi >= 70 && dxgi <= 84) || (dxgi >= 94 && dxgi <= 99);
    return { dds: true, bc, format: "DX10 dxgi=" + dxgi };
  }
  return { dds: true, bc: false, format: "fourCC " + JSON.stringify(fourcc) };
}

export function ddsBytes({ fourcc = "DXT5", dxgi = null, compressed = true } = {}) {
  const b = Buffer.alloc(dxgi !== null ? 148 : 128);
  b.write("DDS ", 0, "latin1");
  b.writeUInt32LE(124, 4);
  b.writeUInt32LE(32, 76);
  b.writeUInt32LE(compressed ? 0x4 : 0x41, 80);
  if (compressed) b.write(dxgi !== null ? "DX10" : fourcc, 84, "latin1");
  if (dxgi !== null) b.writeUInt32LE(dxgi, 128);
  return b;
}
