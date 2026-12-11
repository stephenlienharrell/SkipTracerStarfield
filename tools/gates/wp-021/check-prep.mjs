#!/usr/bin/env node
// leaf-wp-021.2 (bor, evidence files): the preparation records wp021_runs.py writes before the sessions run.
//   --compile  compile.json: both compiles exited 0 without -release (RequestSaveByName is DebugOnly) (E_COMPILE,
//              E_RELEASE); the harness was compiled with no import of scripts/Source, so nothing in it can name a
//              Skip Tracer type that disappears with the plugin (E_HARNESS_IMPORTS); the stand-in was compiled
//              against scripts/Source (it calls the merged SkTr:CoreQuest and SkTr:Debug) (E_PROTO_IMPORTS).
//   --builds   builds.json: the stand-in plugin and one harness variant per session of the chain, each built with
//              exit 0, the variant's mode, save name and hold as wp021_runs.py's SESSIONS table gives them (E_BUILD).
//   --deploy   deploy.json: the installed zip's SHA-256 equals the WP-007 tag summary in this repo (E_ZIP); the
//              installed SkipTracer.esm equals plugin/SkipTracer.esm.sha256 (E_V0_ESM); the v0 mod holds no loose
//              .pex, so its scripts come only from the BA2 (E_LOOSE); the deployed stand-in and harness hashes equal
//              the ones built and compiled (E_DEPLOY_HASH).
//   --dump     tests/gates/WP-021/proto (or --proto DIR): the stand-in plugin's hash file equals builds.json, and the
//              split SF1Edit dump holds every EditorID of the stand-in's FormID lock under its own file (E_DUMP).
// Options: --evidence DIR, --proto DIR, --must-flag CODE,... (control). Token PREP OK <modes>.
import path from "node:path";
import { existsSync } from "node:fs";
import { parseArgs, finish, finishControl, readJson, readText, EVIDENCE, WP_DIR, BOR_DIR, REPO_ROOT, py, rel } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--evidence", "--proto", "--must-flag"]);
const evidence = flags["--evidence"] ? path.resolve(REPO_ROOT, flags["--evidence"]) : EVIDENCE;
const protoDir = flags["--proto"] ? path.resolve(REPO_ROOT, flags["--proto"]) : path.join(WP_DIR, "proto");
const modes = ["--compile", "--builds", "--deploy", "--dump"].filter((m) => flags[m]);
const findings = [];
const add = (code, msg) => findings.push({ code, msg });
const load = (name) => { const f = path.join(evidence, name); if (!existsSync(f)) { add("E_MISSING", `no ${rel(f)}`); return null; } return readJson(f); };
// The repo's scripts/Source, not the vanilla sources: those also end in Scripts\Source, inside an MO2 mod folder
// (E:\SkipTracerDev\MO2\mods\Vanilla-Script-Sources\Scripts\Source; bor b11 found the false E_HARNESS_IMPORTS).
const isSource = (p) => /(^|[\\/])scripts[\\/]Source[\\/]?$/i.test(p) && !/[\\/]mods[\\/][^\\/]+[\\/]scripts[\\/]Source[\\/]?$/i.test(p);

if (!modes.length) add("E_USAGE", "give --compile, --builds, --deploy and/or --dump");

if (flags["--compile"]) {
  const c = load("compile.json");
  if (c) {
    if (c.release_flag !== false) add("E_RELEASE", `release_flag is ${c.release_flag}`);
    for (const k of ["harness", "proto"]) if (!c[k] || c[k].exit !== 0) add("E_COMPILE", `${k} compile exit ${c[k] && c[k].exit}`);
    const hi = (c.harness && c.harness.imports) || [];
    if (hi.some(isSource) || hi.some((p) => /bor[\\/]proto/i.test(p))) add("E_HARNESS_IMPORTS", `harness imports ${hi.join(" ; ")}`);
    const pi = (c.proto && c.proto.imports) || [];
    if (!pi.some(isSource)) add("E_PROTO_IMPORTS", `stand-in imports have no scripts/Source: ${pi.join(" ; ")}`);
  }
}

let builds = null;
if (flags["--builds"] || flags["--deploy"] || flags["--dump"]) builds = load("builds.json");
if (flags["--builds"] && builds) {
  if (!builds.proto || builds.proto.exit !== 0 || !/^[0-9a-f]{64}$/.test(builds.proto.sha256 || "")) add("E_BUILD", "stand-in plugin build");
  // The SESSIONS table of wp021_runs.py, read through Python so the gate never keeps its own copy.
  const r = py(["-c", "import json,sys; sys.path.insert(0, sys.argv[1]); import wp021_runs as w; print(json.dumps([[s.id, s.mode, s.save, s.hold] for s in w.SESSIONS]))", BOR_DIR]);
  if (r.code !== 0) add("E_BUILD", "cannot read wp021_runs.SESSIONS: " + r.err.trim());
  else {
    const want = JSON.parse(r.out);
    const got = new Map((builds.variants || []).map((v) => [v.session, v]));
    for (const [id, mode, save, hold] of want) {
      const v = got.get(id);
      if (!v) { add("E_BUILD", `no harness variant for ${id}`); continue; }
      if (v.exit !== 0 || v.mode !== mode || (v.save || "") !== (save || "") || Number(v.hold) !== Number(hold) || !/^[0-9a-f]{64}$/.test(v.sha256 || ""))
        add("E_BUILD", `variant ${id}: ${JSON.stringify(v)} expected mode=${mode} save=${save} hold=${hold}`);
    }
    if (got.size !== want.length) add("E_BUILD", `${got.size} variants for ${want.length} sessions`);
  }
}

if (flags["--deploy"]) {
  const d = load("deploy.json"), c = load("compile.json");
  const summary = readJson(path.join(REPO_ROOT, "tests", "gates", "WP-007", "evidence", "build-summary-tag.json"));
  const esm = readText(path.join(REPO_ROOT, "plugin", "SkipTracer.esm.sha256")).trim().split(/\s+/)[0].toLowerCase();
  if (d) {
    if ((d.zip_sha256 || "").toLowerCase() !== String(summary.zipSha256).toLowerCase()) add("E_ZIP", `zip ${d.zip_sha256} vs WP-007 summary ${summary.zipSha256}`);
    if (d.commit !== summary.commit) add("E_ZIP", `deploy commit ${d.commit} vs summary ${summary.commit}`);
    if ((d.v0_esm_sha256 || "").toLowerCase() !== esm) add("E_V0_ESM", `installed SkipTracer.esm ${d.v0_esm_sha256} vs plugin/SkipTracer.esm.sha256 ${esm}`);
    if (!Array.isArray(d.v0_loose_pex) || d.v0_loose_pex.length) add("E_LOOSE", `loose pex in the v0 mod: ${JSON.stringify(d.v0_loose_pex)}`);
    if (builds && d.proto_esm_sha256 !== (builds.proto || {}).sha256) add("E_DEPLOY_HASH", "deployed stand-in plugin differs from the build");
    if (c && d.proto_pex_sha256 !== (c.proto || {}).pex) add("E_DEPLOY_HASH", "deployed stand-in pex differs from the compile");
    if (c && d.harness_pex_sha256 !== (c.harness || {}).pex) add("E_DEPLOY_HASH", "deployed harness pex differs from the compile");
  }
}

if (flags["--dump"]) {
  const hashFile = path.join(protoDir, "SkTr_Proto_WP021.esm.sha256");
  if (!existsSync(hashFile)) add("E_DUMP", `no ${rel(hashFile)}`);
  else if (builds && readText(hashFile).trim().split(/\s+/)[0] !== (builds.proto || {}).sha256) add("E_DUMP", "hash file differs from builds.json");
  const lock = readJson(path.join(BOR_DIR, "proto", "formids.lock.json")).ids || {};
  const dumpDir = path.join(protoDir, "dump", "SkTr_Proto_WP021.esm");
  const sig = { Quest: "QUST", Npc: "NPC_", Faction: "FACT", Global: "GLOB" };
  if (!existsSync(path.join(dumpDir, "_header.txt"))) add("E_DUMP", "dump has no _header.txt");
  for (const [edid, v] of Object.entries(lock)) {
    const f = path.join(dumpDir, sig[v.kind] || v.kind, edid + ".txt");
    if (!existsSync(f)) { add("E_DUMP", `dump has no ${edid}`); continue; }
    if (!new RegExp("EDID=" + edid + "\\b").test(readText(f))) add("E_DUMP", `${rel(f)} does not name ${edid}`);
  }
  if (!Object.keys(lock).length) add("E_DUMP", "empty stand-in lock");
}

if (flags["--must-flag"]) finishControl(new Set(findings.map((f) => f.code)), flags["--must-flag"]);
else finish(findings.map((f) => `${f.code} ${f.msg}`), "PREP OK " + modes.map((m) => m.slice(2)).join(","));
