#!/usr/bin/env node
// WP-004 bor step (not a gate; check-bor-evidence.mjs esm-record decides): records the SHA-256 of a plugin the
// records generator built, because binaries stay on bor and only their hashes are committed (MASTER-PLAN section 2.1,
// section 1.2 O3, D220).
//   --esm <plugin> --record <out.sha256> [--manifest plugin/harvest-manifest.json]
// Writes <out.sha256> as one sha256sum line ("<hex>  <file name>", LF). With --manifest, also sets files[<file name>]
// in the harvest manifest that tools\build.ps1 step 1 reads (tools/build/verify-inputs.mjs --harvest), keeping every
// other key of an existing manifest (the CK harvest tool, WP-037, writes the same file after a CK session) and adding
// "sigcounts": {} when missing. Prints ESM RECORDED sha256=<hex>.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs, fromRoot } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--esm", "--record", "--manifest"]);
if (!flags["--esm"] || !flags["--record"]) {
  console.error("usage: record-esm.mjs --esm <plugin> --record <out.sha256> [--manifest <harvest-manifest.json>]");
  process.exit(2);
}
const esm = fromRoot(flags["--esm"]);
if (!existsSync(esm)) { console.error(`E_NO_ESM: ${flags["--esm"]} not found`); process.exit(1); }
const name = path.basename(esm);
const hex = createHash("sha256").update(readFileSync(esm)).digest("hex");
writeFileSync(fromRoot(flags["--record"]), `${hex}  ${name}\n`, "utf8");
if (flags["--manifest"]) {
  const mp = fromRoot(flags["--manifest"]);
  const m = existsSync(mp) ? JSON.parse(readFileSync(mp, "utf8").replace(/^﻿/, "")) : {};
  m.files = { ...(m.files || {}), [name]: hex };
  m.files = Object.fromEntries(Object.entries(m.files).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  if (!m.sigcounts) m.sigcounts = {};
  m.source = m.source || "records generator (tools/records), recorded by tools/gates/wp-004/record-esm.mjs";
  writeFileSync(mp, JSON.stringify(m, null, 2) + "\n", "utf8");
}
console.log(`ESM RECORDED sha256=${hex}`);
