// leaf-wp-002.1: every WP-002 gate script is Windows-portable and dependency-free (MASTER-PLAN §1.1 "PC gates and
// Windows"): imports only node: built-ins and sibling .mjs files; no shell-outs (child_process) in any check-*.mjs;
// no grep/tail/tr/findstr/cat in any script; every check-*.mjs reports through lib.mjs run() or prints its own
// token; and the shared library uses path.win32 for evidence paths and decodes UTF-16 and BOMs.
//   node tools/gates/wp-002/check-portable.mjs [--dir DIR] [--must-flag CODE]     prints WP-002 SCRIPTS PORTABLE
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "./lib.mjs";

const args = parseArgs(process.argv.slice(2));
const dir = args.dir ? path.resolve(args.dir) : path.dirname(fileURLToPath(import.meta.url));
const problems = [];
const flag = (code, msg) => problems.push(`[${code}] ${msg}`);
const self = path.basename(fileURLToPath(import.meta.url));
const files = readdirSync(dir).filter((f) => f.endsWith(".mjs") && !(f === self && dir === path.dirname(fileURLToPath(import.meta.url))));
if (files.length < 5) flag("E_FILES", `only ${files.length} scripts in ${dir}`);
for (const f of files) {
  const s = readFileSync(path.join(dir, f), "utf8");
  for (const m of s.matchAll(/^\s*import\s+(?:[^"']*?from\s+)?["']([^"']+)["']/gm)) {
    if (!m[1].startsWith("node:") && !/^\.\/[\w-]+\.mjs$/.test(m[1])) flag("E_IMPORT", `${f} imports ${m[1]}`);
  }
  if (/\brequire\(/.test(s)) flag("E_IMPORT", `${f} uses require()`);
  if (f.startsWith("check-") && /child_process/.test(s)) flag("E_SHELL_OUT", `${f} uses child_process`);
  if (/spawn(Sync)?\(\s*["'](grep|tail|tr|findstr|cat|sh|bash|cmd|powershell)/i.test(s) || /exec(Sync)?\(/.test(s.replace(/\.exec\(/g, ""))) flag("E_SHELL_OUT", `${f} runs a shell tool`);
  if (f.startsWith("check-") && !/\brun\(\s*"[A-Z0-9 .-]+"/.test(s) && !/console\.log\(.*"[A-Z0-9 .-]{6,}"/.test(s)) flag("E_TOKEN", `${f} prints no success-only token`);
  if (/\r\n/.test(s)) flag("E_EOL", `${f} has CRLF (.gitattributes: *.mjs eol=lf)`);
}
const lib = files.includes("lib.mjs") ? readFileSync(path.join(dir, "lib.mjs"), "utf8") : "";
if (lib && (!/path\.win32/.test(lib) || !/utf16le/.test(lib) || !/0xef && buf\[1\] === 0xbb/.test(lib))) flag("E_LIB", "lib.mjs lacks path.win32, UTF-16LE or UTF-8 BOM handling");
if (args["must-flag"]) {
  for (const p of problems) console.log(p);
  if (problems.some((p) => p.startsWith(`[${args["must-flag"]}]`))) { console.log(`CONTROL FLAGGED ${args["must-flag"]}`); process.exit(0); }
  console.log("control NOT flagged"); process.exit(1);
}
if (problems.length) { for (const p of problems) console.log(p); console.log(`FAILED: ${problems.length}`); process.exit(1); }
console.log("WP-002 SCRIPTS PORTABLE");
