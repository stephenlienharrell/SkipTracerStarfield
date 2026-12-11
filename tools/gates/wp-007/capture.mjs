#!/usr/bin/env node
// capture.mjs: run one command on bor and keep its whole console output and exit code as evidence (WP-007 bor run,
// docs/parts/WP-007/bor-run.md). cmd.exe cannot tee and keep the exit code in one line, so the runbook calls
//   node tools/gates/wp-007/capture.mjs <evidence file> -- <program> <arg>...
// The file holds "COMMAND=", "STARTED_UTC=", the program's stdout then its stderr, "FINISHED_UTC=" and a last line
// "EXIT=<code>"; the user profile path is written as C:\Users\USER. This script always exits 0 once the file is
// written (the gates read the EXIT line); it prints CAPTURED exit=<code> file=<file>. No window is opened
// (windowsHide); a program that opens its own window (SF1Edit, the game) still does.
import path from "node:path";
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const a = process.argv.slice(2);
const sep = a.indexOf("--");
if (sep !== 1 || a.length < 3) { console.error("usage: capture.mjs <evidence file> -- <program> <arg>..."); process.exit(2); }
const out = path.resolve(a[0]);
const [exe, ...args] = a.slice(2);
const redact = (t) => {
  const prof = process.env.USERPROFILE;
  return prof && prof.length > 3 ? t.split(prof).join("C:\\Users\\USER") : t;
};
const started = new Date().toISOString();
const r = spawnSync(exe, args, { encoding: "utf8", windowsHide: true, maxBuffer: 256 * 1024 * 1024, timeout: 4 * 3600 * 1000 });
const code = r.error ? 127 : r.status === null ? 128 : r.status;
const body = [
  "COMMAND=" + [exe, ...args].map((x) => (/\s/.test(x) ? '"' + x + '"' : x)).join(" "),
  "STARTED_UTC=" + started,
  (r.stdout || "").replace(/\r\n/g, "\n").trimEnd(),
  (r.stderr || "").replace(/\r\n/g, "\n").trimEnd(),
  r.error ? "CAPTURE ERROR: " + r.error.message : "",
  "FINISHED_UTC=" + new Date().toISOString(),
  "EXIT=" + code,
].filter((x) => x !== "").join("\n") + "\n";
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, redact(body));
console.log("CAPTURED exit=" + code + " file=" + out);
