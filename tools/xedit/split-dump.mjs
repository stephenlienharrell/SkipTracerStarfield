#!/usr/bin/env node
// split-dump.mjs: split one SKTR_DUMP v1 stream (SkTr_DumpRecords.pas / SkTr_DumpPlugin.pas) into one text file
// per record, the review copy of MASTER-PLAN s.2.2 (WP-004 draft, leaf-prep-b1-tooling).
//
//   node tools/xedit/split-dump.mjs <dump.txt> [<out root, default plugin/dump>] [--file SkipTracer.esm]
//
// Writes <out root>/<plugin>/_header.txt and <out root>/<plugin>/<SIG>/<name>.txt, where <name> is the EditorID
// when it is unique inside its signature and safe as a file name, else "<EditorID or _>__<object ID>"; overrides
// (which must never exist, D26) go to <SIG>/_override__<master>__<object ID>.txt so they stay visible.
// Every file starts with the record line, then its body lines sorted by code unit (so the output does not depend
// on the Windows locale), LF line ends, no timestamps. Record files under <out root>/<plugin>/ that the new dump
// does not produce are removed (records deleted in the CK disappear from the review copy); nothing outside
// <out root>/<plugin>/ is touched. Prints SPLIT OK plugin=<name> records=<n> written=<n> removed=<n>.
import path from "node:path";
import { mkdirSync, writeFileSync, readdirSync, statSync, rmSync, existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseDump, pickFile, readText, byCodeUnit } from "./dump-format.mjs";

const SAFE = /^[A-Za-z0-9_.-]{1,100}$/;

export function recordFiles(file) {
  const out = new Map();
  const bySig = new Map();
  for (const r of file.records) {
    if (!bySig.has(r.sig)) bySig.set(r.sig, []);
    bySig.get(r.sig).push(r);
  }
  for (const [sig, recs] of bySig) {
    const count = new Map();
    for (const r of recs) if (r.edid) count.set(r.edid.toLowerCase(), (count.get(r.edid.toLowerCase()) || 0) + 1);
    for (const r of recs) {
      let name;
      if (!r.own) name = "_override__" + r.masterFile.replace(/[^A-Za-z0-9_.-]/g, "_") + "__" + r.obj;
      else if (r.edid && SAFE.test(r.edid) && count.get(r.edid.toLowerCase()) === 1 && !r.edid.startsWith("_")) name = r.edid;
      else name = (r.edid && SAFE.test(r.edid) ? r.edid : "_") + "__" + r.obj;
      const rel = sig + "/" + name + ".txt";
      const head = "@@RECORD SIG=" + r.sig + " OBJ=" + r.obj + " FID=" + r.fid + " OWN=" + (r.own ? 1 : 0) +
        " DELETED=" + (r.deleted ? 1 : 0) + " MASTERFILE=" + r.masterFile + " EDID=" + r.edid;
      const body = [...r.lines].sort(byCodeUnit);
      if (out.has(rel.toLowerCase())) throw new Error("two records map to " + rel);
      out.set(rel.toLowerCase(), { rel, text: [head, ...body].join("\n") + "\n" });
    }
  }
  return [...out.values()].sort((a, b) => byCodeUnit(a.rel, b.rel));
}

export function headerFile(file) {
  const head = "@@FILE NAME=" + file.name + " MASTERS=" + file.masters.join(",") + " FLAGS=0x" + (file.flags >>> 0).toString(16).toUpperCase().padStart(8, "0");
  return [head, "RECORDS=" + file.records.length, ...[...file.header].sort(byCodeUnit)].join("\n") + "\n";
}

function walk(dir, base, out) {
  if (!existsSync(dir)) return out;
  for (const n of readdirSync(dir)) {
    const p = path.join(dir, n);
    if (statSync(p).isDirectory()) walk(p, base, out);
    else out.push(path.relative(base, p).split(path.sep).join("/"));
  }
  return out;
}

export function split(dumpPath, outRoot, pluginName = "SkipTracer.esm") {
  const file = pickFile(parseDump(readText(dumpPath)), pluginName);
  const dir = path.join(outRoot, file.name);
  const files = recordFiles(file);
  const want = new Set(["_header.txt", ...files.map((f) => f.rel)]);
  let written = 0, removed = 0;
  for (const old of walk(dir, dir, [])) {
    if (!want.has(old)) { rmSync(path.join(dir, ...old.split("/"))); removed++; }
  }
  // remove folders left empty
  if (existsSync(dir)) for (const n of readdirSync(dir)) {
    const p = path.join(dir, n);
    if (statSync(p).isDirectory() && readdirSync(p).length === 0) rmSync(p, { recursive: true });
  }
  const put = (rel, text) => {
    const p = path.join(dir, ...rel.split("/"));
    mkdirSync(path.dirname(p), { recursive: true });
    if (existsSync(p) && readFileSync(p, "utf8") === text) return;
    writeFileSync(p, text, "utf8");
    written++;
  };
  put("_header.txt", headerFile(file));
  for (const f of files) put(f.rel, f.text);
  return { plugin: file.name, records: files.length, written, removed, dir };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const fi = args.indexOf("--file");
  const plugin = fi >= 0 ? args[fi + 1] : "SkipTracer.esm";
  const pos = args.filter((a, i) => !a.startsWith("--") && (fi < 0 || (i !== fi + 1)));
  if (!pos[0]) { console.error("usage: node tools/xedit/split-dump.mjs <dump.txt> [<out root>] [--file SkipTracer.esm]"); process.exit(2); }
  try {
    const r = split(path.resolve(pos[0]), path.resolve(pos[1] || path.join("plugin", "dump")), plugin);
    console.log("SPLIT OK plugin=" + r.plugin + " records=" + r.records + " written=" + r.written + " removed=" + r.removed + " dir=" + r.dir);
  } catch (e) {
    console.error("SPLIT FAILED: " + e.message);
    process.exit(1);
  }
}
