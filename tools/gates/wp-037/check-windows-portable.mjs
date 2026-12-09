// leaf-wp-037.1:G26 and G27. The Python tools are Windows-correct: no shebang reliance, no POSIX-only module
// (fcntl, termios, pwd, ...) or call (os.fork, os.setsid, signal.SIGALRM, ...), no hard-coded POSIX path
// (/tmp, /dev/, /usr/ ...), no shell=True, and every text-mode open(), read_text() and write_text() names an
// encoding (Windows would use the ANSI code page). The scan is an AST walk (portable_scan.py).
//   <dir>          folder to scan
//   --must-flag    positive control: <dir>/expected.json lists the rules that must be found
import path from "node:path";
import { fileURLToPath } from "node:url";
import { py, readText, finish, positional, REPO_ROOT, rel } from "./lib.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(REPO_ROOT, positional()[0] || "tools/pc");
const mustFlag = process.argv.includes("--must-flag");
const failures = [];
const r = py([path.join(here, "portable_scan.py"), dir]);
let findings = [];
if (r.code !== 0) failures.push("scan failed: " + r.all);
else findings = JSON.parse(r.out);
if (mustFlag) {
  const want = JSON.parse(readText(path.join(dir, "expected.json"))).mustFlag;
  const got = new Set(findings.map((x) => x.rule));
  for (const w of want) if (!got.has(w)) failures.push("control not flagged: " + w + " (found " + [...got].join(", ") + ")");
  finish(failures, "CONTROL FLAGGED");
} else {
  for (const x of findings) failures.push(rel(x.file) + ":" + x.line + " " + x.rule);
  finish(failures, "WINDOWS PORTABLE");
}
