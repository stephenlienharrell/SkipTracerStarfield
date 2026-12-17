#!/usr/bin/env node
// WP-023 leaf-wp-023.1: the repo is public and audio never enters git. No file this leaf writes
// (tools/gates/wp-023, tests/gates/WP-023, docs/parts/WP-023, the leaf ledger)
//   - holds the word the project never uses (D131; assembled at run time from reversed parts)            E_WORD
//   - is audio, a lip file, an archive, a plugin or a compiled script                                     E_BINARY
//     (.wav .wem .ffxanim .lip .fuz .xwm .ogg .mp3 .flac .ba2 .bsa .esm .esp .esl .pex .exe .dll)
//   - is a RIFF file whatever its name (audio renamed to text)                                            E_BINARY
//   - names a Windows user folder other than C:\Users\USER, or a login name (the redaction rule)          E_PERSONAL
//   - is larger than 2 MB (no data dumps)                                                                 E_SIZE
//   --control: the same scan on temp files (one per rule) must flag each; prints HYGIENE CONTROL FLAGGED n=<k>.
// Prints HYGIENE OK files=<n>.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { REPO_ROOT, parseArgs, finish } from "./lib.mjs";

const WORD = ["sis", "eme", "N"].join("").split("").reverse().join("").toLowerCase();
const OWNED = ["tools/gates/wp-023", "tests/gates/WP-023", "docs/parts/WP-023", ".unlazy/m0/gates/leaf-wp-023.1.md"];
const BIN = /\.(wav|wem|ffxanim|lip|fuz|xwm|ogg|mp3|flac|ba2|bsa|esm|esp|esl|pex|exe|dll)$/i;
const USERS = /[A-Za-z]:(?:\\{1,2}|\/)Users(?:\\{1,2}|\/)([^\\/\s"'<>|*?:;,)]+)/g;
function walk(p, out) {
  const st = fs.statSync(p);
  if (st.isDirectory()) { for (const n of fs.readdirSync(p)) if (!["__pycache__", "node_modules"].includes(n)) walk(path.join(p, n), out); }
  else out.push(p);
  return out;
}
export function scan(files, root) {
  const P = [];
  for (const f of files) {
    const r = path.relative(root, f);
    const buf = fs.readFileSync(f);
    const t = buf.toString("latin1");
    if (t.toLowerCase().includes(WORD)) P.push(["E_WORD", `${r} holds the banned word`]);
    if (BIN.test(f) || buf.subarray(0, 4).toString("latin1") === "RIFF") P.push(["E_BINARY", `${r} is audio, a lip file, an archive, a plugin or a binary`]);
    for (const m of t.matchAll(USERS)) if (!["USER", "Public", "Default", "<name>", "<user>"].includes(m[1]) && !/^[<%$]/.test(m[1])) P.push(["E_PERSONAL", `${r} names the user folder ${m[0]}`]);
    if (buf.length > 2 * 1024 * 1024) P.push(["E_SIZE", `${r} is ${buf.length} bytes`]);
  }
  return P;
}
const { flags } = parseArgs();
if (flags["--control"]) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "wp023-hyg-"));
  fs.writeFileSync(path.join(d, "a.md"), "the " + WORD[0].toUpperCase() + WORD.slice(1) + " line\n");
  fs.writeFileSync(path.join(d, "b.wem"), "x");
  fs.writeFileSync(path.join(d, "c.txt"), "RIFF....WAVEfmt ");
  fs.writeFileSync(path.join(d, "d.json"), '{"work": "C:\\\\Users\\\\somebody\\\\AppData"}\n');
  fs.writeFileSync(path.join(d, "e.csv"), Buffer.alloc(2 * 1024 * 1024 + 10, 65));
  fs.writeFileSync(path.join(d, "f.md"), "clean, C:\\Users\\USER\\Documents is fine\n");
  const P = scan(walk(d, []), d);
  fs.rmSync(d, { recursive: true, force: true });
  const want = ["E_WORD", "E_BINARY", "E_PERSONAL", "E_SIZE"];
  const miss = want.filter((c) => !P.some(([x]) => x === c));
  const extra = P.filter(([, t]) => t.startsWith("f.md"));
  finish([...miss.map((c) => "control not flagged: " + c), ...extra.map((e) => "clean file flagged: " + e[1])], `HYGIENE CONTROL FLAGGED n=${P.length}`, P.map((p) => "flagged: " + p.join(" ")));
} else {
  const files = OWNED.map((o) => path.join(REPO_ROOT, ...o.split("/"))).filter((p) => fs.existsSync(p)).flatMap((p) => walk(p, []));
  finish(scan(files, REPO_ROOT).map((p) => p.join(" ")), `HYGIENE OK files=${files.length}`);
}
