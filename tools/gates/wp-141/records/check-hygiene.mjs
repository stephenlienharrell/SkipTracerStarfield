#!/usr/bin/env node
// G11/G11c: no banned word (AGENTS.md, D131), no personal paths or e-mail addresses, and no machine-specific
// absolute paths in generator code (bor paths live only in tools/records/records.config.json).
// usage: node check-hygiene.mjs --paths a,b,c        |  node check-hygiene.mjs --control --must-flag E_BANNED_WORD
import fs from "node:fs";
import path from "node:path";
import { args, REPO, repoPath, reporter, tmp, walk } from "./lib.mjs";

const { opt, has } = args();
const r = reporter("RECORDS HYGIENE OK");
const WORD = ["ne", "mesis"].join("");  // assembled at run time so this file never holds the word
let targets;
if (has("--control")) {
  const d = tmp();
  fs.writeFileSync(path.join(d, "control.md"), `A spec line about the ${WORD[0].toUpperCase()}${WORD.slice(1)} system.\n`);
  targets = [d];
} else targets = String(opt("--paths", "")).split(",").filter(Boolean).map(repoPath);

const TEXT = /\.(md|mjs|js|json|py|cs|csproj|yaml|yml|txt|ps1|psc)$/i;
const rules = [
  ["E_BANNED_WORD", new RegExp(WORD, "i"), () => true],
  ["E_PERSONAL_PATH", /[A-Za-z]:\\+Users\\+(?!USER\b|Public\b)[A-Za-z0-9._-]+/i, () => true],
  ["E_PERSONAL_PATH", /\/(?:home|Users)\/(?!user\b|runner\b)[a-z][a-z0-9._-]+\//, () => true],
  ["E_EMAIL", /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/, () => true],
  ["E_ABS_PATH", /\b[A-Z]:\\\\?[A-Za-z]/, (rel) => /^tools\/records\/.*\.(py|cs)$/.test(rel)],
  ["E_ABS_PATH", /["'](\/tmp\/|\/mnt\/)/, (rel) => /^tools\/records\/.*\.(py|cs)$/.test(rel)],
];
let n = 0;
for (const t of targets) {
  if (!fs.existsSync(t)) { r.flag("E_MISSING", `${t} does not exist`); continue; }
  for (const f of walk(t)) {
    if (!TEXT.test(f)) continue;
    const rel = path.relative(REPO, f).split(path.sep).join("/");
    // tools/records/out/ is the generator's git-ignored build output (tools/records/.gitignore), never committed:
    // its Spriggit logs hold the local user folder (bor-m0b fix F10).
    if (rel.startsWith("tools/records/out/")) continue;
    n++;
    const lines = fs.readFileSync(f, "utf8").split(/\r?\n/);
    lines.forEach((line, i) => {
      for (const [code, re, applies] of rules) if (applies(rel) && re.test(line)) r.flag(code, `${rel}:${i + 1}`);
    });
  }
}
if (!n) r.flag("E_MISSING", "no files scanned");
r.finish();
