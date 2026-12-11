#!/usr/bin/env node
// config-update.mjs: bring an existing build config (E:\SkipTracerDev\build.config.json, made before WP-007) up to
// tools/build.config.example.json: every key of the example that the config lacks is added with the example's value
// (WP-007 added python, esmFrom and harvestManifest); no existing value is changed or removed (obsolete keys stay
// and build.ps1 notes them). The old file is kept as <config>.before-wp007 the first time.
//   node tools/build/config-update.mjs <config.json> [--example tools/build.config.example.json] [--dry-run]
// Prints CONFIG UPDATED added=<keys> (or CONFIG CURRENT when nothing is missing).
import path from "node:path";
import { readFileSync, writeFileSync, existsSync, copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const a = process.argv.slice(2);
const file = a.find((x) => !x.startsWith("--"));
const ei = a.indexOf("--example");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const example = ei >= 0 ? a[ei + 1] : path.join(root, "tools", "build.config.example.json");
if (!file || !existsSync(file)) { console.error("usage: config-update.mjs <config.json> [--example f] [--dry-run]"); process.exit(2); }
const strip = (t) => t.replace(/^\uFEFF/, "");
const cfg = JSON.parse(strip(readFileSync(file, "utf8")));
const ex = JSON.parse(strip(readFileSync(example, "utf8")));
const added = Object.keys(ex).filter((k) => k !== "comment" && !(k in cfg));
if (!added.length) { console.log("CONFIG CURRENT keys=" + Object.keys(cfg).length); process.exit(0); }
const out = { ...cfg };
for (const k of added) out[k] = ex[k];
if (a.includes("--dry-run")) { console.log("CONFIG WOULD ADD " + added.join(",")); process.exit(0); }
const keep = file + ".before-wp007";
if (!existsSync(keep)) copyFileSync(file, keep);
writeFileSync(file, JSON.stringify(out, null, 2).replace(/\n/g, "\r\n") + "\r\n");
console.log("CONFIG UPDATED added=" + added.join(","));
