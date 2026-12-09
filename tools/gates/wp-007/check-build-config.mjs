#!/usr/bin/env node
// leaf-prep-b1-tooling:G18 (WP-007 draft). tools/build.config.example.json against tools/build.ps1:
//  - it parses; its keys (besides "comment") are exactly the keys build.ps1 reads through Get-Cfg / Get-CfgList;
//  - plugin is SkipTracer.esm; no compiler or Archive2 argument holds release or final;
//  - every archive has format, compression and folders; Main exists; voiceArchive names one of the archives;
//  - every Windows path in it is under E:\SkipTracerDev (plan/03 s.3.1: the dev instance, never the modlist).
// A built-in positive control first: a mutated config (an extra key, -release in compilerExtraArgs, a path in the
// modlist folder, a voiceArchive that is not an archive) must be flagged on each point.
//   <config.json> <build.ps1>
import { readFileSync } from "node:fs";
import { parseArgs, finish, fromRoot } from "./lib.mjs";

export function check(cfg, ps1) {
  const out = [];
  const read = new Set([...ps1.matchAll(/Get-Cfg(?:List)? '(\w+)'/g)].map((m) => m[1]));
  const keys = new Set(Object.keys(cfg).filter((k) => k !== "comment"));
  for (const k of read) if (!keys.has(k)) out.push("build.ps1 reads '" + k + "' but the config lacks it");
  for (const k of keys) if (!read.has(k)) out.push("config key '" + k + "' is not read by build.ps1");
  if (cfg.plugin !== "SkipTracer.esm") out.push("plugin is " + cfg.plugin + ", not SkipTracer.esm (frozen, WP-039)");
  for (const k of ["compilerExtraArgs", "archive2ExtraArgs"]) for (const a of cfg[k] || []) if (/release|final/i.test(a)) out.push(k + " holds " + a);
  const arch = cfg.archives || {};
  if (!arch.Main) out.push("archives has no Main");
  for (const [n, a] of Object.entries(arch)) for (const f of ["format", "compression", "folders"]) if (!(f in a)) out.push("archive " + n + " has no " + f);
  if (!(cfg.voiceArchive in arch)) out.push("voiceArchive " + cfg.voiceArchive + " is not one of the archives");
  const walk = (v, where) => {
    if (typeof v === "string" && /^[A-Za-z]:\\/.test(v) && !/^E:\\SkipTracerDev(\\|$)/i.test(v)) out.push(where + " = " + v + " is not under E:\\SkipTracerDev");
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, where + "." + k);
  };
  walk(cfg, "config");
  return out;
}

const { pos } = parseArgs();
const cfg = JSON.parse(readFileSync(fromRoot(pos[0] || "tools/build.config.example.json"), "utf8"));
const ps1 = readFileSync(fromRoot(pos[1] || "tools/build.ps1"), "latin1");
const failures = [];
const bad = JSON.parse(JSON.stringify(cfg));
bad.extraKey = 1;
bad.compilerExtraArgs = ["-release"];
bad.assetRoot = "E:\\Wabbajack\\My Starfield List\\mods";
bad.voiceArchive = "Voices_fr";
const ctl = check(bad, ps1);
for (const want of ["'extraKey' is not read", "compilerExtraArgs holds -release", "not under E:\\SkipTracerDev", "voiceArchive Voices_fr"])
  if (!ctl.some((c) => c.includes(want))) failures.push("built-in control not flagged: " + want);
const res = check(cfg, ps1);
finish([...failures, ...res], "BUILD CONFIG OK", ["keys read by build.ps1: " + [...new Set([...ps1.matchAll(/Get-Cfg(?:List)? '(\w+)'/g)].map((m) => m[1]))].length]);
