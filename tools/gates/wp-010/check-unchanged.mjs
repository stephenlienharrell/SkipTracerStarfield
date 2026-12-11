// WP-010 Acceptance clause 2: "no files changed in game or MO2 (before/after snapshot as in the first pass)".
// Compares two or more pairs of "sktr-listing v1" snapshots written by tools/gates/wp-002/list-tree.mjs --hash on bor
// before and after the three SF1Edit runs (docs/parts/WP-010/bor-run.md). Any entry added or removed fails; a file
// listed with SHA-256 on both sides fails when its size or hash changed (MO2 may touch times without changing
// content); folders count only as present or absent; a file listed without hashes (the game Data folder, too large to hash) fails when its size or time changed.
//   node tools/gates/wp-010/check-unchanged.mjs --before A.txt --after B.txt [--before C.txt --after D.txt]... [--must-flag ...]
// Codes: E_ADDED, E_REMOVED, E_CHANGED, E_LISTING (bad listing, different roots, empty).
import { readText, repoPath, run, Fail } from "./lib.mjs";
import { parseListing } from "../wp-002/lib.mjs";

const argv = process.argv.slice(2);
const pairs = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--before") pairs.push({ before: argv[++i] });
  else if (argv[i] === "--after") { if (!pairs.length || pairs[pairs.length - 1].after) throw new Error("--after without --before"); pairs[pairs.length - 1].after = argv[++i]; }
}

run("SNAPSHOTS UNCHANGED", (args, problem) => {
  if (!pairs.length || pairs.some((p) => !p.after)) throw new Fail("E_USAGE", "give --before A --after B (repeatable)");
  let files = 0;
  for (const p of pairs) {
    const a = parseListing(readText(repoPath(p.before)), p.before);
    const b = parseListing(readText(repoPath(p.after)), p.after);
    for (const x of [...a.problems, ...b.problems]) problem("E_LISTING", x);
    if (a.root.toLowerCase() !== b.root.toLowerCase()) problem("E_LISTING", `roots differ: ${a.root} / ${b.root}`);
    // An empty "before" listing means a cut-short snapshot, except for MO2 overwrite, which the run sheet requires to
    // be empty before the runs (bor 2026-12-11); anything added there still fails as E_ADDED.
    if (!a.rows && !/[\\/]overwrite$/i.test(a.root)) problem("E_LISTING", `${p.before}: no rows`);
    for (const [k, e] of a.entries) {
      const f = b.entries.get(k);
      if (!f) { problem("E_REMOVED", `${a.root}\\${e.path}`); continue; }
      const hashed = e.sha && f.sha;
      const changed = e.type !== f.type || (e.type === "F" && (e.size !== f.size || (hashed ? e.sha !== f.sha : e.mtime !== f.mtime)));
      if (changed) problem("E_CHANGED", `${a.root}\\${e.path}: ${e.size}/${hashed ? e.sha.slice(0, 12) : e.mtime} -> ${f.size}/${hashed ? f.sha.slice(0, 12) : f.mtime}`);
    }
    for (const [k, f] of b.entries) if (!a.entries.has(k)) problem("E_ADDED", `${b.root}\\${f.path}`);
    files += a.rows;
    console.log(`${a.root}: ${a.rows} entries compared`);
  }
  console.log(`pairs=${pairs.length} entries=${files}`);
});
