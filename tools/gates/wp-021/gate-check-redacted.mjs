#!/usr/bin/env node
// leaf-wp-021.1: run the vendored unlazy gate-check with the Windows user folder redacted in everything this wrapper
// writes (the repo is public). gate-check prints APPROVED: C:\Users\<name>\.unlazy\approved\... lines on bor; this
// wrapper rewrites every C:\Users\<name> (any drive letter, either slash, names with spaces) and the literal value of
// USERPROFILE to C:\Users\USER, keeps the Public and Default profile folders, and
//   - prints the redacted output (stdout and stderr in arrival order) to its own stdout,
//   - writes it to --out FILE (UTF-8 without BOM, CRLF as .gitattributes gives *.txt), creating the folder,
//   - never modifies a ledger (.md) argument (WP-006 b21 fix 3; tools/gates/common/ledger-shield.mjs): gate-check runs
//     on a temp copy of each (--cwd added from the ledger's folder when none is given), so its ticks and EVIDENCE lines
//     (with the machine's paths) never reach the committed file; the original is checked byte for byte afterwards
//     (LEDGER UNCHANGED line; a change is put back and the exit code is 2). Until b21 this wrapper redacted the
//     ledger in place after gate-check had rewritten it. Only a bor ledger (leaf-*.2.md, committed by the bor run
//     sheets) is then replaced by the run's copy, redacted (LEDGER UPDATED);
//   - exits with gate-check's exit code.
// Usage: node tools/gates/wp-021/gate-check-redacted.mjs --out FILE -- <gate-check arguments>
//        node tools/gates/wp-021/gate-check-redacted.mjs --control --must-flag E_REDACTED   (planted fake gate-check:
//        its output holds user folders and it appends one to the ledger it is given; the wrapper must leave none in its
//        stdout and --out file, and the ledger named on its command line must be byte-identical afterwards)
// Option --gate-check PATH runs another script in place of tools/unlazy/scripts/gate-check.mjs (control).
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { REPO_ROOT } from "./lib.mjs";
import { shieldLedgers, verifyShield } from "../common/ledger-shield.mjs";

// a name runs to the next slash (so "John Smith" is covered); a name at the end of a path stops at white space or
// punctuation that cannot end a Windows path in running text (comma, semicolon, quote, bracket)
const USER_FOLDER = /([A-Za-z]:[\\/]+Users[\\/]+)(?!(?:USER|Public|Default)\b)([^\\/\r\n"'`<>|:*?,;()\[\]]+(?=[\\/])|[^\\/\s"'`<>|:*?,;()\[\]]+)/gi;

function redact(text) {
  let out = text;
  const prof = process.env.USERPROFILE;
  if (prof && /^[A-Za-z]:[\\/]+Users[\\/]+[^\\/]+$/i.test(prof)) {
    const esc = prof.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(esc, "gi"), (m) => m.slice(0, m.length - path.win32.basename(prof).length) + "USER");
  }
  return out.replace(USER_FOLDER, (m, head) => head + "USER");
}

const HYGIENE = /[A-Za-z]:[\\/]+Users[\\/]+(?!USER\b|Public[\\/]|Default[\\/]|<)[^\\/\s"'`<>|]+/i; // check-hygiene E_USER_FOLDER

function parse(argv) {
  const sep = argv.indexOf("--");
  const own = sep < 0 ? argv : argv.slice(0, sep);
  const rest = sep < 0 ? [] : argv.slice(sep + 1);
  const o = { rest };
  for (let i = 0; i < own.length; i++) {
    const a = own[i];
    if (a === "--out" || a === "--gate-check" || a === "--must-flag") o[a] = own[++i];
    else if (a === "--control") o[a] = true;
    else { console.error(`E_USAGE unknown option ${a}`); process.exit(2); }
  }
  return o;
}

// Streams each complete line, redacted, to stdout while gate-check runs (a full re-verify takes minutes).
function run(script, args, live) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [script, ...args], { cwd: process.cwd(), windowsHide: true });
    let text = "", printed = 0;
    const take = (d) => {
      text += d.toString("utf8");
      const end = text.lastIndexOf("\n") + 1;
      if (live && end > printed) { process.stdout.write(redact(text.slice(printed, end))); printed = end; }
    };
    child.stdout.on("data", take);
    child.stderr.on("data", take);
    child.on("close", (code) => {
      if (live && printed < text.length) process.stdout.write(redact(text.slice(printed)) + "\n");
      resolve({ code: code === null ? 2 : code, text });
    });
    child.on("error", (e) => resolve({ code: 2, text: `E_SPAWN ${e.message}\n` }));
  });
}

function writeOut(file, text) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text.replace(/\r?\n/g, "\r\n"), "utf8");
}

async function main() {
  const o = parse(process.argv.slice(2));
  if (o["--control"]) return control(o);
  if (!o["--out"] || !o.rest.length) { console.error("E_USAGE gate-check-redacted.mjs --out FILE -- <gate-check arguments>"); return 2; }
  const script = o["--gate-check"] ? path.resolve(o["--gate-check"]) : path.join(REPO_ROOT, "tools", "unlazy", "scripts", "gate-check.mjs");
  const shield = shieldLedgers(o.rest);
  if (shield.error) { console.error(shield.error); return 2; }
  const r = await run(script, shield.args, true);
  const checked = verifyShield(shield.copies, { redact });
  const tail = [...checked.lines, ...checked.problems].join("\n");
  if (tail) console.log(redact(tail));
  const text = redact(r.text + (tail ? (r.text.endsWith("\n") ? "" : "\n") + tail + "\n" : ""));
  writeOut(path.resolve(o["--out"]), text);
  const code = checked.problems.length ? 2 : r.code;
  console.log(`GATE-CHECK REDACTED exit=${code} out=${o["--out"]}`);
  return code;
}

async function control(o) {
  const d = mkdtempSync(path.join(os.tmpdir(), "sktr-wp021-redact-"));
  try {
    const names = ["som" + "eone", "John Sm" + "ith"];
    const bs = (...p) => p.join("\\");
    const planted = [
      "APPROVED: " + bs("C:", "Users", names[0], ".unlazy", "approved", "x.json"),
      "cwd=" + ["c:", "users", names[1], "repo"].join("/") + " and " + bs("D:", "Users", names[0]),
      "keep " + bs("C:", "Users", "Public", "x") + " and " + bs("C:", "Users", "Default", "y") + " and " + bs("C:", "Users", "USER", "z"),
    ];
    const fake = path.join(d, "fake-gate-check.mjs");
    writeFileSync(fake, `import fs from "node:fs"; const led = process.argv[process.argv.length - 1]; ` +
      `fs.appendFileSync(led, ${JSON.stringify("EVIDENCE: " + planted[0] + "\n")}); ` +
      `console.log(${JSON.stringify(planted.join("\n"))}); console.error(${JSON.stringify(planted[0])}); process.exit(1);\n`);
    const ledger = path.join(d, "ledger.md");
    const ledgerText = "- [x] G1: met in the cloud\n  EVIDENCE: automatic-evidence=v1; cwd=/cloud\n";
    writeFileSync(ledger, ledgerText);
    const out = path.join(d, "out", "gate-check.txt");
    const child = await new Promise((resolve) => {
      const c = spawn(process.execPath, [process.argv[1], "--out", out, "--gate-check", fake, "--", ledger], { windowsHide: true });
      let t = ""; c.stdout.on("data", (x) => { t += x; }); c.stderr.on("data", (x) => { t += x; });
      c.on("close", (code) => resolve({ code, t }));
    });
    const found = new Set();
    const texts = [child.t, existsSync(out) ? readFileSync(out, "utf8") : ""];
    const leaked = texts.some((t) => HYGIENE.test(t) || names.some((n) => t.includes(n)));
    const ledgerSame = readFileSync(ledger, "utf8") === ledgerText && /^LEDGER UNCHANGED ledger\.md /m.test(texts[1]);
    const kept = texts[1].includes("C:\\Users\\Public\\x") && texts[1].includes("C:\\Users\\Default\\y");
    const redacted = (texts[1].match(/[A-Za-z]:[\\/]+Users[\\/]+USER\b/gi) || []).length >= 4;
    if (!leaked && kept && redacted && ledgerSame && child.code === 1 && /^GATE-CHECK REDACTED exit=1\b/m.test(child.t)) found.add("E_REDACTED");
    else console.error(`control detail: leaked=${leaked} kept=${kept} redacted=${redacted} ledgerSame=${ledgerSame} exit=${child.code}`);
    const want = (o["--must-flag"] || "").split(",").filter(Boolean);
    const missing = want.filter((c) => !found.has(c));
    if (!want.length || missing.length) { console.error(`FAIL: control did not raise ${missing.join(",") || "(no code named)"}`); return 1; }
    console.log(`CONTROL FLAGGED ${want.join(",")}`);
    return 0;
  } finally { rmSync(d, { recursive: true, force: true }); }
}

main().then((code) => { process.exitCode = code; });
