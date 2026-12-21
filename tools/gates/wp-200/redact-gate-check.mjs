#!/usr/bin/env node
// Runs the unlazy gate check (tools/unlazy/scripts/gate-check.mjs) and writes its output with the Windows user folder
// redacted, because the evidence is committed to a public repo (bor run sheet S5, docs/parts/WP-200/bor-run.md).
//   node tools/gates/wp-200/redact-gate-check.mjs <gate-check args...> --out <file>
// Every argument except --out <file> goes to gate-check.mjs unchanged; it runs with this process's cwd and environment
// (approvals are keyed to PATH, so nothing about the environment changes). stdout and stderr are captured together, in
// order of arrival per stream, redacted, written to <file> and printed. The exit code is gate-check's.
// Redaction: every <drive>:\Users\<name> (also with / or doubled \\ as in JSON) becomes <drive>:\Users\USER, in every
// line (PATH=, PATH:, APPROVED:, cwd, messages); then, on Windows, the login name of this account (os.userInfo,
// USERNAME) as a whole word, when it is 3 or more characters, becomes USER.
// The committed ledger is never modified (WP-006 b21 fix 3; tools/gates/common/ledger-shield.mjs): gate-check runs on a
// temp copy of every ledger argument (--cwd added from the ledger's folder when none is given), the original is checked
// byte for byte afterwards (LEDGER UNCHANGED line; a change is put back and the exit code is 2). Only a bor ledger
// (leaf-*.2.md, committed by the bor run sheets) is then replaced by the run's copy, redacted (LEDGER UPDATED).
//   --self-test: checks the redaction on fixed lines, with a positive control (an unredacted line is detected by
//   findLeaks); prints REDACT SELF-TEST OK.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { shieldLedgers, verifyShield } from "../common/ledger-shield.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GATE_CHECK = path.resolve(HERE, "..", "..", "unlazy", "scripts", "gate-check.mjs");

const USERS_RE = /([A-Za-z]:(?:\\{1,2}|\/)Users(?:\\{1,2}|\/))([^\\/;:\s"'<>|*?]+)/gi;
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function loginNames() {
  // Windows only (bor): in the Linux container the login is a service name such as root, a common word in the output.
  if (process.platform !== "win32") return [];
  const names = new Set();
  try { names.add(os.userInfo().username); } catch { /* no passwd entry in a container */ }
  for (const k of ["USERNAME"]) if (process.env[k]) names.add(process.env[k]);
  return [...names].filter((n) => n && n.length >= 3 && n.toUpperCase() !== "USER");
}

export function redact(text, names = loginNames()) {
  let out = text.replace(USERS_RE, (m, pre, name) => (name.toUpperCase() === "USER" ? m : pre + "USER"));
  for (const n of names) out = out.replace(new RegExp("(?<![A-Za-z0-9_])" + escapeRe(n) + "(?![A-Za-z0-9_])", "g"), "USER");
  return out;
}

// Lines that still name a user folder other than USER, or hold one of the given names.
export function findLeaks(text, names = []) {
  return text.split(/\r?\n/).filter((l) => {
    for (const m of l.matchAll(USERS_RE)) if (m[2].toUpperCase() !== "USER") return true;
    return names.some((n) => new RegExp("(?<![A-Za-z0-9_])" + escapeRe(n) + "(?![A-Za-z0-9_])").test(l));
  });
}

function selfTest() {
  const fails = [];
  const name = "Alexandra";
  const raw = [
    "    PATH: E:\\Tools\\node;C:\\WINDOWS\\system32;C:\\Users\\Alexandra\\AppData\\Local\\Programs\\Python\\Python312\\;C:\\Users\\Alexandra\\.dotnet\\tools",
    "    APPROVED: C:\\Users\\Alexandra\\.unlazy\\approved\\0944.json",
    "  RUN  leaf-wp-200.2:C0 shell=C:\\WINDOWS\\system32\\cmd.exe cwd=E:\\SkipTracerDev\\repo PATH=c:\\users\\Alexandra\\bin;C:/Users/Alexandra/x",
    '{"path":"C:\\\\Users\\\\Alexandra\\\\.unlazy"}',
    "owner Alexandra ran it; Alexandrasson stays",
    "C:\\Users\\USER\\already",
  ].join("\r\n");
  // positive control: the unredacted text is flagged on every line but the last
  const before = findLeaks(raw, [name]);
  if (before.length !== 5) fails.push(`control: findLeaks saw ${before.length} leaking lines, expected 5`);
  const red = redact(raw, [name]);
  const after = findLeaks(red, [name]);
  if (after.length) fails.push(`leaks after redact: ${after.join(" | ")}`);
  const want = [
    "    PATH: E:\\Tools\\node;C:\\WINDOWS\\system32;C:\\Users\\USER\\AppData\\Local\\Programs\\Python\\Python312\\;C:\\Users\\USER\\.dotnet\\tools",
    "    APPROVED: C:\\Users\\USER\\.unlazy\\approved\\0944.json",
    "  RUN  leaf-wp-200.2:C0 shell=C:\\WINDOWS\\system32\\cmd.exe cwd=E:\\SkipTracerDev\\repo PATH=c:\\users\\USER\\bin;C:/Users/USER/x",
    '{"path":"C:\\\\Users\\\\USER\\\\.unlazy"}',
    "owner USER ran it; Alexandrasson stays",
    "C:\\Users\\USER\\already",
  ].join("\r\n");
  if (red !== want) fails.push("redacted text differs from the expected text (CRLF and everything outside the names must stay)");
  if (redact(want, [name]) !== want) fails.push("redact is not idempotent");
  if (fails.length) { for (const f of fails) console.error("FAIL: " + f); process.exitCode = 1; return; }
  console.log("REDACT SELF-TEST OK lines=6");
}

function main(argv) {
  if (argv.includes("--self-test")) return selfTest();
  const i = argv.indexOf("--out");
  if (i < 0 || !argv[i + 1]) { console.error("FAIL: usage: redact-gate-check.mjs <gate-check args...> --out <file>"); process.exitCode = 2; return; }
  const out = path.resolve(argv[i + 1]);
  const shield = shieldLedgers(argv.filter((_, k) => k !== i && k !== i + 1));
  if (shield.error) { console.error("FAIL: " + shield.error); process.exitCode = 2; return; }
  const chunks = [];
  const child = spawn(process.execPath, [GATE_CHECK, ...shield.args], { cwd: process.cwd(), env: process.env, windowsHide: true });
  child.stdout.on("data", (d) => chunks.push(d));
  child.stderr.on("data", (d) => chunks.push(d));
  child.on("error", (e) => { console.error("FAIL: could not start gate-check: " + e.message); process.exitCode = 2; });
  child.on("close", (code) => {
    const checked = verifyShield(shield.copies, { redact: (t) => redact(t) });
    const tail = [...checked.lines, ...checked.problems].map((l) => l + "\n").join("");
    const text = redact(Buffer.concat(chunks).toString("utf8") + tail);
    const leaks = findLeaks(text, loginNames());
    if (leaks.length) { console.error(`FAIL: ${leaks.length} lines still name a user; nothing written`); process.exitCode = 2; return; }
    mkdirSync(path.dirname(out), { recursive: true });
    writeFileSync(out, text);
    process.stdout.write(text);
    process.exitCode = checked.problems.length ? 2 : code === null ? 1 : code;
  });
}

main(process.argv.slice(2));
