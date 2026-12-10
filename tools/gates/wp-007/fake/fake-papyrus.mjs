#!/usr/bin/env node
// Fake PapyrusCompiler.exe for the cloud test of tools/build.ps1 (leaf-wp-007.1:G3, G4). Never used on bor.
// Called as the real one is on bor: <script path relative to scripts/Source> -f=<flags> -i=<imports> -o=<out>, from
// scripts/Source. Writes <out>/<same relative path>.pex (the real compiler writes SkTr\X.pex for SkTr:X), whose bytes
// are a marker and the SHA-256 of the source, so equal sources give equal .pex. Exits 9 on any optimising flag (the
// build must never pass one) and 1 when the source is missing. Each call is appended to SKTR_FAKE_LOG.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, existsSync, appendFileSync } from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
if (process.env.SKTR_FAKE_LOG) appendFileSync(process.env.SKTR_FAKE_LOG, JSON.stringify({ tool: "compiler", argv, cwd: process.cwd() }) + "\n");
if (argv.some((a) => /^[-/]+(release|final)$/i.test(a))) { console.error("fake compiler: optimising flag passed"); process.exit(9); }
const src = argv[0];
const o = (argv.find((a) => a.startsWith("-o=")) || "").slice(3);
if (!src || !o || !argv.some((a) => a.startsWith("-f=")) || !argv.some((a) => a.startsWith("-i="))) { console.error("fake compiler: bad arguments"); process.exit(2); }
if (!existsSync(src)) { console.error("fake compiler: no source " + src); process.exit(1); }
const rel = src.replace(/\\/g, "/").replace(/\.psc$/i, ".pex");
const dst = path.join(o, ...rel.split("/"));
mkdirSync(path.dirname(dst), { recursive: true });
writeFileSync(dst, "FAKEPEX " + createHash("sha256").update(readFileSync(src)).digest("hex") + "\n");
console.log("Compilation succeeded (fake): " + rel);
