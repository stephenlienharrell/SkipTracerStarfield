#!/usr/bin/env node
// closure.mjs: script closure (MASTER-PLAN s.2.5 step 3; final audit P-03, B3; WP-007 draft, leaf-prep-b1-tooling):
// every script the ESM names has a .psc under scripts/Source/ and a compiled .pex, every .psc was compiled, and no
// .pex lacks a source. The script names come from the SF1Edit text dump (tools/xedit/SkTr_DumpRecords.pas): every
// value whose element is named "ScriptName" / "scriptName" (record scripts, alias scripts and fragment scripts,
// [Unverified, bor: the element name in SF1Edit 4.1.5s]).
//   node tools/build/closure.mjs --dump <dump stream or split folder plugin/dump/SkipTracer.esm> --sources scripts/Source
//        --pex <compiled Scripts folder> [--file SkipTracer.esm]
// Our scripts are the names in the SkTr: or Fragments: namespaces or holding "SkTr_"; any other name is a vanilla
// script attached to our record and is listed (EXTERNAL) for review, not checked. Prints CLOSURE OK named=<n>
// sources=<n> pex=<n> external=<n>.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, statSync, readFileSync } from "node:fs";
import { listTree, argMap } from "./common.mjs";
import { parseDump, pickFile } from "../xedit/dump-format.mjs";

export function scriptNamesFromLines(lines) {
  const names = new Set();
  for (const l of lines) {
    const i = l.indexOf(" = ");
    if (i < 0) continue;
    const leaf = l.slice(0, i).split("\\").pop().replace(/\[\d+\]$/, "");
    const v = l.slice(i + 3).trim();
    if (/^script ?name$/i.test(leaf) && v && !v.startsWith("@REF")) names.add(v);
  }
  return names;
}

export function dumpLines(dumpPath, plugin) {
  if (statSync(dumpPath).isDirectory()) {
    return listTree(dumpPath).flatMap((rel) => readFileSync(path.join(dumpPath, ...rel.split("/")), "utf8").split(/\r?\n/));
  }
  const text = readFileSync(dumpPath, "utf8").replace(/^﻿/, "");
  const d = parseDump(text);
  const f = plugin ? pickFile(d, plugin) : d.files.length === 1 ? d.files[0] : pickFile(d, "SkipTracer.esm");
  return f.records.flatMap((r) => r.lines);
}

export const isOurs = (n) => /^(SkTr|Fragments):/i.test(n) || /SkTr_/i.test(n);

export function closure(names, sourcesDir, pexDir) {
  const problems = [];
  const psc = new Map(listTree(sourcesDir).filter((r) => /\.psc$/i.test(r)).map((r) => [r.slice(0, -4).toLowerCase(), r]));
  const pex = new Map(listTree(pexDir).filter((r) => /\.pex$/i.test(r)).map((r) => [r.slice(0, -4).toLowerCase(), r]));
  const ours = [...names].filter(isOurs).sort();
  const external = [...names].filter((n) => !isOurs(n)).sort();
  for (const n of ours) {
    const key = n.replace(/:/g, "/").toLowerCase();
    if (!psc.has(key)) problems.push("script " + n + " is named in the ESM but has no " + n.replace(/:/g, "/") + ".psc under " + sourcesDir);
    if (!pex.has(key)) problems.push("script " + n + " is named in the ESM but has no compiled .pex");
  }
  for (const [k, r] of pex) if (!psc.has(k)) problems.push(r + " has no source (.psc) under " + sourcesDir);
  for (const [k, r] of psc) if (!pex.has(k)) problems.push(r + " was not compiled (no .pex)");
  return { problems, ours, external, sources: psc.size, pex: pex.size };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { flags } = argMap(process.argv.slice(2), ["--dump", "--sources", "--pex", "--file"]);
  for (const k of ["--dump", "--sources", "--pex"]) if (!flags[k] || !existsSync(flags[k])) { console.error("missing or not found: " + k); process.exit(2); }
  const names = scriptNamesFromLines(dumpLines(flags["--dump"], flags["--file"]));
  const r = closure(names, flags["--sources"], flags["--pex"]);
  for (const e of r.external) console.log("EXTERNAL " + e + " (vanilla script on one of our records; review)");
  for (const p of r.problems) console.error("CLOSURE: " + p);
  if (r.problems.length) process.exit(1);
  console.log("CLOSURE OK named=" + r.ours.length + " sources=" + r.sources + " pex=" + r.pex + " external=" + r.external.length);
}
