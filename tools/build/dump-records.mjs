// dump-records.mjs: the records of our plugin from the SF1Edit text dump (tools/xedit/SkTr_DumpRecords.pas), either the
// stream file or the split folder plugin/dump/<plugin>/<SIG>/<EditorID>.txt that tools/xedit/split-dump.mjs writes
// (each file starts with its "@@RECORD SIG=... OBJ=... OWN=... EDID=..." line). Used by the closures and the release
// gate (WP-007). Node 16+, no dependencies. A missing dump path gives no records (the plugin has none yet).
import path from "node:path";
import { existsSync, statSync, readFileSync } from "node:fs";
import { listTree } from "./common.mjs";
import { parseDump, pickFile } from "../xedit/dump-format.mjs";

function recordHead(line) {
  const out = {};
  const body = line.slice("@@RECORD ".length);
  const e = body.indexOf(" EDID=");
  const head = e >= 0 ? body.slice(0, e) : body;
  for (const tok of head.trim().split(/\s+/)) { const i = tok.indexOf("="); if (i > 0) out[tok.slice(0, i)] = tok.slice(i + 1); }
  out.EDID = e >= 0 ? body.slice(e + 6).trim() : "";
  return out;
}

/** [{ sig, obj, own, edid, lines: ["path = value"] }] */
export function readDumpRecords(dumpPath, plugin = "SkipTracer.esm") {
  if (!dumpPath || !existsSync(dumpPath)) return [];
  if (statSync(dumpPath).isDirectory()) {
    const recs = [];
    for (const rel of listTree(dumpPath)) {
      if (!rel.includes("/")) continue; // _header.txt and other top files
      const lines = readFileSync(path.join(dumpPath, ...rel.split("/")), "utf8").replace(/^﻿/, "").split(/\r?\n/).filter(Boolean);
      if (!lines.length || !lines[0].startsWith("@@RECORD ")) throw new Error(rel + ": does not start with an @@RECORD line");
      const h = recordHead(lines[0]);
      recs.push({ sig: h.SIG, obj: (h.OBJ || "").toUpperCase(), own: h.OWN === "1", edid: h.EDID, lines: lines.slice(1) });
    }
    return recs;
  }
  const d = parseDump(readFileSync(dumpPath, "utf8").replace(/^﻿/, ""));
  const f = d.files.length === 1 ? d.files[0] : pickFile(d, plugin);
  return f.records.map((r) => ({ sig: r.sig, obj: r.obj, own: r.own, edid: r.edid, lines: r.lines }));
}

/** "path = value" -> [path, value] */
export function splitLine(l) {
  const i = l.indexOf(" = ");
  return i < 0 ? [l, ""] : [l.slice(0, i), l.slice(i + 3)];
}
