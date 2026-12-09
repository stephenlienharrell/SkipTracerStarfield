#!/usr/bin/env node
// manifest.mjs: write the package manifest of a build (MASTER-PLAN s.2.5 steps 5-6; final audit P-01, TP-13, P-48;
// WP-007 draft, leaf-prep-b1-tooling).
//   node tools/build/manifest.mjs --dir <package folder> --out <manifest.sha256> [--pex <compiled Scripts folder> --pex-out <pex.sha256>]
// Writes "<sha256>  <relative path>" for every file of the package folder (the ESM and the BA2 archives that go into
// the zip), sorted, LF; with --pex also one line per compiled .pex, so the .pex hashes of a release zip can be
// compared with those of the zip the last epoch pass ran on (P-01). Prints MANIFEST OK files=<n> pex=<n>.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { writeFileSync, existsSync } from "node:fs";
import { sha256File, listTree, argMap } from "./common.mjs";

export function manifestText(dir, filter = () => true) {
  return listTree(dir).filter(filter).map((rel) => sha256File(path.join(dir, ...rel.split("/"))) + "  " + rel).join("\n") + "\n";
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { flags } = argMap(process.argv.slice(2), ["--dir", "--out", "--pex", "--pex-out"]);
  if (!flags["--dir"] || !flags["--out"] || !existsSync(flags["--dir"])) { console.error("usage: --dir <package> --out <file> [--pex <dir> --pex-out <file>]"); process.exit(2); }
  const text = manifestText(flags["--dir"]);
  writeFileSync(flags["--out"], text);
  let pex = 0;
  if (flags["--pex"]) {
    const t = manifestText(flags["--pex"], (r) => r.toLowerCase().endsWith(".pex"));
    pex = t.trim() ? t.trim().split("\n").length : 0;
    writeFileSync(flags["--pex-out"] || path.join(path.dirname(flags["--out"]), "pex.sha256"), t);
  }
  console.log("MANIFEST OK files=" + (text.trim() ? text.trim().split("\n").length : 0) + " pex=" + pex);
}
