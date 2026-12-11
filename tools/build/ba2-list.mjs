#!/usr/bin/env node
// ba2-list.mjs: the entry names of one or more BA2 archives as one sorted, lower-case, forward-slash list (read only;
// only the header and name table are read, tools/build/ba2.mjs). Used for the VO-26 voice listing of the game's
// voice archives (docs/parts/WP-007/bor-run.md) and for archive read-back evidence.
//   node tools/build/ba2-list.mjs <a.ba2> [<b.ba2> ...] --out <listing.txt> [--prefix sound/voice/]
//   node tools/build/ba2-list.mjs --voices-in <Data folder> --out <listing.txt> [--prefix sound/voice/]
//        (every *.ba2 in that folder whose name holds "Voices", case-insensitive; the archives used are printed)
// Prints BA2 LIST OK archives=<n> entries=<n>.
import path from "node:path";
import { writeFileSync, readdirSync } from "node:fs";
import { readBa2 } from "./ba2.mjs";

const a = process.argv.slice(2);
const oi = a.indexOf("--out"), pi = a.indexOf("--prefix"), vi = a.indexOf("--voices-in");
const out = oi >= 0 ? a[oi + 1] : null, prefix = pi >= 0 ? a[pi + 1].toLowerCase() : "";
const skip = new Set([oi + 1, pi + 1, vi + 1].filter((i) => i > 0));
const files = a.filter((x, i) => !x.startsWith("--") && !skip.has(i));
if (vi >= 0) {
  const dir = a[vi + 1];
  for (const f of readdirSync(dir).filter((n) => /\.ba2$/i.test(n) && /voices/i.test(n)).sort()) {
    files.push(path.join(dir, f));
    console.log("archive " + f);
  }
}
if (!out || !files.length) { console.error("usage: ba2-list.mjs <a.ba2>... --out <listing.txt> [--prefix p]"); process.exit(2); }
const names = new Set();
for (const f of files) {
  try {
    for (const n of readBa2(f).names) {
      const e = n.replace(/\\/g, "/").toLowerCase();
      if (e.startsWith(prefix)) names.add(e);
    }
  } catch (e) { console.error("BA2: " + f + ": " + e.message); process.exit(1); }
}
writeFileSync(out, [...names].sort().join("\n") + "\n");
console.log(`BA2 LIST OK archives=${files.length} entries=${names.size}`);
