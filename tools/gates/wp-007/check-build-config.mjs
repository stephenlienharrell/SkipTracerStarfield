#!/usr/bin/env node
// leaf-wp-007.1:G2 (was leaf-prep-b1-tooling:G18); also run on bor against the real config (leaf-wp-007.2).
// A build config against tools/build.ps1:
//  - it parses; every key build.ps1 reads through Get-Cfg / Get-CfgList / Get-CfgOpt is present (Get-CfgOpt keys may
//    be empty), and no key is unknown; keys build.ps1 names as obsolete (its "foreach ($old in @(...))" list: the
//    archive layout moved to packaging/archive2-manifest.json) are reported as notes, not failures, so a config made
//    before WP-007 still builds;
//  - plugin is SkipTracer.esm; esmFrom is generator or folder; no compiler or Archive2 argument holds release or final;
//  - every Windows path in it is under E:\SkipTracerDev (plan/03 s.3.1: the dev instance, never the modlist).
// Built-in positive controls first: a mutated config (an unknown key, -release in compilerExtraArgs, a path in the
// modlist folder, a missing required key, a bad esmFrom) must be flagged on each point.
//   <config.json> <build.ps1> [--obsolete-control]
// --obsolete-control also proves that a config holding the obsolete keys passes with an "obsolete" note.
import { readFileSync } from "node:fs";
import { parseArgs, finish, fromRoot } from "./lib.mjs";

export function readKeys(ps1) {
  const req = new Set([...ps1.matchAll(/Get-Cfg(?:List)? '(\w+)'/g)].map((m) => m[1]));
  const opt = new Set([...ps1.matchAll(/Get-CfgOpt '(\w+)'/g)].map((m) => m[1]));
  const lists = new Set([...ps1.matchAll(/Get-CfgList '(\w+)'/g)].map((m) => m[1]));
  const ob = /foreach \(\$old in @\(([^)]*)\)\)/.exec(ps1);
  const obsolete = new Set(ob ? [...ob[1].matchAll(/'(\w+)'/g)].map((m) => m[1]) : []);
  return { req, opt, lists, obsolete };
}

export function check(cfg, ps1) {
  const out = [], notes = [];
  const { req, opt, lists, obsolete } = readKeys(ps1);
  const keys = new Set(Object.keys(cfg).filter((k) => k !== "comment"));
  for (const k of req) if (!keys.has(k)) out.push("build.ps1 reads '" + k + "' but the config lacks it");
  for (const k of keys) {
    if (obsolete.has(k)) notes.push("config key '" + k + "' is obsolete (build.ps1 ignores it; the archive layout is packaging/archive2-manifest.json)");
    else if (!req.has(k) && !opt.has(k)) out.push("config key '" + k + "' is not read by build.ps1");
  }
  for (const k of lists) if (k in cfg && !Array.isArray(cfg[k])) out.push(k + " is not a list");
  if (cfg.plugin !== "SkipTracer.esm") out.push("plugin is " + cfg.plugin + ", not SkipTracer.esm (frozen, WP-039)");
  if ("esmFrom" in cfg && !["generator", "folder"].includes(cfg.esmFrom)) out.push("esmFrom is " + cfg.esmFrom + ", want generator or folder");
  for (const k of ["compilerExtraArgs", "archive2ExtraArgs"]) for (const a of cfg[k] || []) if (/release|final/i.test(a)) out.push(k + " holds " + a);
  const walk = (v, where) => {
    if (typeof v === "string" && /^[A-Za-z]:\\/.test(v) && !/^E:\\SkipTracerDev(\\|$)/i.test(v)) out.push(where + " = " + v + " is not under E:\\SkipTracerDev");
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, where + "." + k);
  };
  walk(cfg, "config");
  return { problems: out, notes };
}

const { pos, flags } = parseArgs();
const cfg = JSON.parse(readFileSync(pos[0] ? (/^[A-Za-z]:\\/.test(pos[0]) ? pos[0] : fromRoot(pos[0])) : fromRoot("tools/build.config.example.json"), "utf8").replace(/^\uFEFF/, ""));
const ps1 = readFileSync(fromRoot(pos[1] || "tools/build.ps1"), "latin1");
const failures = [];
const bad = JSON.parse(JSON.stringify(cfg));
bad.extraKey = 1;
bad.compilerExtraArgs = ["-release"];
bad.assetRoot = "E:\\Wabbajack\\My Starfield List\\mods";
bad.esmFrom = "ck";
delete bad.papyrusCompiler;
const ctl = check(bad, ps1).problems;
for (const want of ["'extraKey' is not read", "compilerExtraArgs holds -release", "not under E:\\SkipTracerDev", "esmFrom is ck", "reads 'papyrusCompiler' but the config lacks it"])
  if (!ctl.some((c) => c.includes(want))) failures.push("built-in control not flagged: " + want);
const notes = [];
if (flags["--obsolete-control"]) {
  const old = { ...JSON.parse(JSON.stringify(cfg)), archives: { Main: {} }, voiceArchive: "Main" };
  const r = check(old, ps1);
  if (r.problems.length) failures.push("a config with the obsolete keys fails: " + r.problems.join("; "));
  if (r.notes.filter((n) => /obsolete/.test(n)).length !== 2) failures.push("the obsolete keys archives and voiceArchive are not both named obsolete");
  else notes.push("obsolete-key control: archives, voiceArchive named obsolete, not failed");
}
const res = check(cfg, ps1);
const { req, opt } = readKeys(ps1);
finish([...failures, ...res.problems], "BUILD CONFIG OK", [...res.notes, ...notes, "keys read by build.ps1: " + req.size + " required, " + opt.size + " optional"]);
