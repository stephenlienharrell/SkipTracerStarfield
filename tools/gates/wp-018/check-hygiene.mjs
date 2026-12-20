#!/usr/bin/env node
// WP-018 leaf-wp-018.1: no file this leaf writes holds the word the project never uses (D131; assembled at run time
// from reversed parts, so this script does not hold it), and no plugin or compiled script (.esm/.esp/.esl/.pex/.ba2)
// is among them (binaries stay on bor, hashes only), and no evidence or doc file (.txt/.log/.json/.md) names a Windows user folder
// other than the redacted C:\Users\USER (the repo is public).
//   --control: the same scan on two temp files (one holds the word, one is a .esp, one names a Windows user
//              folder) must flag all three;
//              prints HYGIENE CONTROL FLAGGED.
// Prints HYGIENE OK files=<n>.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const WORD = ["sis", "eme", "N"].join("").split("").reverse().join("").toLowerCase();
const OWNED = ["tools/gates/wp-018", "tests/gates/WP-018", "docs/parts/WP-018", "tools/records/SkTrRecords/RecordWriter.cs",
  "tools/records/SkTrRecords/RecordDumper.cs", "tools/records/SkTrRecords.Tests/ScriptAliasPropertyTests.cs",
  "tools/records/recordslib/planner.py", "tools/records/tests/test_alias_property.py", "tools/records/README.md",
  "tools/records/records.config.json"];
const USERDIR = /[A-Za-z]:\\{1,2}Users\\{1,2}(?!Public\b|USER\b|<|%)\w/i;
const BIN = /\.(esm|esp|esl|pex|ba2)$/i;
function walk(p, out) {
  const st = fs.statSync(p);
  if (st.isDirectory()) { for (const n of fs.readdirSync(p)) if (!["bin", "obj", "__pycache__", "out"].includes(n)) walk(path.join(p, n), out); }
  else out.push(p);
  return out;
}
const scan = (files) => files.flatMap((f) => [
  ...(fs.readFileSync(f).toString("latin1").toLowerCase().includes(WORD) ? [`${path.relative(REPO, f)} holds the banned word`] : []),
  ...(BIN.test(f) ? [`${path.relative(REPO, f)} is a binary plugin or script`] : []),
  ...(/\.(txt|log|json|md)$/i.test(f) && USERDIR.test(fs.readFileSync(f).toString("latin1")) ? [`${path.relative(REPO, f)} names a Windows user folder`] : [])]);
if (process.argv.includes("--control")) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "wp018-hyg-"));
  fs.writeFileSync(path.join(d, "a.md"), "the " + WORD[0].toUpperCase() + WORD.slice(1) + " line\n");
  fs.writeFileSync(path.join(d, "b.esp"), "TES4");
  fs.writeFileSync(path.join(d, "c.md"), "clean\n");
  fs.writeFileSync(path.join(d, "d.txt"), "log at C:\\" + ["Us", "ers"].join("") + "\\someone\\AppData\n");
  const hits = scan(walk(d, []));
  fs.rmSync(d, { recursive: true, force: true });
  if (hits.length !== 3) { console.error(`FAIL control hits=${hits.length}`); process.exit(1); }
  console.log("HYGIENE CONTROL FLAGGED");
  process.exit(0);
}
const files = OWNED.map((o) => path.join(REPO, ...o.split("/"))).filter((p) => fs.existsSync(p)).flatMap((p) => walk(p, []));
const ledger = path.join(REPO, ".unlazy", "m0", "gates", "leaf-wp-018.1.md");
if (fs.existsSync(ledger)) files.push(ledger);
const hits = scan(files);
if (hits.length) { for (const h of hits) console.error("FAIL " + h); process.exit(1); }
console.log(`HYGIENE OK files=${files.length}`);
