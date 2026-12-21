#!/usr/bin/env node
// Runs tools/unlazy/scripts/gate-check.mjs and writes its output to a file with every Windows user folder redacted to
// C:\Users\USER (the repo is public; WP-006 bor b11: gate-check output files held the user folder from the gates' own
// messages). Windows and Linux alike (Node only, no shell redirection).
//
//   node tools/gates/wp-006/gate-check-redacted.mjs --out <file> -- <gate-check arguments...>
//       e.g. --out tests\gates\WP-006\evidence\gate-check-leaf-wp-006.2.txt -- --root . --cwd . --reverify --approve
//            tests\gates\WP-006\leaf-wp-006.2.md
//   node tools/gates/wp-006/gate-check-redacted.mjs --prove
//       positive control: a child that prints a user folder in the three spellings a log can hold (C:\Users\<name>,
//       C:\\Users\\<name> in JSON, C:/Users/<name>) and the USERPROFILE value, run through the same spawn and write path,
//       must leave a file without any of them and keep the child's exit code -> "REDACT PROVEN".
// The output file holds gate-check's stdout, then its stderr; the same text is printed. The exit code is gate-check's.
// The committed ledger is never modified (WP-006 b21 fix 3; tools/gates/common/ledger-shield.mjs): gate-check runs on a
// temp copy of every ledger argument (--cwd added from the ledger's folder when none is given), the original is checked
// byte for byte afterwards (LEDGER UNCHANGED line; a change is put back and the exit code is 2). Only a bor ledger
// (leaf-*.2.md, committed by the bor run sheets) is then replaced by the run's copy, redacted (LEDGER UPDATED).
// Redacted: any <drive>:<sep>Users<sep><name> except the names USER, Public and Default (the rule of
// tools/gates/wp-004/check-hygiene.mjs E_USER_FOLDER), and the value of USERPROFILE wherever it appears.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { shieldLedgers, verifyShield } from "../common/ledger-shield.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GATE_CHECK = path.resolve(HERE, "..", "..", "unlazy", "scripts", "gate-check.mjs");

export function redact(text, profile = process.env.USERPROFILE || "") {
  let out = text;
  const prof = profile.replace(/[\\/]+$/, "");
  if (prof.length > 3) {
    const esc = prof.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(esc.replace(/\\\\/g, "[\\\\/]+"), "gi"), "C:\\Users\\USER");
  }
  return out.replace(/([A-Za-z]:)([\\/]+)(Users)([\\/]+)(?!(?:USER|Public|Default)\b)([^\\/\s"'`<>|]+)/gi,
    (m, drive, s1, users, s2) => `C:${s1}${users}${s2}USER`);
}

function runTo(outFile, cmd, args, after = () => ({ lines: [], problems: [] })) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, cwd: process.cwd() });
  if (r.error) { console.error("ERROR: " + r.error.message); return 2; }
  const shield = after();
  const tail = [...shield.lines, ...shield.problems].map((l) => l + "\n").join("");
  const text = redact((r.stdout || "") + (r.stderr || "") + tail);
  mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true });
  writeFileSync(path.resolve(outFile), text, "utf8");
  process.stdout.write(text);
  if (shield.problems.length) return 2;
  return r.status === null ? 2 : r.status;
}

const argv = process.argv.slice(2);
if (argv[0] === "--prove") {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "redact-"));
  const problems = [];
  try {
    const name = ["som", "eone"].join("");
    const prof = ["D:", "Profiles", name + "X"].join("\\");
    const child = `const n=${JSON.stringify(name)};console.log("C:\\\\Users\\\\"+n+"\\\\Documents\\\\x.txt");` +
      `console.log(JSON.stringify({p:"C:\\\\Users\\\\"+n+"\\\\AppData"}));console.error("c:/Users/"+n+"/Desktop");` +
      `console.log(process.env.USERPROFILE+"\\\\Saved");console.log("C:\\\\Users\\\\USER and C:\\\\Users\\\\Public\\\\Documents stay");process.exit(3);`;
    process.env.USERPROFILE = prof;
    const outFile = path.join(tmp, "out", "gate-check.txt");
    const code = runTo(outFile, process.execPath, ["-e", child]);
    const text = readFileSync(outFile, "utf8");
    if (code !== 3) problems.push(`exit code ${code} (want the child's 3)`);
    if (new RegExp(name, "i").test(text)) problems.push("a user name survived: " + text);
    if (text.includes(prof)) problems.push("the USERPROFILE value survived");
    for (const want of ["C:\\Users\\USER\\Documents", "C:\\\\Users\\\\USER\\\\AppData", "C:/Users/USER/Desktop", "C:\\Users\\USER\\Saved", "C:\\Users\\Public\\Documents stay"])
      if (!text.includes(want)) problems.push(`want "${want}" in the redacted file`);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
  for (const p of problems) console.error("FAIL: " + p);
  if (problems.length) process.exit(1);
  console.log("REDACT PROVEN");
} else {
  const oi = argv.indexOf("--out"), dd = argv.indexOf("--");
  if (oi < 0 || oi + 1 >= argv.length || dd < 0 || dd < oi) {
    console.error("usage: gate-check-redacted.mjs --out <file> -- <gate-check arguments...> | --prove");
    process.exit(2);
  }
  const shield = shieldLedgers(argv.slice(dd + 1));
  if (shield.error) { console.error(shield.error); process.exit(2); }
  process.exit(runTo(argv[oi + 1], process.execPath, [GATE_CHECK, ...shield.args], () => verifyShield(shield.copies, { redact })));
}
