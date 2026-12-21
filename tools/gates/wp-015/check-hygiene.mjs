#!/usr/bin/env node
// WP-015: no file this WP writes holds the word the project never uses (D131; assembled at run time from reversed
// parts, so this script does not hold it), a Windows user folder other than the redacted C:\Users\USER (public repo,
// no personal data), or is a plugin, compiled script or archive (.esm/.esp/.esl/.pex/.ba2/.sfs; binaries stay on
// bor, hashes only).
//   --control: the same scan on four temp files (the word, a .esp, a user folder, a clean one) must flag exactly
//              three; prints HYGIENE CONTROL FLAGGED.
// The user-folder rule skips this script and test_wp015_runs.py (its redact test uses a made-up login).
// Prints HYGIENE OK files=<n>.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { REPO } from "./lib.mjs";

const WORD = ["sis", "eme", "N"].join("").split("").reverse().join("").toLowerCase();
const OWNED = ["tools/gates/wp-015", "tests/gates/WP-015", "docs/parts/WP-015"];
const BIN = /\.(esm|esp|esl|pex|ba2|sfs)$/i;
const USERDIR = /[A-Za-z]:(?:\\{1,2}|\/)Users(?:\\{1,2}|\/)(?!USER\b)(?!Public\b)(?!<)[A-Za-z0-9._-]+/;
function walk(p, out) {
  const st = fs.statSync(p);
  if (st.isDirectory()) { for (const n of fs.readdirSync(p)) if (!["bin", "obj", "__pycache__", "out", "TestResults"].includes(n)) walk(path.join(p, n), out); }
  else out.push(p);
  return out;
}
const scan = (files) => files.flatMap((f) => {
  const t = fs.readFileSync(f).toString("latin1");
  return [
    ...(t.toLowerCase().includes(WORD) ? [`${path.relative(REPO, f)} holds the banned word`] : []),
    ...(BIN.test(f) ? [`${path.relative(REPO, f)} is a binary plugin, script or save`] : []),
    ...(USERDIR.test(t) && !/check-hygiene\.mjs$|test_wp015_runs\.py$/.test(f) ? [`${path.relative(REPO, f)} holds a Windows user folder: ${USERDIR.exec(t)[0]}`] : []),
  ];
});
if (process.argv.includes("--control")) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "wp015-hyg-"));
  fs.writeFileSync(path.join(d, "a.md"), "the " + WORD[0].toUpperCase() + WORD.slice(1) + " line\n");
  fs.writeFileSync(path.join(d, "b.esp"), "TES4");
  fs.writeFileSync(path.join(d, "c.txt"), "log at C:\\Users\\" + "Somebody\\AppData\\Local\n");
  fs.writeFileSync(path.join(d, "d.md"), "clean, C:\\Users\\USER\\AppData is redacted\n");
  const hits = scan(walk(d, []));
  fs.rmSync(d, { recursive: true, force: true });
  if (hits.length !== 3) { console.error(`FAIL control hits=${hits.length}: ${hits.join(" | ")}`); process.exit(1); }
  console.log("HYGIENE CONTROL FLAGGED");
  process.exit(0);
}
const files = OWNED.map((o) => path.join(REPO, ...o.split("/"))).filter((p) => fs.existsSync(p)).flatMap((p) => walk(p, []));
for (const l of ["leaf-wp-015.1.md"]) { const p = path.join(REPO, ".unlazy", "m0", "gates", l); if (fs.existsSync(p)) files.push(p); }
const hits = scan(files);
if (hits.length) { for (const h of hits) console.error("FAIL " + h); process.exit(1); }
console.log(`HYGIENE OK files=${files.length}`);
