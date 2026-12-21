#!/usr/bin/env node
// WP-016: the files of this WP are fit for a public repo: none holds the word the project never uses (D131; assembled
// at run time from reversed parts, so this script does not hold it), none is a plugin or compiled script
// (.esm/.esp/.esl/.pex/.ba2: binaries stay on bor, hashes only), and none holds a Windows user folder other than
// C:\Users\USER or an e-mail address (bor evidence is redacted by wp016_runs.py before it is written).
//   --paths <a,b>  scan these repo paths instead of the leaf's own (tools/gates/wp-016, tests/gates/WP-016,
//                  docs/parts/WP-016 and the untracked ledger copy)
//   --min <n>      fail unless at least n files were scanned (bor: the evidence must exist)
//   --control      the same scan on temp files (the word, a .esp, a user folder, an e-mail) must flag all four;
//                  prints HYGIENE CONTROL FLAGGED
// Prints HYGIENE OK files=<n>.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { argv, REPO } from "./lib.mjs";

const a = argv();
const WORD = ["sis", "eme", "N"].join("").split("").reverse().join("").toLowerCase();
const BIN = /\.(esm|esp|esl|pex|ba2)$/i;
const SKIP = ["bin", "obj", "__pycache__", "out", "TestResults"];
function walk(p, out) {
  const st = fs.statSync(p);
  if (st.isDirectory()) { for (const n of fs.readdirSync(p)) if (!SKIP.includes(n)) walk(path.join(p, n), out); }
  else out.push(p);
  return out;
}
const scan = (files) => files.flatMap((f) => {
  const t = fs.readFileSync(f).toString("latin1");
  const rel = path.relative(REPO, f);
  const hits = [];
  if (t.toLowerCase().includes(WORD)) hits.push(`${rel} holds the banned word`);
  if (BIN.test(f)) hits.push(`${rel} is a binary plugin or script`);
  const u = [...t.matchAll(/[A-Za-z]:(?:\\{1,2}|\/)Users(?:\\{1,2}|\/)([^\\/;:\s"'<>|*?,)]+)/gi)].map((m) => m[1]).filter((n) => n.toUpperCase() !== "USER" && n.toUpperCase() !== "PUBLIC" && !/^<.*>$/.test(n) && !/^%/.test(n));
  if (u.length) hits.push(`${rel} holds a Windows user folder (${u[0]})`);
  const e = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.(?:com|net|org|io|edu|de|uk)\b/.exec(t.replace(/noreply@anthropic\.com/g, ""));
  if (e) hits.push(`${rel} holds an e-mail address (${e[0]})`);
  return hits;
});
if (a.has("--control")) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "wp016-hyg-"));
  fs.writeFileSync(path.join(d, "a.md"), "the " + WORD[0].toUpperCase() + WORD.slice(1) + " line\n");
  fs.writeFileSync(path.join(d, "b.esp"), "TES4");
  const who = ["Some", "body"].join("");
  fs.writeFileSync(path.join(d, "c.txt"), "log at C:\\" + "Users\\" + who + "\\Documents\\x\n");
  fs.writeFileSync(path.join(d, "d.txt"), "mail " + ["some", "one"].join("") + "@" + "example.com\n");
  fs.writeFileSync(path.join(d, "e.md"), "clean C:\\Users\\USER\\x\n");
  const hits = scan(walk(d, []));
  fs.rmSync(d, { recursive: true, force: true });
  if (hits.length !== 4) { console.error(`FAIL control hits=${hits.length}: ${hits.join("; ")}`); process.exit(1); }
  console.log("HYGIENE CONTROL FLAGGED");
  process.exit(0);
}
const paths = (a.opt("--paths") || "tools/gates/wp-016,tests/gates/WP-016,docs/parts/WP-016").split(",").map((s) => s.trim()).filter(Boolean);
const files = paths.map((o) => path.join(REPO, ...o.split(/[\\/]/))).filter((p) => fs.existsSync(p)).flatMap((p) => walk(p, []));
const ledger = path.join(REPO, ".unlazy", "m0", "gates", "leaf-wp-016.1.md");
if (!a.opt("--paths") && fs.existsSync(ledger)) files.push(ledger);
const hits = scan(files);
const min = Number(a.opt("--min", "0"));
if (files.length < min) hits.push(`only ${files.length} files scanned, fewer than --min ${min}`);
if (hits.length) { for (const h of hits) console.error("FAIL " + h); process.exit(1); }
console.log(`HYGIENE OK files=${files.length}`);
