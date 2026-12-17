#!/usr/bin/env node
// leaf-wp-021.1: run the vendored unlazy gate-check with the Windows user folder redacted in everything this wrapper
// writes (the repo is public). gate-check prints APPROVED: C:\Users\<name>\.unlazy\approved\... lines on bor; this
// wrapper rewrites every C:\Users\<name> (any drive letter, either slash, names with spaces) and the literal value of
// USERPROFILE to C:\Users\USER, keeps the Public and Default profile folders, and
//   - prints the redacted output (stdout and stderr in arrival order) to its own stdout,
//   - writes it to --out FILE (UTF-8 without BOM, CRLF as .gitattributes gives *.txt), creating the folder,
//   - redacts the same text in place in every ledger (.md) argument, because gate-check writes EVIDENCE lines there,
//   - exits with gate-check's exit code.
// Usage: node tools/gates/wp-021/gate-check-redacted.mjs --out FILE -- <gate-check arguments>
//        node tools/gates/wp-021/gate-check-redacted.mjs --control --must-flag E_REDACTED   (planted fake gate-check:
//        its output holds user folders; the wrapper must leave none in its stdout, --out file and ledger copy)
// Option --gate-check PATH runs another script in place of tools/unlazy/scripts/gate-check.mjs (control).
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { REPO_ROOT } from "./lib.mjs";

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
  const r = await run(script, o.rest, true);
  const text = redact(r.text);
  writeOut(path.resolve(o["--out"]), text);
  for (const a of o.rest) {
    if (!/\.md$/i.test(a) || !existsSync(a)) continue;
    const before = readFileSync(a, "utf8");
    const after = redact(before);
    if (after !== before) { writeFileSync(a, after, "utf8"); console.log(`REDACTED ledger ${a}`); }
  }
  console.log(`GATE-CHECK REDACTED exit=${r.code} out=${o["--out"]}`);
  return r.code;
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
    writeFileSync(fake, `console.log(${JSON.stringify(planted.join("\n"))}); console.error(${JSON.stringify(planted[0])}); process.exit(1);\n`);
    const ledger = path.join(d, "ledger.md");
    writeFileSync(ledger, planted.join("\n") + "\n");
    const out = path.join(d, "out", "gate-check.txt");
    const child = await new Promise((resolve) => {
      const c = spawn(process.execPath, [process.argv[1], "--out", out, "--gate-check", fake, "--", ledger], { windowsHide: true });
      let t = ""; c.stdout.on("data", (x) => { t += x; }); c.stderr.on("data", (x) => { t += x; });
      c.on("close", (code) => resolve({ code, t }));
    });
    const found = new Set();
    const texts = [child.t, existsSync(out) ? readFileSync(out, "utf8") : "", readFileSync(ledger, "utf8")];
    const leaked = texts.some((t) => HYGIENE.test(t) || names.some((n) => t.includes(n)));
    const kept = texts[1].includes("C:\\Users\\Public\\x") && texts[1].includes("C:\\Users\\Default\\y");
    const redacted = (texts[1].match(/[A-Za-z]:[\\/]+Users[\\/]+USER\b/gi) || []).length >= 4;
    if (!leaked && kept && redacted && child.code === 1 && /^GATE-CHECK REDACTED exit=1\b/m.test(child.t)) found.add("E_REDACTED");
    else console.error(`control detail: leaked=${leaked} kept=${kept} redacted=${redacted} exit=${child.code}`);
    const want = (o["--must-flag"] || "").split(",").filter(Boolean);
    const missing = want.filter((c) => !found.has(c));
    if (!want.length || missing.length) { console.error(`FAIL: control did not raise ${missing.join(",") || "(no code named)"}`); return 1; }
    console.log(`CONTROL FLAGGED ${want.join(",")}`);
    return 0;
  } finally { rmSync(d, { recursive: true, force: true }); }
}

main().then((code) => { process.exitCode = code; });
