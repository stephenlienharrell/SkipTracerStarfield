// dump-format.mjs: parser for the SKTR_DUMP v1 stream written by tools/xedit/SkTr_DumpRecords.pas
// (alias SkTr_DumpPlugin.pas) and for the SKTR_HEADERGATE v1 report of SkTr_HeaderGate.pas (WP-004 drafts,
// leaf-prep-b1-tooling). Node 16+, no dependencies; accepts CRLF or LF and a UTF-8 BOM.
import { readFileSync } from "node:fs";

export function readText(file) {
  return readFileSync(file, "utf8").replace(/^﻿/, "");
}

// "K=V K=V ... EDID=<rest>" -> object; EDID is always last and may be empty.
function kv(text) {
  const out = {};
  const edid = text.indexOf(" EDID=");
  const head = edid >= 0 ? text.slice(0, edid) : text;
  for (const tok of head.trim().split(/\s+/)) {
    const i = tok.indexOf("=");
    if (i > 0) out[tok.slice(0, i)] = tok.slice(i + 1);
  }
  if (edid >= 0) out.EDID = text.slice(edid + 6).trim();
  return out;
}

// Code-unit order (not locale order), so the result is the same on every machine.
export function byCodeUnit(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Parse a dump stream. Returns { version, files: [{ name, masters, flags, header: [lines], records: [rec] }], ended }
 * where rec = { sig, obj, fid, own, deleted, masterFile, edid, lines: [ "path = value" ] }.
 * Throws on a structural error (unknown directive, body outside a record, missing end markers).
 */
export function parseDump(text) {
  const lines = text.split(/\r?\n/);
  if (lines[0].trim() !== "SKTR_DUMP v1") throw new Error("not an SKTR_DUMP v1 stream (first line: " + JSON.stringify(lines[0]) + ")");
  const res = { version: 1, files: [], ended: false, endCount: null };
  let file = null, cur = null, inHeader = false;
  for (let n = 1; n < lines.length; n++) {
    const line = lines[n];
    if (line === "") continue;
    if (res.ended) throw new Error("line " + (n + 1) + ": text after SKTR_DUMP_END");
    if (line.startsWith("@@FILE ")) {
      if (file) throw new Error("line " + (n + 1) + ": @@FILE before @@ENDFILE");
      const k = kv(line.slice(7));
      file = { name: k.NAME, masters: k.MASTERS ? k.MASTERS.split(",").filter(Boolean) : [], flags: parseInt(k.FLAGS, 16), header: [], records: [], endCount: null };
      cur = null; inHeader = false;
      continue;
    }
    if (line === "@@HEADER") {
      if (!file) throw new Error("line " + (n + 1) + ": @@HEADER outside a file");
      inHeader = true; cur = null;
      continue;
    }
    if (line.startsWith("@@RECORD ")) {
      if (!file) throw new Error("line " + (n + 1) + ": @@RECORD outside a file");
      const k = kv(line.slice(9));
      for (const key of ["SIG", "OBJ", "FID", "OWN", "MASTERFILE"]) if (k[key] === undefined) throw new Error("line " + (n + 1) + ": @@RECORD without " + key);
      cur = { sig: k.SIG, obj: k.OBJ.toUpperCase(), fid: k.FID.toUpperCase(), own: k.OWN === "1", deleted: k.DELETED === "1", masterFile: k.MASTERFILE, edid: k.EDID || "", lines: [] };
      file.records.push(cur);
      inHeader = false;
      continue;
    }
    if (line.startsWith("@@ENDFILE")) {
      if (!file) throw new Error("line " + (n + 1) + ": @@ENDFILE outside a file");
      const m = /RECORDS=(\d+)/.exec(line);
      file.endCount = m ? Number(m[1]) : null;
      res.files.push(file);
      file = null; cur = null; inHeader = false;
      continue;
    }
    if (line.startsWith("SKTR_DUMP_END")) {
      if (file) throw new Error("line " + (n + 1) + ": SKTR_DUMP_END inside a file");
      const m = /files=(\d+)/.exec(line);
      res.endCount = m ? Number(m[1]) : null;
      res.ended = true;
      continue;
    }
    if (line.startsWith("@@")) throw new Error("line " + (n + 1) + ": unknown directive " + line.split(" ")[0]);
    if (!line.includes(" = ")) throw new Error("line " + (n + 1) + ": body line without ' = ': " + JSON.stringify(line));
    if (cur) cur.lines.push(line);
    else if (inHeader) file.header.push(line);
    else throw new Error("line " + (n + 1) + ": body line outside a record");
  }
  if (!res.ended) throw new Error("stream has no SKTR_DUMP_END line (SF1Edit stopped early?)");
  if (res.endCount !== res.files.length) throw new Error("SKTR_DUMP_END files=" + res.endCount + " but " + res.files.length + " file block(s)");
  for (const f of res.files)
    if (f.endCount !== f.records.length) throw new Error(f.name + ": @@ENDFILE RECORDS=" + f.endCount + " but " + f.records.length + " records");
  return res;
}

export function pickFile(dump, name) {
  const f = dump.files.find((x) => x.name.toLowerCase() === String(name).toLowerCase());
  if (!f) throw new Error("dump has no file " + name + " (has: " + dump.files.map((x) => x.name).join(", ") + ")");
  return f;
}

export function loadDumpFile(file, name) {
  return pickFile(parseDump(readText(file)), name);
}

// Stable key of a record: own records by object ID, overrides by master file and object ID.
export function recordKey(rec) {
  return rec.sig + ":" + (rec.own ? "" : rec.masterFile + ":") + rec.obj;
}

/** Parse a SKTR_HEADERGATE v1 report: { files: { name: {...} }, ref: {...}|null, ended } */
export function parseHeaderReport(text) {
  const lines = text.split(/\r?\n/);
  if (lines[0].trim() !== "SKTR_HEADERGATE v1") throw new Error("not a SKTR_HEADERGATE v1 report");
  const res = { files: {}, ref: null, ended: false, endCount: null };
  let cur = null;
  for (let n = 1; n < lines.length; n++) {
    const line = lines[n].trim();
    if (!line) continue;
    if (line.startsWith("FILE=")) {
      if (cur) throw new Error("line " + (n + 1) + ": FILE= before ENDFILE");
      cur = { name: line.slice(5), masters: null, flags: null, flagNames: [], counts: {}, sigs: {}, overrides: [], outOfRange: [], hitme: [], closed: false };
      continue;
    }
    if (line.startsWith("REF ")) {
      const k = kv(line.slice(4).replace(/ FLAGNAMES=/, " FLAGNAMES="));
      const names = (line.split("FLAGNAMES=")[1] || "").split(";").map((s) => s.trim()).filter(Boolean);
      res.ref = { file: k.FILE, flags: parseInt(k.FLAGS, 16), flagNames: names };
      continue;
    }
    if (line.startsWith("SKTR_HEADERGATE_END")) {
      const m = /files=(\d+)/.exec(line);
      res.endCount = m ? Number(m[1]) : null;
      res.ended = true;
      continue;
    }
    if (!cur) throw new Error("line " + (n + 1) + ": outside a FILE block: " + line);
    if (line.startsWith("MASTERS=")) cur.masters = line.slice(8).split(",").filter(Boolean);
    else if (line.startsWith("FLAGS=")) cur.flags = parseInt(line.slice(6), 16);
    else if (line.startsWith("FLAGNAMES=")) cur.flagNames = line.slice(10).split(";").map((s) => s.trim()).filter(Boolean);
    else if (line.startsWith("COUNTS ")) {
      for (const tok of line.slice(7).split(/\s+/)) { const [k, v] = tok.split("="); cur.counts[k] = /OBJ$/.test(k) ? parseInt(v, 16) : Number(v); }
    } else if (line.startsWith("SIG ")) {
      const [, sig, count] = line.split(/\s+/);
      cur.sigs[sig] = Number(count);
    } else if (line.startsWith("OVERRIDE ")) cur.overrides.push(kv(line.slice(9)));
    else if (line.startsWith("OUTOFRANGE ")) cur.outOfRange.push(kv(line.slice(11)));
    else if (line.startsWith("HITME ")) cur.hitme.push(kv(line.slice(6)));
    else if (line === "ENDFILE") { cur.closed = true; res.files[cur.name.toLowerCase()] = cur; cur = null; }
    else throw new Error("line " + (n + 1) + ": unknown line " + JSON.stringify(line));
  }
  if (cur) throw new Error("FILE " + cur.name + " has no ENDFILE");
  if (!res.ended) throw new Error("report has no SKTR_HEADERGATE_END line");
  if (res.endCount !== Object.keys(res.files).length) throw new Error("SKTR_HEADERGATE_END files=" + res.endCount + " but " + Object.keys(res.files).length + " FILE block(s)");
  return res;
}
