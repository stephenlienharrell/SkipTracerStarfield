#!/usr/bin/env node
// closure.mjs: the closures of MASTER-PLAN s.2.5 steps 3 and 4c (final audit P-03, P-08, B3; WP-007).
// Script closure: every script the ESM names has a .psc under scripts/Source/ and a compiled .pex, every .psc was
// compiled, and no .pex lacks a source. The script names come from the SF1Edit text dump
// (tools/xedit/SkTr_DumpRecords.pas: every value whose element is named "ScriptName" / "scriptName", i.e. record,
// alias and fragment scripts) and, with --plan, from the records generator's plan.json (every "scripts" entry's name,
// every fragmentScript and fragmentSources script), so a script the generator attaches is checked even before the
// committed dump is refreshed.
//   node tools/build/closure.mjs --dump <dump stream or split folder plugin/dump/SkipTracer.esm> [--plan <plan.json>]
//        --sources scripts/Source --pex <compiled Scripts folder> [--file SkipTracer.esm]
// Our scripts are the names in the SkTr: or Fragments: namespaces or holding "SkTr_"; any other name is a vanilla
// script attached to our record and is listed (EXTERNAL) for review, not checked. Prints CLOSURE OK named=<n>
// sources=<n> pex=<n> external=<n>.
// Asset closures (s.2.5 step 4c), rules from packaging/archive2-manifest.json "closures":
//   node tools/build/closure.mjs --assets --dump <dump> --stage <staging folder> --pack packaging/archive2-manifest.json
//   FaceGen: every own NPC_ record that does not take its traits from a template (no line matching templatedLine)
//   has every file of "files" in the staging folders ({plugin} = SkipTracer.esm, {id} = 00 + its 6-hex object ID);
//   voice: every WEM File number of an own INFO record has <number>.wem and <number>.ffxanim side by side in one
//   voice-type folder under Sound/Voice/{plugin}/. Prints ASSET CLOSURE OK npcs=<n> templated=<n> voiced=<n>.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, statSync, readFileSync } from "node:fs";
import { listTree, argMap } from "./common.mjs";
import { parseDump, pickFile } from "../xedit/dump-format.mjs";
import { readDumpRecords } from "./dump-records.mjs";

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

export function scriptNamesFromPlan(plan) {
  const names = new Set();
  const walk = (v, key) => {
    if (Array.isArray(v)) { for (const x of v) walk(x, key); return; }
    if (!v || typeof v !== "object") return;
    for (const [k, x] of Object.entries(v)) {
      if (k === "scripts" && Array.isArray(x)) for (const sc of x) if (sc && typeof sc.name === "string" && sc.name) names.add(sc.name);
      if ((k === "fragmentScript" || (k === "script" && key === "fragmentSources")) && typeof x === "string" && x) names.add(x);
      walk(x, k);
    }
  };
  walk(plan, "");
  return names;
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

function hexId(obj) {
  return "00" + String(obj).toUpperCase().padStart(6, "0").slice(-6);
}

/** Staged paths of every archive folder: Map(lower "path/in/archive" -> archive name). */
export function stagedPaths(stageDir) {
  const out = new Map();
  if (!existsSync(stageDir)) return out;
  for (const rel of listTree(stageDir)) {
    const i = rel.indexOf("/");
    if (i < 0) continue;
    out.set(rel.slice(i + 1).toLowerCase(), rel.slice(0, i));
  }
  return out;
}

export function assetClosure(records, staged, rules, plugin = "SkipTracer.esm") {
  const problems = [];
  const fg = rules.facegen, vo = rules.voice;
  let npcs = 0, templated = 0, voiced = 0;
  const templ = new RegExp(fg.templatedLine, "i");
  for (const r of records.filter((x) => x.own && x.sig === fg.signature)) {
    if (r.lines.some((l) => templ.test(l))) { templated++; continue; }
    npcs++;
    for (const pat of fg.files) {
      const want = pat.replace("{plugin}", plugin).replace("{id}", hexId(r.obj)).toLowerCase();
      if (!staged.has(want)) problems.push("FaceGen: NPC " + (r.edid || r.obj) + " has no " + want + " in any archive");
    }
  }
  const folder = vo.folder.replace("{plugin}", plugin).toLowerCase() + "/";
  const byStem = new Map();
  for (const p of staged.keys()) {
    if (!p.startsWith(folder)) continue;
    const ext = vo.extensions.find((e) => p.endsWith(e));
    if (!ext) continue;
    const stem = p.slice(0, -ext.length);
    const name = stem.split("/").pop();
    if (!byStem.has(name)) byStem.set(name, new Map());
    const dirs = byStem.get(name);
    const dir = stem.slice(0, stem.length - name.length);
    if (!dirs.has(dir)) dirs.set(dir, new Set());
    dirs.get(dir).add(ext);
  }
  const wem = new RegExp("\\\\" + vo.wemLine + "( #\\d+)? = (.+)$|^" + vo.wemLine + " = (.+)$", "i");
  for (const r of records.filter((x) => x.own && x.sig === vo.signature)) {
    for (const l of r.lines) {
      const m = wem.exec(l);
      if (!m) continue;
      const raw = (m[2] || m[3] || "").trim();
      const n = /^\d+$/.test(raw) ? Number(raw) : /^(0x|\$)?[0-9a-f]{1,8}$/i.test(raw) ? parseInt(raw.replace(/^(0x|\$)/i, ""), 16) : NaN;
      if (!Number.isFinite(n) || n === 0) continue;
      voiced++;
      const name = ("00" + (n & 0xffffff).toString(16).padStart(6, "0")).toLowerCase();
      const dirs = byStem.get(name);
      const full = dirs && [...dirs.values()].some((exts) => vo.extensions.every((e) => exts.has(e)));
      if (!full) problems.push("voice: INFO " + (r.edid || r.obj) + " response file " + name + " lacks " + vo.extensions.join(" + ") + " side by side under " + folder);
    }
  }
  return { problems, npcs, templated, voiced };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { flags } = argMap(process.argv.slice(2), ["--dump", "--plan", "--sources", "--pex", "--file", "--stage", "--pack"]);
  if (flags["--assets"]) {
    for (const k of ["--stage", "--pack"]) if (!flags[k] || !existsSync(flags[k])) { console.error("missing or not found: " + k); process.exit(2); }
    const pack = JSON.parse(readFileSync(flags["--pack"], "utf8"));
    const plugin = flags["--file"] || "SkipTracer.esm";
    const r = assetClosure(readDumpRecords(flags["--dump"], plugin), stagedPaths(flags["--stage"]), pack.closures, plugin);
    for (const p of r.problems) console.error("CLOSURE: " + p);
    if (r.problems.length) process.exit(1);
    console.log("ASSET CLOSURE OK npcs=" + r.npcs + " templated=" + r.templated + " voiced=" + r.voiced);
  } else {
    for (const k of ["--dump", "--sources", "--pex"]) if (!flags[k] || !existsSync(flags[k])) { console.error("missing or not found: " + k); process.exit(2); }
    const names = scriptNamesFromLines(dumpLines(flags["--dump"], flags["--file"]));
    if (flags["--plan"]) {
      if (!existsSync(flags["--plan"])) { console.error("missing or not found: --plan"); process.exit(2); }
      for (const n of scriptNamesFromPlan(JSON.parse(readFileSync(flags["--plan"], "utf8")))) names.add(n);
    }
    const r = closure(names, flags["--sources"], flags["--pex"]);
    for (const e of r.external) console.log("EXTERNAL " + e + " (vanilla script on one of our records; review)");
    for (const p of r.problems) console.error("CLOSURE: " + p);
    if (r.problems.length) process.exit(1);
    console.log("CLOSURE OK named=" + r.ours.length + " sources=" + r.sources + " pex=" + r.pex + " external=" + r.external.length);
  }
}
