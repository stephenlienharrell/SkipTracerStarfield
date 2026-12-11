#!/usr/bin/env node
// voice-integrity.mjs: the voice reference-integrity check (final audit VO-26; WP-007; patch-watch row PW-VO26).
// Every WHOLE and PLAYER row of docs/dialogue-index.csv reuses a vanilla INFO; after a game patch each must still
//   - exist in the pinned masters (the SF1Edit export tools/xedit/SkTr_InfoExport.pas writes has its KEY),
//   - have exactly one response (and the index's info_responses),
//   - have the same text: normText of the record's response text equals normText of the row's text (and, with
//     --baseline, the hash stored by an earlier run),
//   - have a voice file for every voice type of the row: sound/voice/<file>/<voice type>/<WEM File, top byte
//     zeroed, 8 hex>.wem in the voice listing (PROVEN naming, WP-002 FH-8; the listing is tools/build/ba2-list.mjs
//     over the game's voice archives).
// Usage: voice-integrity.mjs --export <SkTr_InfoExport.txt> --voices <listing.txt> [--index <csv>]
//          [--baseline <json>] [--write-baseline <json>] [--write-used <listing>]
// --write-used keeps only the listing lines the rows use (small enough to commit as evidence; the full listing of the
// game's voice archives is not).
// Prints one "VO26 <line_key> <key>: <problem>" line per problem (exit 1), else
// VOICE INTEGRITY OK rows=<n> infos=<n> voicefiles=<n>.
import path from "node:path";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { vo26Rows, normText } from "./dialogue-rows.mjs";

export const TEXT_RE = /(^|\\)NAM1 - Response Text$/;
export const WEM_RE = /(^|\\)WEM File$/;

export function parseExport(text) {
  const infos = new Map();
  let cur = null, header = null, end = null;
  for (const raw of text.split(/\r?\n/)) {
    const l = raw.replace(/^﻿/, "");
    if (l.startsWith("SKTR_INFOEXPORT v1")) { header = l; continue; }
    if (l.startsWith("SKTR_INFOEXPORT_END")) { end = l; cur = null; continue; }
    const m = /^@@INFO KEY=(\S+) FILE=(.+?) FID=([0-9A-Fa-f]{8}) EDID=(.*)$/.exec(l);
    if (m) { cur = { key: m[1], file: m[2], fid: m[3], edid: m[4], lines: [] }; infos.set(m[1], cur); continue; }
    if (cur && l.includes(" = ")) { const i = l.indexOf(" = "); cur.lines.push([l.slice(0, i), l.slice(i + 3)]); }
  }
  if (!header || !end) throw new Error("not a complete SKTR_INFOEXPORT v1 report (header or end line missing)");
  for (const v of infos.values()) {
    v.texts = v.lines.filter(([p]) => TEXT_RE.test(p)).map(([, x]) => x.replace(/\\n/g, "\n").replace(/\\r/g, "\r"));
    v.wems = v.lines.filter(([p]) => WEM_RE.test(p)).map(([, x]) => x);
  }
  return infos;
}

export function wemFileName(value) {
  const v = String(value).trim();
  let n;
  if (/^[0-9A-Fa-f]{8}$/.test(v)) n = parseInt(v, 16);
  else if (/^\d+$/.test(v)) n = Number(v);
  else { const m = /\b([0-9A-Fa-f]{8})\b/.exec(v); if (!m) return null; n = parseInt(m[1], 16); }
  return ((n & 0xffffff) >>> 0).toString(16).padStart(8, "0") + ".wem";
}

export function readListing(text) {
  return new Set(text.split(/\r?\n/).map((l) => l.trim().toLowerCase().replace(/\\/g, "/").replace(/^data\//, "")).filter(Boolean));
}

export const textHash = (s) => createHash("sha256").update(normText(s)).digest("hex");

export function check(rows, infos, voices, baseline) {
  const problems = [];
  let files = 0;
  const used = new Set();
  const say = (r, msg) => problems.push(`VO26 ${r.line_key} ${r.source_infos}: ${msg}`);
  const hashes = {};
  for (const r of rows) {
    const key = (r.key.file === "Starfield.esm" ? "S" : "M") + r.key.match;
    const info = infos.get(key);
    if (!info) { say(r, `INFO missing from the export (key ${key} in ${r.key.file})`); continue; }
    if (info.lines.some(([p]) => p === "ERROR")) say(r, "the export could not read an element");
    if (info.texts.length !== 1) say(r, `${info.texts.length} responses, want exactly 1`);
    if (String(info.texts.length) !== String(r.info_responses)) say(r, `${info.texts.length} responses, the index says ${r.info_responses}`);
    if (!info.texts.length) continue;
    const got = info.texts[0];
    if (normText(got) !== normText(r.text)) say(r, `text changed: record "${got}" index "${r.text}"`);
    hashes[key] = textHash(got);
    if (baseline && baseline[key] && baseline[key] !== hashes[key]) say(r, `text hash differs from the baseline (${baseline[key].slice(0, 12)} -> ${hashes[key].slice(0, 12)})`);
    const wem = info.wems[0] !== undefined ? wemFileName(info.wems[0]) : null;
    if (!wem) { say(r, "no WEM File number on the response"); continue; }
    for (const vt of r.voiceTypes) {
      const want = `sound/voice/${info.file.toLowerCase()}/${vt}/${wem}`;
      if (!voices.has(want)) say(r, "voice file missing: " + want);
      else { files++; used.add(want); }
    }
  }
  return { problems, files, hashes, used: [...used].sort() };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  const val = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
  if (!val("--export") || !val("--voices")) { console.error("usage: voice-integrity.mjs --export <file> --voices <listing> [--index <csv>] [--baseline <json>] [--write-baseline <json>] [--write-used <listing>]"); process.exit(2); }
  try {
    const rows = vo26Rows(val("--index") || path.join(root, "docs", "dialogue-index.csv"));
    const infos = parseExport(readFileSync(val("--export"), "utf8"));
    const voices = readListing(readFileSync(val("--voices"), "utf8"));
    const baseline = val("--baseline") ? JSON.parse(readFileSync(val("--baseline"), "utf8")).hashes : null;
    const res = check(rows, infos, voices, baseline);
    if (val("--write-used")) writeFileSync(val("--write-used"), res.used.join("\n") + "\n");
    if (val("--write-baseline")) writeFileSync(val("--write-baseline"), JSON.stringify({ format: "sktr-vo26-baseline/1", hashes: res.hashes }, null, 1) + "\n");
    for (const p of res.problems) console.log(p);
    if (res.problems.length) { console.log(`VOICE INTEGRITY FAILED problems=${res.problems.length}`); process.exit(1); }
    console.log(`VOICE INTEGRITY OK rows=${rows.length} infos=${new Set(rows.map((r) => r.key.id)).size} voicefiles=${res.files}`);
  } catch (e) {
    console.error("VO26: " + e.message);
    process.exit(2);
  }
}
