#!/usr/bin/env node
// WP-044 leaf-wp-044.1: the files this leaf writes are fit for the public repo.
//   - none holds the word the project never uses (D131; built at run time from reversed parts, so this script does
//     not hold it);
//   - none is a plugin, compiled script or archive (.esm/.esp/.esl/.pex/.ba2: binaries stay on bor, hashes only);
//   - none holds personal data: a Windows user folder other than C:\Users\USER, an e-mail address, or a 17-digit
//     Steam ID (7656119...).
//   --paths a,b   scan these instead of the WP-044 set.
//   --control     the same scan on temp files (one per finding kind, plus a clean one) must flag exactly the four bad
//                 ones; prints HYGIENE CONTROL FLAGGED 4/4.
// Prints HYGIENE OK files=<n>.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { REPO_ROOT, opt, has, finish } from "./lib.mjs";

const WORD = ["sis", "eme", "N"].join("").split("").reverse().join("").toLowerCase();
export const OWNED = ["tools/gates/wp-044", "tests/gates/WP-044", "docs/parts/WP-044", "plugin/records/wp044-grunts.yaml",
  "plugin/records/wp006-kw-spawned.yaml", "scripts/Source/SkTr/Encounters/GruntSlots.psc", "tools/records/recordslib",
  "tools/records/SkTrRecords", "tools/records/SkTrRecords.Tests", "tools/records/tests/test_leveled.py", "tools/records/tests/test_blocks.py",
  "tools/records/examples/wp044_leveled.yaml", "tools/records/schema", "tools/records/README.md", "tools/records/records.config.json",
  ".unlazy/m0/gates/leaf-wp-044.1.md"];
const BIN = /\.(esm|esp|esl|pex|ba2)$/i;
const USERS = /[A-Za-z]:(?:\\{1,2}|\/)Users(?:\\{1,2}|\/)([^\\/;:,.)\]\s"'<>|*?`]+)/gi;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/g;
const OK_EMAIL = /^noreply@anthropic\.com$/i;
const STEAM = /\b7656119\d{10}\b/;

function walk(p, out) {
  if (!fs.existsSync(p)) return out;
  const st = fs.statSync(p);
  if (st.isDirectory()) { for (const n of fs.readdirSync(p)) if (!["bin", "obj", "__pycache__", "out", "node_modules"].includes(n)) walk(path.join(p, n), out); }
  else out.push(p);
  return out;
}
function scan(files) {
  const hits = [];
  for (const f of files) {
    const rel = path.relative(REPO_ROOT, f);
    if (BIN.test(f)) { hits.push(`${rel} is a binary plugin, script or archive`); continue; }
    const t = fs.readFileSync(f).toString("latin1");
    if (t.toLowerCase().includes(WORD)) hits.push(`${rel} holds the banned word`);
    for (const m of t.matchAll(USERS)) if (!/^(USER|Public|Default|%s|\*)$/i.test(m[1])) hits.push(`${rel} names a Windows user folder (${m[1].slice(0, 2)}...)`);
    for (const m of t.matchAll(EMAIL)) if (!OK_EMAIL.test(m[0])) hits.push(`${rel} holds an e-mail address`);
    if (STEAM.test(t)) hits.push(`${rel} holds a Steam ID`);
  }
  return hits;
}
if (has("--control")) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "wp044-hyg-"));
  const W = WORD[0].toUpperCase() + WORD.slice(1);
  fs.writeFileSync(path.join(d, "a.md"), `the ${W} line\n`);
  fs.writeFileSync(path.join(d, "b.esp"), "TES4");
  fs.writeFileSync(path.join(d, "c.txt"), "log at C:\\Users\\" + "Alexandra\\Documents\n");
  fs.writeFileSync(path.join(d, "d.txt"), "mail " + "someone" + "@" + "example.org\n");
  fs.writeFileSync(path.join(d, "e.md"), "clean, C:\\Users\\USER\\x and noreply@anthropic.com\n");
  const hits = scan(walk(d, []));
  fs.rmSync(d, { recursive: true, force: true });
  finish(hits.length === 4 ? [] : [`control hits=${hits.length}: ${hits.join("; ")}`], "HYGIENE CONTROL FLAGGED 4/4");
} else {
  const list = opt("--paths") ? opt("--paths").split(",") : OWNED;
  const files = list.flatMap((o) => walk(path.join(REPO_ROOT, ...o.split("/")), []));
  finish(scan(files), `HYGIENE OK files=${files.length}`);
}
