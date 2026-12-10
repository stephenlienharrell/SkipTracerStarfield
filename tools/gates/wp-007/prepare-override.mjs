#!/usr/bin/env node
// prepare-override.mjs: the inputs of the deliberate override build on bor (leaf-wp-007.2; WP-007 acceptance "the
// build fails on purpose when a test record overrides a vanilla record"; docs/parts/WP-007/bor-run.md). Windowless,
// reads the game's Starfield.esm only, writes only under --dir and (with --proto-mod) one MO2 mod folder.
//   node tools/gates/wp-007/prepare-override.mjs --config E:\SkipTracerDev\build.config.json --plugin <built SkipTracer.esm>
//        --dir E:\SkipTracerDev\scratch\WP007\override [--proto-mod E:\SkipTracerDev\MO2\mods\SkTr-Proto-WP007]
// Writes <dir>\esm\SkipTracer.esm (the built plugin plus one copied Starfield.esm GLOB record, make-override.mjs),
// <dir>\harvest.json (its SHA-256, so the build's input-hash step passes and the Node ESM header check is what
// stops it), <dir>\build.override.json (the config with esmFrom folder, esmSource <dir>\esm, harvestManifest
// <dir>\harvest.json) and, with --proto-mod, <mod>\SkTr_Proto_WP007.esm (the same bytes, for the SF1Edit report).
// Starfield.esm is taken from the folder of the config's referenceMediumMaster (the game's Data folder).
// Prints OVERRIDE PREPARED formid=<8 hex> sha256=<hex> config=<file>.
import path from "node:path";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { parseArgs } from "./lib.mjs";
import { takeRecord, insertRecord } from "./make-override.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--config", "--plugin", "--dir", "--proto-mod"]);
for (const k of ["--config", "--plugin", "--dir"]) if (!flags[k]) { console.error("missing " + k); process.exit(2); }
const cfg = JSON.parse(readFileSync(flags["--config"], "utf8").replace(/^\uFEFF/, ""));
const master = path.join(path.dirname(cfg.referenceMediumMaster), "Starfield.esm");
if (!existsSync(master) || !existsSync(flags["--plugin"])) { console.error("not found: " + (existsSync(master) ? flags["--plugin"] : master)); process.exit(2); }
const { bytes, formId } = takeRecord(master, "GLOB");
const out = insertRecord(readFileSync(flags["--plugin"]), bytes, "GLOB");
const sha = createHash("sha256").update(out).digest("hex");
const dir = path.resolve(flags["--dir"]);
mkdirSync(path.join(dir, "esm"), { recursive: true });
writeFileSync(path.join(dir, "esm", "SkipTracer.esm"), out);
writeFileSync(path.join(dir, "harvest.json"), JSON.stringify({ files: { "SkipTracer.esm": sha }, source: "WP-007 deliberate override build (prepare-override.mjs)" }, null, 1) + "\n");
const ocfg = { ...cfg, esmFrom: "folder", esmSource: path.join(dir, "esm"), harvestManifest: path.join(dir, "harvest.json") };
const cfgOut = path.join(dir, "build.override.json");
writeFileSync(cfgOut, JSON.stringify(ocfg, null, 2) + "\n");
if (flags["--proto-mod"]) {
  mkdirSync(flags["--proto-mod"], { recursive: true });
  writeFileSync(path.join(flags["--proto-mod"], "SkTr_Proto_WP007.esm"), out);
}
console.log("OVERRIDE PREPARED formid=" + (formId >>> 0).toString(16).toUpperCase().padStart(8, "0") + " sha256=" + sha + " config=" + cfgOut);
