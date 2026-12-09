#!/usr/bin/env node
// verify-inputs.mjs: every binary build input kept on bor must match its recorded SHA-256 (MASTER-PLAN s.2.1
// assets/manifest.sha256, s.2.5 step 1; final audit TP-13; WP-007 draft, leaf-prep-b1-tooling).
//   node tools/build/verify-inputs.mjs --manifest <file> --root <dir> [--manifest <file> --root <dir> ...]
//        [--harvest plugin/harvest-manifest.json --harvest-root <SkipTracer-work> --only SkipTracer.esm]
// Each --manifest is a sha256sum-format list ("<sha256>  <path relative to its --root>"); every listed file must
// exist with that hash, and every file under the root must be listed (an unlisted binary would ship unhashed).
// A manifest with no entries and a root that does not exist yet passes (M0, before any binary asset).
// --harvest reads the "files" map of tools/pc/sktr_ck_harvest.py's manifest (WP-037) and checks only the --only
// names there (the CK-saved plugin; the build compiles its own .pex). Prints INPUTS OK files=<n> or one line per
// missing, changed or unlisted file and exits 1.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, readFileSync, statSync } from "node:fs";
import { sha256File, listTree, readManifest, argMap } from "./common.mjs";

export function verify(pairs, harvest) {
  const problems = [];
  let checked = 0;
  for (const { manifest, root } of pairs) {
    if (!existsSync(manifest)) { problems.push("no manifest " + manifest); continue; }
    const map = readManifest(manifest);
    if (!existsSync(root) && map.size === 0) continue; // nothing recorded and nothing on disk yet (M0)
    if (!existsSync(root) || !statSync(root).isDirectory()) { problems.push("no input folder " + root); continue; }
    for (const { rel, sha } of map.values()) {
      const p = path.join(root, ...rel.split("/"));
      if (!existsSync(p)) { problems.push("missing " + rel + " (listed in " + path.basename(manifest) + ")"); continue; }
      const got = sha256File(p);
      if (got !== sha) problems.push("changed " + rel + ": sha256 " + got + ", manifest " + sha);
      checked++;
    }
    for (const rel of listTree(root)) if (!map.has(rel.toLowerCase())) problems.push("unlisted " + rel + " (under " + root + ", not in " + path.basename(manifest) + ")");
  }
  if (harvest) {
    const data = JSON.parse(readFileSync(harvest.manifest, "utf8"));
    const files = data.files || {};
    for (const name of harvest.only) {
      const key = Object.keys(files).find((k) => k.toLowerCase() === name.toLowerCase());
      if (!key) { problems.push(name + " has no hash in " + harvest.manifest + " (run the harvest after the CK session)"); continue; }
      const p = path.join(harvest.root, ...key.split(/[\\/]/));
      if (!existsSync(p)) { problems.push("missing " + p); continue; }
      const got = sha256File(p);
      if (got !== String(files[key]).toLowerCase()) problems.push("changed " + key + ": sha256 " + got + ", harvest manifest " + files[key]);
      checked++;
    }
  }
  return { problems, checked };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { flags, multi } = argMap(process.argv.slice(2), ["--manifest", "--root", "--harvest", "--harvest-root", "--only"]);
  const ms = multi["--manifest"] || [], rs = multi["--root"] || [];
  if (ms.length !== rs.length || (!ms.length && !flags["--harvest"])) {
    console.error("usage: --manifest <file> --root <dir> (pairs) [--harvest <json> --harvest-root <dir> --only <name>]");
    process.exit(2);
  }
  const harvest = flags["--harvest"] ? { manifest: flags["--harvest"], root: flags["--harvest-root"], only: multi["--only"] || ["SkipTracer.esm"] } : null;
  const { problems, checked } = verify(ms.map((m, i) => ({ manifest: m, root: rs[i] })), harvest);
  for (const p of problems) console.error("INPUT: " + p);
  if (problems.length) process.exit(1);
  console.log("INPUTS OK files=" + checked);
}
